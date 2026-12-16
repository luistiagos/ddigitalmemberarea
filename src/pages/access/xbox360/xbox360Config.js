/**
 * Fonte unica de URLs oficiais, catalogos, metadados de aparelhos e regra de acesso
 * para a pagina de entrega da Plataforma Xbox 360 (/access/xbox360).
 */
import { isPlatformEntitled } from '@/services/accessService';

export const XBOX360_URLS = Object.freeze({
  // Arte do produto (servida de public/images/boxes/xbox360.webp)
  productBoxImage: '/images/boxes/xbox360.webp',
  productBoxFallback: 'https://emulators.digitalstoregames.com/52emul/checkout2/images/xbox360.webp',

  // Suporte oficial
  whatsappSupport: 'https://wa.me/5541996260115',

  // PC / Notebook Windows (Edicao com conta - padrao oficial)
  pcInstaller: 'https://versions.digitalstoregames.com/rgs/conta/Instalar-RetroGameSystem.exe',
  pcVideoMainMp4: 'https://emulators.digitalstoregames.com/guias/xbox360/videos/tutorial-xbox360-pc-instalar-jogar.mp4',
  pcVideoMainPoster: 'https://emulators.digitalstoregames.com/guias/xbox360/videos/tutorial-xbox360-pc-instalar-jogar.jpg',
  pcVideoTipsMp4: 'https://emulators.digitalstoregames.com/guias/xbox360/videos/tutorial-xbox360-pc-dicas-controles-espaco.mp4',
  pcVideoTipsPoster: 'https://emulators.digitalstoregames.com/guias/xbox360/videos/tutorial-xbox360-pc-dicas-controles-espaco.jpg',

  // Console Xbox 360 fisico
  xbox360Guide: 'https://emulators.digitalstoregames.com/guias/xbox360/',
  xbox360Companion: 'https://versions.digitalstoregames.com/xboxcompanion.exe',
  xbox360BadAvatarZip: 'https://versions.digitalstoregames.com/XBOX360Companion/badavatar-1.3.zip',
  xbox360AuroraRghZip: 'https://versions.digitalstoregames.com/XBOX360Companion/aurora-rgh.zip',

  // Xbox One / Series S|X (Modo Desenvolvedor + Novo Xenia com Catalogo)
  xboxSeriesGuide: 'https://emulators.digitalstoregames.com/guias/xbox/#console=series&jogo=xenia',
  xboxOneGuide: 'https://emulators.digitalstoregames.com/guias/xbox/#console=one&jogo=xenia',
  xeniaUwp: 'https://versions.digitalstoregames.com/rgs/xenia-uwp/xenia-uwp.msixbundle',

  // Acesso legado (apenas para clientes antigos acostumados com a pasta do Google Drive)
  legacyDrive: 'https://drive.google.com/drive/folders/1C-66uW1SMaA-2gdE4HkoBbUdR6IBRw6I',
});

export const XBOX360_REQUIRED_PLATFORMS = Object.freeze([
  { id: 'xbox360', mnemonic: 'xbox360' },
  { id: 'xbox360rgh', mnemonic: 'xbox360rgh' },
]);

export const XBOX360_CATALOG_LINKS = Object.freeze([
  {
    id: 'xbox360rgh',
    mnemonic: 'xbox360rgh',
    to: '/acesso/xbox360rgh',
    title: 'Jogos Xbox 360 (Console / Celular)',
    badge: 'Pronto p/ Console',
    approxCount: '+1.900 jogos',
  },
  {
    id: 'xbox360',
    mnemonic: 'xbox360',
    to: '/acesso/xbox360',
    title: 'Jogos Xbox 360 (ISO)',
    badge: 'Arquivo ISO',
    approxCount: '+6.500 jogos',
  },
  {
    id: 'xbox',
    mnemonic: 'xbox',
    to: '/acesso/xbox',
    title: 'Bônus: Xbox Clássico',
    badge: 'Grátis',
    approxCount: '+2.700 jogos',
  },
]);

export const XBOX360_PC_VIDEOS = Object.freeze([
  {
    id: 'pc-main',
    pill: 'Vídeo 1 · Comece por aqui',
    isPrimary: true,
    title: 'Como instalar, baixar jogos e jogar no PC',
    description:
      'Mostra passo a passo: baixar e passar pelos avisos do Windows, login na conta, escolher sistema, buscar jogos, versões, fila de downloads, capas, Jogos Instalados e Modo Janela.',
    duration: '6:08 min',
    src: XBOX360_URLS.pcVideoMainMp4,
    poster: XBOX360_URLS.pcVideoMainPoster,
    alt: 'Miniatura do Vídeo 1: Retro Game System no PC — Como instalar, baixar jogos e jogar',
    ariaLabel: 'Reproduzir Vídeo 1: Como instalar, baixar jogos e jogar Xbox 360 no PC (6:08 min)',
  },
  {
    id: 'pc-tips',
    pill: 'Vídeo 2 · Dicas e ajustes',
    isPrimary: false,
    title: 'Controles, teclado, liberar espaço e saves',
    description:
      'Ensina a mapear controle (regra da Hotkey) ou teclado, configurar 2 jogadores, liberar espaço sem perder seus saves, atualizar com segurança e abrir o manual em português.',
    duration: '2:28 min',
    src: XBOX360_URLS.pcVideoTipsMp4,
    poster: XBOX360_URLS.pcVideoTipsPoster,
    alt: 'Miniatura do Vídeo 2: Dicas do Retro Game System no PC — Controles, teclado, liberar espaço e saves',
    ariaLabel: 'Reproduzir Vídeo 2: Controles, teclado, liberar espaço e saves no PC (2:28 min)',
  },
]);

export const XBOX360_DEVICES = Object.freeze([
  {
    id: 'pc',
    title: 'PC ou Notebook',
    subtitle: 'Baixar e jogar no computador',
  },
  {
    id: 'xbox360',
    title: 'Xbox 360',
    subtitle: 'Colocar os jogos no console',
  },
  {
    id: 'xboxone_series',
    title: 'Xbox One ou Series',
    subtitle: 'Baixar direto no Xbox One/Series',
  },
]);

/**
 * Detecta se o acesso atual vem de celular/tablet para evitar que o cliente leigo
 * tente baixar executaveis de Windows (.exe) no telefone.
 * @param {string} [ua]
 * @returns {boolean}
 */
export function isMobileUserAgent(ua) {
  const source =
    typeof ua === 'string'
      ? ua
      : typeof navigator !== 'undefined' && typeof navigator.userAgent === 'string'
        ? navigator.userAgent
        : '';
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(source);
}

/**
 * Classifica se o usuario tem direito a pagina de entrega do Xbox 360.
 * Reusa `isPlatformEntitled` (fonte unica) e separa erro de servidor/rede de acesso negado.
 *
 * @param {{ data?: { success?: boolean, systems?: string[] } | null, error?: any }} params
 * @returns {'authorized' | 'denied' | 'error' | 'login'}
 */
export function classifyXbox360Access({ data = null, error = null } = {}) {
  if (error) {
    if (error?.response?.status === 401) {
      return 'login';
    }
    return 'error';
  }
  if (!data || data.success !== true) {
    return 'error';
  }

  const systems = Array.isArray(data.systems) ? data.systems : [];
  const entitled = XBOX360_REQUIRED_PLATFORMS.some((platform) =>
    isPlatformEntitled(platform, systems),
  );
  return entitled ? 'authorized' : 'denied';
}

/**
 * Filtra os links de catalogo online exibindo apenas os mnemonicos liberados na conta.
 * @param {string[]} userSystems
 */
export function getEntitledXbox360Catalogs(userSystems) {
  if (!Array.isArray(userSystems)) return [];
  return XBOX360_CATALOG_LINKS.filter((item) =>
    isPlatformEntitled({ id: item.id, mnemonic: item.mnemonic }, userSystems),
  );
}
