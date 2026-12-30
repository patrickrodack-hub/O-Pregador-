import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  FilePlus2,
  Layers,
  Loader2,
  Search,
  Sparkles,
} from 'lucide-react';
import { VerseRefButton, VerseRefList } from '../components/VerseRefButton';
import {
  BIBLE_BOOKS,
  BIBLE_CHARACTERS,
  BIBLE_EVENTS,
  BIBLE_VERSES,
} from '../data/bibleSearch';
import {
  BibleCanonFilter,
  BibleSearchType,
  KnowledgeModule,
  OfflineBibleBook,
} from '../types';
import { shareOrCopyText } from '../utils/exportHelpers';
import {
  KnowledgeSearchHit,
  OfflineBibleSearchHit,
  searchKnowledgeModules,
  searchOfflineBibleFullText,
} from '../utils/offlineDb';

interface BibleSearchModuleProps {
  offlineBibleBooks: OfflineBibleBook[];
  offlineBibleVersionName: string | null;
  knowledgeModules: KnowledgeModule[];
  initialView?: 'search' | 'reader';
  onClearInitialView?: () => void;
  onCreateSermonFromVerse: (ref: string, text: string) => void;
  onGenerateFromVerse?: (ref: string, text: string) => void;
  onOpenOfflineBase: () => void;
  onOpenVerse: (reference: string) => void;
  onNotify: (msg: string) => void;
}

const SEARCH_TYPES: BibleSearchType[] = [
  'Todos',
  'Versículo',
  'Livro',
  'Personagem',
  'Evento',
  'Tema',
  'Doutrina',
];

const CANON_FILTERS: BibleCanonFilter[] = [
  'Todos',
  'Antigo Testamento',
  'Novo Testamento',
  'Evangelhos',
  'Cartas Paulinas',
  'Livros Proféticos',
  'Livros Poéticos',
];

export const BibleSearchModule: React.FC<BibleSearchModuleProps> = ({
  offlineBibleBooks,
  offlineBibleVersionName,
  knowledgeModules,
  initialView,
  onClearInitialView,
  onCreateSermonFromVerse,
  onGenerateFromVerse,
  onOpenOfflineBase,
  onOpenVerse,
  onNotify,
}) => {
  const [activeMode, setActiveMode] = useState<'search' | 'reader'>(initialView ?? 'search');
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState<BibleSearchType>('Todos');
  const [canonFilter, setCanonFilter] = useState<BibleCanonFilter>('Todos');

  // Async full-text offline Bible + PDF module search results
  const [fullBibleHits, setFullBibleHits] = useState<OfflineBibleSearchHit[]>([]);
  const [moduleHits, setModuleHits] = useState<KnowledgeSearchHit[]>([]);
  const [searchingOfflineDb, setSearchingOfflineDb] = useState(false);

  // Full 66-book Offline Bible Reader state
  const [readerTestament, setReaderTestament] = useState<'Todos' | 'Antigo Testamento' | 'Novo Testamento'>('Todos');
  const [selectedBookId, setSelectedBookId] = useState<string>('gn');
  const [selectedChapter, setSelectedChapter] = useState<number>(1);

  useEffect(() => {
    if (initialView) {
      setActiveMode(initialView);
      onClearInitialView?.();
    }
  }, [initialView, onClearInitialView]);

  useEffect(() => {
    if (offlineBibleBooks.length > 0 && !offlineBibleBooks.some((b) => b.id === selectedBookId)) {
      setSelectedBookId(offlineBibleBooks[0].id);
      setSelectedChapter(1);
    }
  }, [offlineBibleBooks, selectedBookId]);

  const q = query.trim().toLowerCase();

  // Trigger debounced search in 100% offline IndexedDB Bible & PDF modules
  useEffect(() => {
    if (activeMode !== 'search') return;
    if (q.length < 2) {
      setFullBibleHits([]);
      setModuleHits([]);
      setSearchingOfflineDb(false);
      return;
    }

    let cancelled = false;
    setSearchingOfflineDb(true);

    const timer = window.setTimeout(async () => {
      try {
        const testamentOpt: 'Todos' | 'Antigo Testamento' | 'Novo Testamento' =
          canonFilter === 'Antigo Testamento'
            ? 'Antigo Testamento'
            : canonFilter === 'Novo Testamento'
              ? 'Novo Testamento'
              : 'Todos';

        const [bibleRes, modRes] = await Promise.all([
          offlineBibleBooks.length > 0 && ['Todos', 'Versículo', 'Tema', 'Doutrina'].includes(searchType)
            ? searchOfflineBibleFullText(q, { testament: testamentOpt, limit: 40 })
            : Promise.resolve([]),
          knowledgeModules.length > 0
            ? searchKnowledgeModules(q, { limit: 12 })
            : Promise.resolve([]),
        ]);

        if (!cancelled) {
          setFullBibleHits(bibleRes);
          setModuleHits(modRes);
        }
      } finally {
        if (!cancelled) setSearchingOfflineDb(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [q, activeMode, canonFilter, searchType, offlineBibleBooks.length, knowledgeModules.length]);

  const matchesCanon = (tags: BibleCanonFilter[]) =>
    canonFilter === 'Todos' || tags.includes(canonFilter);

  const filteredVerses = useMemo(() => {
    if (!['Todos', 'Versículo', 'Tema', 'Doutrina'].includes(searchType)) return [];
    return BIBLE_VERSES.filter((v) => {
      if (!matchesCanon(v.canonTags)) return false;
      if (!q) return true;
      if (searchType === 'Tema') {
        return v.themes.some((t) => t.toLowerCase().includes(q)) || v.text.toLowerCase().includes(q);
      }
      if (searchType === 'Doutrina') {
        return (
          v.doctrines.some((d) => d.toLowerCase().includes(q)) ||
          v.ministerialNote.toLowerCase().includes(q)
        );
      }
      return (
        v.reference.toLowerCase().includes(q) ||
        v.book.toLowerCase().includes(q) ||
        v.text.toLowerCase().includes(q) ||
        v.themes.some((t) => t.toLowerCase().includes(q)) ||
        v.doctrines.some((d) => d.toLowerCase().includes(q)) ||
        v.characters.some((c) => c.toLowerCase().includes(q)) ||
        v.events.some((e) => e.toLowerCase().includes(q)) ||
        v.ministerialNote.toLowerCase().includes(q)
      );
    });
  }, [q, searchType, canonFilter]);

  const filteredBooks = useMemo(() => {
    if (!['Todos', 'Livro'].includes(searchType)) return [];
    return BIBLE_BOOKS.filter((b) => {
      if (!matchesCanon(b.canonTags)) return false;
      if (!q) return searchType === 'Livro' ? true : false;
      return (
        b.name.toLowerCase().includes(q) ||
        b.abbr.toLowerCase().includes(q) ||
        b.division.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.theme.toLowerCase().includes(q) ||
        b.keyVerseText.toLowerCase().includes(q)
      );
    });
  }, [q, searchType, canonFilter]);

  const filteredCharacters = useMemo(() => {
    if (!['Todos', 'Personagem'].includes(searchType)) return [];
    return BIBLE_CHARACTERS.filter((c) => {
      if (!matchesCanon(c.canonTags)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.books.some((b) => b.toLowerCase().includes(q)) ||
        c.keyLessons.some((l) => l.toLowerCase().includes(q))
      );
    });
  }, [q, searchType, canonFilter]);

  const filteredEvents = useMemo(() => {
    if (!['Todos', 'Evento'].includes(searchType)) return [];
    return BIBLE_EVENTS.filter((ev) => {
      if (!matchesCanon(ev.canonTags)) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.period.toLowerCase().includes(q) ||
        ev.reference.toLowerCase().includes(q) ||
        ev.summary.toLowerCase().includes(q) ||
        ev.theologicalMeaning.toLowerCase().includes(q)
      );
    });
  }, [q, searchType, canonFilter]);

  const totalMatches =
    filteredVerses.length +
    filteredBooks.length +
    filteredCharacters.length +
    filteredEvents.length +
    fullBibleHits.length +
    moduleHits.length;

  const readerBooksFiltered = useMemo(() => {
    if (readerTestament === 'Todos') return offlineBibleBooks;
    return offlineBibleBooks.filter((b) => b.testament === readerTestament);
  }, [offlineBibleBooks, readerTestament]);

  const activeBook = useMemo(
    () => offlineBibleBooks.find((b) => b.id === selectedBookId) ?? offlineBibleBooks[0] ?? null,
    [offlineBibleBooks, selectedBookId]
  );

  const activeChapterVerses = useMemo(() => {
    if (!activeBook) return [];
    return activeBook.chapters[selectedChapter - 1] ?? [];
  }, [activeBook, selectedChapter]);

  const handleCopyVerse = async (ref: string, text: string) => {
    const res = await shareOrCopyText(ref, `"${text}" (${ref})`);
    onNotify(res === 'copied' || res === 'shared' ? `Versículo ${ref} copiado.` : 'Não foi possível copiar.');
  };

  const openBookInReader = (bookName: string) => {
    const match = offlineBibleBooks.find(
      (b) => b.name.toLowerCase() === bookName.toLowerCase()
    );
    if (match) {
      setSelectedBookId(match.id);
      setSelectedChapter(1);
      setActiveMode('reader');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      onOpenOfflineBase();
    }
  };

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-stone-900 dark:text-stone-100">
            Bíblia &amp; Pesquisa Offline
          </h1>
          <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
            Pesquise em toda a Bíblia offline, nos 66 livros, personagens, eventos, temas e módulos PDF importados ou leia capítulo por capítulo sem internet.
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-1 shrink-0 self-start">
          <button
            type="button"
            onClick={() => setActiveMode('search')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              activeMode === 'search'
                ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            Pesquisa Unificada
          </button>
          <button
            type="button"
            onClick={() => setActiveMode('reader')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              activeMode === 'reader'
                ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Ler Bíblia (66 livros)
          </button>
        </div>
      </div>

      {/* Offline Bible Status Strip */}
      <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F4F0E8]/70 dark:bg-[#16191E] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-stone-700 dark:text-stone-300">
          <Database className="w-4 h-4 text-[#1E3A5F] dark:text-[#D4A359] shrink-0" />
          {offlineBibleBooks.length >= 66 ? (
            <span>
              <strong>Bíblia 100% offline ativa:</strong> {offlineBibleVersionName || 'ACF'} ({offlineBibleBooks.length} livros)
              {knowledgeModules.length > 0
                ? ` · + ${knowledgeModules.length} módulo(s) PDF pesquisáveis`
                : ''}
            </span>
          ) : (
            <span>
              Bíblia completa ainda não sincronizada neste dispositivo. Baixe automaticamente para pesquisar e ler os 66 livros 100% offline.
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onOpenOfflineBase}
          className="font-semibold text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap"
        >
          {offlineBibleBooks.length >= 66 ? 'Gerenciar Base Offline & PDF →' : 'Baixar Bíblia 100% Offline →'}
        </button>
      </div>

      {/* MODE 1: UNIFIED OFFLINE SEARCH */}
      {activeMode === 'search' && (
        <>
          {/* Search Bar */}
          <div className="space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Digite qualquer versículo (ex.: Romanos 8.28), palavra da Bíblia, personagem, livro ou termo dos PDFs importados..."
                className="w-full rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] pl-10 pr-4 py-3 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] dark:focus:ring-[#D4A359]"
              />
            </div>

            {/* Mode Selector */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-stone-500 dark:text-stone-400 mr-1">
                  Buscar em:
                </span>
                {SEARCH_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setSearchType(type)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      searchType === type
                        ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                        : 'bg-stone-100 dark:bg-stone-800/70 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Canon Filters */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-xs font-medium text-stone-500 dark:text-stone-400 mr-1">
                Divisão canônica:
              </span>
              {CANON_FILTERS.map((cf) => (
                <button
                  key={cf}
                  type="button"
                  onClick={() => setCanonFilter(cf)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap border ${
                    canonFilter === cf
                      ? 'border-[#1E3A5F] dark:border-[#D4A359] bg-[#1E3A5F]/10 dark:bg-[#D4A359]/15 text-[#1E3A5F] dark:text-[#E5C287]'
                      : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  {cf}
                </button>
              ))}
            </div>
          </div>

          {/* Results Count */}
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 tabular-nums">
            {searchingOfflineDb && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>
              {totalMatches} resultado(s) encontrado(s)
              {searchType === 'Todos' && !q
                ? ' · Digite qualquer palavra para buscar em todos os 31.102 versículos e módulos PDF offline'
                : ''}
            </span>
          </div>

          {totalMatches === 0 && !searchingOfflineDb ? (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-10 text-center">
              <p className="text-base font-medium text-stone-900 dark:text-stone-100">
                Nenhum registro corresponde à pesquisa atual.
              </p>
              <p className="mt-1.5 text-sm text-stone-500 dark:text-stone-400">
                Experimente trocar a divisão canônica para &ldquo;Todos&rdquo; ou buscar por termos como &ldquo;Espírito&rdquo;, &ldquo;Graça&rdquo;, &ldquo;Salmos 23&rdquo; ou &ldquo;Paulo&rdquo;.
              </p>
            </div>
          ) : (
            <div className="space-y-10">
              {/* Full-Text 100% Offline Bible Results */}
              {fullBibleHits.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100">
                      Bíblia Completa Offline ({fullBibleHits.length} versículos)
                    </h2>
                    <span className="text-xs text-stone-500 dark:text-stone-400">
                      {offlineBibleVersionName || 'Base Offline'}
                    </span>
                  </div>
                  <div className="divide-y divide-stone-200 dark:divide-stone-800 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22]">
                    {fullBibleHits.map((hit) => (
                      <div key={`${hit.bookId}-${hit.chapter}-${hit.verse}`} className="p-4 sm:p-5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                            <VerseRefButton
                              reference={hit.reference}
                              onOpenVerse={onOpenVerse}
                              className="font-semibold"
                            />
                            <span aria-hidden="true">·</span>
                            <span>{hit.testament}</span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => handleCopyVerse(hit.reference, hit.text)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 whitespace-nowrap"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              Copiar
                            </button>
                            <button
                              type="button"
                              onClick={() => onCreateSermonFromVerse(hit.reference, hit.text)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap"
                            >
                              <FilePlus2 className="w-3.5 h-3.5" />
                              Usar em esboço
                            </button>
                            {onGenerateFromVerse && (
                              <button
                                type="button"
                                onClick={() => onGenerateFromVerse(hit.reference, hit.text)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                Gerar
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="font-editorial italic text-base text-stone-900 dark:text-stone-100 leading-relaxed">
                          “{hit.text}”
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Imported PDF Knowledge Modules Results */}
              {moduleHits.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                      <Layers className="w-5 h-5 text-[#1E3A5F] dark:text-[#D4A359]" />
                      Módulos PDF &amp; Comentários Offline ({moduleHits.length})
                    </h2>
                    <button
                      type="button"
                      onClick={onOpenOfflineBase}
                      className="text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap"
                    >
                      Abrir todos os módulos →
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {moduleHits.map((hit) => (
                      <div
                        key={`${hit.moduleId}-${hit.section.id}`}
                        className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-2.5"
                      >
                        <div className="text-xs text-stone-500 dark:text-stone-400">
                          <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359]">
                            {hit.moduleTitle}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{hit.moduleCategory}</span>
                        </div>
                        <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                          {hit.section.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                          {hit.snippet}
                        </p>
                        {hit.section.biblicalRefs.length > 0 && (
                          <VerseRefList
                            label="Referências:"
                            references={hit.section.biblicalRefs.slice(0, 6)}
                            onOpenVerse={onOpenVerse}
                            className="pt-1"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Curated Verses with Ministerial Notes */}
              {filteredVerses.length > 0 && (
                <section className="space-y-4">
                  <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100">
                    Versículos Comentados para o Púlpito ({filteredVerses.length})
                  </h2>
                  <div className="divide-y divide-stone-200 dark:divide-stone-800 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22]">
                    {filteredVerses.map((v) => (
                      <div key={v.id} className="p-5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                            <VerseRefButton
                              reference={v.reference}
                              onOpenVerse={onOpenVerse}
                              className="font-semibold"
                            />
                            <span aria-hidden="true">·</span>
                            <span>{v.testament}</span>
                            <span aria-hidden="true">·</span>
                            <span>{v.themes.join(', ')}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyVerse(v.reference, v.text)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 whitespace-nowrap"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              Copiar
                            </button>
                            <button
                              type="button"
                              onClick={() => onCreateSermonFromVerse(v.reference, v.text)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap"
                            >
                              <FilePlus2 className="w-3.5 h-3.5" />
                              Usar em esboço
                            </button>
                          </div>
                        </div>

                        <p className="font-editorial italic text-base sm:text-lg text-stone-900 dark:text-stone-100 leading-relaxed">
                          “{v.text}”
                        </p>
                        <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                          <strong className="text-stone-800 dark:text-stone-200">Nota ministerial:</strong>{' '}
                          {v.ministerialNote}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Books of the Bible (66 books) */}
              {filteredBooks.length > 0 && (
                <section className="space-y-4">
                  <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100">
                    Livros da Bíblia ({filteredBooks.length})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {filteredBooks.map((book) => (
                      <div
                        key={book.id}
                        className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-4 space-y-2 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                            <span>{book.division}</span>
                            <span className="font-mono tabular-nums">{book.chapters} cap.</span>
                          </div>
                          <h3 className="mt-1 text-base font-semibold text-stone-900 dark:text-stone-100">
                            {book.name}{' '}
                            <span className="font-mono text-xs font-normal text-stone-500">({book.abbr})</span>
                          </h3>
                          <p className="mt-1 text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                            {book.theme}
                          </p>
                        </div>
                        <div className="pt-2.5 border-t border-stone-100 dark:border-stone-800 text-xs space-y-1.5">
                          <span className="text-stone-500 dark:text-stone-400">Autor: {book.author}</span>
                          <p className="font-editorial italic text-stone-700 dark:text-stone-300">
                            “{book.keyVerseText}” (
                            <VerseRefButton
                              reference={book.keyVerseRef}
                              onOpenVerse={onOpenVerse}
                              className="not-italic text-[11px]"
                            />
                            )
                          </p>
                          {offlineBibleBooks.length >= 66 && (
                            <button
                              type="button"
                              onClick={() => openBookInReader(book.name)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:underline pt-1"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              Ler livro completo offline →
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Characters */}
              {filteredCharacters.length > 0 && (
                <section className="space-y-4">
                  <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100">
                    Personagens Bíblicos ({filteredCharacters.length})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredCharacters.map((char) => (
                      <div
                        key={char.id}
                        className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-2.5"
                      >
                        <div className="text-xs text-stone-500 dark:text-stone-400">
                          <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359]">{char.role}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{char.testament}</span>
                        </div>
                        <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                          {char.name}
                        </h3>
                        <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                          {char.summary}
                        </p>
                        <ul className="list-disc pl-5 text-xs text-stone-700 dark:text-stone-300 space-y-1">
                          {char.keyLessons.map((lesson, idx) => (
                            <li key={idx}>{lesson}</li>
                          ))}
                        </ul>
                        <VerseRefList
                          label="Referências:"
                          references={char.keyReferences}
                          onOpenVerse={onOpenVerse}
                          className="pt-1"
                        />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Events */}
              {filteredEvents.length > 0 && (
                <section className="space-y-4">
                  <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100">
                    Eventos Bíblicos ({filteredEvents.length})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {filteredEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-2"
                      >
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                          <span>{ev.period}</span>
                          <span aria-hidden="true">·</span>
                          <VerseRefButton reference={ev.reference} onOpenVerse={onOpenVerse} />
                        </div>
                        <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                          {ev.title}
                        </h3>
                        <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                          {ev.summary}
                        </p>
                        <p className="text-xs text-stone-700 dark:text-stone-300 pt-1">
                          <strong>Significado teológico:</strong> {ev.theologicalMeaning}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </>
      )}

      {/* MODE 2: FULL 66-BOOK OFFLINE BIBLE READER */}
      {activeMode === 'reader' && (
        <section className="space-y-6">
          {offlineBibleBooks.length === 0 ? (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-10 text-center space-y-4">
              <Database className="w-8 h-8 mx-auto text-[#1E3A5F] dark:text-[#D4A359]" />
              <div className="space-y-1.5">
                <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                  Bíblia Completa Offline ainda não baixada
                </h2>
                <p className="text-sm text-stone-600 dark:text-stone-400 max-w-lg mx-auto">
                  Baixe os 66 livros (31.102 versículos) em português para o banco local do seu dispositivo e leia ou pesquise qualquer capítulo 100% sem internet.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenOfflineBase}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-5 py-2.5 text-sm font-medium text-white dark:text-[#121417] hover:opacity-90"
              >
                <Database className="w-4 h-4" />
                Ir para Base Offline e Baixar Bíblia
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Book & Chapter Controls */}
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['Todos', 'Antigo Testamento', 'Novo Testamento'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setReaderTestament(t);
                          const nextList =
                            t === 'Todos'
                              ? offlineBibleBooks
                              : offlineBibleBooks.filter((b) => b.testament === t);
                          if (nextList.length > 0 && !nextList.some((b) => b.id === selectedBookId)) {
                            setSelectedBookId(nextList[0].id);
                            setSelectedChapter(1);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                          readerTestament === t
                            ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                            : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-stone-500 dark:text-stone-400">
                    {offlineBibleVersionName || 'Bíblia Offline'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1">
                      Livro ({readerBooksFiltered.length})
                    </label>
                    <select
                      value={activeBook?.id ?? ''}
                      onChange={(e) => {
                        setSelectedBookId(e.target.value);
                        setSelectedChapter(1);
                      }}
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                    >
                      {readerBooksFiltered.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.chapters.length} cap.)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1">
                      Capítulo
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={selectedChapter <= 1}
                        onClick={() => setSelectedChapter((c) => Math.max(1, c - 1))}
                        className="p-2 rounded-lg border border-stone-300 dark:border-stone-700 disabled:opacity-40 text-stone-700 dark:text-stone-200"
                        aria-label="Capítulo anterior"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <select
                        value={selectedChapter}
                        onChange={(e) => setSelectedChapter(Number(e.target.value))}
                        className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100 tabular-nums"
                      >
                        {activeBook?.chapters.map((_, idx) => (
                          <option key={idx + 1} value={idx + 1}>
                            Capítulo {idx + 1}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!activeBook || selectedChapter >= activeBook.chapters.length}
                        onClick={() =>
                          setSelectedChapter((c) =>
                            activeBook ? Math.min(activeBook.chapters.length, c + 1) : c
                          )
                        }
                        className="p-2 rounded-lg border border-stone-300 dark:border-stone-700 disabled:opacity-40 text-stone-700 dark:text-stone-200"
                        aria-label="Próximo capítulo"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Active Chapter Verses */}
              {activeBook && (
                <article className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 sm:p-8 space-y-5">
                  <header className="pb-4 border-b border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-stone-500 dark:text-stone-400">
                        {activeBook.testament} · {activeChapterVerses.length} versículos
                      </div>
                      <h2 className="mt-1 font-editorial text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100">
                        {activeBook.name} {selectedChapter}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const chapterText = activeChapterVerses
                          .map((v, i) => `${i + 1} ${v}`)
                          .join('\n');
                        handleCopyVerse(`${activeBook.name} ${selectedChapter}`, chapterText);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copiar capítulo
                    </button>
                  </header>

                  <div className="space-y-3">
                    {activeChapterVerses.map((verseText, idx) => {
                      const verseNum = idx + 1;
                      const ref = `${activeBook.name} ${selectedChapter}.${verseNum}`;
                      return (
                        <div
                          key={verseNum}
                          className="group rounded-lg px-2.5 py-2 -mx-2.5 hover:bg-stone-50 dark:hover:bg-stone-900/50 transition-colors"
                        >
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => onOpenVerse(ref)}
                              className="font-mono text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359] mt-1 shrink-0 tabular-nums hover:underline"
                              title={`Abrir explanação de ${ref}`}
                            >
                              {verseNum}
                            </button>
                            <div className="flex-1 min-w-0">
                              <p
                                onClick={() => onOpenVerse(ref)}
                                className="cursor-pointer font-editorial text-base sm:text-lg leading-relaxed text-stone-900 dark:text-stone-100"
                              >
                                {verseText}
                              </p>
                              <div className="mt-1.5 flex flex-wrap items-center gap-3 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity text-xs">
                                <button
                                  type="button"
                                  onClick={() => onOpenVerse(ref)}
                                  className="text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
                                >
                                  Ver explanação
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopyVerse(ref, verseText)}
                                  className="text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
                                >
                                  Copiar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onCreateSermonFromVerse(ref, verseText)}
                                  className="text-[#1E3A5F] dark:text-[#D4A359] hover:underline"
                                >
                                  Usar em esboço
                                </button>
                                {onGenerateFromVerse && (
                                  <button
                                    type="button"
                                    onClick={() => onGenerateFromVerse(ref, verseText)}
                                    className="text-[#1E3A5F] dark:text-[#D4A359] hover:underline"
                                  >
                                    Gerar ministração
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Bottom Chapter Navigation */}
                  <div className="pt-5 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={selectedChapter <= 1}
                      onClick={() => {
                        setSelectedChapter((c) => Math.max(1, c - 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 disabled:opacity-40"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Capítulo anterior
                    </button>
                    <span className="font-mono text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                      {activeBook.name} {selectedChapter} / {activeBook.chapters.length}
                    </span>
                    <button
                      type="button"
                      disabled={selectedChapter >= activeBook.chapters.length}
                      onClick={() => {
                        setSelectedChapter((c) => Math.min(activeBook.chapters.length, c + 1));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 disabled:opacity-40"
                    >
                      Próximo capítulo
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
