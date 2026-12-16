import './setup/dom.js';
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import api from '../services/api.js';
import { storeUser, clearAuth } from '../utils/auth.js';
import { ProtectedRoute } from '../components/ProtectedRoute.jsx';
import { ProductCard, resolveInternalAccessRoute } from '../components/ProductCard.jsx';
import { Xbox360Access } from '../pages/access/xbox360/Xbox360Access.jsx';
import {
  XBOX360_PC_VIDEOS,
  XBOX360_URLS,
  classifyXbox360Access,
  getEntitledXbox360Catalogs,
  isMobileUserAgent,
} from '../pages/access/xbox360/xbox360Config.js';

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const VALID_TOKEN = `${b64({ alg: 'HS256' })}.${b64({ exp: 9999999999 })}.assinatura`;

function setupAuth(email = 'cliente.xbox@test.com', storeId = 600007) {
  localStorage.setItem(`storeLogoLabel_${storeId}`, 'Plataforma Xbox 360');
  storeUser({ id: 777, email, storeId }, VALID_TOKEN);
}

function teardown(t) {
  t.after(() => {
    cleanup();
    localStorage.clear();
    clearAuth();
    mock.restoreAll();
  });
}

function mockSystemsApi(handler) {
  mock.method(api, 'get', async (url) => {
    if (url === '/api/app/user/systems') {
      return handler();
    }
    if (String(url).includes('/checkout_info')) {
      return { data: { store: { checkout_logo_label: 'Plataforma Xbox 360' } } };
    }
    return { data: {} };
  });
  mock.method(api, 'post', async () => ({ data: { ok: true } }));
}

function renderXbox360Route(initialEntry = '/access/xbox360', props = { forceMobile: false }) {
  let capturedLoginUrl = null;
  function LoginSpy() {
    const loc = useLocation();
    capturedLoginUrl = `${loc.pathname}${loc.search}`;
    return h('div', { 'data-testid': 'login-screen' }, 'LOGIN');
  }

  const utils = render(
    h(
      MemoryRouter,
      { initialEntries: [initialEntry] },
      h(
        Routes,
        null,
        h(Route, {
          path: '/access/xbox360',
          element: h(ProtectedRoute, null, h(Xbox360Access, props)),
        }),
        h(Route, { path: '/login', element: h(LoginSpy) }),
        h(Route, {
          path: '/area-cliente',
          element: h('div', { 'data-testid': 'customer-area' }, 'AREA DO CLIENTE'),
        }),
        h(Route, {
          path: '/acesso/:platformId',
          element: h('div', { 'data-testid': 'catalog-page' }, 'CATALOGO'),
        }),
      ),
    ),
  );

  return { ...utils, getCapturedLoginUrl: () => capturedLoginUrl };
}

// EARS-1
test('test_rota_protegida_redireciona_anonimo_para_login', (t) => {
  teardown(t);
  clearAuth();
  localStorage.clear();

  const { getCapturedLoginUrl } = renderXbox360Route('/access/xbox360');

  assert.ok(screen.getByTestId('login-screen'), 'Visitante anonimo deve ir para /login');
  const loginUrl = getCapturedLoginUrl();
  assert.ok(loginUrl.startsWith('/login?'), 'Deve incluir query string de retorno');
  const params = new URLSearchParams(loginUrl.split('?')[1]);
  assert.equal(params.get('redirect'), '/access/xbox360');
});

// EARS-2
test('test_autoriza_conta_com_direito_xbox360_ou_rgh', async (t) => {
  teardown(t);

  assert.equal(
    classifyXbox360Access({ data: { success: true, systems: ['xbox360'] } }),
    'authorized',
  );
  assert.equal(
    classifyXbox360Access({ data: { success: true, systems: ['xbox360rgh'] } }),
    'authorized',
  );
  assert.equal(
    classifyXbox360Access({ data: { success: true, systems: ['all'] } }),
    'authorized',
  );
  assert.equal(
    classifyXbox360Access({ data: { success: true, systems: ['*'] } }),
    'authorized',
  );

  setupAuth('comprador@test.com', 600007);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['xbox', 'xbox360', 'xbox360rgh'] },
  }));

  renderXbox360Route('/access/xbox360');

  await waitFor(() => {
    assert.ok(screen.getByTestId('device-chooser-view'));
  });
  assert.ok(screen.getByText(/Sistema Xbox 360/i));
  assert.ok(screen.getByText(/Onde você vai jogar\?/i));
  assert.equal(screen.queryByRole('link', { name: /Ativar App/i }), null);
  assert.ok(screen.getByTestId('device-card-pc'));
  assert.ok(screen.getByTestId('device-card-xbox360'));
  assert.ok(screen.getByTestId('device-card-xboxone_series'));
  assert.equal(screen.queryByTestId('panel-pc'), null);
  assert.equal(screen.queryByTestId('panel-xbox360'), null);
  assert.equal(screen.queryByTestId('panel-xboxone-series'), null);
});

// EARS-3
test('test_bloqueia_conta_sem_direito_xbox360', async (t) => {
  teardown(t);
  setupAuth('sem.xbox@test.com', 600006);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['ps2', 'snes'] },
  }));

  renderXbox360Route('/access/xbox360');

  await waitFor(() => {
    assert.ok(screen.getByTestId('xbox360-denied'));
  });
  assert.ok(screen.getByText(/Acesso Restrito/i));
  assert.equal(screen.queryByTestId('legacy-drive-link'), null);
  assert.equal(screen.queryByTestId('device-card-pc'), null);

  const allLinks = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
  assert.ok(!allLinks.includes(XBOX360_URLS.pcInstaller));
  assert.ok(!allLinks.includes(XBOX360_URLS.xbox360Companion));
  assert.ok(!allLinks.includes(XBOX360_URLS.legacyDrive));
  assert.ok(allLinks.includes('/area-cliente'), 'Deve oferecer retorno a Area do Cliente');
});

// EARS-4
test('test_falha_consulta_direitos_exibe_erro_e_nao_acesso_restrito', async (t) => {
  teardown(t);

  assert.equal(classifyXbox360Access({ data: { success: false, message: 'db down' } }), 'error');
  assert.equal(classifyXbox360Access({ error: new Error('network error') }), 'error');
  assert.equal(classifyXbox360Access({ error: { response: { status: 500 } } }), 'error');
  assert.equal(classifyXbox360Access({ error: { response: { status: 401 } } }), 'login');

  setupAuth('erro.rede@test.com', 600007);
  let calls = 0;
  mockSystemsApi(async () => {
    calls += 1;
    if (calls === 1) {
      const err = new Error('Server 500');
      err.response = { status: 500 };
      throw err;
    }
    return { data: { success: true, systems: ['xbox360', 'xbox360rgh'] } };
  });

  renderXbox360Route('/access/xbox360');

  await waitFor(() => {
    assert.ok(screen.getByTestId('xbox360-error'));
  });
  assert.equal(screen.queryByTestId('xbox360-denied'), null, 'Nunca classificar erro como Acesso Restrito');
  assert.equal(screen.queryByText(/Acesso Restrito/i), null);

  fireEvent.click(screen.getByRole('button', { name: /Tentar novamente/i }));
  await waitFor(() => {
    assert.ok(screen.getByTestId('device-chooser-view'));
  });
  assert.equal(calls, 2);
});

// EARS-5
test('test_modo_guiado_isola_conteudo_por_aparelho', async (t) => {
  teardown(t);
  setupAuth('leigo@test.com', 600007);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['xbox', 'xbox360', 'xbox360rgh'] },
  }));

  renderXbox360Route('/access/xbox360', { forceMobile: false });

  await waitFor(() => {
    assert.ok(screen.getByTestId('device-chooser-view'));
  });

  // 1) PC: mostra RGS e e-mail logado; nao mostra os outros aparelhos
  fireEvent.click(screen.getByTestId('device-card-pc'));
  assert.ok(screen.getByTestId('panel-pc'));
  assert.equal(screen.queryByTestId('device-chooser-view'), null);
  assert.equal(screen.queryByTestId('panel-xbox360'), null);
  assert.equal(screen.queryByTestId('panel-xboxone-series'), null);
  assert.equal(screen.getByTestId('cta-pc-download').getAttribute('href'), XBOX360_URLS.pcInstaller);
  assert.ok(screen.getByTestId('pc-logged-email-hint').textContent.includes('leigo@test.com'));
  assert.ok(screen.getByTestId('pc-tutorial-videos'));
  assert.ok(screen.getByTestId('video-poster-pc-main'));
  assert.ok(screen.getByTestId('video-poster-pc-tips'));

  // Clicar nos cards de video monta o player MP4 sob demanda (um por vez)
  fireEvent.click(screen.getByTestId('video-poster-pc-main'));
  const mainPlayer = screen.getByTestId('video-player-pc-main');
  assert.equal(mainPlayer.getAttribute('src'), XBOX360_PC_VIDEOS[0].src);
  assert.equal(mainPlayer.getAttribute('poster'), XBOX360_PC_VIDEOS[0].poster);

  fireEvent.click(screen.getByTestId('video-poster-pc-tips'));
  const tipsPlayer = screen.getByTestId('video-player-pc-tips');
  assert.equal(tipsPlayer.getAttribute('src'), XBOX360_PC_VIDEOS[1].src);
  assert.equal(tipsPlayer.getAttribute('poster'), XBOX360_PC_VIDEOS[1].poster);
  assert.equal(screen.queryByTestId('video-player-pc-main'), null);

  // 2) Xbox 360: mostra botao principal do Guia e recolhe "Ja conheco"
  fireEvent.click(screen.getByTestId('btn-back-step'));
  assert.ok(screen.getByTestId('device-chooser-view'));
  fireEvent.click(screen.getByTestId('device-card-xbox360'));
  assert.ok(screen.getByTestId('panel-xbox360'));
  assert.equal(screen.queryByTestId('panel-pc'), null);
  assert.equal(screen.queryByTestId('panel-xboxone-series'), null);

  // 3) Xbox One / Series: destaca guia visual e recolhe download avulso do Xenia ate expandir
  fireEvent.click(screen.getByTestId('btn-back-step'));
  fireEvent.click(screen.getByTestId('device-card-xboxone_series'));
  const oneSeriesPanel = screen.getByTestId('panel-xboxone-series');
  assert.ok(oneSeriesPanel);
  assert.equal(screen.queryByTestId('xenia-direct-content'), null, 'Download avulso do Xenia deve iniciar recolhido');
  const initialOneSeriesHrefs = Array.from(oneSeriesPanel.querySelectorAll('a')).map((a) =>
    a.getAttribute('href'),
  );
  assert.ok(initialOneSeriesHrefs.includes(XBOX360_URLS.xboxSeriesGuide));
  assert.ok(initialOneSeriesHrefs.includes(XBOX360_URLS.xboxOneGuide));
  assert.ok(!initialOneSeriesHrefs.includes(XBOX360_URLS.xeniaUwp));

  fireEvent.click(screen.getByTestId('toggle-xenia-direct'));
  assert.equal(
    screen.getByTestId('cta-xenia-download').getAttribute('href'),
    XBOX360_URLS.xeniaUwp,
  );
});

// EARS-6
test('test_xbox360_prioriza_guia_e_exige_confirmacao_em_ja_conheco_ate_ver_guia', async (t) => {
  teardown(t);
  setupAuth('console360@test.com', 600007);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['xbox', 'xbox360', 'xbox360rgh'] },
  }));

  renderXbox360Route('/access/xbox360', { forceMobile: false });

  await waitFor(() => {
    assert.ok(screen.getByTestId('device-card-xbox360'));
  });
  fireEvent.click(screen.getByTestId('device-card-xbox360'));

  const panel = screen.getByTestId('panel-xbox360');
  const initialHrefs = Array.from(panel.querySelectorAll('a')).map((a) => a.getAttribute('href'));

  // Tela inicial do Xbox 360: APENAS o botao principal do Guia (nada de Companion/ZIPs soltos)
  assert.equal(
    screen.getByTestId('cta-xbox360-guide').getAttribute('href'),
    XBOX360_URLS.xbox360Guide,
  );
  assert.equal(screen.queryByTestId('xbox360-already-know-content'), null);
  assert.ok(!initialHrefs.includes(XBOX360_URLS.xbox360Companion));
  assert.ok(!initialHrefs.includes(XBOX360_URLS.xbox360BadAvatarZip));
  assert.ok(!initialHrefs.includes(XBOX360_URLS.xbox360AuroraRghZip));

  // Abre "Ja conheco": mostra fluxos prontos de PC, Celular e Area de Jogos
  fireEvent.click(screen.getByTestId('toggle-xbox360-already-know'));
  const box = screen.getByTestId('xbox360-already-know-content');
  const boxHrefs = Array.from(box.querySelectorAll('a')).map((a) => a.getAttribute('href'));
  assert.ok(boxHrefs.includes(XBOX360_URLS.xbox360Companion));
  assert.ok(boxHrefs.includes(XBOX360_URLS.xbox360BadAvatarZip));
  assert.ok(boxHrefs.includes(XBOX360_URLS.xbox360AuroraRghZip));
  assert.ok(boxHrefs.includes('/acesso/xbox360rgh'));

  // Usuario que NUNCA viu o guia clica num arquivo pronto -> abre aviso recomendando ver o guia primeiro
  fireEvent.click(screen.getByTestId('ready-xbox360-companion'));
  const modal = screen.getByTestId('guide-warning-modal');
  assert.ok(modal);
  assert.ok(screen.getByText(/Recomendamos ver o guia primeiro/i));
  assert.ok(screen.getByText(/Deseja mesmo baixar este arquivo sem antes ter visto o guia/i));
  assert.equal(
    screen.getByTestId('guide-warning-confirm-proceed').getAttribute('href'),
    XBOX360_URLS.xbox360Companion,
  );

  // Cancelar fecha o aviso
  fireEvent.click(screen.getByTestId('guide-warning-cancel'));
  assert.equal(screen.queryByTestId('guide-warning-modal'), null);

  // Clicar num link de jogos tambem mostra o aviso antes de ver o guia
  fireEvent.click(screen.getByTestId('ready-catalog-xbox360rgh'));
  assert.ok(screen.getByTestId('guide-warning-modal'));
  assert.ok(screen.getByText(/Deseja mesmo abrir esta área sem antes ter visto o guia/i));
  fireEvent.click(screen.getByTestId('guide-warning-cancel'));

  // Apos clicar no Guia, o aviso NAO aparece mais ao clicar nos arquivos prontos!
  fireEvent.click(screen.getByTestId('cta-xbox360-guide'));
  assert.equal(localStorage.getItem('xbox360GuideVisited'), '1');

  fireEvent.click(screen.getByTestId('ready-xbox360-badavatar'));
  assert.equal(
    screen.queryByTestId('guide-warning-modal'),
    null,
    'Usuario que ja viu o guia nao deve ver o aviso',
  );
});

// Usuario que ja tinha visto o guia em visita anterior (localStorage) nao ve o aviso
test('test_xbox360_usuario_que_ja_acessou_guia_antes_baixa_sem_aviso', async (t) => {
  teardown(t);
  setupAuth('recorrente@test.com', 600007);
  localStorage.setItem('xbox360GuideVisited', '1');
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['xbox360', 'xbox360rgh'] },
  }));

  renderXbox360Route('/access/xbox360', { forceMobile: false });

  await waitFor(() => {
    assert.ok(screen.getByTestId('device-card-xbox360'));
  });
  fireEvent.click(screen.getByTestId('device-card-xbox360'));
  fireEvent.click(screen.getByTestId('toggle-xbox360-already-know'));
  fireEvent.click(screen.getByTestId('ready-xbox360-companion'));

  assert.equal(screen.queryByTestId('guide-warning-modal'), null);
});

// Protecao anti-.exe no celular (PC acessado pelo telefone)
test('test_protecao_celular_avisa_para_abrir_no_pc_antes_de_baixar_exe', async (t) => {
  teardown(t);

  assert.equal(isMobileUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8)'), true);
  assert.equal(isMobileUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), true);
  assert.equal(isMobileUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), false);

  setupAuth('no.celular@test.com', 600007);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['xbox360', 'xbox360rgh'] },
  }));

  renderXbox360Route('/access/xbox360', { forceMobile: true });

  await waitFor(() => {
    assert.ok(screen.getByTestId('device-card-pc'));
  });

  fireEvent.click(screen.getByTestId('device-card-pc'));
  assert.ok(screen.getByTestId('mobile-open-on-pc-notice'));
  assert.ok(screen.getByText(/Copiar link para abrir no computador/i));
});

// EARS-7
test('test_modo_downloads_diretos_expoe_todos_links_oficiais', async (t) => {
  teardown(t);
  setupAuth('experiente@test.com', 600007);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['xbox', 'xbox360', 'xbox360rgh'] },
  }));

  renderXbox360Route('/access/xbox360');

  await waitFor(() => {
    assert.ok(screen.getByTestId('tab-direct'));
  });
  fireEvent.click(screen.getByTestId('tab-direct'));

  const directView = screen.getByTestId('direct-downloads-view');
  const hrefs = Array.from(directView.querySelectorAll('a')).map((a) => a.getAttribute('href'));

  assert.ok(hrefs.includes(XBOX360_URLS.pcInstaller), 'Deve conter instalador PC');
  assert.ok(hrefs.includes(XBOX360_URLS.xbox360Companion), 'Deve conter Xbox Companion');
  assert.ok(hrefs.includes(XBOX360_URLS.xbox360BadAvatarZip), 'Deve conter BadAvatar ZIP');
  assert.ok(hrefs.includes(XBOX360_URLS.xbox360AuroraRghZip), 'Deve conter Aurora RGH ZIP');
  assert.ok(hrefs.includes(XBOX360_URLS.xbox360Guide), 'Deve conter Guia Xbox 360');
  assert.ok(hrefs.includes(XBOX360_URLS.xeniaUwp), 'Deve conter Xenia-UWP');
  assert.ok(hrefs.includes(XBOX360_URLS.xboxSeriesGuide), 'Deve conter Guia Series');
  assert.ok(hrefs.includes(XBOX360_URLS.xboxOneGuide), 'Deve conter Guia One');
  assert.ok(hrefs.includes('/acesso/xbox360rgh'), 'Deve conter catalogo RGH');
  assert.ok(hrefs.includes('/acesso/xbox360'), 'Deve conter catalogo ISO');
  assert.ok(hrefs.includes('/acesso/xbox'), 'Deve conter catalogo Xbox Classico');
  assert.ok(hrefs.includes(XBOX360_URLS.legacyDrive), 'Deve conter Drive legado');

  fireEvent.click(screen.getByTestId('btn-back-step'));
  assert.ok(screen.getByTestId('device-chooser-view'));
});

// EARS-8
test('test_catalogos_online_respeitam_direitos_da_conta', async (t) => {
  teardown(t);

  assert.deepEqual(
    getEntitledXbox360Catalogs(['xbox360rgh']).map((c) => c.id),
    ['xbox360rgh'],
  );
  assert.deepEqual(
    getEntitledXbox360Catalogs(['xbox360', 'xbox']).map((c) => c.id),
    ['xbox360', 'xbox'],
  );

  setupAuth('so.rgh@test.com', 600007);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['xbox360rgh'] },
  }));

  renderXbox360Route('/access/xbox360?modo=direto');

  await waitFor(() => {
    assert.ok(screen.getByTestId('online-catalogs-section'));
  });
  assert.ok(screen.getByTestId('catalog-link-xbox360rgh'));
  assert.equal(screen.queryByTestId('catalog-link-xbox360'), null);
  assert.equal(screen.queryByTestId('catalog-link-xbox'), null);
});

// EARS-9
test('test_exibe_acesso_legado_drive_discreto', async (t) => {
  teardown(t);
  setupAuth('antigo@test.com', 600007);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['xbox360'] },
  }));

  renderXbox360Route('/access/xbox360');

  await waitFor(() => {
    assert.ok(screen.getByTestId('legacy-drive-link'));
  });
  const driveLink = screen.getByTestId('legacy-drive-link');
  assert.equal(driveLink.getAttribute('href'), XBOX360_URLS.legacyDrive);
  assert.equal(driveLink.getAttribute('target'), '_blank');
  assert.ok(
    !XBOX360_URLS.legacyDrive.includes('/u/1/'),
    'Link legado nao deve forcar /u/1/ de conta Google',
  );
});

// EARS-10
test('test_product_card_navega_internamente_para_access_e_mantem_externos', (t) => {
  teardown(t);

  assert.equal(
    resolveInternalAccessRoute('https://digitalmemberarea.digitalstoregames.com/access/xbox360'),
    '/access/xbox360',
  );
  assert.equal(
    resolveInternalAccessRoute('/access/xbox360?modo=direto'),
    '/access/xbox360?modo=direto',
  );
  assert.equal(
    resolveInternalAccessRoute('https://digitalmemberarea.digitalstoregames.com/acesso?token=abc'),
    null,
    'Rota /acesso mantem comportamento anterior',
  );
  assert.equal(
    resolveInternalAccessRoute('https://drive.google.com/drive/folders/1C-66uW1SMaA'),
    null,
  );

  const internalOwned = {
    productid: 9021119,
    title: 'Plataforma Xbox 360',
    image: '',
    owned: true,
    deliverlink: 'https://digitalmemberarea.digitalstoregames.com/access/xbox360',
  };
  const { unmount } = render(
    h(
      MemoryRouter,
      null,
      h(ProductCard, { product: internalOwned, lang: 'ptbr', featuredHorizontal: true }),
    ),
  );
  const internalLink = screen.getByRole('link');
  assert.equal(internalLink.getAttribute('href'), '/access/xbox360');
  assert.equal(internalLink.getAttribute('target'), null);
  unmount();

  const externalOwned = {
    productid: 9021116,
    title: 'Plataforma Sony',
    image: '',
    owned: true,
    deliverlink: 'https://docs.google.com/spreadsheets/d/123',
  };
  render(
    h(
      MemoryRouter,
      null,
      h(ProductCard, { product: externalOwned, lang: 'ptbr', featuredHorizontal: false }),
    ),
  );
  const externalLink = screen.getByRole('link');
  assert.equal(externalLink.getAttribute('href'), externalOwned.deliverlink);
  assert.equal(externalLink.getAttribute('target'), '_blank');
});
