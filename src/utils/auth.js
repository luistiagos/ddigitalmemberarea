/**
 * Utilitários de autenticação — leitura/escrita do localStorage
 * Centraliza onde os dados de sessão são armazenados.
 */

const USER_EMAIL_KEY = 'userEmail';
const USER_ID_KEY = 'userId';
const TOKEN_KEY = 'authToken';
const STORE_ID_KEY = 'storeId';
const VISITA_KEY = 'lojaEscolhidaNaVisita';

/**
 * Lê os dados do usuário armazenados no localStorage.
 * @returns {{ email: string, id: string, storeId: number | null } | null}
 */
export function getStoredUser() {
  const email = localStorage.getItem(USER_EMAIL_KEY);
  const id = localStorage.getItem(USER_ID_KEY);
  if (!email) return null;
  const rawStoreId = localStorage.getItem(STORE_ID_KEY);
  const storeId = rawStoreId ? Number(rawStoreId) : null;
  return { email, id, storeId };
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Salva os dados do usuário no localStorage após login bem-sucedido.
 * @param {{ email: string, id: string | number, storeId?: number | null }} user
 * @param {string | null} token
 */
export function storeUser(user, token) {
  localStorage.setItem(USER_EMAIL_KEY, user.email);
  localStorage.setItem(USER_ID_KEY, String(user.id));
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user.storeId != null) {
    localStorage.setItem(STORE_ID_KEY, String(user.storeId));
  } else {
    // The server is authoritative. Do not let a stale store survive a package exchange.
    localStorage.removeItem(STORE_ID_KEY);
  }
}

/**
 * Persiste o storeId no localStorage de forma isolada.
 * Chamado assim que o storeId aparece na URL (antes do login),
 * para que fique disponível em acessos futuros sem query string.
 */
export function persistStoreId(storeId) {
  if (storeId != null) localStorage.setItem(STORE_ID_KEY, String(storeId));
}

/**
 * Lê o storeId persistido, mesmo antes de um login completo.
 */
export function getPersistedStoreId() {
  const raw = localStorage.getItem(STORE_ID_KEY);
  return raw ? Number(raw) : null;
}

/**
 * Remove os dados de sessão do localStorage, mas preserva o storeId.
 * O storeId nunca é apagado — persiste entre sessões para garantir
 * que o próximo login use a loja correta mesmo sem query string.
 */
export function clearAuth() {
  localStorage.removeItem(USER_EMAIL_KEY);
  localStorage.removeItem(USER_ID_KEY);
  localStorage.removeItem(TOKEN_KEY);
  // STORE_ID_KEY é preservado intencionalmente
  sessionStorage.removeItem('promoModalShownThisSession');
  sessionStorage.removeItem(VISITA_KEY);
}

/**
 * Verifica se o JWT armazenado está expirado, decodificando o payload localmente
 * (sem verificar assinatura — suficiente para decisões de UX).
 * @returns {boolean} true se expirado ou ausente
 */
export function isTokenExpired() {
  const token = getToken();
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    // exp é Unix timestamp em segundos; Date.now() em milissegundos
    return Date.now() >= payload.exp * 1000;
  } catch {
    return true;
  }
}

/**
 * Verifica se o usuário está autenticado (email presente + token não expirado).
 * @returns {boolean}
 */
export function isAuthenticated() {
  return Boolean(localStorage.getItem(USER_EMAIL_KEY)) && !isTokenExpired();
}

/**
 * O e-mail do link de acesso é o MESMO da sessão guardada?
 *
 * Tolera só o que não muda a identidade (espaço e caixa). Qualquer outra
 * diferença é tratada como conta diferente de propósito: foi assim que um
 * `localStorage` com `cliente@gmail.com.` sobreviveu à correção do cadastro no
 * admin e continuou consultando pela grafia velha por até 30 dias — enquanto o
 * link novo, com a grafia certa, era engolido pelo atalho da tela de login.
 * Na dúvida, pedir a senha custa um login; manter a sessão errada custa o acesso.
 *
 * @param {string | null | undefined} email e-mail vindo do link
 * @returns {boolean} false quando não há sessão ou quando as grafias divergem
 */
export function isSameStoredAccount(email) {
  const guardado = localStorage.getItem(USER_EMAIL_KEY);
  if (!guardado || !email) return false;
  return guardado.trim().toLowerCase() === String(email).trim().toLowerCase();
}

/**
 * O cliente escolheu a loja na tela de seleção: não perguntar de novo nesta visita.
 * Visita = esta aba, até fechar ou sair da conta (por isso `sessionStorage` + `clearAuth`).
 * Guarda o e-mail porque a mesma aba pode passar a outra conta sem passar pelo `clearAuth` dela
 * (login feito em outra aba).
 */
export function marcarLojaEscolhidaNaVisita() {
  sessionStorage.setItem(VISITA_KEY, localStorage.getItem(USER_EMAIL_KEY) || '');
}

export function lojaJaEscolhidaNaVisita() {
  return isSameStoredAccount(sessionStorage.getItem(VISITA_KEY));
}

/**
 * Valida e formata uma URL de redirecionamento pos-login.
 * Previne open-redirect aceitando apenas caminhos relativos ou dominios da organizacao (.digitalstoregames.com).
 * Se a URL for externa autorizada e um token for fornecido, anexa o token na query string.
 * @param {string | null | undefined} urlStr
 * @param {string | null} [token]
 * @returns {string | null}
 */
export function getSafeRedirectUrl(urlStr, token = null) {
  if (!urlStr) return null;
  const str = String(urlStr).trim();
  if (!str) return null;

  // Caminho relativo seguro (ex: /area-cliente, /acesso)
  if (str.startsWith('/') && !str.startsWith('//') && !str.startsWith('/\\')) {
    return str;
  }

  // URL absoluta (http/https)
  try {
    const parsed = new URL(str, window.location.origin);
    const host = parsed.hostname.toLowerCase();
    const isDsDomain =
      host === 'digitalstoregames.com' ||
      host.endsWith('.digitalstoregames.com') ||
      host === 'localhost' ||
      host === '127.0.0.1';

    if (isDsDomain) {
      if (token) {
        parsed.searchParams.set('token', token);
      }
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Monta a URL de redirecionamento para /login preservando os parâmetros da URL
 * (como store_id) e adicionando `redirect` com o caminho de retorno quando a rota
 * protegida não é a home padrão (/area-cliente).
 * @param {{ pathname?: string, search?: string } | null | undefined} location
 * @returns {string}
 */
export function buildLoginRedirect(location) {
  const rawSearch = location?.search || '';
  const pathname = location?.pathname || '';
  const loginParams = new URLSearchParams(rawSearch);

  const skipRedirectPaths = new Set(['', '/', '/login', '/area-cliente', '/selecionar-loja']);
  if (!skipRedirectPaths.has(pathname) && !loginParams.has('redirect') && !loginParams.has('return_to')) {
    const targetParams = new URLSearchParams(rawSearch);
    targetParams.delete('store_id');
    targetParams.delete('storeid');
    const targetQuery = targetParams.toString();
    const redirectTarget = targetQuery ? `${pathname}?${targetQuery}` : pathname;
    loginParams.set('redirect', redirectTarget);
  }

  const query = loginParams.toString();
  return query ? `/login?${query}` : '/login';
}
