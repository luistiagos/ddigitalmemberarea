/**
 * Fonte unica de URLs oficiais, catalogos, metadados de aparelhos e regra de acesso
 * para a pagina de entrega da Plataforma PlayStation 2 (/access/ps2).
 */
import {
  classifySystemAccess,
  getEntitledCatalogs,
  isMobileUserAgent,
} from '../utils/deliveryAccess';

export const PS2_URLS = Object.freeze({
  // Arte do produto (servida de public/images/boxes/ps2.webp)
  productBoxImage: '/images/boxes/ps2.webp',
  productBoxFallback: 'https://emulators.digitalstoregames.com/ps2/images/logo2.png',

  // Suporte oficial
  whatsappSupport: 'https://wa.me/5541996260115',

  // PC / Notebook Windows (Retro Game System - edicao com conta)
  pcInstaller: 'https://versions.digitalstoregames.com/rgs/conta/Instalar-RetroGameSystem.exe',
  pcZip: 'https://versions.digitalstoregames.com/rgs/conta/RetroGameSystem.zip',
  pcVideoMainMp4: 'https://emulators.digitalstoregames.com/guias/ps2/videos/tutorial-ps2-pc-instalar-jogar.mp4?v=20261216',
  pcVideoMainPoster: 'https://emulators.digitalstoregames.com/guias/ps2/videos/tutorial-ps2-pc-instalar-jogar.jpg?v=20261216',
  pcVideoTipsMp4: 'https://emulators.digitalstoregames.com/guias/ps2/videos/tutorial-ps2-pc-dicas-controles-espaco.mp4?v=20261216',
  pcVideoTipsPoster: 'https://emulators.digitalstoregames.com/guias/ps2/videos/tutorial-ps2-pc-dicas-controles-espaco.jpg?v=20261216',

  // Celular / Tablet Android (RetroSystem PS2 - exclusivo PS2, sem login)
  androidApk: 'https://versions.digitalstoregames.com/rgs/ps2fork/retrosystem-ps2.apk',

  // Console PlayStation 2 fisico (OPL via pendrive/HD)
  ps2Guide: 'https://emulators.digitalstoregames.com/guias/ps2/',
  ps2Companion: 'https://versions.digitalstoregames.com/PS2Companion/ps2companion.exe',

  // Xbox One / Series S|X (Modo Desenvolvedor + Novo XBSX2 com Catalogo e BIOS embutida)
  xboxSeriesPs2Guide: 'https://emulators.digitalstoregames.com/guias/xbox/#console=series&jogo=ps2',
  xboxOnePs2Guide: 'https://emulators.digitalstoregames.com/guias/xbox/#console=one&jogo=ps2',
  xbsx2Series: 'https://versions.digitalstoregames.com/rgs/xbsx2/xbsx2-series.msixbundle',
  xbsx2One: 'https://versions.digitalstoregames.com/rgs/xbsx2/xbsx2-one.msixbundle',

  // Outros aparelhos com guia oficial
  iosGuide: 'https://docs.google.com/document/d/19l7EnRGX1PmjEp2v2i1DXhLd3zyNSp3xPIPerEKLZ_w/edit?usp=sharing',
  ps3Guide: 'https://docs.google.com/document/d/1OSR0Ceq2HW0D_GHmgNpoFBGjfSMFrU5X-HV-dzmxl_o/edit?usp=drive_link',
  ps3Ps2Video: 'https://youtu.be/iU9jJAeB8ks',

  // Acesso legado (apenas para clientes antigos acostumados com a pasta do Google Drive)
  legacyDrive: 'https://drive.google.com/drive/folders/1NnhSuIcAPbmNZ9fJzGKwrirli55KEMNG',
});

export const PS2_PC_VIDEOS = Object.freeze([
  {
    id: 'pc-main',
    isPrimary: true,
    pill: 'Vídeo 1 · Comece por aqui',
    title: 'Como instalar, baixar, abrir o jogo e jogar PS2 no PC',
    description:
      'Passo a passo completo: aviso do navegador/Windows, instalação em 1 clique, login, busca, fila de downloads, jogo abrindo na hora e dicas do PS2.',
    duration: '6:34 min',
    src: PS2_URLS.pcVideoMainMp4,
    poster: PS2_URLS.pcVideoMainPoster,
    alt: 'Capa do Vídeo 1: como instalar, baixar e jogar PlayStation 2 no PC passo a passo',
    ariaLabel: 'Reproduzir Vídeo 1: Como instalar, baixar, abrir o jogo e jogar PlayStation 2 no PC',
  },
  {
    id: 'pc-tips',
    isPrimary: false,
    pill: 'Vídeo 2 · Dicas e ajustes',
    title: 'Controles, teclado, 2 jogadores, liberar espaço e manual',
    description:
      'Como mapear controle (Hotkey = Select) ou teclado no PS2, configurar 2 controles, liberar espaço sem apagar seus saves, atualizar e abrir o manual.',
    duration: '2:34 min',
    src: PS2_URLS.pcVideoTipsMp4,
    poster: PS2_URLS.pcVideoTipsPoster,
    alt: 'Capa do Vídeo 2: dicas de controle, teclado, 2 jogadores, espaço, saves e manual',
    ariaLabel: 'Reproduzir Vídeo 2: Controles, teclado, 2 jogadores, liberar espaço e manual',
  },
]);

export const PS2_REQUIRED_PLATFORMS = Object.freeze([
  { id: 'ps2', mnemonic: 'ps2' },
  { id: 'ps2_futebol', mnemonic: 'ps2_futebol' },
  { id: 'ps2patchs_gta_games', mnemonic: 'ps2patchs_gta_games' },
]);

export const PS2_CATALOG_LINKS = Object.freeze([
  {
    id: 'ps2iso',
    mnemonic: 'ps2',
    to: '/acesso/ps2iso',
    title: 'Jogos PS2 ISO (Console Físico / OPL)',
    badge: 'Sem CHD',
  },
  {
    id: 'ps2',
    mnemonic: 'ps2',
    to: '/acesso/ps2',
    title: 'Jogos PlayStation 2 (PC / Emuladores)',
    badge: 'Acervo Completo',
  },
  {
    id: 'ps2_futebol',
    mnemonic: 'ps2_futebol',
    to: '/acesso/ps2_futebol',
    title: 'PS2 Patchs Futebol (Bomba Patch / PES)',
    badge: 'Adicional',
  },
  {
    id: 'ps2patchs_gta_games',
    mnemonic: 'ps2patchs_gta_games',
    to: '/acesso/ps2patchs_gta_games',
    title: 'PS2 Patchs GTA',
    badge: 'Adicional',
  },
]);

export const PS2_DEVICES = Object.freeze([
  {
    id: 'pc',
    title: 'PC ou Notebook',
    subtitle: 'Baixar e jogar no computador',
  },
  {
    id: 'android',
    title: 'Celular Android',
    subtitle: 'Jogar direto no celular ou tablet',
  },
  {
    id: 'ps2_console',
    title: 'Console PlayStation 2',
    subtitle: 'Colocar os jogos no PS2 (pendrive/HD)',
  },
  {
    id: 'xboxone_series',
    title: 'Xbox One ou Series',
    subtitle: 'Baixar direto no Xbox One/Series',
  },
]);

export const PS2_SECONDARY_DEVICES = Object.freeze([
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
 * Classifica se o usuario tem direito a pagina de entrega do PlayStation 2.
 * Reusa `classifySystemAccess` (fonte unica) e separa erro de servidor/rede de acesso negado.
 *
 * @param {{ data?: { success?: boolean, systems?: string[] } | null, error?: any }} params
 * @returns {'authorized' | 'denied' | 'error' | 'login'}
 */
export function classifyPs2Access(params = {}) {
  return classifySystemAccess(PS2_REQUIRED_PLATFORMS, params);
}

/**
 * Filtra os links de catalogo online exibindo apenas os mnemonicos liberados na conta.
 * @param {string[]} userSystems
 */
export function getEntitledPs2Catalogs(userSystems) {
  return getEntitledCatalogs(PS2_CATALOG_LINKS, userSystems);
}
