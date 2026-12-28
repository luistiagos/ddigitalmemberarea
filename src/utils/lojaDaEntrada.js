/**
 * Loja da entrada: a loja do navegador (URL ou localStorage) é só sugestão; quem decide é a
 * concessão atual da conta, no servidor. Dono único da regra, usada pelo login e pela área.
 * docs/modules/area-membros/changes/2026-12-17-revalidacao-da-loja-na-entrada-da-area/design.md
 */
import api from '@/services/api';
import { getStoredUser, isSameStoredAccount, persistStoreId, storeUser } from '@/utils/auth';

const PRAZO_MS = 5000;

/**
 * Ids das lojas em que a conta tem concessão hoje.
 * @returns {Promise<number[] | null>} `null` quando não deu para saber (erro, prazo, corpo inválido).
 */
export async function consultarLojasAtuais() {
  try {
    const { data } = await api.get('/user/stores', { timeout: PRAZO_MS });
    return Array.isArray(data) ? data.map((store) => Number(store.id)) : null;
  } catch {
    return null;
  }
}

/**
 * Decide a loja da entrada.
 * `perguntar`: com mais de uma loja atual, manda ao seletor mesmo que a pedida tenha concessão.
 * `sem_loja` tem leitura OPOSTA em cada chamador (login: seletor; área: vitrine da pedida).
 * @returns {{ acao: 'desconhecida' | 'sem_loja' | 'manter' | 'trocar' | 'selecionar', loja: number | null }}
 */
export function resolverLojaDaEntrada(lojaPedida, lojasAtuais, { perguntar = false } = {}) {
  if (lojasAtuais === null) return { acao: 'desconhecida', loja: lojaPedida };
  if (lojasAtuais.length === 0) return { acao: 'sem_loja', loja: lojaPedida };

  const temConcessao = lojaPedida != null && lojasAtuais.includes(Number(lojaPedida));
  if (lojasAtuais.length === 1) {
    return { acao: temConcessao ? 'manter' : 'trocar', loja: lojasAtuais[0] };
  }
  if (temConcessao && !perguntar) return { acao: 'manter', loja: Number(lojaPedida) };
  return { acao: 'selecionar', loja: null };
}

/**
 * Passa a sessão para `loja`: grava no navegador (na hora, antes de qualquer navegação, senão o
 * `ProtectedRoute` lê a troca como sessão de outra loja) e renova o JWT, que é de onde o registro
 * de acesso tira a loja. Nunca lança: sem renovar, o catálogo ainda vem pela loja da URL.
 */
export async function entrarNaLoja(loja) {
  persistStoreId(loja);
  const user = getStoredUser();
  try {
    const { data } = await api.post('/auth/refresh', { store_id: loja }, { timeout: PRAZO_MS });
    // Saiu ou trocou de conta enquanto a resposta vinha: gravar o token ressuscitaria a sessão.
    if (data?.token && isSameStoredAccount(user?.email)) {
      storeUser({ ...user, storeId: loja }, data.token);
    }
  } catch {
    // O token antigo continua valendo.
  }
}
