import React, { useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Check,
  Copy,
  Database,
  Download,
  FileText,
  FileUp,
  HardDrive,
  Layers,
  Loader2,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { RichBiblicalText, VerseRefList } from '../components/VerseRefButton';
import { COMMENTARY_ENTRIES } from '../data/commentaries';
import { SyncStatusState } from '../hooks/useOfflineKnowledgeBase';
import {
  FontSizeScale,
  KNOWLEDGE_MODULE_CATEGORIES,
  KnowledgeModule,
  KnowledgeModuleCategory,
  KnowledgeSection,
  OfflineDatabaseMeta,
} from '../types';
import { shareOrCopyText } from '../utils/exportHelpers';
import { KnowledgeSearchHit, searchKnowledgeModules } from '../utils/offlineDb';
import { buildKnowledgeSectionPrintDoc, PrintableDocument } from '../utils/printEngine';

interface OfflineBaseModuleProps {
  meta: OfflineDatabaseMeta;
  knowledgeModules: KnowledgeModule[];
  offlineCommentariesCount: number;
  storageMB: number;
  isOnline: boolean;
  status: SyncStatusState;
  fontSize: FontSizeScale;
  onSyncAllOnline: (version: 'acf' | 'aa') => Promise<void>;
  onDownloadBible: (version: 'acf' | 'aa') => Promise<boolean>;
  onDownloadCommentaries: () => Promise<boolean>;
  onToggleAutoSync: (enabled: boolean) => Promise<void>;
  onRemoveOfflineBible: () => Promise<void>;
  onImportLocalFile: (params: {
    file: File;
    title: string;
    author: string;
    category: KnowledgeModuleCategory;
  }) => Promise<KnowledgeModule | null>;
  onIndexBuiltInWiersbe: () => Promise<KnowledgeModule | null>;
  onRemoveModule: (moduleId: string) => Promise<void>;
  onOpenBibleReader: () => void;
  onGenerateFromModule: (payload: {
    moduleId: string;
    moduleTitle: string;
    sectionTitle: string;
    verseRef: string;
    excerpt: string;
  }) => void;
  onOpenVerse: (reference: string) => void;
  onPrintDocument: (doc: PrintableDocument) => void;
  onNotify: (msg: string) => void;
}

type OfflineTab = 'modulos' | 'importar-pdf' | 'sincronizar';

const READING_SCALE_CLASS: Record<FontSizeScale, string> = {
  sm: 'reading-sm',
  md: 'reading-md',
  lg: 'reading-lg',
  xl: 'reading-xl',
};

export const OfflineBaseModule: React.FC<OfflineBaseModuleProps> = ({
  meta,
  knowledgeModules,
  offlineCommentariesCount,
  storageMB,
  isOnline,
  status,
  fontSize,
  onSyncAllOnline,
  onDownloadBible,
  onDownloadCommentaries,
  onToggleAutoSync,
  onRemoveOfflineBible,
  onImportLocalFile,
  onIndexBuiltInWiersbe,
  onRemoveModule,
  onOpenBibleReader,
  onGenerateFromModule,
  onOpenVerse,
  onPrintDocument,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<OfflineTab>('sincronizar');
  const [selectedVersion, setSelectedVersion] = useState<'acf' | 'aa'>(
    meta.bibleVersion === 'aa' ? 'aa' : 'acf'
  );

  // Import PDF form state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [docTitle, setDocTitle] = useState('');
  const [docAuthor, setDocAuthor] = useState('');
  const [docCategory, setDocCategory] = useState<KnowledgeModuleCategory>('Comentário Bíblico');
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Module explorer & search state
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [moduleQuery, setModuleQuery] = useState('');
  const [searchHits, setSearchHits] = useState<KnowledgeSearchHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const selectedModule = useMemo(
    () => knowledgeModules.find((m) => m.id === selectedModuleId) ?? null,
    [knowledgeModules, selectedModuleId]
  );

  const selectedSection: KnowledgeSection | null = useMemo(() => {
    if (!selectedModule) return null;
    return (
      selectedModule.sections.find((s) => s.id === selectedSectionId) ??
      selectedModule.sections[0] ??
      null
    );
  }, [selectedModule, selectedSectionId]);

  const totalSections = useMemo(
    () => knowledgeModules.reduce((acc, m) => acc + m.totalSections, 0),
    [knowledgeModules]
  );

  const totalCommentariesAvailable = COMMENTARY_ENTRIES.length + offlineCommentariesCount;

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalError(null);
    setSelectedFile(file);
    if (!docTitle.trim()) {
      setDocTitle(file.name.replace(/\.(pdf|txt|md)$/i, '').replace(/[_-]+/g, ' '));
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setLocalError('Selecione um arquivo PDF, TXT ou MD do seu computador.');
      return;
    }
    setLocalError(null);
    const created = await onImportLocalFile({
      file: selectedFile,
      title: docTitle.trim() || selectedFile.name,
      author: docAuthor.trim() || 'Acervo Pessoal do Ministro',
      category: docCategory,
    });
    if (created) {
      setSelectedFile(null);
      setDocTitle('');
      setDocAuthor('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      setSelectedModuleId(created.id);
      setSelectedSectionId(created.sections[0]?.id ?? null);
      setActiveTab('modulos');
    }
  };

  const handleRunModuleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = moduleQuery.trim();
    if (!q) {
      setSearchHits(null);
      return;
    }
    setSearching(true);
    try {
      const hits = await searchKnowledgeModules(q, { limit: 25 });
      setSearchHits(hits);
    } finally {
      setSearching(false);
    }
  };

  // Module Reader View
  if (selectedModule && selectedSection) {
    return (
      <div className="space-y-6">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-200 dark:border-stone-800">
          <button
            type="button"
            onClick={() => {
              setSelectedModuleId(null);
              setSelectedSectionId(null);
            }}
            className="text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
          >
            ← Voltar aos Módulos Offline
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onGenerateFromModule({
                  moduleId: selectedModule.id,
                  moduleTitle: selectedModule.title,
                  sectionTitle: selectedSection.title,
                  verseRef: selectedSection.biblicalRefs[0] || '',
                  excerpt: selectedSection.excerpt,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3.5 py-2 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Gerar Ministração / Estudo com este Módulo
            </button>

            <button
              type="button"
              onClick={async () => {
                const res = await shareOrCopyText(
                  selectedSection.title,
                  `${selectedModule.title} — ${selectedSection.title}\n\n${selectedSection.content}`
                );
                onNotify(
                  res === 'copied' || res === 'shared'
                    ? 'Conteúdo da seção copiado.'
                    : 'Não foi possível copiar.'
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 whitespace-nowrap"
            >
              <Copy className="w-3.5 h-3.5" />
              Copiar
            </button>

            <button
              type="button"
              onClick={() =>
                onPrintDocument(buildKnowledgeSectionPrintDoc(selectedModule, selectedSection))
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir / PDF
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sections Navigation Sidebar */}
          <aside className="no-print lg:col-span-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] overflow-hidden">
            <div className="p-4 border-b border-stone-200 dark:border-stone-800 space-y-1">
              <div className="text-xs text-stone-500 dark:text-stone-400">
                {selectedModule.category} · {selectedModule.totalSections} seções
              </div>
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                {selectedModule.title}
              </h2>
              <div className="text-xs text-stone-500 dark:text-stone-400">
                {selectedModule.author}
              </div>
            </div>

            <div className="max-h-[65vh] overflow-y-auto divide-y divide-stone-100 dark:divide-stone-800">
              {selectedModule.sections.map((sec) => {
                const isCurrent = sec.id === selectedSection.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setSelectedSectionId(sec.id)}
                    className={`w-full text-left px-4 py-3 transition-colors ${
                      isCurrent
                        ? 'bg-[#1E3A5F]/10 dark:bg-[#D4A359]/15 text-[#1E3A5F] dark:text-[#E5C287]'
                        : 'hover:bg-stone-50 dark:hover:bg-stone-800/50 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    <div className="text-xs font-semibold leading-snug">{sec.title}</div>
                    <div className="mt-1 text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                      {sec.pageStart
                        ? `Págs. ${sec.pageStart}${sec.pageEnd && sec.pageEnd !== sec.pageStart ? `–${sec.pageEnd}` : ''}`
                        : `Seção ${sec.index}`}
                      {sec.biblicalRefs.length > 0 ? ` · ${sec.biblicalRefs.length} ref.` : ''}
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Active Section Reader */}
          <article className="print-content lg:col-span-8 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 sm:p-8 space-y-6">
            <header className="pb-4 border-b border-stone-200 dark:border-stone-800 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359]">
                  {selectedModule.title}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {selectedSection.pageStart
                    ? `Páginas ${selectedSection.pageStart}${selectedSection.pageEnd && selectedSection.pageEnd !== selectedSection.pageStart ? `–${selectedSection.pageEnd}` : ''}`
                    : `Seção ${selectedSection.index}`}
                </span>
                <span aria-hidden="true">·</span>
                <span>100% Offline</span>
              </div>
              <h1 className="text-2xl font-semibold text-stone-900 dark:text-stone-100 leading-tight">
                {selectedSection.title}
              </h1>
            </header>

            {selectedSection.biblicalRefs.length > 0 && (
              <div className="no-print rounded-lg border border-stone-200 dark:border-stone-800 bg-[#FAF8F5] dark:bg-[#121417] p-3.5">
                <VerseRefList
                  label="Referências identificadas neste módulo:"
                  references={selectedSection.biblicalRefs}
                  onOpenVerse={onOpenVerse}
                />
              </div>
            )}

            <div
              className={`space-y-4 text-stone-800 dark:text-stone-200 whitespace-pre-line ${READING_SCALE_CLASS[fontSize]}`}
            >
              <RichBiblicalText text={selectedSection.content} onOpenVerse={onOpenVerse} />
            </div>
          </article>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
        <div>
          <h1 className="text-3xl font-semibold text-stone-900 dark:text-stone-100">
            Base de Dados Offline &amp; Módulos PDF
          </h1>
          <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
            Mantenha 100% da Bíblia Sagrada, comentários bíblicos e seus próprios livros ou apostilas em PDF salvos no dispositivo para pesquisa e geração de ministrações, estudos e EBD mesmo sem internet.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-stone-200/70 dark:bg-stone-800/80 shrink-0 overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab('sincronizar')}
            className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'sincronizar'
                ? 'bg-white dark:bg-[#1A1D22] text-stone-900 dark:text-stone-100 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            Bíblia &amp; Sincronização
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('importar-pdf')}
            className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'importar-pdf'
                ? 'bg-white dark:bg-[#1A1D22] text-stone-900 dark:text-stone-100 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            Importar PDF
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('modulos')}
            className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums ${
              activeTab === 'modulos'
                ? 'bg-white dark:bg-[#1A1D22] text-stone-900 dark:text-stone-100 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            Módulos ({knowledgeModules.length})
          </button>
        </div>
      </div>

      {/* 4-column Offline Database Inventory */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-4 sm:p-5">
          <div className="flex items-center justify-between text-stone-500 dark:text-stone-400">
            <span className="text-xs font-medium">Bíblia Offline</span>
            <BookOpen className="w-4 h-4 shrink-0" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-stone-900 dark:text-stone-100">
            {meta.bibleTotalBooks}/66
          </div>
          <div className="mt-0.5 text-xs text-stone-500 dark:text-stone-400 tabular-nums">
            {meta.bibleTotalVerses > 0
              ? `${meta.bibleTotalVerses.toLocaleString('pt-BR')} versículos (${meta.bibleVersion?.toUpperCase()})`
              : 'Aguardando download'}
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-4 sm:p-5">
          <div className="flex items-center justify-between text-stone-500 dark:text-stone-400">
            <span className="text-xs font-medium">Comentários Offline</span>
            <BookMarked className="w-4 h-4 shrink-0" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-stone-900 dark:text-stone-100">
            {totalCommentariesAvailable}
          </div>
          <div className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
            {meta.commentaryPackSyncedAt ? 'Pacote AT & NT sincronizado' : 'Base inicial ativa'}
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-4 sm:p-5">
          <div className="flex items-center justify-between text-stone-500 dark:text-stone-400">
            <span className="text-xs font-medium">Módulos PDF</span>
            <Layers className="w-4 h-4 shrink-0" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-stone-900 dark:text-stone-100">
            {knowledgeModules.length}
          </div>
          <div className="mt-0.5 text-xs text-stone-500 dark:text-stone-400 tabular-nums">
            {totalSections} capítulos / seções indexadas
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-4 sm:p-5">
          <div className="flex items-center justify-between text-stone-500 dark:text-stone-400">
            <span className="text-xs font-medium">Armazenamento Local</span>
            <HardDrive className="w-4 h-4 shrink-0" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-stone-900 dark:text-stone-100">
            {storageMB > 0 ? `${storageMB} MB` : 'IndexedDB'}
          </div>
          <div className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
            {isOnline ? 'Online · pronto para sincronizar' : 'Modo 100% offline ativo'}
          </div>
        </div>
      </section>

      {/* Active PDF Progress Banner */}
      {status.importingPdf && status.pdfProgress && (
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-3">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="inline-flex items-center gap-2 font-medium text-stone-900 dark:text-stone-100">
              <Loader2 className="w-4 h-4 animate-spin text-[#1E3A5F] dark:text-[#D4A359]" />
              {status.pdfProgress.message}
            </span>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#1E3A5F] dark:text-[#D4A359]">
              {status.pdfProgress.percent}%
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-stone-200 dark:bg-stone-800 overflow-hidden">
            <div
              className="h-full bg-[#1E3A5F] dark:bg-[#D4A359] transition-all duration-150"
              style={{ width: `${status.pdfProgress.percent}%` }}
            />
          </div>
        </div>
      )}

      {(status.error || localError) && (
        <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 text-xs sm:text-sm text-red-800 dark:text-red-300">
          {localError || status.error}
        </div>
      )}

      {/* TAB 1: BÍBLIA & SINCRONIZAÇÃO ONLINE -> OFFLINE */}
      {activeTab === 'sincronizar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Complete Bible Download Card */}
          <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100">
                  Bíblia Sagrada 100% Offline &amp; Comentários
                </h2>
                <p className="mt-1 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  Baixe automaticamente todos os 66 livros (1.189 capítulos e mais de 31 mil versículos) e o pacote de comentários expositivos para o banco local do dispositivo.
                </p>
              </div>
              <Database className="w-5 h-5 text-[#1E3A5F] dark:text-[#D4A359] shrink-0" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                  Tradução da Bíblia em Português
                </label>
                <select
                  value={selectedVersion}
                  onChange={(e) => setSelectedVersion(e.target.value as 'acf' | 'aa')}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                >
                  <option value="acf">Almeida Corrigida Fiel (ACF)</option>
                  <option value="aa">Almeida Revisada Imprensa Bíblica (AA)</option>
                </select>
              </div>

              <div className="flex items-end">
                <label className="w-full flex items-center justify-between gap-3 rounded-lg border border-stone-200 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#121417] px-3.5 py-2 cursor-pointer">
                  <span className="text-xs font-medium text-stone-700 dark:text-stone-300">
                    Baixar automaticamente online
                  </span>
                  <input
                    type="checkbox"
                    checked={meta.autoSyncEnabled}
                    onChange={(e) => onToggleAutoSync(e.target.checked)}
                    className="h-4 w-4 accent-[#1E3A5F]"
                  />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!isOnline || status.syncingBible || status.syncingCommentaries}
                onClick={() => onSyncAllOnline(selectedVersion)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2.5 text-xs font-semibold text-white dark:text-[#121417] hover:opacity-90 disabled:opacity-55 whitespace-nowrap"
              >
                {status.syncingBible || status.syncingCommentaries ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {meta.bibleTotalBooks === 66
                  ? 'Atualizar Base Completa Offline'
                  : 'Baixar Bíblia 100% + Comentários Offline'}
              </button>

              <button
                type="button"
                disabled={!isOnline || status.syncingBible}
                onClick={() => onDownloadBible(selectedVersion)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2.5 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 disabled:opacity-55 whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Baixar só a Bíblia
              </button>

              <button
                type="button"
                disabled={!isOnline || status.syncingCommentaries}
                onClick={() => onDownloadCommentaries()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2.5 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 disabled:opacity-55 whitespace-nowrap"
              >
                <BookMarked className="w-3.5 h-3.5" />
                Baixar Comentários
              </button>
            </div>

            {meta.bibleTotalBooks === 66 && (
              <div className="pt-4 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-stone-700 dark:text-stone-300">
                  <Check className="w-4 h-4 text-[#1E3A5F] dark:text-[#D4A359]" />
                  {meta.bibleVersionName} pronta 100% offline ({meta.bibleTotalChapters} cap. ·{' '}
                  {meta.bibleTotalVerses.toLocaleString('pt-BR')} versículos)
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onOpenBibleReader}
                    className="font-semibold text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap"
                  >
                    Ler Bíblia Completa →
                  </button>
                  <button
                    type="button"
                    onClick={onRemoveOfflineBible}
                    className="text-stone-500 hover:text-red-600 dark:hover:text-red-400 whitespace-nowrap"
                  >
                    Limpar cache bíblico
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Built-in Wiersbe PDF Indexer Card */}
          <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#F4F0E8]/70 dark:bg-[#16191E] p-6 space-y-4">
            <div className="text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359]">
              Material Anexado na Plataforma · Pronto para Modularização
            </div>
            <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100 leading-snug">
              Comentário Bíblico Wiersbe — Novo Testamento Conciso (PDF)
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
              O PDF anexado ao sistema pode ser processado integralmente no seu navegador, gerando módulos navegáveis por livro/seção para pesquisa offline e fundamentação automática de ministrações, estudos e aulas de EBD.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={status.importingPdf}
                onClick={async () => {
                  const mod = await onIndexBuiltInWiersbe();
                  if (mod) {
                    setSelectedModuleId(mod.id);
                    setSelectedSectionId(mod.sections[0]?.id ?? null);
                    setActiveTab('modulos');
                  }
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2.5 text-xs font-semibold text-white dark:text-[#121417] hover:opacity-90 disabled:opacity-55 whitespace-nowrap"
              >
                {status.importingPdf ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Layers className="w-4 h-4" />
                )}
                {meta.wiersbeIndexed
                  ? 'Reindexar PDF Wiersbe Offline'
                  : 'Gerar Módulos do PDF Wiersbe Offline'}
              </button>

              {meta.wiersbeIndexed && (
                <button
                  type="button"
                  onClick={() => {
                    const existing = knowledgeModules.find((m) => m.sourceType === 'builtin-pdf');
                    if (existing) {
                      setSelectedModuleId(existing.id);
                      setSelectedSectionId(existing.sections[0]?.id ?? null);
                    }
                    setActiveTab('modulos');
                  }}
                  className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2.5 text-xs font-medium text-stone-800 dark:text-stone-200 whitespace-nowrap"
                >
                  Abrir Módulos Wiersbe →
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: IMPORTAR PDF DO COMPUTADOR -> GERAR MÓDULOS */}
      {activeTab === 'importar-pdf' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleImportSubmit}
            className="lg:col-span-6 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-5"
          >
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-2">
                1. Selecionar PDF, TXT ou Markdown do Computador (100% Local / Offline)
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf,.txt,.md"
                onChange={handleFilePick}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full rounded-xl border border-dashed border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#121417] p-6 text-center hover:border-[#1E3A5F] dark:hover:border-[#D4A359] transition-colors space-y-2"
              >
                <div className="mx-auto w-10 h-10 rounded-full bg-stone-200/70 dark:bg-stone-800 flex items-center justify-center text-stone-700 dark:text-stone-300">
                  <FileUp className="w-5 h-5" />
                </div>
                {selectedFile ? (
                  <div>
                    <p className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums">
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Clique para trocar
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-medium text-stone-800 dark:text-stone-200">
                      Clique para selecionar um livro ou apostila em PDF
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                      Suporta livros completos, comentários bíblicos, apostilas de teologia e EBD (sem limite de 10 MB)
                    </p>
                  </div>
                )}
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                2. Nome do Módulo / Obra *
              </label>
              <input
                type="text"
                required
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                placeholder="Ex.: Comentário Bíblico de Romanos, Teologia Sistemática..."
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                  3. Autor / Fonte
                </label>
                <input
                  type="text"
                  value={docAuthor}
                  onChange={(e) => setDocAuthor(e.target.value)}
                  placeholder="Ex.: Warren Wiersbe, CPAD, Pr. João..."
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                  4. Categoria do Módulo
                </label>
                <select
                  value={docCategory}
                  onChange={(e) => setDocCategory(e.target.value as KnowledgeModuleCategory)}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2.5 text-sm text-stone-900 dark:text-stone-100"
                >
                  {KNOWLEDGE_MODULE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={status.importingPdf || !selectedFile}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-5 py-3 text-sm font-medium text-white dark:text-[#121417] hover:opacity-90 disabled:opacity-55"
            >
              {status.importingPdf ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Extraindo e gerando módulos offline...
                </>
              ) : (
                <>
                  <Layers className="w-4 h-4" />
                  Importar PDF e Gerar Módulos Offline
                </>
              )}
            </button>
          </form>

          <div className="lg:col-span-6 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 sm:p-8 space-y-4">
            <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100">
              Como seus PDFs viram Base de Dados do Sistema
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
              Diferente de um simples visualizador de arquivos, o Púlpito &amp; Palavra extrai o texto integralmente no seu dispositivo e o transforma em módulos estruturados prontos para estudo e pregação.
            </p>
            <ol className="list-decimal pl-5 space-y-2.5 text-sm text-stone-700 dark:text-stone-300">
              <li>
                <strong>Leitura 100% local e privada:</strong> o PDF é processado diretamente no seu navegador e salvo no banco IndexedDB — funciona até mesmo sem conexão à internet.
              </li>
              <li>
                <strong>Geração automática de módulos:</strong> o sistema identifica livros bíblicos, capítulos e seções, indexando palavras-chave e todas as referências bíblicas clicáveis.
              </li>
              <li>
                <strong>Integração com Comentários e Pesquisa:</strong> PDFs da categoria &ldquo;Comentário Bíblico&rdquo; alimentam também o módulo de Comentários e a Pesquisa Unificada.
              </li>
              <li>
                <strong>Fonte para Ministrações, Estudos e EBD:</strong> ao gerar uma nova pregação, estudo ou aula de EBD, você pode usar seus módulos importados como fonte principal — tanto online quanto offline.
              </li>
            </ol>
          </div>
        </div>
      )}

      {/* TAB 3: EXPLORADOR & PESQUISA NOS MÓDULOS GERADOS */}
      {activeTab === 'modulos' && (
        <div className="space-y-6">
          <form onSubmit={handleRunModuleSearch} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={moduleQuery}
                onChange={(e) => {
                  setModuleQuery(e.target.value);
                  if (!e.target.value.trim()) setSearchHits(null);
                }}
                placeholder="Pesquisar dentro de todos os PDFs e módulos importados (ex.: Romanos 8, graça, oração, Espírito Santo)..."
                className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] pl-10 pr-4 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2.5 text-xs font-semibold text-white dark:text-[#121417] whitespace-nowrap shrink-0"
            >
              {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Pesquisar Módulos
            </button>
          </form>

          {/* Search Results across imported PDFs */}
          {searchHits && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                <span className="tabular-nums">
                  {searchHits.length} trecho(s) encontrado(s) para &ldquo;{moduleQuery}&rdquo;
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setModuleQuery('');
                    setSearchHits(null);
                  }}
                  className="text-[#1E3A5F] dark:text-[#D4A359] hover:underline"
                >
                  Limpar busca
                </button>
              </div>

              {searchHits.length === 0 ? (
                <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 text-sm text-stone-600 dark:text-stone-400">
                  Nenhum trecho correspondente encontrado nos módulos importados.
                </div>
              ) : (
                <div className="divide-y divide-stone-200 dark:divide-stone-800 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22]">
                  {searchHits.map((hit) => (
                    <div key={`${hit.moduleId}-${hit.section.id}`} className="p-4 sm:p-5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                        <div>
                          <span className="font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
                            {hit.moduleTitle}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{hit.section.title}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedModuleId(hit.moduleId);
                            setSelectedSectionId(hit.section.id);
                          }}
                          className="font-semibold text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap"
                        >
                          Abrir seção →
                        </button>
                      </div>
                      <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                        <RichBiblicalText text={hit.snippet} onOpenVerse={onOpenVerse} />
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Modules List */}
          {knowledgeModules.length === 0 ? (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-10 text-center space-y-3">
              <FileText className="w-7 h-7 mx-auto text-stone-400" />
              <p className="text-base font-medium text-stone-900 dark:text-stone-100">
                Nenhum módulo PDF importado ainda.
              </p>
              <p className="text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
                Importe um PDF do seu computador ou gere agora mesmo os módulos do Comentário Wiersbe (NT Conciso) já anexado à plataforma.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('importar-pdf')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs font-medium text-white dark:text-[#121417]"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  Importar PDF do Computador
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('sincronizar')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-medium text-stone-800 dark:text-stone-200"
                >
                  Indexar Wiersbe (NT Conciso)
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {knowledgeModules.map((mod) => {
                const awaitingConfirm = confirmDeleteId === mod.id;
                return (
                  <div
                    key={mod.id}
                    className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359]">
                            {mod.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{mod.totalSections} módulos</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{mod.totalPages} págs.</span>
                        </div>
                        {awaitingConfirm ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onRemoveModule(mod.id);
                                setConfirmDeleteId(null);
                              }}
                              className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-xs text-stone-500 hover:underline"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(mod.id)}
                            className="p-1 text-stone-400 hover:text-red-600 dark:hover:text-red-400"
                            aria-label="Excluir módulo offline"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedModuleId(mod.id);
                          setSelectedSectionId(mod.sections[0]?.id ?? null);
                        }}
                        className="text-left block w-full"
                      >
                        <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100 hover:text-[#1E3A5F] dark:hover:text-[#E5C287] transition-colors">
                          {mod.title}
                        </h3>
                      </button>

                      <div className="text-xs text-stone-500 dark:text-stone-400">
                        {mod.author} · {mod.totalWords.toLocaleString('pt-BR')} palavras indexadas
                      </div>

                      <p className="text-sm text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed">
                        {mod.summary}
                      </p>

                      {mod.biblicalRefs.length > 0 && (
                        <VerseRefList
                          references={mod.biblicalRefs.slice(0, 5)}
                          onOpenVerse={onOpenVerse}
                          className="pt-1"
                        />
                      )}
                    </div>

                    <div className="pt-3.5 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedModuleId(mod.id);
                          setSelectedSectionId(mod.sections[0]?.id ?? null);
                        }}
                        className="text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359] hover:underline"
                      >
                        Abrir {mod.totalSections} seções →
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onGenerateFromModule({
                            moduleId: mod.id,
                            moduleTitle: mod.title,
                            sectionTitle: mod.sections[0]?.title || mod.title,
                            verseRef: mod.biblicalRefs[0] || '',
                            excerpt: mod.summary,
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-stone-700 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Usar no Gerador
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
