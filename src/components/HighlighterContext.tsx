import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  Check,
  Highlighter,
  MessageSquarePlus,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { HighlightColor, TextHighlight } from '../types';

export interface HighlightColorSpec {
  id: HighlightColor;
  label: string;
  usage: string;
  swatch: string;
  border: string;
}

export const HIGHLIGHT_PALETTE: HighlightColorSpec[] = [
  { id: 'yellow', label: 'Amarelo', usage: 'Ênfase principal', swatch: '#FDE047', border: '#CA8A04' },
  { id: 'green', label: 'Verde', usage: 'Aplicação prática', swatch: '#86EFAC', border: '#16A34A' },
  { id: 'blue', label: 'Azul', usage: 'Doutrina e ensino', swatch: '#7DD3FC', border: '#0284C7' },
  { id: 'pink', label: 'Rosa', usage: 'Apelo e emoção', swatch: '#F9A8D4', border: '#DB2777' },
  { id: 'orange', label: 'Laranja', usage: 'Ilustração e alerta', swatch: '#FDBA74', border: '#EA580C' },
  { id: 'purple', label: 'Lilás', usage: 'Oração e unção', swatch: '#D8B4FE', border: '#9333EA' },
];

export function getHighlightColorSpec(color: HighlightColor): HighlightColorSpec {
  return HIGHLIGHT_PALETTE.find((c) => c.id === color) ?? HIGHLIGHT_PALETTE[0];
}

interface HighlighterContextValue {
  activeDocKey: string | null;
  activeDocTitle: string;
  docHighlights: TextHighlight[];
  penEnabled: boolean;
  setPenEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  activeColor: HighlightColor;
  setActiveColor: (color: HighlightColor) => void;
  drawerOpen: boolean;
  setDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  openInspector: (highlightId: string) => void;
  addQuickHighlight: (quote: string, color?: HighlightColor, note?: string) => TextHighlight | null;
  updateHighlight: (id: string, partial: { color?: HighlightColor; note?: string }) => void;
  deleteHighlight: (id: string) => void;
  clearCurrentDocHighlights: () => void;
}

const HighlighterContext = createContext<HighlighterContextValue | null>(null);

export function useHighlighter() {
  return useContext(HighlighterContext);
}

interface SelectionDraft {
  quote: string;
  x: number;
  y: number;
  addingNote: boolean;
  noteText: string;
  chosenColor: HighlightColor;
}

interface HighlighterProviderProps {
  activeDocKey: string | null;
  activeDocTitle: string;
  isPulpitMode?: boolean;
  highlights: TextHighlight[];
  onAddHighlight: (entry: Omit<TextHighlight, 'id' | 'createdAt'>) => TextHighlight;
  onUpdateHighlight: (id: string, partial: { color?: HighlightColor; note?: string }) => void;
  onDeleteHighlight: (id: string) => void;
  onClearDocHighlights: (docKey: string) => void;
  onNotify: (msg: string) => void;
  children: React.ReactNode;
}

export const HighlighterProvider: React.FC<HighlighterProviderProps> = ({
  activeDocKey,
  activeDocTitle,
  isPulpitMode = false,
  highlights,
  onAddHighlight,
  onUpdateHighlight,
  onDeleteHighlight,
  onClearDocHighlights,
  onNotify,
  children,
}) => {
  const [penEnabled, setPenEnabled] = useState(false);
  const [activeColor, setActiveColor] = useState<HighlightColor>('yellow');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [inspectorNoteDraft, setInspectorNoteDraft] = useState('');
  const [selectionDraft, setSelectionDraft] = useState<SelectionDraft | null>(null);
  const [recentHighlightId, setRecentHighlightId] = useState<string | null>(null);
  const [drawerColorFilter, setDrawerColorFilter] = useState<HighlightColor | 'all'>('all');

  const docHighlights = useMemo(() => {
    if (!activeDocKey) return [];
    return highlights.filter((h) => h.docKey === activeDocKey);
  }, [highlights, activeDocKey]);

  const inspectedHighlight = useMemo(
    () => highlights.find((h) => h.id === inspectedId) ?? null,
    [highlights, inspectedId]
  );

  // Clear transient selection/inspector when switching document
  useEffect(() => {
    setSelectionDraft(null);
    setInspectedId(null);
    setRecentHighlightId(null);
    if (!activeDocKey) {
      setPenEnabled(false);
      setDrawerOpen(false);
    }
  }, [activeDocKey]);

  // Keep inspector textarea synced when opening a highlight
  useEffect(() => {
    if (inspectedHighlight) {
      setInspectorNoteDraft(inspectedHighlight.note ?? '');
    }
  }, [inspectedHighlight]);

  const openInspector = useCallback((highlightId: string) => {
    setSelectionDraft(null);
    setRecentHighlightId(null);
    setInspectedId(highlightId);
  }, []);

  const addQuickHighlight = useCallback(
    (quote: string, color?: HighlightColor, note?: string): TextHighlight | null => {
      if (!activeDocKey) return null;
      const cleaned = quote.replace(/\s+/g, ' ').trim();
      if (cleaned.length < 2) return null;
      const created = onAddHighlight({
        docKey: activeDocKey,
        docTitle: activeDocTitle || 'Leitura Ministerial',
        quote: cleaned,
        color: color ?? activeColor,
        note: note?.trim() ? note.trim() : undefined,
      });
      return created;
    },
    [activeDocKey, activeDocTitle, activeColor, onAddHighlight]
  );

  const clearCurrentDocHighlights = useCallback(() => {
    if (!activeDocKey) return;
    onClearDocHighlights(activeDocKey);
    setInspectedId(null);
    onNotify('Marcações deste texto removidas.');
  }, [activeDocKey, onClearDocHighlights, onNotify]);

  // Listen to mouseup / touchend to capture text selections for highlighting
  useEffect(() => {
    if (!activeDocKey) return;

    const handleSelectionRelease = (evt: MouseEvent | TouchEvent) => {
      const target = evt.target as HTMLElement | null;
      if (target?.closest('[data-highlighter-ui="true"], input, textarea, select, [contenteditable="true"]')) {
        return;
      }

      window.setTimeout(() => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
          return;
        }

        const anchorEl =
          sel.anchorNode instanceof HTMLElement ? sel.anchorNode : sel.anchorNode?.parentElement;
        if (
          !anchorEl ||
          anchorEl.closest('[data-highlighter-ui="true"], input, textarea, [contenteditable="true"], header, nav')
        ) {
          return;
        }

        const rawText = sel.toString().replace(/\s+/g, ' ').trim();
        if (rawText.length < 3 || rawText.length > 480) {
          return;
        }

        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        if (!rect || (rect.width === 0 && rect.height === 0)) {
          return;
        }

        if (penEnabled) {
          // Pen Mode ON -> Instant highlight in the chosen pen color!
          const created = addQuickHighlight(rawText, activeColor);
          sel.removeAllRanges();
          if (created) {
            setRecentHighlightId(created.id);
            const spec = getHighlightColorSpec(activeColor);
            onNotify(`Destacado em ${spec.label}.`);
          }
          return;
        }

        // Pen Mode OFF -> Show floating mini color picker popover right above selection
        const clampedX = Math.max(150, Math.min(window.innerWidth - 150, rect.left + rect.width / 2));
        const clampedY = Math.max(76, rect.top - 10);

        setSelectionDraft({
          quote: rawText,
          x: clampedX,
          y: clampedY,
          addingNote: false,
          noteText: '',
          chosenColor: activeColor,
        });
      }, 20);
    };

    const handleDismissPointer = (evt: MouseEvent) => {
      const target = evt.target as HTMLElement | null;
      if (target?.closest('[data-highlighter-ui="true"]')) return;
      setSelectionDraft(null);
    };

    document.addEventListener('mouseup', handleSelectionRelease);
    document.addEventListener('touchend', handleSelectionRelease);
    document.addEventListener('mousedown', handleDismissPointer);
    return () => {
      document.removeEventListener('mouseup', handleSelectionRelease);
      document.removeEventListener('touchend', handleSelectionRelease);
      document.removeEventListener('mousedown', handleDismissPointer);
    };
  }, [activeDocKey, penEnabled, activeColor, addQuickHighlight, onNotify]);

  // Auto-hide "Adicionar nota" quick pill after 6 seconds
  useEffect(() => {
    if (!recentHighlightId) return;
    const t = window.setTimeout(() => setRecentHighlightId(null), 6000);
    return () => window.clearTimeout(t);
  }, [recentHighlightId]);

  const contextValue = useMemo<HighlighterContextValue>(
    () => ({
      activeDocKey,
      activeDocTitle,
      docHighlights,
      penEnabled,
      setPenEnabled,
      activeColor,
      setActiveColor,
      drawerOpen,
      setDrawerOpen,
      openInspector,
      addQuickHighlight,
      updateHighlight: onUpdateHighlight,
      deleteHighlight: onDeleteHighlight,
      clearCurrentDocHighlights,
    }),
    [
      activeDocKey,
      activeDocTitle,
      docHighlights,
      penEnabled,
      activeColor,
      drawerOpen,
      openInspector,
      addQuickHighlight,
      onUpdateHighlight,
      onDeleteHighlight,
      clearCurrentDocHighlights,
    ]
  );

  const filteredDrawerHighlights = useMemo(
    () =>
      drawerColorFilter === 'all'
        ? docHighlights
        : docHighlights.filter((h) => h.color === drawerColorFilter),
    [docHighlights, drawerColorFilter]
  );

  return (
    <HighlighterContext.Provider value={contextValue}>
      {children}

      {/* 1. FLOATING SELECTION HIGHLIGHT POPOVER (when user selects text with Pen Mode OFF) */}
      {selectionDraft && activeDocKey && (
        <div
          data-highlighter-ui="true"
          style={{
            left: `${selectionDraft.x}px`,
            top: `${selectionDraft.y}px`,
            transform: 'translate(-50%, -100%)',
          }}
          className="no-print fixed z-[80] rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#171A21] text-stone-900 dark:text-stone-100 shadow-2xl p-2.5 w-[290px] sm:w-[310px]"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-200 dark:border-stone-800">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-stone-600 dark:text-stone-300">
              <Highlighter className="w-3.5 h-3.5" />
              Marca-Texto
            </span>
            <button
              type="button"
              onClick={() => setSelectionDraft(null)}
              className="p-0.5 rounded text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
              aria-label="Fechar marca-texto"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="pt-2.5 flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              {HIGHLIGHT_PALETTE.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={`${c.label} — ${c.usage}`}
                  onClick={() => {
                    if (selectionDraft.addingNote) {
                      setSelectionDraft((curr) => (curr ? { ...curr, chosenColor: c.id } : null));
                    } else {
                      setActiveColor(c.id);
                      const created = addQuickHighlight(selectionDraft.quote, c.id);
                      window.getSelection()?.removeAllRanges();
                      setSelectionDraft(null);
                      if (created) {
                        setRecentHighlightId(created.id);
                        onNotify(`Trecho destacado em ${c.label}.`);
                      }
                    }
                  }}
                  className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 ${
                    selectionDraft.chosenColor === c.id ? 'ring-2 ring-stone-900 dark:ring-white ring-offset-1' : ''
                  }`}
                  style={{ backgroundColor: c.swatch, borderColor: c.border }}
                  aria-label={`Destacar em ${c.label}`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setSelectionDraft((curr) => (curr ? { ...curr, addingNote: !curr.addingNote } : null))
              }
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${
                selectionDraft.addingNote
                  ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 border-transparent'
                  : 'border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'
              }`}
              title="Adicionar anotação ao destaque"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>Nota</span>
            </button>
          </div>

          {selectionDraft.addingNote && (
            <div className="mt-2.5 space-y-2">
              <textarea
                rows={2}
                value={selectionDraft.noteText}
                onChange={(e) =>
                  setSelectionDraft((curr) => (curr ? { ...curr, noteText: e.target.value } : null))
                }
                placeholder="Anotação para o púlpito sobre este trecho..."
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#111318] px-2.5 py-1.5 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-500"
              />
              <button
                type="button"
                onClick={() => {
                  const created = addQuickHighlight(
                    selectionDraft.quote,
                    selectionDraft.chosenColor,
                    selectionDraft.noteText
                  );
                  setActiveColor(selectionDraft.chosenColor);
                  window.getSelection()?.removeAllRanges();
                  setSelectionDraft(null);
                  if (created) {
                    onNotify('Destaque e anotação salvos offline.');
                  }
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 px-3 py-1.5 text-xs font-semibold hover:opacity-90"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Destacar e Salvar Nota</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2. QUICK "ADICIONAR NOTA" FLOATING ACTION RIGHT AFTER PEN HIGHLIGHT */}
      {recentHighlightId && !inspectedHighlight && (
        <div
          data-highlighter-ui="true"
          className={`no-print fixed ${isPulpitMode ? 'bottom-16' : 'bottom-20'} left-1/2 -translate-x-1/2 z-[75] flex items-center gap-2 rounded-full border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#171A21] text-stone-900 dark:text-stone-100 shadow-xl px-3.5 py-2 text-xs`}
        >
          <span
            className="w-3 h-3 rounded-full shrink-0 border"
            style={{
              backgroundColor: getHighlightColorSpec(activeColor).swatch,
              borderColor: getHighlightColorSpec(activeColor).border,
            }}
          />
          <span className="font-medium whitespace-nowrap">Trecho marcado</span>
          <button
            type="button"
            onClick={() => openInspector(recentHighlightId)}
            className="inline-flex items-center gap-1 rounded-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 px-2.5 py-1 text-[11px] font-semibold hover:opacity-90 whitespace-nowrap"
          >
            <MessageSquarePlus className="w-3 h-3" />
            <span>Anotar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onDeleteHighlight(recentHighlightId);
              setRecentHighlightId(null);
              onNotify('Marcação desfeita.');
            }}
            className="text-[11px] font-medium text-stone-500 hover:text-red-600 dark:hover:text-red-400 px-1 whitespace-nowrap"
          >
            Desfazer
          </button>
        </div>
      )}

      {/* 3. CLICKABLE HIGHLIGHT INSPECTOR & MARGIN ANNOTATION MODAL */}
      {inspectedHighlight && (
        <div
          data-highlighter-ui="true"
          className="no-print fixed inset-0 z-[85] flex items-center justify-center bg-black/55 p-4"
          onClick={() => setInspectedId(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="highlight-inspector-title"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#161920] text-stone-900 dark:text-stone-100 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3
                id="highlight-inspector-title"
                className="inline-flex items-center gap-2 font-editorial text-base font-bold"
              >
                <Highlighter className="w-4 h-4" />
                Destaque &amp; Anotação do Pregador
              </h3>
              <button
                type="button"
                onClick={() => setInspectedId(null)}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Highlighted Quote Preview */}
            <blockquote className="rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#111318] p-3 text-sm leading-relaxed">
              <mark className={`minister-highlight-mark minister-highlight-${inspectedHighlight.color}`}>
                “{inspectedHighlight.quote}”
              </mark>
            </blockquote>

            {/* Color Picker */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-mono uppercase tracking-[0.1em] text-stone-500 dark:text-stone-400">
                Cor da caneta ({getHighlightColorSpec(inspectedHighlight.color).label} · {getHighlightColorSpec(inspectedHighlight.color).usage})
              </span>
              <div className="flex items-center gap-2">
                {HIGHLIGHT_PALETTE.map((c) => {
                  const selected = inspectedHighlight.color === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onUpdateHighlight(inspectedHighlight.id, { color: c.id });
                        setActiveColor(c.id);
                      }}
                      title={`${c.label} — ${c.usage}`}
                      className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-transform hover:scale-105 ${
                        selected ? 'ring-2 ring-stone-900 dark:ring-white ring-offset-2 dark:ring-offset-[#161920]' : ''
                      }`}
                      style={{ backgroundColor: c.swatch, borderColor: c.border }}
                      aria-label={`Trocar para ${c.label}`}
                    >
                      {selected && <Check className="w-4 h-4 text-stone-900" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Preacher Margin Note */}
            <div className="space-y-1.5">
              <label
                htmlFor="highlight-note-input"
                className="text-xs font-semibold text-stone-700 dark:text-stone-300"
              >
                Anotação vinculada a este destaque
              </label>
              <textarea
                id="highlight-note-input"
                rows={3}
                value={inspectorNoteDraft}
                onChange={(e) => setInspectorNoteDraft(e.target.value)}
                placeholder="Ex.: Pausar aqui e fazer apelo, citar ilustração da família, enfatizar com a voz..."
                className="w-full rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#111318] p-3 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-400"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onDeleteHighlight(inspectedHighlight.id);
                  setInspectedId(null);
                  onNotify('Destaque removido.');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 dark:border-red-900 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Apagar</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onUpdateHighlight(inspectedHighlight.id, {
                    note: inspectorNoteDraft.trim() || undefined,
                  });
                  setInspectedId(null);
                  onNotify('Anotação do destaque salva offline.');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 px-4 py-2 text-xs font-semibold hover:opacity-90 whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Salvar anotação</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. HIGHLIGHTS & ANNOTATIONS LIST DRAWER */}
      {drawerOpen && activeDocKey && (
        <div
          data-highlighter-ui="true"
          className="no-print fixed inset-0 z-[80] flex justify-end bg-black/55"
          onClick={() => setDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="highlights-drawer-title"
        >
          <aside
            className="w-full max-w-md h-full flex flex-col border-l border-stone-300 dark:border-stone-700 bg-white dark:bg-[#14171D] text-stone-900 dark:text-stone-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2
                  id="highlights-drawer-title"
                  className="font-editorial text-lg font-bold flex items-center gap-2"
                >
                  <Highlighter className="w-4 h-4 shrink-0" />
                  <span>Marcações e Destaques ({docHighlights.length})</span>
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5">
                  {activeDocTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
                aria-label="Fechar painel de marcações"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Color Filter Row */}
            <div className="px-5 py-3 border-b border-stone-200 dark:border-stone-800 flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => setDrawerColorFilter('all')}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                  drawerColorFilter === 'all'
                    ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 border-transparent'
                    : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                }`}
              >
                Todas ({docHighlights.length})
              </button>
              {HIGHLIGHT_PALETTE.map((c) => {
                const count = docHighlights.filter((h) => h.color === c.id).length;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setDrawerColorFilter(c.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap tabular-nums ${
                      drawerColorFilter === c.id
                        ? 'ring-2 ring-stone-900 dark:ring-white border-transparent'
                        : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border"
                      style={{ backgroundColor: c.swatch, borderColor: c.border }}
                    />
                    <span>{count}</span>
                  </button>
                );
              })}
            </div>

            {/* Highlight Items List */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {filteredDrawerHighlights.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-300 dark:border-stone-700 p-6 text-center space-y-2">
                  <Highlighter className="w-6 h-6 mx-auto text-stone-400" />
                  <p className="text-sm font-semibold">Nenhuma marcação ainda</p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                    Ative a <strong>Caneta Marca-Texto</strong>, escolha a cor e arraste sobre qualquer frase do texto para destacar e anotar.
                  </p>
                </div>
              ) : (
                filteredDrawerHighlights.map((hl) => {
                  const spec = getHighlightColorSpec(hl.color);
                  return (
                    <div
                      key={hl.id}
                      className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#1A1E26] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-semibold">
                          <span
                            className="w-3 h-3 rounded-full border"
                            style={{ backgroundColor: spec.swatch, borderColor: spec.border }}
                          />
                          <span>{spec.label}</span>
                          <span className="text-stone-400">·</span>
                          <span className="text-stone-500 dark:text-stone-400">{spec.usage}</span>
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openInspector(hl.id)}
                            className="rounded px-2 py-0.5 text-[11px] font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700"
                          >
                            {hl.note ? 'Editar nota' : '+ Nota'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteHighlight(hl.id);
                              onNotify('Marcação removida.');
                            }}
                            className="p-1 rounded text-stone-400 hover:text-red-600 dark:hover:text-red-400"
                            aria-label="Apagar marcação"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-sm leading-relaxed">
                        <mark
                          onClick={() => openInspector(hl.id)}
                          className={`minister-highlight-mark minister-highlight-${hl.color}`}
                        >
                          “{hl.quote}”
                        </mark>
                      </p>

                      {hl.note && (
                        <div className="rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#12151B] px-3 py-2 text-xs text-stone-700 dark:text-stone-200 flex items-start gap-2">
                          <StickyNote className="w-3.5 h-3.5 mt-0.5 shrink-0 text-stone-400" />
                          <p className="whitespace-pre-line leading-relaxed">{hl.note}</p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {docHighlights.length > 0 && (
              <div className="p-4 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={clearCurrentDocHighlights}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 dark:border-red-900 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Limpar todas</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 px-3.5 py-1.5 text-xs font-semibold"
                >
                  Concluir
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </HighlighterContext.Provider>
  );
};

/* ============================================================================
   REUSABLE HIGHLIGHTER PEN BAR FOR READING MODE (FLOATING / DOCKED BAR)
   ============================================================================ */
export const ReadingHighlighterBar: React.FC<{ isKindleTheme?: boolean }> = ({
  isKindleTheme = false,
}) => {
  const ctx = useHighlighter();
  const [expanded, setExpanded] = useState(false);

  if (!ctx || !ctx.activeDocKey) return null;

  const activeSpec = getHighlightColorSpec(ctx.activeColor);

  return (
    <div
      data-highlighter-ui="true"
      className={`no-print fixed right-4 z-40 flex flex-col items-end gap-2 ${
        isKindleTheme ? 'bottom-20' : 'bottom-5'
      }`}
    >
      {/* Expanded Color Palette Strip */}
      {(expanded || ctx.penEnabled) && (
        <div className="rounded-2xl border border-stone-300 dark:border-stone-700 bg-white/95 dark:bg-[#171A21]/95 backdrop-blur-sm shadow-xl px-3 py-2.5 flex flex-wrap items-center gap-2 max-w-[92vw]">
          <span className="text-[11px] font-semibold text-stone-600 dark:text-stone-300 whitespace-nowrap">
            {ctx.penEnabled
              ? `Caneta ${activeSpec.label}: selecione o texto`
              : 'Escolha a cor:'}
          </span>

          <div className="flex items-center gap-1.5">
            {HIGHLIGHT_PALETTE.map((c) => {
              const isSelected = ctx.activeColor === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    ctx.setActiveColor(c.id);
                    ctx.setPenEnabled(true);
                  }}
                  title={`${c.label} — ${c.usage}`}
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-transform hover:scale-110 ${
                    isSelected ? 'ring-2 ring-stone-900 dark:ring-white ring-offset-1' : ''
                  }`}
                  style={{ backgroundColor: c.swatch, borderColor: c.border }}
                  aria-label={`Caneta ${c.label}`}
                >
                  {isSelected && <Check className="w-3 h-3 text-stone-900" />}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => ctx.setDrawerOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300 dark:border-stone-700 px-2 py-1 text-[11px] font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap tabular-nums"
          >
            <StickyNote className="w-3 h-3" />
            <span>Destaques ({ctx.docHighlights.length})</span>
          </button>

          {ctx.penEnabled && (
            <button
              type="button"
              onClick={() => {
                ctx.setPenEnabled(false);
                setExpanded(false);
              }}
              className="rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 px-2 py-1 text-[11px] font-semibold whitespace-nowrap"
            >
              Desativar
            </button>
          )}
        </div>
      )}

      {/* Compact Floating Pen Pill Trigger */}
      <div className="flex items-center gap-1.5">
        {ctx.docHighlights.length > 0 && !expanded && !ctx.penEnabled && (
          <button
            type="button"
            onClick={() => ctx.setDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#171A21] text-stone-800 dark:text-stone-100 shadow-lg px-3 py-2 text-xs font-semibold hover:bg-stone-50 dark:hover:bg-stone-800 tabular-nums whitespace-nowrap"
            title="Ver marcações e anotações deste texto"
          >
            <StickyNote className="w-3.5 h-3.5" />
            <span>{ctx.docHighlights.length}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            if (ctx.penEnabled) {
              ctx.setPenEnabled(false);
              setExpanded(false);
            } else {
              ctx.setPenEnabled(true);
              setExpanded(true);
            }
          }}
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold shadow-lg transition-all whitespace-nowrap ${
            ctx.penEnabled
              ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900 border-stone-900 dark:border-stone-100 ring-2 ring-offset-2'
              : 'bg-white dark:bg-[#171A21] text-stone-900 dark:text-stone-100 border-stone-300 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800'
          }`}
          style={ctx.penEnabled ? { boxShadow: `0 0 0 2px ${activeSpec.swatch}` } : undefined}
          title={
            ctx.penEnabled
              ? 'Caneta Marca-Texto ativa (clique para desativar)'
              : 'Ativar Caneta Marca-Texto para destacar e anotar'
          }
        >
          <Highlighter className="w-4 h-4 shrink-0" />
          <span>{ctx.penEnabled ? 'Caneta Ativa' : 'Marca-Texto'}</span>
          <span
            className="w-3.5 h-3.5 rounded-full border shrink-0"
            style={{ backgroundColor: activeSpec.swatch, borderColor: activeSpec.border }}
          />
        </button>
      </div>
    </div>
  );
};
