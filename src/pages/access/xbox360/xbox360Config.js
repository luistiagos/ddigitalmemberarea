/**
 * Fonte unica de URLs oficiais, catalogos, metadados de aparelhos e regra de acesso
 * para a pagina de entrega da Plataforma Xbox 360 (/access/xbox360).
 */
import { isPlatformEntitled } from '@/services/accessService';

export const XBOX360_URLS = Object.freeze({
  // PC / Notebook Windows (Edicao com conta - padrao oficial)
  pcInstaller: 'https://versions.digitalstoregames.com/rgs/conta/Instalar-RetroGameSystem.exe',

  // Console Xbox 360 fisico
  xbox360Guide: 'https://emulators.digitalstoregames.com/guias/xbox360/',
  xbox360Companion: 'https://versions.digitalstoregames.com/xboxcompanion.exe',
  xbox360BadAvatarZip: 'https://versions.digitalstoregames.com/XBOX360Companion/badavatar-1.3.zip',
  xbox360AuroraRghZip: 'https://versions.digitalstoregames.com/XBOX360Companion/aurora-rgh.zip',
  xbox360SwapPendriveGuide: 'https://emulators.digitalstoregames.com/guias/xbox360/?fluxo=trocar-pendrive',
  xbox360SwapFtpGuide: 'https://emulators.digitalstoregames.com/guias/xbox360/?fluxo=trocar-ftp',
  xbox360SwapMobileGuide: 'https://emulators.digitalstoregames.com/guias/xbox360/?fluxo=trocar-celular',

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
    title: 'Jogos Xbox 360 — Console / Celular (RGH / Aurora)',
    badge: 'Recomendado para Console e Celular',
    description: 'Jogos já prontos para copiar para o Xbox 360 (RGH/Aurora) ou enviar pelo celular.',
    approxCount: '+1.900 jogos',
  },
  {
    id: 'xbox360',
    mnemonic: 'xbox360',
    to: '/acesso/xbox360',
    title: 'Jogos Xbox 360 — Formato ISO (Disco)',
    badge: 'Arquivo ISO',
    description: 'Imagens de disco (.iso) completas. Não use este formato diretamente na Aurora do RGH.',
    approxCount: '+6.500 jogos',
  },
  {
    id: 'xbox',
    mnemonic: 'xbox',
    to: '/acesso/xbox',
    title: 'Bônus Grátis — Jogos de Xbox Clássico',
    badge: 'Bônus Incluso',
    description: 'Acervo clássico do primeiro Xbox incluído gratuitamente no seu pacote.',
    approxCount: '+2.700 jogos',
  },
]);

export const XBOX360_DEVICES = Object.freeze([
  {
    id: 'pc',
    title: 'PC ou Notebook (Windows)',
    badge: 'Mais rápido',
    shortDesc: 'Instale o Retro Game System e baixe os jogos direto dentro do programa.',
    requirements: 'Windows 64 bits · Controle ou teclado',
  },
  {
    id: 'xbox360',
    title: 'Console Xbox 360',
    badge: 'Travado, LT ou RGH',
    shortDesc: 'Funciona em qualquer Xbox 360, sem gravar DVD e com guia em vídeo passo a passo.',
    requirements: 'PC Windows (recomendado) ou Celular Android',
  },
  {
    id: 'xboxone_series',
    title: 'Xbox One ou Series S|X',
    badge: 'Baixa direto na TV',
    shortDesc: 'Instale o Novo Xenia pelo Modo Desenvolvedor gratuito e escolha os jogos pelo controle.',
    requirements: 'Celular ou PC no mesmo Wi-Fi (só na 1ª vez)',
  },
]);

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
