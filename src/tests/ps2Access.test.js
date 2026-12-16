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
import { Ps2Access } from '../pages/access/ps2/Ps2Access.jsx';
import {
  PS2_PC_VIDEOS,
  PS2_URLS,
  classifyPs2Access,
  getEntitledPs2Catalogs,
  isMobileUserAgent,
} from '../pages/access/ps2/ps2Config.js';

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const VALID_TOKEN = `${b64({ alg: 'HS256' })}.${b64({ exp: 9999999999 })}.assinatura`;

function setupAuth(email = 'cliente.ps2@test.com', storeId = 600006) {
  localStorage.setItem(`storeLogoLabel_${storeId}`, 'Plataforma Playstation 2');
  storeUser({ id: 888, email, storeId }, VALID_TOKEN);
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
      return { data: { store: { checkout_logo_label: 'Plataforma Playstation 2' } } };
    }
    return { data: {} };
  });
  mock.method(api, 'post', async () => ({ data: { ok: true } }));
}

function renderPs2Route(initialEntry = '/access/ps2', props = { forceMobile: false }) {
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
          path: '/access/ps2',
          element: h(ProtectedRoute, null, h(Ps2Access, props)),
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

  const { getCapturedLoginUrl } = renderPs2Route('/access/ps2');

  assert.ok(screen.getByTestId('login-screen'), 'Visitante anonimo deve ir para /login');
  const loginUrl = getCapturedLoginUrl();
  assert.ok(loginUrl.startsWith('/login?'), 'Deve incluir query string de retorno');
  const params = new URLSearchParams(loginUrl.split('?')[1]);
  assert.equal(params.get('redirect'), '/access/ps2');
});

// EARS-2
test('test_autoriza_conta_com_direito_ps2', async (t) => {
  teardown(t);

  assert.equal(classifyPs2Access({ data: { success: true, systems: ['ps2'] } }), 'authorized');
  assert.equal(classifyPs2Access({ data: { success: true, systems: ['ps2_futebol'] } }), 'authorized');
  assert.equal(
    classifyPs2Access({ data: { success: true, systems: ['ps2patchs_gta_games'] } }),
    'authorized',
  );
  assert.equal(classifyPs2Access({ data: { success: true, systems: ['all'] } }), 'authorized');
  assert.equal(classifyPs2Access({ data: { success: true, systems: ['*'] } }), 'authorized');

  setupAuth('comprador.ps2@test.com', 600006);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['ps2'] },
  }));

  renderPs2Route('/access/ps2');

  await waitFor(() => {
    assert.ok(screen.getByTestId('device-chooser-view'));
  });
  assert.ok(screen.getByText(/Sistema PlayStation 2/i));
  assert.ok(screen.getByText(/Onde você vai jogar\?/i));
  assert.equal(screen.queryByRole('link', { name: /Ativar App/i }), null);
  assert.ok(screen.getByTestId('device-card-pc'));
  assert.ok(screen.getByTestId('device-card-android'));
  assert.ok(screen.getByTestId('device-card-ps2_console'));
  assert.ok(screen.getByTestId('device-card-xboxone_series'));
  assert.ok(screen.getByTestId('device-card-ios'));
  assert.ok(screen.getByTestId('device-card-ps3'));
  assert.equal(screen.queryByTestId('panel-pc'), null);
  assert.equal(screen.queryByTestId('panel-android'), null);
  assert.equal(screen.queryByTestId('panel-ps2-console'), null);
  assert.equal(screen.queryByTestId('panel-xboxone-series'), null);
});

// EARS-3
test('test_bloqueia_conta_sem_direito_ps2', async (t) => {
  teardown(t);
  setupAuth('sem.ps2@test.com', 600007);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['xbox360', 'snes'] },
  }));

  renderPs2Route('/access/ps2');

  await waitFor(() => {
    assert.ok(screen.getByTestId('ps2-denied'));
  });
  assert.ok(screen.getByText(/Acesso Restrito/i));
  assert.equal(screen.queryByTestId('legacy-drive-link'), null);
  assert.equal(screen.queryByTestId('device-card-pc'), null);

  const allLinks = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
  assert.ok(!allLinks.includes(PS2_URLS.pcInstaller));
  assert.ok(!allLinks.includes(PS2_URLS.androidApk));
  assert.ok(!allLinks.includes(PS2_URLS.ps2Companion));
  assert.ok(!allLinks.includes(PS2_URLS.legacyDrive));
  assert.ok(allLinks.includes('/area-cliente'), 'Deve oferecer retorno a Area do Cliente');
});

// EARS-4
test('test_falha_consulta_direitos_exibe_erro_e_nao_acesso_restrito', async (t) => {
  teardown(t);

  assert.equal(classifyPs2Access({ data: { success: false, message: 'db down' } }), 'error');
  assert.equal(classifyPs2Access({ error: new Error('network error') }), 'error');
  assert.equal(classifyPs2Access({ error: { response: { status: 500 } } }), 'error');
  assert.equal(classifyPs2Access({ error: { response: { status: 401 } } }), 'login');

  setupAuth('erro.rede@test.com', 600006);
  let calls = 0;
  mockSystemsApi(async () => {
    calls += 1;
    if (calls === 1) {
      const err = new Error('Server 500');
      err.response = { status: 500 };
      throw err;
    }
    return { data: { success: true, systems: ['ps2'] } };
  });

  renderPs2Route('/access/ps2');

  await waitFor(() => {
    assert.ok(screen.getByTestId('ps2-error'));
  });
  assert.equal(screen.queryByTestId('ps2-denied'), null, 'Nunca classificar erro como Acesso Restrito');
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
  setupAuth('leigo.ps2@test.com', 600006);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['ps2'] },
  }));

  renderPs2Route('/access/ps2', { forceMobile: false });

  await waitFor(() => {
    assert.ok(screen.getByTestId('device-chooser-view'));
  });

  // 1) PC
  fireEvent.click(screen.getByTestId('device-card-pc'));
  assert.ok(screen.getByTestId('panel-pc'));
  assert.equal(screen.queryByTestId('device-chooser-view'), null);
  assert.equal(screen.queryByTestId('panel-android'), null);
  assert.equal(screen.getByTestId('cta-pc-download').getAttribute('href'), PS2_URLS.pcInstaller);
  assert.ok(screen.getByTestId('pc-logged-email-hint').textContent.includes('leigo.ps2@test.com'));

  // Alternativa .zip / Linux recolhida ate expandir
  assert.equal(screen.queryByTestId('ps2-pc-alt-content'), null);
  fireEvent.click(screen.getByTestId('toggle-ps2-pc-alt'));
  assert.equal(screen.getByTestId('cta-pc-zip-download').getAttribute('href'), PS2_URLS.pcZip);

  // Videos embutidos no painel PC sob demanda (capa estatica primeiro, player ao clicar)
  assert.ok(screen.getByTestId('pc-tutorial-videos'));
  const posterMain = screen.getByTestId('video-poster-pc-main');
  const posterTips = screen.getByTestId('video-poster-pc-tips');
  assert.equal(screen.queryByTestId('video-player-pc-main'), null);
  assert.equal(screen.queryByTestId('video-player-pc-tips'), null);
  fireEvent.click(posterMain);
  const playerMain = screen.getByTestId('video-player-pc-main');
  assert.equal(playerMain.getAttribute('src'), PS2_PC_VIDEOS[0].src);
  assert.equal(playerMain.getAttribute('poster'), PS2_PC_VIDEOS[0].poster);
  fireEvent.click(posterTips);
  const playerTips = screen.getByTestId('video-player-pc-tips');
  assert.equal(playerTips.getAttribute('src'), PS2_PC_VIDEOS[1].src);
  assert.equal(playerTips.getAttribute('poster'), PS2_PC_VIDEOS[1].poster);
  assert.equal(screen.queryByTestId('video-player-pc-main'), null);

  // 2) Android
  fireEvent.click(screen.getByTestId('btn-back-step'));
  fireEvent.click(screen.getByTestId('device-card-android'));
  assert.ok(screen.getByTestId('panel-android'));
  assert.equal(screen.queryByTestId('panel-pc'), null);

  // 3) Console PS2
  fireEvent.click(screen.getByTestId('btn-back-step'));
  fireEvent.click(screen.getByTestId('device-card-ps2_console'));
  assert.ok(screen.getByTestId('panel-ps2-console'));
  assert.equal(screen.queryByTestId('panel-android'), null);

  // 4) Xbox One / Series
  fireEvent.click(screen.getByTestId('btn-back-step'));
  fireEvent.click(screen.getByTestId('device-card-xboxone_series'));
  const oneSeriesPanel = screen.getByTestId('panel-xboxone-series');
  assert.ok(oneSeriesPanel);
  assert.equal(screen.queryByTestId('xbsx2-direct-content'), null);
  assert.equal(
    screen.getByTestId('cta-xboxseries-ps2-guide').getAttribute('href'),
    PS2_URLS.xboxSeriesPs2Guide,
  );
  assert.equal(
    screen.getByTestId('cta-xboxone-ps2-guide').getAttribute('href'),
    PS2_URLS.xboxOnePs2Guide,
  );
  fireEvent.click(screen.getByTestId('toggle-xbsx2-direct'));
  assert.equal(
    screen.getByTestId('cta-xbsx2-series-download').getAttribute('href'),
    PS2_URLS.xbsx2Series,
  );
  assert.equal(
    screen.getByTestId('cta-xbsx2-one-download').getAttribute('href'),
    PS2_URLS.xbsx2One,
  );

  // 5) iPhone / iPad (iOS)
  fireEvent.click(screen.getByTestId('btn-back-step'));
  fireEvent.click(screen.getByTestId('device-card-ios'));
  assert.ok(screen.getByTestId('panel-ios'));
  assert.equal(screen.getByTestId('cta-ios-guide').getAttribute('href'), PS2_URLS.iosGuide);

  // 6) PS3 Desbloqueado
  fireEvent.click(screen.getByTestId('btn-back-step'));
  fireEvent.click(screen.getByTestId('device-card-ps3'));
  assert.ok(screen.getByTestId('panel-ps3'));
  assert.equal(screen.getByTestId('cta-ps3-video').getAttribute('href'), PS2_URLS.ps3Ps2Video);
  assert.equal(screen.getByTestId('cta-ps3-guide').getAttribute('href'), PS2_URLS.ps3Guide);
});

// EARS-6
test('test_protecao_celular_avisa_para_abrir_no_pc_antes_de_baixar_exe', async (t) => {
  teardown(t);

  assert.equal(isMobileUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8)'), true);
  assert.equal(isMobileUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), true);
  assert.equal(isMobileUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), false);

  setupAuth('celular.pc@test.com', 600006);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['ps2'] },
  }));

  renderPs2Route('/access/ps2', { forceMobile: true });

  await waitFor(() => {
    assert.ok(screen.getByTestId('device-card-pc'));
  });

  fireEvent.click(screen.getByTestId('device-card-pc'));
  assert.ok(screen.getByTestId('mobile-open-on-pc-notice'));
  assert.ok(screen.getByText(/Copiar link para abrir no computador/i));
});

// EARS-7
test('test_android_expoe_apk_e_orienta_sem_login', async (t) => {
  teardown(t);
  setupAuth('android.ps2@test.com', 600006);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['ps2'] },
  }));

  renderPs2Route('/access/ps2', { forceMobile: true });

  await waitFor(() => {
    assert.ok(screen.getByTestId('device-card-android'));
  });
  fireEvent.click(screen.getByTestId('device-card-android'));

  const panel = screen.getByTestId('panel-android');
  assert.equal(screen.getByTestId('cta-android-apk').getAttribute('href'), PS2_URLS.androidApk);
  assert.ok(panel.textContent.includes('não precisa de login nem senha'));
  assert.ok(panel.textContent.includes('64 bits'));
  assert.ok(screen.getByTestId('android-tvbox-notice').textContent.includes('TV Box'));
});

// EARS-8
test('test_ps2_console_prioriza_guia_e_exige_confirmacao_em_ja_conheco_ate_ver_guia', async (t) => {
  teardown(t);
  setupAuth('console.ps2@test.com', 600006);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['ps2'] },
  }));

  renderPs2Route('/access/ps2', { forceMobile: false });

  await waitFor(() => {
    assert.ok(screen.getByTestId('device-card-ps2_console'));
  });
  fireEvent.click(screen.getByTestId('device-card-ps2_console'));

  const panel = screen.getByTestId('panel-ps2-console');
  const initialHrefs = Array.from(panel.querySelectorAll('a')).map((a) => a.getAttribute('href'));

  assert.equal(screen.getByTestId('cta-ps2-guide').getAttribute('href'), PS2_URLS.ps2Guide);
  assert.equal(screen.queryByTestId('ps2-already-know-content'), null);
  assert.ok(!initialHrefs.includes(PS2_URLS.ps2Companion));

  // Abre "Ja conheco"
  fireEvent.click(screen.getByTestId('toggle-ps2-already-know'));
  const box = screen.getByTestId('ps2-already-know-content');
  const boxHrefs = Array.from(box.querySelectorAll('a')).map((a) => a.getAttribute('href'));
  assert.ok(boxHrefs.includes(PS2_URLS.ps2Companion));
  assert.ok(boxHrefs.includes('/acesso/ps2iso'));
  assert.ok(boxHrefs.includes('/acesso/ps2'));

  // Sem ter aberto o guia -> modal recomendando o guia primeiro
  fireEvent.click(screen.getByTestId('ready-ps2-companion'));
  assert.ok(screen.getByTestId('guide-warning-modal'));
  assert.ok(screen.getByText(/Recomendamos ver o guia primeiro/i));
  assert.equal(
    screen.getByTestId('guide-warning-confirm-proceed').getAttribute('href'),
    PS2_URLS.ps2Companion,
  );
  fireEvent.click(screen.getByTestId('guide-warning-cancel'));
  assert.equal(screen.queryByTestId('guide-warning-modal'), null);

  // Clicar no catalogo tambem abre aviso antes de ver o guia
  fireEvent.click(screen.getByTestId('ready-catalog-ps2iso'));
  assert.ok(screen.getByTestId('guide-warning-modal'));
  fireEvent.click(screen.getByTestId('guide-warning-cancel'));

  // Apos clicar no guia, nao exibe mais aviso
  fireEvent.click(screen.getByTestId('cta-ps2-guide'));
  assert.equal(localStorage.getItem('ps2GuideVisited'), '1');

  fireEvent.click(screen.getByTestId('ready-ps2-companion'));
  assert.equal(screen.queryByTestId('guide-warning-modal'), null);
});

// EARS-8 (usuario recorrente que ja abriu o guia antes)
test('test_ps2_console_usuario_que_ja_acessou_guia_antes_baixa_sem_aviso', async (t) => {
  teardown(t);
  setupAuth('recorrente.ps2@test.com', 600006);
  localStorage.setItem('ps2GuideVisited', '1');
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['ps2'] },
  }));

  renderPs2Route('/access/ps2', { forceMobile: false });

  await waitFor(() => {
    assert.ok(screen.getByTestId('device-card-ps2_console'));
  });
  fireEvent.click(screen.getByTestId('device-card-ps2_console'));
  fireEvent.click(screen.getByTestId('toggle-ps2-already-know'));
  fireEvent.click(screen.getByTestId('ready-ps2-companion'));

  assert.equal(screen.queryByTestId('guide-warning-modal'), null);
});

// EARS-9
test('test_modo_downloads_diretos_expoe_todos_links_oficiais', async (t) => {
  teardown(t);
  setupAuth('experiente.ps2@test.com', 600006);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['ps2', 'ps2_futebol', 'ps2patchs_gta_games'] },
  }));

  renderPs2Route('/access/ps2');

  await waitFor(() => {
    assert.ok(screen.getByTestId('tab-direct'));
  });
  fireEvent.click(screen.getByTestId('tab-direct'));

  const directView = screen.getByTestId('direct-downloads-view');
  const hrefs = Array.from(directView.querySelectorAll('a')).map((a) => a.getAttribute('href'));

  assert.ok(hrefs.includes(PS2_URLS.pcInstaller), 'Deve conter instalador PC');
  assert.ok(hrefs.includes(PS2_URLS.pcZip), 'Deve conter RGS .zip');
  assert.ok(hrefs.includes(PS2_URLS.androidApk), 'Deve conter APK Android');
  assert.ok(hrefs.includes(PS2_URLS.ps2Companion), 'Deve conter PS2 Companion');
  assert.ok(hrefs.includes(PS2_URLS.ps2Guide), 'Deve conter Guia PS2 OPL');
  assert.ok(hrefs.includes(PS2_URLS.xbsx2Series), 'Deve conter XBSX2 Series');
  assert.ok(hrefs.includes(PS2_URLS.xbsx2One), 'Deve conter XBSX2 One');
  assert.ok(hrefs.includes(PS2_URLS.xboxSeriesPs2Guide), 'Deve conter Guia Xbox Series PS2');
  assert.ok(hrefs.includes(PS2_URLS.xboxOnePs2Guide), 'Deve conter Guia Xbox One PS2');
  assert.ok(hrefs.includes(PS2_URLS.iosGuide), 'Deve conter Guia iOS');
  assert.ok(hrefs.includes(PS2_URLS.ps3Guide), 'Deve conter Guia PS3');
  assert.ok(hrefs.includes(PS2_URLS.ps3Ps2Video), 'Deve conter video PS3');
  assert.ok(hrefs.includes('/acesso/ps2iso'), 'Deve conter catalogo PS2 ISO');
  assert.ok(hrefs.includes('/acesso/ps2'), 'Deve conter catalogo PS2');
  assert.ok(hrefs.includes('/acesso/ps2_futebol'), 'Deve conter catalogo Futebol');
  assert.ok(hrefs.includes('/acesso/ps2patchs_gta_games'), 'Deve conter catalogo GTA');
  assert.ok(hrefs.includes(PS2_URLS.legacyDrive), 'Deve conter Drive legado');

  fireEvent.click(screen.getByTestId('btn-back-step'));
  assert.ok(screen.getByTestId('device-chooser-view'));
});

// EARS-10
test('test_catalogos_online_respeitam_direitos_da_conta', async (t) => {
  teardown(t);

  assert.deepEqual(
    getEntitledPs2Catalogs(['ps2']).map((c) => c.id),
    ['ps2iso', 'ps2'],
  );
  assert.deepEqual(
    getEntitledPs2Catalogs(['ps2', 'ps2_futebol']).map((c) => c.id),
    ['ps2iso', 'ps2', 'ps2_futebol'],
  );

  setupAuth('so.ps2@test.com', 600006);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['ps2'] },
  }));

  renderPs2Route('/access/ps2?modo=direto');

  await waitFor(() => {
    assert.ok(screen.getByTestId('online-catalogs-section'));
  });
  assert.ok(screen.getByTestId('catalog-link-ps2iso'));
  assert.ok(screen.getByTestId('catalog-link-ps2'));
  assert.equal(screen.queryByTestId('catalog-link-ps2_futebol'), null);
  assert.equal(screen.queryByTestId('catalog-link-ps2patchs_gta_games'), null);
});

// EARS-11
test('test_exibe_acesso_legado_drive_discreto', async (t) => {
  teardown(t);
  setupAuth('antigo.ps2@test.com', 600006);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['ps2'] },
  }));

  renderPs2Route('/access/ps2');

  await waitFor(() => {
    assert.ok(screen.getByTestId('legacy-drive-link'));
  });
  const driveLink = screen.getByTestId('legacy-drive-link');
  assert.equal(driveLink.getAttribute('href'), PS2_URLS.legacyDrive);
  assert.equal(driveLink.getAttribute('target'), '_blank');
  assert.ok(
    !PS2_URLS.legacyDrive.includes('/u/1/'),
    'Link legado nao deve forcar /u/1/ de conta Google',
  );
});

// ProductCard navega internamente para /access/ps2
test('test_product_card_navega_internamente_para_access_ps2', (t) => {
  teardown(t);

  assert.equal(
    resolveInternalAccessRoute('https://digitalmemberarea.digitalstoregames.com/access/ps2'),
    '/access/ps2',
  );

  const ps2Product = {
    productid: 9021115,
    title: 'Sistema Playstation 2',
    image: 'https://emulators.digitalstoregames.com/ps2/images/logo2.png',
    owned: true,
    deliverlink: 'https://digitalmemberarea.digitalstoregames.com/access/ps2',
  };
  render(
    h(
      MemoryRouter,
      null,
      h(ProductCard, { product: ps2Product, lang: 'ptbr', featuredHorizontal: true }),
    ),
  );
  const internalLink = screen.getByRole('link');
  assert.equal(internalLink.getAttribute('href'), '/access/ps2');
  assert.equal(internalLink.getAttribute('target'), null);
});
