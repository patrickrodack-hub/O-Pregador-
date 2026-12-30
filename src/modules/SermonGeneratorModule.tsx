import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Database,
  Edit3,
  GraduationCap,
  Library,
  Loader2,
  Printer,
  Save,
  ScrollText,
  Sparkles,
  Timer,
  WifiOff,
} from 'lucide-react';
import { RichBiblicalText, VerseRefButton, VerseRefList } from '../components/VerseRefButton';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  CommentaryEntry,
  DOCTRINE_CATEGORIES,
  DoctrineCategory,
  DoctrineStudy,
  EbdClassLevel,
  EbdLesson,
  GeneratedMaterialKind,
  KnowledgeModule,
  SERMON_THEMES,
  SermonCollection,
  SermonOutline,
  SermonTheme,
} from '../types';
import {
  buildEbdPrintDoc,
  buildSermonPrintDoc,
  buildStudyPrintDoc,
  PrintableDocument,
} from '../utils/printEngine';
import { parseJsonResponseSafe } from '../utils/safeApiResponse';
import {
  buildUnifiedOfflineContext,
  GenerationRequestParams,
  synthesizeOfflineEbdLesson,
  synthesizeOfflineSermon,
  synthesizeOfflineStudy,
} from '../utils/offlineGenerator';

export interface GeneratorModuleSeed {
  moduleId: string;
  moduleTitle: string;
  sectionTitle: string;
  verseRef: string;
  excerpt: string;
}

interface SermonGeneratorModuleProps {
  sermons: SermonOutline[];
  studies: DoctrineStudy[];
  collections: SermonCollection[];
  offlineCommentaries: CommentaryEntry[];
  knowledgeModules: KnowledgeModule[];
  offlineBibleVersesCount: number;
  onSaveSermon: (sermon: SermonOutline) => void;
  onSaveStudy: (study: DoctrineStudy) => void;
  onSaveEbdLesson: (lesson: EbdLesson) => void;
  onOpenSermon: (sermon: SermonOutline) => void;
  onOpenStudy: (study: DoctrineStudy) => void;
  onOpenEbdLesson: (lesson: EbdLesson) => void;
  onEditSermon: (sermon: SermonOutline) => void;
  onOpenPersonalGenerated: () => void;
  onOpenOfflineBase: () => void;
  onStartTimer: (minutes: number, title: string) => void;
  onOpenVerse: (reference: string) => void;
  onPrintDocument: (doc: PrintableDocument) => void;
  onNotify: (msg: string) => void;
  seedVerse?: { ref: string; text: string } | null;
  onClearSeedVerse?: () => void;
  seedModule?: GeneratorModuleSeed | null;
  onClearSeedModule?: () => void;
}

type GeneratedOutput =
  | { kind: 'sermon'; data: SermonOutline }
  | { kind: 'study'; data: DoctrineStudy }
  | { kind: 'ebd'; data: EbdLesson };

const OCCASIONS = [
  'Culto de Ensino / Doutrina',
  'Culto de Adoração e Família',
  'Culto Evangelístico',
  'Culto de Santa Ceia',
  'Culto de Jovens',
  'Reunião de Obreiros e Liderança',
  'Culto de Avivamento e Oração',
  'Culto de Missões',
  'Ministração Infantil',
];

const EBD_LEVELS: EbdClassLevel[] = ['Adultos', 'Jovens', 'Adolescentes', 'Crianças', 'Obreiros'];

export const SermonGeneratorModule: React.FC<SermonGeneratorModuleProps> = ({
  sermons,
  studies,
  collections,
  offlineCommentaries,
  knowledgeModules,
  offlineBibleVersesCount,
  onSaveSermon,
  onSaveStudy,
  onSaveEbdLesson,
  onOpenSermon,
  onOpenStudy,
  onOpenEbdLesson,
  onEditSermon,
  onOpenPersonalGenerated,
  onOpenOfflineBase,
  onStartTimer,
  onOpenVerse,
  onPrintDocument,
  onNotify,
  seedVerse,
  onClearSeedVerse,
  seedModule,
  onClearSeedModule,
}) => {
  const isOnline = useOnlineStatus();

  const [materialKind, setMaterialKind] = useState<GeneratedMaterialKind>('sermon');
  const [generationMode, setGenerationMode] = useState<'smart' | 'offline'>(
    isOnline ? 'smart' : 'offline'
  );
  const [selectedTheme, setSelectedTheme] = useState<SermonTheme>('Fé');
  const [customSubtheme, setCustomSubtheme] = useState('');
  const [verseInput, setVerseInput] = useState('');
  const [occasion, setOccasion] = useState(OCCASIONS[0]);
  const [doctrineCategory, setDoctrineCategory] = useState<DoctrineCategory>('Doutrina da Salvação');
  const [ebdClassLevel, setEbdClassLevel] = useState<EbdClassLevel>('Adultos');
  const [durationMinutes, setDurationMinutes] = useState(40);
  const [pastorNotes, setPastorNotes] = useState('');
  const [selectedModuleIds, setSelectedModuleIds] = useState<string[]>([]);
  const [targetCollectionId, setTargetCollectionId] = useState<string>(
    collections.find((c) => c.id === 'col-geradas')?.id ?? collections[0]?.id ?? ''
  );

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generated, setGenerated] = useState<GeneratedOutput | null>(null);
  const [generatedOfflineMode, setGeneratedOfflineMode] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [matchedSourcesCount, setMatchedSourcesCount] = useState(0);
  const [usedSourceLabels, setUsedSourceLabels] = useState<string[]>([]);

  useEffect(() => {
    if (seedVerse) {
      setVerseInput(seedVerse.ref);
      setPastorNotes((prev) =>
        prev ? prev : `Desenvolver o material a partir de ${seedVerse.ref}: "${seedVerse.text}"`
      );
      onClearSeedVerse?.();
    }
  }, [seedVerse, onClearSeedVerse]);

  useEffect(() => {
    if (seedModule) {
      setSelectedModuleIds([seedModule.moduleId]);
      if (seedModule.verseRef) setVerseInput(seedModule.verseRef);
      setCustomSubtheme(seedModule.sectionTitle);
      setPastorNotes(
        `Utilizar como base expositiva o módulo "${seedModule.moduleTitle}" — ${seedModule.sectionTitle}.`
      );
      onClearSeedModule?.();
    }
  }, [seedModule, onClearSeedModule]);

  const toggleModuleSelection = (id: string) => {
    setSelectedModuleIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const combinedTheme = customSubtheme.trim()
      ? `${selectedTheme} — ${customSubtheme.trim()}`
      : selectedTheme;

    if (!combinedTheme && !verseInput.trim()) {
      setError('Informe um tema ou versículo bíblico para gerar o material.');
      return;
    }

    setGenerating(true);
    setError(null);
    setSavedFlag(false);

    const requestParams: GenerationRequestParams = {
      theme: selectedTheme,
      subtheme: customSubtheme.trim(),
      verse: verseInput.trim(),
      occasion,
      durationMinutes,
      pastorNotes: pastorNotes.trim(),
      doctrineCategory,
      ebdClassLevel,
      selectedModuleIds,
      sermons,
      studies,
      offlineCommentaries,
      knowledgeModules,
    };

    try {
      const ctx = await buildUnifiedOfflineContext(requestParams);
      setMatchedSourcesCount(ctx.matchedSourcesCount);
      setUsedSourceLabels(ctx.sourceLabels);

      const useOfflineEngine = generationMode === 'offline' || !isOnline;

      if (useOfflineEngine) {
        if (materialKind === 'study') {
          setGenerated({ kind: 'study', data: synthesizeOfflineStudy(requestParams, ctx) });
        } else if (materialKind === 'ebd') {
          setGenerated({ kind: 'ebd', data: synthesizeOfflineEbdLesson(requestParams, ctx) });
        } else {
          setGenerated({
            kind: 'sermon',
            data: synthesizeOfflineSermon(requestParams, ctx, targetCollectionId),
          });
        }
        setGeneratedOfflineMode(true);
        onNotify('Material gerado 100% offline usando sua base local de dados.');
        return;
      }

      // Online grounded generation with automatic fallback option
      const response = await fetch('/api/generate-material', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          materialType: materialKind,
          theme: combinedTheme,
          verse: verseInput.trim(),
          occasion,
          doctrineCategory,
          classLevel: ebdClassLevel,
          durationMinutes,
          pastorNotes: pastorNotes.trim(),
          libraryContext: ctx.promptContext,
        }),
      });

      const data = await parseJsonResponseSafe<{
        error?: string;
        study?: DoctrineStudy;
        lesson?: EbdLesson;
        sermon?: SermonOutline;
      }>(response, 'Erro ao gerar material online.');
      if (!response.ok) {
        throw new Error(data.error || 'Erro ao gerar material online.');
      }

      const today = new Date().toISOString().slice(0, 10);
      if (materialKind === 'study' && data.study) {
        const nextStudy: DoctrineStudy = {
          ...data.study,
          id: `gen-study-${Date.now()}`,
          isCustom: true,
          sourceType: 'generated',
          updatedAt: today,
        };
        setGenerated({ kind: 'study', data: nextStudy });
      } else if (materialKind === 'ebd' && data.lesson) {
        const nextLesson: EbdLesson = {
          ...data.lesson,
          id: `gen-ebd-${Date.now()}`,
          isCustom: true,
          sourceType: 'generated',
          updatedAt: today,
        };
        setGenerated({ kind: 'ebd', data: nextLesson });
      } else if (data.sermon) {
        const nextSermon: SermonOutline = {
          ...data.sermon,
          id: `gen-serm-${Date.now()}`,
          isCustom: true,
          sourceType: 'generated',
          collectionId: targetCollectionId || undefined,
          updatedAt: today,
        };
        setGenerated({ kind: 'sermon', data: nextSermon });
      }
      setGeneratedOfflineMode(false);
      onNotify('Material estruturado com apoio da sua base offline e módulos importados.');
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? `${err.message} Você também pode alternar para o modo "100% Offline (Base Local)" acima.`
          : 'Não foi possível conectar ao servidor. Use o modo "100% Offline (Base Local)".'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveGenerated = (openAfter = false, startPulpitTimer = false, editAfter = false) => {
    if (!generated) return;

    if (generated.kind === 'sermon') {
      const toSave: SermonOutline = {
        ...generated.data,
        collectionId: targetCollectionId || undefined,
        isCustom: true,
        sourceType: 'generated',
      };
      onSaveSermon(toSave);
      setSavedFlag(true);
      onNotify('Ministração salva 100% offline em "Ministrações Geradas".');
      if (startPulpitTimer) onStartTimer(toSave.estimatedMinutes, toSave.title);
      if (editAfter) {
        onEditSermon(toSave);
      } else if (openAfter) {
        onOpenSermon(toSave);
      }
    } else if (generated.kind === 'study') {
      const toSave: DoctrineStudy = {
        ...generated.data,
        isCustom: true,
        sourceType: 'generated',
      };
      onSaveStudy(toSave);
      setSavedFlag(true);
      onNotify('Estudo Doutrinário salvo 100% offline em "Estudos Doutrinários" e na Área do Ministro.');
      if (openAfter) onOpenStudy(toSave);
    } else {
      const toSave: EbdLesson = {
        ...generated.data,
        isCustom: true,
        sourceType: 'generated',
      };
      onSaveEbdLesson(toSave);
      setSavedFlag(true);
      onNotify('Aula de EBD salva 100% offline em "Escola Bíblica (EBD)" e na Área do Ministro.');
      if (startPulpitTimer) onStartTimer(toSave.durationMinutes, toSave.title);
      if (openAfter) onOpenEbdLesson(toSave);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
        <div>
          <h1 className="text-3xl font-semibold text-stone-900 dark:text-stone-100">
            Gerador Ministerial (Pregações, Estudos &amp; EBD)
          </h1>
          <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
            Gere ministrações, estudos doutrinários ou aulas de EBD utilizando a Bíblia offline, comentários e seus PDFs importados — com salvamento garantido 100% offline.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenOfflineBase}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap shrink-0"
        >
          <Database className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359]" />
          Base Offline ({knowledgeModules.length} PDF ·{' '}
          {offlineBibleVersesCount > 0 ? 'Bíblia 100%' : 'Bíblia parcial'})
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form Column */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-5"
        >
          {/* Material Type Selector */}
          <div>
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-2">
              Tipo de Material a Gerar
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-stone-100 dark:bg-stone-800/80">
              {[
                { id: 'sermon' as const, label: 'Ministração', icon: ScrollText },
                { id: 'study' as const, label: 'Estudo', icon: Library },
                { id: 'ebd' as const, label: 'Aula EBD', icon: GraduationCap },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = materialKind === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setMaterialKind(opt.id);
                      setSavedFlag(false);
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-white dark:bg-[#1A1D22] text-stone-900 dark:text-stone-100 shadow-xs'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Engine Mode Selector (Online + Offline Base vs 100% Offline Local) */}
          <div>
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
              Motor de Geração
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-stone-100 dark:bg-stone-800/80">
              <button
                type="button"
                onClick={() => setGenerationMode('smart')}
                disabled={!isOnline}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-50 ${
                  generationMode === 'smart' && isOnline
                    ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                Online + Base Local
              </button>
              <button
                type="button"
                onClick={() => setGenerationMode('offline')}
                className={`inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  generationMode === 'offline' || !isOnline
                    ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                <WifiOff className="w-3 h-3" />
                100% Offline (Local)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
              Tema Principal
            </label>
            <select
              value={selectedTheme}
              onChange={(e) => setSelectedTheme(e.target.value as SermonTheme)}
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
            >
              {SERMON_THEMES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
              Subtema ou Assunto Específico (opcional)
            </label>
            <input
              type="text"
              value={customSubtheme}
              onChange={(e) => setCustomSubtheme(e.target.value)}
              placeholder="Ex.: Perseverança nas lutas, Graça que transforma..."
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
              Versículo ou Passagem Bíblica Base
            </label>
            <input
              type="text"
              value={verseInput}
              onChange={(e) => setVerseInput(e.target.value)}
              placeholder="Ex.: Romanos 8.28, Salmos 23.1-4 ou Atos 1.8"
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
            />
          </div>

          {/* Context-specific options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {materialKind === 'sermon' && (
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                  Ocasião / Culto
                </label>
                <select
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2.5 text-sm text-stone-900 dark:text-stone-100"
                >
                  {OCCASIONS.map((oc) => (
                    <option key={oc} value={oc}>
                      {oc}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {materialKind === 'study' && (
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                  Área Doutrinária
                </label>
                <select
                  value={doctrineCategory}
                  onChange={(e) => setDoctrineCategory(e.target.value as DoctrineCategory)}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2.5 text-sm text-stone-900 dark:text-stone-100"
                >
                  {DOCTRINE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {materialKind === 'ebd' && (
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                  Classe da EBD
                </label>
                <select
                  value={ebdClassLevel}
                  onChange={(e) => setEbdClassLevel(e.target.value as EbdClassLevel)}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2.5 text-sm text-stone-900 dark:text-stone-100"
                >
                  {EBD_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                Tempo Estimado (min)
              </label>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2.5 text-sm font-mono tabular-nums text-stone-900 dark:text-stone-100"
              >
                {[20, 30, 35, 40, 45, 50, 60].map((m) => (
                  <option key={m} value={m}>
                    {m} minutos
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Imported PDF Modules Grounding Selector */}
          {knowledgeModules.length > 0 && (
            <div className="space-y-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FAF8F5] dark:bg-[#121417] p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-stone-700 dark:text-stone-300">
                  Módulos PDF como Fonte de Dados
                </span>
                {selectedModuleIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedModuleIds([])}
                    className="text-[#1E3A5F] dark:text-[#D4A359] hover:underline"
                  >
                    Usar todos
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {knowledgeModules.map((mod) => {
                  const selected = selectedModuleIds.includes(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => toggleModuleSelection(mod.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors truncate max-w-full ${
                        selected
                          ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                          : 'bg-white dark:bg-[#1A1D22] border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      {mod.title}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                {selectedModuleIds.length === 0
                  ? 'Usando automaticamente toda a base offline (Bíblia + Comentários + todos os módulos PDF).'
                  : `Priorizando ${selectedModuleIds.length} módulo(s) PDF selecionado(s) + Bíblia offline.`}
              </p>
            </div>
          )}

          {materialKind === 'sermon' && (
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                Coletânea ao Salvar Offline
              </label>
              <select
                value={targetCollectionId}
                onChange={(e) => setTargetCollectionId(e.target.value)}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              >
                <option value="">Sem coletânea (apenas Biblioteca)</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
              Ênfase Pastoral ou Observações (opcional)
            </label>
            <textarea
              rows={3}
              value={pastorNotes}
              onChange={(e) => setPastorNotes(e.target.value)}
              placeholder="Ex.: Enfatizar consolo para famílias, incluir aplicação para jovens..."
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-800 dark:text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={generating}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-5 py-3 text-sm font-medium text-white dark:text-[#121417] hover:opacity-90 disabled:opacity-60 transition-opacity"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Estruturando material...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                {materialKind === 'study'
                  ? 'Gerar Estudo Doutrinário'
                  : materialKind === 'ebd'
                    ? 'Gerar Aula de EBD'
                    : 'Gerar Ministração Completa'}
              </>
            )}
          </button>
        </form>

        {/* Preview Column */}
        <div className="lg:col-span-7">
          {!generated && !generating && (
            <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-8 sm:p-10 space-y-4">
              <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100">
                Base Integrada para Pregações, Estudos e EBD
              </h2>
              <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                O gerador consulta automaticamente sua Bíblia completa offline, comentários bíblicos, esboços existentes e todos os módulos gerados a partir de seus PDFs importados.
              </p>
              <dl className="divide-y divide-stone-100 dark:divide-stone-800 text-xs sm:text-sm pt-2">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="font-medium text-stone-800 dark:text-stone-200">Tipos suportados</dt>
                  <dd className="text-stone-500 dark:text-stone-400 text-right">
                    Ministração / Pregação, Estudo Doutrinário e Plano de Aula EBD
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="font-medium text-stone-800 dark:text-stone-200">Funciona sem internet</dt>
                  <dd className="text-stone-500 dark:text-stone-400 text-right">
                    Selecione &ldquo;100% Offline (Local)&rdquo; para sintetizar direto da base local
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="font-medium text-stone-800 dark:text-stone-200">Salvamento Offline</dt>
                  <dd className="text-stone-500 dark:text-stone-400 text-right">
                    Salve no dispositivo para abrir, editar, pregar no púlpito ou gerar PDF
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {generating && (
            <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-12 flex flex-col items-center justify-center text-center gap-4">
              <Loader2 className="w-8 h-8 animate-spin text-[#1E3A5F] dark:text-[#D4A359]" />
              <div>
                <p className="text-base font-semibold text-stone-900 dark:text-stone-100">
                  Consultando base offline e estruturando conteúdo...
                </p>
                <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                  Integrando referências da Bíblia, comentários expositivos e módulos PDF importados.
                </p>
              </div>
            </div>
          )}

          {generated && !generating && (
            <article className="print-content rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 sm:p-8 space-y-6">
              {/* Action Bar */}
              <div className="no-print space-y-3 pb-4 border-b border-stone-200 dark:border-stone-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                    {generatedOfflineMode ? 'Gerado 100% offline' : 'Gerado com apoio da base local'} ·{' '}
                    {matchedSourcesCount} fonte(s) consultada(s)
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSaveGenerated(false, false, false)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3.5 py-2 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
                    >
                      {savedFlag ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
                      {savedFlag ? 'Salvo Offline' : 'Salvar Offline'}
                    </button>

                    {generated.kind === 'sermon' && (
                      <button
                        type="button"
                        onClick={() => handleSaveGenerated(false, false, true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Salvar e Editar
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        handleSaveGenerated(true, generated.kind !== 'study', false)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                    >
                      {generated.kind === 'study' ? (
                        <>
                          <BookOpen className="w-3.5 h-3.5" />
                          Salvar e Ler
                        </>
                      ) : (
                        <>
                          <Timer className="w-3.5 h-3.5" />
                          Salvar e Ministrar
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (generated.kind === 'sermon') {
                          onPrintDocument(buildSermonPrintDoc(generated.data));
                        } else if (generated.kind === 'study') {
                          onPrintDocument(buildStudyPrintDoc(generated.data));
                        } else {
                          onPrintDocument(buildEbdPrintDoc(generated.data));
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Imprimir / PDF
                    </button>
                  </div>
                </div>

                {usedSourceLabels.length > 0 && (
                  <div className="text-[11px] text-stone-500 dark:text-stone-400">
                    Fontes integradas: {usedSourceLabels.join(' · ')}
                  </div>
                )}

                {savedFlag && (
                  <div className="rounded-lg border border-stone-200 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#121417] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-stone-700 dark:text-stone-300">
                      Material salvo 100% offline na <strong>Área do Ministro</strong> para consulta, edição e PDF sem internet.
                    </span>
                    <button
                      type="button"
                      onClick={onOpenPersonalGenerated}
                      className="inline-flex items-center gap-1 font-semibold text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap shrink-0"
                    >
                      Abrir Materiais Salvos
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* SERMON PREVIEW */}
              {generated.kind === 'sermon' && (
                <>
                  <header className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                      <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359]">
                        Ministração · {generated.data.theme}
                      </span>
                      <span aria-hidden="true">·</span>
                      <VerseRefButton reference={generated.data.baseText} onOpenVerse={onOpenVerse} />
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" />
                        {generated.data.estimatedMinutes} min
                      </span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100 leading-tight">
                      {generated.data.title}
                    </h2>
                  </header>

                  <blockquote className="py-4 border-y border-stone-200 dark:border-stone-800">
                    <p className="font-editorial italic text-lg text-stone-800 dark:text-stone-200 leading-relaxed">
                      “{generated.data.keyVerse}”
                    </p>
                    <footer className="mt-2 text-xs text-stone-500 dark:text-stone-400">
                      Versículo-chave:{' '}
                      <VerseRefButton reference={generated.data.keyVerseRef} onOpenVerse={onOpenVerse} />
                    </footer>
                  </blockquote>

                  <section className="space-y-2">
                    <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                      Introdução
                    </h3>
                    <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                      <RichBiblicalText text={generated.data.introduction} onOpenVerse={onOpenVerse} />
                    </p>
                  </section>

                  <section className="space-y-4">
                    <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                      Desenvolvimento dos Tópicos
                    </h3>
                    {generated.data.topics.map((topic, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FAF8F5] dark:bg-[#121417] p-4 space-y-2.5"
                      >
                        <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                          {topic.title}
                        </h4>
                        <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                          <RichBiblicalText text={topic.content} onOpenVerse={onOpenVerse} />
                        </p>
                        {topic.subpoints.length > 0 && (
                          <ul className="list-disc pl-5 space-y-1 text-sm text-stone-700 dark:text-stone-300">
                            {topic.subpoints.map((sp, spIdx) => (
                              <li key={spIdx}>
                                <RichBiblicalText text={sp} onOpenVerse={onOpenVerse} />
                              </li>
                            ))}
                          </ul>
                        )}
                        {topic.verses.length > 0 && (
                          <VerseRefList
                            label="Referências:"
                            references={topic.verses}
                            onOpenVerse={onOpenVerse}
                            className="pt-1"
                          />
                        )}
                      </div>
                    ))}
                  </section>

                  <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F4F0E8]/70 dark:bg-[#16191E] p-4 space-y-1.5">
                    <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                      Aplicação Prática
                    </h3>
                    <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                      <RichBiblicalText text={generated.data.practicalApplication} onOpenVerse={onOpenVerse} />
                    </p>
                  </section>

                  <section className="space-y-1.5">
                    <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                      Conclusão
                    </h3>
                    <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                      <RichBiblicalText text={generated.data.conclusion} onOpenVerse={onOpenVerse} />
                    </p>
                  </section>

                  <footer className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-3 text-xs">
                    <VerseRefList
                      label="Referências utilizadas:"
                      references={generated.data.biblicalReferences}
                      onOpenVerse={onOpenVerse}
                    />
                    {generated.data.supportCommentary && (
                      <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
                        <strong className="text-stone-800 dark:text-stone-200">Comentário de apoio:</strong>{' '}
                        <RichBiblicalText text={generated.data.supportCommentary} onOpenVerse={onOpenVerse} />
                      </p>
                    )}
                  </footer>
                </>
              )}

              {/* DOCTRINE STUDY PREVIEW */}
              {generated.kind === 'study' && (
                <>
                  <header className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                      <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359]">
                        Estudo Doutrinário · {generated.data.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{generated.data.estimatedReadMinutes} min leitura</span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100 leading-tight">
                      {generated.data.title}
                    </h2>
                    <p className="text-sm text-stone-600 dark:text-stone-400">
                      <strong>Objetivo:</strong> {generated.data.objective}
                    </p>
                  </header>

                  <blockquote className="py-4 border-y border-stone-200 dark:border-stone-800">
                    <p className="font-editorial italic text-lg text-stone-800 dark:text-stone-200">
                      “{generated.data.goldenText}”
                    </p>
                    <footer className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
                      Texto Áureo:{' '}
                      <VerseRefButton reference={generated.data.goldenTextRef} onOpenVerse={onOpenVerse} />
                    </footer>
                  </blockquote>

                  <div className="space-y-4">
                    {generated.data.sections.map((sec, idx) => (
                      <section
                        key={idx}
                        className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FAF8F5] dark:bg-[#121417] p-4 space-y-2"
                      >
                        <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                          {sec.heading}
                        </h3>
                        <p className="text-sm text-stone-700 dark:text-stone-300 whitespace-pre-line leading-relaxed">
                          <RichBiblicalText text={sec.body} onOpenVerse={onOpenVerse} />
                        </p>
                        {sec.scriptures.length > 0 && (
                          <VerseRefList references={sec.scriptures} onOpenVerse={onOpenVerse} />
                        )}
                      </section>
                    ))}
                  </div>

                  {generated.data.keyTerms.length > 0 && (
                    <section className="space-y-2">
                      <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        Termos-Chave
                      </h3>
                      <dl className="divide-y divide-stone-100 dark:divide-stone-800 text-sm">
                        {generated.data.keyTerms.map((kt, idx) => (
                          <div key={idx} className="py-2">
                            <dt className="font-semibold text-stone-900 dark:text-stone-100">{kt.term}</dt>
                            <dd className="text-stone-600 dark:text-stone-400">{kt.definition}</dd>
                          </div>
                        ))}
                      </dl>
                    </section>
                  )}

                  {generated.data.reviewQuestions.length > 0 && (
                    <section className="space-y-2">
                      <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        Perguntas para Revisão e Debate
                      </h3>
                      <ol className="list-decimal pl-5 space-y-1.5 text-sm text-stone-700 dark:text-stone-300">
                        {generated.data.reviewQuestions.map((q, idx) => (
                          <li key={idx}>{q}</li>
                        ))}
                      </ol>
                    </section>
                  )}
                </>
              )}

              {/* EBD LESSON PREVIEW */}
              {generated.kind === 'ebd' && (
                <>
                  <header className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                      <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359]">
                        Aula de EBD · Classe {generated.data.classLevel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{generated.data.durationMinutes} min</span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-100 leading-tight">
                      {generated.data.title}
                    </h2>
                    <p className="text-sm text-stone-700 dark:text-stone-300">
                      <strong>Verdade Prática:</strong> {generated.data.practicalTruth}
                    </p>
                  </header>

                  <blockquote className="py-4 border-y border-stone-200 dark:border-stone-800">
                    <p className="font-editorial italic text-lg text-stone-800 dark:text-stone-200">
                      “{generated.data.goldenText}”
                    </p>
                    <footer className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
                      Texto Áureo:{' '}
                      <VerseRefButton reference={generated.data.goldenTextRef} onOpenVerse={onOpenVerse} />
                    </footer>
                  </blockquote>

                  <section className="space-y-3">
                    <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                      Roteiro Cronometrado da Aula
                    </h3>
                    {generated.data.teachingScript.map((st, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#FAF8F5] dark:bg-[#121417] p-4 space-y-2"
                      >
                        <div className="flex items-center justify-between text-sm font-semibold text-stone-900 dark:text-stone-100">
                          <span>{st.stage}</span>
                          <span className="font-mono text-xs tabular-nums text-[#1E3A5F] dark:text-[#D4A359]">
                            {st.minutes} min
                          </span>
                        </div>
                        <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                          <RichBiblicalText text={st.guidance} onOpenVerse={onOpenVerse} />
                        </p>
                        <ul className="list-disc pl-5 space-y-1 text-xs text-stone-600 dark:text-stone-400">
                          {st.points.map((pt, pIdx) => (
                            <li key={pIdx}>{pt}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                      Questionário com Gabarito Bíblico
                    </h3>
                    <div className="space-y-2.5">
                      {generated.data.questionnaire.map((q, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-stone-200 dark:border-stone-800 p-3.5 text-sm space-y-1"
                        >
                          <div className="font-semibold text-stone-900 dark:text-stone-100">
                            {idx + 1}. {q.question}
                          </div>
                          <div className="text-stone-600 dark:text-stone-400">
                            <strong>Resposta:</strong> {q.answer} (
                            <VerseRefButton reference={q.reference} onOpenVerse={onOpenVerse} />)
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              )}
            </article>
          )}
        </div>
      </div>
    </div>
  );
};
