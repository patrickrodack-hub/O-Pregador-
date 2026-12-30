import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  Presentation,
  RotateCcw,
  Save,
  Sparkles,
  StickyNote,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { RichBiblicalText, VerseRefButton } from './VerseRefButton';
import { EbdLesson, EbdSlide, EbdSlideLayout } from '../types';
import { parseJsonResponseSafe } from '../utils/safeApiResponse';
import {
  buildDefaultSlidesForLesson,
  EBD_ARTWORK_LIBRARY,
  exportEbdSlidesToPdf,
  SlideThemeId,
} from '../utils/ebdSlidesBuilder';

interface EbdSlideDeckModalProps {
  lesson: EbdLesson;
  initialMode?: 'present' | 'edit';
  initialSlideIndex?: number;
  onSaveSlides: (slides: EbdSlide[]) => void;
  onOpenVerse: (ref: string) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

type TransitionStyle = 'slide' | 'fade' | 'zoom' | 'flip';

const THEME_CONFIG: Record<
  SlideThemeId,
  {
    label: string;
    stageBg: string;
    panelBg: string;
    border: string;
    kicker: string;
    title: string;
    body: string;
    muted: string;
    accentBg: string;
    accentText: string;
    verseBtn: string;
  }
> = {
  'cpad-blue': {
    label: 'Azul CPAD',
    stageBg: 'bg-gradient-to-br from-[#0E223D] via-[#153156] to-[#0B1A30] text-white',
    panelBg: 'bg-white/10 backdrop-blur-sm border-white/15',
    border: 'border-white/15',
    kicker: 'text-[#F2C76E]',
    title: 'text-white',
    body: 'text-slate-100',
    muted: 'text-slate-300',
    accentBg: 'bg-[#EAB858] text-[#0E223D]',
    accentText: 'text-[#F2C76E]',
    verseBtn: '!text-[#F2C76E] !decoration-[#F2C76E]/60 font-semibold',
  },
  midnight: {
    label: 'Púlpito Noturno',
    stageBg: 'bg-gradient-to-br from-[#0C0F14] via-[#131822] to-[#090C10] text-stone-100',
    panelBg: 'bg-white/[0.06] border-white/12',
    border: 'border-white/12',
    kicker: 'text-[#D9A959]',
    title: 'text-stone-50',
    body: 'text-stone-200',
    muted: 'text-stone-400',
    accentBg: 'bg-[#D9A959] text-[#111318]',
    accentText: 'text-[#D9A959]',
    verseBtn: '!text-[#E6BA6E] !decoration-[#E6BA6E]/60 font-semibold',
  },
  classic: {
    label: 'Editorial Clássico',
    stageBg: 'bg-gradient-to-br from-[#FAF8F5] via-[#F6F2EB] to-[#EFEAE0] text-stone-900',
    panelBg: 'bg-white/85 border-stone-200/90',
    border: 'border-stone-300/80',
    kicker: 'text-[#1E3A5F]',
    title: 'text-stone-900',
    body: 'text-stone-700',
    muted: 'text-stone-500',
    accentBg: 'bg-[#1E3A5F] text-white',
    accentText: 'text-[#1E3A5F]',
    verseBtn: '!text-[#1E3A5F] !decoration-[#1E3A5F]/50 font-semibold',
  },
  parchment: {
    label: 'Pergaminho Bíblico',
    stageBg: 'bg-gradient-to-br from-[#F7EEDB] via-[#F2E5C9] to-[#EAD7B3] text-[#2A1F13]',
    panelBg: 'bg-[#FCF7EB]/85 border-[#D1B88E]',
    border: 'border-[#CBB084]',
    kicker: 'text-[#7A3E12]',
    title: 'text-[#23180D]',
    body: 'text-[#3F2E1D]',
    muted: 'text-[#6D563C]',
    accentBg: 'bg-[#7A3E12] text-[#FCF7EB]',
    accentText: 'text-[#7A3E12]',
    verseBtn: '!text-[#7A3E12] !decoration-[#7A3E12]/50 font-semibold',
  },
};

const LAYOUT_LABELS: Record<EbdSlideLayout, string> = {
  cover: 'Capa com Arte',
  scripture: 'Texto Áureo',
  'split-image': 'Texto + Ilustração',
  topic: 'Tópico Expositivo',
  subsidy: 'Subsídio CPAD',
  dynamic: 'Dinâmica em Sala',
  quiz: 'Quiz Interativo',
  closing: 'Encerramento',
};

const TRANSITION_LABELS: Record<TransitionStyle, string> = {
  slide: 'Deslizar',
  fade: 'Fade Suave',
  zoom: 'Zoom',
  flip: 'Folhear',
};

function getSlideVariants(style: TransitionStyle) {
  if (style === 'fade') {
    return {
      enter: () => ({ opacity: 0, y: 12 }),
      center: { opacity: 1, y: 0 },
      exit: () => ({ opacity: 0, y: -12 }),
    };
  }
  if (style === 'zoom') {
    return {
      enter: () => ({ opacity: 0, scale: 0.94 }),
      center: { opacity: 1, scale: 1 },
      exit: () => ({ opacity: 0, scale: 1.04 }),
    };
  }
  if (style === 'flip') {
    return {
      enter: (dir: number) => ({ opacity: 0, rotateY: dir >= 0 ? 18 : -18, scale: 0.96 }),
      center: { opacity: 1, rotateY: 0, scale: 1 },
      exit: (dir: number) => ({ opacity: 0, rotateY: dir >= 0 ? -18 : 18, scale: 0.96 }),
    };
  }
  return {
    enter: (dir: number) => ({ opacity: 0, x: dir >= 0 ? 56 : -56 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => ({ opacity: 0, x: dir >= 0 ? -56 : 56 }),
  };
}

export const EbdSlideDeckModal: React.FC<EbdSlideDeckModalProps> = ({
  lesson,
  initialMode = 'present',
  initialSlideIndex = 0,
  onSaveSlides,
  onOpenVerse,
  onNotify,
  onClose,
}) => {
  const initialDeck = useMemo(
    () => (lesson.slides && lesson.slides.length > 0 ? lesson.slides : buildDefaultSlidesForLesson(lesson)),
    [lesson]
  );

  const [slides, setSlides] = useState<EbdSlide[]>(initialDeck);
  const [activeIndex, setActiveIndex] = useState(
    Math.max(0, Math.min(initialDeck.length - 1, initialSlideIndex))
  );
  const [direction, setDirection] = useState(1);
  const [mode, setMode] = useState<'present' | 'edit'>(initialMode);
  const [themeId, setThemeId] = useState<SlideThemeId>('cpad-blue');
  const [transitionStyle, setTransitionStyle] = useState<TransitionStyle>('slide');
  const [showNotes, setShowNotes] = useState(true);
  const [revealedQuizIds, setRevealedQuizIds] = useState<Record<string, boolean>>({});
  const [autoPlay, setAutoPlay] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const modalRootRef = useRef<HTMLDivElement | null>(null);
  const fileUploadRef = useRef<HTMLInputElement | null>(null);

  const currentSlide = slides[activeIndex] ?? slides[0];
  const theme = THEME_CONFIG[themeId];
  const variants = useMemo(() => getSlideVariants(transitionStyle), [transitionStyle]);

  const goTo = useCallback(
    (nextIndex: number) => {
      if (slides.length === 0) return;
      const clamped = Math.max(0, Math.min(slides.length - 1, nextIndex));
      setDirection(clamped >= activeIndex ? 1 : -1);
      setActiveIndex(clamped);
    },
    [activeIndex, slides.length]
  );

  const goNext = useCallback(() => {
    if (activeIndex < slides.length - 1) {
      goTo(activeIndex + 1);
    } else if (autoPlay) {
      goTo(0);
    }
  }, [activeIndex, slides.length, goTo, autoPlay]);

  const goPrev = useCallback(() => {
    if (activeIndex > 0) goTo(activeIndex - 1);
  }, [activeIndex, goTo]);

  // Keyboard shortcuts in presentation mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          onClose();
        }
      } else if (mode === 'present') {
        if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
          e.preventDefault();
          goNext();
        } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
          e.preventDefault();
          goPrev();
        } else if (e.key.toLowerCase() === 'n') {
          setShowNotes((v) => !v);
        } else if (e.key.toLowerCase() === 'f') {
          toggleFullscreen();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, goNext, goPrev, onClose]);

  // Autoplay interval
  useEffect(() => {
    if (!autoPlay || mode !== 'present') return;
    const id = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 9000);
    return () => window.clearInterval(id);
  }, [autoPlay, mode, slides.length]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && modalRootRef.current?.requestFullscreen) {
        await modalRootRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      onNotify('Tela cheia não permitida neste navegador; utilize a visualização ampliada.');
    }
  };

  const handleGenerateAiSlides = async () => {
    setIsGeneratingAi(true);
    try {
      const resp = await fetch('/api/generate-ebd-slides', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lesson,
          teachingStyle: `Dinâmico, Expositivo e Participativo (Classe ${lesson.classLevel} · Padrão CPAD)`,
        }),
      });
      const data = await parseJsonResponseSafe<{ error?: string; slides?: EbdSlide[] }>(
        resp,
        'Falha ao gerar slides com IA.'
      );
      if (!resp.ok || !Array.isArray(data.slides) || data.slides.length === 0) {
        throw new Error(data.error || 'Falha ao gerar slides com IA.');
      }
      setSlides(data.slides);
      setActiveIndex(0);
      setRevealedQuizIds({});
      setHasUnsavedChanges(true);
      onSaveSlides(data.slides);
      setHasUnsavedChanges(false);
      onNotify(`${data.slides.length} slides animados gerados com IA e salvos offline na lição!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sem conexão no momento.';
      onNotify(`${msg} Mantendo os slides offline da lição.`);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleRebuildOfflineSlides = () => {
    const rebuilt = buildDefaultSlidesForLesson(lesson);
    setSlides(rebuilt);
    setActiveIndex(0);
    setRevealedQuizIds({});
    setHasUnsavedChanges(true);
    onNotify('Apresentação reconstruída 100% offline a partir dos tópicos da lição.');
  };

  const handleSaveDeck = () => {
    onSaveSlides(slides);
    setHasUnsavedChanges(false);
    onNotify('Slides salvos offline nesta lição da EBD.');
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    try {
      await exportEbdSlidesToPdf(lesson, slides, themeId);
      onNotify('PDF widescreen (16:9) dos slides baixado com sucesso.');
    } catch {
      onNotify('Não foi possível exportar o PDF dos slides.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const updateCurrentSlide = (patch: Partial<EbdSlide>) => {
    setSlides((prev) =>
      prev.map((sl, i) => (i === activeIndex ? { ...sl, ...patch } : sl))
    );
    setHasUnsavedChanges(true);
  };

  const addSlideAfterCurrent = () => {
    const newSlide: EbdSlide = {
      id: `sl-custom-${Date.now()}`,
      layout: 'split-image',
      kicker: `Tópico Extra · Lição ${lesson.lessonNumber}`,
      title: 'Novo Ponto da Aula',
      body: 'Escreva aqui uma síntese clara e objetiva para projetar à classe.',
      bullets: ['Primeiro ponto prático', 'Segundo ponto com aplicação bíblica'],
      scriptureRef: lesson.goldenTextRef,
      imageUrl: EBD_ARTWORK_LIBRARY[0].url,
      speakerNotes: 'Anote aqui orientações para conduzir este slide em sala.',
    };
    setSlides((prev) => {
      const next = [...prev];
      next.splice(activeIndex + 1, 0, newSlide);
      return next;
    });
    setActiveIndex(activeIndex + 1);
    setHasUnsavedChanges(true);
  };

  const duplicateCurrentSlide = () => {
    if (!currentSlide) return;
    const copy: EbdSlide = {
      ...currentSlide,
      id: `sl-dup-${Date.now()}`,
      title: `${currentSlide.title} (Cópia)`,
    };
    setSlides((prev) => {
      const next = [...prev];
      next.splice(activeIndex + 1, 0, copy);
      return next;
    });
    setActiveIndex(activeIndex + 1);
    setHasUnsavedChanges(true);
  };

  const deleteSlideAt = (idx: number) => {
    if (slides.length <= 1) {
      onNotify('A apresentação precisa ter ao menos 1 slide.');
      return;
    }
    setSlides((prev) => prev.filter((_, i) => i !== idx));
    setActiveIndex((prev) => Math.max(0, Math.min(prev, slides.length - 2)));
    setHasUnsavedChanges(true);
  };

  const moveSlide = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= slides.length) return;
    setSlides((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
    setActiveIndex(target);
    setHasUnsavedChanges(true);
  };

  const handleUploadCustomImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 1100;
        const scale = img.width > maxW ? maxW / img.width : 1;
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        updateCurrentSlide({ imageUrl: compressed });
        onNotify('Imagem personalizada aplicada ao slide (salva offline).');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const renderSlideStageContent = (slide: EbdSlide) => {
    const isRevealed = Boolean(revealedQuizIds[slide.id]);

    // LAYOUT 1: COVER (Full cinematic background artwork + measured gradient scrim)
    if (slide.layout === 'cover') {
      return (
        <div className="relative h-full w-full overflow-hidden flex flex-col justify-end p-6 sm:p-10 lg:p-14">
          {slide.imageUrl && (
            <motion.img
              key={`${slide.id}-bg`}
              src={slide.imageUrl}
              alt={slide.title}
              referrerPolicy="no-referrer"
              initial={{ scale: 1.08, opacity: 0.7 }}
              animate={{ scale: 1.0, opacity: 1 }}
              transition={{ duration: 10, ease: 'easeOut' }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/25" />

          <div className="relative z-10 max-w-4xl space-y-4">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="text-xs sm:text-sm font-semibold tracking-wide text-[#F2C76E]"
            >
              {slide.kicker}
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="font-editorial text-2xl sm:text-4xl lg:text-5xl font-bold text-white leading-[1.12] text-balance"
            >
              {slide.title}
            </motion.h2>
            {slide.subtitle && (
              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="text-sm sm:text-lg lg:text-xl text-stone-200 max-w-3xl leading-relaxed"
              >
                {slide.subtitle}
              </motion.p>
            )}
            {slide.scriptureRef && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="pt-2 flex items-center gap-2 text-sm sm:text-base text-stone-200"
              >
                <BookOpen className="w-4 h-4 text-[#F2C76E]" />
                <span>Texto Áureo:</span>
                <VerseRefButton
                  reference={slide.scriptureRef}
                  onOpenVerse={onOpenVerse}
                  className="!text-[#F2C76E] !decoration-[#F2C76E]/70 font-semibold"
                />
              </motion.div>
            )}
          </div>
        </div>
      );
    }

    // LAYOUT 2: SCRIPTURE (Golden Text & Practical Truth focus with soft background art)
    if (slide.layout === 'scripture') {
      return (
        <div className="relative h-full w-full overflow-hidden flex flex-col justify-center p-6 sm:p-10 lg:p-14">
          {slide.imageUrl && (
            <motion.img
              src={slide.imageUrl}
              alt={slide.title}
              referrerPolicy="no-referrer"
              initial={{ scale: 1.0 }}
              animate={{ scale: 1.07 }}
              transition={{ duration: 14, ease: 'easeOut' }}
              className="absolute inset-0 w-full h-full object-cover opacity-15"
            />
          )}
          <div className="relative z-10 max-w-4xl mx-auto w-full space-y-6">
            <div className={`text-xs sm:text-sm font-semibold ${theme.kicker}`}>{slide.kicker}</div>
            <h2 className={`font-editorial text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight ${theme.title}`}>
              {slide.title}
            </h2>

            {slide.scriptureText && (
              <motion.blockquote
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.12 }}
                className={`rounded-xl border p-5 sm:p-7 ${theme.panelBg}`}
              >
                <p className={`font-editorial italic text-lg sm:text-2xl lg:text-[1.75rem] leading-relaxed ${theme.title}`}>
                  “{slide.scriptureText}”
                </p>
                {slide.scriptureRef && (
                  <footer className="mt-4 flex items-center gap-2 text-sm sm:text-base">
                    <span className={theme.muted}>Referência:</span>
                    <VerseRefButton
                      reference={slide.scriptureRef}
                      onOpenVerse={onOpenVerse}
                      className={theme.verseBtn}
                    />
                  </footer>
                )}
              </motion.blockquote>
            )}

            {slide.body && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.25 }}
                className={`text-sm sm:text-lg leading-relaxed ${theme.body}`}
              >
                <RichBiblicalText
                  text={slide.body}
                  onOpenVerse={onOpenVerse}
                  buttonClassName={theme.verseBtn}
                />
              </motion.div>
            )}
          </div>
        </div>
      );
    }

    // LAYOUT 3: INTERACTIVE QUIZ (Animated reveal for classroom participation)
    if (slide.layout === 'quiz') {
      return (
        <div className="relative h-full w-full overflow-hidden flex flex-col justify-center p-6 sm:p-10 lg:p-14">
          {slide.imageUrl && (
            <img
              src={slide.imageUrl}
              alt={slide.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-10"
            />
          )}
          <div className="relative z-10 max-w-4xl mx-auto w-full space-y-6">
            <div className="flex items-center justify-between gap-3">
              <span className={`inline-flex items-center gap-2 text-xs sm:text-sm font-semibold ${theme.kicker}`}>
                <HelpCircle className="w-4 h-4" />
                {slide.kicker}
              </span>
              <button
                type="button"
                onClick={() =>
                  setRevealedQuizIds((prev) => ({ ...prev, [slide.id]: !prev[slide.id] }))
                }
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-opacity hover:opacity-90 whitespace-nowrap ${theme.accentBg}`}
              >
                {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                {isRevealed ? 'Ocultar Resposta' : 'Revelar Resposta'}
              </button>
            </div>

            <div className={`rounded-2xl border p-6 sm:p-8 ${theme.panelBg}`}>
              <h2 className={`font-editorial text-xl sm:text-3xl lg:text-4xl font-bold leading-snug ${theme.title}`}>
                {slide.quizQuestion || slide.title}
              </h2>
            </div>

            <AnimatePresence mode="wait">
              {isRevealed ? (
                <motion.div
                  key="answer"
                  initial={{ opacity: 0, y: 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35 }}
                  className={`rounded-2xl border p-5 sm:p-7 space-y-3 ${theme.panelBg}`}
                >
                  <div className={`flex items-center gap-2 text-xs sm:text-sm font-bold ${theme.accentText}`}>
                    <Check className="w-4 h-4" />
                    <span>Gabarito Bíblico</span>
                  </div>
                  <p className={`text-base sm:text-xl leading-relaxed ${theme.body}`}>
                    <RichBiblicalText
                      text={slide.quizAnswer || slide.body || ''}
                      onOpenVerse={onOpenVerse}
                      buttonClassName={theme.verseBtn}
                    />
                  </p>
                  {slide.scriptureRef && (
                    <div className={`pt-2 border-t text-sm flex items-center gap-2 ${theme.border}`}>
                      <span className={theme.muted}>Base bíblica:</span>
                      <VerseRefButton
                        reference={slide.scriptureRef}
                        onOpenVerse={onOpenVerse}
                        className={theme.verseBtn}
                      />
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.p
                  key="prompt"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className={`text-sm sm:text-base italic ${theme.muted}`}
                >
                  Ouça a participação da classe e clique em “Revelar Resposta” para conferir a base bíblica.
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      );
    }

    // LAYOUT 4: SPLIT-IMAGE & CLOSING (2-column balanced visual slide with animated Ken Burns art)
    const showVisualColumn =
      Boolean(slide.imageUrl) &&
      (slide.layout === 'split-image' || slide.layout === 'closing' || slide.layout === 'dynamic');

    if (showVisualColumn && slide.imageUrl) {
      return (
        <div className="h-full w-full grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 p-6 sm:p-9 lg:p-12 items-center overflow-y-auto">
          <div className="lg:col-span-7 space-y-4">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className={`text-xs sm:text-sm font-semibold ${theme.kicker}`}
            >
              {slide.kicker}
            </motion.div>
            <motion.h2
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: 0.06 }}
              className={`font-editorial text-2xl sm:text-3xl lg:text-[2.35rem] font-bold leading-[1.15] text-balance ${theme.title}`}
            >
              {slide.title}
            </motion.h2>

            {slide.body && (
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.12 }}
                className={`text-sm sm:text-base lg:text-lg leading-relaxed ${theme.body}`}
              >
                <RichBiblicalText
                  text={slide.body}
                  onOpenVerse={onOpenVerse}
                  buttonClassName={theme.verseBtn}
                />
              </motion.p>
            )}

            {slide.bullets && slide.bullets.length > 0 && (
              <ul className="space-y-2.5 pt-1">
                {slide.bullets.map((b, idx) => (
                  <motion.li
                    key={idx}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.35, delay: 0.16 + idx * 0.08 }}
                    className={`rounded-lg border px-3.5 py-2.5 text-sm sm:text-base leading-snug ${theme.panelBg} ${theme.body}`}
                  >
                    <RichBiblicalText
                      text={b}
                      onOpenVerse={onOpenVerse}
                      buttonClassName={theme.verseBtn}
                    />
                  </motion.li>
                ))}
              </ul>
            )}

            {slide.scriptureRef && (
              <div className="pt-1 flex items-center gap-2 text-xs sm:text-sm">
                <BookOpen className={`w-4 h-4 ${theme.accentText}`} />
                <span className={theme.muted}>Referência principal:</span>
                <VerseRefButton
                  reference={slide.scriptureRef}
                  onOpenVerse={onOpenVerse}
                  className={theme.verseBtn}
                />
              </div>
            )}
          </div>

          <div className="lg:col-span-5 h-48 sm:h-64 lg:h-full max-h-[420px] rounded-2xl overflow-hidden border border-white/15 relative shadow-lg">
            <motion.img
              key={`${slide.id}-side-img`}
              src={slide.imageUrl}
              alt={slide.title}
              referrerPolicy="no-referrer"
              initial={{ scale: 1.0 }}
              animate={{ scale: 1.08 }}
              transition={{ duration: 12, ease: 'easeOut' }}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />
          </div>
        </div>
      );
    }

    // LAYOUT 5: TOPIC & SUBSIDY (Clean editorial typography + structured points)
    return (
      <div className="relative h-full w-full overflow-y-auto flex flex-col justify-center p-6 sm:p-10 lg:p-14">
        {slide.imageUrl && (
          <img
            src={slide.imageUrl}
            alt={slide.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-[0.09] pointer-events-none"
          />
        )}
        <div className="relative z-10 max-w-5xl mx-auto w-full space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`text-xs sm:text-sm font-semibold ${theme.kicker}`}>{slide.kicker}</span>
            {slide.scriptureRef && (
              <VerseRefButton
                reference={slide.scriptureRef}
                onOpenVerse={onOpenVerse}
                className={`text-xs sm:text-sm ${theme.verseBtn}`}
              />
            )}
          </div>

          <motion.h2
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className={`font-editorial text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight text-balance ${theme.title}`}
          >
            {slide.title}
          </motion.h2>

          {slide.body && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className={`text-sm sm:text-lg leading-relaxed max-w-4xl ${theme.body}`}
            >
              <RichBiblicalText
                text={slide.body}
                onOpenVerse={onOpenVerse}
                buttonClassName={theme.verseBtn}
              />
            </motion.p>
          )}

          {slide.bullets && slide.bullets.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {slide.bullets.map((b, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: 0.14 + idx * 0.08 }}
                  className={`rounded-xl border p-4 text-sm sm:text-base leading-relaxed ${theme.panelBg} ${theme.body}`}
                >
                  <span className={`font-mono text-xs font-bold mr-2 tabular-nums ${theme.accentText}`}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <RichBiblicalText
                    text={b}
                    onOpenVerse={onOpenVerse}
                    buttonClassName={theme.verseBtn}
                  />
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      ref={modalRootRef}
      className="fixed inset-0 z-50 flex flex-col bg-[#0E1117] text-stone-100 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`Slides Animados da EBD — ${lesson.title}`}
    >
      {/* Top Studio / Presenter Bar */}
      <header className="shrink-0 border-b border-stone-800 bg-[#141821] px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-800/80 px-3 py-1.5 text-xs font-semibold text-stone-200 hover:bg-stone-700 transition-colors whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>Fechar</span>
          </button>

          <div className="min-w-0 hidden md:block">
            <div className="text-xs font-semibold text-stone-100 truncate max-w-[300px]">
              Lição {lesson.lessonNumber} — {lesson.title}
            </div>
            <div className="text-[11px] text-stone-400 font-mono tabular-nums">
              {slides.length} slides · Classe {lesson.classLevel}
              {hasUnsavedChanges ? ' · Alterações não salvas' : ''}
            </div>
          </div>
        </div>

        {/* Mode Switch: Present vs Edit */}
        <div className="inline-flex items-center rounded-lg bg-stone-900 border border-stone-700 p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setMode('present')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'present'
                ? 'bg-[#D4A359] text-[#111318]'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>Apresentar</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoPlay(false);
              setMode('edit');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'edit'
                ? 'bg-[#D4A359] text-[#111318]'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Editar Slides</span>
          </button>
        </div>

        {/* Right Controls: AI Generate, Theme, Animation, Save, PDF, Fullscreen */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleGenerateAiSlides}
            disabled={isGeneratingAi}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] hover:bg-[#274B7A] text-white px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap"
            title="Gerar nova apresentação dinâmica e personalizada com IA"
          >
            {isGeneratingAi ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#F2C76E]" />
            )}
            <span className="hidden sm:inline">
              {isGeneratingAi ? 'Criando Slides...' : 'Gerar com IA'}
            </span>
          </button>

          <select
            value={themeId}
            onChange={(e) => setThemeId(e.target.value as SlideThemeId)}
            aria-label="Tema visual dos slides"
            className="rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-xs text-stone-200 focus:outline-none focus:border-[#D4A359]"
          >
            {(Object.keys(THEME_CONFIG) as SlideThemeId[]).map((id) => (
              <option key={id} value={id}>
                Tema: {THEME_CONFIG[id].label}
              </option>
            ))}
          </select>

          <select
            value={transitionStyle}
            onChange={(e) => setTransitionStyle(e.target.value as TransitionStyle)}
            aria-label="Animação de transição"
            className="hidden sm:block rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-xs text-stone-200 focus:outline-none focus:border-[#D4A359]"
          >
            {(Object.keys(TRANSITION_LABELS) as TransitionStyle[]).map((st) => (
              <option key={st} value={st}>
                Animação: {TRANSITION_LABELS[st]}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleSaveDeck}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-800/80 px-2.5 py-1.5 text-xs font-medium text-stone-200 hover:bg-stone-700 whitespace-nowrap"
            title="Salvar apresentação offline nesta lição"
          >
            <Save className="w-3.5 h-3.5 text-[#D4A359]" />
            <span className="hidden xl:inline">Salvar Offline</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-800/80 px-2.5 py-1.5 text-xs font-medium text-stone-200 hover:bg-stone-700 disabled:opacity-50 whitespace-nowrap"
            title="Baixar slides em PDF widescreen 16:9"
          >
            {isExportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span className="hidden lg:inline">PDF 16:9</span>
          </button>

          {mode === 'present' && (
            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center justify-center rounded-lg border border-stone-700 bg-stone-800/80 p-1.5 text-stone-200 hover:bg-stone-700"
              title="Alternar tela cheia (F)"
              aria-label="Alternar tela cheia"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          )}
        </div>
      </header>

      {/* BODY */}
      {mode === 'present' ? (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {/* Main Animated 16:9 Projection Stage */}
          <div className="flex-1 flex items-center justify-center p-3 sm:p-5 lg:p-6 min-h-0 relative">
            {/* Left Prev Overlay Button */}
            <button
              type="button"
              onClick={goPrev}
              disabled={activeIndex === 0}
              className="hidden md:inline-flex absolute left-4 lg:left-6 z-20 h-11 w-11 items-center justify-center rounded-full border border-stone-700/80 bg-stone-900/80 text-white hover:bg-stone-800 disabled:opacity-25 transition-opacity"
              aria-label="Slide anterior"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="w-full max-w-[1160px] h-full max-h-full flex items-center justify-center">
              <div
                className={`relative w-full aspect-[16/9] max-h-full rounded-2xl overflow-hidden border border-stone-700/80 shadow-2xl ${theme.stageBg}`}
                style={{ perspective: 1200 }}
              >
                <AnimatePresence mode="wait" custom={direction}>
                  {currentSlide && (
                    <motion.div
                      key={currentSlide.id}
                      custom={direction}
                      variants={variants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0"
                    >
                      {renderSlideStageContent(currentSlide)}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Subtle slide counter bottom-right */}
                <div className="absolute bottom-3 right-4 z-20 text-[11px] font-mono tabular-nums px-2 py-0.5 rounded bg-black/35 text-white/90 pointer-events-none">
                  {activeIndex + 1} / {slides.length}
                </div>
              </div>
            </div>

            {/* Right Next Overlay Button */}
            <button
              type="button"
              onClick={goNext}
              disabled={activeIndex === slides.length - 1 && !autoPlay}
              className="hidden md:inline-flex absolute right-4 lg:right-6 z-20 h-11 w-11 items-center justify-center rounded-full border border-stone-700/80 bg-stone-900/80 text-white hover:bg-stone-800 disabled:opacity-25 transition-opacity"
              aria-label="Próximo slide"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Optional Teacher Speaker Notes Bar */}
          {showNotes && currentSlide && (
            <div className="shrink-0 border-t border-stone-800 bg-[#151A24] px-4 sm:px-6 py-2.5">
              <div className="max-w-5xl mx-auto flex items-start gap-3 text-xs sm:text-sm">
                <StickyNote className="w-4 h-4 text-[#D4A359] shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-[#D4A359] mr-2">Nota do Professor:</span>
                  <span className="text-stone-300 leading-relaxed">{currentSlide.speakerNotes}</span>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Presenter Controls + Filmstrip Navigator */}
          <footer className="shrink-0 border-t border-stone-800 bg-[#11151D] px-3 sm:px-5 py-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 max-w-6xl mx-auto">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={activeIndex === 0}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-800 px-3 py-1.5 text-xs font-semibold text-stone-100 hover:bg-stone-700 disabled:opacity-35 whitespace-nowrap"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Anterior</span>
                </button>
                <span className="font-mono text-xs text-stone-400 tabular-nums px-1">
                  Slide {activeIndex + 1} de {slides.length}
                </span>
                <button
                  type="button"
                  onClick={goNext}
                  disabled={activeIndex === slides.length - 1 && !autoPlay}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#D4A359] text-[#111318] px-3.5 py-1.5 text-xs font-bold hover:opacity-90 disabled:opacity-35 whitespace-nowrap"
                >
                  <span>Próximo</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAutoPlay((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                    autoPlay
                      ? 'border-[#D4A359] bg-[#D4A359]/15 text-[#F2C76E]'
                      : 'border-stone-700 bg-stone-800 text-stone-300 hover:bg-stone-700'
                  }`}
                >
                  {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{autoPlay ? 'Pausar Auto' : 'Autoplay'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowNotes((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                    showNotes
                      ? 'border-[#D4A359] bg-[#D4A359]/15 text-[#F2C76E]'
                      : 'border-stone-700 bg-stone-800 text-stone-300 hover:bg-stone-700'
                  }`}
                >
                  <StickyNote className="w-3.5 h-3.5" />
                  <span>Notas (N)</span>
                </button>
              </div>
            </div>

            {/* Slide Filmstrip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 max-w-6xl mx-auto">
              {slides.map((sl, idx) => {
                const active = idx === activeIndex;
                return (
                  <button
                    key={sl.id}
                    type="button"
                    onClick={() => goTo(idx)}
                    className={`shrink-0 w-36 text-left rounded-lg border px-2.5 py-1.5 transition-colors ${
                      active
                        ? 'border-[#D4A359] bg-[#D4A359]/15 text-white'
                        : 'border-stone-800 bg-stone-900/70 text-stone-400 hover:border-stone-700 hover:text-stone-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono tabular-nums opacity-80">
                      <span>{String(idx + 1).padStart(2, '0')}</span>
                      <span className="truncate ml-1">{LAYOUT_LABELS[sl.layout]}</span>
                    </div>
                    <div className="text-[11px] font-medium truncate mt-0.5">{sl.title}</div>
                  </button>
                );
              })}
            </div>
          </footer>
        </div>
      ) : (
        /* EDIT & CUSTOMIZE STUDIO MODE */
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* Left Slide List */}
          <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-stone-800 bg-[#12161F] flex flex-col min-h-0 max-h-56 lg:max-h-none">
            <div className="p-3 border-b border-stone-800 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-stone-300 inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#D4A359]" />
                Roteiro ({slides.length})
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleRebuildOfflineSlides}
                  className="p-1.5 rounded-md border border-stone-700 text-stone-300 hover:bg-stone-800"
                  title="Restaurar slides padrão da lição (offline)"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={addSlideAfterCurrent}
                  className="inline-flex items-center gap-1 rounded-md bg-[#D4A359] text-[#111318] px-2.5 py-1 text-xs font-bold hover:opacity-90"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Novo</span>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
              {slides.map((sl, idx) => {
                const active = idx === activeIndex;
                return (
                  <div
                    key={sl.id}
                    onClick={() => setActiveIndex(idx)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setActiveIndex(idx);
                    }}
                    className={`group rounded-lg border p-2.5 cursor-pointer transition-colors ${
                      active
                        ? 'border-[#D4A359] bg-[#D4A359]/10'
                        : 'border-stone-800 bg-stone-900/60 hover:border-stone-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[11px] font-bold text-[#D4A359] tabular-nums">
                        {String(idx + 1).padStart(2, '0')} · {LAYOUT_LABELS[sl.layout]}
                      </span>
                      <div className="flex items-center gap-0.5 opacity-80">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveSlide(idx, -1);
                          }}
                          disabled={idx === 0}
                          className="p-1 hover:text-white disabled:opacity-25"
                          title="Mover para cima"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveSlide(idx, 1);
                          }}
                          disabled={idx === slides.length - 1}
                          className="p-1 hover:text-white disabled:opacity-25"
                          title="Mover para baixo"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteSlideAt(idx);
                          }}
                          className="p-1 hover:text-red-400"
                          title="Remover slide"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-stone-100 truncate mt-1">
                      {sl.title}
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Right Editor Form + Live Preview */}
          <div className="lg:col-span-9 overflow-y-auto p-4 sm:p-6 space-y-6 bg-[#0F131B]">
            {currentSlide && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-800">
                  <div>
                    <h3 className="font-editorial text-lg font-bold text-white">
                      Editando Slide {activeIndex + 1} de {slides.length}
                    </h3>
                    <p className="text-xs text-stone-400">
                      Personalize o texto, escolha uma ilustração bíblica temática ou envie sua própria imagem.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={duplicateCurrentSlide}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-800 px-3 py-1.5 text-xs font-medium text-stone-200 hover:bg-stone-700"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Duplicar
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveDeck}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4A359] text-[#111318] px-4 py-1.5 text-xs font-bold hover:opacity-90"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Salvar Alterações Offline
                    </button>
                  </div>
                </div>

                {/* Live Mini Preview */}
                <div
                  className={`relative w-full max-w-2xl aspect-[16/9] rounded-xl overflow-hidden border border-stone-700 shadow-lg ${theme.stageBg}`}
                >
                  <div className="scale-[0.75] origin-top-left w-[133.33%] h-[133.33%] pointer-events-none">
                    {renderSlideStageContent(currentSlide)}
                  </div>
                </div>

                {/* Form Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-4xl">
                  <div>
                    <label className="block text-xs font-medium text-stone-300 mb-1">
                      Layout do Slide
                    </label>
                    <select
                      value={currentSlide.layout}
                      onChange={(e) =>
                        updateCurrentSlide({ layout: e.target.value as EbdSlideLayout })
                      }
                      className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
                    >
                      {(Object.keys(LAYOUT_LABELS) as EbdSlideLayout[]).map((ly) => (
                        <option key={ly} value={ly}>
                          {LAYOUT_LABELS[ly]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-300 mb-1">
                      Etiqueta / Subtítulo Superior
                    </label>
                    <input
                      type="text"
                      value={currentSlide.kicker}
                      onChange={(e) => updateCurrentSlide({ kicker: e.target.value })}
                      className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-stone-300 mb-1">
                      Título do Slide
                    </label>
                    <input
                      type="text"
                      value={currentSlide.title}
                      onChange={(e) => updateCurrentSlide({ title: e.target.value })}
                      className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
                    />
                  </div>

                  {currentSlide.layout === 'quiz' ? (
                    <>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-stone-300 mb-1">
                          Pergunta do Quiz
                        </label>
                        <textarea
                          rows={2}
                          value={currentSlide.quizQuestion ?? ''}
                          onChange={(e) => updateCurrentSlide({ quizQuestion: e.target.value })}
                          className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-stone-300 mb-1">
                          Resposta (revelada ao clicar)
                        </label>
                        <textarea
                          rows={2}
                          value={currentSlide.quizAnswer ?? ''}
                          onChange={(e) => updateCurrentSlide({ quizAnswer: e.target.value })}
                          className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-stone-300 mb-1">
                          Texto Principal / Síntese
                        </label>
                        <textarea
                          rows={3}
                          value={currentSlide.body ?? ''}
                          onChange={(e) => updateCurrentSlide({ body: e.target.value })}
                          className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-stone-300 mb-1">
                          Tópicos / Pontos do Slide (um por linha)
                        </label>
                        <textarea
                          rows={4}
                          value={(currentSlide.bullets ?? []).join('\n')}
                          onChange={(e) =>
                            updateCurrentSlide({
                              bullets: e.target.value
                                .split('\n')
                                .map((l) => l.trim())
                                .filter(Boolean),
                            })
                          }
                          className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
                        />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-stone-300 mb-1">
                      Referência Bíblica Clicável
                    </label>
                    <input
                      type="text"
                      value={currentSlide.scriptureRef ?? ''}
                      onChange={(e) => updateCurrentSlide({ scriptureRef: e.target.value })}
                      placeholder="Ex.: Atos 2.4"
                      className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
                    />
                  </div>

                  {currentSlide.layout === 'scripture' && (
                    <div>
                      <label className="block text-xs font-medium text-stone-300 mb-1">
                        Texto do Versículo em Destaque
                      </label>
                      <input
                        type="text"
                        value={currentSlide.scriptureText ?? ''}
                        onChange={(e) => updateCurrentSlide({ scriptureText: e.target.value })}
                        className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
                      />
                    </div>
                  )}

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-stone-300 mb-1">
                      Nota do Professor (exibida apenas no painel do apresentador)
                    </label>
                    <textarea
                      rows={2}
                      value={currentSlide.speakerNotes}
                      onChange={(e) => updateCurrentSlide({ speakerNotes: e.target.value })}
                      className="w-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100"
                    />
                  </div>
                </div>

                {/* Curated Biblical Artwork Picker + Custom Image Upload */}
                <div className="max-w-4xl space-y-3 pt-2 border-t border-stone-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-stone-200 inline-flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-[#D4A359]" />
                      Ilustração Bíblica do Slide (Acervo Offline)
                    </span>
                    <div>
                      <input
                        ref={fileUploadRef}
                        type="file"
                        accept="image/*"
                        onChange={handleUploadCustomImage}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileUploadRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-800 px-3 py-1.5 text-xs font-medium text-stone-200 hover:bg-stone-700"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Enviar imagem do computador
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
                    {EBD_ARTWORK_LIBRARY.map((art) => {
                      const selected = currentSlide.imageUrl === art.url;
                      return (
                        <button
                          key={art.key}
                          type="button"
                          onClick={() => updateCurrentSlide({ imageUrl: art.url })}
                          className={`group rounded-lg overflow-hidden border text-left transition-all ${
                            selected
                              ? 'border-[#D4A359] ring-2 ring-[#D4A359]/40'
                              : 'border-stone-800 hover:border-stone-600'
                          }`}
                        >
                          <div className="aspect-[16/10] w-full overflow-hidden bg-stone-900">
                            <img
                              src={art.url}
                              alt={art.label}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                          </div>
                          <div className="p-1.5 bg-stone-900/90">
                            <div className="text-[11px] font-semibold text-stone-200 truncate">
                              {art.label}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
