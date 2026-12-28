// Loja da entrada: login, tela de seleção e área do cliente decidem pela concessão ATUAL.
// Spec: docs/modules/area-membros/changes/2026-12-17-revalidacao-da-loja-na-entrada-da-area/spec.md
import './setup/dom.js';
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { Link, MemoryRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { act, render, screen, cleanup, waitFor, fireEvent } from '@testing-library/react';
import api from '../services/api.js';
import { useAuth } from '../hooks/useAuth.js';
import { ProtectedRoute } from '../components/ProtectedRoute.jsx';
import { CustomerArea } from '../pages/CustomerArea.jsx';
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
let rotas = [];
let navegar = null;
function Rota() {
  const loc = useLocation();
  navegar = useNavigate();
  ultimaRota = `${loc.pathname}${loc.search}`;
  if (rotas.at(-1) !== ultimaRota) rotas.push(ultimaRota);
  return null;
}
const passouPeloLogin = () => rotas.some((r) => r.startsWith('/login'));
const voltarNoNavegador = () => act(async () => { navegar(-1); });
const passouPeloSeletor = () => rotas.some((r) => r.startsWith('/selecionar-loja'));

function limpar(t) {
  localStorage.setItem('preferred_lang', 'ptbr');
  t.after(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
    mock.restoreAll();
    ultimaRota = null;
    rotas = [];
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
function apiFalsa({ lojas, refresh = null, lojaDoLogin = 600004 }) {
  const fake = { lojas, refresh, lojaDoLogin, chamadas: [] };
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
    // O token no momento da chamada: o interceptor real do axios o lê do localStorage.
    fake.chamadas.push({ url, body, opcoes, token: localStorage.getItem('authToken') });
    if (url === '/auth/login') {
      return { data: { success: true, token: tokenDaLoja(fake.lojaDoLogin), user: { id: 7, email: body.email, storeId: fake.lojaDoLogin } } };
    }
    if (url !== '/auth/refresh') return { data: { ok: true } };
    await new Promise((resolve) => { setTimeout(resolve, 20); });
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

// ---- T3: portão da área ----------------------------------------------------------------------

/** O app como no App.jsx, só com as rotas desta change. Desmontar e chamar de novo = recarregar. */
function renderApp(endereco) {
  return render(
    h(MemoryRouter, { initialEntries: [endereco] },
      h(Rota),
      h(Routes, null,
        h(Route, { path: '/area-cliente', element: h(ProtectedRoute, null, h(CustomerArea)) }),
        h(Route, { path: '/selecionar-loja', element: h(ProtectedRoute, null, h(StoreSelector)) }),
        h(Route, { path: '/access/ps2', element: h(Link, { to: '/area-cliente' }, 'VOLTAR DO PRODUTO') }),
        h(Route, { path: '/login', element: h('div', null, 'TELA DE LOGIN', h(FormLogin)) }),
      ),
    ),
  );
}

const areaDaLoja = (loja) => screen.findAllByText(`Produto da ${loja}`);

/** Abre o app, escolhe a loja na tela de seleção real e espera a área dela. */
async function escolherNoSeletor(loja, endereco = '/selecionar-loja') {
  const app = renderApp(endereco);
  fireEvent.click(await screen.findByText(`Loja ${loja}`));
  await areaDaLoja(loja);
  return app;
}

test('area_loja_unica_pedida_segue_direto', async (t) => {
  limpar(t);
  sessao(600004);
  const fake = apiFalsa({ lojas: [600004] });
  renderApp('/area-cliente?store_id=600004');

  await areaDaLoja(600004);
  assert.deepEqual(fake.catalogos(), ['600004']);
  assert.equal(fake.de('/auth/refresh').length, 0);
  assert.deepEqual(rotas, ['/area-cliente?store_id=600004']);
});

test('area_loja_obsoleta_com_uma_loja_atual_troca_direto', async (t) => {
  limpar(t);
  sessao(600007);
  const fake = apiFalsa({ lojas: [600004] });
  renderApp('/area-cliente?store_id=600007');

  await areaDaLoja(600004);
  assert.deepEqual(fake.catalogos(), ['600004']);
  assert.equal(passouPeloSeletor(), false);
  assert.equal(passouPeloLogin(), false);
});

test('area_troca_grava_loja_no_navegador_e_na_url', async (t) => {
  for (const [endereco, destino] of [
    ['/area-cliente?store_id=600007', '/area-cliente?store_id=600004'],
    ['/area-cliente?storeid=600007&lang=ptbr', '/area-cliente?lang=ptbr&store_id=600004'],
    ['/area-cliente', '/area-cliente?store_id=600004'],
  ]) {
    await t.test(endereco, async (t2) => {
      limpar(t2);
      sessao(600007);
      apiFalsa({ lojas: [600004] });
      renderApp(endereco);

      await areaDaLoja(600004);
      await waitFor(() => assert.equal(ultimaRota, destino));
      assert.equal(localStorage.getItem('storeId'), '600004');
      // Gravar depois de navegar acionaria a regra 2 do ProtectedRoute e pediria a senha.
      assert.equal(passouPeloLogin(), false);
    });
  }
});

test('area_troca_renova_sessao_para_a_loja_atual', async (t) => {
  limpar(t);
  sessao(600007);
  const fake = apiFalsa({ lojas: [600004] });
  renderApp('/area-cliente?store_id=600007');

  await areaDaLoja(600004);
  assert.deepEqual(fake.de('/auth/refresh').map((c) => c.body), [{ store_id: 600004 }]);
  assert.equal(localStorage.getItem('authToken'), tokenDaLoja(600004));
});

test('area_loja_obsoleta_com_varias_lojas_vai_ao_seletor', async (t) => {
  limpar(t);
  sessao(600007);
  const fake = apiFalsa({ lojas: [600004, 600006, 600007] });
  const app = await escolherNoSeletor(600007);
  app.unmount();
  fake.chamadas.length = 0;

  // Já escolheu nesta visita, mas a loja aberta perdeu a concessão no admin.
  fake.lojas = [600004, 600006];
  renderApp('/area-cliente?store_id=600007');
  await screen.findByText('Loja 600006');
  assert.ok(screen.getByText('Loja 600004'));
  assert.equal(ultimaRota, '/selecionar-loja');
  assert.deepEqual(fake.catalogos(), []);
});

test('area_sem_loja_atual_mantem_vitrine_pedida', async (t) => {
  limpar(t);
  sessao(600007);
  const fake = apiFalsa({ lojas: [] });
  renderApp('/area-cliente?store_id=600007');

  await areaDaLoja(600007);
  assert.deepEqual(fake.catalogos(), ['600007']);
  assert.equal(fake.de('/auth/refresh').length, 0);
  assert.equal(passouPeloSeletor(), false);
});

async function falhaMantemLojaPedida(t, lojas) {
  limpar(t);
  sessao(600007);
  const fake = apiFalsa({ lojas });
  renderApp('/area-cliente?store_id=600007');

  await areaDaLoja(600007);
  assert.deepEqual(fake.catalogos(), ['600007']);
  assert.equal(passouPeloSeletor(), false);
  assert.equal(passouPeloLogin(), false);
  return fake;
}

test('area_falha_da_consulta_mantem_loja_pedida', async (t) => {
  await falhaMantemLojaPedida(t, erroHttp(500));
});

test('area_resposta_invalida_mantem_loja_pedida', async (t) => {
  await falhaMantemLojaPedida(t, {});
});

test('area_consulta_401_mantem_loja_pedida', async (t) => {
  await falhaMantemLojaPedida(t, erroHttp(401));
});

test('area_consulta_lenta_mantem_loja_pedida', async (t) => {
  const fake = await falhaMantemLojaPedida(t, erroTimeout());
  assert.deepEqual(fake.de('/user/stores')[0].opcoes, { timeout: 5000 });
});

test('area_nao_pede_nada_da_loja_obsoleta_antes_de_decidir', async (t) => {
  limpar(t);
  sessao(600007);
  let responder;
  const fake = apiFalsa({ lojas: new Promise((resolve) => { responder = resolve; }) });
  renderApp('/area-cliente?store_id=600007');

  assert.ok(await screen.findByRole('status'));
  await new Promise((resolve) => { setTimeout(resolve, 50); });
  assert.deepEqual(fake.chamadas.map((c) => c.url), ['/user/stores']);

  responder([600004]);
  await areaDaLoja(600004);
  await waitFor(() => assert.equal(fake.de('/area-cliente/access').length, 1));
  assert.equal(JSON.stringify(fake.chamadas).includes('600007'), false);
});

test('area_falha_da_renovacao_mostra_loja_atual', async (t) => {
  limpar(t);
  sessao(600007);
  const fake = apiFalsa({ lojas: [600004], refresh: erroHttp(403) });
  renderApp('/area-cliente?store_id=600007');

  await areaDaLoja(600004);
  assert.deepEqual(fake.catalogos(), ['600004']);
  assert.equal(localStorage.getItem('authToken'), tokenDaLoja(600007));
});

test('area_registro_de_acesso_leva_a_loja_atual', async (t) => {
  limpar(t);
  sessao(600007);
  const fake = apiFalsa({ lojas: [600004] });
  renderApp('/area-cliente?store_id=600007');

  await areaDaLoja(600004);
  await waitFor(() => assert.equal(fake.de('/area-cliente/access').length, 1));
  const [acesso] = fake.de('/area-cliente/access');
  assert.deepEqual(acesso.body, { store_id: 600004 });
  // O servidor grava a loja do JWT antes da do corpo: o registro tem de sair com o token renovado.
  assert.equal(acesso.token, tokenDaLoja(600004));
});

test('login_com_varias_lojas_termina_no_seletor', async (t) => {
  limpar(t);
  const fake = apiFalsa({ lojas: [600004, 600006] });
  renderApp('/login');
  fireEvent.click(screen.getByText('ENTRAR'));

  await screen.findByText('Loja 600006');
  assert.equal(ultimaRota, '/selecionar-loja');
  assert.deepEqual(fake.catalogos(), []);
});

test('area_primeira_entrada_com_varias_lojas_vai_ao_seletor', async (t) => {
  limpar(t);
  sessao(600004);
  const fake = apiFalsa({ lojas: [600004, 600006] });
  renderApp(`/area-cliente?email=${encodeURIComponent(EMAIL)}&store_id=600004`);

  await screen.findByText('Loja 600006');
  assert.ok(screen.getByText('Loja 600004'));
  assert.equal(ultimaRota, '/selecionar-loja');
  assert.deepEqual(fake.catalogos(), []);
});

test('area_primeira_entrada_sem_loja_na_url_vai_ao_seletor', async (t) => {
  limpar(t);
  sessao(600004);
  const fake = apiFalsa({ lojas: [600004, 600006] });
  renderApp('/area-cliente');

  await screen.findByText('Loja 600006');
  assert.deepEqual(fake.catalogos(), []);
});

test('area_recarregar_depois_da_escolha_nao_pergunta', async (t) => {
  limpar(t);
  sessao(600004);
  const fake = apiFalsa({ lojas: [600004, 600006] });
  const app = await escolherNoSeletor(600006, '/area-cliente?store_id=600004');
  assert.equal(ultimaRota, '/area-cliente?store_id=600006');
  app.unmount();
  rotas = [];
  fake.chamadas.length = 0;

  renderApp('/area-cliente?store_id=600006');
  await areaDaLoja(600006);
  assert.deepEqual(rotas, ['/area-cliente?store_id=600006']);
  assert.deepEqual(fake.catalogos(), ['600006']);
  assert.equal(fake.de('/auth/refresh').length, 0);
});

test('area_volta_sem_loja_na_url_depois_da_escolha_nao_pergunta', async (t) => {
  limpar(t);
  sessao(600004);
  apiFalsa({ lojas: [600004, 600006] });
  const app = await escolherNoSeletor(600006, '/area-cliente?store_id=600004');
  app.unmount();
  rotas = [];

  renderApp('/access/ps2');
  fireEvent.click(screen.getByText('VOLTAR DO PRODUTO'));
  await areaDaLoja(600006);
  assert.equal(passouPeloSeletor(), false);
});

test('sair_encerra_a_visita', async (t) => {
  limpar(t);
  sessao(600004);
  apiFalsa({ lojas: [600004, 600006], lojaDoLogin: 600006 });
  await escolherNoSeletor(600006, '/area-cliente?store_id=600004');

  fireEvent.click(screen.getByText('Sair'));
  await screen.findByText(/TELA DE LOGIN/);
  fireEvent.click(screen.getByText('ENTRAR'));
  await screen.findByText('Loja 600004');
  assert.equal(ultimaRota, '/selecionar-loja');
});

test('escolha_de_outra_conta_nao_vale_na_visita', async (t) => {
  limpar(t);
  sessao(600004);
  const fake = apiFalsa({ lojas: [600004, 600006] });
  const app = await escolherNoSeletor(600006, '/area-cliente?store_id=600004');
  app.unmount();
  fake.chamadas.length = 0;

  // Outra conta entrou por outra aba: o localStorage muda, o sessionStorage desta aba não.
  sessao(600006, 'outra@teste.com');
  renderApp('/area-cliente?store_id=600006');
  await screen.findByText('Loja 600004');
  assert.deepEqual(fake.catalogos(), []);
});

// ---- T4: botão "Trocar de loja" --------------------------------------------------------------

const BOTAO = { ptbr: 'Trocar de loja', en: 'Switch store', es: 'Cambiar de tienda' };

test('area_com_varias_lojas_mostra_botao_trocar_de_loja', async (t) => {
  for (const [lang, rotulo] of Object.entries(BOTAO)) {
    await t.test(lang, async (t2) => {
      limpar(t2);
      localStorage.setItem('preferred_lang', lang);
      sessao(600004);
      apiFalsa({ lojas: [600004, 600006] });
      await escolherNoSeletor(600006, '/area-cliente?store_id=600004');
      assert.ok(screen.getByRole('button', { name: rotulo }));
    });
  }
});

test('area_sem_varias_lojas_nao_mostra_botao', async (t) => {
  for (const [caso, lojas] of [['uma loja', [600004]], ['nenhuma loja', []], ['consulta falhou', erroHttp(500)]]) {
    await t.test(caso, async (t2) => {
      limpar(t2);
      sessao(600004);
      apiFalsa({ lojas });
      renderApp('/area-cliente?store_id=600004');
      await areaDaLoja(600004);
      // Compara a contagem, não o elemento: falhar imprimindo o nó do DOM trava o runner.
      assert.equal(screen.queryAllByRole('button', { name: BOTAO.ptbr }).length, 0);
    });
  }
});

/** Área da 600004 -> botão -> seletor -> área da 600006, como o cliente faz. */
async function trocarPeloBotao() {
  sessao(600004);
  const fake = apiFalsa({ lojas: [600004, 600006] });
  await escolherNoSeletor(600004, '/area-cliente?store_id=600004');
  fireEvent.click(screen.getByRole('button', { name: BOTAO.ptbr }));
  fireEvent.click(await screen.findByText('Loja 600006'));
  await areaDaLoja(600006);
  return fake;
}

test('botao_trocar_de_loja_leva_ao_seletor_e_abre_a_escolhida', async (t) => {
  limpar(t);
  await trocarPeloBotao();
  assert.deepEqual(rotas, [
    '/area-cliente?store_id=600004', '/selecionar-loja',
    '/area-cliente?store_id=600004', '/selecionar-loja',
    '/area-cliente?store_id=600006',
  ]);
  assert.equal(localStorage.getItem('authToken'), tokenDaLoja(600006));
});

test('desistir_da_troca_volta_a_area_sem_perguntar', async (t) => {
  limpar(t);
  sessao(600004);
  apiFalsa({ lojas: [600004, 600006] });
  await escolherNoSeletor(600004, '/area-cliente?store_id=600004');
  fireEvent.click(screen.getByRole('button', { name: BOTAO.ptbr }));
  await screen.findByText('Loja 600006');
  await voltarNoNavegador();
  await areaDaLoja(600004);
  assert.equal(ultimaRota, '/area-cliente?store_id=600004');
});

test('voltar_depois_de_trocar_abre_a_loja_anterior_sem_senha', async (t) => {
  limpar(t);
  const fake = await trocarPeloBotao();
  await voltarNoNavegador();
  await screen.findByText('Loja 600004');
  await voltarNoNavegador();

  await areaDaLoja(600004);
  assert.equal(ultimaRota, '/area-cliente?store_id=600004');
  assert.equal(passouPeloLogin(), false);
  assert.deepEqual(fake.de('/auth/refresh').at(-1).body, { store_id: 600004 });
  assert.equal(localStorage.getItem('storeId'), '600004');
  assert.equal(fake.de('/area-cliente/access').at(-1).token, tokenDaLoja(600004));
});

test('aba_com_escolha_recarrega_sem_senha_depois_de_troca_em_outra_aba', async (t) => {
  limpar(t);
  sessao(600006);
  apiFalsa({ lojas: [600004, 600006] });
  const app = await escolherNoSeletor(600004, '/area-cliente?store_id=600006');
  app.unmount();
  rotas = [];

  // Outra aba trocou para a 600006: muda o localStorage, não o sessionStorage desta.
  sessao(600006);
  renderApp('/area-cliente?store_id=600004');
  await areaDaLoja(600004);
  assert.deepEqual(rotas, ['/area-cliente?store_id=600004']);
  assert.equal(localStorage.getItem('storeId'), '600004');
});

test('sem_escolha_na_visita_outra_loja_na_url_ainda_pede_senha', async (t) => {
  await t.test('área sem escolha na visita', async (t2) => {
    limpar(t2);
    sessao(600006);
    apiFalsa({ lojas: [600004, 600006] });
    renderApp('/area-cliente?store_id=600004');
    await screen.findByText(/TELA DE LOGIN/);
    assert.equal(localStorage.getItem('authToken'), null);
  });
  await t.test('outra rota, mesmo com escolha na visita', async (t2) => {
    limpar(t2);
    sessao(600006);
    apiFalsa({ lojas: [600004, 600006] });
    const app = await escolherNoSeletor(600006);
    app.unmount();
    renderApp('/selecionar-loja?store_id=600004');
    await screen.findByText(/TELA DE LOGIN/);
    assert.equal(localStorage.getItem('authToken'), null);
  });
});
