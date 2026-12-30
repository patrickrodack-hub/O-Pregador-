import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Contrast,
  FileText,
  Highlighter,
  Maximize2,
  Minus,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ScrollText,
  SlidersHorizontal,
  StickyNote,
  Timer,
  Vibrate,
  X,
} from 'lucide-react';
import {
  A4OutlinePageConfig,
  BookFlipReader,
  BookPreacherMeta,
  BookReaderTheme,
  DEFAULT_A4_OUTLINE_CONFIG,
} from './BookFlipReader';
import {
  getHighlightColorSpec,
  HIGHLIGHT_PALETTE,
  useHighlighter,
} from './HighlighterContext';
import { RichBiblicalText, VerseRefButton, VerseRefList } from './VerseRefButton';
import { getHymnById } from '../data/hymns';
import { PASTORAL_APPEAL_MODELS } from '../data/pulpitResources';
import { formatTimerSeconds, TimerAlertLevel } from '../hooks/usePulpitTimer';
import {
  DoctrineStudy,
  EbdLesson,
  formatPreacherDisplayName,
  KindleFontFamily,
  KindleSettings,
  KindleSurface,
  LiturgyGuide,
  PersonalNote,
  PreacherUserProfile,
  SermonOutline,
} from '../types';

export type PulpitContent =
  | { kind: 'esboco'; data: SermonOutline }
  | { kind: 'estudo'; data: DoctrineStudy }
  | { kind: 'ebd'; data: EbdLesson }
  | { kind: 'liturgia'; data: LiturgyGuide };

interface PulpitSectionBlock {
  id: string;
  label: string;
  title: string;
  body?: string;
  bullets?: string[];
  verses?: string[];
  hymnIds?: string[];
  quote?: { text: string; ref?: string };
  emphasis?: boolean;
}

interface PulpitModeViewProps {
  content: PulpitContent;
  allSermons: SermonOutline[];
  onSwitchSermon: (sermon: SermonOutline) => void;
  notes: PersonalNote[];
  onSaveNote: (note: PersonalNote) => void;
  onExit: () => void;
  onOpenVerse: (reference: string) => void;
  onOpenHymn?: (hymnId: string) => void;
  onNotify: (msg: string) => void;
  // Integrated Chronometer props
  totalSeconds: number;
  remainingSeconds: number;
  isRunning: boolean;
  vibrateEnabled: boolean;
  alertLevel: TimerAlertLevel;
  alertLabel: string;
  onSetMinutes: (minutes: number, title?: string | null) => void;
  onAdjustMinutes: (delta: number) => void;
  onToggleRunning: () => void;
  onResetTimer: () => void;
  onSetVibrate: (enabled: boolean) => void;
  onOpenFullscreenTimer: () => void;
  // Optional Kindle OS integration
  isKindleTheme?: boolean;
  kindleSettings?: KindleSettings;
  onUpdateKindleSettings?: (partial: Partial<KindleSettings>) => void;
  activeUser?: PreacherUserProfile | null;
}

type ContrastTheme = BookReaderTheme;
type PulpitFontScale = 1 | 2 | 3 | 4;
type ReadingLayoutMode = 'book' | 'single-page' | 'scroll';
const READING_LAYOUT_STORAGE_KEY = 'pulpito_reading_layout_v1';
const A4_OUTLINE_CONFIG_STORAGE_KEY = 'pulpito_a4_outline_config_v1';

const FONT_SCALE_CONFIG: Record<
  PulpitFontScale,
  {
    label: string;
    title: string;
    heading: string;
    quote: string;
    body: string;
    subtext: string;
  }
> = {
  1: {
    label: 'Grande',
    title: 'text-3xl sm:text-4xl',
    heading: 'text-2xl sm:text-3xl',
    quote: 'text-2xl sm:text-[1.75rem]',
    body: 'text-[1.25rem] sm:text-[1.375rem] leading-[1.72]',
    subtext: 'text-base sm:text-lg leading-relaxed',
  },
  2: {
    label: 'Púlpito',
    title: 'text-4xl sm:text-5xl',
    heading: 'text-2xl sm:text-[2.15rem]',
    quote: 'text-2xl sm:text-3xl',
    body: 'text-[1.45rem] sm:text-[1.65rem] leading-[1.72]',
    subtext: 'text-lg sm:text-xl leading-relaxed',
  },
  3: {
    label: 'Distância',
    title: 'text-4xl sm:text-[3.35rem]',
    heading: 'text-3xl sm:text-[2.5rem]',
    quote: 'text-3xl sm:text-[2.25rem]',
    body: 'text-[1.7rem] sm:text-[1.95rem] leading-[1.68]',
    subtext: 'text-xl sm:text-2xl leading-relaxed',
  },
  4: {
    label: 'Máximo',
    title: 'text-5xl sm:text-[3.8rem]',
    heading: 'text-3xl sm:text-[2.85rem]',
    quote: 'text-3xl sm:text-[2.6rem]',
    body: 'text-[1.95rem] sm:text-[2.25rem] leading-[1.64]',
    subtext: 'text-2xl sm:text-[1.65rem] leading-relaxed',
  },
};

const QUICK_TIMER_PRESETS = [15, 25, 30, 40, 50, 60];

function buildSections(content: PulpitContent): {
  kicker: string;
  title: string;
  baseRef?: string;
  estimatedMinutes: number;
  keyVerse?: { text: string; ref: string };
  supportNote?: string;
  allReferences: string[];
  suggestedHymnIds?: string[];
  sections: PulpitSectionBlock[];
} {
  if (content.kind === 'esboco') {
    const s = content.data;
    const sections: PulpitSectionBlock[] = [
      {
        id: 'intro',
        label: 'Introdução',
        title: 'Introdução',
        body: s.introduction,
      },
      ...s.topics.map((t, idx) => ({
        id: `topic-${idx}`,
        label: `Tópico ${idx + 1}`,
        title: t.title,
        body: t.content,
        bullets: t.subpoints,
        verses: t.verses,
      })),
      {
        id: 'application',
        label: 'Aplicação',
        title: 'Aplicação Prática',
        body: s.practicalApplication,
        emphasis: true,
      },
      {
        id: 'conclusion',
        label: 'Conclusão',
        title: 'Conclusão e Apelo',
        body: s.conclusion,
      },
    ];
    return {
      kicker: `Esboço · ${s.theme}`,
      title: s.title,
      baseRef: s.baseText,
      estimatedMinutes: s.estimatedMinutes,
      keyVerse: { text: s.keyVerse, ref: s.keyVerseRef },
      supportNote: s.supportCommentary,
      allReferences: s.biblicalReferences,
      sections,
    };
  }

  if (content.kind === 'estudo') {
    const st = content.data;
    const sections: PulpitSectionBlock[] = [
      {
        id: 'objective',
        label: 'Objetivo',
        title: 'Objetivo e Contextualização',
        body: [st.objective, st.introduction].filter(Boolean).join('\n\n'),
        bullets: st.centralHighlights && st.centralHighlights.length > 0 ? st.centralHighlights : undefined,
      },
      ...st.sections.map((sec, idx) => ({
        id: `sec-${idx}`,
        label: `Seção ${idx + 1}`,
        title: sec.heading,
        body: sec.keyPoint ? `${sec.body}\n\nPonto-Chave: ${sec.keyPoint}` : sec.body,
        bullets:
          sec.subpoints && sec.subpoints.length > 0
            ? sec.subpoints.map((sp) => (sp.ref ? `${sp.title} (${sp.ref}) — ${sp.detail}` : `${sp.title} — ${sp.detail}`))
            : undefined,
        verses: sec.scriptures,
      })),
      ...(st.commonErrors && st.commonErrors.length > 0
        ? [
            {
              id: 'apologetics',
              label: 'Atenção Doutrinária',
              title: 'Erros Comuns e Refutação Bíblica',
              bullets: st.commonErrors.map(
                (err) => `${err.error} → Resposta Bíblica (${err.ref}): ${err.biblicalRefutation}`
              ),
            },
          ]
        : []),
      ...(st.pastoralApplication && st.pastoralApplication.length > 0
        ? [
            {
              id: 'application',
              label: 'Aplicação',
              title: 'Aplicação Pastoral e Prática',
              bullets: st.pastoralApplication,
              emphasis: true,
            },
          ]
        : []),
      ...(st.reviewQuestions.length > 0
        ? [
            {
              id: 'questions',
              label: 'Reflexão',
              title: 'Questões para Reflexão e Debate',
              bullets: st.reviewQuestions,
            },
          ]
        : []),
    ];
    return {
      kicker: `Estudo Doutrinário · ${st.category}${st.level ? ` · ${st.level}` : ''}`,
      title: st.title,
      baseRef: st.goldenTextRef,
      estimatedMinutes: Math.max(20, st.estimatedReadMinutes * 2),
      keyVerse: { text: st.goldenText, ref: st.goldenTextRef },
      supportNote: st.keyTerms
        .map((k) => `${k.term}${k.original ? ` (${k.original})` : ''}: ${k.definition}`)
        .join(' · '),
      allReferences: Array.from(
        new Set([
          st.goldenTextRef,
          ...st.sections.flatMap((sec) => sec.scriptures),
          ...(st.commonErrors?.map((e) => e.ref) ?? []),
        ])
      ).filter(Boolean),
      sections,
    };
  }

  if (content.kind === 'ebd') {
    const l = content.data;
    const sections: PulpitSectionBlock[] = [
      {
        id: 'truth',
        label: 'Verdade Prática',
        title: 'Verdade Prática e Objetivos',
        body: l.practicalTruth,
        bullets: l.objectives,
        emphasis: true,
      },
      ...(l.classReadingVerses && l.classReadingVerses.length > 0
        ? [
            {
              id: 'class-reading',
              label: 'Leitura em Classe',
              title: `Leitura Bíblica em Classe (${l.classReadingRef || l.goldenTextRef})`,
              bullets: l.classReadingVerses.map((v) => `${v.ref} — “${v.text}”`),
              verses: l.classReadingVerses.map((v) => v.ref),
            },
          ]
        : []),
      ...(l.introduction
        ? [
            {
              id: 'intro',
              label: 'Introdução',
              title: 'Introdução da Lição',
              body: l.introduction,
            },
          ]
        : []),
      ...(l.commentaryTopics && l.commentaryTopics.length > 0
        ? l.commentaryTopics.map((topic, idx) => ({
            id: `ebd-topic-${idx}`,
            label: `Tópico ${topic.numeral}`,
            title: `${topic.numeral}. ${topic.title}`,
            body: `${topic.synopsis}\n\n${topic.subtopics
              .map((st) => `${st.number}. ${st.title}\n${st.content}`)
              .join('\n\n')}`,
            bullets: topic.teacherTip ? [`Dica do Professor: ${topic.teacherTip}`] : undefined,
            verses: Array.from(new Set(topic.subtopics.flatMap((st) => st.references))),
          }))
        : l.teachingScript.map((stage, idx) => ({
            id: `stage-${idx}`,
            label: `Etapa ${idx + 1}`,
            title: `${stage.stage} (${stage.minutes} min)`,
            body: stage.guidance,
            bullets: stage.points,
          }))),
      ...(l.theologicalSubsidy
        ? [
            {
              id: 'subsidy',
              label: 'Subsídio',
              title: l.theologicalSubsidy.title,
              body: l.theologicalSubsidy.content,
            },
          ]
        : []),
      {
        id: 'apps',
        label: 'Conclusão',
        title: l.conclusion ? 'Conclusão e Aplicações Práticas' : 'Aplicações Práticas para a Classe',
        body: l.conclusion,
        bullets: l.practicalApplications,
        emphasis: true,
      },
    ];
    return {
      kicker: `Escola Bíblica (EBD) · ${l.classLevel} · Lição ${l.lessonNumber}`,
      title: l.title,
      baseRef: l.classReadingRef || l.goldenTextRef,
      estimatedMinutes: l.durationMinutes,
      keyVerse: { text: l.goldenText, ref: l.goldenTextRef },
      supportNote: `${l.complementaryMaterial.summary} Recurso visual: ${l.complementaryMaterial.visualTip}`,
      allReferences: l.biblicalReferences,
      sections,
    };
  }

  // Liturgy
  const lit = content.data;
  const sections: PulpitSectionBlock[] = [
    {
      id: 'scriptures',
      label: 'Leituras',
      title: 'Leituras Bíblicas',
      bullets: lit.primaryScriptures.map((sc) => `${sc.ref} — “${sc.text}”`),
      verses: lit.primaryScriptures.map((sc) => sc.ref),
    },
    ...lit.ceremonyOrder.map((step) => ({
      id: `step-${step.step}`,
      label: `Etapa ${step.step}`,
      title: `${step.step}. ${step.title}`,
      body: step.details,
      hymnIds: step.hymnIds,
    })),
    ...(lit.ministerialDeclarations && lit.ministerialDeclarations.length > 0
      ? [
          {
            id: 'declarations',
            label: 'Declarações',
            title: 'Declarações e Fórmulas Ministeriais',
            bullets: lit.ministerialDeclarations,
            emphasis: true,
          },
        ]
      : []),
    {
      id: 'prayers',
      label: 'Orações',
      title: 'Orações Sugeridas',
      bullets: lit.suggestedPrayers.map((pr) => `${pr.occasion}: “${pr.text}”`),
    },
  ];
  return {
    kicker: `Liturgia · ${lit.category}`,
    title: lit.title,
    baseRef: lit.primaryScriptures[0]?.ref,
    estimatedMinutes: lit.estimatedMinutes,
    supportNote: lit.guidelines.join(' · '),
    allReferences: lit.primaryScriptures.map((sc) => sc.ref),
    suggestedHymnIds: lit.suggestedHymnIds,
    sections,
  };
}

export const PulpitModeView: React.FC<PulpitModeViewProps> = ({
  content,
  allSermons,
  onSwitchSermon,
  notes,
  onSaveNote,
  onExit,
  onOpenVerse,
  onOpenHymn,
  onNotify,
  totalSeconds,
  remainingSeconds,
  isRunning,
  vibrateEnabled,
  alertLevel,
  alertLabel,
  onSetMinutes,
  onAdjustMinutes,
  onToggleRunning,
  onResetTimer,
  onSetVibrate,
  onOpenFullscreenTimer,
  isKindleTheme = false,
  kindleSettings,
  onUpdateKindleSettings,
  activeUser = null,
}) => {
  const initialTheme: ContrastTheme =
    isKindleTheme && kindleSettings
      ? kindleSettings.surface === 'night'
        ? 'dark'
        : kindleSettings.surface === 'sepia'
          ? 'sepia'
          : 'paper'
      : 'paper';

  const [theme, setTheme] = useState<ContrastTheme>(initialTheme);
  const [fontScale, setFontScale] = useState<PulpitFontScale>(2);
  const [activeIndex, setActiveIndex] = useState(0);
  const [readingLayout, setReadingLayout] = useState<ReadingLayoutMode>(() => {
    try {
      const saved = localStorage.getItem(READING_LAYOUT_STORAGE_KEY);
      if (saved === 'book' || saved === 'single-page' || saved === 'scroll') {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return 'book';
  });
  const [a4Config, setA4Config] = useState<A4OutlinePageConfig>(() => {
    try {
      const raw = localStorage.getItem(A4_OUTLINE_CONFIG_STORAGE_KEY);
      if (raw) {
        const parsedCfg = JSON.parse(raw) as Partial<A4OutlinePageConfig>;
        return { ...DEFAULT_A4_OUTLINE_CONFIG, ...parsedCfg };
      }
    } catch {
      // Ignore storage access errors
    }
    return DEFAULT_A4_OUTLINE_CONFIG;
  });
  const [a4ConfigPanelOpen, setA4ConfigPanelOpen] = useState(false);
  const [sectionJumpRequest, setSectionJumpRequest] = useState<{
    index: number;
    nonce: number;
  } | null>(null);

  const changeReadingLayout = (next: ReadingLayoutMode) => {
    setReadingLayout(next);
    if (next !== 'single-page') {
      setA4ConfigPanelOpen(false);
    }
    try {
      localStorage.setItem(READING_LAYOUT_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota errors
    }
  };

  const updateA4Config = (patch: Partial<A4OutlinePageConfig>) => {
    setA4Config((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(A4_OUTLINE_CONFIG_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const resetA4Config = () => {
    setA4Config(DEFAULT_A4_OUTLINE_CONFIG);
    try {
      localStorage.setItem(
        A4_OUTLINE_CONFIG_STORAGE_KEY,
        JSON.stringify(DEFAULT_A4_OUTLINE_CONFIG)
      );
    } catch {
      // Ignore
    }
    onNotify('Configuração da folha A4 de ministração restaurada para o padrão.');
  };

  const preacherMeta = useMemo<BookPreacherMeta>(
    () => ({
      displayName: activeUser ? formatPreacherDisplayName(activeUser) : undefined,
      churchName: activeUser?.ecclesiastical?.churchName?.trim() || undefined,
      ministryRole: activeUser?.ecclesiastical?.ministerialRole?.trim() || undefined,
    }),
    [activeUser]
  );

  // Quick-access panels
  const [timerPanelOpen, setTimerPanelOpen] = useState(false);
  const [notesDrawerOpen, setNotesDrawerOpen] = useState(false);
  const [sermonPickerOpen, setSermonPickerOpen] = useState(false);
  const [kindleAaOpen, setKindleAaOpen] = useState(false);
  const [penBarOpen, setPenBarOpen] = useState(false);
  const [quickNoteDraft, setQuickNoteDraft] = useState('');
  const [showAddNoteInput, setShowAddNoteInput] = useState(false);

  // Pulpit Topic & Verse Checklist (Melhoria 2 — Controle de Progresso no Púlpito)
  const checklistStorageKey = `pulpito_checklist_v1_${content.kind}_${content.data.id}`;
  const [completedSections, setCompletedSections] = useState<Record<string, boolean>>({});
  const [completedVerses, setCompletedVerses] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(checklistStorageKey);
      if (raw) {
        const parsedJson = JSON.parse(raw);
        setCompletedSections(parsedJson.sections ?? {});
        setCompletedVerses(parsedJson.verses ?? {});
      } else {
        setCompletedSections({});
        setCompletedVerses({});
      }
    } catch {
      setCompletedSections({});
      setCompletedVerses({});
    }
  }, [checklistStorageKey]);

  const persistChecklist = (
    nextSections: Record<string, boolean>,
    nextVerses: Record<string, boolean>
  ) => {
    try {
      localStorage.setItem(
        checklistStorageKey,
        JSON.stringify({ sections: nextSections, verses: nextVerses })
      );
    } catch {
      // Ignore storage quota errors
    }
  };

  const toggleSectionCompleted = (secId: string) => {
    setCompletedSections((prev) => {
      const next = { ...prev, [secId]: !prev[secId] };
      persistChecklist(next, completedVerses);
      return next;
    });
  };

  const toggleVerseCompleted = (verseRef: string) => {
    setCompletedVerses((prev) => {
      const next = { ...prev, [verseRef]: !prev[verseRef] };
      persistChecklist(completedSections, next);
      return next;
    });
  };

  const resetChecklist = () => {
    setCompletedSections({});
    setCompletedVerses({});
    try {
      localStorage.removeItem(checklistStorageKey);
    } catch {
      // Ignore
    }
    onNotify('Checklist de tópicos e versículos reiniciado.');
  };

  const highlighter = useHighlighter();
  const activePenSpec = highlighter ? getHighlightColorSpec(highlighter.activeColor) : HIGHLIGHT_PALETTE[0];

  // Keep reader theme synchronized with Kindle surface setting
  useEffect(() => {
    if (!isKindleTheme || !kindleSettings) return;
    if (kindleSettings.surface === 'night') setTheme('dark');
    else if (kindleSettings.surface === 'sepia') setTheme('sepia');
    else setTheme('paper');
  }, [isKindleTheme, kindleSettings?.surface]);

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  const parsed = useMemo(() => buildSections(content), [content]);

  const completedSectionCount = useMemo(
    () => parsed.sections.filter((sec) => completedSections[sec.id]).length,
    [parsed.sections, completedSections]
  );

  const checklistProgressPct = useMemo(() => {
    if (parsed.sections.length === 0) return 0;
    return Math.round((completedSectionCount / parsed.sections.length) * 100);
  }, [completedSectionCount, parsed.sections.length]);

  const remainingTopicsCount = Math.max(0, parsed.sections.length - completedSectionCount);
  const availableSecondsForPacing =
    remainingSeconds > 0 ? remainingSeconds : parsed.estimatedMinutes * 60;
  const suggestedMinutesPerRemainingTopic =
    remainingTopicsCount > 0
      ? Math.max(1, Math.round(availableSecondsForPacing / 60 / remainingTopicsCount))
      : 0;

  const linkedNotes = useMemo(() => {
    const itemId = content.data.id;
    return notes.filter((n) => n.linkedItemType === content.kind && n.linkedItemId === itemId);
  }, [notes, content]);

  // Reset active section when switching content
  useEffect(() => {
    setActiveIndex(0);
  }, [content.kind, content.data.id]);

  const [wakeLockEnabled, setWakeLockEnabled] = useState(true);

  // Request screen Wake Lock while in Pulpit Mode (with automatic visibilitychange re-acquisition — Melhoria 7)
  useEffect(() => {
    if (!wakeLockEnabled) return;
    let wakeLock: { release: () => Promise<void> } | null = null;
    let cancelled = false;

    const acquire = () => {
      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock && !cancelled) {
        nav.wakeLock
          .request('screen')
          .then((lock) => {
            wakeLock = lock;
          })
          .catch(() => {
            // Ignore wake lock rejection if unsupported or disallowed in iframe
          });
      }
    };

    acquire();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && wakeLockEnabled) {
        acquire();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (wakeLock) {
        wakeLock.release().catch(() => {});
      }
    };
  }, [wakeLockEnabled]);

  const jumpToSection = (index: number) => {
    const clamped = Math.max(0, Math.min(parsed.sections.length - 1, index));
    setActiveIndex(clamped);
    if (readingLayout === 'book' || readingLayout === 'single-page') {
      setSectionJumpRequest({ index: clamped, nonce: Date.now() });
      return;
    }
    const targetId = parsed.sections[clamped]?.id;
    const el = targetId ? sectionRefs.current[targetId] : null;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Keyboard shortcuts for lectern control (Esc exits panels/mode; arrows navigate in scroll mode)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        if (a4ConfigPanelOpen) setA4ConfigPanelOpen(false);
        else if (kindleAaOpen) setKindleAaOpen(false);
        else if (notesDrawerOpen) setNotesDrawerOpen(false);
        else if (timerPanelOpen) setTimerPanelOpen(false);
        else if (sermonPickerOpen) setSermonPickerOpen(false);
        else onExit();
      } else if (readingLayout === 'scroll' && e.key === 'ArrowRight') {
        e.preventDefault();
        jumpToSection(activeIndex + 1);
      } else if (readingLayout === 'scroll' && e.key === 'ArrowLeft') {
        e.preventDefault();
        jumpToSection(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, a4ConfigPanelOpen, kindleAaOpen, notesDrawerOpen, timerPanelOpen, sermonPickerOpen, onExit, parsed.sections.length, readingLayout]);

  const scale = FONT_SCALE_CONFIG[fontScale];
  const isDark = theme === 'dark';
  const isSepia = theme === 'sepia';

  const cycleTheme = () => {
    setTheme((curr) => (curr === 'paper' ? 'sepia' : curr === 'sepia' ? 'dark' : 'paper'));
  };

  const themeLabel = theme === 'paper' ? 'Papel' : theme === 'sepia' ? 'Sépia' : 'Escuro';

  const isKindleWhite = isKindleTheme && kindleSettings?.surface === 'white';

  // Reading palette tokens (Paper / Sepia / High-Contrast Dark / Kindle Crisp White)
  const canvasCls = isDark
    ? 'bg-[#050608] text-[#FFFFFF]'
    : isSepia
      ? 'bg-[#DDD1BA] text-[#2B2014]'
      : isKindleWhite
        ? 'bg-[#FFFFFF] text-[#0A0A0A]'
        : 'bg-[#E8E4DC] text-[#1E1C1A]';
  const surfaceCls = isDark
    ? 'bg-[#0F1217] border-[#2C313A] text-[#FFFFFF]'
    : isSepia
      ? 'bg-[#F5EBD6] border-[#CBB590] text-[#2B2014]'
      : isKindleWhite
        ? 'bg-[#FFFFFF] border-[#D4D4D8] text-[#0A0A0A]'
        : 'bg-[#F8F7F4] border-[#C9C5BC] text-[#1E1C1A]';
  const barCls = isDark
    ? 'bg-[#090B0E]/95 border-[#2A2F38] text-[#FFFFFF]'
    : isSepia
      ? 'bg-[#F6EEDB]/95 border-[#D2BE9B] text-[#2B2014]'
      : isKindleWhite
        ? 'bg-[#FFFFFF]/95 border-[#D4D4D8] text-[#0A0A0A]'
        : 'bg-[#FCFBF8]/95 border-[#D8D3C8] text-[#1E1C1A]';
  const mutedTextCls = isDark ? 'text-[#D4D7DD]' : isSepia ? 'text-[#6A553B]' : 'text-[#57534E]';
  const accentTextCls = isDark ? 'text-[#F6C85F]' : isSepia ? 'text-[#7A3E12]' : 'text-[#1E3A5F]';
  const primaryBtnCls = isDark
    ? 'bg-[#F6C85F] text-[#050608] hover:bg-[#FAD680]'
    : isSepia
      ? 'bg-[#7A3E12] text-[#FCFBF8] hover:opacity-90'
      : 'bg-[#1E3A5F] text-[#FFFFFF] hover:opacity-90';
  const controlBtnCls = isDark
    ? 'border-[#3A414D] bg-[#14181F] text-[#FFFFFF] hover:bg-[#1E242E]'
    : isSepia
      ? 'border-[#CBB590] bg-[#FAF3E4] text-[#2B2014] hover:bg-[#EFE3CA]'
      : 'border-[#CFC9BE] bg-[#FFFFFF] text-[#1E1C1A] hover:bg-[#F1EFEA]';

  // Semantic chronometer colors (always paired with explicit text + icon)
  const timerStateClasses =
    alertLevel === 'red' || alertLevel === 'overtime'
      ? isDark
        ? 'bg-[#3D0D11] border-[#FF6B6B] text-[#FFD6D6]'
        : 'bg-[#FEE2E2] border-[#B91C1C] text-[#7F1D1D]'
      : alertLevel === 'orange'
        ? isDark
          ? 'bg-[#3B1E08] border-[#FB923C] text-[#FFEDD5]'
          : 'bg-[#FFEDD5] border-[#C2410C] text-[#7C2D12]'
        : alertLevel === 'yellow'
          ? isDark
            ? 'bg-[#332707] border-[#FACC15] text-[#FEF9C3]'
            : 'bg-[#FEF9C3] border-[#A16207] text-[#713F12]'
          : isDark
            ? 'bg-[#14181F] border-[#3A414D] text-[#FFFFFF]'
            : 'bg-[#F4F3EF] border-[#B8B4AA] text-[#000000]';

  const progressPct =
    parsed.sections.length > 1
      ? Math.round(((activeIndex + 1) / parsed.sections.length) * 100)
      : 100;

  const timerProgressPct =
    totalSeconds > 0
      ? Math.max(0, Math.min(100, Math.round((remainingSeconds / totalSeconds) * 100)))
      : 0;

  const handleSaveQuickNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickNoteDraft.trim()) return;
    onSaveNote({
      id: `note-${Date.now()}`,
      title: `Púlpito: ${parsed.title}`,
      category: content.kind === 'ebd' ? 'EBD' : content.kind === 'liturgia' ? 'Liturgia' : 'Pregação',
      content: quickNoteDraft.trim(),
      linkedItemType: content.kind,
      linkedItemId: content.data.id,
      linkedItemTitle: parsed.title,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setQuickNoteDraft('');
    setShowAddNoteInput(false);
    onNotify('Lembrete salvo nas notas da ministração.');
  };

  const visibleSections = parsed.sections;

  const bookDocument = useMemo(
    () => ({
      id: `${content.kind}-${content.data.id}`,
      kicker: parsed.kicker,
      title: parsed.title,
      baseRef: parsed.baseRef,
      estimatedMinutes: parsed.estimatedMinutes,
      keyVerse: parsed.keyVerse,
      supportNote: parsed.supportNote,
      allReferences: parsed.allReferences,
      sections: parsed.sections,
    }),
    [content.kind, content.data.id, parsed]
  );

  const kindleWarmthOpacity =
    isKindleTheme && kindleSettings && kindleSettings.warmth > 0
      ? (kindleSettings.warmth / 24) * 0.16
      : 0;
  const kindleDimOpacity =
    isKindleTheme && kindleSettings && kindleSettings.brightness < 24
      ? ((24 - kindleSettings.brightness) / 24) * 0.34
      : 0;

  const kindleLocationCurrent = Math.max(1, (activeIndex + 1) * 42);
  const kindleLocationTotal = Math.max(42, parsed.sections.length * 42);
  const kindleMinutesRemaining = Math.max(
    1,
    Math.round(parsed.estimatedMinutes * (1 - activeIndex / Math.max(1, parsed.sections.length)))
  );

  const scrollWidthCls =
    isKindleTheme && kindleSettings?.margins === 'narrow'
      ? 'max-w-5xl'
      : isKindleTheme && kindleSettings?.margins === 'wide'
        ? 'max-w-2xl'
        : 'max-w-4xl';

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-150 ${canvasCls} ${
        isDark ? 'pulpit-surface-dark tracking-[0.012em]' : ''
      } ${highlighter?.penEnabled ? 'highlighter-pen-active' : ''}`}
    >
      {/* Kindle Warm Light & Brightness overlays in reader */}
      {kindleWarmthOpacity > 0 && (
        <div
          className="no-print pointer-events-none fixed inset-0 z-[70]"
          style={{ backgroundColor: `rgba(255, 168, 52, ${kindleWarmthOpacity.toFixed(3)})` }}
          aria-hidden="true"
        />
      )}
      {kindleDimOpacity > 0 && (
        <div
          className="no-print pointer-events-none fixed inset-0 z-[70]"
          style={{ backgroundColor: `rgba(0, 0, 0, ${kindleDimOpacity.toFixed(3)})` }}
          aria-hidden="true"
        />
      )}

      {/* Simplified High-Contrast Top Utility Bar — Compact Chronometer Always Visible */}
      <header className={`no-print sticky top-0 z-40 border-b backdrop-blur-sm ${barCls}`}>
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-3">
          {/* Zone 1: Exit & Title/Switcher */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onExit}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${controlBtnCls}`}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>{isKindleTheme ? 'Biblioteca' : 'Sair'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSermonPickerOpen((v) => !v);
                setTimerPanelOpen(false);
              }}
              className={`hidden md:inline-flex items-center gap-2 min-h-[40px] rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-semibold truncate max-w-[230px] transition-colors ${
                isDark ? 'hover:bg-[#1B2029] text-[#E6E8EC]' : 'hover:bg-[#F1EFEA] text-[#111111]'
              }`}
              title="Trocar esboço no Modo Púlpito"
            >
              <ScrollText className={`w-4 h-4 shrink-0 ${accentTextCls}`} />
              <span className="truncate">{parsed.title}</span>
            </button>
          </div>

          {/* Zone 2: Compact Chronometer Indicator in Reading Bar */}
          <div className="flex items-center shrink-0">
            <div
              className={`inline-flex items-center rounded-lg border px-1.5 py-0.5 gap-1 ${timerStateClasses}`}
              aria-label={`Cronômetro: ${formatTimerSeconds(remainingSeconds)}, ${alertLabel}`}
            >
              <button
                type="button"
                onClick={onToggleRunning}
                className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-md hover:opacity-80 transition-opacity"
                aria-label={isRunning ? 'Pausar cronômetro' : 'Iniciar cronômetro'}
                title={isRunning ? 'Pausar cronômetro' : 'Iniciar cronômetro'}
              >
                {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  setTimerPanelOpen((v) => !v);
                  setSermonPickerOpen(false);
                }}
                className="min-h-[34px] px-1.5 flex flex-col justify-center items-start gap-0.5 whitespace-nowrap"
                title="Abrir controles do cronômetro"
              >
                <span className="flex items-center gap-1.5 font-mono text-sm sm:text-base font-bold tabular-nums leading-none">
                  {(alertLevel === 'red' || alertLevel === 'overtime' || alertLevel === 'orange') ? (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Timer className="w-3.5 h-3.5 shrink-0 opacity-75" />
                  )}
                  <span>{formatTimerSeconds(remainingSeconds)}</span>
                </span>
                <span
                  className={`block h-1 w-full rounded-full overflow-hidden ${
                    isDark ? 'bg-white/15' : 'bg-black/15'
                  }`}
                >
                  <span
                    className={`block h-full transition-all duration-300 ${
                      alertLevel === 'red' || alertLevel === 'overtime'
                        ? 'bg-[#EF4444]'
                        : alertLevel === 'orange'
                          ? 'bg-[#F97316]'
                          : alertLevel === 'yellow'
                            ? 'bg-[#EAB308]'
                            : isDark
                              ? 'bg-[#F6C85F]'
                              : 'bg-[#0F2B52]'
                    }`}
                    style={{ width: `${timerProgressPct}%` }}
                  />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTimerPanelOpen((v) => !v);
                  setSermonPickerOpen(false);
                }}
                className="hidden sm:inline-flex min-h-[34px] min-w-[30px] items-center justify-center rounded-md hover:opacity-80"
                aria-label="Ajustar tempo do cronômetro"
                title="Ajustar cronômetro"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Zone 3: Highlighter Pen + Essential Notes + Distance Typography + Contrast/Kindle Aa */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {highlighter && (
              <button
                type="button"
                data-highlighter-ui="true"
                onClick={() => {
                  if (!penBarOpen) {
                    setPenBarOpen(true);
                    highlighter.setPenEnabled(true);
                    setTimerPanelOpen(false);
                    setSermonPickerOpen(false);
                    setKindleAaOpen(false);
                  } else {
                    setPenBarOpen(false);
                    highlighter.setPenEnabled(false);
                  }
                }}
                className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  highlighter.penEnabled || penBarOpen ? primaryBtnCls : controlBtnCls
                }`}
                title="Caneta Marca-Texto: selecione trechos para destacar e anotar no púlpito"
                aria-expanded={penBarOpen}
              >
                <Highlighter className="w-4 h-4 shrink-0" />
                <span
                  className="w-3 h-3 rounded-full border shrink-0"
                  style={{
                    backgroundColor: activePenSpec.swatch,
                    borderColor: activePenSpec.border,
                  }}
                />
                <span className="hidden lg:inline">
                  Caneta{highlighter.docHighlights.length > 0 ? ` (${highlighter.docHighlights.length})` : ''}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setNotesDrawerOpen((v) => !v);
                setTimerPanelOpen(false);
                setSermonPickerOpen(false);
              }}
              className={`min-h-[44px] inline-flex items-center gap-2 rounded-lg border px-3 sm:px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                notesDrawerOpen ? primaryBtnCls : controlBtnCls
              }`}
              aria-expanded={notesDrawerOpen}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">
                Notas{linkedNotes.length > 0 ? ` (${linkedNotes.length})` : ''}
              </span>
            </button>

            <div
              className={`hidden md:inline-flex items-center rounded-lg border p-0.5 ${
                isDark ? 'border-[#3A414D] bg-[#14181F]' : 'border-[#B8B4AA] bg-[#F4F3EF]'
              }`}
            >
              <button
                type="button"
                onClick={() => setFontScale((s) => (s > 1 ? ((s - 1) as PulpitFontScale) : s))}
                disabled={fontScale === 1}
                className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-md text-sm font-bold disabled:opacity-35 hover:opacity-80"
                aria-label="Diminuir tamanho do texto"
                title="Diminuir texto"
              >
                A-
              </button>
              <span className="px-1.5 text-xs font-mono tabular-nums opacity-80 whitespace-nowrap">
                {scale.label}
              </span>
              <button
                type="button"
                onClick={() => setFontScale((s) => (s < 4 ? ((s + 1) as PulpitFontScale) : s))}
                disabled={fontScale === 4}
                className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-md text-base font-bold disabled:opacity-35 hover:opacity-80"
                aria-label="Aumentar tamanho do texto"
                title="Aumentar texto"
              >
                A+
              </button>
            </div>

            {isKindleTheme && kindleSettings && onUpdateKindleSettings ? (
              <button
                type="button"
                onClick={() => {
                  setKindleAaOpen((v) => !v);
                  setTimerPanelOpen(false);
                  setSermonPickerOpen(false);
                }}
                className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-editorial font-bold transition-colors whitespace-nowrap shrink-0 ${
                  kindleAaOpen ? primaryBtnCls : controlBtnCls
                }`}
                aria-expanded={kindleAaOpen}
                title="Configurações de leitura Kindle (Aa)"
              >
                <span>Aa</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={cycleTheme}
                className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${controlBtnCls}`}
                aria-label={`Alternar tema de leitura (atual: ${themeLabel})`}
                title={`Tema de leitura: ${themeLabel} (clique para alternar Papel / Sépia / Escuro)`}
              >
                <Contrast className="w-4 h-4 shrink-0" />
                <span className="hidden lg:inline">{themeLabel}</span>
              </button>
            )}
          </div>
        </div>

        {/* Hairline reading progress bar */}
        <div className={`h-1 w-full ${isDark ? 'bg-[#1A1F27]' : 'bg-[#E5E2DC]'}`}>
          <div
            className={`h-full transition-all duration-200 ${
              isDark ? 'bg-[#F6C85F]' : isKindleTheme ? 'bg-[#111111]' : 'bg-[#0F2B52]'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Authentic Kindle Aa Typography, Surface & Warm Light Popover Bar */}
      {isKindleTheme && kindleAaOpen && kindleSettings && onUpdateKindleSettings && (
        <div className={`no-print border-b ${surfaceCls}`}>
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono uppercase tracking-[0.12em] font-bold">
                Kindle Aa · Aparência da Página
              </span>
              <button
                type="button"
                onClick={() => setKindleAaOpen(false)}
                className={`min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg border ${controlBtnCls}`}
                aria-label="Fechar painel Aa"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Surface */}
              <div className="space-y-1.5">
                <span className={`text-[11px] font-mono uppercase tracking-[0.1em] ${mutedTextCls}`}>
                  Cor da Página
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'paper', label: 'Papel', bg: '#F5F4EE', ink: '#111111' },
                      { id: 'sepia', label: 'Sépia', bg: '#F3EBD8', ink: '#261D12' },
                      { id: 'white', label: 'Branco', bg: '#FFFFFF', ink: '#0A0A0A' },
                      { id: 'night', label: 'Noturno', bg: '#0D0D0E', ink: '#E6E4DC' },
                    ] as { id: KindleSurface; label: string; bg: string; ink: string }[]
                  ).map((sf) => (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => onUpdateKindleSettings({ surface: sf.id })}
                      className={`rounded-md border px-1.5 py-1.5 text-[11px] font-semibold ${
                        kindleSettings.surface === sf.id ? 'ring-2 ring-current' : 'opacity-85'
                      }`}
                      style={{ backgroundColor: sf.bg, color: sf.ink, borderColor: sf.ink }}
                    >
                      {sf.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Font Family */}
              <div className="space-y-1.5">
                <span className={`text-[11px] font-mono uppercase tracking-[0.1em] ${mutedTextCls}`}>
                  Fonte
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'bookerly', label: 'Bookerly' },
                      { id: 'sans', label: 'Sans' },
                      { id: 'mono', label: 'Mono' },
                    ] as { id: KindleFontFamily; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onUpdateKindleSettings({ fontFamily: f.id })}
                      className={`rounded-md border px-2 py-1.5 text-xs font-semibold ${
                        kindleSettings.fontFamily === f.id ? primaryBtnCls : controlBtnCls
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Margins */}
              <div className="space-y-1.5">
                <span className={`text-[11px] font-mono uppercase tracking-[0.1em] ${mutedTextCls}`}>
                  Margens
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'narrow', label: 'Estreita' },
                      { id: 'medium', label: 'Média' },
                      { id: 'wide', label: 'Larga' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onUpdateKindleSettings({ margins: m.id })}
                      className={`rounded-md border px-2 py-1.5 text-xs font-semibold ${
                        kindleSettings.margins === m.id ? primaryBtnCls : controlBtnCls
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Warmth Slider */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.1em]">
                  <span className={mutedTextCls}>Luz Quente</span>
                  <span className="tabular-nums font-bold">{kindleSettings.warmth}/24</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  step={1}
                  value={kindleSettings.warmth}
                  onChange={(e) => onUpdateKindleSettings({ warmth: Number(e.target.value) })}
                  className="w-full accent-current cursor-pointer mt-1"
                  aria-label="Luz quente do Kindle"
                />
              </div>
            </div>

            {/* Reading Format Selector inside Kindle Aa */}
            <div className="pt-3 border-t border-current/10 flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[11px] font-mono uppercase tracking-[0.1em] ${mutedTextCls}`}>
                Formato da Página
              </span>
              <div className="inline-flex items-center gap-1.5">
                {(
                  [
                    { id: 'book', label: 'Livro Aberto' },
                    { id: 'single-page', label: 'Folha A4 (Esboço)' },
                    { id: 'scroll', label: 'Rolagem Contínua' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => changeReadingLayout(opt.id)}
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap ${
                      readingLayout === opt.id ? primaryBtnCls : controlBtnCls
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Expandable Multi-Color Highlighter Pen Bar in Pulpit Mode */}
      {highlighter && (penBarOpen || highlighter.penEnabled) && (
        <div data-highlighter-ui="true" className={`no-print border-b ${surfaceCls}`}>
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => highlighter.setPenEnabled((v) => !v)}
                className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                  highlighter.penEnabled ? primaryBtnCls : controlBtnCls
                }`}
              >
                <Highlighter className="w-3.5 h-3.5" />
                <span>{highlighter.penEnabled ? 'Caneta Ativa' : 'Caneta Pausada'}</span>
              </button>

              <div className="flex items-center gap-1.5">
                {HIGHLIGHT_PALETTE.map((c) => {
                  const selected = highlighter.activeColor === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        highlighter.setActiveColor(c.id);
                        highlighter.setPenEnabled(true);
                      }}
                      title={`${c.label} — ${c.usage}`}
                      className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-transform hover:scale-110 ${
                        selected ? 'ring-2 ring-current ring-offset-1' : ''
                      }`}
                      style={{ backgroundColor: c.swatch, borderColor: c.border }}
                      aria-label={`Selecionar caneta ${c.label}`}
                    >
                      {selected && <Check className="w-3.5 h-3.5 text-stone-900" />}
                    </button>
                  );
                })}
              </div>

              <span className={`hidden md:inline text-xs ${mutedTextCls}`}>
                <strong>{activePenSpec.label}</strong> ({activePenSpec.usage}) · Arraste sobre o texto para destacar
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => highlighter.setDrawerOpen(true)}
                className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold tabular-nums whitespace-nowrap ${controlBtnCls}`}
              >
                <StickyNote className="w-3.5 h-3.5" />
                <span>Marcações ({highlighter.docHighlights.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPenBarOpen(false);
                  highlighter.setPenEnabled(false);
                }}
                className={`min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border ${controlBtnCls}`}
                aria-label="Desativar e fechar barra de caneta"
                title="Desativar caneta"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Expandable Integrated Chronometer Quick-Control Bar */}
      {timerPanelOpen && (
        <div className={`no-print border-b ${surfaceCls}`}>
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Timer className={`w-4 h-4 ${accentTextCls}`} />
                  <span>Cronômetro Integrado de Púlpito</span>
                  <span aria-hidden="true">·</span>
                  <span className={mutedTextCls}>{alertLabel}</span>
                </div>
                <div className={`mt-2 h-2 w-64 max-w-full rounded-full overflow-hidden ${isDark ? 'bg-[#252A34]' : 'bg-[#DCD8CF]'}`}>
                  <div
                    className={`h-full transition-all duration-300 ${
                      alertLevel === 'red' || alertLevel === 'overtime'
                        ? 'bg-[#EF4444]'
                        : alertLevel === 'orange'
                          ? 'bg-[#F97316]'
                          : alertLevel === 'yellow'
                            ? 'bg-[#EAB308]'
                            : isDark
                              ? 'bg-[#F6C85F]'
                              : 'bg-[#0F2B52]'
                    }`}
                    style={{ width: `${timerProgressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleRunning}
                  className={`min-h-[44px] inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold whitespace-nowrap ${primaryBtnCls}`}
                >
                  {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isRunning ? 'Pausar' : 'Iniciar'}
                </button>

                <button
                  type="button"
                  onClick={() => onAdjustMinutes(-5)}
                  className={`min-h-[44px] inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-semibold tabular-nums whitespace-nowrap ${controlBtnCls}`}
                >
                  <Minus className="w-4 h-4" />5 min
                </button>

                <button
                  type="button"
                  onClick={() => onAdjustMinutes(5)}
                  className={`min-h-[44px] inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-semibold tabular-nums whitespace-nowrap ${controlBtnCls}`}
                >
                  <Plus className="w-4 h-4" />5 min
                </button>

                <button
                  type="button"
                  onClick={onResetTimer}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold whitespace-nowrap ${controlBtnCls}`}
                >
                  <RotateCcw className="w-4 h-4" />
                  Reiniciar
                </button>

                <button
                  type="button"
                  onClick={() => onSetVibrate(!vibrateEnabled)}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold whitespace-nowrap ${
                    vibrateEnabled ? primaryBtnCls : controlBtnCls
                  }`}
                >
                  <Vibrate className="w-4 h-4" />
                  Vibração: {vibrateEnabled ? 'Ativa' : 'Inativa'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setWakeLockEnabled((v) => {
                      const next = !v;
                      onNotify(
                        next
                          ? 'Proteção de Tela Sempre Acesa ativada no púlpito.'
                          : 'Proteção de Tela Sempre Acesa desativada.'
                      );
                      return next;
                    });
                  }}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold whitespace-nowrap ${
                    wakeLockEnabled ? primaryBtnCls : controlBtnCls
                  }`}
                  title="Impede que a tela do dispositivo apague durante a pregação"
                >
                  <span>Tela Acesa: {wakeLockEnabled ? 'Ativa' : 'Inativa'}</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenFullscreenTimer}
                  className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold whitespace-nowrap ${controlBtnCls}`}
                >
                  <Maximize2 className="w-4 h-4" />
                  Relógio em Tela Cheia
                </button>

                <button
                  type="button"
                  onClick={() => setTimerPanelOpen(false)}
                  className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border ${controlBtnCls}`}
                  aria-label="Fechar painel do cronômetro"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-current/10">
              <span className={`text-xs font-semibold mr-1 ${mutedTextCls}`}>
                Definir tempo rápido:
              </span>
              <button
                type="button"
                onClick={() => {
                  onSetMinutes(parsed.estimatedMinutes, parsed.title);
                  onNotify(`Cronômetro ajustado para ${parsed.estimatedMinutes} min (tempo sugerido).`);
                }}
                className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-semibold tabular-nums whitespace-nowrap ${controlBtnCls}`}
              >
                Sugerido ({parsed.estimatedMinutes} min)
              </button>
              {QUICK_TIMER_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onSetMinutes(mins, parsed.title)}
                  className={`min-h-[40px] rounded-lg border px-3 py-1.5 text-xs font-mono font-semibold tabular-nums whitespace-nowrap ${controlBtnCls}`}
                >
                  {mins} min
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Quick Sermon Switcher Panel (Switch sermons without leaving Pulpit Mode) */}
      {sermonPickerOpen && (
        <div className={`no-print border-b ${surfaceCls}`}>
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold">
                Alternar Ministração no Modo Púlpito ({allSermons.length} esboços disponíveis offline)
              </span>
              <button
                type="button"
                onClick={() => setSermonPickerOpen(false)}
                className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border ${controlBtnCls}`}
                aria-label="Fechar seletor"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto pr-1">
              {allSermons.map((s) => {
                const isCurrent = content.kind === 'esboco' && content.data.id === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      onSwitchSermon(s);
                      setSermonPickerOpen(false);
                    }}
                    className={`text-left rounded-lg border px-3.5 py-2.5 transition-colors ${
                      isCurrent ? primaryBtnCls : controlBtnCls
                    }`}
                  >
                    <div className="text-xs font-mono opacity-80 truncate">
                      {s.baseText} · {s.estimatedMinutes} min
                    </div>
                    <div className="text-sm font-bold truncate mt-0.5">{s.title}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Section Navigation Ribbon + Interactive Checklist & View Mode Toggle (Melhoria 2) */}
      <div className={`no-print border-b ${isDark ? 'border-[#232730] bg-[#090B0E]' : 'border-[#E2DFD9] bg-[#F8F7F4]'}`}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-2.5 space-y-2">
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 min-w-0 flex-1">
              {parsed.sections.map((sec, idx) => {
                const active = idx === activeIndex;
                const isDone = Boolean(completedSections[sec.id]);
                return (
                  <div
                    key={sec.id}
                    className={`inline-flex items-center rounded-lg border transition-colors shrink-0 ${
                      active
                        ? primaryBtnCls
                        : isDone
                          ? isDark
                            ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                            : 'border-emerald-600/30 bg-emerald-50 text-emerald-900'
                          : isDark
                            ? 'border-transparent text-[#D4D7DD] hover:bg-[#1B2029]'
                            : 'border-transparent text-[#222222] hover:bg-[#EAE7E0]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSectionCompleted(sec.id);
                      }}
                      className="min-h-[38px] pl-2.5 pr-1.5 inline-flex items-center justify-center hover:opacity-80"
                      title={isDone ? 'Desmarcar tópico' : 'Marcar tópico como concluído no púlpito'}
                      aria-label={isDone ? `Desmarcar ${sec.label}` : `Marcar ${sec.label} como concluído`}
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border text-[10px] font-bold ${
                          isDone
                            ? 'bg-emerald-500 border-emerald-500 text-white'
                            : active
                              ? 'border-current opacity-80'
                              : 'border-current/40'
                        }`}
                      >
                        {isDone && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => jumpToSection(idx)}
                      className={`min-h-[38px] pr-3 pl-1 py-1.5 text-sm font-semibold whitespace-nowrap ${
                        isDone && !active ? 'line-through opacity-80' : ''
                      }`}
                    >
                      {sec.label}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <div
                role="group"
                aria-label="Formato de exibição da leitura"
                className={`inline-flex items-center rounded-lg border p-0.5 gap-0.5 shrink-0 ${
                  isDark
                    ? 'border-[#3A414D] bg-[#14181F]'
                    : isSepia
                      ? 'border-[#CBB590] bg-[#EFE3CA]'
                      : 'border-[#CFC9BE] bg-[#ECE9E2]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => changeReadingLayout('book')}
                  aria-pressed={readingLayout === 'book'}
                  className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    readingLayout === 'book'
                      ? primaryBtnCls
                      : 'opacity-80 hover:opacity-100'
                  }`}
                  title="Abrir como livro (duas páginas com animação de virada)"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>Livro</span>
                </button>

                <button
                  type="button"
                  onClick={() => changeReadingLayout('single-page')}
                  aria-pressed={readingLayout === 'single-page'}
                  className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    readingLayout === 'single-page'
                      ? primaryBtnCls
                      : 'opacity-80 hover:opacity-100'
                  }`}
                  title="Abrir em Folha A4 (210×297 mm) configurada para esboço de ministração com animação de virada"
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span>Folha A4</span>
                </button>

                <button
                  type="button"
                  onClick={() => changeReadingLayout('scroll')}
                  aria-pressed={readingLayout === 'scroll'}
                  className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    readingLayout === 'scroll'
                      ? primaryBtnCls
                      : 'opacity-80 hover:opacity-100'
                  }`}
                  title="Exibir em rolagem vertical contínua"
                >
                  <ScrollText className="w-3.5 h-3.5 shrink-0" />
                  <span>Rolagem</span>
                </button>
              </div>

              {readingLayout === 'single-page' && (
                <button
                  type="button"
                  onClick={() => setA4ConfigPanelOpen((v) => !v)}
                  aria-expanded={a4ConfigPanelOpen}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    a4ConfigPanelOpen ? primaryBtnCls : controlBtnCls
                  }`}
                  title="Configurar página A4 do esboço de ministração (margens, numeração homilética, cabeçalho, sumário e pauta)"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span>Config. A4</span>
                </button>
              )}
            </div>
          </div>

          {/* Checklist Progress & Proportional Time Pacing Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-current/10 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Check className={`w-3.5 h-3.5 ${accentTextCls}`} />
                <span>
                  Checklist do Púlpito:{' '}
                  <strong className="font-mono tabular-nums">
                    {completedSectionCount}/{parsed.sections.length}
                  </strong>{' '}
                  tópicos ({checklistProgressPct}%)
                </span>
              </span>

              <div
                className={`w-28 sm:w-36 h-2 rounded-full overflow-hidden ${
                  isDark ? 'bg-white/15' : 'bg-black/15'
                }`}
              >
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${checklistProgressPct}%` }}
                />
              </div>

              {remainingTopicsCount > 0 ? (
                <span className={`font-mono tabular-nums ${mutedTextCls}`}>
                  Ritmo sugerido: <strong>~{suggestedMinutesPerRemainingTopic} min</strong> por tópico restante
                </span>
              ) : (
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  Todos os tópicos ministrados!
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {parsed.sections[activeIndex] && (
                <button
                  type="button"
                  onClick={() => {
                    const sec = parsed.sections[activeIndex];
                    if (!sec) return;
                    const wasDone = Boolean(completedSections[sec.id]);
                    toggleSectionCompleted(sec.id);
                    if (!wasDone && activeIndex < parsed.sections.length - 1) {
                      jumpToSection(activeIndex + 1);
                    }
                  }}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    completedSections[parsed.sections[activeIndex]?.id]
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : controlBtnCls
                  }`}
                >
                  <Check className="w-3 h-3" />
                  <span>
                    {completedSections[parsed.sections[activeIndex]?.id]
                      ? `${parsed.sections[activeIndex]?.label} Concluído`
                      : `Concluir ${parsed.sections[activeIndex]?.label} e Avançar`}
                  </span>
                </button>
              )}

              {(completedSectionCount > 0 || Object.values(completedVerses).some(Boolean)) && (
                <button
                  type="button"
                  onClick={resetChecklist}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium ${controlBtnCls}`}
                  title="Desmarcar todos os tópicos e versículos"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Zerar</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* A4 MINISTRATION OUTLINE PAGE CONFIGURATION PANEL */}
      {readingLayout === 'single-page' && a4ConfigPanelOpen && (
        <div className={`no-print border-b ${surfaceCls}`}>
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
                  <FileText className={`w-4 h-4 ${accentTextCls}`} />
                  <span>Configuração da Página A4 — Esboço de Ministração</span>
                </div>
                <p className={`text-[11px] mt-0.5 ${mutedTextCls}`}>
                  Proporção padrão A4 (210 × 297 mm) com formatação homilética e animação de virada de folha.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetA4Config}
                  className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${controlBtnCls}`}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restaurar Padrão</span>
                </button>
                <button
                  type="button"
                  onClick={() => setA4ConfigPanelOpen(false)}
                  className={`min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg border ${controlBtnCls}`}
                  aria-label="Fechar configuração A4"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* 1. Enquadramento A4 */}
              <div className="space-y-1.5">
                <span className={`text-[11px] font-semibold ${mutedTextCls}`}>
                  Enquadramento A4
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'full', label: 'A4 Real (100%)' },
                      { id: 'fit', label: 'Ajustar à Tela' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateA4Config({ viewportFit: opt.id })}
                      className={`min-h-[36px] rounded-md border px-2 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                        a4Config.viewportFit === opt.id ? primaryBtnCls : controlBtnCls
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Margens A4 */}
              <div className="space-y-1.5">
                <span className={`text-[11px] font-semibold ${mutedTextCls}`}>
                  Margens da Folha A4
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'narrow', label: '14 mm' },
                      { id: 'standard', label: '20 mm' },
                      { id: 'wide', label: '28 mm' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateA4Config({ margins: opt.id })}
                      className={`min-h-[36px] rounded-md border px-2 py-1.5 text-xs font-mono font-semibold tabular-nums whitespace-nowrap transition-colors ${
                        a4Config.margins === opt.id ? primaryBtnCls : controlBtnCls
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Numeração Homilética */}
              <div className="space-y-1.5">
                <span className={`text-[11px] font-semibold ${mutedTextCls}`}>
                  Numeração do Esboço
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'roman', label: 'I, II, III' },
                      { id: 'numeric', label: '1, 2, 3' },
                      { id: 'bullets', label: 'Tópicos' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateA4Config({ numberingStyle: opt.id })}
                      className={`min-h-[36px] rounded-md border px-2 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                        a4Config.numberingStyle === opt.id ? primaryBtnCls : controlBtnCls
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Espaçamento / Entrelinha */}
              <div className="space-y-1.5">
                <span className={`text-[11px] font-semibold ${mutedTextCls}`}>
                  Espaçamento de Leitura
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'compact', label: 'Compacto' },
                      { id: 'standard', label: 'Padrão' },
                      { id: 'pulpit', label: 'Púlpito' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateA4Config({ lineDensity: opt.id })}
                      className={`min-h-[36px] rounded-md border px-2 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                        a4Config.lineDensity === opt.id ? primaryBtnCls : controlBtnCls
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 5. Elementos Estruturais do Esboço de Ministração */}
            <div className="pt-3 border-t border-current/10 space-y-2">
              <span className={`text-[11px] font-semibold ${mutedTextCls}`}>
                Elementos da Folha de Ministração
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: 'showMinisterialHeader', label: 'Cabeçalho Ministerial' },
                    { key: 'showBaseTextBox', label: 'Versículo-Chave' },
                    { key: 'showOutlineIndex', label: 'Sumário do Esboço' },
                    { key: 'showReferences', label: 'Referências e Hinos' },
                    { key: 'showPulpitGuideLines', label: 'Pauta de Anotações' },
                    { key: 'showFooterMeta', label: 'Rodapé A4' },
                  ] as const
                ).map((item) => {
                  const active = a4Config[item.key];
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => updateA4Config({ [item.key]: !active })}
                      aria-pressed={active}
                      className={`min-h-[34px] inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                        active ? primaryBtnCls : controlBtnCls
                      }`}
                    >
                      <span
                        className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center ${
                          active ? 'border-current bg-current/15' : 'border-current/40'
                        }`}
                      >
                        {active && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODE 1 & 2: REALISTIC 3D PAGE-TURN READER (OPEN BOOK OR A4 MINISTRATION OUTLINE) */}
      {readingLayout === 'book' || readingLayout === 'single-page' ? (
        <BookFlipReader
          doc={bookDocument}
          theme={theme}
          fontScale={fontScale}
          viewMode={readingLayout}
          a4Config={a4Config}
          preacherMeta={preacherMeta}
          onOpenVerse={onOpenVerse}
          onOpenHymn={onOpenHymn}
          onActiveSectionChange={setActiveIndex}
          requestedSectionJump={sectionJumpRequest}
          completedSections={completedSections}
          onToggleSectionCompleted={toggleSectionCompleted}
        />
      ) : (
      /* MODE 2: CONTINUOUS SCROLL HIGH-CONTRAST PULPIT CANVAS */
      <main className={`flex-1 w-full ${scrollWidthCls} mx-auto px-5 sm:px-8 lg:px-10 py-8 sm:py-12 pb-28 sm:pb-16`}>
        {/* Header Metadata (Unboxed, clean typographic separators) */}
        <header className={`pb-8 border-b-2 ${isDark ? 'border-[#2C313A]' : 'border-[#1C1917]/20'}`}>
          <div className={`flex flex-wrap items-center gap-2.5 text-base sm:text-lg font-medium ${mutedTextCls}`}>
            <span className={`font-bold ${accentTextCls}`}>{parsed.kicker}</span>
            {parsed.baseRef && (
              <>
                <span aria-hidden="true">·</span>
                <VerseRefButton
                  reference={parsed.baseRef}
                  onOpenVerse={onOpenVerse}
                  className={`text-base sm:text-lg font-bold ${
                    isDark
                      ? '!text-[#F6C85F] !decoration-[#F6C85F]/60'
                      : '!text-[#0F2B52] !decoration-[#0F2B52]/50'
                  }`}
                />
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{parsed.estimatedMinutes} min</span>
          </div>

          <h1 className={`mt-4 font-editorial font-bold tracking-tight leading-[1.12] ${scale.title}`}>
            {parsed.title}
          </h1>

          {/* Key Verse Pull Quote — Clean Top/Bottom Hairlines (Zero thick left borders) */}
          {parsed.keyVerse && (
            <blockquote
              className={`mt-8 py-6 border-y-2 ${
                isDark ? 'border-[#333A46]' : 'border-[#1C1917]/20'
              }`}
            >
              <p className={`font-editorial italic font-medium leading-[1.45] ${scale.quote}`}>
                “{parsed.keyVerse.text}”
              </p>
              <footer className="mt-3 flex flex-wrap items-center gap-2 text-base sm:text-lg">
                <span className={mutedTextCls}>Versículo-chave:</span>
                <VerseRefButton
                  reference={parsed.keyVerse.ref}
                  onOpenVerse={onOpenVerse}
                  className={`font-bold ${
                    isDark
                      ? '!text-[#F6C85F] !decoration-[#F6C85F]/60'
                      : '!text-[#0F2B52] !decoration-[#0F2B52]/50'
                  }`}
                />
              </footer>
            </blockquote>
          )}
        </header>

        {/* Reading Sections */}
        <div className="mt-10 space-y-12">
          {visibleSections.map((sec) => {
            const actualIndex = parsed.sections.findIndex((x) => x.id === sec.id);
            const isCurrent = actualIndex === activeIndex;
            const isSecDone = Boolean(completedSections[sec.id]);

            return (
              <section
                key={sec.id}
                ref={(el) => {
                  sectionRefs.current[sec.id] = el;
                }}
                onClick={() => setActiveIndex(actualIndex)}
                className={`scroll-mt-32 rounded-2xl border-2 p-6 sm:p-8 lg:p-10 transition-colors ${
                  isSecDone
                    ? isDark
                      ? 'bg-emerald-950/20 border-emerald-500/50'
                      : 'bg-emerald-50/40 border-emerald-600/40'
                    : isCurrent
                      ? isDark
                        ? 'bg-[#0F131A] border-[#F6C85F]'
                        : 'bg-[#FFFFFF] border-[#0F2B52]'
                      : sec.emphasis
                        ? surfaceCls
                        : isDark
                          ? 'bg-[#0A0C10] border-[#252A34]'
                          : 'bg-[#FAF9F6] border-[#D6D2C9]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSectionCompleted(sec.id);
                      }}
                      className={`w-8 h-8 rounded-lg border-2 flex items-center justify-center transition-colors shrink-0 ${
                        isSecDone
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : isDark
                            ? 'border-[#3A414D] bg-[#14181F] hover:border-[#F6C85F]'
                            : 'border-[#B8B4AA] bg-white hover:border-[#0F2B52]'
                      }`}
                      title={isSecDone ? 'Desmarcar tópico' : 'Marcar tópico como ministrado'}
                      aria-label={isSecDone ? `Desmarcar ${sec.title}` : `Marcar ${sec.title} como ministrado`}
                    >
                      {isSecDone && <Check className="w-5 h-5 stroke-[2.5]" />}
                    </button>
                    <h2
                      className={`font-editorial font-bold leading-snug ${scale.heading} ${
                        isSecDone ? 'line-through opacity-75' : ''
                      }`}
                    >
                      {sec.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSectionCompleted(sec.id);
                      }}
                      className={`px-3 py-1 rounded-lg border text-xs font-semibold transition-colors ${
                        isSecDone
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                          : controlBtnCls
                      }`}
                    >
                      {isSecDone ? 'Ministrado ✓' : 'Marcar concluído'}
                    </button>
                    <span className={`font-mono text-sm font-bold tabular-nums ${accentTextCls}`}>
                      {String(actualIndex + 1).padStart(2, '0')}/{String(parsed.sections.length).padStart(2, '0')}
                    </span>
                  </div>
                </div>

                {sec.body && (
                  <p className={`whitespace-pre-line font-normal ${scale.body}`}>
                    <RichBiblicalText
                      text={sec.body}
                      onOpenVerse={onOpenVerse}
                      buttonClassName={
                        isDark
                          ? '!text-[#F6C85F] !decoration-[#F6C85F]/60 font-semibold'
                          : '!text-[#0F2B52] !decoration-[#0F2B52]/50 font-semibold'
                      }
                    />
                  </p>
                )}

                {sec.bullets && sec.bullets.length > 0 && (
                  <ul className={`mt-5 space-y-3.5 list-disc pl-7 ${scale.subtext}`}>
                    {sec.bullets.map((item, bIdx) => (
                      <li key={bIdx} className="pl-1">
                        <RichBiblicalText
                          text={item}
                          onOpenVerse={onOpenVerse}
                          buttonClassName={
                            isDark
                              ? '!text-[#F6C85F] !decoration-[#F6C85F]/60 font-semibold'
                              : '!text-[#0F2B52] !decoration-[#0F2B52]/50 font-semibold'
                          }
                        />
                      </li>
                    ))}
                  </ul>
                )}

                {sec.hymnIds && sec.hymnIds.length > 0 && onOpenHymn && (
                  <div
                    className={`mt-5 pt-4 border-t flex flex-wrap items-center gap-x-4 gap-y-2 text-base font-semibold ${
                      isDark ? 'border-[#2B313C]' : 'border-[#D6D2C9]'
                    }`}
                  >
                    <span className={`inline-flex items-center gap-1.5 text-sm ${mutedTextCls}`}>
                      <Music className={`w-4 h-4 ${accentTextCls}`} />
                      Hinos sugeridos:
                    </span>
                    {sec.hymnIds.map((hid) => {
                      const h = getHymnById(hid);
                      if (!h) return null;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenHymn(h.id);
                          }}
                          className={`underline underline-offset-4 hover:opacity-80 transition-opacity cursor-pointer ${accentTextCls}`}
                        >
                          HC {h.number} — {h.title}
                        </button>
                      );
                    })}
                  </div>
                )}

                {sec.verses && sec.verses.length > 0 && (
                  <div
                    className={`mt-6 pt-5 border-t space-y-2.5 ${
                      isDark ? 'border-[#2B313C]' : 'border-[#D6D2C9]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-sm font-semibold ${mutedTextCls}`}>
                        Referências bíblicas (toque para ler ou marque como lido):
                      </span>
                      {sec.verses.map((vRef) => {
                        const isRead = Boolean(completedVerses[vRef]);
                        return (
                          <div
                            key={vRef}
                            className={`inline-flex items-center rounded-lg border px-2.5 py-1 gap-1.5 ${
                              isRead
                                ? 'border-emerald-500/40 bg-emerald-500/10'
                                : isDark
                                  ? 'border-[#2B313C] bg-[#14181F]'
                                  : 'border-[#D6D2C9] bg-white'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleVerseCompleted(vRef);
                              }}
                              className={`w-4 h-4 rounded flex items-center justify-center border text-[10px] ${
                                isRead
                                  ? 'bg-emerald-500 border-emerald-500 text-white'
                                  : 'border-current/40'
                              }`}
                              title={isRead ? 'Desmarcar leitura' : 'Marcar versículo como lido'}
                            >
                              {isRead && <Check className="w-3 h-3 stroke-[3]" />}
                            </button>
                            <VerseRefButton
                              reference={vRef}
                              onOpenVerse={onOpenVerse}
                              className={`!text-base font-semibold ${
                                isRead ? 'line-through opacity-75' : ''
                              } ${
                                isDark
                                  ? '!text-[#F6C85F] !decoration-[#F6C85F]/60'
                                  : '!text-[#0F2B52] !decoration-[#0F2B52]/50'
                              }`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Previous / Next Topic Controls at Bottom of Reading Flow */}
        <div
          className={`no-print mt-12 pt-8 border-t-2 flex items-center justify-between gap-4 ${
            isDark ? 'border-[#2C313A]' : 'border-[#C9C5BC]'
          }`}
        >
          <button
            type="button"
            disabled={activeIndex <= 0}
            onClick={() => jumpToSection(activeIndex - 1)}
            className={`min-h-[52px] inline-flex items-center gap-2 rounded-xl border-2 px-5 py-3 text-base font-bold disabled:opacity-35 transition-colors whitespace-nowrap ${controlBtnCls}`}
          >
            <ChevronLeft className="w-5 h-5" />
            <span>Anterior</span>
          </button>

          <span className={`font-mono text-sm sm:text-base font-bold tabular-nums ${mutedTextCls}`}>
            {parsed.sections[activeIndex]?.label} ({activeIndex + 1}/{parsed.sections.length})
          </span>

          <button
            type="button"
            disabled={activeIndex >= parsed.sections.length - 1}
            onClick={() => jumpToSection(activeIndex + 1)}
            className={`min-h-[52px] inline-flex items-center gap-2 rounded-xl px-5 py-3 text-base font-bold disabled:opacity-35 transition-colors whitespace-nowrap ${primaryBtnCls}`}
          >
            <span>Próximo</span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </main>
      )}

      {/* Authentic Kindle Reader Status Footer (Location, Time Left, Percentage) */}
      {isKindleTheme && (
        <footer
          className={`no-print border-t px-4 sm:px-6 py-2 text-[11px] font-mono tabular-nums ${barCls}`}
        >
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
            <span className={mutedTextCls}>
              Pos. {kindleLocationCurrent} de {kindleLocationTotal}
            </span>
            <span className={`hidden sm:inline truncate ${mutedTextCls}`}>
              {kindleMinutesRemaining} min restantes na ministração
            </span>
            <span className="font-semibold">{progressPct}%</span>
          </div>
        </footer>
      )}

      {/* Mobile / Tablet Compact Quick-Access Bottom Dock (only in Scroll mode; Book mode has its own pagination bar) */}
      {readingLayout === 'scroll' && (
      <div
        className={`no-print md:hidden fixed bottom-0 inset-x-0 z-30 border-t-2 px-3 py-2 flex items-center justify-between gap-2 ${barCls}`}
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFontScale((s) => (s > 1 ? ((s - 1) as PulpitFontScale) : s))}
            disabled={fontScale === 1}
            className={`min-h-[44px] min-w-[44px] rounded-lg border text-sm font-bold disabled:opacity-35 ${controlBtnCls}`}
            aria-label="Diminuir letra"
          >
            A-
          </button>
          <button
            type="button"
            onClick={() => setFontScale((s) => (s < 4 ? ((s + 1) as PulpitFontScale) : s))}
            disabled={fontScale === 4}
            className={`min-h-[44px] min-w-[44px] rounded-lg border text-base font-bold disabled:opacity-35 ${controlBtnCls}`}
            aria-label="Aumentar letra"
          >
            A+
          </button>
        </div>

        <button
          type="button"
          onClick={() => setNotesDrawerOpen(true)}
          className={`min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-lg border px-3 text-sm font-bold whitespace-nowrap ${controlBtnCls}`}
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span>Notas ({linkedNotes.length})</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={activeIndex <= 0}
            onClick={() => jumpToSection(activeIndex - 1)}
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border disabled:opacity-35 ${controlBtnCls}`}
            aria-label="Tópico anterior"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            disabled={activeIndex >= parsed.sections.length - 1}
            onClick={() => jumpToSection(activeIndex + 1)}
            className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg disabled:opacity-35 ${primaryBtnCls}`}
            aria-label="Próximo tópico"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
      )}

      {/* Essential Sermon Notes Slide-Over Drawer */}
      {notesDrawerOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex justify-end bg-black/70"
          onClick={() => setNotesDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="pulpit-notes-title"
        >
          <aside
            className={`w-full max-w-lg h-full flex flex-col border-l-2 shadow-2xl ${
              isDark
                ? 'bg-[#0B0E13] border-[#333A46] text-[#FFFFFF]'
                : 'bg-[#FFFFFF] border-[#B8B4AA] text-[#000000]'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className={`px-6 py-4 border-b-2 flex items-center justify-between gap-3 ${
                isDark ? 'border-[#282E38]' : 'border-[#D6D2C9]'
              }`}
            >
              <div>
                <h2 id="pulpit-notes-title" className="font-editorial text-xl font-bold">
                  Notas Essenciais do Púlpito
                </h2>
                <p className={`text-xs mt-0.5 ${mutedTextCls}`}>
                  Apoio rápido para esta ministração
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotesDrawerOpen(false)}
                className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border ${controlBtnCls}`}
                aria-label="Fechar notas"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-7">
              {/* 1. Preacher's Personal Linked Notes */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className={`text-sm font-bold ${accentTextCls}`}>
                    Suas Anotações Pessoais ({linkedNotes.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddNoteInput((v) => !v)}
                    className={`min-h-[36px] inline-flex items-center gap-1 rounded-lg border px-3 py-1 text-xs font-semibold whitespace-nowrap ${controlBtnCls}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {showAddNoteInput ? 'Fechar' : 'Lembrete rápido'}
                  </button>
                </div>

                {showAddNoteInput && (
                  <form onSubmit={handleSaveQuickNote} className="space-y-2.5">
                    <textarea
                      rows={3}
                      value={quickNoteDraft}
                      onChange={(e) => setQuickNoteDraft(e.target.value)}
                      placeholder="Escreva um lembrete, ilustração ou aviso para o púlpito..."
                      className={`w-full rounded-xl border-2 p-3 text-base ${
                        isDark
                          ? 'bg-[#14181F] border-[#3A414D] text-[#FFFFFF] placeholder:text-[#9CA3AF]'
                          : 'bg-[#FFFFFF] border-[#B8B4AA] text-[#000000] placeholder:text-[#57534E]'
                      }`}
                    />
                    <button
                      type="submit"
                      className={`min-h-[44px] w-full rounded-lg text-sm font-bold ${primaryBtnCls}`}
                    >
                      Salvar lembrete offline
                    </button>
                  </form>
                )}

                {linkedNotes.length === 0 ? (
                  <p className={`text-base leading-relaxed ${mutedTextCls}`}>
                    Nenhuma anotação pessoal vinculada ainda. Use &ldquo;Lembrete rápido&rdquo; acima para registrar ilustrações, nomes ou avisos da igreja.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {linkedNotes.map((note) => (
                      <div
                        key={note.id}
                        className={`rounded-xl border-2 p-4 space-y-1.5 ${surfaceCls}`}
                      >
                        <p className="text-lg leading-relaxed whitespace-pre-line">
                          {note.content}
                        </p>
                        <div className={`text-xs font-mono tabular-nums opacity-75`}>
                          {note.updatedAt}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* 2. Support / Exegetical Commentary */}
              {parsed.supportNote && (
                <section
                  className={`pt-6 border-t space-y-2 ${
                    isDark ? 'border-[#282E38]' : 'border-[#D6D2C9]'
                  }`}
                >
                  <h3 className={`text-sm font-bold ${accentTextCls}`}>
                    Comentário de Apoio Ministerial
                  </h3>
                  <p className="text-lg leading-relaxed">
                    <RichBiblicalText
                      text={parsed.supportNote}
                      onOpenVerse={onOpenVerse}
                      buttonClassName={
                        isDark
                          ? '!text-[#F6C85F] !decoration-[#F6C85F]/60 font-semibold'
                          : '!text-[#0F2B52] !decoration-[#0F2B52]/50 font-semibold'
                      }
                    />
                  </p>
                </section>
              )}

              {/* 2b. Suggested Hymns (Liturgies) */}
              {parsed.suggestedHymnIds && parsed.suggestedHymnIds.length > 0 && onOpenHymn && (
                <section
                  className={`pt-6 border-t space-y-3 ${
                    isDark ? 'border-[#282E38]' : 'border-[#D6D2C9]'
                  }`}
                >
                  <h3 className={`text-sm font-bold ${accentTextCls}`}>
                    Hinos Sugeridos (toque para ver a letra)
                  </h3>
                  <div className="space-y-2">
                    {parsed.suggestedHymnIds.map((hid) => {
                      const h = getHymnById(hid);
                      if (!h) return null;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => onOpenHymn(h.id)}
                          className={`w-full text-left rounded-xl border px-4 py-3 flex items-center justify-between gap-3 transition-colors ${controlBtnCls}`}
                        >
                          <div className="min-w-0">
                            <div className={`text-xs font-mono font-bold ${accentTextCls}`}>
                              {h.hinario} · nº {h.number}
                            </div>
                            <div className="text-base font-bold truncate">{h.title}</div>
                          </div>
                          <Music className={`w-4 h-4 shrink-0 ${accentTextCls}`} />
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 3. All Clickable Biblical References */}
              {parsed.allReferences.length > 0 && (
                <section
                  className={`pt-6 border-t space-y-3 ${
                    isDark ? 'border-[#282E38]' : 'border-[#D6D2C9]'
                  }`}
                >
                  <h3 className={`text-sm font-bold ${accentTextCls}`}>
                    Referências Bíblicas (toque para ler)
                  </h3>
                  <VerseRefList
                    references={parsed.allReferences}
                    onOpenVerse={onOpenVerse}
                    className={`!text-base font-semibold gap-y-2 ${
                      isDark
                        ? '[&_button]:!text-[#F6C85F] [&_button]:!decoration-[#F6C85F]/60'
                        : '[&_button]:!text-[#0F2B52] [&_button]:!decoration-[#0F2B52]/50'
                    }`}
                  />
                </section>
              )}

              {/* 4. Quick Altar Call Models & Pulpit Illustrations (Melhoria 4) */}
              <section
                className={`pt-6 border-t space-y-3 ${
                  isDark ? 'border-[#282E38]' : 'border-[#D6D2C9]'
                }`}
              >
                <h3 className={`text-sm font-bold ${accentTextCls}`}>
                  Modelos Rápidos de Apelo Pastoral (Altar)
                </h3>
                <div className="space-y-2.5">
                  {PASTORAL_APPEAL_MODELS.map((ap) => (
                    <div
                      key={ap.id}
                      className={`rounded-xl border p-3.5 space-y-1.5 ${surfaceCls}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-bold uppercase tracking-wider ${accentTextCls}`}>
                          Apelo: {ap.category}
                        </span>
                        <span className={`text-xs font-mono ${mutedTextCls}`}>
                          {ap.keyVerseRef}
                        </span>
                      </div>
                      <p className="text-base leading-relaxed font-medium">
                        “{ap.conclusionText}”
                      </p>
                      <p className={`text-xs italic ${mutedTextCls}`}>
                        Direção: {ap.prayerDirection}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
