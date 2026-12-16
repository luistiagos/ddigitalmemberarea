/**
 * Utilitarios compartilhados entre as paginas dedicadas de entrega (/access/*).
 */
import { isPlatformEntitled } from '@/services/accessService';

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
 * Classifica se o usuario tem direito a uma pagina de entrega a partir dos
 * mnemonicos exigidos e do resultado de `getUserEntitledSystems()`.
 * Separa erro de servidor/rede de acesso negado.
 *
 * @param {Array<{ id: string, mnemonic: string }>} requiredPlatforms
 * @param {{ data?: { success?: boolean, systems?: string[] } | null, error?: any }} params
 * @param {{ requireAll?: boolean }} [options]
 * @returns {'authorized' | 'denied' | 'error' | 'login'}
 */
export function classifySystemAccess(
  requiredPlatforms,
  { data = null, error = null } = {},
  { requireAll = false } = {},
) {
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
  const entitled = requireAll
    ? requiredPlatforms.every((platform) => isPlatformEntitled(platform, systems))
    : requiredPlatforms.some((platform) => isPlatformEntitled(platform, systems));
  return entitled ? 'authorized' : 'denied';
}

/**
 * Filtra os links de catalogo online exibindo apenas os mnemonicos liberados na conta.
 * @param {Array<{ id: string, mnemonic: string }>} catalogLinks
 * @param {string[]} userSystems
 */
export function getEntitledCatalogs(catalogLinks, userSystems) {
  if (!Array.isArray(userSystems)) return [];
  return catalogLinks.filter((item) =>
    isPlatformEntitled({ id: item.id, mnemonic: item.mnemonic }, userSystems),
  );
}

export function readGuideVisited(storageKey) {
  try {
    return localStorage.getItem(storageKey) === '1';
  } catch {
    return false;
  }
}

export function persistGuideVisited(storageKey) {
  try {
    localStorage.setItem(storageKey, '1');
  } catch {
    // localStorage indisponivel — segue em memoria
  }
}
