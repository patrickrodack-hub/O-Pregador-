import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  BookOpen,
  Download,
  Eraser,
  FilePlus,
  Heading1,
  Heading2,
  Highlighter,
  Indent,
  Italic,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  Minus,
  Outdent,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { sanitizeEditorHtml } from '../utils/sermonRichText';

interface WordSermonEditorProps {
  html: string;
  onChangeHtml: (nextHtml: string) => void;
  documentRevision?: number;
  placeholder?: string;
  isProcessing?: boolean;
  onNewDocument?: () => void;
  onSaveAs?: () => void;
  onInsertQuickTemplate?: () => void;
  onLoadExample?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
}

const FONT_FAMILIES = [
  { label: 'Editorial (Georgia)', value: 'Georgia, "Times New Roman", serif' },
  { label: 'Moderna (Sans)', value: '"Plus Jakarta Sans", Arial, sans-serif' },
  { label: 'Clássica (Times)', value: '"Times New Roman", Times, serif' },
  { label: 'Monoespaçada', value: 'ui-monospace, SFMono-Regular, Menlo, monospace' },
];

const FONT_SIZES = [
  { label: '11 pt', cmd: '2' },
  { label: '12 pt', cmd: '3' },
  { label: '14 pt', cmd: '4' },
  { label: '18 pt', cmd: '5' },
  { label: '22 pt', cmd: '6' },
];

const TEXT_COLORS = [
  { label: 'Preto / Padrão', color: '#1C1917' },
  { label: 'Azul Ministerial', color: '#1E3A5F' },
  { label: 'Bronze', color: '#854D0E' },
  { label: 'Vinho', color: '#881337' },
  { label: 'Verde Oliva', color: '#166534' },
  { label: 'Cinza Grafite', color: '#57534E' },
];

const HIGHLIGHT_COLORS = [
  { label: 'Sem destaque', color: 'transparent' },
  { label: 'Amarelo Suave', color: '#FEF08A' },
  { label: 'Azul Claro', color: '#DBEAFE' },
  { label: 'Verde Menta', color: '#DCFCE7' },
  { label: 'Pêssego', color: '#FFEDD5' },
];

export const WordSermonEditor: React.FC<WordSermonEditorProps> = ({
  html,
  onChangeHtml,
  documentRevision = 0,
  placeholder = 'Comece a escrever sua ministração como no Microsoft Word — ideias, esboço livre, versículos bíblicos (ex.: Rm 8.28, Hebreus 11.1, Sl 23.1) e ilustrações...',
  isProcessing = false,
  onNewDocument,
  onSaveAs,
  onInsertQuickTemplate,
  onLoadExample,
  isFullscreen = false,
  onToggleFullscreen,
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastSyncedHtmlRef = useRef<string>('');
  const lastRevisionRef = useRef<number>(documentRevision);
  const [zoom, setZoom] = useState<number>(100);
  const [activeFont, setActiveFont] = useState(FONT_FAMILIES[0].value);
  const [activeSize, setActiveSize] = useState('3');
  const [showColorMenu, setShowColorMenu] = useState(false);
  const [showHighlightMenu, setShowHighlightMenu] = useState(false);
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
    unorderedList: false,
    orderedList: false,
  });

  // Synchronize external HTML updates (e.g., New Document, Template, or AI Organize & Enrich replacing editor content in-place)
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const revisionChanged = documentRevision !== lastRevisionRef.current;
    if (html !== lastSyncedHtmlRef.current || revisionChanged) {
      const safe = sanitizeEditorHtml(html);
      if (el.innerHTML !== safe || revisionChanged) {
        el.innerHTML = safe;
      }
      lastSyncedHtmlRef.current = safe;
      if (revisionChanged) {
        lastRevisionRef.current = documentRevision;
        window.setTimeout(() => {
          editorRef.current?.focus();
        }, 40);
      }
    }
  }, [html, documentRevision]);

  const refreshActiveFormats = () => {
    try {
      setActiveFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strikeThrough: document.queryCommandState('strikeThrough'),
        unorderedList: document.queryCommandState('insertUnorderedList'),
        orderedList: document.queryCommandState('insertOrderedList'),
      });
    } catch {
      // Ignore if queryCommandState unavailable
    }
  };

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const currentHtml = el.innerHTML;
    lastSyncedHtmlRef.current = currentHtml;
    onChangeHtml(currentHtml);
    refreshActiveFormats();
  };

  const runCommand = (command: string, value?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    try {
      document.execCommand(command, false, value);
    } catch {
      // Fallback ignored gracefully
    }
    emitChange();
  };

  const applyBlockFormat = (tag: string) => {
    runCommand('formatBlock', tag);
  };

  const insertVerseCallout = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const snippet =
      '<blockquote><p><em>“Digite ou cole aqui o texto bíblico em destaque...”</em></p><p><strong>— Referência (ex.: João 3.16)</strong></p></blockquote><p><br></p>';
    runCommand('insertHTML', snippet);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const htmlData = e.clipboardData.getData('text/html');
    if (htmlData) {
      e.preventDefault();
      const safe = sanitizeEditorHtml(htmlData);
      runCommand('insertHTML', safe);
    }
  };

  const isEmpty = !html || html.replace(/<[^>]+>/g, '').trim().length === 0;

  const toolBtnClass = (active = false) =>
    `inline-flex items-center justify-center h-7 min-w-[28px] px-1.5 rounded text-xs transition-colors whitespace-nowrap ${
      active
        ? 'bg-[#1E3A5F] text-white dark:bg-[#D4A359] dark:text-[#121417]'
        : 'text-stone-700 dark:text-stone-200 hover:bg-stone-200/80 dark:hover:bg-stone-700/70'
    }`;

  return (
    <div
      className={`flex flex-col border border-stone-300 dark:border-stone-700 bg-[#ECEAE4] dark:bg-[#0D0F12] overflow-hidden ${
        isFullscreen ? 'flex-1 min-h-0 rounded-none border-x-0 border-b-0' : 'rounded-xl shadow-sm'
      }`}
    >
      {/* WORD-STYLE FORMATTING RIBBON */}
      <div
        className="shrink-0 border-b border-stone-300 dark:border-stone-700 bg-[#F8F7F4] dark:bg-[#171A20] px-3 py-2 flex flex-wrap items-center gap-1.5 select-none"
        role="toolbar"
        aria-label="Ferramentas de formatação do editor de texto"
      >
        {/* History Group */}
        <div className="inline-flex items-center gap-0.5 pr-2 border-r border-stone-300 dark:border-stone-700">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('undo')}
            className={toolBtnClass()}
            title="Desfazer (Ctrl+Z)"
            aria-label="Desfazer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('redo')}
            className={toolBtnClass()}
            title="Refazer (Ctrl+Y)"
            aria-label="Refazer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Font Family & Size Group */}
        <div className="inline-flex items-center gap-1.5 pr-2 border-r border-stone-300 dark:border-stone-700">
          <select
            value={activeFont}
            onChange={(e) => {
              setActiveFont(e.target.value);
              runCommand('fontName', e.target.value);
            }}
            aria-label="Família da fonte"
            className="h-7 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-2 text-xs text-stone-800 dark:text-stone-100 max-w-[140px]"
          >
            {FONT_FAMILIES.map((f) => (
              <option key={f.label} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>

          <select
            value={activeSize}
            onChange={(e) => {
              setActiveSize(e.target.value);
              runCommand('fontSize', e.target.value);
            }}
            aria-label="Tamanho da fonte"
            className="h-7 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-1.5 text-xs font-mono tabular-nums text-stone-800 dark:text-stone-100"
          >
            {FONT_SIZES.map((s) => (
              <option key={s.cmd} value={s.cmd}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {/* Character Formatting Group */}
        <div className="inline-flex items-center gap-0.5 pr-2 border-r border-stone-300 dark:border-stone-700 relative">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('bold')}
            className={toolBtnClass(activeFormats.bold)}
            title="Negrito (Ctrl+B)"
            aria-label="Negrito"
          >
            <Bold className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('italic')}
            className={toolBtnClass(activeFormats.italic)}
            title="Itálico (Ctrl+I)"
            aria-label="Itálico"
          >
            <Italic className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('underline')}
            className={toolBtnClass(activeFormats.underline)}
            title="Sublinhado (Ctrl+U)"
            aria-label="Sublinhado"
          >
            <Underline className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('strikeThrough')}
            className={toolBtnClass(activeFormats.strikeThrough)}
            title="Tachado"
            aria-label="Tachado"
          >
            <Strikethrough className="w-3.5 h-3.5" />
          </button>

          {/* Text Color Picker */}
          <div className="relative">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setShowColorMenu((v) => !v);
                setShowHighlightMenu(false);
              }}
              className={toolBtnClass(showColorMenu)}
              title="Cor da fonte"
              aria-label="Cor da fonte"
            >
              <span className="font-serif font-bold text-xs leading-none border-b-2 border-[#1E3A5F] dark:border-[#D4A359] px-0.5">
                A
              </span>
            </button>
            {showColorMenu && (
              <div className="absolute left-0 top-8 z-30 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] p-2 shadow-lg flex items-center gap-1.5">
                {TEXT_COLORS.map((c) => (
                  <button
                    key={c.color}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      runCommand('foreColor', c.color);
                      setShowColorMenu(false);
                    }}
                    title={c.label}
                    className="w-5 h-5 rounded-full border border-stone-300 dark:border-stone-600 hover:scale-110 transition-transform"
                    style={{ backgroundColor: c.color }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Highlight Picker */}
          <div className="relative">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setShowHighlightMenu((v) => !v);
                setShowColorMenu(false);
              }}
              className={toolBtnClass(showHighlightMenu)}
              title="Cor de realce / marca-texto"
              aria-label="Cor de realce"
            >
              <Highlighter className="w-3.5 h-3.5" />
            </button>
            {showHighlightMenu && (
              <div className="absolute left-0 top-8 z-30 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] p-2 shadow-lg flex items-center gap-1.5">
                {HIGHLIGHT_COLORS.map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      runCommand('hiliteColor', c.color);
                      setShowHighlightMenu(false);
                    }}
                    title={c.label}
                    className="w-5 h-5 rounded border border-stone-300 dark:border-stone-600 hover:scale-110 transition-transform flex items-center justify-center text-[9px] text-stone-500"
                    style={{ backgroundColor: c.color === 'transparent' ? '#FFFFFF' : c.color }}
                  >
                    {c.color === 'transparent' ? '×' : ''}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('removeFormat')}
            className={toolBtnClass()}
            title="Limpar formatação selecionada"
            aria-label="Limpar formatação"
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Headings & Block Styles */}
        <div className="inline-flex items-center gap-0.5 pr-2 border-r border-stone-300 dark:border-stone-700">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyBlockFormat('H1')}
            className={toolBtnClass()}
            title="Título Principal (H1)"
            aria-label="Título Principal"
          >
            <Heading1 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyBlockFormat('H2')}
            className={toolBtnClass()}
            title="Título de Tópico (H2)"
            aria-label="Título de Tópico"
          >
            <Heading2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => applyBlockFormat('P')}
            className={toolBtnClass()}
            title="Parágrafo Normal"
          >
            <span className="text-[11px] font-medium px-0.5">Normal</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={insertVerseCallout}
            className={toolBtnClass()}
            title="Inserir bloco de citação bíblica"
            aria-label="Inserir citação bíblica"
          >
            <Quote className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Paragraph Alignment & Lists */}
        <div className="inline-flex items-center gap-0.5 pr-2 border-r border-stone-300 dark:border-stone-700">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('justifyLeft')}
            className={toolBtnClass()}
            title="Alinhar à esquerda"
            aria-label="Alinhar à esquerda"
          >
            <AlignLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('justifyCenter')}
            className={toolBtnClass()}
            title="Centralizar"
            aria-label="Centralizar"
          >
            <AlignCenter className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('justifyRight')}
            className={toolBtnClass()}
            title="Alinhar à direita"
            aria-label="Alinhar à direita"
          >
            <AlignRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('justifyFull')}
            className={toolBtnClass()}
            title="Justificar"
            aria-label="Justificar"
          >
            <AlignJustify className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('insertUnorderedList')}
            className={toolBtnClass(activeFormats.unorderedList)}
            title="Lista com marcadores"
            aria-label="Lista com marcadores"
          >
            <List className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('insertOrderedList')}
            className={toolBtnClass(activeFormats.orderedList)}
            title="Lista numerada"
            aria-label="Lista numerada"
          >
            <ListOrdered className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('outdent')}
            className={toolBtnClass()}
            title="Diminuir recuo"
            aria-label="Diminuir recuo"
          >
            <Outdent className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('indent')}
            className={toolBtnClass()}
            title="Aumentar recuo"
            aria-label="Aumentar recuo"
          >
            <Indent className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('insertHorizontalRule')}
            className={toolBtnClass()}
            title="Inserir linha divisória"
            aria-label="Inserir linha divisória"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Ministerial Quick Inserts + Zoom & Focus */}
        <div className="inline-flex items-center gap-1 ml-auto">
          {onNewDocument && (
            <button
              type="button"
              onClick={onNewDocument}
              className="inline-flex items-center gap-1 h-7 px-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] text-[11px] font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
              title="Criar novo documento em branco"
            >
              <FilePlus className="w-3 h-3 text-[#1E3A5F] dark:text-[#D4A359]" />
              Novo
            </button>
          )}
          {onSaveAs && (
            <button
              type="button"
              onClick={onSaveAs}
              className="inline-flex items-center gap-1 h-7 px-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] text-[11px] font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
              title="Salvar arquivo no computador com nome personalizado"
            >
              <Download className="w-3 h-3 text-[#1E3A5F] dark:text-[#D4A359]" />
              Salvar Como...
            </button>
          )}
          {onInsertQuickTemplate && (
            <button
              type="button"
              onClick={onInsertQuickTemplate}
              className="hidden sm:inline-flex items-center gap-1 h-7 px-2 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] text-[11px] font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
              title="Inserir estrutura em branco (Introdução, Tópicos, Aplicação, Conclusão)"
            >
              <BookOpen className="w-3 h-3 text-[#1E3A5F] dark:text-[#D4A359]" />
              Modelo
            </button>
          )}
          {onLoadExample && (
            <button
              type="button"
              onClick={onLoadExample}
              className="inline-flex items-center h-7 px-2 rounded text-[11px] font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:bg-stone-200/70 dark:hover:bg-stone-800 whitespace-nowrap"
            >
              Exemplo
            </button>
          )}

          <div className="hidden md:inline-flex items-center gap-0.5 pl-1.5 border-l border-stone-300 dark:border-stone-700">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(80, z - 10))}
              className={toolBtnClass()}
              title="Diminuir zoom da folha"
              aria-label="Diminuir zoom"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono tabular-nums text-stone-600 dark:text-stone-400 w-9 text-center">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(130, z + 10))}
              className={toolBtnClass()}
              title="Aumentar zoom da folha"
              aria-label="Aumentar zoom"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className={toolBtnClass(isFullscreen)}
              title={isFullscreen ? 'Sair da tela cheia' : 'Expandir editor em tela cheia'}
              aria-label={isFullscreen ? 'Sair da tela cheia' : 'Expandir editor'}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* WORD-STYLE SUBTLE HORIZONTAL RULER */}
      <div
        aria-hidden="true"
        className="hidden sm:flex shrink-0 justify-center border-b border-stone-300/80 dark:border-stone-800 bg-[#F3F1EC] dark:bg-[#13161B] py-1 px-6"
      >
        <div className="w-full max-w-[820px] flex items-center justify-between px-12 text-[9px] font-mono tabular-nums text-stone-400 dark:text-stone-600 select-none">
          {Array.from({ length: 17 }, (_, i) => (
            <span key={i} className="flex flex-col items-center">
              <span>{i + 1}</span>
            </span>
          ))}
        </div>
      </div>

      {/* WORD DESK + CENTERED A4 DOCUMENT PAPER CANVAS */}
      <div
        className={`relative flex-1 overflow-y-auto px-3 sm:px-8 py-6 sm:py-8 flex justify-center items-start ${
          isFullscreen ? 'min-h-0' : 'min-h-[600px] max-h-[78vh]'
        }`}
        onClick={() => {
          setShowColorMenu(false);
          setShowHighlightMenu(false);
        }}
      >
        <div
          className="relative w-full max-w-[820px] bg-white dark:bg-[#191C22] border border-stone-300/90 dark:border-stone-700/80 shadow-[0_8px_30px_rgba(0,0,0,0.08)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.45)] rounded-[2px] px-6 sm:px-14 py-9 sm:py-12 transition-all"
          style={{
            fontSize: `${zoom}%`,
          }}
        >
          {/* In-Place Processing Overlay */}
          {isProcessing && (
            <div className="absolute inset-0 z-20 bg-white/85 dark:bg-[#191C22]/85 backdrop-blur-[1px] flex flex-col items-center justify-center gap-3 p-6 text-center">
              <div className="w-8 h-8 rounded-full border-2 border-[#1E3A5F] dark:border-[#D4A359] border-t-transparent animate-spin" />
              <div className="font-editorial text-lg font-semibold text-stone-900 dark:text-stone-100">
                Organizando e enriquecendo sua ministração...
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-400 max-w-md">
                Classificando suas referências bíblicas, estruturando em Introdução, Tópicos,
                Aplicação e Conclusão e cruzando com sua Bíblia Offline, Comentários e Módulos PDF.
              </p>
            </div>
          )}

          {/* Placeholder Layer */}
          {isEmpty && !isProcessing && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-9 sm:top-12 left-6 sm:left-14 right-6 sm:right-14 text-[15px] leading-relaxed text-stone-400 dark:text-stone-500 font-editorial"
            >
              {placeholder}
            </div>
          )}

          {/* ContentEditable Document Surface */}
          <div
            ref={editorRef}
            contentEditable={!isProcessing}
            suppressContentEditableWarning
            onInput={emitChange}
            onKeyUp={refreshActiveFormats}
            onMouseUp={refreshActiveFormats}
            onPaste={handlePaste}
            role="textbox"
            aria-multiline="true"
            aria-label="Documento da ministração"
            className="min-h-[520px] outline-none text-stone-900 dark:text-stone-100 leading-[1.78] text-[15px] [&_h1]:font-editorial [&_h1]:text-[1.75em] [&_h1]:font-bold [&_h1]:text-[#1E3A5F] dark:[&_h1]:text-[#E8C589] [&_h1]:leading-tight [&_h1]:mb-3 [&_h2]:font-editorial [&_h2]:text-[1.28em] [&_h2]:font-bold [&_h2]:text-[#1E3A5F] dark:[&_h2]:text-[#D4A359] [&_h2]:border-b [&_h2]:border-stone-200 dark:[&_h2]:border-stone-700 [&_h2]:pb-1 [&_h2]:mt-6 [&_h2]:mb-2.5 [&_h3]:font-editorial [&_h3]:text-[1.08em] [&_h3]:font-semibold [&_h3]:text-stone-800 dark:[&_h3]:text-stone-200 [&_h3]:mt-5 [&_h3]:mb-2 [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3 [&_ol]:space-y-1 [&_blockquote]:my-4 [&_blockquote]:px-5 [&_blockquote]:py-3.5 [&_blockquote]:bg-[#F7F5F0] dark:[&_blockquote]:bg-[#121417] [&_blockquote]:border-y [&_blockquote]:border-stone-300 dark:[&_blockquote]:border-stone-700 [&_blockquote]:font-editorial [&_blockquote]:text-stone-800 dark:[&_blockquote]:text-stone-200 [&_hr]:my-5 [&_hr]:border-stone-200 dark:[&_hr]:border-stone-700"
          />
        </div>
      </div>
    </div>
  );
};
