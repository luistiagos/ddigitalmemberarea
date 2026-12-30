/**
 * Fonte unica de URLs oficiais, metadados de aparelhos e regra de acesso
 * para a pagina de entrega da Plataforma Multigames (/access/multigames).
 */
import { isPlatformEntitled } from '@/services/accessService';
import { classifySystemAccess, isMobileUserAgent } from '../utils/deliveryAccess';

const PLAY_WEB_URL = 'https://play.digitalstoregames.com/';

export const MULTIGAMES_URLS = Object.freeze({
  // Arte do produto (servida de public/images/boxes/plataformamultigames.webp)
  productBoxImage: '/images/boxes/plataformamultigames.webp',
  productBoxFallback: 'https://emulators.digitalstoregames.com/images/plataformamultigames.jpeg',

  // Suporte oficial
  whatsappSupport: 'https://wa.me/5541996260115',

  // Acesso direto pelo site (jogar no navegador)
  playWeb: PLAY_WEB_URL,

  // PC / Notebook Windows (Retro Game System - edicao com conta)
  pcInstaller: 'https://versions.digitalstoregames.com/rgs/conta/Instalar-RetroGameSystem.exe',
  pcZip: 'https://versions.digitalstoregames.com/rgs/conta/RetroGameSystem.zip',
  pcVideoMainMp4:
    'https://emulators.digitalstoregames.com/guias/multigames/videos/tutorial-multigames-pc-instalar-jogar.mp4?v=20261216',
  pcVideoMainPoster:
    'https://emulators.digitalstoregames.com/guias/multigames/videos/tutorial-multigames-pc-instalar-jogar.jpg?v=20261216',
  pcVideoTipsMp4:
    'https://emulators.digitalstoregames.com/guias/multigames/videos/tutorial-multigames-pc-dicas-controles-espaco.mp4?v=20261216',
  pcVideoTipsPoster:
    'https://emulators.digitalstoregames.com/guias/multigames/videos/tutorial-multigames-pc-dicas-controles-espaco.jpg?v=20261216',

  // Celular / Tablet Android e Smart TV / TV Box (edicao com conta)
  androidRetroArm64Apk:
    'https://versions.digitalstoregames.com/RetroGameSystem/retro-game-system-conta-arm64.apk',
  androidRetroArmv7Apk:
    'https://versions.digitalstoregames.com/RetroGameSystem/retro-game-system-conta-armv7.apk',
  androidVideoMp4:
    'https://emulators.digitalstoregames.com/guias/multigames/videos/tutorial-retro-game-system-celular-android.mp4?v=20261229',
  androidVideoPoster:
    'https://emulators.digitalstoregames.com/guias/multigames/videos/tutorial-retro-game-system-celular-android.jpg?v=20261229',
  androidPs2Apk: 'https://versions.digitalstoregames.com/rgs/ps2fork/retrosystem-ps2.apk',
  tvDownloaderCode: '2835763',
  tizenPlayWeb: PLAY_WEB_URL,
  tizenBrowserVideoMp4:
    'https://emulators.digitalstoregames.com/guias/multigames/videos/tutorial-smart-tv-samsung-tizen-navegador.mp4?v=20261216',
  tizenBrowserVideoPoster:
    'https://emulators.digitalstoregames.com/guias/multigames/videos/tutorial-smart-tv-samsung-tizen-navegador.jpg?v=20261216',

  // Xbox One / Series S|X
  xboxPlayWeb: PLAY_WEB_URL,
  xboxBrowserGuide: 'https://emulators.digitalstoregames.com/guias/xbox/#jogo=retroarch',
  xboxRetroarchGuide: 'https://emulators.digitalstoregames.com/guias/xbox/5-classicos-retroarch.html',
  xboxRoms10GbZip: 'https://huggingface.co/datasets/luisluis123/lemusets/resolve/main/roms10gb.zip',

  // Xbox One / Series - PS2 (quando conta tem direito ps2)
  xboxSeriesPs2Guide: 'https://emulators.digitalstoregames.com/guias/xbox/#console=series&jogo=ps2',
  xboxOnePs2Guide: 'https://emulators.digitalstoregames.com/guias/xbox/#console=one&jogo=ps2',
  xbsx2Series: 'https://versions.digitalstoregames.com/rgs/xbsx2/xbsx2-series.msixbundle',
  xbsx2One: 'https://versions.digitalstoregames.com/rgs/xbsx2/xbsx2-one.msixbundle',

  // Xbox One / Series - Xbox 360 (quando conta tem direito xbox360)
  xboxSeriesXeniaGuide: 'https://emulators.digitalstoregames.com/guias/xbox/#console=series&jogo=xenia',
  xboxOneXeniaGuide: 'https://emulators.digitalstoregames.com/guias/xbox/#console=one&jogo=xenia',
  xeniaUwp: 'https://versions.digitalstoregames.com/rgs/xenia-uwp/xenia-uwp.msixbundle',

  // Game Stick (4K, 4K Lite, Lite X e similares)
  gameStickPackSheet:
    'https://docs.google.com/spreadsheets/d/1vOnhEuZd3QOgWGop9PfGnjlkKlHYfWoch7YbE_f6AcM/edit?usp=drive_web&ouid=110185509367214780897',
  gameStickVideoMobile: 'https://www.youtube.com/watch?v=Jqi1VLoCi3s&t=105s',
  gameStickVideoPc: 'https://www.youtube.com/watch?v=Us7pmMnwMaE&t=90s',

  // Outros aparelhos com guia oficial
  iosGuide:
    'https://docs.google.com/document/d/19l7EnRGX1PmjEp2v2i1DXhLd3zyNSp3xPIPerEKLZ_w/edit?usp=sharing',
  ps3Guide:
    'https://docs.google.com/document/d/1OSR0Ceq2HW0D_GHmgNpoFBGjfSMFrU5X-HV-dzmxl_o/edit?usp=drive_link',
  ps3Ps2Video: 'https://youtu.be/iU9jJAeB8ks',

  // Acesso legado (planilha oficial da Plataforma Multigames)
  legacySheet:
    'https://docs.google.com/spreadsheets/d/1icpqRGMOSNQa-xg4KoOcSgxOPDonbHsQJ8VbgFbZlRw/edit?gid=1047109',
});

export const MULTIGAMES_PC_VIDEOS = Object.freeze([
  {
    id: 'pc-main',
    isPrimary: true,
    pill: 'Vídeo 1 · Comece por aqui',
    title: 'Da página até abrir o primeiro jogo no PC',
    description:
      'Baixar o instalador, passar pelo aviso do Windows, entrar com seu e-mail, buscar jogos, escolher versão e baixar as capas.',
    duration: '6:25 min',
    src: MULTIGAMES_URLS.pcVideoMainMp4,
    poster: MULTIGAMES_URLS.pcVideoMainPoster,
    alt: 'Capa do vídeo 1: Retro Game System no PC — como instalar, entrar e jogar no Sistema Multigames',
    ariaLabel: 'Assistir vídeo 1: Da página até abrir o primeiro jogo no PC (6:25 min)',
  },
  {
    id: 'pc-tips',
    isPrimary: false,
    pill: 'Vídeo 2 · Dicas e ajustes',
    title: 'Controles, teclado, 2 jogadores e espaço em disco',
    description:
      'Mapear controle (dica da Hotkey) e teclado, configurar 2 jogadores, liberar espaço sem perder o progresso, atualizar e abrir o manual.',
    duration: '2:35 min',
    src: MULTIGAMES_URLS.pcVideoTipsMp4,
    poster: MULTIGAMES_URLS.pcVideoTipsPoster,
    alt: 'Capa do vídeo 2: Controles, teclado, 2 jogadores e liberar espaço no Sistema Multigames',
    ariaLabel: 'Assistir vídeo 2: Controles, teclado, 2 jogadores e espaço em disco (2:35 min)',
  },
]);

export const MULTIGAMES_ANDROID_VIDEO = Object.freeze({
  id: 'android-main',
  isPrimary: true,
  pill: 'Vídeo Passo a Passo · Celular Android',
  title: 'Como instalar, entrar na conta, baixar jogos e jogar no celular',
  description:
    'Instalar o aplicativo, entrar com seu e-mail e senha, usar em pé ou na horizontal, baixar jogos, salvar progresso, ativar Modo HD e tela cheia (fullscreen).',
  duration: '5:15 min',
  src: MULTIGAMES_URLS.androidVideoMp4,
  poster: MULTIGAMES_URLS.androidVideoPoster,
  alt: 'Capa do vídeo: Retro Game System no Celular Android — como instalar, entrar na conta, baixar e jogar',
  ariaLabel: 'Assistir vídeo: Como instalar, entrar na conta, baixar jogos e jogar no celular (5:15 min)',
});

export const MULTIGAMES_TIZEN_VIDEO = Object.freeze({
  id: 'tv-samsung-tizen',
  isPrimary: true,
  pill: 'Guia em Vídeo · Smart TV Samsung (Tizen)',
  title: 'Jogue Clássicos pelo Navegador da TV',
  description:
    'Para TVs Samsung sem Android: abra o app Internet, acesse play.digitalstoregames.com, entre por e-mail ou QR Code e conecte seu controle.',
  duration: '3:11 min',
  src: MULTIGAMES_URLS.tizenBrowserVideoMp4,
  poster: MULTIGAMES_URLS.tizenBrowserVideoPoster,
  alt: 'Capa do vídeo: Smart TV Samsung (Tizen) — Jogue Clássicos pelo Navegador em play.digitalstoregames.com',
  ariaLabel: 'Assistir vídeo: Smart TV Samsung Tizen pelo Navegador (3:11 min)',
});

export const MULTIGAMES_CORE_PLATFORMS = Object.freeze([
  { id: 'snes', mnemonic: 'snes' },
  { id: 'megadrive', mnemonic: 'megadrive' },
  { id: 'psx', mnemonic: 'psx' },
]);

export const MULTIGAMES_DEVICES = Object.freeze([
  {
    id: 'pc',
    title: 'PC ou Notebook',
    subtitle: 'Baixar e jogar no computador',
  },
  {
    id: 'android',
    title: 'Celular ou Tablet Android',
    subtitle: 'Aplicativos prontos direto no celular',
  },
  {
    id: 'tvbox_smarttv',
    title: 'Smart TV ou TV Box',
    subtitle: 'TV Android / Fire TV (app) e Samsung Tizen (navegador)',
  },
  {
    id: 'xboxone_series',
    title: 'Xbox One ou Series',
    subtitle: 'Clássicos direto no navegador e mais',
  },
  {
    id: 'gamestick',
    title: 'Game Stick (4K / Lite)',
    subtitle: 'Colocar os jogos no cartão MicroSD',
  },
]);

export const MULTIGAMES_SECONDARY_DEVICES = Object.freeze([
  {
    id: 'tv_samsung_tizen',
    title: 'Smart TV Samsung (Tizen)',
  },
  {
    id: 'ios',
    title: 'iPhone / iPad (iOS)',
  },
  {
    id: 'ps3',
    title: 'PS3 Desbloqueado',
  },
]);

export { isMobileUserAgent };

/**
 * Classifica se o usuario tem direito a pagina de entrega do Sistema Multigames.
 * Exige `all`/`*`/`multigames` ou os 3 pilares do acervo (`snes`, `megadrive`, `psx`)
 * para nao liberar para contas que compraram apenas um console avulso.
 *
 * @param {{ data?: { success?: boolean, systems?: string[] } | null, error?: any }} params
 * @returns {'authorized' | 'denied' | 'error' | 'login'}
 */
export function classifyMultigamesAccess(params = {}) {
  const systems = Array.isArray(params?.data?.systems) ? params.data.systems : [];
  if (
    params?.data?.success === true &&
    systems.some((s) => String(s || '').trim().toLowerCase() === 'multigames')
  ) {
    return 'authorized';
  }
  return classifySystemAccess(MULTIGAMES_CORE_PLATFORMS, params, { requireAll: true });
}

/**
 * Flags de sistemas pesados condicionais presentes na conta Multigames.
 * @param {string[]} userSystems
 */
export function getMultigamesFlags(userSystems) {
  const list = Array.isArray(userSystems) ? userSystems : [];
  return {
    hasPs2Access: isPlatformEntitled({ id: 'ps2', mnemonic: 'ps2' }, list),
    hasXbox360Access:
      isPlatformEntitled({ id: 'xbox360', mnemonic: 'xbox360' }, list) ||
      isPlatformEntitled({ id: 'xbox360rgh', mnemonic: 'xbox360rgh' }, list),
  };
}
