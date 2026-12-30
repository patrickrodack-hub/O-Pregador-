import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Clock,
  FileText,
  FileUp,
  FolderPlus,
  Image as ImageIcon,
  Loader2,
  Plus,
  Save,
  Timer,
  Trash2,
  Upload,
} from 'lucide-react';
import { VerseRefButton, VerseRefList } from '../components/VerseRefButton';
import {
  SERMON_THEMES,
  SermonCollection,
  SermonOutline,
  SermonTheme,
} from '../types';
import { parseJsonResponseSafe } from '../utils/safeApiResponse';

interface ImportCollectionModuleProps {
  customSermons: SermonOutline[];
  collections: SermonCollection[];
  onCreateCollection: (name: string, description: string) => SermonCollection;
  onDeleteCollection: (id: string) => void;
  onSaveSermonsBatch: (sermons: SermonOutline[]) => void;
  onAssignCollection: (sermonId: string, collectionId?: string) => void;
  onDeleteSermon: (id: string) => void;
  onOpenSermon: (sermon: SermonOutline) => void;
  onStartTimer: (minutes: number, title: string) => void;
  onOpenVerse: (reference: string) => void;
  onNotify: (msg: string) => void;
}

type ModuleTab = 'importar' | 'coletanea';

const SOURCE_LABELS: Record<NonNullable<SermonOutline['sourceType']>, string> = {
  digitized: 'Digitalizado',
  generated: 'Gerado no app',
  manual: 'Criado manualmente',
};

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo selecionado.'));
    reader.readAsDataURL(file);
  });
}

export const ImportCollectionModule: React.FC<ImportCollectionModuleProps> = ({
  customSermons,
  collections,
  onCreateCollection,
  onDeleteCollection,
  onSaveSermonsBatch,
  onAssignCollection,
  onDeleteSermon,
  onOpenSermon,
  onStartTimer,
  onOpenVerse,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<ModuleTab>('importar');

  // Import state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [destCollectionId, setDestCollectionId] = useState<string>(
    collections[0]?.id ?? ''
  );
  const [newCollectionInline, setNewCollectionInline] = useState('');
  const [digitizing, setDigitizing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detectedSummary, setDetectedSummary] = useState<string | null>(null);
  const [extractedSermons, setExtractedSermons] = useState<SermonOutline[]>([]);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Collection management state
  const [activeCollectionFilter, setActiveCollectionFilter] = useState<string>('todas');
  const [showNewColForm, setShowNewColForm] = useState(false);
  const [colName, setColName] = useState('');
  const [colDesc, setColDesc] = useState('');

  const filteredUserSermons = useMemo(() => {
    if (activeCollectionFilter === 'todas') return customSermons;
    if (activeCollectionFilter === 'sem-coletanea') {
      return customSermons.filter((s) => !s.collectionId);
    }
    return customSermons.filter((s) => s.collectionId === activeCollectionFilter);
  }, [customSermons, activeCollectionFilter]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError('O arquivo excede o limite de 10 MB.');
      return;
    }
    setError(null);
    setSelectedFile(file);
  };

  const handleDigitize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile && !pastedText.trim()) {
      setError('Selecione uma foto, PDF ou arquivo de texto, ou cole suas anotações abaixo.');
      return;
    }

    setDigitizing(true);
    setError(null);
    setSavedSuccess(false);

    try {
      let targetCollectionName =
        collections.find((c) => c.id === destCollectionId)?.name ?? 'Minhas Pregações Digitalizadas';

      if (newCollectionInline.trim()) {
        targetCollectionName = newCollectionInline.trim();
      }

      let rawText = pastedText.trim();
      let fileBase64 = '';
      let mimeType = '';
      let fileName = '';

      if (selectedFile) {
        fileName = selectedFile.name;
        mimeType = selectedFile.type || 'text/plain';
        if (mimeType.startsWith('text/') || selectedFile.name.endsWith('.md') || selectedFile.name.endsWith('.txt')) {
          const textFromFile = await selectedFile.text();
          rawText = [textFromFile, rawText].filter(Boolean).join('\n\n');
          mimeType = 'text/plain';
        } else {
          fileBase64 = await fileToBase64(selectedFile);
        }
      }

      const response = await fetch('/api/digitize-material', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collectionName: targetCollectionName,
          rawText,
          fileName,
          mimeType,
          fileBase64,
        }),
      });

      const data = await parseJsonResponseSafe<{
        error?: string;
        sermons?: SermonOutline[];
        detectedSummary?: string;
      }>(response, 'Erro ao digitalizar o material.');
      if (!response.ok || !Array.isArray(data.sermons)) {
        throw new Error(data.error || 'Erro ao digitalizar o material.');
      }

      const now = Date.now();
      const today = new Date().toISOString().slice(0, 10);
      const parsedList: SermonOutline[] = (data.sermons as SermonOutline[]).map((s, idx) => ({
        ...s,
        id: `dig-serm-${now}-${idx}`,
        isCustom: true,
        sourceType: 'digitized',
        updatedAt: today,
      }));

      setDetectedSummary(data.detectedSummary || null);
      setExtractedSermons(parsedList);
      onNotify(`${parsedList.length} ministração(ões) digitalizada(s) para revisão.`);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível digitalizar o material neste momento.'
      );
    } finally {
      setDigitizing(false);
    }
  };

  const handleSaveExtractedToCollection = () => {
    if (extractedSermons.length === 0) return;

    let finalColId = destCollectionId;
    if (newCollectionInline.trim()) {
      const created = onCreateCollection(
        newCollectionInline.trim(),
        `Coletânea criada a partir de material importado (${selectedFile?.name || 'anotações do ministro'}).`
      );
      finalColId = created.id;
      setDestCollectionId(created.id);
      setNewCollectionInline('');
    }

    const withCollection = extractedSermons.map((s) => ({
      ...s,
      collectionId: finalColId || undefined,
      isCustom: true,
      sourceType: 'digitized' as const,
    }));

    onSaveSermonsBatch(withCollection);
    setSavedSuccess(true);
    setActiveCollectionFilter(finalColId || 'todas');
    onNotify(`${withCollection.length} ministração(ões) salva(s) na sua Coletânea offline.`);
  };

  const updateExtractedField = (
    idx: number,
    patch: Partial<Pick<SermonOutline, 'title' | 'theme' | 'estimatedMinutes'>>
  ) => {
    setExtractedSermons((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const handleCreateCollectionForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!colName.trim()) return;
    const created = onCreateCollection(colName, colDesc);
    setColName('');
    setColDesc('');
    setShowNewColForm(false);
    setActiveCollectionFilter(created.id);
    onNotify(`Coletânea "${created.name}" criada.`);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
        <div>
          <h1 className="text-3xl font-semibold text-stone-900 dark:text-stone-100">
            Importar Materiais &amp; Coletânea Pessoal
          </h1>
          <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
            Digitalize fotos de cadernos, apostilas em PDF ou esboços antigos em texto e organize sua própria coletânea de ministrações para uso offline no púlpito.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-stone-200/70 dark:bg-stone-800/80 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('importar')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'importar'
                ? 'bg-white dark:bg-[#1A1D22] text-stone-900 dark:text-stone-100 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            Importar e Digitalizar
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('coletanea')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap tabular-nums ${
              activeTab === 'coletanea'
                ? 'bg-white dark:bg-[#1A1D22] text-stone-900 dark:text-stone-100 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            Minha Coletânea ({customSermons.length})
          </button>
        </div>
      </div>

      {/* TAB 1: IMPORTAR E DIGITALIZAR */}
      {activeTab === 'importar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleDigitize}
            className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-5"
          >
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-2">
                1. Enviar arquivo (Foto do caderno, PDF ou Texto)
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf,.txt,.md"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full rounded-xl border border-dashed border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#121417] p-6 text-center hover:border-[#1E3A5F] dark:hover:border-[#D4A359] transition-colors space-y-2"
              >
                <div className="mx-auto w-10 h-10 rounded-full bg-stone-200/70 dark:bg-stone-800 flex items-center justify-center text-stone-700 dark:text-stone-300">
                  {selectedFile?.type.startsWith('image/') ? (
                    <ImageIcon className="w-5 h-5" />
                  ) : (
                    <FileUp className="w-5 h-5" />
                  )}
                </div>
                {selectedFile ? (
                  <div>
                    <p className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 tabular-nums">
                      {(selectedFile.size / 1024).toFixed(0)} KB · Clique para trocar
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-medium text-stone-800 dark:text-stone-200">
                      Clique para selecionar arquivo
                    </p>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                      JPG, PNG, WEBP, PDF, TXT ou MD (até 10 MB)
                    </p>
                  </div>
                )}
              </button>

              {selectedFile && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="mt-2 text-xs text-stone-500 hover:text-red-600 dark:hover:text-red-400"
                >
                  Remover arquivo selecionado
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                2. Ou cole seus rascunhos / esboços aqui
              </label>
              <textarea
                rows={5}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Cole anotações de pregações, estudos antigos ou tópicos soltos para serem organizados no padrão do aplicativo..."
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>

            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                  3. Coletânea de destino
                </label>
                <select
                  value={destCollectionId}
                  onChange={(e) => setDestCollectionId(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2.5 text-sm text-stone-900 dark:text-stone-100"
                >
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-500 dark:text-stone-400 mb-1">
                  Ou criar uma nova coletânea para esta importação (opcional)
                </label>
                <input
                  type="text"
                  value={newCollectionInline}
                  onChange={(e) => setNewCollectionInline(e.target.value)}
                  placeholder="Ex.: Caderno de Pregações 2026"
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3.5 py-2 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-800 dark:text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={digitizing}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-5 py-3 text-sm font-medium text-white dark:text-[#121417] hover:opacity-90 disabled:opacity-60 transition-opacity"
            >
              {digitizing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Digitalizando e estruturando...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Digitalizar Material
                </>
              )}
            </button>
          </form>

          {/* Digitized Output Preview */}
          <div className="lg:col-span-7 space-y-5">
            {!digitizing && extractedSermons.length === 0 && (
              <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-8 space-y-4">
                <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100">
                  Transforme seus cadernos em um acervo digital organizado
                </h2>
                <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                  Envie uma fotografia de suas anotações manuscritas, um PDF de apostila ou um arquivo de texto. O sistema lê o material, preserva suas ideias e referências bíblicas e estrutura tudo no padrão do aplicativo.
                </p>
                <ul className="list-disc pl-5 space-y-2 text-sm text-stone-700 dark:text-stone-300">
                  <li>Se o arquivo contiver vários esboços, cada ministração é separada automaticamente.</li>
                  <li>Você pode revisar título, tema e duração antes de salvar na sua Coletânea.</li>
                  <li>Depois de salvo, o material fica acessível 100% offline, pronto para o modo leitura e o cronômetro de púlpito.</li>
                </ul>
              </div>
            )}

            {digitizing && (
              <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-12 flex flex-col items-center justify-center text-center gap-4">
                <Loader2 className="w-8 h-8 animate-spin text-[#1E3A5F] dark:text-[#D4A359]" />
                <div>
                  <p className="text-base font-semibold text-stone-900 dark:text-stone-100">
                    Lendo e digitalizando seu material...
                  </p>
                  <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                    Transcrevendo tópicos, identificando versículos bíblicos e estruturando a coletânea.
                  </p>
                </div>
              </div>
            )}

            {!digitizing && extractedSermons.length > 0 && (
              <div className="space-y-5">
                <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F4F0E8]/80 dark:bg-[#16191E] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359]">
                      Digitalização concluída · {extractedSermons.length} ministração(ões) extraída(s)
                    </div>
                    {detectedSummary && (
                      <p className="mt-1 text-sm text-stone-700 dark:text-stone-300">
                        {detectedSummary}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleSaveExtractedToCollection}
                      disabled={savedSuccess}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2.5 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 disabled:opacity-75 whitespace-nowrap"
                    >
                      {savedSuccess ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Salvo na Coletânea
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          Salvar tudo na Coletânea
                        </>
                      )}
                    </button>

                    {savedSuccess && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('coletanea')}
                        className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2.5 text-xs font-medium text-stone-800 dark:text-stone-200 whitespace-nowrap"
                      >
                        Ver Coletânea →
                      </button>
                    )}
                  </div>
                </div>

                {extractedSermons.map((sermon, idx) => (
                  <div
                    key={sermon.id}
                    className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-4"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pb-4 border-b border-stone-100 dark:border-stone-800">
                      <div className="md:col-span-6">
                        <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">
                          Título da Ministração {idx + 1}
                        </label>
                        <input
                          type="text"
                          value={sermon.title}
                          onChange={(e) => updateExtractedField(idx, { title: e.target.value })}
                          className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#121417] px-3 py-1.5 text-sm font-semibold text-stone-900 dark:text-stone-100"
                        />
                      </div>
                      <div className="md:col-span-4">
                        <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">
                          Tema
                        </label>
                        <select
                          value={sermon.theme}
                          onChange={(e) =>
                            updateExtractedField(idx, { theme: e.target.value as SermonTheme })
                          }
                          className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#121417] px-2.5 py-1.5 text-xs text-stone-900 dark:text-stone-100"
                        >
                          {SERMON_THEMES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-[11px] text-stone-500 dark:text-stone-400 mb-1">
                          Minutos
                        </label>
                        <input
                          type="number"
                          min={5}
                          max={180}
                          value={sermon.estimatedMinutes}
                          onChange={(e) =>
                            updateExtractedField(idx, {
                              estimatedMinutes: Math.max(5, Number(e.target.value) || 35),
                            })
                          }
                          className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#121417] px-2.5 py-1.5 text-xs font-mono tabular-nums text-stone-900 dark:text-stone-100"
                        />
                      </div>
                    </div>

                    <div className="text-xs text-stone-500 dark:text-stone-400 flex flex-wrap items-center gap-2">
                      <span>Texto base:</span>
                      <VerseRefButton reference={sermon.baseText} onOpenVerse={onOpenVerse} />
                    </div>

                    <p className="font-editorial italic text-sm text-stone-800 dark:text-stone-200">
                      “{sermon.keyVerse}” (
                      <VerseRefButton reference={sermon.keyVerseRef} onOpenVerse={onOpenVerse} />)
                    </p>

                    <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                      {sermon.introduction}
                    </p>

                    <div className="space-y-2">
                      {sermon.topics.map((t, tIdx) => (
                        <div
                          key={tIdx}
                          className="rounded-lg border border-stone-200/80 dark:border-stone-800 bg-[#FAF8F5] dark:bg-[#121417] p-3.5 text-sm space-y-1"
                        >
                          <div className="font-semibold text-stone-900 dark:text-stone-100">
                            {t.title}
                          </div>
                          <p className="text-xs text-stone-600 dark:text-stone-400">{t.content}</p>
                          {t.verses.length > 0 && (
                            <VerseRefList
                              references={t.verses}
                              onOpenVerse={onOpenVerse}
                              className="pt-1"
                            />
                          )}
                        </div>
                      ))}
                    </div>

                    <VerseRefList
                      label="Referências:"
                      references={sermon.biblicalReferences}
                      onOpenVerse={onOpenVerse}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MINHA COLETÂNEA DE MINISTRAÇÕES */}
      {activeTab === 'coletanea' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveCollectionFilter('todas')}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                  activeCollectionFilter === 'todas'
                    ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                    : 'bg-stone-100 dark:bg-stone-800/70 text-stone-700 dark:text-stone-300'
                }`}
              >
                Todas ({customSermons.length})
              </button>
              {collections.map((col) => {
                const count = customSermons.filter((s) => s.collectionId === col.id).length;
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => setActiveCollectionFilter(col.id)}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                      activeCollectionFilter === col.id
                        ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                        : 'bg-stone-100 dark:bg-stone-800/70 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    {col.name} ({count})
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowNewColForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Nova Coletânea
            </button>
          </div>

          {showNewColForm && (
            <form
              onSubmit={handleCreateCollectionForm}
              className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 grid grid-cols-1 md:grid-cols-3 gap-3 items-end"
            >
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                  Nome da Coletânea *
                </label>
                <input
                  type="text"
                  required
                  value={colName}
                  onChange={(e) => setColName(e.target.value)}
                  placeholder="Ex.: Série de Avivamento"
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                  Descrição breve
                </label>
                <input
                  type="text"
                  value={colDesc}
                  onChange={(e) => setColDesc(e.target.value)}
                  placeholder="Finalidade ou evento da série..."
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2.5 text-xs font-medium text-white dark:text-[#121417]"
              >
                <Plus className="w-3.5 h-3.5" />
                Criar Coletânea
              </button>
            </form>
          )}

          {/* Active collection description + delete option */}
          {activeCollectionFilter !== 'todas' &&
            activeCollectionFilter !== 'sem-coletanea' && (() => {
              const col = collections.find((c) => c.id === activeCollectionFilter);
              if (!col) return null;
              return (
                <div className="flex items-center justify-between gap-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F4F0E8]/60 dark:bg-[#16191E] px-5 py-3.5 text-xs">
                  <div>
                    <strong className="text-stone-900 dark:text-stone-100">{col.name}</strong>
                    <span className="text-stone-500 dark:text-stone-400"> · {col.description}</span>
                  </div>
                  {collections.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteCollection(col.id);
                        setActiveCollectionFilter('todas');
                        onNotify('Coletânea removida (os esboços foram mantidos na biblioteca).');
                      }}
                      className="text-stone-500 hover:text-red-600 dark:hover:text-red-400 whitespace-nowrap"
                    >
                      Remover coletânea
                    </button>
                  )}
                </div>
              );
            })()}

          {filteredUserSermons.length === 0 ? (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-10 text-center space-y-3">
              <FileText className="w-7 h-7 mx-auto text-stone-400" />
              <p className="text-base font-medium text-stone-900 dark:text-stone-100">
                Nenhuma ministração nesta coletânea ainda.
              </p>
              <p className="text-sm text-stone-500 dark:text-stone-400 max-w-md mx-auto">
                Importe um caderno, foto ou PDF na aba &ldquo;Importar e Digitalizar&rdquo; ou crie uma pregação no Gerador de Ministrações.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('importar')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs font-medium text-white dark:text-[#121417]"
              >
                <Upload className="w-3.5 h-3.5" />
                Importar primeiro material
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredUserSermons.map((sermon) => (
                <div
                  key={sermon.id}
                  className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359]">
                          {sermon.theme}
                        </span>
                        <span aria-hidden="true">·</span>
                        <VerseRefButton reference={sermon.baseText} onOpenVerse={onOpenVerse} />
                        {sermon.sourceType && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{SOURCE_LABELS[sermon.sourceType]}</span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteSermon(sermon.id);
                          onNotify('Ministração removida da coletânea.');
                        }}
                        className="text-stone-400 hover:text-red-600 dark:hover:text-red-400 p-1"
                        aria-label="Excluir ministração"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenSermon(sermon)}
                      className="mt-2 text-left block w-full"
                    >
                      <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100 hover:text-[#1E3A5F] dark:hover:text-[#E5C287] transition-colors">
                        {sermon.title}
                      </h3>
                    </button>

                    <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 line-clamp-2">
                      {sermon.introduction}
                    </p>
                  </div>

                  <div className="pt-3.5 border-t border-stone-100 dark:border-stone-800 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 text-stone-500 dark:text-stone-400 tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        {sermon.estimatedMinutes} min
                      </span>

                      <select
                        value={sermon.collectionId ?? ''}
                        onChange={(e) =>
                          onAssignCollection(sermon.id, e.target.value || undefined)
                        }
                        aria-label="Mover para coletânea"
                        className="rounded-md border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#121417] px-2 py-1 text-[11px] text-stone-700 dark:text-stone-300"
                      >
                        <option value="">Sem coletânea</option>
                        {collections.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenSermon(sermon)}
                        className="text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:underline"
                      >
                        Abrir para leitura →
                      </button>
                      <button
                        type="button"
                        onClick={() => onStartTimer(sermon.estimatedMinutes, sermon.title)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-stone-700 dark:text-stone-300 hover:text-stone-950 dark:hover:text-white"
                      >
                        <Timer className="w-3.5 h-3.5" />
                        Ministrar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
