import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  Circle,
  Compass,
  Eye,
  EyeOff,
  HelpCircle,
  Lightbulb,
  Loader2,
  Plus,
  Printer,
  Scale,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { RichBiblicalText, VerseRefButton, VerseRefList } from '../components/VerseRefButton';
import {
  DOCTRINE_CATEGORIES,
  DoctrineCategory,
  DoctrineLevel,
  DoctrineStudy,
  FontSizeScale,
  PersonalNote,
} from '../types';
import { formatStudyPlainText, shareOrCopyText } from '../utils/exportHelpers';
import { buildStudyPrintDoc, PrintableDocument } from '../utils/printEngine';
import { parseJsonResponseSafe } from '../utils/safeApiResponse';

interface DoctrinesModuleProps {
  studies: DoctrineStudy[];
  selectedId: string | null;
  onSelect: (study: DoctrineStudy | null) => void;
  onSaveStudy: (study: DoctrineStudy) => void;
  onDeleteStudy: (id: string) => void;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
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

type DetailTab = 'exposition' | 'apologetics' | 'glossary' | 'assessment';

const DOCTRINE_LEVELS: DoctrineLevel[] = ['Fundamentos', 'Intermediário', 'Avançado'];
const PROGRESS_STORAGE_KEY = 'pulpito_doctrine_progress_v1';

const READING_SCALE_CLASS: Record<FontSizeScale, string> = {
  sm: 'reading-sm',
  md: 'reading-md',
  lg: 'reading-lg',
  xl: 'reading-xl',
};

function loadProgressMap(): Record<string, number[]> {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveProgressMap(map: Record<string, number[]>) {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export const DoctrinesModule: React.FC<DoctrinesModuleProps> = ({
  studies,
  selectedId,
  onSelect,
  onSaveStudy,
  onDeleteStudy,
  isFavorite,
  onToggleFavorite,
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
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'Todas' | DoctrineCategory>('Todas');
  const [activeLevel, setActiveLevel] = useState<'Todos' | DoctrineLevel>('Todos');
  const [activeTab, setActiveTab] = useState<DetailTab>('exposition');
  const [progressMap, setProgressMap] = useState<Record<string, number[]>>(() => loadProgressMap());
  const [revealedChecks, setRevealedChecks] = useState<Record<number, boolean>>({});
  const [glossaryFilter, setGlossaryFilter] = useState('');
  const [quickNote, setQuickNote] = useState('');

  // Manual composer state
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newCategory, setNewCategory] = useState<DoctrineCategory>('Doutrina de Deus');
  const [newLevel, setNewLevel] = useState<DoctrineLevel>('Fundamentos');
  const [newGoldenRef, setNewGoldenRef] = useState('');
  const [newGoldenText, setNewGoldenText] = useState('');
  const [newObjective, setNewObjective] = useState('');
  const [newHighlights, setNewHighlights] = useState('');
  const [newSec1Heading, setNewSec1Heading] = useState('1. Fundamento Bíblico');
  const [newSec1Body, setNewSec1Body] = useState('');
  const [newSec1KeyPoint, setNewSec1KeyPoint] = useState('');
  const [newSec1Refs, setNewSec1Refs] = useState('');
  const [newSec2Heading, setNewSec2Heading] = useState('2. Desenvolvimento e Aplicação');
  const [newSec2Body, setNewSec2Body] = useState('');
  const [newSec2KeyPoint, setNewSec2KeyPoint] = useState('');
  const [newSec2Refs, setNewSec2Refs] = useState('');

  // AI Deep Study Generator Modal state
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiTheme, setAiTheme] = useState('');
  const [aiCategory, setAiCategory] = useState<DoctrineCategory>('Doutrina da Salvação');
  const [aiLevel, setAiLevel] = useState<DoctrineLevel>('Intermediário');
  const [aiVerse, setAiVerse] = useState('');
  const [aiNotes, setAiNotes] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const selectedStudy = useMemo(
    () => studies.find((s) => s.id === selectedId) ?? null,
    [studies, selectedId]
  );

  // Reset detail-local UI state when switching studies
  useEffect(() => {
    setActiveTab('exposition');
    setRevealedChecks({});
    setGlossaryFilter('');
  }, [selectedId]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { Todas: studies.length };
    for (const cat of DOCTRINE_CATEGORIES) counts[cat] = 0;
    for (const st of studies) {
      counts[st.category] = (counts[st.category] || 0) + 1;
    }
    return counts;
  }, [studies]);

  const filteredStudies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return studies.filter((st) => {
      if (activeCategory !== 'Todas' && st.category !== activeCategory) return false;
      if (activeLevel !== 'Todos' && (st.level || 'Fundamentos') !== activeLevel) return false;
      if (!q) return true;
      return (
        st.title.toLowerCase().includes(q) ||
        (st.subtitle || '').toLowerCase().includes(q) ||
        st.category.toLowerCase().includes(q) ||
        st.objective.toLowerCase().includes(q) ||
        st.goldenTextRef.toLowerCase().includes(q) ||
        (st.centralHighlights || []).some((h) => h.toLowerCase().includes(q)) ||
        st.sections.some(
          (sec) =>
            sec.heading.toLowerCase().includes(q) ||
            sec.body.toLowerCase().includes(q) ||
            sec.scriptures.some((r) => r.toLowerCase().includes(q))
        ) ||
        st.keyTerms.some(
          (k) => k.term.toLowerCase().includes(q) || k.definition.toLowerCase().includes(q)
        )
      );
    });
  }, [studies, searchQuery, activeCategory, activeLevel]);

  const toggleSectionCompleted = (studyId: string, secIdx: number) => {
    setProgressMap((prev) => {
      const current = prev[studyId] ?? [];
      const exists = current.includes(secIdx);
      const updated = exists
        ? current.filter((i) => i !== secIdx)
        : [...current, secIdx].sort((a, b) => a - b);
      const next = { ...prev, [studyId]: updated };
      saveProgressMap(next);
      return next;
    });
  };

  const scrollToSection = (idx: number) => {
    const el = document.getElementById(`doctrine-sec-${idx}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleShare = async (study: DoctrineStudy) => {
    const res = await shareOrCopyText(study.title, formatStudyPlainText(study));
    if (res === 'shared') onNotify('Estudo compartilhado.');
    else if (res === 'copied') onNotify('Estudo completo copiado para a área de transferência.');
    else onNotify('Não foi possível copiar o estudo.');
  };

  const handleCreateManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSec1Body.trim()) {
      onNotify('Informe o título e o conteúdo principal do estudo.');
      return;
    }

    const sections: DoctrineStudy['sections'] = [
      {
        heading: newSec1Heading.trim() || '1. Desenvolvimento Bíblico',
        body: newSec1Body.trim(),
        keyPoint: newSec1KeyPoint.trim() || undefined,
        scriptures: newSec1Refs
          .split(/[;,]/)
          .map((r) => r.trim())
          .filter(Boolean),
      },
    ];

    if (newSec2Body.trim()) {
      sections.push({
        heading: newSec2Heading.trim() || '2. Desenvolvimento e Aplicação',
        body: newSec2Body.trim(),
        keyPoint: newSec2KeyPoint.trim() || undefined,
        scriptures: newSec2Refs
          .split(/[;,]/)
          .map((r) => r.trim())
          .filter(Boolean),
      });
    }

    const highlights = newHighlights
      .split('\n')
      .map((line) => line.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);

    const created: DoctrineStudy = {
      id: `doc-custom-${Date.now()}`,
      title: newTitle.trim(),
      subtitle: newSubtitle.trim() || undefined,
      level: newLevel,
      category: newCategory,
      goldenText: newGoldenText.trim() || 'Toda a Escritura é divinamente inspirada.',
      goldenTextRef: newGoldenRef.trim() || '2 Timóteo 3:16',
      objective: newObjective.trim() || 'Aprofundar o conhecimento bíblico e a aplicação na igreja.',
      centralHighlights: highlights.length > 0 ? highlights : undefined,
      sections,
      keyTerms: [],
      reviewQuestions: ['Como este ensino fortalece nossa fé e conduta cristã diária?'],
      references: ['Estudo Doutrinário autoral salvo localmente'],
      estimatedReadMinutes: Math.max(5, Math.round((newSec1Body.length + newSec2Body.length) / 380)),
      isCustom: true,
      sourceType: 'manual',
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    onSaveStudy(created);
    onSelect(created);
    setCreating(false);
    setNewTitle('');
    setNewSubtitle('');
    setNewGoldenRef('');
    setNewGoldenText('');
    setNewObjective('');
    setNewHighlights('');
    setNewSec1Heading('1. Fundamento Bíblico');
    setNewSec1Body('');
    setNewSec1KeyPoint('');
    setNewSec1Refs('');
    setNewSec2Heading('2. Desenvolvimento e Aplicação');
    setNewSec2Body('');
    setNewSec2KeyPoint('');
    setNewSec2Refs('');
    onNotify('Estudo doutrinário salvo offline.');
  };

  const handleGenerateAiStudy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTheme.trim() && !aiVerse.trim()) {
      setAiError('Informe um tema doutrinário ou uma passagem bíblica base.');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/generate-material', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          materialType: 'study',
          theme: aiTheme.trim(),
          doctrineCategory: aiCategory,
          level: aiLevel,
          verse: aiVerse.trim(),
          pastorNotes: aiNotes.trim(),
        }),
      });
      const data = await parseJsonResponseSafe<{ error?: string; study?: DoctrineStudy }>(
        resp,
        'Não foi possível gerar o estudo doutrinário agora.'
      );
      if (!resp.ok || !data?.study) {
        throw new Error(data?.error || 'Não foi possível gerar o estudo doutrinário agora.');
      }
      const generated: DoctrineStudy = {
        ...data.study,
        id: `doc-ai-${Date.now()}`,
        category: aiCategory,
        level: data.study.level || aiLevel,
        isCustom: true,
        sourceType: 'generated',
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      onSaveStudy(generated);
      onSelect(generated);
      setAiModalOpen(false);
      setAiTheme('');
      setAiVerse('');
      setAiNotes('');
      onNotify('Estudo doutrinário aprofundado gerado e salvo offline!');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Erro ao conectar com o gerador.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAddNote = (study: DoctrineStudy) => {
    if (!quickNote.trim()) return;
    onSaveNote({
      id: `note-${Date.now()}`,
      title: `Anotação: ${study.title}`,
      category: study.category,
      content: quickNote.trim(),
      linkedItemId: study.id,
      linkedItemType: 'estudo',
      linkedItemTitle: study.title,
      updatedAt: new Date().toISOString(),
    });
    setQuickNote('');
    onNotify('Anotação salva offline.');
  };

  // ===================== DETAIL VIEW =====================
  if (selectedStudy) {
    const studyNotes = notes.filter((n) => n.linkedItemId === selectedStudy.id);
    const completedList = progressMap[selectedStudy.id] ?? [];
    const totalSections = selectedStudy.sections.length;
    const completedCount = completedList.filter((i) => i < totalSections).length;
    const progressPct = totalSections > 0 ? Math.round((completedCount / totalSections) * 100) : 0;

    // Consolidated deduplicated scripture list
    const allScriptures = Array.from(
      new Set([
        selectedStudy.goldenTextRef,
        ...selectedStudy.sections.flatMap((sec) => [
          ...sec.scriptures,
          ...(sec.subpoints?.map((sp) => sp.ref).filter((r): r is string => Boolean(r)) ?? []),
        ]),
        ...(selectedStudy.commonErrors?.flatMap((err) =>
          err.ref
            .split(';')
            .map((r) => r.trim())
            .filter(Boolean)
        ) ?? []),
      ])
    ).filter(Boolean);

    const filteredGlossary = selectedStudy.keyTerms.filter((k) => {
      if (!glossaryFilter.trim()) return true;
      const q = glossaryFilter.toLowerCase();
      return (
        k.term.toLowerCase().includes(q) ||
        (k.original || '').toLowerCase().includes(q) ||
        k.definition.toLowerCase().includes(q)
      );
    });

    const checksCount = selectedStudy.studyChecks?.length ?? 0;
    const revealedCount = Object.values(revealedChecks).filter(Boolean).length;
    const allChecksRevealed = checksCount > 0 && revealedCount >= checksCount;

    const tabs: { id: DetailTab; label: string; count?: number; icon: React.ReactNode }[] = [
      {
        id: 'exposition',
        label: 'Exposição & Síntese',
        count: totalSections,
        icon: <BookOpen className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'apologetics',
        label: 'Defesa da Fé',
        count: selectedStudy.commonErrors?.length ?? 0,
        icon: <ShieldAlert className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'glossary',
        label: 'Glossário & Base Bíblica',
        count: selectedStudy.keyTerms.length + allScriptures.length,
        icon: <BookMarked className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'assessment',
        label: 'Autoavaliação & Debate',
        count: checksCount + selectedStudy.reviewQuestions.length,
        icon: <HelpCircle className="w-4 h-4 shrink-0" />,
      },
    ];

    return (
      <div className={`max-w-4xl mx-auto ${READING_SCALE_CLASS[fontSize]}`}>
        {/* Top Action Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-[#E2DDD3] dark:border-[#242B35]">
          <button
            onClick={() => onSelect(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#555B66] dark:text-[#A3AAB7] hover:text-[#1E3A5F] dark:hover:text-[#D4A359] whitespace-nowrap transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Todos os Estudos
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onToggleReadingMode}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                readingMode
                  ? 'bg-[#1E3A5F] text-white'
                  : 'border border-[#E2DDD3] dark:border-[#2A313D] hover:bg-[#F3EFE8] dark:hover:bg-[#1E242E]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Modo Livro / Púlpito
            </button>
            <button
              onClick={() => onToggleFavorite(selectedStudy.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors ${
                isFavorite(selectedStudy.id)
                  ? 'border-[#D4A359] text-[#9C6E21] dark:text-[#D4A359] bg-[#D4A359]/10'
                  : 'border-[#E2DDD3] dark:border-[#2A313D] hover:bg-[#F3EFE8] dark:hover:bg-[#1E242E]'
              }`}
            >
              <Bookmark
                className="w-3.5 h-3.5"
                fill={isFavorite(selectedStudy.id) ? 'currentColor' : 'none'}
              />
              {isFavorite(selectedStudy.id) ? 'Favorito' : 'Favoritar'}
            </button>
            <button
              onClick={() => handleShare(selectedStudy)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border border-[#E2DDD3] dark:border-[#2A313D] hover:bg-[#F3EFE8] dark:hover:bg-[#1E242E]"
            >
              <Share2 className="w-3.5 h-3.5" />
              Compartilhar
            </button>
            <button
              onClick={() => onPrintDocument(buildStudyPrintDoc(selectedStudy))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border border-[#E2DDD3] dark:border-[#2A313D] hover:bg-[#F3EFE8] dark:hover:bg-[#1E242E]"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir / PDF
            </button>
            {selectedStudy.isCustom && (
              <button
                onClick={() => {
                  onDeleteStudy(selectedStudy.id);
                  onSelect(null);
                  onNotify('Estudo removido.');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Excluir
              </button>
            )}
          </div>
        </div>

        {/* Editorial Masthead */}
        <article className="space-y-8">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.14em] font-semibold text-[#9C6E21] dark:text-[#D4A359]">
                <span>{selectedStudy.category}</span>
                {selectedStudy.level && (
                  <>
                    <span className="opacity-45">·</span>
                    <span>Nível {selectedStudy.level}</span>
                  </>
                )}
                <span className="opacity-45">·</span>
                <span className="tabular-nums">{selectedStudy.estimatedReadMinutes} min de estudo</span>
                <span className="opacity-45">·</span>
                <span className="tabular-nums">{allScriptures.length} passagens bíblicas</span>
              </div>

              {/* Offline Progress Indicator */}
              <div className="no-print flex items-center gap-2.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                <span className="tabular-nums font-medium">
                  {completedCount}/{totalSections} seções concluídas
                </span>
                <div className="w-24 h-1.5 rounded-full bg-[#E6E1D7] dark:bg-[#252C37] overflow-hidden">
                  <div
                    className="h-full bg-[#1E3A5F] dark:bg-[#D4A359] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <h1 className="text-3xl sm:text-4xl font-serif-display font-semibold tracking-tight leading-tight text-[#1A1D21] dark:text-[#F3F4F6]">
              {selectedStudy.title}
            </h1>

            {selectedStudy.subtitle && (
              <p className="text-base sm:text-lg text-[#4B5563] dark:text-[#B5BCC7] leading-relaxed">
                {selectedStudy.subtitle}
              </p>
            )}

            {selectedStudy.authorName && (
              <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FAF8F4] dark:bg-[#151920] border border-[#E2DDD3] dark:border-[#242B35] text-xs text-[#2D333B] dark:text-[#D8DEE9]">
                <span className="font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
                  Preletor / Autor do Estudo:
                </span>
                <span className="font-bold">{selectedStudy.authorName}</span>
                {selectedStudy.authorRole && (
                  <span className="opacity-75">({selectedStudy.authorRole})</span>
                )}
                {selectedStudy.authorChurch && (
                  <span className="opacity-75">• {selectedStudy.authorChurch}</span>
                )}
              </div>
            )}

            {/* Golden Text Pull-Quote */}
            <div className="py-5 px-5 sm:px-6 border-y border-[#E2DDD3] dark:border-[#242B35] bg-[#FAF8F4] dark:bg-[#151920]">
              <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#9C6E21] dark:text-[#D4A359] mb-2">
                Texto Áureo
              </p>
              <p className="font-serif-display italic text-lg sm:text-xl leading-relaxed text-[#1E3A5F] dark:text-[#E5E9F0]">
                “{selectedStudy.goldenText}”
              </p>
              <div className="mt-2.5 flex items-center justify-between flex-wrap gap-2">
                <VerseRefButton
                  reference={selectedStudy.goldenTextRef}
                  onOpenVerse={onOpenVerse}
                  className="text-xs font-semibold"
                />
                <span className="text-xs text-[#6B7280] dark:text-[#8E97A6]">
                  Clique em qualquer referência bíblica para abrir o texto completo
                </span>
              </div>
            </div>

            {/* Objective Statement */}
            <div className="flex items-start gap-3 pt-1">
              <Compass className="w-4 h-4 mt-1 shrink-0 text-[#1E3A5F] dark:text-[#D4A359]" />
              <div className="text-sm leading-relaxed text-[#374151] dark:text-[#C4CBD6]">
                <span className="font-semibold text-[#1A1D21] dark:text-[#F3F4F6]">Objetivo do Estudo: </span>
                <RichBiblicalText text={selectedStudy.objective} onOpenVerse={onOpenVerse} />
              </div>
            </div>
          </header>

          {/* Central Highlights Band ("Pontos em Destaque") */}
          {selectedStudy.centralHighlights && selectedStudy.centralHighlights.length > 0 && (
            <section className="rounded-xl border border-[#E2DDD3] dark:border-[#262E3A] bg-[#FAF7F0] dark:bg-[#171B22] p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-4 h-4 text-[#9C6E21] dark:text-[#D4A359]" />
                <h2 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#9C6E21] dark:text-[#D4A359]">
                  Pontos em Destaque · Pilares Doutrinários
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {selectedStudy.centralHighlights.map((highlight, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-3.5 rounded-lg bg-white dark:bg-[#12161C] border border-[#EAE5DC] dark:border-[#232A35]"
                  >
                    <span className="text-xs font-mono font-bold tabular-nums text-[#9C6E21] dark:text-[#D4A359] pt-0.5 shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <p className="text-sm leading-relaxed text-[#2D333B] dark:text-[#D8DEE9]">
                      <RichBiblicalText text={highlight} onOpenVerse={onOpenVerse} />
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Dynamic Study Navigation Tabs */}
          <nav
            aria-label="Seções do Estudo Doutrinário"
            className="no-print flex items-center gap-1 overflow-x-auto border-b border-[#E2DDD3] dark:border-[#242B35] pb-px"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative inline-flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'text-[#1E3A5F] dark:text-[#D4A359]'
                      : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#1A1D21] dark:hover:text-[#F3F4F6]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && tab.count > 0 && (
                    <span className="text-[11px] font-mono tabular-nums opacity-70">({tab.count})</span>
                  )}
                  {active && (
                    <motion.span
                      layoutId="doctrine-tab-underline"
                      className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#1E3A5F] dark:bg-[#D4A359]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Animated Tab Content */}
          <AnimatePresence mode="wait">
            {activeTab === 'exposition' && (
              <motion.div
                key="tab-exposition"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="space-y-10"
              >
                {/* Quick Section Stepper / Jump Index */}
                {selectedStudy.sections.length > 1 && (
                  <div className="no-print rounded-xl border border-[#E2DDD3] dark:border-[#242B35] bg-white dark:bg-[#151920] p-4">
                    <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#6B7280] dark:text-[#9CA3AF] mb-2.5">
                      Roteiro da Exposição · Clique para navegar ou marque seções estudadas
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selectedStudy.sections.map((sec, idx) => {
                        const done = completedList.includes(idx);
                        return (
                          <button
                            key={idx}
                            onClick={() => scrollToSection(idx)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                              done
                                ? 'border-[#1E3A5F]/40 dark:border-[#D4A359]/50 bg-[#1E3A5F]/5 dark:bg-[#D4A359]/10 text-[#1E3A5F] dark:text-[#D4A359]'
                                : 'border-[#E2DDD3] dark:border-[#2A313D] text-[#4B5563] dark:text-[#C0C7D2] hover:bg-[#F3EFE8] dark:hover:bg-[#1E242E]'
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <span className="font-mono text-[11px] opacity-60">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                            )}
                            <span className="truncate max-w-[240px]">
                              {sec.heading.replace(/^\d+\.\s*/, '')}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Contextual Introduction */}
                {selectedStudy.introduction && (
                  <section className="space-y-3">
                    <h2 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#9C6E21] dark:text-[#D4A359]">
                      Introdução Contextual
                    </h2>
                    <div className="space-y-3 reading-body text-[#2C313A] dark:text-[#D4DAE4] leading-relaxed">
                      {selectedStudy.introduction
                        .split(/\n\s*\n/)
                        .filter(Boolean)
                        .map((para, pIdx) => (
                          <p key={pIdx}>
                            <RichBiblicalText text={para.trim()} onOpenVerse={onOpenVerse} />
                          </p>
                        ))}
                    </div>
                  </section>
                )}

                {/* Expositional Sections */}
                <div className="space-y-9">
                  {selectedStudy.sections.map((sec, idx) => {
                    const done = completedList.includes(idx);
                    const paragraphs = sec.body.split(/\n\s*\n/).filter((p) => p.trim());
                    return (
                      <section
                        id={`doctrine-sec-${idx}`}
                        key={idx}
                        className="scroll-mt-24 rounded-xl border border-[#E2DDD3] dark:border-[#242B35] bg-white dark:bg-[#161B22] p-5 sm:p-7 space-y-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#EFEBE3] dark:border-[#222934]">
                          <div className="space-y-1 min-w-0 flex-1">
                            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#9C6E21] dark:text-[#D4A359]">
                              Seção {String(idx + 1).padStart(2, '0')}
                            </span>
                            <h2 className="text-xl sm:text-2xl font-serif-display font-semibold text-[#1E3A5F] dark:text-[#E6ECF5] leading-snug">
                              {sec.heading}
                            </h2>
                          </div>

                          <button
                            onClick={() => toggleSectionCompleted(selectedStudy.id, idx)}
                            className={`no-print inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors ${
                              done
                                ? 'bg-[#1E3A5F] text-white border-[#1E3A5F] dark:bg-[#D4A359] dark:text-[#121417] dark:border-[#D4A359]'
                                : 'border-[#E2DDD3] dark:border-[#2C3440] text-[#555B66] dark:text-[#A3AAB7] hover:bg-[#F3EFE8] dark:hover:bg-[#1F2630]'
                            }`}
                          >
                            {done ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Estudada
                              </>
                            ) : (
                              <>
                                <Circle className="w-3.5 h-3.5" />
                                Marcar concluída
                              </>
                            )}
                          </button>
                        </div>

                        {/* Multi-paragraph Expository Body */}
                        <div className="space-y-4 reading-body text-[#262B33] dark:text-[#D8DEE9] leading-[1.82]">
                          {paragraphs.map((para, pIdx) => (
                            <p key={pIdx}>
                              <RichBiblicalText text={para.trim()} onOpenVerse={onOpenVerse} />
                            </p>
                          ))}
                        </div>

                        {/* Structured Subpoints */}
                        {sec.subpoints && sec.subpoints.length > 0 && (
                          <div className="pt-2 space-y-2.5">
                            <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                              Desdobramentos Exegéticos
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {sec.subpoints.map((sp, spIdx) => (
                                <div
                                  key={spIdx}
                                  className="p-4 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#EAE5DC] dark:border-[#242C37] space-y-1.5"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <h3 className="text-sm font-semibold text-[#1E3A5F] dark:text-[#E5E9F0]">
                                      {sp.title}
                                    </h3>
                                    {sp.ref && (
                                      <VerseRefButton
                                        reference={sp.ref}
                                        onOpenVerse={onOpenVerse}
                                        className="text-xs shrink-0"
                                      />
                                    )}
                                  </div>
                                  <p className="text-xs sm:text-sm leading-relaxed text-[#4B5563] dark:text-[#B8C0CC]">
                                    <RichBiblicalText text={sp.detail} onOpenVerse={onOpenVerse} />
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Per-Section Highlighted Doctrinal Takeaway */}
                        {sec.keyPoint && (
                          <div className="flex items-start gap-3 p-4 rounded-lg bg-[#FAF6EC] dark:bg-[#1E1C15] border border-[#E6D6B3] dark:border-[#3E3522]">
                            <Lightbulb className="w-4 h-4 mt-0.5 shrink-0 text-[#9C6E21] dark:text-[#D4A359]" />
                            <div className="space-y-1">
                              <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#9C6E21] dark:text-[#D4A359]">
                                Ponto-Chave para Fixação
                              </span>
                              <p className="text-sm font-medium leading-relaxed text-[#2D2619] dark:text-[#F0E6D2]">
                                <RichBiblicalText text={sec.keyPoint} onOpenVerse={onOpenVerse} />
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Section Bible References */}
                        {sec.scriptures.length > 0 && (
                          <div className="pt-3 border-t border-[#EFEBE3] dark:border-[#222934] flex flex-wrap items-center gap-2">
                            <span className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#6B7280] dark:text-[#9CA3AF] mr-1">
                              Referências Bíblicas:
                            </span>
                            <VerseRefList references={sec.scriptures} onOpenVerse={onOpenVerse} />
                          </div>
                        )}
                      </section>
                    );
                  })}
                </div>

                {/* Comparative Table / Synthesis Matrix */}
                {selectedStudy.comparativeTable && selectedStudy.comparativeTable.rows.length > 0 && (
                  <section className="rounded-xl border border-[#E2DDD3] dark:border-[#242B35] bg-white dark:bg-[#161B22] overflow-hidden">
                    <div className="px-5 sm:px-6 py-4 bg-[#FAF8F4] dark:bg-[#1B212A] border-b border-[#E2DDD3] dark:border-[#242B35] flex items-center gap-2">
                      <Scale className="w-4 h-4 text-[#1E3A5F] dark:text-[#D4A359]" />
                      <h2 className="text-base sm:text-lg font-serif-display font-semibold text-[#1E3A5F] dark:text-[#F0F3F8]">
                        {selectedStudy.comparativeTable.title}
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-[#E2DDD3] dark:border-[#242B35] bg-[#FDFCF9] dark:bg-[#14181F]">
                            {selectedStudy.comparativeTable.columns.map((col, cIdx) => (
                              <th
                                key={cIdx}
                                className="px-4 py-3 text-[11px] uppercase tracking-[0.12em] font-semibold text-[#6B7280] dark:text-[#9CA3AF]"
                              >
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFEBE3] dark:divide-[#222934]">
                          {selectedStudy.comparativeTable.rows.map((row, rIdx) => (
                            <tr
                              key={rIdx}
                              className="hover:bg-[#FAF8F4] dark:hover:bg-[#1A2029]/60 transition-colors"
                            >
                              {row.map((cell, cellIdx) => (
                                <td
                                  key={cellIdx}
                                  className={`px-4 py-3 align-top leading-relaxed ${
                                    cellIdx === 0
                                      ? 'font-semibold text-[#1E3A5F] dark:text-[#E5E9F0]'
                                      : 'text-[#374151] dark:text-[#CBD2DC]'
                                  }`}
                                >
                                  <RichBiblicalText text={cell} onOpenVerse={onOpenVerse} />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {/* Pastoral & Practical Application */}
                {selectedStudy.pastoralApplication && selectedStudy.pastoralApplication.length > 0 && (
                  <section className="rounded-xl border border-[#E2DDD3] dark:border-[#242B35] bg-[#FAF8F4] dark:bg-[#151A22] p-5 sm:p-6 space-y-4">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#1E3A5F] dark:text-[#D4A359]" />
                      <h2 className="text-lg font-serif-display font-semibold text-[#1E3A5F] dark:text-[#F0F3F8]">
                        Aplicação Pastoral e Prática na Igreja
                      </h2>
                    </div>
                    <ol className="space-y-3">
                      {selectedStudy.pastoralApplication.map((app, aIdx) => (
                        <li
                          key={aIdx}
                          className="flex items-start gap-3 text-sm sm:text-base leading-relaxed text-[#2C313A] dark:text-[#D4DAE4]"
                        >
                          <span className="font-mono text-xs font-bold tabular-nums text-[#9C6E21] dark:text-[#D4A359] pt-1 shrink-0">
                            {String(aIdx + 1).padStart(2, '0')}
                          </span>
                          <span>
                            <RichBiblicalText text={app} onOpenVerse={onOpenVerse} />
                          </span>
                        </li>
                      ))}
                    </ol>
                  </section>
                )}
              </motion.div>
            )}

            {/* TAB 2: APOLOGETICS / COMMON ERRORS */}
            {activeTab === 'apologetics' && (
              <motion.div
                key="tab-apologetics"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="space-y-5"
              >
                <div className="space-y-1">
                  <h2 className="text-xl font-serif-display font-semibold text-[#1E3A5F] dark:text-[#F0F3F8]">
                    Atenção Doutrinária · Erros Comuns e Defesa da Fé
                  </h2>
                  <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                    Compare desvios históricos ou contemporâneos com a resposta direta e fundamentada das Escrituras Sagradas.
                  </p>
                </div>

                {selectedStudy.commonErrors && selectedStudy.commonErrors.length > 0 ? (
                  <div className="space-y-4">
                    {selectedStudy.commonErrors.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#E2DDD3] dark:border-[#242B35] bg-white dark:bg-[#161B22] overflow-hidden"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#EFEBE3] dark:divide-[#242B35]">
                          <div className="p-5 bg-[#FDF7F5] dark:bg-[#1D1517] space-y-2">
                            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] font-semibold text-[#9B3B2B] dark:text-[#E68A7A]">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>Equívoco / Desvio Doutrinário</span>
                            </div>
                            <p className="text-sm leading-relaxed text-[#3B1F1B] dark:text-[#F0D6D2]">
                              <RichBiblicalText text={item.error} onOpenVerse={onOpenVerse} />
                            </p>
                          </div>

                          <div className="p-5 bg-white dark:bg-[#161B22] space-y-2.5">
                            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
                              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                              <span>Resposta Bíblica Fundamentada</span>
                            </div>
                            <p className="text-sm leading-relaxed text-[#2C313A] dark:text-[#D8DEE9]">
                              <RichBiblicalText text={item.biblicalRefutation} onOpenVerse={onOpenVerse} />
                            </p>
                            {item.ref && (
                              <div className="pt-1 flex flex-wrap gap-1.5">
                                {item.ref
                                  .split(';')
                                  .map((r) => r.trim())
                                  .filter(Boolean)
                                  .map((singleRef, rIdx) => (
                                    <VerseRefButton
                                      key={rIdx}
                                      reference={singleRef}
                                      onOpenVerse={onOpenVerse}
                                      className="text-xs"
                                    />
                                  ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center rounded-xl border border-dashed border-[#D8D1C5] dark:border-[#2A313D] text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                    Este estudo manual ainda não possui quadros de apologética cadastrados.
                  </div>
                )}
              </motion.div>
            )}

            {/* TAB 3: GLOSSARY & CONSOLIDATED SCRIPTURE INDEX */}
            {activeTab === 'glossary' && (
              <motion.div
                key="tab-glossary"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="space-y-8"
              >
                {/* Theological Glossary */}
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-serif-display font-semibold text-[#1E3A5F] dark:text-[#F0F3F8]">
                        Glossário Teológico e Originais
                      </h2>
                      <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                        Vocabulário técnico, grego, hebraico e latim aplicado ao estudo.
                      </p>
                    </div>
                    {selectedStudy.keyTerms.length > 2 && (
                      <div className="relative w-full sm:w-60">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]" />
                        <input
                          value={glossaryFilter}
                          onChange={(e) => setGlossaryFilter(e.target.value)}
                          placeholder="Filtrar termo..."
                          className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#2A313D] text-xs outline-none focus:border-[#1E3A5F] dark:focus:border-[#D4A359]"
                        />
                      </div>
                    )}
                  </div>

                  {filteredGlossary.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {filteredGlossary.map((kt, idx) => (
                        <div
                          key={idx}
                          className="p-4 rounded-xl border border-[#E2DDD3] dark:border-[#242B35] bg-white dark:bg-[#161B22] space-y-1.5"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="font-serif-display font-semibold text-base text-[#1E3A5F] dark:text-[#F0F3F8]">
                              {kt.term}
                            </h3>
                            {kt.original && (
                              <span className="font-mono text-[11px] text-[#9C6E21] dark:text-[#D4A359]">
                                {kt.original}
                              </span>
                            )}
                          </div>
                          <p className="text-sm leading-relaxed text-[#4B5563] dark:text-[#B8C0CC]">
                            <RichBiblicalText text={kt.definition} onOpenVerse={onOpenVerse} />
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                      Nenhum termo encontrado no glossário deste estudo.
                    </p>
                  )}
                </section>

                {/* Consolidated Scripture Index */}
                <section className="rounded-xl border border-[#E2DDD3] dark:border-[#242B35] bg-white dark:bg-[#161B22] p-5 sm:p-6 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-serif-display font-semibold text-[#1E3A5F] dark:text-[#F0F3F8]">
                      Índice Consolidado de Referências Bíblicas
                    </h2>
                    <span className="text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                      {allScriptures.length} passagens
                    </span>
                  </div>
                  <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    Clique em qualquer passagem abaixo para abrir o texto bíblico completo offline na janela de consulta.
                  </p>
                  <div className="pt-1">
                    <VerseRefList references={allScriptures} onOpenVerse={onOpenVerse} />
                  </div>
                </section>

                {/* Bibliography */}
                {selectedStudy.references.length > 0 && (
                  <section className="pt-4 border-t border-[#E2DDD3] dark:border-[#242B35] space-y-2">
                    <h3 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                      Referências Bibliográficas e Subsídios de Estudo
                    </h3>
                    <ul className="space-y-1.5 text-sm text-[#4B5563] dark:text-[#B8C0CC]">
                      {selectedStudy.references.map((ref, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-[#9C6E21] dark:text-[#D4A359]">·</span>
                          <span>{ref}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </motion.div>
            )}

            {/* TAB 4: SELF-ASSESSMENT & GROUP DEBATE */}
            {activeTab === 'assessment' && (
              <motion.div
                key="tab-assessment"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="space-y-8"
              >
                {/* Interactive Revealable Quiz / Study Checks */}
                {selectedStudy.studyChecks && selectedStudy.studyChecks.length > 0 && (
                  <section className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-serif-display font-semibold text-[#1E3A5F] dark:text-[#F0F3F8]">
                          Verificação Doutrinária (Com Gabarito Ocultável)
                        </h2>
                        <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                          Teste seu domínio antes de revelar a resposta fundamentada — ideal para classes e discipulado.
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          if (allChecksRevealed) {
                            setRevealedChecks({});
                          } else {
                            const next: Record<number, boolean> = {};
                            selectedStudy.studyChecks?.forEach((_, i) => {
                              next[i] = true;
                            });
                            setRevealedChecks(next);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border border-[#E2DDD3] dark:border-[#2A313D] hover:bg-[#F3EFE8] dark:hover:bg-[#1E242E]"
                      >
                        {allChecksRevealed ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" />
                            Ocultar Gabaritos
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" />
                            Revelar Todos ({checksCount})
                          </>
                        )}
                      </button>
                    </div>

                    <div className="space-y-3.5">
                      {selectedStudy.studyChecks.map((check, idx) => {
                        const isOpen = Boolean(revealedChecks[idx]);
                        return (
                          <div
                            key={idx}
                            className="rounded-xl border border-[#E2DDD3] dark:border-[#242B35] bg-white dark:bg-[#161B22] p-5 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex items-start gap-3">
                                <span className="font-mono text-xs font-bold tabular-nums text-[#9C6E21] dark:text-[#D4A359] pt-0.5 shrink-0">
                                  Q{idx + 1}
                                </span>
                                <p className="text-sm sm:text-base font-medium text-[#1A1D21] dark:text-[#F3F4F6] leading-snug">
                                  {check.question}
                                </p>
                              </div>
                              <button
                                onClick={() =>
                                  setRevealedChecks((prev) => ({ ...prev, [idx]: !prev[idx] }))
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap border border-[#E2DDD3] dark:border-[#2A313D] text-[#1E3A5F] dark:text-[#D4A359] hover:bg-[#F3EFE8] dark:hover:bg-[#1F2630] shrink-0"
                              >
                                {isOpen ? (
                                  <>
                                    <EyeOff className="w-3.5 h-3.5" />
                                    Ocultar
                                  </>
                                ) : (
                                  <>
                                    <Eye className="w-3.5 h-3.5" />
                                    Ver Gabarito
                                  </>
                                )}
                              </button>
                            </div>

                            {isOpen && (
                              <div className="pt-3 border-t border-[#EFEBE3] dark:border-[#222934] space-y-2.5 bg-[#FAF8F4] dark:bg-[#12161C] -mx-5 -mb-5 px-5 py-4 rounded-b-xl">
                                <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Resposta Esperada</span>
                                </div>
                                <p className="text-sm leading-relaxed text-[#2C313A] dark:text-[#D8DEE9]">
                                  <RichBiblicalText
                                    text={check.expectedAnswer}
                                    onOpenVerse={onOpenVerse}
                                  />
                                </p>
                                {check.ref && (
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    {check.ref
                                      .split(';')
                                      .map((r) => r.trim())
                                      .filter(Boolean)
                                      .map((singleRef, rIdx) => (
                                        <VerseRefButton
                                          key={rIdx}
                                          reference={singleRef}
                                          onOpenVerse={onOpenVerse}
                                          className="text-xs"
                                        />
                                      ))}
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

                {/* Open Group Reflection Questions */}
                {selectedStudy.reviewQuestions.length > 0 && (
                  <section className="rounded-xl border border-[#E2DDD3] dark:border-[#242B35] bg-[#FAF8F4] dark:bg-[#151A22] p-5 sm:p-6 space-y-3.5">
                    <h2 className="text-lg font-serif-display font-semibold text-[#1E3A5F] dark:text-[#F0F3F8]">
                      Questões para Reflexão e Debate em Grupo
                    </h2>
                    <ol className="space-y-3">
                      {selectedStudy.reviewQuestions.map((q, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-3 text-sm sm:text-base leading-relaxed text-[#2C313A] dark:text-[#D4DAE4]"
                        >
                          <span className="font-mono text-xs font-bold tabular-nums text-[#9C6E21] dark:text-[#D4A359] pt-1 shrink-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span>
                            <RichBiblicalText text={q} onOpenVerse={onOpenVerse} />
                          </span>
                        </li>
                      ))}
                    </ol>
                  </section>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Personal Offline Study Notes */}
          <section className="no-print pt-6 border-t border-[#E2DDD3] dark:border-[#242B35] space-y-3">
            <h2 className="text-xs uppercase tracking-[0.14em] font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
              Anotações Pessoais de Estudo (Salvas Offline)
            </h2>
            <div className="flex gap-2">
              <input
                value={quickNote}
                onChange={(e) => setQuickNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddNote(selectedStudy);
                }}
                placeholder="Registre observações exegéticas, ilustrações ou aplicações para sua classe..."
                className="flex-1 px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none focus:border-[#1E3A5F] dark:focus:border-[#D4A359]"
              />
              <button
                onClick={() => handleAddNote(selectedStudy)}
                className="px-4 py-2.5 rounded-lg bg-[#1E3A5F] text-white text-sm font-medium whitespace-nowrap hover:bg-[#162C49] transition-colors"
              >
                Salvar Nota
              </button>
            </div>
            {studyNotes.length > 0 && (
              <div className="space-y-2 pt-1">
                {studyNotes.map((n) => (
                  <div
                    key={n.id}
                    className="flex items-start justify-between gap-3 p-3.5 rounded-lg bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#242B35]"
                  >
                    <p className="text-sm leading-relaxed text-[#2C313A] dark:text-[#D4DAE4]">
                      {n.content}
                    </p>
                    <button
                      onClick={() => onDeleteNote(n.id)}
                      className="text-xs text-red-600 dark:text-red-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      Remover
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </article>
      </div>
    );
  }

  // ===================== CATALOG VIEW =====================
  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#9C6E21] dark:text-[#D4A359] font-semibold">
            Teologia Sistemática &amp; Ensino Bíblico
          </p>
          <h1 className="text-2xl sm:text-3xl font-serif-display font-semibold mt-1 text-[#1A1D21] dark:text-[#F3F4F6]">
            Estudos Doutrinários
          </h1>
          <p className="text-sm text-[#555B66] dark:text-[#A3AAB7] mt-1">
            Acervo aprofundado com exposição bíblica, pontos em destaque, quadros comparativos, defesa da fé e glossário original — 100% offline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => {
              setAiModalOpen(true);
              setAiError(null);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E3A5F] text-white text-sm font-medium whitespace-nowrap hover:bg-[#162C49] transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            Gerar Estudo (IA)
          </button>
          <button
            onClick={() => setCreating((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E2DDD3] dark:border-[#2A313D] bg-white dark:bg-[#161B22] text-sm font-medium whitespace-nowrap hover:bg-[#F3EFE8] dark:hover:bg-[#1E242E] transition-colors"
          >
            {creating ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {creating ? 'Fechar Editor' : 'Novo Estudo Manual'}
          </button>
        </div>
      </div>

      {/* Quick Manual Composer */}
      {creating && (
        <form
          onSubmit={handleCreateManual}
          className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#242B35] space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EFEBE3] dark:border-[#222934]">
            <h2 className="text-lg font-serif-display font-semibold text-[#1E3A5F] dark:text-[#F0F3F8]">
              Novo Estudo Doutrinário Manual (Salvo Offline)
            </h2>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="text-xs text-[#6B7280] hover:text-[#1A1D21] dark:hover:text-white"
            >
              Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium mb-1">Título do Estudo *</label>
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
                placeholder="Ex.: A Aliança da Graça na Carta aos Hebreus"
                className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none focus:border-[#1E3A5F]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Subtítulo Editorial</label>
              <input
                value={newSubtitle}
                onChange={(e) => setNewSubtitle(e.target.value)}
                placeholder="Ex.: A superioridade do sacerdócio de Cristo"
                className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none focus:border-[#1E3A5F]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Categoria Doutrinária</label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as DoctrineCategory)}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
              >
                {DOCTRINE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Nível Teológico</label>
              <select
                value={newLevel}
                onChange={(e) => setNewLevel(e.target.value as DoctrineLevel)}
                className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
              >
                {DOCTRINE_LEVELS.map((lv) => (
                  <option key={lv} value={lv}>
                    {lv}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Referência do Texto Áureo</label>
              <input
                value={newGoldenRef}
                onChange={(e) => setNewGoldenRef(e.target.value)}
                placeholder="Ex.: Hebreus 4:14-16"
                className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Texto Áureo</label>
              <input
                value={newGoldenText}
                onChange={(e) => setNewGoldenText(e.target.value)}
                placeholder="Texto do versículo-chave..."
                className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium mb-1">Objetivo do Estudo</label>
              <input
                value={newObjective}
                onChange={(e) => setNewObjective(e.target.value)}
                placeholder="O que o estudante ou a classe deve compreender?"
                className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">
                Pontos em Destaque (um por linha — opcional)
              </label>
              <textarea
                rows={2}
                value={newHighlights}
                onChange={(e) => setNewHighlights(e.target.value)}
                placeholder="Ponto central 1...&#10;Ponto central 2..."
                className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
              />
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#E2DDD3] dark:border-[#242B35] space-y-3">
            <p className="text-xs uppercase tracking-[0.12em] font-semibold text-[#9C6E21] dark:text-[#D4A359]">
              Seção 01 (Obrigatória)
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                value={newSec1Heading}
                onChange={(e) => setNewSec1Heading(e.target.value)}
                placeholder="Título da Seção 1"
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
              />
              <input
                value={newSec1Refs}
                onChange={(e) => setNewSec1Refs(e.target.value)}
                placeholder="Referências (ex.: Hb 4:14; Rm 8:34; 1 Tm 2:5)"
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
              />
            </div>
            <textarea
              rows={4}
              required
              value={newSec1Body}
              onChange={(e) => setNewSec1Body(e.target.value)}
              placeholder="Escreva a exposição bíblica da primeira seção (separe parágrafos com linha em branco)..."
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
            />
            <input
              value={newSec1KeyPoint}
              onChange={(e) => setNewSec1KeyPoint(e.target.value)}
              placeholder="Ponto-Chave em destaque desta seção (opcional)"
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
            />
          </div>

          <div className="p-4 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#E2DDD3] dark:border-[#242B35] space-y-3">
            <p className="text-xs uppercase tracking-[0.12em] font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
              Seção 02 (Opcional)
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                value={newSec2Heading}
                onChange={(e) => setNewSec2Heading(e.target.value)}
                placeholder="Título da Seção 2"
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
              />
              <input
                value={newSec2Refs}
                onChange={(e) => setNewSec2Refs(e.target.value)}
                placeholder="Referências da Seção 2"
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
              />
            </div>
            <textarea
              rows={3}
              value={newSec2Body}
              onChange={(e) => setNewSec2Body(e.target.value)}
              placeholder="Conteúdo da segunda seção (deixe em branco se o estudo tiver apenas uma seção)..."
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
            />
            <input
              value={newSec2KeyPoint}
              onChange={(e) => setNewSec2KeyPoint(e.target.value)}
              placeholder="Ponto-Chave da Seção 2 (opcional)"
              className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="px-4 py-2 rounded-lg border border-[#E2DDD3] dark:border-[#2A313D] text-sm font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#1E3A5F] text-white text-sm font-medium hover:bg-[#162C49]"
            >
              Salvar Estudo Offline
            </button>
          </div>
        </form>
      )}

      {/* Search & Level Filter Row */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280]" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por doutrina, termo grego/hebraico, versículo ou ponto em destaque..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#242B35] text-sm outline-none focus:border-[#1E3A5F] dark:focus:border-[#D4A359]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(['Todos', ...DOCTRINE_LEVELS] as const).map((lv) => (
            <button
              key={lv}
              onClick={() => setActiveLevel(lv)}
              className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                activeLevel === lv
                  ? 'bg-[#1E3A5F] text-white'
                  : 'bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#242B35] text-[#555B66] dark:text-[#A3AAB7] hover:bg-[#F3EFE8] dark:hover:bg-[#1E242E]'
              }`}
            >
              {lv === 'Todos' ? 'Todos os Níveis' : lv}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter Strip with Counts */}
      <div className="flex flex-wrap gap-1.5">
        {(['Todas', ...DOCTRINE_CATEGORIES] as const).map((cat) => {
          const count = categoryCounts[cat] ?? 0;
          if (cat !== 'Todas' && count === 0) return null;
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#1E3A5F] text-white'
                  : 'bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#242B35] text-[#4B5563] dark:text-[#B5BCC7] hover:bg-[#F3EFE8] dark:hover:bg-[#1E242E]'
              }`}
            >
              <span>{cat}</span>
              <span className={`font-mono text-[11px] tabular-nums ${active ? 'opacity-80' : 'opacity-60'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Editorial 2-Column Study Grid */}
      {filteredStudies.length === 0 ? (
        <div className="p-10 text-center rounded-xl border border-dashed border-[#D8D1C5] dark:border-[#2A313D] space-y-2">
          <p className="text-sm font-medium text-[#4B5563] dark:text-[#B5BCC7]">
            Nenhum estudo doutrinário encontrado para este filtro.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setActiveCategory('Todas');
              setActiveLevel('Todos');
            }}
            className="text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:underline"
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredStudies.map((st) => {
            const doneCount = (progressMap[st.id] ?? []).filter(
              (i) => i < st.sections.length
            ).length;
            const isComplete = st.sections.length > 0 && doneCount >= st.sections.length;
            const refTotal = Array.from(
              new Set([st.goldenTextRef, ...st.sections.flatMap((s) => s.scriptures)])
            ).filter(Boolean).length;

            return (
              <div
                key={st.id}
                onClick={() => onSelect(st)}
                className="group cursor-pointer flex flex-col justify-between p-5 sm:p-6 rounded-xl bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#242B35] hover:border-[#1E3A5F]/50 dark:hover:border-[#D4A359]/50 transition-all"
              >
                <div className="space-y-3">
                  {/* Unboxed Metadata Line */}
                  <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.12em] font-semibold">
                    <div className="flex flex-wrap items-center gap-1.5 text-[#9C6E21] dark:text-[#D4A359]">
                      <span>{st.category}</span>
                      {st.level && (
                        <>
                          <span className="opacity-45">·</span>
                          <span>{st.level}</span>
                        </>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF] shrink-0">
                      {st.estimatedReadMinutes} min
                    </span>
                  </div>

                  {/* Title & Subtitle/Objective */}
                  <div className="space-y-1.5">
                    <h2 className="text-lg sm:text-xl font-serif-display font-semibold leading-snug text-[#1A1D21] dark:text-[#F3F4F6] group-hover:text-[#1E3A5F] dark:group-hover:text-[#D4A359] transition-colors">
                      {st.title}
                    </h2>
                    <p className="text-sm text-[#555B66] dark:text-[#A3AAB7] line-clamp-2 leading-relaxed">
                      {st.subtitle || st.objective}
                    </p>
                  </div>

                  {/* Highlight Preview */}
                  {st.centralHighlights && st.centralHighlights[0] && (
                    <div className="p-3 rounded-lg bg-[#FAF8F4] dark:bg-[#12161C] border border-[#EFEBE3] dark:border-[#222934] flex items-start gap-2">
                      <Lightbulb className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#9C6E21] dark:text-[#D4A359]" />
                      <p className="text-xs leading-relaxed text-[#4B5563] dark:text-[#B8C0CC] line-clamp-2">
                        {st.centralHighlights[0]}
                      </p>
                    </div>
                  )}
                </div>

                {/* Card Footer */}
                <div className="mt-4 pt-3 border-t border-[#EFEBE3] dark:border-[#222934] flex items-center justify-between gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="font-mono text-[#1E3A5F] dark:text-[#D4A359] truncate">
                      {st.goldenTextRef}
                    </span>
                    <span className="opacity-40">·</span>
                    <span className="tabular-nums whitespace-nowrap">
                      {st.sections.length} seções · {refTotal} refs
                    </span>
                    {doneCount > 0 && (
                      <>
                        <span className="opacity-40">·</span>
                        <span className="inline-flex items-center gap-1 text-[#1E3A5F] dark:text-[#D4A359] font-medium whitespace-nowrap tabular-nums">
                          <CheckCircle2 className="w-3 h-3" />
                          {isComplete ? 'Concluído' : `${doneCount}/${st.sections.length}`}
                        </span>
                      </>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 font-medium text-[#1E3A5F] dark:text-[#D4A359] whitespace-nowrap shrink-0 group-hover:translate-x-0.5 transition-transform">
                    Estudar
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* AI Deep Doctrinal Study Generator Modal */}
      {aiModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
          onClick={() => !aiLoading && setAiModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-xl bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#2A313D] shadow-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#EFEBE3] dark:border-[#242B35] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#9C6E21] dark:text-[#D4A359]" />
                <h2 className="font-serif-display font-semibold text-lg text-[#1A1D21] dark:text-[#F3F4F6]">
                  Gerar Estudo Doutrinário Aprofundado
                </h2>
              </div>
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => setAiModalOpen(false)}
                className="p-1 rounded-lg text-[#6B7280] hover:bg-[#F3EFE8] dark:hover:bg-[#1E242E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGenerateAiStudy} className="p-5 space-y-4">
              <p className="text-xs leading-relaxed text-[#555B66] dark:text-[#A3AAB7]">
                Cria um estudo completo com Pontos em Destaque, seções expositivas com subpontos, quadro comparativo, defesa da fé, glossário com originais e autoavaliação com gabarito — salvo automaticamente offline.
              </p>

              <div>
                <label className="block text-xs font-medium mb-1">Tema Doutrinário *</label>
                <input
                  value={aiTheme}
                  onChange={(e) => setAiTheme(e.target.value)}
                  placeholder="Ex.: A Aliança Abraâmica e seu Cumprimento em Cristo"
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none focus:border-[#1E3A5F]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Categoria</label>
                  <select
                    value={aiCategory}
                    onChange={(e) => setAiCategory(e.target.value as DoctrineCategory)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
                  >
                    {DOCTRINE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Nível Teológico</label>
                  <select
                    value={aiLevel}
                    onChange={(e) => setAiLevel(e.target.value as DoctrineLevel)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
                  >
                    {DOCTRINE_LEVELS.map((lv) => (
                      <option key={lv} value={lv}>
                        {lv}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Texto / Passagem Bíblica Base (opcional)
                </label>
                <input
                  value={aiVerse}
                  onChange={(e) => setAiVerse(e.target.value)}
                  placeholder="Ex.: Gênesis 12:1-3; Gálatas 3:6-9"
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Ênfase Pastoral ou Tópicos Específicos (opcional)
                </label>
                <textarea
                  rows={2}
                  value={aiNotes}
                  onChange={(e) => setAiNotes(e.target.value)}
                  placeholder="Ex.: Focar em aplicação para obreiros e refutar erros comuns..."
                  className="w-full px-3 py-2 rounded-lg bg-[#FAF8F5] dark:bg-[#12161C] border border-[#E2DDD3] dark:border-[#2A313D] text-sm outline-none"
                />
              </div>

              {aiError && (
                <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-lg px-3 py-2">
                  {aiError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => setAiModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E2DDD3] dark:border-[#2A313D] text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={aiLoading}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1E3A5F] text-white text-sm font-medium hover:bg-[#162C49] disabled:opacity-60"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Elaborando Estudo...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Gerar e Salvar Offline
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
