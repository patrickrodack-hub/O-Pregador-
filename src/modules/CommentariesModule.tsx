import React, { useMemo, useState } from 'react';
import { Bookmark, Database, Printer, Search } from 'lucide-react';
import { RichBiblicalText, VerseRefButton, VerseRefList } from '../components/VerseRefButton';
import { COMMENTARY_ENTRIES } from '../data/commentaries';
import { COMMENTARY_SOURCES, CommentaryEntry, FontSizeScale } from '../types';
import { buildCommentaryPrintDoc, PrintableDocument } from '../utils/printEngine';

interface CommentariesModuleProps {
  offlineCommentaries: CommentaryEntry[];
  selectedId: string | null;
  onSelect: (entry: CommentaryEntry | null) => void;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
  fontSize: FontSizeScale;
  onOpenOfflineBase: () => void;
  onOpenVerse: (reference: string) => void;
  onPrintDocument: (doc: PrintableDocument) => void;
}

const READING_SCALE_CLASS: Record<FontSizeScale, string> = {
  sm: 'reading-sm',
  md: 'reading-md',
  lg: 'reading-lg',
  xl: 'reading-xl',
};

export const CommentariesModule: React.FC<CommentariesModuleProps> = ({
  offlineCommentaries,
  selectedId,
  onSelect,
  isFavorite,
  onToggleFavorite,
  fontSize,
  onOpenOfflineBase,
  onOpenVerse,
  onPrintDocument,
}) => {
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<string>('Todas');

  const allCommentaries = useMemo(() => {
    const map = new Map<string, CommentaryEntry>();
    for (const item of offlineCommentaries) {
      map.set(item.id, item);
    }
    for (const item of COMMENTARY_ENTRIES) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    return Array.from(map.values());
  }, [offlineCommentaries]);

  const availableSources = useMemo(() => {
    const set = new Set<string>(COMMENTARY_SOURCES);
    for (const entry of offlineCommentaries) {
      for (const s of entry.consultedSources) {
        if (s.work) set.add(s.work);
      }
    }
    return Array.from(set);
  }, [offlineCommentaries]);

  const selectedEntry = useMemo(
    () => allCommentaries.find((c) => c.id === selectedId) ?? null,
    [allCommentaries, selectedId]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allCommentaries.filter((entry) => {
      if (
        sourceFilter !== 'Todas' &&
        !entry.consultedSources.some((s) => s.work === sourceFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        entry.passage.toLowerCase().includes(q) ||
        entry.book.toLowerCase().includes(q) ||
        entry.title.toLowerCase().includes(q) ||
        entry.theme.toLowerCase().includes(q) ||
        entry.expositoryAnalysis.toLowerCase().includes(q)
      );
    });
  }, [allCommentaries, query, sourceFilter]);

  if (selectedEntry) {
    const fav = isFavorite(selectedEntry.id);
    return (
      <article className="print-content max-w-4xl mx-auto">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-stone-200 dark:border-stone-800">
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
          >
            ← Voltar aos comentários bíblicos
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleFavorite(selectedEntry.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap ${
                fav
                  ? 'border-[#854D0E]/40 bg-[#854D0E]/10 text-[#854D0E] dark:border-[#D4A359]/50 dark:bg-[#D4A359]/15 dark:text-[#E5C287]'
                  : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22] text-stone-700 dark:text-stone-200'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${fav ? 'fill-current' : ''}`} />
              {fav ? 'Favoritado' : 'Favoritar'}
            </button>
            <button
              type="button"
              onClick={() => onPrintDocument(buildCommentaryPrintDoc(selectedEntry))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir / PDF
            </button>
          </div>
        </div>

        <header className="pt-8 pb-6 border-b border-stone-200 dark:border-stone-800">
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
            <VerseRefButton
              reference={selectedEntry.passage}
              onOpenVerse={onOpenVerse}
              className="font-semibold"
            />
            <span aria-hidden="true">·</span>
            <span>{selectedEntry.book}</span>
            <span aria-hidden="true">·</span>
            <span>{selectedEntry.theme}</span>
          </div>
          <h1 className="mt-3 text-3xl font-semibold text-stone-900 dark:text-stone-100 leading-tight">
            {selectedEntry.title}
          </h1>
        </header>

        <div className={`mt-8 space-y-7 text-stone-800 dark:text-stone-200 ${READING_SCALE_CLASS[fontSize]}`}>
          <section>
            <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100 mb-2">
              Contexto Histórico e Literário
            </h2>
            <p className="text-stone-700 dark:text-stone-300">
              <RichBiblicalText text={selectedEntry.historicalContext} onOpenVerse={onOpenVerse} />
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100 mb-2">
              Análise Expositiva
            </h2>
            <p className="text-stone-700 dark:text-stone-300 whitespace-pre-line">
              <RichBiblicalText text={selectedEntry.expositoryAnalysis} onOpenVerse={onOpenVerse} />
            </p>
          </section>

          <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F4F0E8]/70 dark:bg-[#16191E] p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100 mb-1.5">
                Enfoque Homilético (para o Púlpito)
              </h2>
              <p className="text-stone-700 dark:text-stone-300">
                <RichBiblicalText text={selectedEntry.homileticInsight} onOpenVerse={onOpenVerse} />
              </p>
            </div>
            <div className="pt-3 border-t border-stone-200/80 dark:border-stone-800">
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100 mb-1.5">
                Aplicação Pastoral
              </h2>
              <p className="text-stone-700 dark:text-stone-300">
                <RichBiblicalText text={selectedEntry.pastoralApplication} onOpenVerse={onOpenVerse} />
              </p>
            </div>
          </section>

          <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 sm:p-6">
            <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100 mb-3">
              Roteiro de Consulta nas Obras de Referência
            </h2>
            <dl className="divide-y divide-stone-100 dark:divide-stone-800 text-sm">
              {selectedEntry.consultedSources.map((src, idx) => (
                <div key={idx} className="py-3 first:pt-0 last:pb-0">
                  <dt className="font-semibold text-[#1E3A5F] dark:text-[#D4A359]">{src.work}</dt>
                  <dd className="mt-1 text-stone-600 dark:text-stone-400">
                    <RichBiblicalText text={src.studyGuideNote} onOpenVerse={onOpenVerse} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <VerseRefList
            label="Referências cruzadas:"
            references={selectedEntry.crossReferences}
            onOpenVerse={onOpenVerse}
          />
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-stone-900 dark:text-stone-100">
            Comentários Bíblicos Offline ({allCommentaries.length})
          </h1>
          <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
            Sínteses expositivas integradas com pacotes offline sincronizados e módulos de comentários importados em PDF do seu computador.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenOfflineBase}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap self-start"
        >
          <Database className="w-3.5 h-3.5" />
          Importar PDF / Sincronizar Base
        </button>
      </div>

      {/* Editorial Copyright Notice */}
      <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F4F0E8]/70 dark:bg-[#16191E] p-4 sm:p-5 text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
        <strong className="font-semibold text-stone-900 dark:text-stone-100">
          Base Expositiva 100% Offline:
        </strong>{' '}
        Estes comentários ficam gravados no banco local do seu dispositivo (incluindo os módulos gerados a partir dos seus arquivos PDF pessoais na aba Base Offline &amp; PDF) e servem de referência para pesquisa e geração de ministrações.
      </div>

      {/* Search + Reference Works Filter */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrar comentário por passagem (ex.: Atos 1.8), livro, autor ou tema..."
            className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] pl-10 pr-4 py-2.5 text-sm text-stone-900 dark:text-stone-100"
          />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Filtrar por obra bibliográfica ou PDF importado:
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSourceFilter('Todas')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                sourceFilter === 'Todas'
                  ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                  : 'bg-stone-100 dark:bg-stone-800/70 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
              }`}
            >
              Todas as fontes
            </button>
            {availableSources.map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setSourceFilter(src)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  sourceFilter === src
                    ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                    : 'bg-stone-100 dark:bg-stone-800/70 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                }`}
              >
                {src}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Commentary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((entry) => {
          const fav = isFavorite(entry.id);
          return (
            <div
              key={entry.id}
              onClick={() => onSelect(entry)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(entry);
                }
              }}
              className="group cursor-pointer rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 hover:border-[#1E3A5F]/40 dark:hover:border-[#D4A359]/40 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <VerseRefButton
                      reference={entry.passage}
                      onOpenVerse={onOpenVerse}
                      className="font-semibold"
                    />
                    <span aria-hidden="true">·</span>
                    <span>{entry.theme}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(entry.id);
                    }}
                    className={`p-1 rounded ${
                      fav ? 'text-[#854D0E] dark:text-[#D4A359]' : 'text-stone-400 hover:text-stone-700'
                    }`}
                    aria-label="Favoritar comentário"
                  >
                    <Bookmark className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <h3 className="mt-2 text-lg font-semibold text-stone-900 dark:text-stone-100 group-hover:text-[#1E3A5F] dark:group-hover:text-[#E5C287] transition-colors">
                  {entry.title}
                </h3>
                <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 line-clamp-3 leading-relaxed">
                  {entry.expositoryAnalysis}
                </p>
              </div>

              <div className="mt-4 pt-3.5 border-t border-stone-100 dark:border-stone-800/80 flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                <span>{entry.consultedSources.length} referências bibliográficas</span>
                <span className="font-medium text-stone-700 dark:text-stone-300 group-hover:underline">
                  Ler comentário →
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
