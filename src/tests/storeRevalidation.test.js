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
import { consultarLojasAtuais, resolverLojaDaEntrada } from '../utils/lojaDaEntrada.js';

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
