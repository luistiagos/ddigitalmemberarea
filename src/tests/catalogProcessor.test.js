import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getBaseTitle,
  getComparisonKey,
  isCompatibleForCoverMerge,
  processAndGroupEntries,
  isGroupedCatalogCache,
  hydrateGroupedCatalog,
  computePopularityScore,
  extractReleaseRegions,
  ARCHIVE_PROXY_URL,
  isArchiveOrgUrl,
  isHuggingFaceUrl,
  toAccessibleDownloadUrl,
  isTemporaryLink,
  resolveVersionDownloadLink,
  getHfDownloadFileName,
  toHfSavedFileName,
  getUrlFileExtension,
  isPs2OplCompatibleEntry,
} from '../pages/access/utils/catalogProcessor.js';

test('getBaseTitle - strips file extension and tags', () => {
  const raw = 'atomiswave/Dolphin Blue (USA) [Rev 1].zip';
  const title = getBaseTitle(raw);
  assert.equal(title, 'Dolphin Blue');
});

test('getComparisonKey - standardizes roman numerals and words', () => {
  assert.equal(getComparisonKey(getBaseTitle('Grand Theft Auto: San Andreas (USA)')), 'grandtheftautosanandreas');
  assert.equal(getComparisonKey('Final Fantasy X'), 'finalfantasy10');
});

test('computePopularityScore - boosts master hits and PT-BR', () => {
  const gtaScore = computePopularityScore('Grand Theft Auto San Andreas', 'gta_sa.iso', 1, true, true);
  const genericScore = computePopularityScore('Obscure Game', 'obscure.iso', 1, false, false);

  assert.ok(gtaScore > genericScore);
});

test('processAndGroupEntries - deduplicates and groups multi-disc entries', () => {
  const rawEntries = [
    { path: 'ps1/Final Fantasy VII (Disc 1).chd', size: '500000000', link: 'http://ff7-1.chd', cover2d_url: 'http://ff7.png' },
    { path: 'ps1/Final Fantasy VII (Disc 2).chd', size: '500000000', link: 'http://ff7-2.chd', cover2d_url: 'http://ff7.png' },
    { path: 'ps1/Final Fantasy VII (Disc 3).chd', size: '500000000', link: 'http://ff7-3.chd', cover2d_url: 'http://ff7.png' },
  ];
  const platform = { id: 'ps1', mnemonic: 'ps1', name: 'PlayStation' };
  const grouped = processAndGroupEntries(rawEntries, platform);

  assert.equal(grouped.length, 1);
  assert.equal(grouped[0].displayTitle, 'Final Fantasy VII');
  assert.equal(grouped[0].versions.length, 3);
  assert.equal(grouped[0].discsCount, 3);
  assert.equal(grouped[0].discsLabel, '3 Discos');
});

test('processAndGroupEntries - does not merge distinct games sharing the same coverUrl', () => {
  const sharedSnesCover = 'https://cdn.digitalstoregames.com/covers/snes/street_fighter_alpha_2.png';
  const snesEntries = [
    { path: 'snes/Street Fighter Alpha 2 (USA).sfc', size: '4194304', link: 'https://dl/sfa2.sfc', cover2d_url: sharedSnesCover },
    { path: 'snes/Street Fighter 2 (USA).sfc', size: '2097152', link: 'https://dl/sf2.sfc', cover2d_url: sharedSnesCover },
    { path: 'snes/Street Fighter 2 Turbo (USA).sfc', size: '3145728', link: 'https://dl/sf2t.sfc', cover2d_url: sharedSnesCover },
  ];
  const snesGrouped = processAndGroupEntries(snesEntries, { id: 'snes', mnemonic: 'snes' });
  assert.equal(snesGrouped.length, 3, 'Street Fighter 2, 2 Turbo e Alpha 2 devem ficar em 3 grupos separados');

  const sharedGtaCover = 'https://cdn.digitalstoregames.com/covers/ps2/gta_sa.png';
  const gtaEntries = [
    { path: 'ps2/GTA Rio de Janeiro Brasil.iso', size: '4000000000', link: 'https://dl/gtario.iso', cover2d_url: sharedGtaCover },
    { path: 'ps2/GTA Dragon Ball Z.iso', size: '4000000000', link: 'https://dl/gtadbz.iso', cover2d_url: sharedGtaCover },
    { path: 'ps2/GTA Sonic.iso', size: '4000000000', link: 'https://dl/gtasonic.iso', cover2d_url: sharedGtaCover },
  ];
  const gtaGrouped = processAndGroupEntries(gtaEntries, { id: 'ps2', mnemonic: 'ps2' });
  assert.equal(gtaGrouped.length, 3, 'Mods distintos de GTA com a mesma capa devem ficar separados');

  const sharedDbzCover = 'https://cdn.digitalstoregames.com/covers/snes/dbz.png';
  const dbzEntries = [
    { path: 'snes/Dragon Ball Z - Super Butouden.sfc', size: '2000000', link: 'https://dl/dbz1.sfc', cover2d_url: sharedDbzCover },
    { path: 'snes/Dragon Ball Z - Super Butouden 2.sfc', size: '2000000', link: 'https://dl/dbz2.sfc', cover2d_url: sharedDbzCover },
  ];
  const dbzGrouped = processAndGroupEntries(dbzEntries, { id: 'snes', mnemonic: 'snes' });
  assert.equal(dbzGrouped.length, 2, 'Sequencias numeradas nao devem fundir pela capa');
});

test('processAndGroupEntries - merges translation and edition variants sharing the same coverUrl', () => {
  const re2Cover = 'https://cdn.digitalstoregames.com/covers/ps1/re2.png';
  const ps1Entries = [
    { path: 'ps1/Resident Evil 2 (USA).chd', size: '700000000', link: 'https://dl/re2_usa.chd', cover2d_url: re2Cover },
    { path: 'ps1/Resident Evil 2 Dublado e Traduzido PT-BR ISO PS1.chd', size: '710000000', link: 'https://dl/re2_ptbr.chd', cover2d_url: re2Cover },
  ];
  const ps1Grouped = processAndGroupEntries(ps1Entries, { id: 'ps1', mnemonic: 'psx' });
  assert.equal(ps1Grouped.length, 1, 'Resident Evil 2 e sua traducao PT-BR com a mesma capa devem agrupar');
  assert.equal(ps1Grouped[0].versions.length, 2);
  assert.equal(isCompatibleForCoverMerge('Crash Bandicoot 2', 'Crash Bandicoot 2 Cortex Strikes Back'), true);
});

test('hydrateGroupedCatalog - restores pre-grouped cache without re-running grouping and preserves Set fields', () => {
  const rawEntries = [
    { path: 'ps1/Crash Bandicoot 2 (USA).chd', size: '500000000', link: 'https://dl/cb2_usa.chd', cover2d_url: 'https://cdn/cb2.png' },
    { path: 'ps1/Crash Bandicoot 2 - Cortex Strikes Back (Brasil).chd', size: '510000000', link: 'https://dl/cb2_br.chd', cover2d_url: 'https://cdn/cb2.png' },
    { path: 'ps1/Crash Bandicoot 2 (Japan) (Disc 1).chd', size: '490000000', link: 'https://dl/cb2_jp.chd' },
  ];
  const platform = { id: 'ps1', mnemonic: 'psx', name: 'PlayStation' };
  const grouped = processAndGroupEntries(rawEntries, platform);

  assert.equal(grouped.length, 1);
  assert.equal(grouped[0].versions.length, 3);
  assert.equal(isGroupedCatalogCache(grouped), true);
  assert.equal(isGroupedCatalogCache(rawEntries), false);

  // Simula serialização em que Set vira Array ou permanece Set no IndexedDB
  const serialized = grouped.map((g) => ({
    ...g,
    discs: Array.from(g.discs),
    regions: Array.from(g.regions),
  }));
  const hydrated = hydrateGroupedCatalog(serialized, platform);
  assert.equal(hydrated.length, 1);
  assert.equal(hydrated[0].regions.has('Brasil'), true);
  assert.equal(hydrated[0].regions.has('USA'), true);
  assert.equal(hydrated[0].regions.has('Japão'), true);
  assert.equal(hydrated[0].discs.has('Disco 1'), true);
});

test('processAndGroupEntries - nome de arquivo de uma palavra nao vira titulo com regiao (isArcadeStem)', () => {
  const cover = 'https://cdn/covers/ps2/Burnout_Europe.png';
  const ps2 = processAndGroupEntries([
    { path: 'ps2/Burnout.chd', link: 'https://dl/jogo', name: 'Burnout (Europe) (En,Fr,De,Es,It)', cover2d_url: cover },
    { path: 'ps2/Burnout (USA).chd', link: 'https://dl/jogo', name: 'Burnout (USA)', cover2d_url: cover },
  ], { id: 'ps2', mnemonic: 'ps2' });
  assert.equal(ps2.length, 1, 'Burnout.chd e Burnout (USA).chd sao o mesmo jogo: 1 card');
  assert.equal(ps2[0].displayTitle, 'Burnout');
  assert.equal(ps2[0].versions.length, 2);

  const cps2 = processAndGroupEntries([
    { path: 'cps2/sfa3.zip', link: 'https://dl/jogo', name: 'Street Fighter Alpha 3 (Euro 980904)' },
  ], { id: 'cps2', mnemonic: 'cps2' });
  assert.equal(cps2[0].displayTitle, 'Street Fighter Alpha 3 (Euro 980904)', 'ROM de arcade segue usando o name');
});

test('extractReleaseRegions - regiao do nome do arquivo; idioma, demo e beta nao contam', () => {
  assert.deepEqual([...extractReleaseRegions('snes/Breath of Fire (USA).sfc')], ['US']);
  assert.deepEqual([...extractReleaseRegions('ps2/Burnout (Europe) (En,Fr,De,Es,It).chd')], ['EU']);
  assert.deepEqual([...extractReleaseRegions('ps2/Death by Degrees (Japan) (Taikenban).chd')], []);
  assert.deepEqual([...extractReleaseRegions('ps2/Silent Hill 3 Dublado PT-BR.iso')], ['BR']);
  assert.deepEqual([...extractReleaseRegions('ps2/Sem Tag.iso')], []);
});

test('processAndGroupEntries - capa igual: o mesmo jogo com nome regional junta, nomes da mesma regiao separam', () => {
  const group = (entries, id = 'snes') => processAndGroupEntries(entries, { id, mnemonic: id });

  const bof = group([
    { path: 'snes/Breath of Fire (USA).sfc', link: 'https://dl/jogo', cover2d_url: 'https://cdn/bof.png' },
    { path: 'snes/Breath of Fire - Ryuu no Senshi (Japan).sfc', link: 'https://dl/jogo', cover2d_url: 'https://cdn/bof.png' },
  ]);
  assert.equal(bof.length, 1, 'Breath of Fire US e o titulo japones sao o mesmo jogo');

  const ssw = group([
    { path: 'snes/Super Star Wars (USA).sfc', link: 'https://dl/jogo', cover2d_url: 'https://cdn/ssw.png' },
    { path: 'snes/Super Star Wars - Return of the Jedi (USA).sfc', link: 'https://dl/jogo', cover2d_url: 'https://cdn/ssw.png' },
  ]);
  assert.equal(ssw.length, 2, 'dois nomes na mesma regiao sao dois jogos');

  const dw = group([
    { path: 'ps2/Dynasty Warriors 4 (USA).chd', link: 'https://dl/jogo', cover2d_url: 'https://cdn/dw4.png' },
    { path: 'ps2/Dynasty Warriors 4 - Empires (USA).chd', link: 'https://dl/jogo', cover2d_url: 'https://cdn/dw4.png' },
  ], 'ps2');
  assert.equal(dw.length, 2, 'spin-off Empires na mesma regiao fica separado');

  const demo = group([
    { path: 'ps2/Death by Degrees (USA).chd', link: 'https://dl/jogo', cover2d_url: 'https://cdn/dbd.png' },
    { path: 'ps2/Death by Degrees - Tekken - Nina Williams (Japan).chd', link: 'https://dl/jogo', cover2d_url: 'https://cdn/dbd.png' },
    { path: 'ps2/Death by Degrees (Japan) (Taikenban).chd', link: 'https://dl/jogo', cover2d_url: 'https://cdn/dbd.png' },
  ], 'ps2');
  const dbdMain = demo.find((g) => g.versions.some((v) => v.rawPath.includes('Nina Williams')));
  assert.ok(dbdMain.versions.some((v) => v.rawPath === 'ps2/Death by Degrees (USA).chd'),
    'a demo japonesa nao faz o japones parecer sobreposto ao americano');
});

test('processAndGroupEntries - capa compartilhada por varios grupos: a entrada procura em todos', () => {
  const cover = 'https://cdn/ratchet1.png';
  const grouped = processAndGroupEntries([
    { path: 'ps2/Ratchet & Clank (USA).chd', link: 'https://dl/jogo', cover2d_url: cover },
    { path: 'ps2/Ratchet & Clank 2 (USA).chd', link: 'https://dl/jogo', cover2d_url: cover },
    { path: 'ps2/Ratchet & Clank 2 - Gagaga! Ginga no Commando-ssu (Japan).chd', link: 'https://dl/jogo', cover2d_url: cover },
  ], { id: 'ps2', mnemonic: 'ps2' });
  assert.equal(grouped.length, 2, 'Ratchet & Clank 1 e o 2 (com o titulo japones do 2) = 2 cards');
  const r2 = grouped.find((g) => g.versions.some((v) => v.rawPath.includes('Clank 2 (USA)')));
  assert.equal(r2.versions.length, 2, 'o titulo japones do 2 entra no card do 2, nao no do 1');
});

test('processAndGroupEntries - chaves internas nao vazam e grupos absorvidos sao filtrados', () => {
  const sharedCover = 'https://cdn/bof.png';
  const rawEntries = [
    { path: 'snes/Breath of Fire.sfc', link: 'https://dl/jogo' }, // sem capa -> cria grupo inicial via compKey
    { path: 'snes/Breath of Fire - Ryuu no Senshi (Japan).sfc', link: 'https://dl/jogo', cover2d_url: sharedCover }, // cria grupo com capa e regiao JP
    { path: 'snes/Breath of Fire (USA).sfc', link: 'https://dl/jogo', cover2d_url: sharedCover }, // casa com grupo 2 por regiao e absorve grupo 1 por compKey
  ];
  const grouped = processAndGroupEntries(rawEntries, { id: 'snes', mnemonic: 'snes' });
  assert.equal(grouped.length, 1, 'Grupo absorvido deve ser unificado em 1 card');
  assert.equal('_titleKeys' in grouped[0], false, '_titleKeys nao deve vazar');
  assert.equal('_coverKeys' in grouped[0], false, '_coverKeys nao deve vazar');
  assert.equal('_merged' in grouped[0], false, '_merged nao deve vazar');
  assert.equal('_mergedInto' in grouped[0], false, '_mergedInto nao deve vazar');
});

test('isCompatibleForCoverMerge - chave curta sem digito no fim nao junta pela regra de sequencia', () => {
  // Nenhum destes chega as barreiras abaixo: a chave curta nao termina em digito e a regra devolve false antes.
  assert.equal(isCompatibleForCoverMerge('Grand Theft Auto', 'Grand Theft Auto San Andreas'), false);
  assert.equal(isCompatibleForCoverMerge('Tekken', 'Tekken Tournament'), false);
  assert.equal(isCompatibleForCoverMerge('Mario', 'Mario Party'), false);
});

// Cada par abaixo tem o formato do controle e so a barreira nomeada o impede de juntar: sem ela, o par vira um card
// so. Docs: docs/modules/area-membros/bugs/2026-11-03-testes-do-acesso-dinamico-nao-exercitam-o-codigo.md (T5).
test('isCompatibleForCoverMerge - regra de sequencia: cada barreira bloqueia sozinha', () => {
  assert.equal(isCompatibleForCoverMerge('Crash Bandicoot 2', 'Crash Bandicoot 2 Cortex Strikes Back'), true,
    'controle: prefixo de 6+ terminando em digito e resto sem digito nem variante junta');

  assert.equal(isCompatibleForCoverMerge('PES 2013', 'PES 2013 Brasileirao'), false, 'franquia de mod (MOD_FRANCHISES)');
  assert.equal(isCompatibleForCoverMerge('Street Fighter 2', 'Street Fighter 2 Turbo'), false, 'variante (FORBIDDEN_VARIANTS)');
  assert.equal(isCompatibleForCoverMerge('Ys 2', 'Ys 2 Special'), false, 'prefixo com menos de 6 caracteres');
  assert.equal(isCompatibleForCoverMerge('Dragon Ball Z Budokai 2', 'Dragon Ball Z Budokai 2 Tenkaichi 3'), false,
    'digito no meio do resto (outro jogo numerado)');
});

test('isCompatibleForCoverMerge - regra de regiao: franquia de mod e prefixo curto nao juntam com regioes disjuntas', () => {
  const regions = (...pairs) => new Map(pairs.map(([title, rs]) => [getComparisonKey(title), new Set(rs)]));

  assert.equal(isCompatibleForCoverMerge('Breath of Fire', 'Breath of Fire Ryuu no Senshi',
    regions(['Breath of Fire', ['US']], ['Breath of Fire Ryuu no Senshi', ['JP']])), true,
    'controle: regioes disjuntas e prefixo de 6+ juntam');

  assert.equal(isCompatibleForCoverMerge('Winning Eleven 10', 'Winning Eleven 10 Bomba Patch',
    regions(['Winning Eleven 10', ['JP']], ['Winning Eleven 10 Bomba Patch', ['BR']])), false,
    'franquia de mod (MOD_FRANCHISES): o patch brasileiro nao e o jogo japones');
  assert.equal(isCompatibleForCoverMerge('Ys 2', 'Ys 2 Special',
    regions(['Ys 2', ['JP']], ['Ys 2 Special', ['KR']])), false,
    'prefixo com menos de 6 caracteres');
});

test('toAccessibleDownloadUrl - encaminha archive.org pelo proxy autenticado e preserva outros hosts', () => {
  assert.equal(isArchiveOrgUrl('https://archive.org/download/psvita/Game.zip'), true);
  assert.equal(isArchiveOrgUrl('https://ia801405.us.archive.org/23/items/psvita/Game.zip'), true);
  assert.equal(isArchiveOrgUrl('https://archive.org.evil.com/download/psvita/Game.zip'), false);
  assert.equal(isArchiveOrgUrl('ftp://archive.org/download/psvita/Game.zip'), false);
  assert.equal(isHuggingFaceUrl('https://huggingface.co/datasets/luistiagos/roms/resolve/main/ps2/Game.chd'), true);

  const rawArchive = 'https://archive.org/download/psvita/%23KILLALLZOMBIES%20%5BPCSE00965%5D.zip';
  assert.equal(
    toAccessibleDownloadUrl(rawArchive),
    `${ARCHIVE_PROXY_URL}?url=${encodeURIComponent(rawArchive)}`
  );

  const hfUrl = 'https://huggingface.co/datasets/luistiagos/roms/resolve/main/ps2/Game.chd';
  assert.equal(toAccessibleDownloadUrl(hfUrl), hfUrl);
  assert.equal(toAccessibleDownloadUrl('#'), '#');
  assert.equal(toAccessibleDownloadUrl(''), '#');
  assert.equal(resolveVersionDownloadLink([{ link: rawArchive }], 0), toAccessibleDownloadUrl(rawArchive));
});

test('processAndGroupEntries e hydrateGroupedCatalog - priorizam HuggingFace antes de Archive.org sem quebrar PT-BR nem multi-disco', () => {
  const grouped = processAndGroupEntries([
    {
      path: 'ps2/God of War (USA).iso',
      size: '4000000000',
      link: 'https://archive.org/download/ps2_redump/God%20of%20War%20(USA).iso',
      cover2d_url: 'https://cdn/gow.png',
    },
    {
      path: 'ps2/God of War (USA).chd',
      size: '2500000000',
      link: 'https://huggingface.co/datasets/luistiagos/roms/resolve/main/ps2/God%20of%20War%20(USA).chd',
      cover2d_url: 'https://cdn/gow.png',
    },
  ], { id: 'ps2', mnemonic: 'ps2' });

  assert.equal(grouped.length, 1);
  assert.ok(grouped[0].versions[0].link.startsWith('https://huggingface.co/'));
  assert.ok(grouped[0].versions[1].link.startsWith('https://archive.org/'));
  assert.equal(resolveVersionDownloadLink(grouped[0].versions, 0), grouped[0].versions[0].link);
  assert.equal(
    resolveVersionDownloadLink(grouped[0].versions, 1),
    `${ARCHIVE_PROXY_URL}?url=${encodeURIComponent(grouped[0].versions[1].link)}`
  );

  // Cache legado em IndexedDB com archive.org primeiro também é reordenado na hidratação
  const staleCache = [
    {
      ...grouped[0],
      versions: [grouped[0].versions[1], grouped[0].versions[0]],
      discs: [],
      regions: ['USA'],
    },
  ];
  const hydrated = hydrateGroupedCatalog(staleCache, { id: 'ps2', mnemonic: 'ps2' });
  assert.ok(hydrated[0].versions[0].link.startsWith('https://huggingface.co/'));

  // PT-BR continua primeiro mesmo quando Archive.org
  const ptbrFirst = processAndGroupEntries([
    {
      path: 'ps2/Silent Hill 2 (USA).chd',
      link: 'https://huggingface.co/datasets/luistiagos/roms/resolve/main/ps2/sh2.chd',
      cover2d_url: 'https://cdn/sh2.png',
    },
    {
      path: 'ps2/Silent Hill 2 (Brasil) (Traduzido).iso',
      link: 'https://archive.org/download/ps2_br/sh2_br.iso',
      cover2d_url: 'https://cdn/sh2.png',
    },
  ], { id: 'ps2', mnemonic: 'ps2' });
  assert.equal(ptbrFirst[0].versions[0].isPTBR, true);
  assert.ok(ptbrFirst[0].versions[0].link.startsWith('https://archive.org/'));
  assert.ok(resolveVersionDownloadLink(ptbrFirst[0].versions, 0).startsWith(`${ARCHIVE_PROXY_URL}?url=`));
});

// docs/modules/area-membros/bugs/2026-12-10-download-pelo-catalogo-da-area-do-cliente-salva-o-arquivo-com-percent-20-no-nome.md
test('getHfDownloadFileName - nome certo do arquivo do HF; null fora do HF ou com URL invalida', () => {
  const base = 'https://huggingface.co/datasets/luistiagos/psxchd/resolve/main/';
  assert.equal(getHfDownloadFileName(`${base}Gex%20%28Europe%29.chd?download=true`), 'Gex (Europe).chd');
  assert.equal(getHfDownloadFileName(`${base}Gex%20(Europe).chd`), 'Gex (Europe).chd');
  assert.equal(
    getHfDownloadFileName('https://huggingface.co/datasets/luistiagos/roms/resolve/main/ps2/Game.chd'),
    'Game.chd',
  );
  assert.equal(getHfDownloadFileName('https://archive.org/download/psvita/Game%20X.zip'), null);
  assert.equal(getHfDownloadFileName(`${ARCHIVE_PROXY_URL}?url=x`), null);
  assert.equal(getHfDownloadFileName('#'), null);
  assert.equal(getHfDownloadFileName(''), null);
  assert.equal(getHfDownloadFileName(undefined), null);
  assert.equal(getHfDownloadFileName(`${base}100%.chd`), null); // '%' solto
  assert.equal(getHfDownloadFileName('https://huggingface.co/'), null);
});

test('toHfSavedFileName - reproduz o nome que o navegador salva (cabecalhos reais do HF em 2026-12-10)', () => {
  assert.equal(toHfSavedFileName('Gex (Europe).chd'), 'Gex%20%28Europe%29.chd');
  assert.equal(
    toHfSavedFileName('3, 2, 1, Smurf! My First Racing Game (Europe) (En,Fr,De,Es,It,Nl).chd'),
    '3%2C%202%2C%201%2C%20Smurf%21%20My%20First%20Racing%20Game%20%28Europe%29%20%28En%2CFr%2CDe%2CEs%2CIt%2CNl%29.chd',
  );
  assert.equal(
    toHfSavedFileName("Adiboo & Paziral's Secret (Europe) (En,Fr,De,Es,It).chd"),
    'Adiboo%20%26%20Paziral%27s%20Secret%20%28Europe%29%20%28En%2CFr%2CDe%2CEs%2CIt%29.chd',
  );
  assert.equal(
    toHfSavedFileName('Canal+ Premier Manager (Europe) (Fr,Es,It).chd'),
    'Canal%2B%20Premier%20Manager%20%28Europe%29%20%28Fr%2CEs%2CIt%29.chd',
  );
  assert.equal(
    toHfSavedFileName('Beauty Salon (Europe) (En,Fr,De,Es,It) [b].nds'),
    'Beauty%20Salon%20%28Europe%29%20%28En%2CFr%2CDe%2CEs%2CIt%29%20%5Bb%5D.nds',
  );
  assert.equal(
    toHfSavedFileName('Copa América + Gold Cup 2019 ISO PS1.zip'),
    'Copa%20Am%C3%A9rica%20%2B%20Gold%20Cup%202019%20ISO%20PS1.zip',
  );
  assert.equal(toHfSavedFileName('007_Tomorrow-Never-Dies.chd'), '007_Tomorrow-Never-Dies.chd');
  assert.equal(toHfSavedFileName(''), '');
  assert.equal(toHfSavedFileName(null), '');
});

// docs/modules/area-membros/changes/2026-12-14-catalogo-ps2iso-opl/spec.md
test('isPs2OplCompatibleEntry e processAndGroupEntries (ps2iso) - exclui CHD e BIN pela extensao real do link e preserva ISO/compactados sem alterar ps2', () => {
  assert.equal(getUrlFileExtension('https://huggingface.co/datasets/luisluis123/ps2chd/resolve/main/Game.chd?download=true'), 'chd');
  assert.equal(getUrlFileExtension('https://dubsgamer.com/go/abc123'), '');

  const rawEntries = [
    // CHD real (HF) -> excluir
    { path: 'God of War (USA).chd', link: 'https://huggingface.co/datasets/luisluis123/ps2chd/resolve/main/God%20of%20War%20(USA).chd', cover2d_url: 'https://cdn/gow.png' },
    // Path .iso mas link .chd (caso real do manifesto ps2-redump-usa-chd) -> excluir
    { path: '007 - Quantum of Solace (USA).iso', link: 'https://archive.org/download/ps2-redump-usa-chd-part-0/007.chd', cover2d_url: 'https://cdn/007.png' },
    // Link sem extensao mas path/format .chd -> excluir
    { path: 'HiddenChd.chd', link: 'https://dubsgamer.com/go/chd1', cover2d_url: 'https://cdn/h1.png' },
    { path: 'HiddenChdFmt', format: 'chd', link: 'https://dubsgamer.com/go/chd2', cover2d_url: 'https://cdn/h2.png' },
    // BIN bruto -> excluir
    { path: 'Marvel vs. Capcom 2.chd', format: 'chd', link: 'https://archive.org/download/playstation2_essentials/Marvel.bin', cover2d_url: 'https://cdn/mvc2.png' },
    // ISO direto (HF) -> manter
    { path: 'Grand Theft Auto - San Andreas (BR).iso', link: 'https://huggingface.co/datasets/luisluis123/ps2mod/resolve/main/GTA_SA.iso', cover2d_url: 'https://cdn/gta.png' },
    // Compactado .7z (Archive) -> manter
    { path: 'God of War (Europe).7z', link: 'https://archive.org/download/ps2-eu-roms321com/all/God%20of%20War.7z', cover2d_url: 'https://cdn/gow.png' },
    // Redirect sem extensao (dubsgamer rar com ISO) -> manter
    { path: 'Bomba Patch 2026.iso', format: 'rar', link: 'https://dubsgamer.com/go/bp26', cover2d_url: 'https://cdn/bp.png' },
    // Path .chd rotulado errado no banco mas link .iso real -> manter e normalizar extensao para .iso
    { path: 'Dark Cloud.chd', format: 'chd', link: 'https://archive.org/download/playstation2_essentials/Dark%20Cloud.iso', cover2d_url: 'https://cdn/dc.png' },
    // Path .chd rotulado errado no banco mas link .7z real -> manter e normalizar extensao para .7z
    { path: 'Downforce.chd', format: 'chd', link: 'https://archive.org/download/ps2japanredumpmissing/Downforce.7z', cover2d_url: 'https://cdn/df.png' },
  ];

  assert.equal(isPs2OplCompatibleEntry(rawEntries[0]), false);
  assert.equal(isPs2OplCompatibleEntry(rawEntries[1]), false);
  assert.equal(isPs2OplCompatibleEntry(rawEntries[2]), false);
  assert.equal(isPs2OplCompatibleEntry(rawEntries[3]), false);
  assert.equal(isPs2OplCompatibleEntry(rawEntries[4]), false);
  assert.equal(isPs2OplCompatibleEntry(rawEntries[5]), true);
  assert.equal(isPs2OplCompatibleEntry(rawEntries[6]), true);
  assert.equal(isPs2OplCompatibleEntry(rawEntries[7]), true);
  assert.equal(isPs2OplCompatibleEntry(rawEntries[8]), true);
  assert.equal(isPs2OplCompatibleEntry(rawEntries[9]), true);

  // ps2iso: filtra CHD/BIN e normaliza path .chd cujo link real e .iso/.7z
  const groupedIso = processAndGroupEntries(rawEntries, { id: 'ps2iso', mnemonic: 'ps2', filterCustom: 'ps2iso' });
  const isoTitles = groupedIso.map((g) => g.displayTitle);
  assert.equal(groupedIso.length, 5);
  assert.ok(isoTitles.includes('God of War'));
  assert.ok(isoTitles.includes('Grand Theft Auto - San Andreas'));
  assert.ok(isoTitles.includes('Bomba Patch 2026'));
  assert.ok(isoTitles.includes('Dark Cloud'));
  assert.ok(isoTitles.includes('Downforce'));
  assert.ok(!isoTitles.includes('007 - Quantum of Solace'));
  assert.ok(!isoTitles.includes('Marvel vs. Capcom 2'));

  // Nenhuma versao em ps2iso pode apontar para .chd nem exibir formato CHD
  const allIsoVersions = groupedIso.flatMap((g) => g.versions);
  assert.equal(allIsoVersions.some((v) => /\.chd(\?|#|$)/i.test(v.link)), false);
  assert.equal(allIsoVersions.some((v) => v.format === 'CHD'), false);
  assert.equal(allIsoVersions.some((v) => /\.chd$/i.test(v.rawPath)), false);

  const darkCloud = groupedIso.find((g) => g.displayTitle === 'Dark Cloud');
  assert.equal(darkCloud.versions[0].rawPath, 'Dark Cloud.iso');
  assert.equal(darkCloud.versions[0].format, 'ISO');

  const downforce = groupedIso.find((g) => g.displayTitle === 'Downforce');
  assert.equal(downforce.versions[0].rawPath, 'Downforce.7z');
  assert.equal(downforce.versions[0].format, '7Z');

  // ps2 padrao NAO e alterado: continua incluindo CHD normalmente
  const groupedPs2 = processAndGroupEntries(rawEntries, { id: 'ps2', mnemonic: 'ps2' });
  const gowPs2 = groupedPs2.find((g) => g.displayTitle === 'God of War');
  assert.equal(gowPs2.versions.length, 2);
  assert.ok(gowPs2.versions.some((v) => v.format === 'CHD'));
});

// docs/modules/area-membros/bugs/2026-12-19-catalogo-acesso-entrega-primeiro-link-temporario-vencido-e-o-download-da-403.md
const TEMP_LINK = 'https://cdn.psgamedl.com/PS3-DEC/Deadpool%20(Europe).zip?e=1795710294&s=x';
const ARCHIVE_LINK = 'https://archive.org/download/sony_playstation3_d_part2/Deadpool%20(USA).iso';
const PS3 = { id: 'ps3', mnemonic: 'ps3' };

test('isTemporaryLink - so os CDNs assinados do ROMsFun, e nunca viram link na pagina', () => {
  for (const url of [TEMP_LINK, 'https://sto2.romsforever.co/0:/PS3-PSN/?e=1&s=x#Jogo.zip', 'https://sto.romsfast.com/OpenBOR/a.pak']) {
    assert.equal(isTemporaryLink(url), true, url);
    assert.equal(toAccessibleDownloadUrl(url), '#', url);
  }
  for (const url of [ARCHIVE_LINK, 'https://1fichier.com/?abc&af=1&e=1795620519&s=x', 'https://notpsgamedl.com/a.zip', '', null, 'x']) {
    assert.equal(isTemporaryLink(url), false, String(url));
  }
});

test('processAndGroupEntries - versao com link temporario sai do card quando outra funciona', () => {
  const [game, ...rest] = processAndGroupEntries([
    { path: 'Deadpool (Europe).zip', link: TEMP_LINK },
    { path: 'Deadpool (Brazil).zip', link: TEMP_LINK },
    { path: 'Deadpool (USA).iso', link: ARCHIVE_LINK, size: '5992808448' },
  ], PS3);

  assert.equal(rest.length, 0);
  assert.deepEqual(game.versions.map((v) => v.link), [ARCHIVE_LINK]);
  assert.equal(game.versionsCount, 1);
  assert.equal(game.versionsLabel, '');
  assert.equal(game.regionsLabel, 'USA');
  assert.equal(game.isPTBR, false);
  assert.equal(game.bestSizeFormatted, '5.58 GB');
  assert.equal(resolveVersionDownloadLink(game.versions), toAccessibleDownloadUrl(ARCHIVE_LINK));
});

test('processAndGroupEntries - jogo sem nenhum link que funcione sai do catalogo, e os outros ficam', () => {
  const games = processAndGroupEntries([
    { path: 'Jogo A (Europe).zip', link: TEMP_LINK },
    { path: 'Jogo B (USA).zip' },
    { path: 'Jogo C (USA).zip', link: 'link' },
    { path: 'Deadpool (USA).iso', link: ARCHIVE_LINK },
  ], PS3);
  assert.deepEqual(games.map((g) => g.displayTitle), ['Deadpool']);
});

test('processAndGroupEntries - versao temporaria sem disco sai e os discos que baixam ficam', () => {
  const [game] = processAndGroupEntries([
    { path: 'Jogo [DVD1].rar', link: ARCHIVE_LINK },
    { path: 'Jogo [DVD2].rar', link: ARCHIVE_LINK },
    { path: 'Jogo (USA).7z', link: TEMP_LINK },
  ], PS3);
  assert.equal(game.discsLabel, '2 Discos');
  assert.deepEqual(game.versions.map((v) => v.disc), ['Disco 1', 'Disco 2']);
});

test('hydrateGroupedCatalog - cache gravado antes da regra tambem perde o link temporario', () => {
  const version = (link, region) => ({ link, region, disc: '', isPTBR: false, sizeFormatted: '' });
  const [game] = hydrateGroupedCatalog([{
    displayTitle: 'Deadpool', versions: [version(TEMP_LINK, 'Europa'), version(ARCHIVE_LINK, 'USA')],
    discs: [], regions: ['Europa', 'USA'], versionsCount: 2, versionsLabel: '2 Versões', regionsLabel: 'Europa, USA',
  }], PS3);
  assert.deepEqual(game.versions.map((v) => v.link), [ARCHIVE_LINK]);
  assert.equal(game.versionsCount, 1);
  assert.equal(game.regionsLabel, 'USA');
});

test('hydrateGroupedCatalog - jogo so com link temporario no cache antigo sai da lista', () => {
  const cache = [TEMP_LINK, ARCHIVE_LINK].map((link, i) => ({
    displayTitle: `Jogo ${i}`, versions: [{ link, region: 'USA', disc: '', isPTBR: false }], discs: [], regions: ['USA'],
  }));
  assert.deepEqual(hydrateGroupedCatalog(cache, PS3).map((g) => g.displayTitle), ['Jogo 1']);
});
