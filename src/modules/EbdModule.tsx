import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  GraduationCap,
  Heart,
  HelpCircle,
  Layers,
  Lightbulb,
  Loader2,
  Plus,
  Presentation,
  Printer,
  Search,
  Share2,
  Sparkles,
  Timer,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { EbdSlideDeckModal } from '../components/EbdSlideDeckModal';
import { RichBiblicalText, VerseRefButton, VerseRefList } from '../components/VerseRefButton';
import { EbdClassLevel, EbdLesson, EbdSlide, FontSizeScale, PersonalNote } from '../types';
import {
  buildDefaultSlidesForLesson,
  EBD_ARTWORK_LIBRARY,
  resolveArtworkUrlByKeyOrLesson,
} from '../utils/ebdSlidesBuilder';
import { buildEbdPrintDoc, PrintableDocument } from '../utils/printEngine';
import { parseJsonResponseSafe } from '../utils/safeApiResponse';

interface EbdModuleProps {
  lessons: EbdLesson[];
  selectedId: string | null;
  onSelect: (lesson: EbdLesson | null) => void;
  onSaveLesson: (lesson: EbdLesson) => void;
  onDeleteLesson: (id: string) => void;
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
  onPrintDocument: (doc: PrintableDocument) => void;
}

const CLASS_LEVELS: EbdClassLevel[] = [
  'Adultos',
  'Jovens',
  'Adolescentes',
  'Crianças',
  'Obreiros',
];

type MagazineTab = 'revista' | 'leitura' | 'subsidios' | 'roteiro' | 'revisao';

const DAILY_CHECK_STORAGE_KEY = 'pulpito_palavra_ebd_daily_checks_v1';

const FONT_BODY_CLASS: Record<FontSizeScale, string> = {
  sm: 'text-sm leading-relaxed',
  md: 'text-base leading-relaxed',
  lg: 'text-lg leading-loose',
  xl: 'text-xl leading-loose',
};

function loadDailyChecks(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(DAILY_CHECK_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export const EbdModule: React.FC<EbdModuleProps> = ({
  lessons,
  selectedId,
  onSelect,
  onSaveLesson,
  onDeleteLesson,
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
  onPrintDocument,
}) => {
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState<string>('Todas');
  const [activeTab, setActiveTab] = useState<MagazineTab>('revista');
  const [revealedAnswers, setRevealedAnswers] = useState<Record<number, boolean>>({});
  const [dailyChecks, setDailyChecks] = useState<Record<string, boolean>>(loadDailyChecks);

  // Slide Deck Modal State
  const [slideModalLesson, setSlideModalLesson] = useState<EbdLesson | null>(null);
  const [slideModalMode, setSlideModalMode] = useState<'present' | 'edit'>('present');
  const [slideModalInitialIndex, setSlideModalInitialIndex] = useState(0);

  // Quick AI Magazine Lesson Generator Modal
  const [showAiModal, setShowAiModal] = useState(false);
  const [aiTheme, setAiTheme] = useState('');
  const [aiVerse, setAiVerse] = useState('');
  const [aiClassLevel, setAiClassLevel] = useState<EbdClassLevel>('Adultos');
  const [aiDuration, setAiDuration] = useState(50);
  const [aiNotes, setAiNotes] = useState('');
  const [isGeneratingLesson, setIsGeneratingLesson] = useState(false);

  // Manual Editor View
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<EbdLesson | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const selected = useMemo(
    () => lessons.find((l) => l.id === selectedId) ?? null,
    [lessons, selectedId]
  );

  useEffect(() => {
    setActiveTab('revista');
    setRevealedAnswers({});
  }, [selectedId]);

  useEffect(() => {
    try {
      localStorage.setItem(DAILY_CHECK_STORAGE_KEY, JSON.stringify(dailyChecks));
    } catch {
      // Ignore storage errors
    }
  }, [dailyChecks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lessons.filter((l) => {
      if (classFilter !== 'Todas' && l.classLevel !== classFilter) return false;
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) ||
        l.quarterTitle.toLowerCase().includes(q) ||
        l.goldenText.toLowerCase().includes(q) ||
        l.goldenTextRef.toLowerCase().includes(q) ||
        l.practicalTruth.toLowerCase().includes(q) ||
        (l.introduction ?? '').toLowerCase().includes(q)
      );
    });
  }, [lessons, search, classFilter]);

  const toggleDailyCheck = (lessonId: string, day: string) => {
    const key = `${lessonId}::${day}`;
    setDailyChecks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const openSlidesForLesson = (
    lesson: EbdLesson,
    mode: 'present' | 'edit' = 'present',
    startIndex = 0
  ) => {
    setSlideModalMode(mode);
    setSlideModalInitialIndex(startIndex);
    setSlideModalLesson(lesson);
  };

  const handleSaveSlidesForLesson = (lesson: EbdLesson, nextSlides: EbdSlide[]) => {
    const updated: EbdLesson = {
      ...lesson,
      slides: nextSlides,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSaveLesson(updated);
    setSlideModalLesson(updated);
  };

  const handleGenerateAiLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTheme.trim() && !aiVerse.trim()) {
      onNotify('Informe o tema ou a referência bíblica da lição.');
      return;
    }
    setIsGeneratingLesson(true);
    try {
      const resp = await fetch('/api/generate-material', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          materialType: 'ebd',
          theme: aiTheme.trim(),
          verse: aiVerse.trim(),
          classLevel: aiClassLevel,
          durationMinutes: aiDuration,
          pastorNotes: aiNotes.trim(),
        }),
      });
      const data = await parseJsonResponseSafe<{ error?: string; lesson?: EbdLesson }>(
        resp,
        'Não foi possível gerar a lição online.'
      );
      if (!resp.ok || !data.lesson) {
        throw new Error(data.error || 'Não foi possível gerar a lição online.');
      }
      const nextNumber = lessons.length + 1;
      const raw = data.lesson as EbdLesson;
      const coverImage = resolveArtworkUrlByKeyOrLesson(undefined, raw);
      const created: EbdLesson = {
        ...raw,
        id: `ebd-ai-${Date.now()}`,
        lessonNumber: raw.lessonNumber || nextNumber,
        coverImage,
        editionTag: raw.editionTag || `Revista Interativa · ${aiClassLevel} · Modelo CPAD`,
        commentaryTopics: Array.isArray(raw.commentaryTopics)
          ? raw.commentaryTopics.map((t, idx) => ({
              ...t,
              imageUrl: EBD_ARTWORK_LIBRARY[(idx + 1) % EBD_ARTWORK_LIBRARY.length].url,
            }))
          : undefined,
        isCustom: true,
        sourceType: 'generated',
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      onSaveLesson(created);
      onSelect(created);
      setShowAiModal(false);
      setAiTheme('');
      setAiVerse('');
      setAiNotes('');
      onNotify('Nova lição da Revista EBD (Modelo CPAD) gerada e salva offline!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha de conexão.';
      onNotify(msg);
    } finally {
      setIsGeneratingLesson(false);
    }
  };

  const startNewLesson = () => {
    setDraft({
      id: `ebd-custom-${Date.now()}`,
      quarterTitle: 'Série Trimestral da Igreja Local',
      editionTag: 'Revista Interativa · Autoral · Modelo CPAD',
      lessonNumber: lessons.length + 1,
      title: '',
      classLevel: 'Adultos',
      coverImage: '/assets/ebd/scriptures_light.jpg',
      goldenText: '',
      goldenTextRef: '',
      practicalTruth: '',
      classReadingRef: '',
      classReadingVerses: [{ ref: '', text: '' }],
      dailyReadings: [
        { day: 'Segunda', ref: '', theme: '' },
        { day: 'Terça', ref: '', theme: '' },
        { day: 'Quarta', ref: '', theme: '' },
        { day: 'Quinta', ref: '', theme: '' },
        { day: 'Sexta', ref: '', theme: '' },
        { day: 'Sábado', ref: '', theme: '' },
      ],
      objectives: ['Compreender o ensino central do texto bíblico.', 'Aplicar a lição à vida cristã semanal.'],
      introduction: '',
      commentaryTopics: [
        {
          numeral: 'I',
          title: 'Primeiro Tópico Expositivo',
          synopsis: '',
          teacherTip: '',
          imageUrl: '/assets/ebd/scriptures_light.jpg',
          subtopics: [{ number: '1', title: '', content: '', references: [] }],
        },
        {
          numeral: 'II',
          title: 'Segundo Tópico Expositivo',
          synopsis: '',
          teacherTip: '',
          imageUrl: '/assets/ebd/church_fellowship.jpg',
          subtopics: [{ number: '1', title: '', content: '', references: [] }],
        },
        {
          numeral: 'III',
          title: 'Terceiro Tópico Expositivo',
          synopsis: '',
          teacherTip: '',
          imageUrl: '/assets/ebd/pentecost_spirit.jpg',
          subtopics: [{ number: '1', title: '', content: '', references: [] }],
        },
      ],
      conclusion: '',
      theologicalSubsidy: {
        title: 'Subsídio Teológico e Histórico',
        content: '',
        sourceNote: 'Notas autorais de apoio ao professor da EBD.',
      },
      glossaryTerms: [{ term: '', original: '', meaning: '' }],
      classroomDynamic: {
        title: 'Dinâmica de Fixação em Grupo',
        durationMinutes: 8,
        objective: '',
        materials: ['Quadro branco e caneta'],
        steps: [''],
        reflectionQuestion: '',
      },
      durationMinutes: 50,
      teachingScript: [
        { stage: 'Abertura e Leitura em Classe', minutes: 8, guidance: '', points: [''] },
        { stage: 'Exposição dos Tópicos I, II e III', minutes: 30, guidance: '', points: [''] },
        { stage: 'Dinâmica, Revisão e Oração Final', minutes: 12, guidance: '', points: [''] },
      ],
      questionnaire: [{ question: '', answer: '', reference: '' }],
      practicalApplications: [''],
      biblicalReferences: [],
      complementaryMaterial: {
        summary: '',
        recommendedReading: ['Bíblia de Estudo Obreiro Aprovado (CPAD)'],
        visualTip: '',
      },
      isCustom: true,
      sourceType: 'manual',
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setIsEditing(true);
  };

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (!draft.title.trim()) {
      onNotify('Informe o título da aula da EBD.');
      return;
    }
    const cleanTopics = (draft.commentaryTopics ?? [])
      .filter((t) => t.title.trim())
      .map((t) => ({
        ...t,
        subtopics: t.subtopics.filter((st) => st.title.trim() || st.content.trim()),
      }))
      .filter((t) => t.subtopics.length > 0 || t.synopsis.trim());

    const clean: EbdLesson = {
      ...draft,
      classReadingVerses: (draft.classReadingVerses ?? []).filter((v) => v.ref.trim() && v.text.trim()),
      dailyReadings: draft.dailyReadings.filter((d) => d.ref.trim() || d.theme.trim()),
      objectives: draft.objectives.filter((o) => o.trim()),
      commentaryTopics: cleanTopics.length > 0 ? cleanTopics : undefined,
      theologicalSubsidy:
        draft.theologicalSubsidy?.content.trim()
          ? draft.theologicalSubsidy
          : undefined,
      glossaryTerms: (draft.glossaryTerms ?? []).filter((g) => g.term.trim() && g.meaning.trim()),
      classroomDynamic:
        draft.classroomDynamic?.objective.trim() || draft.classroomDynamic?.reflectionQuestion.trim()
          ? {
              ...draft.classroomDynamic,
              steps: draft.classroomDynamic.steps.filter((s) => s.trim()),
            }
          : undefined,
      teachingScript: draft.teachingScript
        .filter((s) => s.stage.trim() || s.guidance.trim())
        .map((s) => ({ ...s, points: s.points.filter((p) => p.trim()) })),
      questionnaire: draft.questionnaire.filter((q) => q.question.trim()),
      practicalApplications: draft.practicalApplications.filter((a) => a.trim()),
      biblicalReferences: draft.biblicalReferences.filter((r) => r.trim()),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    onSaveLesson(clean);
    onSelect(clean);
    setIsEditing(false);
    setDraft(null);
    onNotify('Lição da EBD salva offline com sucesso.');
  };

  const handleShareLesson = async (lesson: EbdLesson) => {
    const text = [
      `REVISTA EBD (${lesson.classLevel}) — Lição ${lesson.lessonNumber}: ${lesson.title}`,
      lesson.quarterTitle,
      `Texto Áureo (${lesson.goldenTextRef}): “${lesson.goldenText}”`,
      `Verdade Prática: ${lesson.practicalTruth}`,
      lesson.commentaryTopics?.length
        ? `\nTópicos:\n${lesson.commentaryTopics.map((t) => `${t.numeral}. ${t.title}`).join('\n')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');
    try {
      if (navigator.share) {
        await navigator.share({ title: lesson.title, text });
      } else {
        await navigator.clipboard.writeText(text);
        onNotify('Resumo da lição da EBD copiado.');
      }
    } catch {
      onNotify('Compartilhamento cancelado.');
    }
  };

  // ============================================================
  // VIEW 1: MANUAL LESSON EDITOR
  // ============================================================
  if (isEditing && draft) {
    return (
      <form onSubmit={handleSaveDraft} className="max-w-4xl mx-auto space-y-6 pb-16">
        <div className="flex items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setDraft(null);
              }}
              className="inline-flex items-center gap-1.5 text-sm text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar
            </button>
            <h1 className="font-editorial text-2xl font-semibold text-stone-900 dark:text-stone-100">
              Nova Lição da Revista EBD (Modelo CPAD)
            </h1>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-5 py-2.5 text-sm font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
          >
            Salvar Lição Offline
          </button>
        </div>

        {/* Cover & Metadata */}
        <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                Título da Lição *
              </label>
              <input
                type="text"
                required
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="Ex.: O Fruto do Espírito na Vida Cotidiana"
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                Classe
              </label>
              <select
                value={draft.classLevel}
                onChange={(e) => setDraft({ ...draft, classLevel: e.target.value as EbdClassLevel })}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
              >
                {CLASS_LEVELS.map((lv) => (
                  <option key={lv} value={lv}>
                    {lv}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                Título do Trimestre / Revista
              </label>
              <input
                type="text"
                value={draft.quarterTitle}
                onChange={(e) => setDraft({ ...draft, quarterTitle: e.target.value })}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                Nº da Lição · Duração (min)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  max={52}
                  value={draft.lessonNumber}
                  onChange={(e) => setDraft({ ...draft, lessonNumber: Number(e.target.value) || 1 })}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm font-mono text-stone-900 dark:text-stone-100"
                />
                <input
                  type="number"
                  min={15}
                  max={120}
                  value={draft.durationMinutes}
                  onChange={(e) => setDraft({ ...draft, durationMinutes: Number(e.target.value) || 50 })}
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm font-mono text-stone-900 dark:text-stone-100"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-2">
              Ilustração de Capa da Lição
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {EBD_ARTWORK_LIBRARY.map((art) => (
                <button
                  key={art.key}
                  type="button"
                  onClick={() => setDraft({ ...draft, coverImage: art.url })}
                  className={`rounded-lg overflow-hidden border text-left ${
                    draft.coverImage === art.url
                      ? 'border-[#1E3A5F] dark:border-[#D4A359] ring-2 ring-[#1E3A5F]/30 dark:ring-[#D4A359]/30'
                      : 'border-stone-200 dark:border-stone-700'
                  }`}
                >
                  <img
                    src={art.url}
                    alt={art.label}
                    referrerPolicy="no-referrer"
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <div className="px-1.5 py-1 text-[10px] font-medium text-stone-700 dark:text-stone-300 truncate">
                    {art.label}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                Texto Áureo
              </label>
              <input
                type="text"
                value={draft.goldenText}
                onChange={(e) => setDraft({ ...draft, goldenText: e.target.value })}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                Referência do Texto Áureo
              </label>
              <input
                type="text"
                value={draft.goldenTextRef}
                onChange={(e) => setDraft({ ...draft, goldenTextRef: e.target.value })}
                placeholder="Ex.: Gálatas 5.22"
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
              Verdade Prática
            </label>
            <textarea
              rows={2}
              value={draft.practicalTruth}
              onChange={(e) => setDraft({ ...draft, practicalTruth: e.target.value })}
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
              Introdução da Lição
            </label>
            <textarea
              rows={3}
              value={draft.introduction ?? ''}
              onChange={(e) => setDraft({ ...draft, introduction: e.target.value })}
              placeholder="Contextualize o tema e a importância espiritual desta lição..."
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
            />
          </div>
        </section>

        {/* Commentary Topics I, II, III */}
        <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-5">
          <h2 className="font-editorial text-lg font-semibold text-stone-900 dark:text-stone-100">
            Comentário Expositivo (Tópicos I, II e III)
          </h2>
          {(draft.commentaryTopics ?? []).map((topic, tIdx) => (
            <div
              key={tIdx}
              className="rounded-lg border border-stone-200 dark:border-stone-700 p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
                <input
                  type="text"
                  value={topic.numeral}
                  onChange={(e) => {
                    const next = [...(draft.commentaryTopics ?? [])];
                    next[tIdx] = { ...topic, numeral: e.target.value };
                    setDraft({ ...draft, commentaryTopics: next });
                  }}
                  className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-1.5 text-sm font-mono font-bold text-stone-900 dark:text-stone-100"
                />
                <input
                  type="text"
                  value={topic.title}
                  onChange={(e) => {
                    const next = [...(draft.commentaryTopics ?? [])];
                    next[tIdx] = { ...topic, title: e.target.value };
                    setDraft({ ...draft, commentaryTopics: next });
                  }}
                  placeholder="Título do tópico"
                  className="sm:col-span-5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-1.5 text-sm font-medium text-stone-900 dark:text-stone-100"
                />
              </div>
              <input
                type="text"
                value={topic.synopsis}
                onChange={(e) => {
                  const next = [...(draft.commentaryTopics ?? [])];
                  next[tIdx] = { ...topic, synopsis: e.target.value };
                  setDraft({ ...draft, commentaryTopics: next });
                }}
                placeholder="Sinopse do tópico (resumo em 1 frase)"
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
              />
              {topic.subtopics.map((st, sIdx) => (
                <div key={sIdx} className="pl-3 space-y-2 border-t border-stone-100 dark:border-stone-800 pt-2">
                  <input
                    type="text"
                    value={st.title}
                    onChange={(e) => {
                      const next = [...(draft.commentaryTopics ?? [])];
                      const subs = [...topic.subtopics];
                      subs[sIdx] = { ...st, title: e.target.value };
                      next[tIdx] = { ...topic, subtopics: subs };
                      setDraft({ ...draft, commentaryTopics: next });
                    }}
                    placeholder={`Subtópico ${st.number} — Título`}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                  />
                  <textarea
                    rows={3}
                    value={st.content}
                    onChange={(e) => {
                      const next = [...(draft.commentaryTopics ?? [])];
                      const subs = [...topic.subtopics];
                      subs[sIdx] = { ...st, content: e.target.value };
                      next[tIdx] = { ...topic, subtopics: subs };
                      setDraft({ ...draft, commentaryTopics: next });
                    }}
                    placeholder="Desenvolvimento expositivo do subtópico..."
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                  />
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  const next = [...(draft.commentaryTopics ?? [])];
                  next[tIdx] = {
                    ...topic,
                    subtopics: [
                      ...topic.subtopics,
                      {
                        number: String(topic.subtopics.length + 1),
                        title: '',
                        content: '',
                        references: [],
                      },
                    ],
                  };
                  setDraft({ ...draft, commentaryTopics: next });
                }}
                className="text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359] hover:underline"
              >
                + Adicionar subtópico
              </button>
            </div>
          ))}
        </section>

        {/* Questionnaire & Applications */}
        <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-lg font-semibold text-stone-900 dark:text-stone-100">
              Hora da Revisão (Questionário)
            </h2>
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  questionnaire: [...draft.questionnaire, { question: '', answer: '', reference: '' }],
                })
              }
              className="text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359] hover:underline"
            >
              + Adicionar pergunta
            </button>
          </div>
          {draft.questionnaire.map((q, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-stone-200 dark:border-stone-700 p-3 space-y-2"
            >
              <input
                type="text"
                value={q.question}
                onChange={(e) => {
                  const next = [...draft.questionnaire];
                  next[idx] = { ...q, question: e.target.value };
                  setDraft({ ...draft, questionnaire: next });
                }}
                placeholder={`Pergunta ${idx + 1}`}
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={q.answer}
                  onChange={(e) => {
                    const next = [...draft.questionnaire];
                    next[idx] = { ...q, answer: e.target.value };
                    setDraft({ ...draft, questionnaire: next });
                  }}
                  placeholder="Resposta esperada"
                  className="md:col-span-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                />
                <input
                  type="text"
                  value={q.reference}
                  onChange={(e) => {
                    const next = [...draft.questionnaire];
                    next[idx] = { ...q, reference: e.target.value };
                    setDraft({ ...draft, questionnaire: next });
                  }}
                  placeholder="Ref. bíblica"
                  className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-1.5 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>
            </div>
          ))}

          <div>
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
              Aplicações práticas (uma por linha)
            </label>
            <textarea
              rows={3}
              value={draft.practicalApplications.join('\n')}
              onChange={(e) =>
                setDraft({ ...draft, practicalApplications: e.target.value.split('\n') })
              }
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
            />
          </div>
        </section>
      </form>
    );
  }

  // ============================================================
  // VIEW 2: INTERACTIVE CPAD MAGAZINE DETAIL READER
  // ============================================================
  if (selected) {
    const fav = isFavorite(selected.id);
    const coverUrl = resolveArtworkUrlByKeyOrLesson(selected.coverImage, selected);
    const lessonSlides =
      selected.slides && selected.slides.length > 0
        ? selected.slides
        : buildDefaultSlidesForLesson(selected);
    const quizSlideIndex = Math.max(
      0,
      lessonSlides.findIndex((s) => s.layout === 'quiz')
    );

    const totalDaily = selected.dailyReadings.length;
    const completedDaily = selected.dailyReadings.filter(
      (d) => dailyChecks[`${selected.id}::${d.day}`]
    ).length;

    const revealedCount = Object.values(revealedAnswers).filter(Boolean).length;

    const tabs: { id: MagazineTab; label: string; count?: string }[] = [
      { id: 'revista', label: 'Revista & Comentário' },
      { id: 'leitura', label: 'Leitura Diária', count: `${completedDaily}/${totalDaily}` },
      { id: 'subsidios', label: 'Subsídios CPAD' },
      { id: 'roteiro', label: 'Roteiro & Dinâmica' },
      { id: 'revisao', label: 'Hora da Revisão', count: `${selected.questionnaire.length}` },
    ];

    return (
      <>
        <article className="max-w-5xl mx-auto space-y-8 pb-16">
          {/* Top Navigation + Actions Row */}
          {!readingMode && (
            <div className="no-print flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onSelect(null)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                Todas as Lições da Revista
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openSlidesForLesson(selected, 'present', 0)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs sm:text-sm font-semibold text-white dark:text-[#121417] hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <Presentation className="w-4 h-4 shrink-0" />
                  <span>Apresentar Slides ({lessonSlides.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => openSlidesForLesson(selected, 'edit', 0)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Editar Slides</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleReadingMode}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Modo Livro</span>
                </button>

                <button
                  type="button"
                  onClick={() => onStartTimer(selected.durationMinutes, selected.title)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>{selected.durationMinutes} min</span>
                </button>

                <button
                  type="button"
                  onClick={() => onPrintDocument(buildEbdPrintDoc(selected))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>PDF / Imprimir</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(selected.id)}
                  className={`inline-flex items-center justify-center rounded-lg border p-2 transition-colors ${
                    fav
                      ? 'border-amber-500/50 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300'
                      : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800'
                  }`}
                  aria-label="Favoritar lição"
                  title="Favoritar lição"
                >
                  <Heart className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => handleShareLesson(selected)}
                  className="inline-flex items-center justify-center rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] p-2 text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800"
                  aria-label="Compartilhar lição"
                  title="Compartilhar lição"
                >
                  <Share2 className="w-4 h-4" />
                </button>

                {selected.isCustom && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteLesson(selected.id);
                      onSelect(null);
                      onNotify('Lição removida.');
                    }}
                    className="inline-flex items-center justify-center rounded-lg border border-red-200 dark:border-red-900/60 p-2 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                    aria-label="Excluir lição"
                    title="Excluir lição"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Editorial Magazine Hero Banner */}
          <header className="relative rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 bg-stone-900 min-h-[260px] sm:min-h-[300px] flex flex-col justify-end">
            <img
              src={coverUrl}
              alt={selected.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/25" />

            <div className="relative z-10 p-6 sm:p-8 lg:p-10 space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#F2C76E] font-medium">
                <span>{selected.editionTag || 'Revista Interativa da EBD · Modelo CPAD'}</span>
                <span aria-hidden="true">·</span>
                <span>Classe {selected.classLevel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Lição {selected.lessonNumber}</span>
              </div>

              <h1 className="font-editorial text-2xl sm:text-4xl font-bold tracking-tight text-white leading-[1.15] text-balance max-w-4xl">
                {selected.title}
              </h1>

              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-stone-200 pt-1">
                <span>{selected.quarterTitle}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#F2C76E]" />
                  {selected.durationMinutes} min
                </span>
                <span aria-hidden="true">·</span>
                <VerseRefButton
                  reference={selected.goldenTextRef}
                  onOpenVerse={onOpenVerse}
                  className="!text-[#F2C76E] !decoration-[#F2C76E]/70 font-semibold"
                />
                {selected.authorName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#F2C76E] font-semibold">
                      Preletor / Professor: {selected.authorName}
                      {selected.authorRole ? ` (${selected.authorRole})` : ''}
                    </span>
                  </>
                )}
              </div>
            </div>
          </header>

          {/* Interactive Magazine Navigation Tabs */}
          <nav
            aria-label="Seções da Revista EBD"
            className="no-print flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-stone-200 dark:border-stone-800"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#1E3A5F] dark:border-[#D4A359] text-[#1E3A5F] dark:text-[#D4A359]'
                      : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count && (
                    <span className="ml-1.5 font-mono text-[11px] opacity-75 tabular-nums">
                      ({tab.count})
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* TAB 1: REVISTA & COMENTÁRIO EXPOSITIVO COMPLETO (MODELO CPAD) */}
          {activeTab === 'revista' && (
            <div className="space-y-8">
              {/* Texto Áureo & Verdade Prática */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <blockquote className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 sm:p-6 space-y-2.5">
                  <div className="text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
                    Texto Áureo
                  </div>
                  <p className="font-editorial italic text-lg sm:text-xl text-stone-900 dark:text-stone-100 leading-relaxed">
                    “{selected.goldenText}”
                  </p>
                  <footer className="pt-1">
                    <VerseRefButton
                      reference={selected.goldenTextRef}
                      onOpenVerse={onOpenVerse}
                      className="text-xs sm:text-sm font-semibold"
                    />
                  </footer>
                </blockquote>

                <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#16191E] p-5 sm:p-6 space-y-2.5 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
                      Verdade Prática
                    </div>
                    <p className={`text-stone-800 dark:text-stone-200 ${FONT_BODY_CLASS[fontSize]}`}>
                      <RichBiblicalText text={selected.practicalTruth} onOpenVerse={onOpenVerse} />
                    </p>
                  </div>
                  <div className="pt-2 text-xs text-stone-500 dark:text-stone-400">
                    Frase central para memorização e aplicação semanal da classe.
                  </div>
                </div>
              </div>

              {/* Leitura Bíblica em Classe */}
              {selected.classReadingVerses && selected.classReadingVerses.length > 0 && (
                <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-stone-800">
                    <div>
                      <h2 className="font-editorial text-xl font-semibold text-stone-900 dark:text-stone-100">
                        Leitura Bíblica em Classe
                      </h2>
                      <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                        Clique em qualquer referência para abrir o versículo completo na Bíblia offline.
                      </p>
                    </div>
                    {selected.classReadingRef && (
                      <VerseRefButton
                        reference={selected.classReadingRef}
                        onOpenVerse={onOpenVerse}
                        className="text-sm font-semibold"
                      />
                    )}
                  </div>
                  <div className="space-y-3">
                    {selected.classReadingVerses.map((v, idx) => (
                      <p
                        key={idx}
                        className={`text-stone-800 dark:text-stone-200 ${FONT_BODY_CLASS[fontSize]}`}
                      >
                        <VerseRefButton
                          reference={v.ref}
                          onOpenVerse={onOpenVerse}
                          className="font-mono text-xs font-bold mr-2"
                        />
                        <span>“{v.text}”</span>
                      </p>
                    ))}
                  </div>
                </section>
              )}

              {/* Introdução */}
              {selected.introduction && (
                <section className="space-y-2.5">
                  <h2 className="font-editorial text-2xl font-semibold text-stone-900 dark:text-stone-100">
                    Introdução
                  </h2>
                  <p className={`text-stone-700 dark:text-stone-300 ${FONT_BODY_CLASS[fontSize]}`}>
                    <RichBiblicalText text={selected.introduction} onOpenVerse={onOpenVerse} />
                  </p>
                </section>
              )}

              {/* Comentário Expositivo Completo — Tópicos I, II, III */}
              {selected.commentaryTopics && selected.commentaryTopics.length > 0 ? (
                <div className="space-y-8">
                  {selected.commentaryTopics.map((topic, tIdx) => (
                    <section
                      key={tIdx}
                      className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] overflow-hidden"
                    >
                      {/* Topic Header with Optional Editorial Illustration Strip */}
                      <div className="p-6 sm:p-7 border-b border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#16191E] grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                        <div className={topic.imageUrl ? 'md:col-span-8 space-y-2' : 'md:col-span-12 space-y-2'}>
                          <div className="text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
                            Tópico {topic.numeral} · Comentário da Lição
                          </div>
                          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100 leading-snug">
                            {topic.numeral}. {topic.title}
                          </h2>
                          {topic.synopsis && (
                            <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                              <strong className="text-stone-800 dark:text-stone-100">Sinopse:</strong>{' '}
                              {topic.synopsis}
                            </p>
                          )}
                        </div>
                        {topic.imageUrl && (
                          <div className="md:col-span-4 aspect-[16/10] rounded-xl overflow-hidden border border-stone-200 dark:border-stone-700">
                            <img
                              src={topic.imageUrl}
                              alt={topic.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                      </div>

                      {/* Subtopics 1, 2, 3 */}
                      <div className="p-6 sm:p-7 space-y-6">
                        {topic.subtopics.map((st, sIdx) => (
                          <div
                            key={sIdx}
                            className={
                              sIdx > 0
                                ? 'pt-6 border-t border-stone-100 dark:border-stone-800 space-y-2.5'
                                : 'space-y-2.5'
                            }
                          >
                            <h3 className="font-editorial text-lg font-semibold text-stone-900 dark:text-stone-100">
                              <span className="font-mono text-sm text-[#1E3A5F] dark:text-[#D4A359] mr-2 tabular-nums">
                                {st.number}.
                              </span>
                              {st.title}
                            </h3>
                            <p
                              className={`text-stone-700 dark:text-stone-300 ${FONT_BODY_CLASS[fontSize]}`}
                            >
                              <RichBiblicalText text={st.content} onOpenVerse={onOpenVerse} />
                            </p>
                            {st.references.length > 0 && (
                              <div className="pt-1">
                                <VerseRefList
                                  label="Referências:"
                                  references={st.references}
                                  onOpenVerse={onOpenVerse}
                                />
                              </div>
                            )}
                          </div>
                        ))}

                        {topic.teacherTip && (
                          <div className="rounded-xl border border-amber-300/60 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/20 p-4 flex items-start gap-3">
                            <Lightbulb className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                            <div className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                              <strong className="text-stone-900 dark:text-stone-100">
                                Dica Didática ao Professor:
                              </strong>{' '}
                              {topic.teacherTip}
                            </div>
                          </div>
                        )}
                      </div>
                    </section>
                  ))}
                </div>
              ) : (
                /* Fallback for legacy custom lessons without commentaryTopics */
                <section className="space-y-4">
                  <h2 className="font-editorial text-2xl font-semibold text-stone-900 dark:text-stone-100">
                    Desenvolvimento da Aula
                  </h2>
                  {selected.teachingScript.map((stage, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-editorial text-lg font-semibold text-stone-900 dark:text-stone-100">
                          {stage.stage}
                        </h3>
                        <span className="font-mono text-xs text-stone-500 tabular-nums">
                          {stage.minutes} min
                        </span>
                      </div>
                      <p className={`text-stone-700 dark:text-stone-300 ${FONT_BODY_CLASS[fontSize]}`}>
                        <RichBiblicalText text={stage.guidance} onOpenVerse={onOpenVerse} />
                      </p>
                      {stage.points.length > 0 && (
                        <ul className="list-disc pl-5 space-y-1 text-sm text-stone-600 dark:text-stone-400">
                          {stage.points.map((pt, pIdx) => (
                            <li key={pIdx}>
                              <RichBiblicalText text={pt} onOpenVerse={onOpenVerse} />
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </section>
              )}

              {/* Conclusão */}
              {selected.conclusion && (
                <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#16191E] p-6 space-y-2.5">
                  <h2 className="font-editorial text-xl font-semibold text-stone-900 dark:text-stone-100">
                    Conclusão da Lição
                  </h2>
                  <p className={`text-stone-700 dark:text-stone-300 ${FONT_BODY_CLASS[fontSize]}`}>
                    <RichBiblicalText text={selected.conclusion} onOpenVerse={onOpenVerse} />
                  </p>
                </section>
              )}
            </div>
          )}

          {/* TAB 2: LEITURA DIÁRIA INTERATIVA & OBJETIVOS */}
          {activeTab === 'leitura' && (
            <div className="space-y-8">
              <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-stone-800">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-[#1E3A5F] dark:text-[#D4A359]" />
                      Leitura Bíblica Diária (Segunda a Sábado)
                    </h2>
                    <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                      Marque cada dia lido durante a semana (salvo offline) e clique nas referências para ler o texto.
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359] tabular-nums">
                    {completedDaily} de {totalDaily} dias concluídos
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {selected.dailyReadings.map((dr) => {
                    const checked = Boolean(dailyChecks[`${selected.id}::${dr.day}`]);
                    return (
                      <div
                        key={dr.day}
                        className={`rounded-xl border p-4 transition-colors ${
                          checked
                            ? 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/20'
                            : 'border-stone-200 dark:border-stone-800 bg-stone-50/50 dark:bg-[#16191E]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <button
                            type="button"
                            onClick={() => toggleDailyCheck(selected.id, dr.day)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 dark:text-stone-200 hover:opacity-80"
                          >
                            {checked ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Circle className="w-4 h-4 text-stone-400" />
                            )}
                            <span>{dr.day}</span>
                          </button>
                          <VerseRefButton
                            reference={dr.ref}
                            onOpenVerse={onOpenVerse}
                            className="font-mono text-xs font-semibold"
                          />
                        </div>
                        <p className="text-sm text-stone-700 dark:text-stone-300 leading-snug">
                          {dr.theme}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-3">
                  <h2 className="font-editorial text-xl font-semibold text-stone-900 dark:text-stone-100">
                    Objetivos Pedagógicos
                  </h2>
                  <ol className="space-y-2.5 text-sm sm:text-base text-stone-700 dark:text-stone-300">
                    {selected.objectives.map((obj, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="font-mono text-xs font-bold text-[#1E3A5F] dark:text-[#D4A359] mt-1 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ol>
                </section>

                <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-3">
                  <h2 className="font-editorial text-xl font-semibold text-stone-900 dark:text-stone-100">
                    Aplicações Práticas na Semana
                  </h2>
                  <ul className="space-y-2.5 text-sm sm:text-base text-stone-700 dark:text-stone-300 list-disc pl-5">
                    {selected.practicalApplications.map((app, idx) => (
                      <li key={idx}>
                        <RichBiblicalText text={app} onOpenVerse={onOpenVerse} />
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </div>
          )}

          {/* TAB 3: SUBSÍDIOS CPAD & VOCABULÁRIO BÍBLICO */}
          {activeTab === 'subsidios' && (
            <div className="space-y-6">
              {selected.theologicalSubsidy && (
                <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-3">
                  <div className="text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
                    Subsídio Teológico &amp; Histórico (Modelo CPAD)
                  </div>
                  <h2 className="font-editorial text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-100">
                    {selected.theologicalSubsidy.title}
                  </h2>
                  <p className={`text-stone-700 dark:text-stone-300 ${FONT_BODY_CLASS[fontSize]}`}>
                    <RichBiblicalText
                      text={selected.theologicalSubsidy.content}
                      onOpenVerse={onOpenVerse}
                    />
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400 pt-2 border-t border-stone-100 dark:border-stone-800">
                    {selected.theologicalSubsidy.sourceNote}
                  </p>
                </section>
              )}

              {selected.glossaryTerms && selected.glossaryTerms.length > 0 && (
                <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-4">
                  <h2 className="font-editorial text-xl font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                    <BookMarked className="w-5 h-5 text-[#1E3A5F] dark:text-[#D4A359]" />
                    Vocabulário Bíblico &amp; Termos Originais
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selected.glossaryTerms.map((term, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#16191E] p-4 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="font-editorial text-base font-bold text-stone-900 dark:text-stone-100">
                            {term.term}
                          </span>
                          {term.original && (
                            <span className="font-mono text-xs text-[#1E3A5F] dark:text-[#D4A359]">
                              {term.original}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                          {term.meaning}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-4">
                <h2 className="font-editorial text-xl font-semibold text-stone-900 dark:text-stone-100">
                  Auxílio Complementar &amp; Referências de Estudo
                </h2>
                <p className={`text-stone-700 dark:text-stone-300 ${FONT_BODY_CLASS[fontSize]}`}>
                  <RichBiblicalText
                    text={selected.complementaryMaterial.summary}
                    onOpenVerse={onOpenVerse}
                  />
                </p>
                {selected.complementaryMaterial.visualTip && (
                  <p className="text-sm text-stone-600 dark:text-stone-400">
                    <strong className="text-stone-800 dark:text-stone-200">Recurso visual sugerido:</strong>{' '}
                    {selected.complementaryMaterial.visualTip}
                  </p>
                )}
                {selected.complementaryMaterial.recommendedReading.length > 0 && (
                  <div className="pt-2 border-t border-stone-100 dark:border-stone-800 space-y-1.5">
                    <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                      Bibliografia recomendada para o professor
                    </div>
                    <ul className="list-disc pl-5 text-sm text-stone-700 dark:text-stone-300 space-y-1">
                      {selected.complementaryMaterial.recommendedReading.map((r, idx) => (
                        <li key={idx}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {selected.biblicalReferences.length > 0 && (
                  <div className="pt-3 border-t border-stone-100 dark:border-stone-800">
                    <VerseRefList
                      label="Referências Bíblicas Consolidadas:"
                      references={selected.biblicalReferences}
                      onOpenVerse={onOpenVerse}
                    />
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 4: ROTEIRO CRONOMETRADO & DINÂMICA INTERATIVA */}
          {activeTab === 'roteiro' && (
            <div className="space-y-6">
              {selected.classroomDynamic && (
                <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-stone-800">
                    <div>
                      <div className="text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359] inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        Dinâmica Interativa em Sala
                      </div>
                      <h2 className="font-editorial text-xl font-bold text-stone-900 dark:text-stone-100 mt-1">
                        {selected.classroomDynamic.title}
                      </h2>
                    </div>
                    <span className="font-mono text-xs font-semibold text-stone-500 tabular-nums">
                      {selected.classroomDynamic.durationMinutes} min sugeridos
                    </span>
                  </div>

                  <p className="text-sm sm:text-base text-stone-700 dark:text-stone-300">
                    <strong className="text-stone-900 dark:text-stone-100">Objetivo:</strong>{' '}
                    {selected.classroomDynamic.objective}
                  </p>

                  {selected.classroomDynamic.materials.length > 0 && (
                    <div className="text-sm text-stone-600 dark:text-stone-400">
                      <strong className="text-stone-800 dark:text-stone-200">Materiais:</strong>{' '}
                      {selected.classroomDynamic.materials.join(' · ')}
                    </div>
                  )}

                  <ol className="space-y-2.5 text-sm sm:text-base text-stone-700 dark:text-stone-300">
                    {selected.classroomDynamic.steps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="font-mono text-xs font-bold text-[#1E3A5F] dark:text-[#D4A359] mt-1 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>

                  <div className="rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-[#16191E] p-4">
                    <div className="text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359] mb-1">
                      Pergunta de Debate para a Turma
                    </div>
                    <p className="font-editorial italic text-base sm:text-lg text-stone-900 dark:text-stone-100">
                      “{selected.classroomDynamic.reflectionQuestion}”
                    </p>
                  </div>
                </section>
              )}

              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-editorial text-xl font-semibold text-stone-900 dark:text-stone-100">
                    Roteiro Cronometrado do Professor ({selected.durationMinutes} min)
                  </h2>
                  <button
                    type="button"
                    onClick={() => onStartTimer(selected.durationMinutes, selected.title)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap"
                  >
                    <Timer className="w-3.5 h-3.5" />
                    Iniciar Cronômetro da Aula
                  </button>
                </div>

                <div className="space-y-3">
                  {selected.teachingScript.map((stage, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-editorial text-lg font-semibold text-stone-900 dark:text-stone-100">
                          <span className="font-mono text-xs font-bold text-[#1E3A5F] dark:text-[#D4A359] mr-2 tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          {stage.stage}
                        </h3>
                        <span className="font-mono text-xs font-semibold text-stone-500 dark:text-stone-400 tabular-nums shrink-0">
                          {stage.minutes} min
                        </span>
                      </div>
                      <p className={`text-stone-700 dark:text-stone-300 ${FONT_BODY_CLASS[fontSize]}`}>
                        <RichBiblicalText text={stage.guidance} onOpenVerse={onOpenVerse} />
                      </p>
                      {stage.points.length > 0 && (
                        <ul className="list-disc pl-5 space-y-1 text-sm text-stone-600 dark:text-stone-400">
                          {stage.points.map((pt, pIdx) => (
                            <li key={pIdx}>
                              <RichBiblicalText text={pt} onOpenVerse={onOpenVerse} />
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 5: HORA DA REVISÃO (INTERACTIVE QUIZ) */}
          {activeTab === 'revisao' && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-editorial text-2xl font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-[#1E3A5F] dark:text-[#D4A359]" />
                    Hora da Revisão — Questionário Interativo
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-500 dark:text-stone-400 mt-1 font-mono tabular-nums">
                    {revealedCount} de {selected.questionnaire.length} respostas reveladas
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openSlidesForLesson(selected, 'present', quizSlideIndex)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3.5 py-2 text-xs font-semibold text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
                  >
                    <Presentation className="w-3.5 h-3.5" />
                    Projetar Quiz nos Slides
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const allOpen = revealedCount === selected.questionnaire.length;
                      if (allOpen) {
                        setRevealedAnswers({});
                      } else {
                        const next: Record<number, boolean> = {};
                        selected.questionnaire.forEach((_, i) => {
                          next[i] = true;
                        });
                        setRevealedAnswers(next);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                  >
                    {revealedCount === selected.questionnaire.length ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        Ocultar Gabarito
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        Revelar Tudo
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {selected.questionnaire.map((q, idx) => {
                  const open = Boolean(revealedAnswers[idx]);
                  return (
                    <div
                      key={idx}
                      className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <p className="font-medium text-base text-stone-900 dark:text-stone-100 leading-snug">
                          <span className="font-mono text-xs font-bold text-[#1E3A5F] dark:text-[#D4A359] mr-2 tabular-nums">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          {q.question}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedAnswers((prev) => ({ ...prev, [idx]: !prev[idx] }))
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap shrink-0"
                        >
                          {open ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          {open ? 'Ocultar' : 'Ver Gabarito'}
                        </button>
                      </div>

                      {open && (
                        <div className="pt-3 border-t border-stone-100 dark:border-stone-800 space-y-1.5 text-sm sm:text-base text-stone-700 dark:text-stone-300">
                          <p>
                            <strong className="text-stone-900 dark:text-stone-100">Resposta:</strong>{' '}
                            <RichBiblicalText text={q.answer} onOpenVerse={onOpenVerse} />
                          </p>
                          {q.reference && (
                            <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                              <span>Base bíblica:</span>
                              <VerseRefButton reference={q.reference} onOpenVerse={onOpenVerse} />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Teacher Personal Notes */}
          {!readingMode && (
            <section className="no-print rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-4">
              <h2 className="font-editorial text-xl font-semibold text-stone-900 dark:text-stone-100">
                Anotações Pessoais do Professor
              </h2>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!noteDraft.trim()) return;
                  onSaveNote({
                    id: `note-ebd-${Date.now()}`,
                    title: `EBD Lição ${selected.lessonNumber}: ${selected.title}`,
                    category: 'EBD',
                    content: noteDraft.trim(),
                    linkedItemType: 'ebd',
                    linkedItemId: selected.id,
                    linkedItemTitle: selected.title,
                    updatedAt: new Date().toISOString().slice(0, 10),
                  });
                  setNoteDraft('');
                  onNotify('Anotação da aula salva offline.');
                }}
                className="space-y-2.5"
              >
                <textarea
                  rows={2}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Registre ilustrações, perguntas dos alunos ou avisos para a próxima aula..."
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A5F] dark:focus:border-[#D4A359]"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs font-semibold text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
                  >
                    Salvar Anotação
                  </button>
                </div>
              </form>

              {notes
                .filter((n) => n.linkedItemType === 'ebd' && n.linkedItemId === selected.id)
                .map((n) => (
                  <div
                    key={n.id}
                    className="rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#16191E] p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 text-sm text-stone-700 dark:text-stone-300">
                      <p className="whitespace-pre-line">{n.content}</p>
                      <span className="block text-[11px] font-mono text-stone-400 tabular-nums">
                        Atualizado em {n.updatedAt}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteNote(n.id);
                        onNotify('Anotação removida.');
                      }}
                      className="p-1.5 text-stone-400 hover:text-red-600 dark:hover:text-red-400"
                      aria-label="Excluir anotação"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
            </section>
          )}
        </article>

        {/* Animated EBD Slide Deck Presenter & Studio Modal */}
        {slideModalLesson && (
          <EbdSlideDeckModal
            lesson={slideModalLesson}
            initialMode={slideModalMode}
            initialSlideIndex={slideModalInitialIndex}
            onSaveSlides={(nextSlides) => handleSaveSlidesForLesson(slideModalLesson, nextSlides)}
            onOpenVerse={onOpenVerse}
            onNotify={onNotify}
            onClose={() => setSlideModalLesson(null)}
          />
        )}
      </>
    );
  }

  // ============================================================
  // VIEW 3: INTERACTIVE EBD MAGAZINE SHELF (LIST VIEW)
  // ============================================================
  return (
    <>
      <div className="space-y-7 pb-12">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
              Escola Bíblica Dominical · Modelo Pedagógico CPAD
            </div>
            <h1 className="font-editorial text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
              Revista Interativa da EBD
            </h1>
            <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 max-w-2xl">
              Lições expositivas aprofundadas com Leitura em Classe, Tópicos I–III, Subsídios Teológicos, Vocabulário Grego/Hebraico, Dinâmicas e Slides Animados para projeção em sala.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAiModal(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2.5 text-sm font-semibold text-white dark:text-[#121417] hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Gerar Lição CPAD (IA)</span>
            </button>
            <button
              type="button"
              onClick={startNewLesson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2.5 text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Criar Manual</span>
            </button>
          </div>
        </header>

        {/* Search + Class Filter Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar lição, trimestre, texto áureo..."
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] pl-10 pr-4 py-2 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A5F] dark:focus:border-[#D4A359]"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-[#16191E] rounded-lg border border-stone-200 dark:border-stone-800 overflow-x-auto">
            {['Todas', ...CLASS_LEVELS].map((lv) => {
              const active = classFilter === lv;
              return (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setClassFilter(lv)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                  }`}
                >
                  {lv}
                </button>
              );
            })}
          </div>
        </div>

        {/* Magazine Issues Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-10 text-center space-y-3">
            <GraduationCap className="w-8 h-8 mx-auto text-stone-400" />
            <p className="text-sm text-stone-600 dark:text-stone-400">
              Nenhuma lição encontrada para este filtro.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setClassFilter('Todas');
              }}
              className="text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359] hover:underline"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((lesson) => {
              const coverUrl = resolveArtworkUrlByKeyOrLesson(lesson.coverImage, lesson);
              const topicsCount = lesson.commentaryTopics?.length || lesson.teachingScript.length;
              const slidesCount =
                lesson.slides && lesson.slides.length > 0
                  ? lesson.slides.length
                  : buildDefaultSlidesForLesson(lesson).length;

              return (
                <article
                  key={lesson.id}
                  className="group rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] overflow-hidden flex flex-col hover:border-stone-300 dark:hover:border-stone-700 transition-colors"
                >
                  {/* 16:9 Editorial Magazine Cover */}
                  <div
                    onClick={() => onSelect(lesson)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') onSelect(lesson);
                    }}
                    className="relative aspect-[16/9] w-full overflow-hidden bg-stone-900 cursor-pointer"
                  >
                    <img
                      src={coverUrl}
                      alt={lesson.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                    <div className="absolute bottom-0 inset-x-0 p-4 sm:p-5 space-y-1">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#F2C76E]">
                        <span className="font-mono tabular-nums">Lição {lesson.lessonNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span>Classe {lesson.classLevel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{lesson.durationMinutes} min</span>
                      </div>
                      <h2 className="font-editorial text-lg sm:text-xl font-bold text-white leading-snug line-clamp-2">
                        {lesson.title}
                      </h2>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
                        {lesson.quarterTitle}
                      </div>
                      <p className="font-editorial italic text-sm text-stone-700 dark:text-stone-300 line-clamp-2">
                        “{lesson.goldenText}” — <span className="not-italic font-semibold">{lesson.goldenTextRef}</span>
                      </p>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500 dark:text-stone-400 font-mono tabular-nums">
                        <span>{topicsCount} tópicos</span>
                        <span aria-hidden="true">·</span>
                        <span>{lesson.questionnaire.length} perguntas</span>
                        <span aria-hidden="true">·</span>
                        <span>{slidesCount} slides animados</span>
                        {lesson.glossaryTerms && lesson.glossaryTerms.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Subsídio CPAD</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelect(lesson)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3.5 py-2 text-xs font-semibold text-white dark:text-[#121417] hover:opacity-90 transition-opacity whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Abrir Revista</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openSlidesForLesson(lesson, 'present', 0)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#16191E] px-3.5 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
                      >
                        <Presentation className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359]" />
                        <span>Slides Animados</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick AI CPAD Lesson Generator Modal */}
      {showAiModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Gerar Nova Lição da Revista EBD"
        >
          <form
            onSubmit={handleGenerateAiLesson}
            className="w-full max-w-lg rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-stone-100 dark:border-stone-800">
              <div>
                <h2 className="font-editorial text-xl font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#1E3A5F] dark:text-[#D4A359]" />
                  Gerar Lição Completa (Modelo CPAD)
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                  Cria automaticamente Texto Áureo, Leitura em Classe, Tópicos I–III, Subsídio Teológico, Vocabulário, Dinâmica, Quiz e Slides prontos offline.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAiModal(false)}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                  Tema ou Título da Lição *
                </label>
                <input
                  type="text"
                  value={aiTheme}
                  onChange={(e) => setAiTheme(e.target.value)}
                  placeholder="Ex.: Os Dons Espirituais e a Edificação da Igreja"
                  className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Texto Bíblico Base
                  </label>
                  <input
                    type="text"
                    value={aiVerse}
                    onChange={(e) => setAiVerse(e.target.value)}
                    placeholder="Ex.: 1 Coríntios 12.1-14"
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Classe da EBD
                  </label>
                  <select
                    value={aiClassLevel}
                    onChange={(e) => setAiClassLevel(e.target.value as EbdClassLevel)}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                  >
                    {CLASS_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        {lv}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Duração (min)
                  </label>
                  <input
                    type="number"
                    min={20}
                    max={90}
                    value={aiDuration}
                    onChange={(e) => setAiDuration(Number(e.target.value) || 50)}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm font-mono text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-stone-700 dark:text-stone-300 mb-1">
                    Ênfase do Professor (opcional)
                  </label>
                  <input
                    type="text"
                    value={aiNotes}
                    onChange={(e) => setAiNotes(e.target.value)}
                    placeholder="Ex.: Focar em aplicação prática e unidade"
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
              <button
                type="button"
                onClick={() => setShowAiModal(false)}
                className="rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isGeneratingLesson}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-5 py-2 text-xs sm:text-sm font-semibold text-white dark:text-[#121417] hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
              >
                {isGeneratingLesson ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Elaborando Revista...</span>
                  </>
                ) : (
                  <>
                    <Layers className="w-4 h-4" />
                    <span>Gerar e Salvar Offline</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Animated Slide Deck Modal launched directly from Shelf */}
      {slideModalLesson && (
        <EbdSlideDeckModal
          lesson={slideModalLesson}
          initialMode={slideModalMode}
          initialSlideIndex={slideModalInitialIndex}
          onSaveSlides={(nextSlides) => handleSaveSlidesForLesson(slideModalLesson, nextSlides)}
          onOpenVerse={onOpenVerse}
          onNotify={onNotify}
          onClose={() => setSlideModalLesson(null)}
        />
      )}
    </>
  );
};
