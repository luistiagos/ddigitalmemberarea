/**
 * Processador, normalizador e deduplicador do acervo de jogos (Área de Membros)
 */

export const MASTER_HITS = [
  'san andreas', 'grand theft auto', 'vice city', 'gta',
  'god of war', 'shadow of the colossus', 'gran turismo', 'the last of us', 'uncharted',
  'resident evil 4', 'resident evil', 'silent hill 2', 'silent hill',
  'need for speed', 'most wanted', 'underground 2', 'underground', 'carbon', 'midnight club', 'burnout',
  'budokai tenkaichi 3', 'dragon ball', 'shippuden', 'naruto', 'shaolin monks', 'mortal kombat', 'tekken', 'def jam', 'street fighter',
  'bomba patch', 'pes 20', 'winning eleven', 'fifa', 'downhill domination',
  'bully', 'black', 'devil may cry 3', 'devil may cry', 'metal gear', 'kingdom hearts', 'final fantasy x', 'hit & run', 'simpsons',
  'mario kart', 'super mario galaxy', 'super mario', 'twilight princess', 'zelda', 'smash bros', 'pokemon', 'donkey kong',
  'halo 3', 'halo', 'gears of war', 'forza', 'red dead redemption'
];

export const POPULAR_KEYWORDS = [
  'grand theft auto', 'gta', 'san andreas', 'vice city', 'liberty city',
  'god of war', 'resident evil', 'biohazard', 'silent hill',
  'need for speed', 'underground', 'most wanted', 'carbon', 'prostreet',
  'dragon ball', 'budokai', 'tenkaichi', 'naruto', 'shippuden',
  'mortal kombat', 'street fighter', 'tekken', 'king of fighters', 'kof',
  'bomba patch', 'pes 20', 'pro evolution soccer', 'winning eleven', 'fifa',
  'crash bandicoot', 'crash', 'spyro', 'tony hawk',
  'metal gear', 'mgs', 'snake eater', 'devil may cry', 'dmc',
  'shadow of the colossus', 'kingdom hearts', 'final fantasy',
  'black', 'bully', 'def jam', 'burnout', 'midnight club',
  'call of duty', 'medal of honor', 'battlefield',
  'super mario', 'mario kart', 'mario galaxy', 'zelda', 'the legend of zelda',
  'donkey kong', 'pokemon', 'pokémon', 'metroid', 'kirby', 'smash bros',
  'halo', 'gears of war', 'forza', 'fable', 'left 4 dead',
  'red dead', 'red dead redemption', 'the last of us', 'uncharted',
  'spider-man', 'spiderman', 'batman', 'arkham', 'castlevania',
  'gran turismo', 'guitar hero', 'rock band', 'sonic the hedgehog',
  'sonic', 'tomb raider', 'lara croft', 'assassin', 'monster hunter',
  'persona', 'yakuza', 'dark souls', 'demon souls', 'max payne',
  'god hand', 'downhill domination', 'mx vs atv', 'def jam fight for ny',
  'ben 10', 'simpsons', 'hit & run', 'yu-gi-oh', 'lego'
];

export function getBaseTitle(raw) {
  if (!raw) return 'Jogo sem título';
  let title = raw.includes('/') || raw.includes('\\')
    ? raw.substring(Math.max(raw.lastIndexOf('/'), raw.lastIndexOf('\\')) + 1)
    : raw;
  return title
    .replace(/\.(iso|rvz|chd|cso|wbfs|nsp|xci|nsz|rar|7z|zip|bin|cue|gdi|cdi|sfc|smc|z64|n64|md|gen|pkg)$/i, '')
    .replace(/^[A-Z]{3,4}[-_][0-9]{3,5}\.[0-9]{2}\./i, '')
    .replace(/\[[0-9A-Fa-f]{16}\]/g, '')
    .replace(/\s*\(.*?\)/g, '')
    .replace(/\s*\[.*?\]/g, '')
    .replace(/^[-\s_]+|[-\s_]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function getComparisonKey(baseTitle) {
  let key = (baseTitle || '').toLowerCase();
  key = key.replace(/\bbrasil\b/g, 'brazil');
  key = key.replace(/\ba era do gelo\b/g, 'ice age');
  key = key.replace(/\bac\b/g, "assassin's creed");

  key = key.replace(/\bxv\b/g, '15')
    .replace(/\bxiv\b/g, '14')
    .replace(/\bxiii\b/g, '13')
    .replace(/\bxii\b/g, '12')
    .replace(/\bxi\b/g, '11')
    .replace(/\bx\b/g, '10')
    .replace(/\bix\b/g, '9')
    .replace(/\bviii\b/g, '8')
    .replace(/\bvii\b/g, '7')
    .replace(/\bvi\b/g, '6')
    .replace(/\biv\b/g, '4')
    .replace(/\biii\b/g, '3')
    .replace(/\bii\b/g, '2')
    .replace(/\bv\b/g, '5');

  key = key.replace(/\b(aus|usa|eur|pal|uk|jp|jpn|rf|regionfree|region\s+free|asia|ntsc|kor|chn|eng|spa|ger|fra|ita|rus|por|free)$/g, '').trim();
  return key.replace(/[^a-z0-9]/g, '');
}

export function getCanonicalGameKey(baseTitle) {
  let s = (baseTitle || '').toLowerCase();
  s = s
    .replace(/\b(dublado|legendado|traduzido|tradu[cç][aã]o|pt[\s_-]*br|portugues|português|espanhol|english|undub|iso|rom|chd|wbfs|pkg|ps1|psx|ps2|ps3|psp|snes|nes|n64|wii|gamecube|ngc|switch|xbox|xbox360|gba|gbc|gb|nds|3ds|megadrive|genesis|dreamcast|saturn|arcade|mame|finalburn|neogeo|cps1|cps2|cps3|atomiswave|naomi)\b/gi, ' ')
    .replace(/\b(remastered|remaster|definitive\s+edition|complete\s+edition|special\s+edition|collector'?s\s+edition|game\s+of\s+the\s+year\s+edition|goty\s+edition|greatest\s+hits|platinum|black\s+label|director'?s\s+cut|final\s+mix|redump|no[\s_-]*intro)\b/gi, ' ')
    .replace(/\b(pt[\s_-]*pt|corrigido)\b/gi, ' ')
    .replace(/\b(e|em|de|do|da|para|com|by|the)\b/gi, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return getComparisonKey(s);
}

const FORBIDDEN_VARIANTS = /^(alpha|turbo|super|plus|zero|collection|remix|hd|party|kart|racing|strikers|tennis|golf|baseball|soccer|fighter|tournament|championship|edition|ex|vs|cross|x|dash|prime|adventure|chronicles|gaiden|portable|advance|heroes|wars|origins|evolution)/;
const MOD_FRANCHISES = /^(gta|grandtheftauto|bombapatch|pes\d+|winningeleven|fifa|ranma)/;

// Entradas que nao sao o jogo de prateleira. Fonte unica: as penalidades de computePopularityScore e o
// descarte de regiao de extractReleaseRegions leem daqui.
const NOT_RETAIL_TERMS = {
  demo: /\b(demo|taikenban|trial|sample)\b/i,
  beta: /\b(beta|proto|prototype)\b/i,
  promo: /\b(promo|kiosk|preview|bonus disc|not for sale)\b/i,
};
const isNotRetail = (str) => NOT_RETAIL_TERMS.demo.test(str) || NOT_RETAIL_TERMS.beta.test(str) || NOT_RETAIL_TERMS.promo.test(str);

// Tokens de regiao do No-Intro/Redump e das siglas do acervo. EU inclui paises europeus e Australia, de
// proposito: o mesmo jogo europeu sai com nome diferente por pais menos vezes do que sai igual.
const REGION_TOKENS = {
  usa: 'US', us: 'US', america: 'US', canada: 'US',
  europe: 'EU', eu: 'EU', france: 'EU', fr: 'EU', germany: 'EU', de: 'EU', ger: 'EU', spain: 'EU', es: 'EU',
  italy: 'EU', it: 'EU', uk: 'EU', netherlands: 'EU', nl: 'EU', sweden: 'EU', scandinavia: 'EU', nordic: 'EU',
  portugal: 'EU', greece: 'EU', poland: 'EU', russia: 'EU', australia: 'EU', au: 'EU', pal: 'EU',
  japan: 'JP', jp: 'JP', jpn: 'JP', 'ntsc-j': 'JP', korea: 'KR', kr: 'KR', kor: 'KR',
  asia: 'AS', as: 'AS', china: 'AS', cn: 'AS', taiwan: 'AS', tw: 'AS', 'hong kong': 'AS', hk: 'AS',
  brazil: 'BR', brasil: 'BR', br: 'BR',
};

/**
 * Regioes de lancamento de uma entrada (US, EU, JP, KR, AS, BR), lidas do nome do arquivo.
 * Lista de idiomas, como "(En,Fr,De)", nao e regiao. Demo, beta e promo devolvem vazio: nao sao
 * lancamento e nao podem bloquear a juncao do jogo de prateleira.
 */
export function extractReleaseRegions(rawPath) {
  const out = new Set();
  if (!rawPath || isNotRetail(rawPath)) return out;
  const groupsInParens = rawPath.match(/\(([^)]*)\)/g) || [];
  for (let gi = 0; gi < groupsInParens.length; gi++) {
    const inner = groupsInParens[gi].slice(1, -1).trim();
    if (/^[A-Z][a-z](,[A-Z][a-z])*$/.test(inner) && inner !== 'Eu') continue;
    const tokens = inner.split(/\s*,\s*|\s+-\s+/);
    for (let ti = 0; ti < tokens.length; ti++) {
      const t = tokens[ti].trim().toLowerCase();
      if (t === 'world') { out.add('US'); out.add('EU'); out.add('JP'); continue; }
      if (REGION_TOKENS[t]) out.add(REGION_TOKENS[t]);
    }
  }
  const outside = rawPath.replace(/\([^)]*\)/g, ' ');
  if (/pt[\s_-]*br|traduzido|dublado|legendado/i.test(outside)) out.add('BR');
  if (/pt[\s_-]*pt/i.test(outside)) out.add('EU');
  return out;
}

/**
 * Duas entradas de mesma capa sao o mesmo jogo?
 * `regionsByKey` (chave de comparacao -> regioes de lancamento) liga a regra por regiao no caso de prefixo:
 * o mesmo jogo localizado muda de nome entre regioes ("Breath of Fire" US / "Breath of Fire - Ryuu no
 * Senshi" JP); dois nomes na mesma regiao sao, em geral, dois jogos ("Super Star Wars" / "... Return of the
 * Jedi", ambos US). Sem regiao num dos lados vale a regra anterior, que exige digito no fim da chave curta.
 * Medicao: docs/modules/area-membros/changes/2026-11-03-acesso-dinamico-react-frontend/passagem-analise-regra-de-capa.md
 */
export function isCompatibleForCoverMerge(titleA, titleB, regionsByKey) {
  const compA = getComparisonKey(titleA);
  const compB = getComparisonKey(titleB);
  if (!compA || !compB) return false;
  if (compA === compB) return true;

  const canA = getCanonicalGameKey(titleA);
  const canB = getCanonicalGameKey(titleB);
  if (canA && canB && canA === canB) return true;

  if (regionsByKey) {
    const s = compA.length <= compB.length ? compA : compB;
    const l = compA.length <= compB.length ? compB : compA;
    if (l.startsWith(s) && s.length >= 6 && !MOD_FRANCHISES.test(s) && !/^\d/.test(l.slice(s.length))) {
      const rs = regionsByKey.get(s);
      const rl = regionsByKey.get(l);
      if (rs && rl && rs.size && rl.size) {
        for (const r of rs) if (rl.has(r)) return false;
        return true;
      }
    }
  }

  // Subtitle of a numbered sequel: only allowed if shorter ends with a digit
  const shorter = compA.length <= compB.length ? compA : compB;
  const longer = compA.length <= compB.length ? compB : compA;

  if (longer.startsWith(shorter) && shorter.length >= 6) {
    if (MOD_FRANCHISES.test(shorter)) return false;
    // MUST end with digit to ensure it is already a numbered sequel (e.g. crashbandicoot2)
    // and NOT a generic franchise prefix (like dragonballzsparking, rushingbeat, tinytoonadventures)
    if (!/\d$/.test(shorter)) return false;

    const rest = longer.slice(shorter.length);
    // Rest cannot start with a digit or variant
    if (/^\d/.test(rest)) return false;
    if (FORBIDDEN_VARIANTS.test(rest)) return false;
    // Rest cannot have digits inside (which would indicate a sub-sequel like 2v4)
    if (/\d/.test(rest)) return false;

    return true;
  }

  return false;
}

export function extractRegion(str) {
  if (!str) return '';
  if (/\b(Brazil|Brasil|PT-BR|Dublado|Legendado|Traduzido|Bomba Patch)\b/i.test(str)) return 'Brasil';
  if (/\b(USA|US)\b/i.test(str)) return 'USA';
  if (/\b(Europe|En,Fr,De|En,Es,It|PAL)\b/i.test(str)) return 'Europa';
  if (/\b(Japan|JP|NTSC-J)\b/i.test(str)) return 'Japão';
  return '';
}

export function extractDisc(str) {
  const discMatch = str.match(/\((Disc|Disk|DVD|CD)\s*([0-9]+)[^)]*\)/i) || str.match(/\[(Disc|Disk|DVD|CD)\s*([0-9]+)[^\]]*\]/i);
  return discMatch ? `Disco ${discMatch[2]}` : '';
}

export function formatBytes(bytes) {
  if (!bytes) return '';
  if (typeof bytes === 'string' && isNaN(Number(bytes))) {
    return bytes;
  }
  const n = Number(bytes);
  if (isNaN(n) || n <= 0) return '';
  const gb = n / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(2)} GB`;
  const mb = n / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(0)} MB`;
  return `${Math.round(n / 1024)} KB`;
}

export function resolveCoverUrl(entry) {
  let url = entry.cover2d_url || entry.image_url;
  if (url && typeof url === 'string') {
    url = url.trim();
    if (url.startsWith('http://')) {
      url = url.replace(/^http:\/\//i, 'https://');
    }
    return url;
  }
  return null;
}

export const ARCHIVE_PROXY_URL = 'https://emuladores.pythonanywhere.com/api/proxy/archive';

export function isArchiveOrgUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'archive.org' || host.endsWith('.archive.org');
  } catch {
    return false;
  }
}

export function isHuggingFaceUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'huggingface.co' || host.endsWith('.huggingface.co') || host === 'hf.co';
  } catch {
    return false;
  }
}

// Link assinado do ROMsFun (?e=<validade>&s=<assinatura>): vale cerca de 24 h e so no IP que o pediu. No banco
// ele e a chave para o RetroBatNew gerar outro na hora; no navegador do cliente da 403, vencido ou nao.
// docs/modules/area-membros/bugs/2026-12-19-catalogo-acesso-entrega-primeiro-link-temporario-vencido-e-o-download-da-403.md
const TEMPORARY_LINK_DOMAINS = ['psgamedl.com', 'romsforever.co', 'romsfast.com'];

export function isTemporaryLink(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const host = new URL(url.trim()).hostname.toLowerCase();
    return TEMPORARY_LINK_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

// Nome certo do arquivo de um link do HF: o ultimo segmento do caminho, decodificado
// ("Gex (Europe).chd"). Fora do HF, ou com URL invalida, devolve null. Recebe o link ORIGINAL
// da versao, nao o de toAccessibleDownloadUrl.
// docs/modules/area-membros/bugs/2026-12-10-download-pelo-catalogo-da-area-do-cliente-salva-o-arquivo-com-percent-20-no-nome.md
export function getHfDownloadFileName(url) {
  if (!isHuggingFaceUrl(url)) return null;
  try {
    const segment = new URL(url.trim()).pathname.split('/').pop();
    if (!segment) return null;
    return decodeURIComponent(segment) || null;
  } catch {
    return null; // '%' solto: URIError
  }
}

// Nome com que o navegador salva hoje um arquivo do HF. O resolve do HF codifica o nome duas
// vezes no Content-Disposition; o navegador desfaz uma e fica com o nome codificado de forma
// estrita (letras, digitos, '-', '.' e '_' ficam; o resto vira %XX do UTF-8):
// "Gex%20%28Europe%29.chd". Conferido por cabecalho em 2026-12-10 (tabela no doc acima).
export function toHfSavedFileName(name) {
  if (!name || typeof name !== 'string') return '';
  return encodeURIComponent(name).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

export function toAccessibleDownloadUrl(url) {
  if (!url || typeof url !== 'string') return '#';
  const trimmed = url.trim();
  if (!trimmed || trimmed === '#' || isTemporaryLink(trimmed)) return '#';
  if (isArchiveOrgUrl(trimmed)) {
    return `${ARCHIVE_PROXY_URL}?url=${encodeURIComponent(trimmed)}`;
  }
  return trimmed;
}

export function getDownloadHostPriority(url) {
  if (isHuggingFaceUrl(url)) return 0;
  if (isArchiveOrgUrl(url)) return 2;
  return 1;
}

function getDiscSortRank(disc) {
  if (!disc || typeof disc !== 'string') return Number.MAX_SAFE_INTEGER;
  const m = disc.match(/(\d+)/);
  return m ? Number(m[1]) : Number.MAX_SAFE_INTEGER;
}

export function sortGroupVersions(versions, discsCount = 0) {
  if (!Array.isArray(versions) || versions.length <= 1) return versions || [];
  return [...versions].sort((a, b) => {
    const tempA = isTemporaryLink(a?.link) ? 1 : 0;
    const tempB = isTemporaryLink(b?.link) ? 1 : 0;
    if (tempA !== tempB) return tempA - tempB;

    const ptA = a?.isPTBR ? 0 : 1;
    const ptB = b?.isPTBR ? 0 : 1;
    if (ptA !== ptB) return ptA - ptB;

    if (discsCount > 1) {
      const discA = getDiscSortRank(a?.disc);
      const discB = getDiscSortRank(b?.disc);
      if (discA !== discB) return discA - discB;
    }

    return getDownloadHostPriority(a?.link) - getDownloadHostPriority(b?.link);
  });
}

/**
 * Tira do grupo as versoes de link temporario quando outra versao do mesmo disco funciona, e refaz discos, regioes
 * e selo PT-BR com o que sobrou. Grupo em que nada sai volta intacto (o mesmo objeto).
 */
export function dropTemporaryVersions(group) {
  const versions = Array.isArray(group?.versions) ? group.versions : [];
  const servedDiscs = new Set(versions.filter((v) => !isTemporaryLink(v?.link)).map((v) => v?.disc || ''));
  const kept = versions.filter((v) => !isTemporaryLink(v?.link) || !servedDiscs.has(v?.disc || ''));
  if (kept.length === versions.length) return group;
  return {
    ...group,
    versions: kept,
    discs: new Set(kept.map((v) => v.disc).filter(Boolean)),
    regions: new Set(kept.map((v) => v.region).filter((r) => r && r !== 'Global')),
    isPTBR: kept.some((v) => v.isPTBR),
  };
}

// Campos do card que saem da lista de versoes. Usado no agrupamento e na leitura do cache.
function summarizeVersions(group) {
  const regions = Array.from(group.regions);
  const versions = sortGroupVersions(group.versions, group.discs.size);
  return {
    versions,
    bestSizeFormatted: versions[0]?.sizeFormatted || group.bestSizeFormatted,
    discsCount: group.discs.size,
    discsLabel: group.discs.size > 1 ? `${group.discs.size} Discos` : '',
    versionsCount: versions.length,
    versionsLabel: versions.length > 1 ? `${versions.length} Versões` : '',
    regionsLabel: regions.join(', '),
  };
}

export function resolveVersionDownloadLink(versions, selectedVersionIdx = 0) {
  if (!Array.isArray(versions) || versions.length === 0) return '#';
  const currentVersion = versions[selectedVersionIdx] || versions[0] || {};
  return toAccessibleDownloadUrl(currentVersion.link || versions[0]?.link || '#');
}

export function getCoverKey(url) {
  if (!url || typeof url !== 'string') return null;
  try {
    const clean = url.split('#')[0].split('?')[0];
    const fileName = decodeURIComponent(clean.substring(clean.lastIndexOf('/') + 1));
    if (!fileName) return null;
    const base = getBaseTitle(fileName);
    const comp = getComparisonKey(base);
    return comp || fileName.toLowerCase().replace(/[^a-z0-9]/g, '');
  } catch {
    return url.toLowerCase().replace(/[^a-z0-9]/g, '');
  }
}

export function computePopularityScore(displayTitle, rawPath, versionsCount, hasCover, isPTBR) {
  let score = 0;
  const lower = `${displayTitle} ${rawPath}`.toLowerCase();

  for (let i = 0; i < MASTER_HITS.length; i++) {
    const hit = MASTER_HITS[i];
    if (lower.includes(hit)) {
      score += Math.max(500 - i * 6, 250);
      break;
    }
  }

  for (let i = 0; i < POPULAR_KEYWORDS.length; i++) {
    const kw = POPULAR_KEYWORDS[i];
    if (lower.includes(kw)) {
      score += Math.max(250 - i * 3, 80);
      break;
    }
  }

  score += Math.min(versionsCount * 12, 60);
  if (hasCover) score += 50;
  if (isPTBR) score += 40;

  if (NOT_RETAIL_TERMS.demo.test(lower)) score -= 500;
  if (NOT_RETAIL_TERMS.beta.test(lower)) score -= 400;
  if (NOT_RETAIL_TERMS.promo.test(lower)) score -= 300;

  return score;
}

export function getUrlFileExtension(url) {
  if (!url || typeof url !== 'string') return '';
  const clean = url.trim().split(/[?#]/)[0];
  const match = clean.match(/\.([a-z0-9]{1,6})$/i);
  return match ? match[1].toLowerCase() : '';
}

function getPathFileExtension(rawPath) {
  if (!rawPath || typeof rawPath !== 'string') return '';
  const match = rawPath.trim().match(/\.([a-z0-9]{1,6})$/i);
  return match ? match[1].toLowerCase() : '';
}

/**
 * Verifica se uma entrada do manifesto `ps2` é compatível com PlayStation 2 físico via OPL
 * (apenas imagens ISO ou arquivos compactados que contêm ISO; exclui `.chd` e `.bin`).
 * A extensão real do link tem precedência sobre `path`, pois o catálogo possui entradas com
 * `path` `.iso` apontando para links `.chd` (e entradas com `path` `.chd` apontando para `.iso`/`.7z`).
 */
export function isPs2OplCompatibleEntry(entry) {
  if (!entry || typeof entry !== 'object') return false;
  const linkExt = getUrlFileExtension(entry.link);
  const pathExt = getPathFileExtension(entry.path);
  const fmt = String(entry.format || '').trim().toLowerCase();

  if (linkExt === 'chd' || linkExt === 'bin') return false;
  if (!linkExt && (pathExt === 'chd' || pathExt === 'bin' || fmt === 'chd' || fmt === 'bin')) {
    return false;
  }
  return true;
}

/**
 * Deduplica e agrupa uma lista crua de entradas de catálogo da plataforma.
 */
export function processAndGroupEntries(rawEntries, platform) {
  if (!Array.isArray(rawEntries) || rawEntries.length === 0) {
    return [];
  }

  let processed = rawEntries;
  if (platform?.filterCustom === 'futebol') {
    processed = rawEntries.filter((e) => {
      const p = (e.path || '').toLowerCase();
      return (
        p.includes('bomba') ||
        p.includes('pes 20') ||
        p.includes('futebol') ||
        p.includes('fifa') ||
        p.includes('we10') ||
        p.includes('brasileir')
      );
    });
  } else if (platform?.filterCustom === 'gta') {
    processed = rawEntries.filter((e) => {
      const p = (e.path || '').toLowerCase();
      return p.includes('gta') || p.includes('grand theft auto');
    });
  } else if (platform?.filterCustom === 'ps2iso') {
    processed = rawEntries
      .filter(isPs2OplCompatibleEntry)
      .map((e) => {
        const rawPath = e.path || '';
        const linkExt = getUrlFileExtension(e.link);
        if (/\.chd$/i.test(rawPath) && linkExt && linkExt !== 'chd') {
          return { ...e, path: rawPath.replace(/\.chd$/i, `.${linkExt}`) };
        }
        return e;
      });
  }

  const groups = [];
  const coverMap = new Map(); // coverKey -> grupos que usam a capa (o manifesto da a capa do jogo 1 as sequencias)
  const titleMap = new Map();

  // Pre-passo: titulo e chave de cada entrada, e as regioes de lancamento de cada chave, que a regra de
  // capa precisa conhecer antes de decidir (a entrada da outra regiao pode vir depois no manifesto).
  const resolved = new Array(processed.length);
  const regionsByKey = new Map();
  for (let i = 0; i < processed.length; i++) {
    const entry = processed[i];
    const rawPath = entry.path || '';
    const rawStem = (rawPath.includes('/') || rawPath.includes('\\')
      ? rawPath.substring(Math.max(rawPath.lastIndexOf('/'), rawPath.lastIndexOf('\\')) + 1)
      : rawPath).replace(/\.[^/.]+$/, '').trim();

    let baseTitle = getBaseTitle(rawPath);
    if (entry.name && typeof entry.name === 'string') {
      const cleanEntryName = entry.name.trim();
      // Nome curto de ROM de arcade (sfa3.zip): o titulo vem do `name`. Nao vale quando o `name` limpo e
      // o proprio nome do arquivo (Burnout.chd + "Burnout (Europe) (En,Fr,De,Es,It)"): ali o `name` so
      // traz regiao e idiomas, que separariam o card do mesmo jogo.
      const isArcadeStem = /^[a-z0-9_]{1,10}$/i.test(rawStem) && !rawStem.includes(' ')
        && getBaseTitle(cleanEntryName).toLowerCase() !== rawStem.toLowerCase();
      if (isArcadeStem && cleanEntryName.length > rawStem.length) {
        baseTitle = cleanEntryName;
      } else if (!baseTitle) {
        baseTitle = cleanEntryName;
      }
    }

    const compKey = getComparisonKey(baseTitle) || rawPath.toLowerCase();
    resolved[i] = { baseTitle, compKey };
    if (!regionsByKey.has(compKey)) regionsByKey.set(compKey, new Set());
    const keyRegions = regionsByKey.get(compKey);
    for (const r of extractReleaseRegions(rawPath)) keyRegions.add(r);
  }

  for (let i = 0; i < processed.length; i++) {
    const entry = processed[i];
    const rawPath = entry.path || '';
    const { baseTitle, compKey } = resolved[i];
    const coverUrl = resolveCoverUrl(entry);
    const coverKey = getCoverKey(coverUrl);
    const region = extractRegion(rawPath);
    const disc = extractDisc(rawPath);
    const isPTBR = region === 'Brasil' || /\b(Brasil|PT-BR|Dublado|Legendado|Traduzido|Bomba Patch)\b/i.test(rawPath);
    // Plataforma que junta romsets: o mesmo sf2.zip existe nos dois, e so o romset distingue as versoes.
    const sourceMnemonic = (entry.manifest_path || '').split('/')[0];
    const sourceLabel = platform?.sourceLabels?.[sourceMnemonic] || '';

    const versionData = {
      rawPath,
      sourceLabel,
      sizeFormatted: formatBytes(entry.size),
      sizeBytes: parseFloat(entry.size) || 0,
      region: region || 'Global',
      disc,
      isPTBR,
      format: (rawPath.split('.').pop() || 'ISO').toUpperCase(),
      coverUrl,
      link: entry.link || '#',
      genre: entry.genre || '',
    };

    let group = null;
    const coverCandidates = coverKey ? (coverMap.get(coverKey) || []) : [];
    for (let ci = 0; ci < coverCandidates.length && !group; ci++) {
      let candidate = coverCandidates[ci];
      while (candidate._mergedInto) candidate = candidate._mergedInto;
      if (isCompatibleForCoverMerge(candidate.displayTitle, baseTitle, regionsByKey)) {
        group = candidate;
      }
    }
    if (!group && compKey && titleMap.has(compKey)) {
      group = titleMap.get(compKey);
    }

    if (group && compKey && titleMap.has(compKey) && titleMap.get(compKey) !== group) {
      const otherGroup = titleMap.get(compKey);
      for (let v = 0; v < otherGroup.versions.length; v++) {
        const ver = otherGroup.versions[v];
        group.versions.push(ver);
        if (ver.disc) group.discs.add(ver.disc);
        if (ver.region) group.regions.add(ver.region);
        if (ver.isPTBR) group.isPTBR = true;
      }
      if (!group.coverUrl && otherGroup.coverUrl) {
        group.coverUrl = otherGroup.coverUrl;
        group.hasCover = true;
      }
      for (let kIdx = 0; kIdx < otherGroup._titleKeys.length; kIdx++) {
        const k = otherGroup._titleKeys[kIdx];
        if (titleMap.get(k) === otherGroup) {
          titleMap.set(k, group);
          group._titleKeys.push(k);
        }
      }
      // As listas de capa seguem apontando para o grupo absorvido; quem le segue `_mergedInto`.
      otherGroup._merged = true;
      otherGroup._mergedInto = group;
    }

    if (!group) {
      group = {
        id: `${platform?.id || 'game'}_${compKey}`,
        displayTitle: baseTitle,
        compKey: compKey,
        coverUrl: coverUrl,
        hasCover: Boolean(coverUrl),
        isPTBR: isPTBR,
        discs: new Set(),
        regions: new Set(),
        genre: entry.genre || '',
        versions: [versionData],
        bestSizeFormatted: versionData.sizeFormatted,
        rawPrimaryPath: rawPath,
        _titleKeys: [],
        _merged: false,
        _mergedInto: null,
      };
      if (disc) group.discs.add(disc);
      if (region) group.regions.add(region);
      groups.push(group);
    } else {
      group.versions.push(versionData);
      if (disc) group.discs.add(disc);
      if (region) group.regions.add(region);
      if (isPTBR) group.isPTBR = true;

      if (!group.coverUrl && coverUrl) {
        group.coverUrl = coverUrl;
        group.hasCover = true;
      }

      if (isPTBR || region === 'USA') {
        group.displayTitle = baseTitle;
        group.rawPrimaryPath = rawPath;
      }
    }

    if (coverKey) {
      if (!coverMap.has(coverKey)) coverMap.set(coverKey, []);
      const coverGroups = coverMap.get(coverKey);
      if (!coverGroups.includes(group)) coverGroups.push(group);
    }
    if (compKey && titleMap.get(compKey) !== group) {
      titleMap.set(compKey, group);
      group._titleKeys.push(compKey);
    }
  }

  const activeGroups = groups.filter((g) => !g._merged);
  const groupedList = activeGroups.map((g) => {
    const { _titleKeys, _merged, _mergedInto, ...rawGroup } = g;
    const cleanGroup = dropTemporaryVersions(rawGroup);
    const summary = summarizeVersions(cleanGroup);

    const score = computePopularityScore(
      cleanGroup.displayTitle,
      cleanGroup.rawPrimaryPath,
      summary.versionsCount,
      cleanGroup.hasCover,
      cleanGroup.isPTBR
    );

    return {
      ...cleanGroup,
      ...summary,
      popularityScore: score,
    };
  });

  // Games with covers first, then by popularity descending, then alphabetical
  return sortCatalogGames(groupedList, 'popular');
}

export function sortCatalogGames(games, sortBy = 'popular') {
  if (!Array.isArray(games)) return [];
  return [...games].sort((a, b) => {
    const aHas = a.hasCover ? 1 : 0;
    const bHas = b.hasCover ? 1 : 0;
    if (bHas !== aHas) return bHas - aHas;

    if (sortBy === 'popular') {
      if (b.popularityScore !== a.popularityScore) {
        return b.popularityScore - a.popularityScore;
      }
    }
    return (a.displayTitle || '').localeCompare(b.displayTitle || '', 'pt-BR');
  });
}

export function isGroupedCatalogCache(data) {
  return Array.isArray(data) && data.length > 0 && Array.isArray(data[0]?.versions);
}

export function hydrateGroupedCatalog(cachedData, platform) {
  if (!Array.isArray(cachedData) || cachedData.length === 0) return [];
  if (!isGroupedCatalogCache(cachedData)) {
    return processAndGroupEntries(cachedData, platform);
  }
  return cachedData.map((g) => {
    const restored = {
      ...g,
      discs: g.discs instanceof Set ? g.discs : new Set(Array.isArray(g.discs) ? g.discs : []),
      regions: g.regions instanceof Set ? g.regions : new Set(Array.isArray(g.regions) ? g.regions : []),
    };
    // Cache gravado antes da regra de link temporario: o grupo muda e os rotulos do card tem de acompanhar.
    const group = dropTemporaryVersions(restored);
    if (group !== restored) return { ...group, ...summarizeVersions(group) };
    return { ...group, versions: sortGroupVersions(group.versions, group.discs.size) };
  });
}

/**
 * Agrupa as entradas de forma assíncrona usando Web Worker no navegador,
 * evitando tarefas longas (> 200 ms) na thread principal durante a primeira carga.
 * Em ambientes sem Worker (Node, testes unitários) ou em caso de erro, executa síncrono.
 */
export async function processAndGroupEntriesAsync(entries, platform) {
  if (!Array.isArray(entries) || entries.length === 0) return [];

  if (typeof Worker !== 'undefined') {
    try {
      return await new Promise((resolve) => {
        let worker;
        try {
          worker = new Worker(new URL('./catalogWorker.js', import.meta.url), { type: 'module' });
        } catch {
          resolve(processAndGroupEntries(entries, platform));
          return;
        }

        const timeout = setTimeout(() => {
          try { worker.terminate(); } catch {}
          resolve(processAndGroupEntries(entries, platform));
        }, 20000);

        worker.onmessage = (event) => {
          clearTimeout(timeout);
          try { worker.terminate(); } catch {}
          if (event.data?.success && Array.isArray(event.data.grouped)) {
            resolve(hydrateGroupedCatalog(event.data.grouped, platform));
          } else {
            resolve(processAndGroupEntries(entries, platform));
          }
        };

        worker.onerror = () => {
          clearTimeout(timeout);
          try { worker.terminate(); } catch {}
          resolve(processAndGroupEntries(entries, platform));
        };

        worker.postMessage({ id: Date.now(), entries, platform });
      });
    } catch {
      return processAndGroupEntries(entries, platform);
    }
  }

  return processAndGroupEntries(entries, platform);
}

