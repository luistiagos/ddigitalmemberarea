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
import { MultigamesAccess } from '../pages/access/multigames/MultigamesAccess.jsx';
import {
  MULTIGAMES_ANDROID_VIDEO,
  MULTIGAMES_PC_VIDEOS,
  MULTIGAMES_TIZEN_VIDEO,
  MULTIGAMES_URLS,
  classifyMultigamesAccess,
  getMultigamesFlags,
  isMobileUserAgent,
} from '../pages/access/multigames/multigamesConfig.js';

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const VALID_TOKEN = `${b64({ alg: 'HS256' })}.${b64({ exp: 9999999999 })}.assinatura`;

function setupAuth(email = 'cliente.multi@test.com', storeId = 600004) {
  localStorage.setItem(`storeLogoLabel_${storeId}`, 'Plataforma Multigames');
  storeUser({ id: 999, email, storeId }, VALID_TOKEN);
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
      return { data: { store: { checkout_logo_label: 'Plataforma Multigames' } } };
    }
    return { data: {} };
  });
  mock.method(api, 'post', async () => ({ data: { ok: true } }));
}

function renderMultigamesRoute(
  initialEntry = '/access/multigames',
  props = { forceMobile: false },
) {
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
          path: '/access/multigames',
          element: h(ProtectedRoute, null, h(MultigamesAccess, props)),
        }),
        h(Route, { path: '/login', element: h(LoginSpy) }),
        h(Route, {
          path: '/area-cliente',
          element: h('div', { 'data-testid': 'customer-area' }, 'AREA DO CLIENTE'),
        }),
        h(Route, {
          path: '/acesso',
          element: h('div', { 'data-testid': 'acesso-hub' }, 'HUB SISTEMAS'),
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

  const { getCapturedLoginUrl } = renderMultigamesRoute('/access/multigames');

  assert.ok(screen.getByTestId('login-screen'), 'Visitante anonimo deve ir para /login');
  const loginUrl = getCapturedLoginUrl();
  assert.ok(loginUrl.startsWith('/login?'));
  const params = new URLSearchParams(loginUrl.split('?')[1]);
  assert.equal(params.get('redirect'), '/access/multigames');
});

// EARS-2
test('test_autoriza_conta_com_direito_multigames', async (t) => {
  teardown(t);

  assert.equal(
    classifyMultigamesAccess({ data: { success: true, systems: ['snes', 'megadrive', 'psx'] } }),
    'authorized',
  );
  assert.equal(
    classifyMultigamesAccess({ data: { success: true, systems: ['multigames'] } }),
    'authorized',
  );
  assert.equal(
    classifyMultigamesAccess({ data: { success: true, systems: ['all'] } }),
    'authorized',
  );
  assert.equal(
    classifyMultigamesAccess({ data: { success: true, systems: ['*'] } }),
    'authorized',
  );

  setupAuth('comprador.multi@test.com', 600004);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['snes', 'megadrive', 'psx', 'ps2', 'n64'] },
  }));

  renderMultigamesRoute('/access/multigames');

  await waitFor(() => {
    assert.ok(screen.getByTestId('device-chooser-view'));
  });
  assert.ok(screen.getByText(/Sistema Multigames/i));
  assert.ok(screen.getByText(/Onde você vai jogar\?/i));
  assert.equal(screen.queryByRole('link', { name: /Ativar App/i }), null);
  assert.ok(screen.getByTestId('device-card-pc'));
  assert.ok(screen.getByTestId('device-card-android'));
  assert.ok(screen.getByTestId('device-card-tvbox_smarttv'));
  assert.ok(screen.getByTestId('device-card-xboxone_series'));
  assert.ok(screen.getByTestId('device-card-gamestick'));
  assert.ok(screen.getByTestId('device-card-ios'));
  assert.ok(screen.getByTestId('device-card-ps3'));

  const playWebLink = screen.getByTestId('quick-play-web-link');
  assert.equal(playWebLink.getAttribute('href'), MULTIGAMES_URLS.playWeb);
  assert.equal(playWebLink.getAttribute('target'), '_blank');
  const romsHubLink = screen.getByTestId('quick-catalog-link');
  assert.equal(romsHubLink.getAttribute('href'), '/acesso');

  assert.equal(screen.queryByTestId('panel-pc'), null);
  assert.equal(screen.queryByTestId('panel-android'), null);
  assert.equal(screen.queryByTestId('panel-tvbox-smarttv'), null);
});

// EARS-3
test('test_bloqueia_conta_sem_direito_multigames', async (t) => {
  teardown(t);

  assert.equal(
    classifyMultigamesAccess({ data: { success: true, systems: ['ps2'] } }),
    'denied',
  );
  assert.equal(
    classifyMultigamesAccess({ data: { success: true, systems: ['snes', 'nes', 'n64'] } }),
    'denied',
  );
  assert.equal(
    classifyMultigamesAccess({ data: { success: true, systems: ['xbox360', 'xbox360rgh'] } }),
    'denied',
  );

  setupAuth('sem.multi@test.com', 600006);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['ps2'] },
  }));

  renderMultigamesRoute('/access/multigames');

  await waitFor(() => {
    assert.ok(screen.getByTestId('multigames-denied'));
  });
  assert.ok(screen.getByText(/Acesso Restrito/i));
  assert.equal(screen.queryByTestId('legacy-sheet-link'), null);
  assert.equal(screen.queryByTestId('device-card-pc'), null);

  const allLinks = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
  assert.ok(!allLinks.includes(MULTIGAMES_URLS.pcInstaller));
  assert.ok(!allLinks.includes(MULTIGAMES_URLS.androidRetroArm64Apk));
  assert.ok(!allLinks.includes(MULTIGAMES_URLS.playWeb));
  assert.ok(!allLinks.includes('/acesso'));
  assert.ok(!allLinks.includes(MULTIGAMES_URLS.legacySheet));
  assert.ok(allLinks.includes('/area-cliente'));
});

// EARS-4
test('test_falha_consulta_direitos_exibe_erro_e_nao_acesso_restrito', async (t) => {
  teardown(t);

  assert.equal(classifyMultigamesAccess({ data: { success: false, message: 'db down' } }), 'error');
  assert.equal(classifyMultigamesAccess({ error: new Error('network error') }), 'error');
  assert.equal(classifyMultigamesAccess({ error: { response: { status: 500 } } }), 'error');
  assert.equal(classifyMultigamesAccess({ error: { response: { status: 401 } } }), 'login');

  setupAuth('erro.rede@test.com', 600004);
  let calls = 0;
  mockSystemsApi(async () => {
    calls += 1;
    if (calls === 1) {
      const err = new Error('Server 500');
      err.response = { status: 500 };
      throw err;
    }
    return { data: { success: true, systems: ['snes', 'megadrive', 'psx'] } };
  });

  renderMultigamesRoute('/access/multigames');

  await waitFor(() => {
    assert.ok(screen.getByTestId('multigames-error'));
  });
  assert.equal(screen.queryByTestId('multigames-denied'), null);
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
  setupAuth('leigo.multi@test.com', 600004);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['snes', 'megadrive', 'psx', 'ps2'] },
  }));

  renderMultigamesRoute('/access/multigames', { forceMobile: false });

  await waitFor(() => {
    assert.ok(screen.getByTestId('device-chooser-view'));
  });

  // 1) PC
  fireEvent.click(screen.getByTestId('device-card-pc'));
  assert.ok(screen.getByTestId('panel-pc'));
  assert.ok(screen.getByTestId('pc-tutorial-videos'));
  const posterMain = screen.getByTestId('video-poster-pc-main');
  const posterTips = screen.getByTestId('video-poster-pc-tips');
  assert.equal(screen.queryByTestId('video-player-pc-main'), null);
  assert.equal(screen.queryByTestId('video-player-pc-tips'), null);
  fireEvent.click(posterMain);
  const playerMain = screen.getByTestId('video-player-pc-main');
  assert.equal(playerMain.getAttribute('src'), MULTIGAMES_PC_VIDEOS[0].src);
  assert.equal(playerMain.getAttribute('poster'), MULTIGAMES_PC_VIDEOS[0].poster);
  fireEvent.click(posterTips);
  const playerTips = screen.getByTestId('video-player-pc-tips');
  assert.equal(playerTips.getAttribute('src'), MULTIGAMES_PC_VIDEOS[1].src);
  assert.equal(playerTips.getAttribute('poster'), MULTIGAMES_PC_VIDEOS[1].poster);
  assert.equal(screen.queryByTestId('video-player-pc-main'), null);
  assert.equal(screen.queryByTestId('device-chooser-view'), null);
  assert.equal(
    screen.getByTestId('cta-pc-download').getAttribute('href'),
    MULTIGAMES_URLS.pcInstaller,
  );
  assert.ok(screen.getByTestId('pc-logged-email-hint').textContent.includes('leigo.multi@test.com'));
  fireEvent.click(screen.getByTestId('toggle-multigames-pc-alt'));
  assert.equal(
    screen.getByTestId('cta-pc-zip-download').getAttribute('href'),
    MULTIGAMES_URLS.pcZip,
  );

  // 2) Android
  fireEvent.click(screen.getByTestId('btn-back-step'));
  fireEvent.click(screen.getByTestId('device-card-android'));
  assert.ok(screen.getByTestId('panel-android'));
  assert.equal(screen.queryByTestId('panel-pc'), null);

  // 3) TV Box / Smart TV (inclui guia Samsung Tizen)
  fireEvent.click(screen.getByTestId('btn-back-step'));
  fireEvent.click(screen.getByTestId('device-card-tvbox_smarttv'));
  assert.ok(screen.getByTestId('panel-tvbox-smarttv'));
  assert.ok(screen.getByTestId('tv-samsung-tizen-guide'));
  assert.equal(screen.queryByTestId('panel-android'), null);

  // 3b) Atalho dedicado Smart TV Samsung (Tizen)
  fireEvent.click(screen.getByTestId('btn-back-step'));
  fireEvent.click(screen.getByTestId('device-card-tv_samsung_tizen'));
  assert.ok(screen.getByTestId('panel-tv-samsung-tizen'));
  assert.ok(screen.getByTestId('tv-samsung-tizen-guide'));
  assert.equal(
    screen.getByTestId('cta-tizen-play-web').getAttribute('href'),
    MULTIGAMES_URLS.tizenPlayWeb,
  );
  const tizenPoster = screen.getByTestId('video-poster-tv-samsung-tizen');
  assert.equal(screen.queryByTestId('video-player-tv-samsung-tizen'), null);
  fireEvent.click(tizenPoster);
  const tizenPlayer = screen.getByTestId('video-player-tv-samsung-tizen');
  assert.equal(tizenPlayer.getAttribute('src'), MULTIGAMES_TIZEN_VIDEO.src);
  assert.equal(tizenPlayer.getAttribute('poster'), MULTIGAMES_TIZEN_VIDEO.poster);

  // 4) Xbox One / Series
  fireEvent.click(screen.getByTestId('btn-back-step'));
  fireEvent.click(screen.getByTestId('device-card-xboxone_series'));
  assert.ok(screen.getByTestId('panel-xboxone-series'));
  assert.equal(screen.queryByTestId('panel-tvbox-smarttv'), null);

  // 5) Game Stick
  fireEvent.click(screen.getByTestId('btn-back-step'));
  fireEvent.click(screen.getByTestId('device-card-gamestick'));
  assert.ok(screen.getByTestId('panel-gamestick'));
  assert.equal(screen.queryByTestId('panel-xboxone-series'), null);

  // 6) iOS
  fireEvent.click(screen.getByTestId('btn-back-step'));
  fireEvent.click(screen.getByTestId('device-card-ios'));
  assert.ok(screen.getByTestId('panel-ios'));
  assert.equal(screen.getByTestId('cta-ios-guide').getAttribute('href'), MULTIGAMES_URLS.iosGuide);

  // 7) PS3
  fireEvent.click(screen.getByTestId('btn-back-step'));
  fireEvent.click(screen.getByTestId('device-card-ps3'));
  assert.ok(screen.getByTestId('panel-ps3'));
  assert.equal(screen.getByTestId('cta-ps3-guide').getAttribute('href'), MULTIGAMES_URLS.ps3Guide);
  assert.equal(
    screen.getByTestId('cta-ps3-video').getAttribute('href'),
    MULTIGAMES_URLS.ps3Ps2Video,
  );
});

// EARS-6
test('test_protecao_celular_avisa_para_abrir_no_pc_antes_de_baixar_exe', async (t) => {
  teardown(t);

  assert.equal(isMobileUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8)'), true);
  assert.equal(isMobileUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), false);

  setupAuth('celular.multi@test.com', 600004);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['snes', 'megadrive', 'psx'] },
  }));

  renderMultigamesRoute('/access/multigames', { forceMobile: true });

  await waitFor(() => {
    assert.ok(screen.getByTestId('device-card-pc'));
  });
  fireEvent.click(screen.getByTestId('device-card-pc'));
  assert.ok(screen.getByTestId('mobile-open-on-pc-notice'));
  assert.ok(screen.getByText(/Copiar link para abrir no computador/i));
});

// EARS-7
test('test_android_expoe_apps_e_condiciona_ps2_ao_direito', async (t) => {
  teardown(t);

  assert.deepEqual(getMultigamesFlags(['snes', 'megadrive', 'psx']), {
    hasPs2Access: false,
    hasXbox360Access: false,
  });
  assert.deepEqual(getMultigamesFlags(['snes', 'megadrive', 'psx', 'ps2', 'xbox360']), {
    hasPs2Access: true,
    hasXbox360Access: true,
  });

  // Conta SEM ps2
  setupAuth('sem.ps2@test.com', 600004);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['snes', 'megadrive', 'psx'] },
  }));
  const firstRender = renderMultigamesRoute('/access/multigames', { forceMobile: true });
  await waitFor(() => {
    assert.ok(screen.getByTestId('device-card-android'));
  });
  fireEvent.click(screen.getByTestId('device-card-android'));
  assert.equal(
    screen.getByTestId('cta-android-retro-arm64').getAttribute('href'),
    MULTIGAMES_URLS.androidRetroArm64Apk,
  );
  assert.ok(MULTIGAMES_URLS.androidRetroArm64Apk.endsWith('retro-game-system-conta-arm64.apk'));
  assert.ok(MULTIGAMES_URLS.androidRetroArmv7Apk.endsWith('retro-game-system-conta-armv7.apk'));
  assert.ok(
    screen.getByTestId('panel-android').textContent.includes('mesmo e-mail e senha desta página'),
  );
  assert.ok(
    screen.getByTestId('android-logged-email-hint').textContent.includes('sem.ps2@test.com'),
  );
  assert.ok(screen.getByTestId('android-tutorial-video'));
  const androidPoster = screen.getByTestId('video-poster-android-main');
  assert.equal(screen.queryByTestId('video-player-android-main'), null);
  fireEvent.click(androidPoster);
  const androidPlayer = screen.getByTestId('video-player-android-main');
  assert.equal(androidPlayer.getAttribute('src'), MULTIGAMES_ANDROID_VIDEO.src);
  assert.equal(androidPlayer.getAttribute('poster'), MULTIGAMES_ANDROID_VIDEO.poster);
  assert.equal(screen.queryByTestId('android-ps2-section'), null);
  fireEvent.click(screen.getByTestId('toggle-android-32bit'));
  assert.equal(
    screen.getByTestId('cta-android-retro-armv7').getAttribute('href'),
    MULTIGAMES_URLS.androidRetroArmv7Apk,
  );
  firstRender.unmount();
  mock.restoreAll();

  // Conta COM ps2
  setupAuth('com.ps2@test.com', 600004);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['snes', 'megadrive', 'psx', 'ps2'] },
  }));
  renderMultigamesRoute('/access/multigames', { forceMobile: true });
  await waitFor(() => {
    assert.ok(screen.getByTestId('device-card-android'));
  });
  fireEvent.click(screen.getByTestId('device-card-android'));
  assert.ok(screen.getByTestId('android-ps2-section'));
  assert.equal(
    screen.getByTestId('cta-android-ps2-apk').getAttribute('href'),
    MULTIGAMES_URLS.androidPs2Apk,
  );
});

// EARS-8
test('test_tvbox_destaca_downloader_e_armv7', async (t) => {
  teardown(t);
  setupAuth('tvbox@test.com', 600004);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['snes', 'megadrive', 'psx'] },
  }));

  renderMultigamesRoute('/access/multigames');
  await waitFor(() => {
    assert.ok(screen.getByTestId('device-card-tvbox_smarttv'));
  });
  fireEvent.click(screen.getByTestId('device-card-tvbox_smarttv'));

  const codeBox = screen.getByTestId('tv-downloader-code-box');
  assert.ok(codeBox.textContent.includes('2835763'));
  assert.equal(
    screen.getByTestId('cta-tvbox-armv7').getAttribute('href'),
    MULTIGAMES_URLS.androidRetroArmv7Apk,
  );
  assert.ok(
    screen.getByTestId('panel-tvbox-smarttv').textContent.includes('mesmo e-mail e senha desta página'),
  );
  assert.ok(screen.getByTestId('tvbox-hardware-notice').textContent.includes('Atari até PS1/N64'));
  assert.ok(screen.getByTestId('tv-samsung-tizen-guide'));
  assert.equal(
    screen.getByTestId('cta-tizen-play-web').getAttribute('href'),
    MULTIGAMES_URLS.tizenPlayWeb,
  );
});

// EARS-9
test('test_xbox_one_series_condiciona_xbsx2_e_xenia_ao_direito', async (t) => {
  teardown(t);

  // Conta Multigames pura (sem ps2 e sem xbox360)
  setupAuth('so.classicos@test.com', 600004);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['snes', 'megadrive', 'psx'] },
  }));
  const firstRender = renderMultigamesRoute('/access/multigames');
  await waitFor(() => {
    assert.ok(screen.getByTestId('device-card-xboxone_series'));
  });
  fireEvent.click(screen.getByTestId('device-card-xboxone_series'));
  assert.equal(
    screen.getByTestId('cta-xbox-play-web').getAttribute('href'),
    MULTIGAMES_URLS.xboxPlayWeb,
  );
  assert.equal(
    screen.getByTestId('cta-xbox-browser-guide').getAttribute('href'),
    MULTIGAMES_URLS.xboxBrowserGuide,
  );
  assert.equal(screen.queryByTestId('xbox-ps2-section'), null);
  assert.equal(screen.queryByTestId('xbox-xenia-section'), null);
  fireEvent.click(screen.getByTestId('toggle-xbox-dev-retroarch'));
  assert.equal(
    screen.getByTestId('cta-xbox-roms10gb').getAttribute('href'),
    MULTIGAMES_URLS.xboxRoms10GbZip,
  );
  firstRender.unmount();
  mock.restoreAll();

  // Conta completa (com ps2 e xbox360)
  setupAuth('completo@test.com', 600004);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['snes', 'megadrive', 'psx', 'ps2', 'xbox360'] },
  }));
  renderMultigamesRoute('/access/multigames');
  await waitFor(() => {
    assert.ok(screen.getByTestId('device-card-xboxone_series'));
  });
  fireEvent.click(screen.getByTestId('device-card-xboxone_series'));
  assert.ok(screen.getByTestId('xbox-ps2-section'));
  assert.equal(
    screen.getByTestId('cta-xbox-xbsx2-series').getAttribute('href'),
    MULTIGAMES_URLS.xbsx2Series,
  );
  assert.ok(screen.getByTestId('xbox-xenia-section'));
  assert.equal(
    screen.getByTestId('cta-xbox-xenia-uwp').getAttribute('href'),
    MULTIGAMES_URLS.xeniaUwp,
  );
});

// EARS-10
test('test_gamestick_alerta_microsd_e_expoe_pacote_10gb', async (t) => {
  teardown(t);
  setupAuth('gamestick@test.com', 600004);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['snes', 'megadrive', 'psx'] },
  }));

  renderMultigamesRoute('/access/multigames');
  await waitFor(() => {
    assert.ok(screen.getByTestId('device-card-gamestick'));
  });
  fireEvent.click(screen.getByTestId('device-card-gamestick'));

  const alert = screen.getByTestId('gamestick-safety-alert');
  assert.ok(alert.textContent.includes('não instala aplicativo (.apk)'));
  assert.ok(alert.textContent.includes('NUNCA formate o cartão MicroSD'));
  assert.equal(
    screen.getByTestId('cta-gamestick-pack').getAttribute('href'),
    MULTIGAMES_URLS.gameStickPackSheet,
  );
  assert.equal(screen.getByTestId('cta-gamestick-acesso').getAttribute('href'), '/acesso');
  assert.equal(
    screen.getByTestId('cta-gamestick-video-mobile').getAttribute('href'),
    MULTIGAMES_URLS.gameStickVideoMobile,
  );
  assert.equal(
    screen.getByTestId('cta-gamestick-video-pc').getAttribute('href'),
    MULTIGAMES_URLS.gameStickVideoPc,
  );
});

// EARS-11
test('test_modo_downloads_diretos_expoe_todos_links_oficiais', async (t) => {
  teardown(t);
  setupAuth('experiente.multi@test.com', 600004);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['snes', 'megadrive', 'psx', 'ps2', 'xbox360'] },
  }));

  renderMultigamesRoute('/access/multigames');
  await waitFor(() => {
    assert.ok(screen.getByTestId('tab-direct'));
  });
  fireEvent.click(screen.getByTestId('tab-direct'));

  const directView = screen.getByTestId('direct-downloads-view');
  const hrefs = Array.from(directView.querySelectorAll('a')).map((a) => a.getAttribute('href'));

  assert.ok(hrefs.includes(MULTIGAMES_URLS.playWeb));
  assert.ok(hrefs.includes(MULTIGAMES_URLS.pcInstaller));
  assert.ok(hrefs.includes(MULTIGAMES_URLS.pcZip));
  assert.ok(hrefs.includes(MULTIGAMES_URLS.androidRetroArm64Apk));
  assert.ok(hrefs.includes(MULTIGAMES_URLS.androidRetroArmv7Apk));
  assert.ok(hrefs.includes(MULTIGAMES_URLS.androidPs2Apk));
  assert.ok(hrefs.includes(MULTIGAMES_URLS.xboxPlayWeb));
  assert.ok(hrefs.includes(MULTIGAMES_URLS.xboxBrowserGuide));
  assert.ok(hrefs.includes(MULTIGAMES_URLS.xboxRoms10GbZip));
  assert.ok(hrefs.includes(MULTIGAMES_URLS.xbsx2Series));
  assert.ok(hrefs.includes(MULTIGAMES_URLS.xbsx2One));
  assert.ok(hrefs.includes(MULTIGAMES_URLS.xeniaUwp));
  assert.ok(hrefs.includes(MULTIGAMES_URLS.gameStickPackSheet));
  assert.ok(hrefs.includes(MULTIGAMES_URLS.iosGuide));
  assert.ok(hrefs.includes(MULTIGAMES_URLS.ps3Guide));
  assert.ok(hrefs.includes('/acesso'));
  assert.ok(hrefs.includes(MULTIGAMES_URLS.legacySheet));
  assert.equal(
    screen.getByTestId('direct-play-web-link').getAttribute('href'),
    MULTIGAMES_URLS.playWeb,
  );
  assert.equal(screen.getByTestId('catalog-link-hub').getAttribute('href'), '/acesso');

  fireEvent.click(screen.getByTestId('btn-back-step'));
  assert.ok(screen.getByTestId('device-chooser-view'));
});

// EARS-12
test('test_exibe_acesso_legado_planilha_discreto', async (t) => {
  teardown(t);
  setupAuth('antigo.multi@test.com', 600004);
  mockSystemsApi(async () => ({
    data: { success: true, systems: ['snes', 'megadrive', 'psx'] },
  }));

  renderMultigamesRoute('/access/multigames');

  await waitFor(() => {
    assert.ok(screen.getByTestId('legacy-sheet-link'));
  });
  const sheetLink = screen.getByTestId('legacy-sheet-link');
  assert.equal(sheetLink.getAttribute('href'), MULTIGAMES_URLS.legacySheet);
  assert.equal(sheetLink.getAttribute('target'), '_blank');
});

// ProductCard navega internamente para /access/multigames
test('test_product_card_navega_internamente_para_access_multigames', (t) => {
  teardown(t);

  assert.equal(
    resolveInternalAccessRoute('https://digitalmemberarea.digitalstoregames.com/access/multigames'),
    '/access/multigames',
  );

  const multiProduct = {
    productid: 9021111,
    title: 'Sistema Multigames',
    image: 'https://emulators.digitalstoregames.com/images/plataformamultigames.jpeg',
    owned: true,
    deliverlink: 'https://digitalmemberarea.digitalstoregames.com/access/multigames',
  };
  render(
    h(
      MemoryRouter,
      null,
      h(ProductCard, { product: multiProduct, lang: 'ptbr', featuredHorizontal: true }),
    ),
  );
  const internalLink = screen.getByRole('link');
  assert.equal(internalLink.getAttribute('href'), '/access/multigames');
  assert.equal(internalLink.getAttribute('target'), null);
});
