import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Music,
  Printer,
  Share2,
  Timer,
  Trash2,
} from 'lucide-react';
import { RichBiblicalText, VerseRefButton } from '../components/VerseRefButton';
import { getHymnById } from '../data/hymns';
import { LITURGY_GUIDES } from '../data/liturgies';
import { FontSizeScale, LiturgyGuide, PersonalNote } from '../types';
import { formatLiturgyPlainText, shareOrCopyText } from '../utils/exportHelpers';
import { buildLiturgyPrintDoc, PrintableDocument } from '../utils/printEngine';

interface LiturgiesModuleProps {
  selectedId: string | null;
  onSelect: (liturgy: LiturgyGuide | null) => void;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
  onStartTimer: (minutes: number, title: string) => void;
  readingMode: boolean;
  onToggleReadingMode: () => void;
  fontSize: FontSizeScale;
  notes: PersonalNote[];
  onSaveNote: (note: PersonalNote) => void;
  onDeleteNote: (id: string) => void;
  onNotify: (msg: string) => void;
  onOpenVerse: (reference: string) => void;
  onOpenHymn: (hymnId: string) => void;
  onPrintDocument: (doc: PrintableDocument) => void;
}

const READING_SCALE_CLASS: Record<FontSizeScale, string> = {
  sm: 'reading-sm',
  md: 'reading-md',
  lg: 'reading-lg',
  xl: 'reading-xl',
};

export const LiturgiesModule: React.FC<LiturgiesModuleProps> = ({
  selectedId,
  onSelect,
  isFavorite,
  onToggleFavorite,
  onStartTimer,
  readingMode,
  onToggleReadingMode,
  fontSize,
  notes,
  onSaveNote,
  onDeleteNote,
  onNotify,
  onOpenVerse,
  onOpenHymn,
  onPrintDocument,
}) => {
  const [activeOrdinationId, setActiveOrdinationId] = useState('ord-diaconos');
  const [liturgyNote, setLiturgyNote] = useState('');

  const selectedLiturgy = useMemo(
    () => LITURGY_GUIDES.find((l) => l.id === selectedId) ?? null,
    [selectedId]
  );

  const linkedNotes = useMemo(
    () =>
      selectedLiturgy
        ? notes.filter((n) => n.linkedItemType === 'liturgia' && n.linkedItemId === selectedLiturgy.id)
        : [],
    [notes, selectedLiturgy]
  );

  if (selectedLiturgy) {
    const fav = isFavorite(selectedLiturgy.id);
    const activeVariant = selectedLiturgy.subVariants?.find((v) => v.id === activeOrdinationId) ??
      selectedLiturgy.subVariants?.[0];

    return (
      <article className={`print-content mx-auto ${readingMode ? 'max-w-3xl py-4' : 'max-w-4xl'}`}>
        <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-stone-200 dark:border-stone-800">
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 whitespace-nowrap"
          >
            ← Todas as cerimônias e liturgias
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onStartTimer(selectedLiturgy.estimatedMinutes, selectedLiturgy.title)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3.5 py-2 text-xs font-medium text-white dark:text-[#121417] whitespace-nowrap shrink-0"
            >
              <Timer className="w-3.5 h-3.5" />
              Cronômetro ({selectedLiturgy.estimatedMinutes} min)
            </button>
            <button
              type="button"
              onClick={onToggleReadingMode}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5" />
              {readingMode ? 'Sair da leitura' : 'Modo púlpito'}
            </button>
            <button
              type="button"
              onClick={() => onToggleFavorite(selectedLiturgy.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 ${
                fav
                  ? 'border-[#854D0E]/40 bg-[#854D0E]/10 text-[#854D0E] dark:border-[#D4A359]/50 dark:bg-[#D4A359]/15 dark:text-[#E5C287]'
                  : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22] text-stone-700 dark:text-stone-200'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${fav ? 'fill-current' : ''}`} />
              {fav ? 'Favoritada' : 'Favoritar'}
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await shareOrCopyText(selectedLiturgy.title, formatLiturgyPlainText(selectedLiturgy));
                onNotify(res === 'copied' ? 'Liturgia copiada.' : 'Liturgia compartilhada.');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 whitespace-nowrap shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" />
              Compartilhar
            </button>
            <button
              type="button"
              onClick={() => onPrintDocument(buildLiturgyPrintDoc(selectedLiturgy))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir / PDF
            </button>
          </div>
        </div>

        <header className="pt-8 pb-6 border-b border-stone-200 dark:border-stone-800">
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
            <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359]">
              {selectedLiturgy.category}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Duração média: {selectedLiturgy.estimatedMinutes} min</span>
          </div>
          <h1 className="mt-3 text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100 leading-tight">
            {selectedLiturgy.title}
          </h1>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
            {selectedLiturgy.subtitle}
          </p>
        </header>

        <div className={`mt-8 space-y-8 text-stone-800 dark:text-stone-200 ${READING_SCALE_CLASS[fontSize]}`}>
          {/* Sub-variants for Culto de Ordenação */}
          {selectedLiturgy.subVariants && activeVariant && (
            <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                  Selecione o Ofício Ministerial para Consagração
                </h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {selectedLiturgy.subVariants.map((variant) => (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setActiveOrdinationId(variant.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        activeVariant.id === variant.id
                          ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                      }`}
                    >
                      {variant.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-4">
                <div>
                  <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                    Qualificação Bíblica — {activeVariant.label}
                  </h3>
                  <p className="mt-1.5 text-stone-700 dark:text-stone-300">
                    <RichBiblicalText text={activeVariant.biblicalQualification} onOpenVerse={onOpenVerse} />
                  </p>
                </div>

                <div>
                  <h4 className="font-sans text-xs font-semibold text-stone-500 dark:text-stone-400 mb-2">
                    Perguntas de Exame e Compromisso Público
                  </h4>
                  <ul className="list-disc pl-5 space-y-1.5 text-stone-700 dark:text-stone-300">
                    {activeVariant.examinationQuestions.map((q, idx) => (
                      <li key={idx}>
                        <RichBiblicalText text={q} onOpenVerse={onOpenVerse} />
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="font-sans text-xs font-semibold text-stone-500 dark:text-stone-400 mb-2">
                    Procedimentos Específicos
                  </h4>
                  <ol className="list-decimal pl-5 space-y-1.5 text-stone-700 dark:text-stone-300">
                    {activeVariant.procedures.map((proc, idx) => (
                      <li key={idx}>
                        <RichBiblicalText text={proc} onOpenVerse={onOpenVerse} />
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="rounded-lg border border-stone-200 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#121417] p-4">
                  <p className="text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1.5">
                    Oração Sugerida ({activeVariant.label})
                  </p>
                  <p className="font-editorial italic text-stone-800 dark:text-stone-200">
                    “{activeVariant.prayer}”
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Leituras Bíblicas */}
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100">
              Leituras Bíblicas Recomendadas
            </h2>
            <div className="divide-y divide-stone-200 dark:divide-stone-800 border-y border-stone-200 dark:border-stone-800">
              {selectedLiturgy.primaryScriptures.map((sc, idx) => (
                <div key={idx} className="py-4 space-y-1.5">
                  <div>
                    <VerseRefButton
                      reference={sc.ref}
                      onOpenVerse={onOpenVerse}
                      className="text-xs font-semibold"
                    />
                  </div>
                  <p className="font-editorial italic text-stone-800 dark:text-stone-200">
                    “{sc.text}”
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Orientações Práticas */}
          <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100 mb-3">
              Orientações e Procedimentos Pastorais
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-stone-700 dark:text-stone-300">
              {selectedLiturgy.guidelines.map((g, idx) => (
                <li key={idx}>
                  <RichBiblicalText text={g} onOpenVerse={onOpenVerse} />
                </li>
              ))}
            </ul>
          </section>

          {/* Ordem da Cerimônia */}
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100">
              Ordem da Cerimônia
            </h2>
            <div className="space-y-3">
              {selectedLiturgy.ceremonyOrder.map((step) => {
                const stepHymns = (step.hymnIds ?? [])
                  .map((id) => getHymnById(id))
                  .filter((h): h is NonNullable<typeof h> => Boolean(h));

                return (
                  <div
                    key={step.step}
                    className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-4 sm:p-5 flex gap-4"
                  >
                    <span className="font-mono text-sm font-semibold text-[#1E3A5F] dark:text-[#D4A359] tabular-nums shrink-0 pt-0.5">
                      {step.step}.
                    </span>
                    <div className="space-y-2 min-w-0 flex-1">
                      <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                        {step.title}
                      </h3>
                      <p className="text-stone-700 dark:text-stone-300">
                        <RichBiblicalText text={step.details} onOpenVerse={onOpenVerse} />
                      </p>

                      {stepHymns.length > 0 && (
                        <div className="pt-2 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-sans font-medium text-stone-500 dark:text-stone-400 shrink-0">
                            <Music className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359]" />
                            Hinos sugeridos:
                          </span>
                          {stepHymns.map((hymn) => (
                            <button
                              key={hymn.id}
                              type="button"
                              onClick={() => onOpenHymn(hymn.id)}
                              className="inline-flex items-center gap-1 font-sans text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] underline decoration-[#1E3A5F]/35 dark:decoration-[#D4A359]/45 underline-offset-2 hover:decoration-current transition-colors cursor-pointer"
                              title={`Abrir letra do hino ${hymn.title}`}
                            >
                              <span className="font-mono tabular-nums">HC {hymn.number}</span>
                              <span>— {hymn.title}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Hinos Sugeridos para esta Cerimônia */}
          {selectedLiturgy.suggestedHymnIds && selectedLiturgy.suggestedHymnIds.length > 0 && (
            <section className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100">
                  Hinos Sugeridos para esta Cerimônia
                </h2>
                <p className="mt-1 text-xs font-sans text-stone-500 dark:text-stone-400">
                  Clique em qualquer hino para abrir a letra completa em uma janela de leitura.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedLiturgy.suggestedHymnIds.map((hymnId) => {
                  const hymn = getHymnById(hymnId);
                  if (!hymn) return null;
                  return (
                    <button
                      key={hymn.id}
                      type="button"
                      onClick={() => onOpenHymn(hymn.id)}
                      className="text-left rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-4 hover:border-[#1E3A5F]/45 dark:hover:border-[#D4A359]/45 transition-colors flex flex-col justify-between gap-2.5 group"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs font-sans text-stone-500 dark:text-stone-400">
                          <span className="font-mono font-semibold text-[#1E3A5F] dark:text-[#D4A359] tabular-nums">
                            {hymn.hinario} · nº {hymn.number}
                          </span>
                          <Music className="w-3.5 h-3.5 text-stone-400 group-hover:text-[#1E3A5F] dark:group-hover:text-[#D4A359] shrink-0" />
                        </div>
                        <h3 className="mt-1 text-base font-semibold text-stone-900 dark:text-stone-100 group-hover:text-[#1E3A5F] dark:group-hover:text-[#E5C287] transition-colors">
                          {hymn.title}
                        </h3>
                        <p className="mt-1 text-xs font-sans text-stone-500 dark:text-stone-400 line-clamp-1">
                          {hymn.verses[0]?.slice(0, 2).join(' ')}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs font-sans pt-2 border-t border-stone-100 dark:border-stone-800">
                        <span className="font-mono text-stone-500 dark:text-stone-400">
                          {hymn.biblicalInspiration}
                        </span>
                        <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359] group-hover:underline whitespace-nowrap">
                          Ver letra →
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Declarações Ministeriais */}
          {selectedLiturgy.ministerialDeclarations && selectedLiturgy.ministerialDeclarations.length > 0 && (
            <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F4F0E8]/70 dark:bg-[#16191E] p-5 sm:p-6 space-y-3">
              <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                Declarações e Fórmulas Ministeriais
              </h2>
              <div className="space-y-3">
                {selectedLiturgy.ministerialDeclarations.map((decl, idx) => (
                  <p key={idx} className="text-stone-800 dark:text-stone-200 leading-relaxed">
                    <RichBiblicalText text={decl} onOpenVerse={onOpenVerse} />
                  </p>
                ))}
              </div>
            </section>
          )}

          {/* Mensagens de Consolo (Culto Fúnebre) */}
          {selectedLiturgy.consolationNotes && selectedLiturgy.consolationNotes.length > 0 && (
            <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 sm:p-6 space-y-3">
              <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                Palavras de Consolo e Cuidado à Família
              </h2>
              <ul className="list-disc pl-5 space-y-2 text-stone-700 dark:text-stone-300">
                {selectedLiturgy.consolationNotes.map((cn, idx) => (
                  <li key={idx}>
                    <RichBiblicalText text={cn} onOpenVerse={onOpenVerse} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Orações Sugeridas */}
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100">
              Orações Sugeridas
            </h2>
            <div className="space-y-4">
              {selectedLiturgy.suggestedPrayers.map((pr, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-2"
                >
                  <h3 className="font-sans text-xs font-semibold text-stone-500 dark:text-stone-400">
                    {pr.occasion}
                  </h3>
                  <p className="font-editorial italic text-stone-800 dark:text-stone-200">
                    “{pr.text}”
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Anotações da Cerimônia */}
        {!readingMode && (
          <section className="no-print mt-10 pt-8 border-t border-stone-200 dark:border-stone-800">
            <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
              Anotações para esta Cerimônia (nomes, hinos, avisos)
            </h3>
            <div className="mt-3 flex flex-col sm:flex-row gap-2.5">
              <textarea
                rows={2}
                value={liturgyNote}
                onChange={(e) => setLiturgyNote(e.target.value)}
                placeholder="Ex.: Nomes dos noivos, pais, batizandos ou hinos escolhidos..."
                className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2 text-sm text-stone-900 dark:text-stone-100"
              />
              <button
                type="button"
                onClick={() => {
                  if (!liturgyNote.trim()) return;
                  onSaveNote({
                    id: `note-${Date.now()}`,
                    title: `Liturgia: ${selectedLiturgy.title}`,
                    category: 'Liturgia',
                    content: liturgyNote.trim(),
                    linkedItemType: 'liturgia',
                    linkedItemId: selectedLiturgy.id,
                    linkedItemTitle: selectedLiturgy.title,
                    updatedAt: new Date().toISOString().slice(0, 10),
                  });
                  setLiturgyNote('');
                  onNotify('Anotação da cerimônia salva.');
                }}
                className="px-4 py-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] text-xs font-medium text-white dark:text-[#121417] whitespace-nowrap shrink-0"
              >
                Salvar nota
              </button>
            </div>
            {linkedNotes.length > 0 && (
              <div className="mt-4 divide-y divide-stone-200 dark:divide-stone-800 border-t border-stone-200 dark:border-stone-800">
                {linkedNotes.map((n) => (
                  <div key={n.id} className="py-3 flex justify-between gap-4">
                    <p className="text-sm text-stone-700 dark:text-stone-300 whitespace-pre-line">{n.content}</p>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(n.id)}
                      className="text-stone-400 hover:text-red-600"
                      aria-label="Excluir anotação"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </article>
    );
  }

  return (
    <div className="space-y-8">
      <div className="pb-6 border-b border-stone-200 dark:border-stone-800">
        <h1 className="text-3xl font-semibold text-stone-900 dark:text-stone-100">
          Liturgias e Cerimônias Oficiais
        </h1>
        <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
          Manuais completos e reverentes para ministração de ordenanças e cerimônias da igreja, prontos para leitura no púlpito mesmo sem internet.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {LITURGY_GUIDES.map((lit, index) => {
          const fav = isFavorite(lit.id);
          return (
            <div
              key={lit.id}
              onClick={() => onSelect(lit)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(lit);
                }
              }}
              className="group cursor-pointer rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 hover:border-[#1E3A5F]/40 dark:hover:border-[#D4A359]/40 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono tabular-nums">{String(index + 1).padStart(2, '0')}.</span>
                    <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359]">{lit.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{lit.estimatedMinutes} min</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(lit.id);
                    }}
                    className={`p-1 rounded ${
                      fav ? 'text-[#854D0E] dark:text-[#D4A359]' : 'text-stone-400 hover:text-stone-700'
                    }`}
                    aria-label="Favoritar liturgia"
                  >
                    <Bookmark className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <h3 className="mt-2 text-lg font-semibold text-stone-900 dark:text-stone-100 group-hover:text-[#1E3A5F] dark:group-hover:text-[#E5C287] transition-colors">
                  {lit.title}
                </h3>
                <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  {lit.subtitle}
                </p>
              </div>

              <div className="mt-4 pt-3.5 border-t border-stone-100 dark:border-stone-800/80 flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                <span>
                  {lit.ceremonyOrder.length} etapas · {lit.primaryScriptures.length} leituras
                  {lit.suggestedHymnIds ? ` · ${lit.suggestedHymnIds.length} hinos` : ''}
                  {lit.subVariants ? ` · ${lit.subVariants.length} ofícios` : ''}
                </span>
                <span className="font-medium text-stone-700 dark:text-stone-300 group-hover:underline">
                  Abrir manual →
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
