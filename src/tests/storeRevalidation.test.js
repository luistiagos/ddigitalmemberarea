// Loja da entrada: login, tela de seleção e área do cliente decidem pela concessão ATUAL.
// Spec: docs/modules/area-membros/changes/2026-12-17-revalidacao-da-loja-na-entrada-da-area/spec.md
import './setup/dom.js';
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { render, screen, cleanup, waitFor, fireEvent } from '@testing-library/react';
import api from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';
import { StoreSelector } from '../pages/StoreSelector.jsx';
import { clearAuth, lojaJaEscolhidaNaVisita, storeUser } from '../utils/auth.js';
import { consultarLojasAtuais, entrarNaLoja, resolverLojaDaEntrada } from '../utils/lojaDaEntrada.js';

const EMAIL = 'cliente@teste.com';

// JWT com exp em 2286: isAuthenticated() decodifica o payload localmente.
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const tokenDaLoja = (loja) => `${b64({ alg: 'HS256' })}.${b64({ exp: 9999999999, store_id: loja })}.assinatura`;

const erroHttp = (status) => Object.assign(new Error(`HTTP ${status}`), { response: { status, data: {} } });
const erroTimeout = () => Object.assign(new Error('timeout of 5000ms exceeded'), { code: 'ECONNABORTED' });

let ultimaRota = null;
function Rota() {
  const loc = useLocation();
  ultimaRota = `${loc.pathname}${loc.search}`;
  return null;
}

function limpar(t) {
  localStorage.setItem('preferred_lang', 'ptbr');
  t.after(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
    mock.restoreAll();
    ultimaRota = null;
  });
}

/** Resposta de `/user/stores`: lista de ids, erro (Error) ou corpo cru. */
function respostaDeLojas(lojas) {
  if (lojas instanceof Error) throw lojas;
  if (!Array.isArray(lojas)) return { data: lojas };
  return { data: lojas.map((id) => ({ id, name: `Loja ${id}`, url_thumb: null })) };
}

/**
 * API falsa que registra as chamadas em ordem. O catálogo devolve um produto com o nome da loja
 * pedida, para a tela dizer de qual loja é. `lojas` e `refresh` podem mudar no meio do teste.
 */
function apiFalsa({ lojas, refresh = null }) {
  const fake = { lojas, refresh, chamadas: [] };
  mock.method(api, 'get', async (url, opcoes) => {
    fake.chamadas.push({ url, opcoes });
    if (url === '/user/stores') return respostaDeLojas(await fake.lojas);
    if (url.startsWith('/list_store_catalog')) {
      const loja = new URLSearchParams(url.split('?')[1]).get('storeid');
      return { data: [{ productid: 1, title: `Produto da ${loja}`, owned: true, deliverlink: '/access/ps2', currency: 'BRL' }] };
    }
    return { data: {} };
  });
  mock.method(api, 'post', async (url, body, opcoes) => {
    fake.chamadas.push({ url, body, opcoes });
    if (url !== '/auth/refresh') return { data: { ok: true } };
    if (fake.refresh instanceof Error) throw fake.refresh;
    return { data: { token: tokenDaLoja(body.store_id), store_id: body.store_id } };
  });
  fake.de = (prefixo) => fake.chamadas.filter((c) => c.url.startsWith(prefixo));
  fake.catalogos = () => fake.de('/list_store_catalog').map((c) => new URLSearchParams(c.url.split('?')[1]).get('storeid'));
  return fake;
}

function sessao(loja, email = EMAIL) {
  storeUser({ id: 7, email, storeId: loja }, tokenDaLoja(loja));
}

// ---- T1: login e a regra compartilhada -------------------------------------------------------

function FormLogin() {
  const { login } = useAuth();
  return h('button', { onClick: () => login(EMAIL, 'senha123') }, 'ENTRAR');
}

test('login_escolhe_a_loja_como_antes', async (t) => {
  const linhas = [
    { caso: 'loja com concessão', servidor: 600004, lojas: [600004, 600006], rota: '/area-cliente?store_id=600004', guardada: '600004' },
    { caso: 'sem concessão, uma loja atual', servidor: 600007, lojas: [600004], rota: '/area-cliente?store_id=600004', guardada: '600004' },
    { caso: 'sem concessão, várias lojas atuais', servidor: 600007, lojas: [600004, 600006], rota: '/selecionar-loja', guardada: null },
    { caso: 'consulta falhou', servidor: 600007, lojas: erroHttp(500), rota: '/area-cliente?store_id=600007', guardada: '600007' },
    { caso: 'consulta devolveu objeto', servidor: 600007, lojas: {}, rota: '/area-cliente?store_id=600007', guardada: '600007' },
    { caso: 'nenhuma loja atual', servidor: 600007, lojas: [], rota: '/selecionar-loja', guardada: null },
    { caso: 'servidor sem loja e consulta falhou', servidor: null, lojas: erroHttp(500), rota: '/selecionar-loja', guardada: null },
  ];
  for (const linha of linhas) {
    await t.test(linha.caso, async (t2) => {
      limpar(t2);
      mock.method(api, 'post', async () => ({
        data: { success: true, token: tokenDaLoja(linha.servidor), user: { id: 7, email: EMAIL, storeId: linha.servidor } },
      }));
      mock.method(api, 'get', async () => respostaDeLojas(linha.lojas));
      render(
        h(MemoryRouter, { initialEntries: ['/login'] },
          h(Rota),
          h(Routes, null,
            h(Route, { path: '/login', element: h(FormLogin) }),
            h(Route, { path: '*', element: h('div', null, 'DESTINO') }),
          ),
        ),
      );
      fireEvent.click(screen.getByText('ENTRAR'));
      await waitFor(() => assert.ok(screen.getByText('DESTINO')));
      assert.equal(ultimaRota, linha.rota);
      assert.equal(localStorage.getItem('storeId'), linha.guardada);
      assert.equal(localStorage.getItem('authToken'), tokenDaLoja(linha.servidor));
    });
  }
});

test('resolver_loja_da_entrada_tabela', () => {
  const perguntar = { perguntar: true };
  for (const [pedida, atuais, opcoes, esperado] of [
    [600004, null, undefined, { acao: 'desconhecida', loja: 600004 }],
    [600004, null, perguntar, { acao: 'desconhecida', loja: 600004 }],
    [600007, [], undefined, { acao: 'sem_loja', loja: 600007 }],
    [600007, [], perguntar, { acao: 'sem_loja', loja: 600007 }],
    [600004, [600004], undefined, { acao: 'manter', loja: 600004 }],
    [600004, [600004], perguntar, { acao: 'manter', loja: 600004 }],
    [600007, [600004], undefined, { acao: 'trocar', loja: 600004 }],
    [600007, [600004], perguntar, { acao: 'trocar', loja: 600004 }],
    [null, [600004], undefined, { acao: 'trocar', loja: 600004 }],
    [600004, [600004, 600006], undefined, { acao: 'manter', loja: 600004 }],
    [600004, [600004, 600006], perguntar, { acao: 'selecionar', loja: null }],
    [600007, [600004, 600006], undefined, { acao: 'selecionar', loja: null }],
    [null, [600004, 600006], undefined, { acao: 'selecionar', loja: null }],
  ]) {
    assert.deepEqual(resolverLojaDaEntrada(pedida, atuais, opcoes), esperado, JSON.stringify([pedida, atuais, opcoes]));
  }
});

test('consultar_lojas_atuais_falhas_devolvem_null', async (t) => {
  limpar(t);
  let resposta = null;
  const get = mock.method(api, 'get', async () => {
    if (resposta instanceof Error) throw resposta;
    return resposta;
  });

  for (const falha of [erroHttp(500), erroHttp(401), new Error('Network Error'), erroTimeout(), { data: {} }, { data: null }]) {
    resposta = falha;
    assert.equal(await consultarLojasAtuais(), null);
  }
  resposta = { data: [{ id: '600004' }, { id: 600006 }] };
  assert.deepEqual(await consultarLojasAtuais(), [600004, 600006]);
  assert.deepEqual(get.mock.calls.at(-1).arguments, ['/user/stores', { timeout: 5000 }]);
});

// ---- T2: tela de seleção ---------------------------------------------------------------------

function renderSeletor() {
  return render(
    h(MemoryRouter, { initialEntries: ['/selecionar-loja'] },
      h(Rota),
      h(Routes, null,
        h(Route, { path: '/selecionar-loja', element: h(StoreSelector) }),
        h(Route, { path: '*', element: h('div', null, 'DESTINO') }),
      ),
    ),
  );
}

test('seletor_escolha_renova_sessao_para_a_loja', async (t) => {
  limpar(t);
  sessao(600007);
  const fake = apiFalsa({ lojas: [600004, 600006] });
  renderSeletor();
  fireEvent.click(await screen.findByText('Loja 600006'));

  await waitFor(() => assert.ok(screen.getByText('DESTINO')));
  assert.equal(ultimaRota, '/area-cliente?store_id=600006');
  assert.deepEqual(fake.de('/auth/refresh').map((c) => c.body), [{ store_id: 600006 }]);
  assert.equal(localStorage.getItem('storeId'), '600006');
  assert.equal(localStorage.getItem('authToken'), tokenDaLoja(600006));
  assert.equal(lojaJaEscolhidaNaVisita(), true);
});

test('seletor_loja_unica_renova_sessao_para_a_loja', async (t) => {
  limpar(t);
  sessao(600007);
  const fake = apiFalsa({ lojas: [600004] });
  renderSeletor();

  await waitFor(() => assert.ok(screen.getByText('DESTINO')));
  assert.equal(ultimaRota, '/area-cliente?store_id=600004');
  assert.deepEqual(fake.de('/auth/refresh').map((c) => c.body), [{ store_id: 600004 }]);
  assert.equal(localStorage.getItem('authToken'), tokenDaLoja(600004));
  // O cliente não viu a tela: se ganhar outra loja nesta visita, a área ainda pergunta.
  assert.equal(lojaJaEscolhidaNaVisita(), false);
});

test('seletor_falha_da_renovacao_abre_a_loja_escolhida', async (t) => {
  limpar(t);
  sessao(600007);
  apiFalsa({ lojas: [600004, 600006], refresh: erroHttp(403) });
  renderSeletor();
  fireEvent.click(await screen.findByText('Loja 600006'));

  await waitFor(() => assert.ok(screen.getByText('DESTINO')));
  assert.equal(ultimaRota, '/area-cliente?store_id=600006');
  assert.equal(localStorage.getItem('storeId'), '600006');
  assert.equal(localStorage.getItem('authToken'), tokenDaLoja(600007));
});

test('entrar_na_loja_tem_prazo_e_nao_ressuscita_sessao', async (t) => {
  limpar(t);
  sessao(600007);
  let responder;
  const post = mock.method(api, 'post', () => new Promise((resolve) => { responder = resolve; }));

  const entrando = entrarNaLoja(600004);
  assert.deepEqual(post.mock.calls[0].arguments, ['/auth/refresh', { store_id: 600004 }, { timeout: 5000 }]);
  // A loja já está gravada antes da resposta: é o que impede a regra 2 do ProtectedRoute de agir.
  assert.equal(localStorage.getItem('storeId'), '600004');

  clearAuth();
  responder({ data: { token: tokenDaLoja(600004), store_id: 600004 } });
  await entrando;
  assert.equal(localStorage.getItem('authToken'), null);
  assert.equal(localStorage.getItem('userEmail'), null);
});
