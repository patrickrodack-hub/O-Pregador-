import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Eye,
  FileDown,
  FileText,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  formatPreacherDisplayName,
  formatPreacherFullCitation,
  PreacherUserProfile,
} from '../types';
import {
  downloadHighQualityPdf,
  generateHighQualityPdfBlob,
} from '../utils/pdfPrintGenerator';
import {
  DEFAULT_PRINT_CONFIG,
  downloadPrintableHtml,
  executeIsolatedPrint,
  loadPrintEngineConfig,
  PRINT_PRESETS,
  PrintableDocument,
  PrintEngineConfig,
  PrintFontScale,
  PrintMarginScale,
  PrintOrientation,
  PrintPaperSize,
  PrintThemeId,
  renderPrintableDocumentHtml,
  savePrintEngineConfig,
} from '../utils/printEngine';

interface PrintEngineModalProps {
  document: PrintableDocument | null;
  activeUser?: PreacherUserProfile | null;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

const PAPER_PIXEL_DIMENSIONS: Record<
  PrintPaperSize,
  { portrait: { w: number; h: number }; landscape: { w: number; h: number } }
> = {
  A4: {
    portrait: { w: 794, h: 1123 },
    landscape: { w: 1123, h: 794 },
  },
  A5: {
    portrait: { w: 559, h: 794 },
    landscape: { w: 794, h: 559 },
  },
  Letter: {
    portrait: { w: 816, h: 1056 },
    landscape: { w: 1056, h: 816 },
  },
};

const ZOOM_LEVELS = [0.65, 0.8, 0.95, 1.1] as const;

export const PrintEngineModal: React.FC<PrintEngineModalProps> = ({
  document: rawDocument,
  activeUser,
  onClose,
  onNotify,
}) => {
  const [config, setConfig] = useState<PrintEngineConfig>(() => {
    const loaded = loadPrintEngineConfig();
    if (activeUser) {
      const displayName = formatPreacherDisplayName(activeUser);
      return {
        ...loaded,
        ministerName: displayName,
        institutionName:
          activeUser.ecclesiastical?.churchName?.trim() || loaded.institutionName,
        departmentName:
          activeUser.ecclesiastical?.ministryArea?.trim() || loaded.departmentName,
        locationLabel:
          activeUser.ecclesiastical?.congregation?.trim() ||
          activeUser.cityState?.trim() ||
          loaded.locationLabel,
      };
    }
    return loaded;
  });
  const [zoom, setZoom] = useState<number>(0.8);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [previewMode, setPreviewMode] = useState<'sheet' | 'pdf'>('sheet');
  const [mobilePane, setMobilePane] = useState<'preview' | 'settings'>('preview');
  const [pdfPreviewState, setPdfPreviewState] = useState<{
    url: string | null;
    pageCount: number;
  }>({ url: null, pageCount: 1 });

  // Sync activeUser credentials whenever activeUser updates
  useEffect(() => {
    if (!activeUser) return;
    const displayName = formatPreacherDisplayName(activeUser);
    setConfig((prev) => ({
      ...prev,
      ministerName: displayName,
      institutionName:
        activeUser.ecclesiastical?.churchName?.trim() || prev.institutionName,
      departmentName:
        activeUser.ecclesiastical?.ministryArea?.trim() || prev.departmentName,
      locationLabel:
        activeUser.ecclesiastical?.congregation?.trim() ||
        activeUser.cityState?.trim() ||
        prev.locationLabel,
    }));
  }, [activeUser]);

  // Ensure every printable document carries the logged-in preacher's authorship in metadata & footer
  const document = useMemo<PrintableDocument | null>(() => {
    if (!rawDocument) return null;
    if (!activeUser) return rawDocument;
    const displayName = formatPreacherDisplayName(activeUser);
    const fullCitation = formatPreacherFullCitation(activeUser);
    const hasPreacherMeta = rawDocument.metadata.some((m) =>
      /preletor|autor|emissor|professor/i.test(m.label)
    );
    const nextMeta = hasPreacherMeta
      ? rawDocument.metadata
      : [{ label: 'Preletor / Autoria', value: displayName }, ...rawDocument.metadata];

    const footerHasPreacher =
      rawDocument.bibliographicFooter &&
      rawDocument.bibliographicFooter.toLowerCase().includes(activeUser.fullName.toLowerCase());
    const nextFooter = footerHasPreacher
      ? rawDocument.bibliographicFooter
      : [
          `Preletor / Autoria: ${fullCitation}`,
          rawDocument.bibliographicFooter || '',
        ]
          .filter(Boolean)
          .join(' · ');

    return {
      ...rawDocument,
      metadata: nextMeta,
      bibliographicFooter: nextFooter,
    };
  }, [rawDocument, activeUser]);

  useEffect(() => {
    if (!document) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [document, onClose]);

  const updateConfig = (patch: Partial<PrintEngineConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      savePrintEngineConfig(next);
      return next;
    });
  };

  const previewHtml = useMemo(() => {
    if (!document) return '';
    return renderPrintableDocumentHtml(document, config);
  }, [document, config]);

  // Compute exact vector PDF page count (and live blob URL when PDF viewer is active)
  useEffect(() => {
    if (!document) {
      setPdfPreviewState({ url: null, pageCount: 1 });
      return;
    }
    let objectUrl: string | null = null;
    const timerId = window.setTimeout(() => {
      try {
        const res = generateHighQualityPdfBlob(document, config);
        objectUrl = URL.createObjectURL(res.blob);
        setPdfPreviewState({ url: objectUrl, pageCount: res.pageCount });
      } catch {
        setPdfPreviewState({ url: null, pageCount: 1 });
      }
    }, 120);

    return () => {
      window.clearTimeout(timerId);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [document, config]);

  if (!document) return null;

  const dims = PAPER_PIXEL_DIMENSIONS[config.paperSize][config.orientation];

  const handleGenerateHighQualityPdf = () => {
    setGeneratingPdf(true);
    window.setTimeout(() => {
      try {
        const { pageCount } = downloadHighQualityPdf(document, config);
        onNotify(
          `PDF de alta qualidade gerado (${pageCount} ${pageCount === 1 ? 'página' : 'páginas'}) respeitando margens e quebras.`
        );
      } catch {
        onNotify('Não foi possível gerar o PDF diretamente. Tente a opção Imprimir.');
      } finally {
        setGeneratingPdf(false);
      }
    }, 30);
  };

  const handleExecutePrint = async () => {
    setPrinting(true);
    const ok = await executeIsolatedPrint(document, config);
    setPrinting(false);
    if (ok) {
      onNotify('Janela de impressão direta aberta pelo motor isolado.');
    } else {
      onNotify('Não foi possível acionar a impressora neste navegador. Use "Gerar PDF".');
    }
  };

  const handleDownloadHtml = () => {
    downloadPrintableHtml(document, config);
    onNotify('Documento pronto para impressão baixado em formato HTML.');
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex flex-col bg-[#FAF8F5] dark:bg-[#121417] text-stone-900 dark:text-stone-100"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-engine-title"
    >
      {/* Top Studio Header Bar */}
      <header className="shrink-0 border-b border-stone-200 dark:border-stone-800 bg-white dark:bg-[#16191E] px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="min-w-0 flex items-center gap-3">
          <FileText className="w-4 h-4 text-[#1E3A5F] dark:text-[#D4A359] shrink-0" />
          <div className="min-w-0">
            <h2
              id="print-engine-title"
              className="font-editorial text-base font-semibold text-stone-900 dark:text-stone-100 truncate"
            >
              Motor PDF &amp; Impressão · {document.title}
            </h2>
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400 font-mono tabular-nums truncate">
              <span>{document.code}</span>
              <span aria-hidden="true">·</span>
              <span>
                {pdfPreviewState.pageCount}{' '}
                {pdfPreviewState.pageCount === 1 ? 'página PDF' : 'páginas PDF'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {config.paperSize} {config.orientation === 'portrait' ? 'Retrato' : 'Paisagem'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{config.columns === 2 ? '2 colunas' : '1 coluna'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Desktop Preview Mode Switcher */}
          <div className="hidden xl:inline-flex items-center rounded-lg border border-stone-200 dark:border-stone-700 p-0.5 bg-stone-50 dark:bg-[#121417]">
            <button
              type="button"
              onClick={() => setPreviewMode('sheet')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                previewMode === 'sheet'
                  ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              Folha
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('pdf')}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap ${
                previewMode === 'pdf'
                  ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              PDF Paginado ({pdfPreviewState.pageCount})
            </button>
          </div>

          {/* Desktop Zoom Segmented Control (for Sheet mode) */}
          {previewMode === 'sheet' && (
            <div className="hidden md:inline-flex items-center rounded-lg border border-stone-200 dark:border-stone-700 p-0.5 bg-stone-50 dark:bg-[#121417]">
              {ZOOM_LEVELS.map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZoom(z)}
                  className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums transition-colors whitespace-nowrap ${
                    zoom === z
                      ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  {Math.round(z * 100)}%
                </button>
              ))}
            </div>
          )}

          {/* Primary Action: High-Quality Vector PDF First */}
          <button
            type="button"
            onClick={handleGenerateHighQualityPdf}
            disabled={generatingPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3.5 py-1.5 text-xs font-semibold text-white dark:text-[#121417] hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
          >
            <FileDown className="w-3.5 h-3.5" />
            {generatingPdf ? 'Gerando PDF...' : 'Gerar PDF (Alta Qualidade)'}
          </button>

          {/* Secondary Action: Direct Isolated Print */}
          <button
            type="button"
            onClick={handleExecutePrint}
            disabled={printing}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-60 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            {printing ? 'Abrindo...' : 'Imprimir'}
          </button>

          <button
            type="button"
            onClick={handleDownloadHtml}
            className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-2.5 py-1.5 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
            title="Baixar documento HTML para arquivamento offline"
          >
            <Download className="w-3.5 h-3.5" />
            HTML
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 shrink-0"
            aria-label="Fechar motor de impressão"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mobile View Switcher */}
      <div className="lg:hidden shrink-0 border-b border-stone-200 dark:border-stone-800 bg-white dark:bg-[#16191E] px-4 py-2 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMobilePane('preview')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium whitespace-nowrap ${
            mobilePane === 'preview'
              ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
              : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          Prévia da Folha
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('settings')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium whitespace-nowrap ${
            mobilePane === 'settings'
              ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
              : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Configurar Layout
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Control Rail */}
        <aside
          className={`${
            mobilePane === 'settings' ? 'flex' : 'hidden'
          } lg:flex flex-col w-full lg:w-[350px] lg:shrink-0 border-r border-stone-200 dark:border-stone-800 bg-white dark:bg-[#16191E] overflow-y-auto`}
        >
          <div className="p-5 space-y-6">
            {/* Quick Presets */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                  Modelos Prontos (Padrão GIPP)
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    updateConfig(DEFAULT_PRINT_CONFIG);
                    onNotify('Configurações de impressão restauradas para o padrão.');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  Restaurar
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PRINT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateConfig(preset.patch)}
                    className="text-left rounded-lg border border-stone-200 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#121417] p-2.5 hover:border-[#1E3A5F] dark:hover:border-[#D4A359] transition-colors"
                  >
                    <div className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate">
                      {preset.label}
                    </div>
                    <div className="mt-0.5 text-[11px] text-stone-500 dark:text-stone-400 line-clamp-2 leading-snug">
                      {preset.description}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Page Setup */}
            <section className="space-y-3.5 pt-4 border-t border-stone-200 dark:border-stone-800">
              <h3 className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                Papel e Diagramação
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1">
                    Formato
                  </label>
                  <select
                    value={config.paperSize}
                    onChange={(e) => updateConfig({ paperSize: e.target.value as PrintPaperSize })}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-2.5 py-1.5 text-xs text-stone-900 dark:text-stone-100"
                  >
                    <option value="A4">A4 (210 × 297 mm)</option>
                    <option value="A5">A5 (Bíblia · 148 × 210)</option>
                    <option value="Letter">Carta (Letter)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1">
                    Orientação
                  </label>
                  <select
                    value={config.orientation}
                    onChange={(e) =>
                      updateConfig({ orientation: e.target.value as PrintOrientation })
                    }
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-2.5 py-1.5 text-xs text-stone-900 dark:text-stone-100"
                  >
                    <option value="portrait">Retrato (Vertical)</option>
                    <option value="landscape">Paisagem (Horizontal)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1">
                    Colunas
                  </label>
                  <div className="grid grid-cols-2 gap-1 rounded-lg border border-stone-200 dark:border-stone-700 p-0.5 bg-stone-50 dark:bg-[#121417]">
                    {([1, 2] as const).map((cols) => (
                      <button
                        key={cols}
                        type="button"
                        onClick={() => updateConfig({ columns: cols })}
                        className={`py-1 rounded text-xs font-medium whitespace-nowrap ${
                          config.columns === cols
                            ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                            : 'text-stone-600 dark:text-stone-400'
                        }`}
                      >
                        {cols} col.
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1">
                    Margens
                  </label>
                  <select
                    value={config.margins}
                    onChange={(e) => updateConfig({ margins: e.target.value as PrintMarginScale })}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-2.5 py-1.5 text-xs text-stone-900 dark:text-stone-100"
                  >
                    <option value="compact">Compacta (10mm)</option>
                    <option value="standard">Padrão (15mm)</option>
                    <option value="wide">Ampla (21mm)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1">
                    Tamanho do texto
                  </label>
                  <div className="grid grid-cols-4 gap-1 rounded-lg border border-stone-200 dark:border-stone-700 p-0.5 bg-stone-50 dark:bg-[#121417]">
                    {(
                      [
                        { id: 'sm', label: 'P' },
                        { id: 'md', label: 'M' },
                        { id: 'lg', label: 'G' },
                        { id: 'xl', label: 'XG' },
                      ] as { id: PrintFontScale; label: string }[]
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => updateConfig({ fontSize: s.id })}
                        className={`py-1 rounded text-xs font-medium ${
                          config.fontSize === s.id
                            ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                            : 'text-stone-600 dark:text-stone-400'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-stone-500 dark:text-stone-400 mb-1">
                    Estilo de tinta
                  </label>
                  <select
                    value={config.theme}
                    onChange={(e) => updateConfig({ theme: e.target.value as PrintThemeId })}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-2.5 py-1.5 text-xs text-stone-900 dark:text-stone-100"
                  >
                    <option value="institucional">Institucional</option>
                    <option value="economico">Econômico (P&amp;B)</option>
                    <option value="pulpito">Púlpito Contraste</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Institutional Header Customization (Saved Offline) */}
            <section className="space-y-3 pt-4 border-t border-stone-200 dark:border-stone-800">
              <h3 className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                Cabeçalho Institucional (Salvo Offline)
              </h3>
              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">
                    Igreja / Instituição
                  </label>
                  <input
                    type="text"
                    value={config.institutionName}
                    onChange={(e) => updateConfig({ institutionName: e.target.value })}
                    placeholder="Ex.: Igreja Evangélica Assembleia de Deus"
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-2.5 py-1.5 text-xs text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">
                    Ministério / Departamento
                  </label>
                  <input
                    type="text"
                    value={config.departmentName}
                    onChange={(e) => updateConfig({ departmentName: e.target.value })}
                    placeholder="Ex.: Coordenação de Ensino e EBD"
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-2.5 py-1.5 text-xs text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">
                      Ministro / Professor
                    </label>
                    <input
                      type="text"
                      value={config.ministerName}
                      onChange={(e) => updateConfig({ ministerName: e.target.value })}
                      placeholder="Ex.: Pr. João Silva"
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-2.5 py-1.5 text-xs text-stone-900 dark:text-stone-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">
                      Congregação / Cidade
                    </label>
                    <input
                      type="text"
                      value={config.locationLabel}
                      onChange={(e) => updateConfig({ locationLabel: e.target.value })}
                      placeholder="Ex.: Templo Sede"
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-2.5 py-1.5 text-xs text-stone-900 dark:text-stone-100"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Section Visibility Toggles */}
            <section className="space-y-2.5 pt-4 border-t border-stone-200 dark:border-stone-800">
              <h3 className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                Elementos do Documento
              </h3>
              <div className="space-y-2 text-xs text-stone-700 dark:text-stone-300">
                {(
                  [
                    { key: 'showHeader', label: 'Cabeçalho institucional repetível' },
                    { key: 'showMetadataGrid', label: 'Grade técnica de identificação' },
                    { key: 'showKeyQuote', label: 'Versículo-chave / Texto áureo' },
                    { key: 'showTables', label: 'Tabelas, leituras e questionários' },
                    { key: 'showReferences', label: 'Referências bíblicas consolidadas' },
                    { key: 'showSupportNotes', label: 'Comentários e subsídios de apoio' },
                    { key: 'showRuledNotesArea', label: 'Linhas pautadas para anotações' },
                    { key: 'showSignatureBlock', label: 'Bloco de assinatura / visto' },
                    { key: 'showPageNumbers', label: 'Numeração automática de páginas' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-2 cursor-pointer py-0.5"
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={config[item.key]}
                      onChange={(e) => updateConfig({ [item.key]: e.target.checked })}
                      className="h-4 w-4 rounded border-stone-300 accent-[#1E3A5F] dark:accent-[#D4A359]"
                    />
                  </label>
                ))}
              </div>
            </section>

            <div className="sm:hidden pt-3 border-t border-stone-200 dark:border-stone-800 space-y-2">
              <button
                type="button"
                onClick={handleExecutePrint}
                disabled={printing}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200"
              >
                <Printer className="w-3.5 h-3.5" />
                {printing ? 'Abrindo impressão...' : 'Imprimir Direto'}
              </button>
              <button
                type="button"
                onClick={handleDownloadHtml}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200"
              >
                <Download className="w-3.5 h-3.5" />
                Baixar Documento HTML Offline
              </button>
            </div>
          </div>
        </aside>

        {/* Right Live Preview Stage (Sheet or Real Paginated Vector PDF) */}
        <section
          className={`${
            mobilePane === 'preview' ? 'flex' : 'hidden'
          } lg:flex flex-1 min-w-0 bg-stone-200/80 dark:bg-[#0B0D10] overflow-auto p-4 sm:p-8 justify-center items-start`}
        >
          {previewMode === 'pdf' && pdfPreviewState.url ? (
            <div className="w-full h-full min-h-[75vh] max-w-5xl flex flex-col bg-white dark:bg-[#16191E] rounded-sm border border-stone-300 dark:border-stone-700 shadow-2xl overflow-hidden">
              <div className="shrink-0 px-4 py-2 border-b border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#121417] flex items-center justify-between gap-3 text-[11px] text-stone-600 dark:text-stone-400">
                <span className="font-mono tabular-nums">
                  PDF Vetorial · {pdfPreviewState.pageCount}{' '}
                  {pdfPreviewState.pageCount === 1 ? 'página' : 'páginas'} · {config.paperSize}{' '}
                  {config.orientation === 'portrait' ? 'Retrato' : 'Paisagem'}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewMode('sheet')}
                  className="text-[#1E3A5F] dark:text-[#D4A359] font-medium hover:underline whitespace-nowrap"
                >
                  Voltar para prévia da folha
                </button>
              </div>
              <iframe
                title={`Prévia PDF paginada — ${document.title}`}
                src={pdfPreviewState.url}
                className="w-full flex-1 min-h-[70vh] border-0 bg-stone-100"
              />
            </div>
          ) : (
            <div
              style={{
                width: `${Math.round(dims.w * zoom)}px`,
                minHeight: `${Math.round(dims.h * zoom)}px`,
              }}
              className="shrink-0 relative"
            >
              <div
                style={{
                  width: `${dims.w}px`,
                  minHeight: `${dims.h}px`,
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left',
                }}
                className="bg-white shadow-2xl border border-stone-300 dark:border-stone-700 rounded-sm overflow-hidden"
              >
                <iframe
                  title={`Prévia de impressão — ${document.title}`}
                  srcDoc={previewHtml}
                  className="w-full block border-0 bg-white"
                  style={{
                    width: `${dims.w}px`,
                    height: `${Math.max(dims.h, 1123)}px`,
                  }}
                />
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
