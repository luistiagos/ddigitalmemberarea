// [T4] Testes que RENDERIZAM PlatformCatalog e AcessoHub (jsdom + testing-library,
// .jsx carregado pelo loader de src/tests/setup). Provam a ligacao no componente que os
// testes de funcao pura nao alcancam: tela de erro x "Acesso Restrito", retry que refaz a
// verificacao, 401 -> login com caminho de retorno, e telemetria com a mensagem do backend.
// docs/modules/area-membros/bugs/2026-11-03-falha-na-consulta-de-direitos-vira-acesso-restrito-no-catalogo.md
import './setup/dom.js';
import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import api from '../services/api.js';
import axios from 'axios';
import { PlatformCatalog } from '../pages/access/PlatformCatalog.jsx';
import { AcessoHub } from '../pages/access/AcessoHub.jsx';
import { GameCard } from '../pages/access/components/GameCard.jsx';
import { GameModal } from '../pages/access/components/GameModal.jsx';
import { ARCHIVE_PROXY_URL } from '../pages/access/utils/catalogProcessor.js';

const CATALOG = '/acesso/ps2';
const HUB = '/acesso';

function httpError(status) {
  const err = new Error(`Request failed with status code ${status}`);
  err.response = { status, data: { error: 'x', message: 'y' } };
  return err;
}

let loginLocation = null;
function LoginProbe() {
  const loc = useLocation();
  loginLocation = `${loc.pathname}${loc.search}`;
  return h('div', null, 'TELA DE LOGIN');
}

function renderAt(path) {
  return render(
    h(MemoryRouter, { initialEntries: [path] },
      h(Routes, null,
        h(Route, { path: '/acesso', element: h(AcessoHub) }),
        h(Route, { path: '/acesso/:platformId', element: h(PlatformCatalog) }),
        h(Route, { path: '/login', element: h(LoginProbe) }),
      ),
    ),
  );
}

// Telemetria: logError faz fetch(`/logErr?...message=...`). Captura as mensagens enviadas.
let telemetry = [];
function installFetchSpy() {
  telemetry = [];
  return mock.method(globalThis, 'fetch', async (url) => {
    const u = new URL(String(url));
    if (u.pathname.endsWith('/logErr')) {
      telemetry.push({ method: u.searchParams.get('method'), message: u.searchParams.get('message') });
    }
    return { ok: true };
  });
}

function setup(t, getImpl) {
  localStorage.setItem('authToken', 'tok');
  localStorage.setItem('userEmail', 'cliente@example.com');
  loginLocation = null;
  const get = mock.method(api, 'get', getImpl);
  const f = installFetchSpy();
  const quiet = mock.method(console, 'error', () => {}); // as telas logam o erro esperado
  t.after(() => {
    cleanup();
    get.mock.restore();
    f.mock.restore();
    quiet.mock.restore();
    localStorage.clear();
  });
  return get;
}

for (const [name, path] of [['catalogo', CATALOG], ['Hub', HUB]]) {
  test(`${name}: 500 mostra erro com "Tentar Novamente", nunca "Acesso Restrito", e vai a telemetria`, async (t) => {
    setup(t, async () => { throw httpError(500); });
    renderAt(path);
    await screen.findByText('Tentar Novamente');
    assert.equal(screen.queryByText('Acesso Restrito'), null);
    await waitFor(() => assert.equal(telemetry.length, 1));
    assert.match(telemetry[0].message, /^\[HTTP 500\] Request failed with status code 500/);
  });

  test(`${name}: falha de rede mostra erro com "Tentar Novamente" e vai a telemetria`, async (t) => {
    setup(t, async () => { throw new Error('Network Error'); });
    renderAt(path);
    await screen.findByText('Tentar Novamente');
    assert.equal(screen.queryByText('Acesso Restrito'), null);
    await waitFor(() => assert.equal(telemetry.length, 1));
    assert.match(telemetry[0].message, /^\[HTTP no_response\] Network Error/);
  });

  test(`${name}: 200 success:false mostra erro e leva a mensagem do backend a telemetria`, async (t) => {
    setup(t, async () => ({ data: { success: false, message: 'Assinatura cancelada' } }));
    renderAt(path);
    await screen.findByText('Tentar Novamente');
    assert.equal(screen.queryByText('Acesso Restrito'), null);
    await waitFor(() => assert.equal(telemetry.length, 1));
    assert.match(telemetry[0].message, /Falha na consulta de direitos \(Assinatura cancelada\)/);
  });

  test(`${name}: 401 limpa a sessao e vai ao login com o caminho de retorno, sem telemetria`, async (t) => {
    setup(t, async () => { throw httpError(401); });
    renderAt(path);
    await screen.findByText('TELA DE LOGIN');
    assert.equal(loginLocation, `/login?redirect=${encodeURIComponent(path)}`);
    assert.equal(localStorage.getItem('authToken'), null);
    assert.equal(telemetry.length, 0);
  });
}

test('catalogo: "Tentar Novamente" refaz a consulta de direitos', async (t) => {
  const get = setup(t, async () => { throw httpError(500); });
  renderAt(CATALOG);
  fireEvent.click(await screen.findByText('Tentar Novamente'));
  await waitFor(() => assert.equal(get.mock.callCount(), 2));
  assert.ok(get.mock.calls.every((c) => c.arguments[0] === '/api/app/user/systems'));
  await screen.findByText('Tentar Novamente');
});

test('Hub: "Tentar Novamente" refaz a consulta e mostra os sistemas liberados', async (t) => {
  let n = 0;
  const get = setup(t, async () => {
    n += 1;
    if (n === 1) throw httpError(500);
    return { data: { success: true, systems: ['ps2', 'atomiswave'] } };
  });
  renderAt(HUB);
  fireEvent.click(await screen.findByText('Tentar Novamente'));
  await screen.findByText(/3 sistemas liberados/);
  assert.equal(get.mock.callCount(), 2);
});

test('catalogo: sucesso sem o sistema mostra "Acesso Restrito" e nao vai a telemetria', async (t) => {
  setup(t, async () => ({ data: { success: true, systems: ['atomiswave'] } }));
  renderAt(CATALOG);
  await screen.findByText('Acesso Restrito');
  assert.equal(screen.queryByText('Tentar Novamente'), null);
  assert.equal(telemetry.length, 0);
});

test('GameCard e GameModal: links do Archive.org usam o proxy autenticado e links diretos nao sao alterados', async (t) => {
  t.after(() => cleanup());
  const rawArchive = 'https://archive.org/download/psvita/Game.zip';
  const expectedProxy = `${ARCHIVE_PROXY_URL}?url=${encodeURIComponent(rawArchive)}`;
  const rawHf = 'https://huggingface.co/datasets/luistiagos/roms/resolve/main/ps2/Game.chd';

  const archiveGame = {
    id: 'psvita_game',
    displayTitle: 'Game Vita',
    bestSizeFormatted: '100 MB',
    versions: [{ rawPath: 'psvita/Game.zip', link: rawArchive, sizeFormatted: '100 MB', format: 'ZIP', region: 'USA' }],
  };
  const platform = { id: 'psvita', shortName: 'PS Vita', name: 'PlayStation Vita', caseClass: 'case-psvita' };

  render(h(GameCard, { game: archiveGame, platform, viewMode: 'grid', onSelectGame: () => {} }));
  const cardLink = screen.getByTitle('Baixar Game Vita');
  assert.equal(cardLink.getAttribute('href'), expectedProxy);
  cleanup();

  const mixedGame = {
    id: 'ps2_game',
    displayTitle: 'Game PS2',
    bestSizeFormatted: '2 GB',
    versions: [
      { rawPath: 'ps2/Game.chd', link: rawHf, sizeFormatted: '2 GB', format: 'CHD', region: 'USA' },
      { rawPath: 'ps2/Game.iso', link: rawArchive, sizeFormatted: '4 GB', format: 'ISO', region: 'USA' },
    ],
  };
  render(h(GameModal, { game: mixedGame, platform, onClose: () => {}, onShowToast: () => {} }));
  const modalBtn = screen.getByText(/Baixar Jogo/).closest('a');
  assert.equal(modalBtn.getAttribute('href'), rawHf);
  fireEvent.click(screen.getByText('ps2/Game.iso'));
  assert.equal(modalBtn.getAttribute('href'), expectedProxy);
});

// docs/modules/area-membros/bugs/2026-12-19-catalogo-acesso-entrega-primeiro-link-temporario-vencido-e-o-download-da-403.md
test('GameCard e GameModal: jogo so com link temporario avisa no lugar do botao de baixar', async (t) => {
  t.after(() => cleanup());
  const game = {
    id: 'ps3_x',
    displayTitle: 'Jogo X',
    versions: [{ rawPath: 'Jogo X.zip', link: 'https://cdn.psgamedl.com/PS3-DEC/X.zip?e=1&s=x', format: 'ZIP', region: 'USA' }],
  };
  const platform = { id: 'ps3', shortName: 'PS3', name: 'PlayStation 3' };
  for (const viewMode of ['grid', 'list']) {
    render(h(GameCard, { game, platform, viewMode, onSelectGame: () => {} }));
    assert.ok(screen.getByText('Sem download no momento'));
    assert.equal(screen.queryByTitle('Baixar Jogo X'), null);
    cleanup();
  }
  render(h(GameModal, { game, platform, onClose: () => {}, onShowToast: () => {} }));
  assert.ok(screen.getByText('Este jogo está sem link de download no momento.'));
  assert.equal(screen.queryByText(/Baixar Jogo/), null);
  assert.equal(screen.queryByText(/Copiar Link/), null);
});

// docs/modules/area-membros/bugs/2026-12-10-download-pelo-catalogo-da-area-do-cliente-salva-o-arquivo-com-percent-20-no-nome.md
test('GameModal: versao do HF mostra o nome certo, copia o nome e avisa do %20; Archive nao mostra', async (t) => {
  const copiedTexts = [];
  const toasts = [];
  const hadClipboard = Object.prototype.hasOwnProperty.call(navigator, 'clipboard');
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async (text) => { copiedTexts.push(text); } },
    configurable: true,
  });
  t.after(() => {
    cleanup();
    if (!hadClipboard) delete navigator.clipboard;
  });

  const rawHf = 'https://huggingface.co/datasets/luistiagos/psxchd/resolve/main/Gex%20%28Europe%29.chd?download=true';
  const rawArchive = 'https://archive.org/download/psx/Gex%20%28USA%29.chd';
  const game = {
    id: 'psx_gex',
    displayTitle: 'Gex',
    bestSizeFormatted: '114 MB',
    versions: [
      { rawPath: 'Gex (Europe).chd', link: rawHf, sizeFormatted: '114 MB', format: 'CHD', region: 'Europa' },
      { rawPath: 'Gex (USA).chd', link: rawArchive, sizeFormatted: '114 MB', format: 'CHD', region: 'USA' },
    ],
  };
  const platform = { id: 'psx', shortName: 'PS1', name: 'PlayStation 1', caseClass: 'case-psx' };
  render(h(GameModal, { game, platform, onClose: () => {}, onShowToast: (m) => toasts.push(m) }));

  // nome certo + nome com que o navegador salva hoje
  assert.ok(screen.getByText('Gex (Europe).chd', { selector: 'strong' }));
  assert.ok(screen.getByText('Gex%20%28Europe%29.chd'));
  assert.ok(screen.getByText(/é só renomear para o nome acima/));
  // o link do botao nao muda
  assert.equal(screen.getByText(/Baixar Jogo/).closest('a').getAttribute('href'), rawHf);

  fireEvent.click(screen.getByText('Copiar nome'));
  await screen.findByText('Copiado');
  assert.deepEqual(copiedTexts, ['Gex (Europe).chd']);
  assert.deepEqual(toasts, ['Nome do arquivo copiado!']);

  // versao do Archive: o bloco some
  fireEvent.click(screen.getByText('Gex (USA).chd'));
  assert.equal(screen.queryByText('Copiar nome'), null);
  assert.equal(screen.queryByText(/é só renomear/), null);
});

test('GameModal: nome do HF sem caractere codificado mostra o nome sem o aviso', async (t) => {
  t.after(() => cleanup());
  const game = {
    id: 'ps2_game',
    displayTitle: 'Game',
    versions: [{ rawPath: 'ps2/Game.chd', link: 'https://huggingface.co/datasets/luistiagos/roms/resolve/main/ps2/Game.chd', format: 'CHD' }],
  };
  render(h(GameModal, { game, platform: { id: 'ps2', name: 'PS2' }, onClose: () => {}, onShowToast: () => {} }));
  assert.ok(screen.getByText('Game.chd', { selector: 'strong' }));
  assert.ok(screen.getByText('Copiar nome'));
  assert.equal(screen.queryByText(/é só renomear/), null);
});

// docs/modules/area-membros/bugs/2026-12-07-cliente-rgh-baixa-iso-do-catalogo-xbox-360-no-lugar-do-xbox-360-rgh-e-ninguem-avisa.md
// O catalogo Xbox 360 e de imagens de disco (.iso), que a Aurora nao abre. O aviso sai no banner do
// proprio catalogo; o link ao Xbox 360 RGH so para quem tem esse direito (o pacote 601100 nao tem).
for (const [nome, sistemas, comLink] of [
  ['com o direito ao RGH mostra o aviso e o link', ['xbox360', 'xbox360rgh'], true],
  ['sem o direito ao RGH mostra o aviso sem o link', ['xbox360'], false],
]) {
  test(`catalogo Xbox 360: ${nome}`, async (t) => {
    setup(t, async () => ({ data: { success: true, systems: sistemas } }));
    const post = mock.method(axios, 'post', async () => ({ data: { entries: [] } }));
    t.after(() => post.mock.restore());
    renderAt('/acesso/xbox360');

    const aviso = await screen.findByRole('note');
    assert.match(aviso.textContent, /imagens de disco \(\.iso\)/);
    assert.match(aviso.textContent, /Aurora/);
    const link = screen.queryByRole('link', { name: 'Abrir o catálogo Xbox 360 RGH' });
    if (comLink) {
      assert.ok(link);
      assert.equal(link.getAttribute('href'), '/acesso/xbox360rgh');
    } else {
      assert.equal(link, null);
    }
    assert.equal(screen.queryByText('Acesso Restrito'), null);
  });
}

test('catalogo Xbox 360 RGH: sem aviso de ISO', async (t) => {
  setup(t, async () => ({ data: { success: true, systems: ['xbox360rgh'] } }));
  const post = mock.method(axios, 'post', async () => ({ data: { entries: [] } }));
  t.after(() => post.mock.restore());
  renderAt('/acesso/xbox360rgh');
  await screen.findByText(/formato extraído pronto/);
  assert.equal(screen.queryByRole('note'), null);
});

// docs/modules/area-membros/changes/2026-12-14-catalogo-ps2iso-opl/spec.md
test('catalogo PlayStation 2: mostra aviso de OPL com link para /acesso/ps2iso e mantem jogos CHD intactos', async (t) => {
  setup(t, async () => ({ data: { success: true, systems: ['ps2'] } }));
  const post = mock.method(axios, 'post', async () => ({
    data: {
      entries: [
        { path: 'God of War (USA).chd', link: 'https://huggingface.co/datasets/luisluis123/ps2chd/resolve/main/God%20of%20War.chd', cover2d_url: 'https://cdn/gow.png' },
        { path: 'Grand Theft Auto - San Andreas (BR).iso', link: 'https://huggingface.co/datasets/luisluis123/ps2mod/resolve/main/GTA.iso', cover2d_url: 'https://cdn/gta.png' },
      ],
    },
  }));
  t.after(() => post.mock.restore());
  renderAt('/acesso/ps2');

  const aviso = await screen.findByRole('note');
  assert.match(aviso.textContent, /\.chd/i);
  assert.match(aviso.textContent, /OPL/);
  const link = screen.getByRole('link', { name: 'Abrir o catálogo PlayStation 2 ISO (OPL)' });
  assert.equal(link.getAttribute('href'), '/acesso/ps2iso');
  // /acesso/ps2 segue inalterado com os dois jogos (incluindo o CHD)
  await screen.findByText('God of War');
  await screen.findByText('Grand Theft Auto - San Andreas');
  assert.equal(screen.queryByText('Acesso Restrito'), null);
});

test('catalogo PlayStation 2: clicar no link do aviso navega para /acesso/ps2iso sem aviso e filtrando CHD', async (t) => {
  setup(t, async () => ({ data: { success: true, systems: ['ps2'] } }));
  const post = mock.method(axios, 'post', async () => ({
    data: {
      entries: [
        { path: 'God of War (USA).chd', link: 'https://huggingface.co/datasets/luisluis123/ps2chd/resolve/main/God%20of%20War.chd', cover2d_url: 'https://cdn/gow.png' },
        { path: '007 - Quantum of Solace (USA).iso', link: 'https://archive.org/download/ps2-redump-usa-chd-part-0/007.chd', cover2d_url: 'https://cdn/007.png' },
        { path: 'Grand Theft Auto - San Andreas (BR).iso', link: 'https://huggingface.co/datasets/luisluis123/ps2mod/resolve/main/GTA.iso', cover2d_url: 'https://cdn/gta.png' },
      ],
    },
  }));
  t.after(() => post.mock.restore());
  renderAt('/acesso/ps2');

  await screen.findByText('God of War');
  const link = screen.getByRole('link', { name: 'Abrir o catálogo PlayStation 2 ISO (OPL)' });
  fireEvent.click(link);

  await screen.findByText(/apenas em formato ISO \(sem CHD\)/);
  assert.equal(screen.queryByRole('note'), null);
  await screen.findByText('Grand Theft Auto - San Andreas');
  assert.equal(screen.queryByText('God of War'), null);
  assert.equal(screen.queryByText('007 - Quantum of Solace'), null);
  assert.equal(post.mock.calls.every((c) => c.arguments[1]?.mnemonicos?.[0]?.name === 'ps2'), true);
});

test('catalogo PlayStation 2 ISO (OPL): sem direito a ps2 mostra Acesso Restrito', async (t) => {
  setup(t, async () => ({ data: { success: true, systems: ['wii', 'xbox360'] } }));
  renderAt('/acesso/ps2iso');
  await screen.findByText('Acesso Restrito');
});
