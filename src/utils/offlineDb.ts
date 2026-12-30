import {
  CommentaryEntry,
  KnowledgeModule,
  KnowledgeSection,
  OfflineBibleBook,
  OfflineDatabaseMeta,
} from '../types';

const DB_NAME = 'pulpito_palavra_offline_kb_v1';
const DB_VERSION = 1;

const STORE_BIBLE = 'bible_books';
const STORE_MODULES = 'knowledge_modules';
const STORE_COMMENTARIES = 'offline_commentaries';
const STORE_META = 'meta';

export const DEFAULT_OFFLINE_META: OfflineDatabaseMeta = {
  bibleVersion: null,
  bibleVersionName: null,
  bibleDownloadedAt: null,
  bibleTotalBooks: 0,
  bibleTotalChapters: 0,
  bibleTotalVerses: 0,
  commentaryPackSyncedAt: null,
  commentaryPackCount: 0,
  autoSyncEnabled: true,
  wiersbeIndexed: false,
};

let dbPromise: Promise<IDBDatabase> | null = null;

function openOfflineDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível neste navegador.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_BIBLE)) {
        db.createObjectStore(STORE_BIBLE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_MODULES)) {
        db.createObjectStore(STORE_MODULES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_COMMENTARIES)) {
        db.createObjectStore(STORE_COMMENTARIES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('Erro ao abrir o banco de dados offline.'));
    };
  });
  return dbPromise;
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openOfflineDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = executor(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      })
  );
}

// ============================================================
// META OPERATIONS
// ============================================================
export async function getOfflineMeta(): Promise<OfflineDatabaseMeta> {
  try {
    const rec = await runTx<{ key: string; value: OfflineDatabaseMeta } | undefined>(
      STORE_META,
      'readonly',
      (store) => store.get('main')
    );
    return rec?.value ? { ...DEFAULT_OFFLINE_META, ...rec.value } : { ...DEFAULT_OFFLINE_META };
  } catch {
    return { ...DEFAULT_OFFLINE_META };
  }
}

export async function saveOfflineMeta(patch: Partial<OfflineDatabaseMeta>): Promise<OfflineDatabaseMeta> {
  const current = await getOfflineMeta();
  const next: OfflineDatabaseMeta = { ...current, ...patch };
  await runTx(STORE_META, 'readwrite', (store) => store.put({ key: 'main', value: next }));
  return next;
}

// ============================================================
// OFFLINE BIBLE OPERATIONS (66 BOOKS, 31,102 VERSES)
// ============================================================
let memoryBibleCache: OfflineBibleBook[] | null = null;

export async function saveFullOfflineBible(
  books: OfflineBibleBook[],
  version: string,
  versionName: string
): Promise<OfflineDatabaseMeta> {
  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_BIBLE, 'readwrite');
    const store = tx.objectStore(STORE_BIBLE);
    store.clear();
    for (const book of books) {
      store.put(book);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  memoryBibleCache = books;

  let totalChapters = 0;
  let totalVerses = 0;
  for (const b of books) {
    totalChapters += b.chapters.length;
    for (const ch of b.chapters) {
      totalVerses += ch.length;
    }
  }

  return saveOfflineMeta({
    bibleVersion: version,
    bibleVersionName: versionName,
    bibleDownloadedAt: new Date().toISOString(),
    bibleTotalBooks: books.length,
    bibleTotalChapters: totalChapters,
    bibleTotalVerses: totalVerses,
  });
}

export async function getAllOfflineBibleBooks(): Promise<OfflineBibleBook[]> {
  if (memoryBibleCache && memoryBibleCache.length > 0) {
    return memoryBibleCache;
  }
  try {
    const books = await runTx<OfflineBibleBook[]>(STORE_BIBLE, 'readonly', (store) =>
      store.getAll()
    );
    if (books.length > 0) {
      // Preserve canonical order by BOOK_CANON_ORDER
      books.sort((a, b) => {
        const idxA = BOOK_ORDER_INDEX.get(a.id) ?? 999;
        const idxB = BOOK_ORDER_INDEX.get(b.id) ?? 999;
        return idxA - idxB;
      });
      memoryBibleCache = books;
    }
    return books;
  } catch {
    return [];
  }
}

export async function getOfflineBibleBook(bookId: string): Promise<OfflineBibleBook | null> {
  const all = await getAllOfflineBibleBooks();
  return all.find((b) => b.id === bookId) ?? null;
}

export async function clearOfflineBible(): Promise<OfflineDatabaseMeta> {
  await runTx(STORE_BIBLE, 'readwrite', (store) => store.clear());
  memoryBibleCache = null;
  return saveOfflineMeta({
    bibleVersion: null,
    bibleVersionName: null,
    bibleDownloadedAt: null,
    bibleTotalBooks: 0,
    bibleTotalChapters: 0,
    bibleTotalVerses: 0,
  });
}

// Canonical order & aliases for Portuguese Bible lookup
const CANONICAL_IDS = [
  'gn', 'ex', 'lv', 'nm', 'dt', 'js', 'jz', 'rt', '1sm', '2sm', '1rs', '2rs', '1cr', '2cr',
  'ed', 'ne', 'et', 'job', 'sl', 'pv', 'ec', 'ct', 'is', 'jr', 'lm', 'ez', 'dn', 'os', 'jl',
  'am', 'ob', 'jn', 'mq', 'na', 'hc', 'sf', 'ag', 'zc', 'ml',
  'mt', 'mc', 'lc', 'jo', 'at', 'rm', '1co', '2co', 'gl', 'ef', 'fp', 'cl', '1ts', '2ts',
  '1tm', '2tm', 'tt', 'fm', 'hb', 'tg', '1pe', '2pe', '1jo', '2jo', '3jo', 'jd', 'ap',
];

const BOOK_ORDER_INDEX = new Map(CANONICAL_IDS.map((id, i) => [id, i]));

const PT_BOOK_ALIAS_TO_ID: Record<string, string> = {
  gn: 'gn', genesis: 'gn',
  ex: 'ex', exodo: 'ex',
  lv: 'lv', levitico: 'lv',
  nm: 'nm', numeros: 'nm',
  dt: 'dt', deuteronomio: 'dt',
  js: 'js', josue: 'js',
  jz: 'jz', juizes: 'jz',
  rt: 'rt', rute: 'rt',
  '1sm': '1sm', '1 sm': '1sm', '1 samuel': '1sm', 'i samuel': '1sm',
  '2sm': '2sm', '2 sm': '2sm', '2 samuel': '2sm', 'ii samuel': '2sm',
  '1rs': '1rs', '1 rs': '1rs', '1 reis': '1rs', 'i reis': '1rs',
  '2rs': '2rs', '2 rs': '2rs', '2 reis': '2rs', 'ii reis': '2rs',
  '1cr': '1cr', '1 cr': '1cr', '1 cronicas': '1cr', 'i cronicas': '1cr',
  '2cr': '2cr', '2 cr': '2cr', '2 cronicas': '2cr', 'ii cronicas': '2cr',
  ed: 'ed', esdras: 'ed',
  ne: 'ne', neemias: 'ne',
  et: 'et', ester: 'et',
  job: 'job', 'jo-at': 'job', 'jó': 'job',
  sl: 'sl', salmo: 'sl', salmos: 'sl',
  pv: 'pv', proverbios: 'pv',
  ec: 'ec', eclesiastes: 'ec',
  ct: 'ct', cantares: 'ct', 'cantico dos canticos': 'ct',
  is: 'is', isaias: 'is',
  jr: 'jr', jeremias: 'jr',
  lm: 'lm', lamentacoes: 'lm',
  ez: 'ez', ezequiel: 'ez',
  dn: 'dn', daniel: 'dn',
  os: 'os', oseias: 'os',
  jl: 'jl', joel: 'jl',
  am: 'am', amos: 'am',
  ob: 'ob', obadias: 'ob',
  jn: 'jn', jonas: 'jn',
  mq: 'mq', miqueias: 'mq',
  na: 'na', naum: 'na',
  hc: 'hc', habacuque: 'hc',
  sf: 'sf', sofonias: 'sf',
  ag: 'ag', ageu: 'ag',
  zc: 'zc', zacarias: 'zc',
  ml: 'ml', malaquias: 'ml',
  mt: 'mt', mateus: 'mt',
  mc: 'mc', marcos: 'mc',
  lc: 'lc', lucas: 'lc',
  jo: 'jo', joao: 'jo',
  at: 'at', atos: 'at', 'atos dos apostolos': 'at',
  rm: 'rm', romanos: 'rm',
  '1co': '1co', '1 co': '1co', '1 corintios': '1co', 'i corintios': '1co',
  '2co': '2co', '2 co': '2co', '2 corintios': '2co', 'ii corintios': '2co',
  gl: 'gl', galatas: 'gl',
  ef: 'ef', efesios: 'ef',
  fp: 'fp', filipenses: 'fp',
  cl: 'cl', colossenses: 'cl',
  '1ts': '1ts', '1 ts': '1ts', '1 tessalonicenses': '1ts', 'i tessalonicenses': '1ts',
  '2ts': '2ts', '2 ts': '2ts', '2 tessalonicenses': '2ts', 'ii tessalonicenses': '2ts',
  '1tm': '1tm', '1 tm': '1tm', '1 timoteo': '1tm', 'i timoteo': '1tm',
  '2tm': '2tm', '2 tm': '2tm', '2 timoteo': '2tm', 'ii timoteo': '2tm',
  tt: 'tt', tito: 'tt',
  fm: 'fm', filemom: 'fm', filemon: 'fm',
  hb: 'hb', hebreus: 'hb',
  tg: 'tg', tiago: 'tg',
  '1pe': '1pe', '1 pe': '1pe', '1 pedro': '1pe', 'i pedro': '1pe',
  '2pe': '2pe', '2 pe': '2pe', '2 pedro': '2pe', 'ii pedro': '2pe',
  '1jo': '1jo', '1 jo': '1jo', '1 joao': '1jo', 'i joao': '1jo',
  '2jo': '2jo', '2 jo': '2jo', '2 joao': '2jo', 'ii joao': '2jo',
  '3jo': '3jo', '3 jo': '3jo', '3 joao': '3jo', 'iii joao': '3jo',
  jd: 'jd', judas: 'jd',
  ap: 'ap', apocalipse: 'ap',
};

function stripDiacritics(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface OfflineVerseLookupResult {
  reference: string;
  book: string;
  bookId: string;
  testament: 'Antigo Testamento' | 'Novo Testamento';
  chapter: number;
  verseStart: number;
  verseEnd: number;
  text: string;
  versionName: string;
}

export async function lookupOfflineBibleReference(
  rawReference: string
): Promise<OfflineVerseLookupResult | null> {
  const books = await getAllOfflineBibleBooks();
  if (books.length === 0) return null;

  const trimmed = rawReference.trim();
  // Distinguish "Jó" (accented) from "Jo" (João) before stripping diacritics
  const isJobExplicit = /^j[óÓ]\s+\d/i.test(trimmed);

  // Match pattern: <BookName> <Chapter> [.: <VerseStart> [- <VerseEnd>]]
  const match = trimmed.match(
    /^([1-3I]{0,3}\s*[A-Za-zÀ-ÿ]+(?:\s+dos\s+[A-Za-zÀ-ÿ]+)?)\s+(\d+)(?:[.:](\d+)(?:\s*[-–]\s*(\d+))?)?/i
  );
  if (!match) return null;

  const rawBook = match[1].trim();
  const chapterNum = Number(match[2]);
  const verseStart = match[3] ? Number(match[3]) : 1;
  const verseEnd = match[4] ? Number(match[4]) : match[3] ? verseStart : 0;

  let bookId = isJobExplicit ? 'job' : PT_BOOK_ALIAS_TO_ID[stripDiacritics(rawBook)];
  if (!bookId) {
    const cleaned = stripDiacritics(rawBook).replace(/\s+/g, '');
    bookId = PT_BOOK_ALIAS_TO_ID[cleaned];
  }
  if (!bookId) return null;

  const book = books.find((b) => b.id === bookId);
  if (!book) return null;

  // Handle single-chapter books like "3 Jo 2" or "Jd 3" where chapterNum is actually the verse
  let resolvedChapter = chapterNum;
  let resolvedStart = verseStart;
  let resolvedEnd = verseEnd;
  if (book.chapters.length === 1 && !match[3] && chapterNum > 1) {
    resolvedChapter = 1;
    resolvedStart = chapterNum;
    resolvedEnd = chapterNum;
  }

  const chapterArr = book.chapters[resolvedChapter - 1];
  if (!chapterArr || chapterArr.length === 0) return null;

  const startIdx = Math.max(0, resolvedStart - 1);
  const endIdx =
    resolvedEnd > 0
      ? Math.min(chapterArr.length - 1, Math.max(startIdx, resolvedEnd - 1))
      : Math.min(chapterArr.length - 1, startIdx + 5);

  const selectedVerses: string[] = [];
  for (let i = startIdx; i <= endIdx; i++) {
    const prefix = startIdx === endIdx ? '' : `${i + 1} `;
    selectedVerses.push(`${prefix}${chapterArr[i]}`);
  }

  const meta = await getOfflineMeta();
  const formattedRef =
    startIdx === endIdx
      ? `${book.name} ${resolvedChapter}.${startIdx + 1}`
      : `${book.name} ${resolvedChapter}.${startIdx + 1}-${endIdx + 1}`;

  return {
    reference: formattedRef,
    book: book.name,
    bookId: book.id,
    testament: book.testament,
    chapter: resolvedChapter,
    verseStart: startIdx + 1,
    verseEnd: endIdx + 1,
    text: selectedVerses.join(' '),
    versionName: meta.bibleVersionName || 'Bíblia Offline',
  };
}

export interface OfflineBibleSearchHit {
  bookId: string;
  bookName: string;
  abbrev: string;
  testament: 'Antigo Testamento' | 'Novo Testamento';
  chapter: number;
  verse: number;
  reference: string;
  text: string;
}

export async function searchOfflineBibleFullText(
  query: string,
  options?: { testament?: 'Todos' | 'Antigo Testamento' | 'Novo Testamento'; limit?: number }
): Promise<OfflineBibleSearchHit[]> {
  const books = await getAllOfflineBibleBooks();
  if (books.length === 0) return [];

  const qNorm = stripDiacritics(query);
  if (qNorm.length < 2) return [];

  const limit = options?.limit ?? 60;
  const results: OfflineBibleSearchHit[] = [];

  // First check if query itself is a direct reference
  const directRef = await lookupOfflineBibleReference(query);
  if (directRef) {
    results.push({
      bookId: directRef.bookId,
      bookName: directRef.book,
      abbrev: directRef.bookId.toUpperCase(),
      testament: directRef.testament,
      chapter: directRef.chapter,
      verse: directRef.verseStart,
      reference: directRef.reference,
      text: directRef.text,
    });
  }

  const tokens = qNorm.split(' ').filter((t) => t.length >= 2);
  if (tokens.length === 0) return results;

  for (const book of books) {
    if (options?.testament && options.testament !== 'Todos' && book.testament !== options.testament) {
      continue;
    }
    for (let cIdx = 0; cIdx < book.chapters.length; cIdx++) {
      const chapter = book.chapters[cIdx];
      for (let vIdx = 0; vIdx < chapter.length; vIdx++) {
        const verseText = chapter[vIdx];
        const normText = stripDiacritics(verseText);
        if (tokens.every((t) => normText.includes(t))) {
          const ref = `${book.name} ${cIdx + 1}.${vIdx + 1}`;
          if (!results.some((r) => r.reference === ref)) {
            results.push({
              bookId: book.id,
              bookName: book.name,
              abbrev: book.abbrev,
              testament: book.testament,
              chapter: cIdx + 1,
              verse: vIdx + 1,
              reference: ref,
              text: verseText,
            });
          }
          if (results.length >= limit) return results;
        }
      }
    }
  }

  return results;
}

// ============================================================
// KNOWLEDGE MODULES (IMPORTED PDFs / BOOKS)
// ============================================================
let memoryModulesCache: KnowledgeModule[] | null = null;

export async function getAllKnowledgeModules(): Promise<KnowledgeModule[]> {
  if (memoryModulesCache) return memoryModulesCache;
  try {
    const mods = await runTx<KnowledgeModule[]>(STORE_MODULES, 'readonly', (store) =>
      store.getAll()
    );
    mods.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    memoryModulesCache = mods;
    return mods;
  } catch {
    return [];
  }
}

export async function saveKnowledgeModule(mod: KnowledgeModule): Promise<void> {
  await runTx(STORE_MODULES, 'readwrite', (store) => store.put(mod));
  const current = await getAllKnowledgeModules();
  const filtered = current.filter((m) => m.id !== mod.id);
  memoryModulesCache = [mod, ...filtered];
}

export async function deleteKnowledgeModule(moduleId: string): Promise<void> {
  await runTx(STORE_MODULES, 'readwrite', (store) => store.delete(moduleId));
  if (memoryModulesCache) {
    memoryModulesCache = memoryModulesCache.filter((m) => m.id !== moduleId);
  }
}

export interface KnowledgeSearchHit {
  moduleId: string;
  moduleTitle: string;
  moduleAuthor: string;
  moduleCategory: KnowledgeModule['category'];
  section: KnowledgeSection;
  score: number;
  snippet: string;
}

export async function searchKnowledgeModules(
  query: string,
  options?: { moduleIds?: string[]; limit?: number }
): Promise<KnowledgeSearchHit[]> {
  const modules = await getAllKnowledgeModules();
  if (modules.length === 0) return [];

  const qNorm = stripDiacritics(query);
  const tokens = qNorm.split(/[\s,;.:-]+/).filter((t) => t.length >= 3);
  const limit = options?.limit ?? 20;
  const hits: KnowledgeSearchHit[] = [];

  for (const mod of modules) {
    if (options?.moduleIds && options.moduleIds.length > 0 && !options.moduleIds.includes(mod.id)) {
      continue;
    }
    const modHeaderNorm = stripDiacritics(`${mod.title} ${mod.author} ${mod.category}`);

    for (const section of mod.sections) {
      if (tokens.length === 0) {
        hits.push({
          moduleId: mod.id,
          moduleTitle: mod.title,
          moduleAuthor: mod.author,
          moduleCategory: mod.category,
          section,
          score: 1,
          snippet: section.excerpt,
        });
        continue;
      }

      const titleNorm = stripDiacritics(section.title);
      const refsNorm = stripDiacritics(section.biblicalRefs.join(' '));
      const keywordsNorm = stripDiacritics(section.keywords.join(' '));
      const contentNorm = stripDiacritics(section.content);

      let score = 0;
      for (const tk of tokens) {
        if (titleNorm.includes(tk)) score += 6;
        if (refsNorm.includes(tk)) score += 5;
        if (keywordsNorm.includes(tk)) score += 4;
        if (modHeaderNorm.includes(tk)) score += 2;
        if (contentNorm.includes(tk)) score += 3;
      }

      if (score > 0) {
        // Extract relevant snippet around first matching token
        let snippet = section.excerpt;
        const firstToken = tokens.find((tk) => contentNorm.includes(tk));
        if (firstToken) {
          const idx = contentNorm.indexOf(firstToken);
          if (idx >= 0) {
            const start = Math.max(0, idx - 110);
            const end = Math.min(section.content.length, idx + 220);
            snippet =
              (start > 0 ? '…' : '') +
              section.content.slice(start, end).trim() +
              (end < section.content.length ? '…' : '');
          }
        }

        hits.push({
          moduleId: mod.id,
          moduleTitle: mod.title,
          moduleAuthor: mod.author,
          moduleCategory: mod.category,
          section,
          score,
          snippet,
        });
      }
    }
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit);
}

// ============================================================
// OFFLINE COMMENTARY PACKS
// ============================================================
let memoryCommentariesCache: CommentaryEntry[] | null = null;

export async function getAllOfflineCommentaries(): Promise<CommentaryEntry[]> {
  if (memoryCommentariesCache) return memoryCommentariesCache;
  try {
    const items = await runTx<CommentaryEntry[]>(STORE_COMMENTARIES, 'readonly', (store) =>
      store.getAll()
    );
    memoryCommentariesCache = items;
    return items;
  } catch {
    return [];
  }
}

export async function saveOfflineCommentaries(
  entries: CommentaryEntry[],
  replaceAll = false
): Promise<OfflineDatabaseMeta> {
  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_COMMENTARIES, 'readwrite');
    const store = tx.objectStore(STORE_COMMENTARIES);
    if (replaceAll) store.clear();
    for (const entry of entries) {
      store.put(entry);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  memoryCommentariesCache = null;
  const all = await getAllOfflineCommentaries();

  return saveOfflineMeta({
    commentaryPackSyncedAt: new Date().toISOString(),
    commentaryPackCount: all.length,
  });
}

export async function deleteOfflineCommentariesByPrefix(prefix: string): Promise<void> {
  const all = await getAllOfflineCommentaries();
  const toDelete = all.filter((c) => c.id.startsWith(prefix));
  if (toDelete.length === 0) return;

  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_COMMENTARIES, 'readwrite');
    const store = tx.objectStore(STORE_COMMENTARIES);
    for (const item of toDelete) {
      store.delete(item.id);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  memoryCommentariesCache = null;
  const remaining = await getAllOfflineCommentaries();
  await saveOfflineMeta({ commentaryPackCount: remaining.length });
}

export async function estimateOfflineStorageMB(): Promise<number> {
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      if (est.usage) {
        return Number((est.usage / (1024 * 1024)).toFixed(2));
      }
    }
  } catch {
    // Fallback below
  }
  return 0;
}
