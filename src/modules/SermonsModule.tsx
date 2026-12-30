import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  MapPin,
  Plus,
  Printer,
  Search,
  Share2,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { RichBiblicalText, VerseRefButton, VerseRefList } from '../components/VerseRefButton';
import {
  HOMILETIC_ILLUSTRATIONS,
  PASTORAL_APPEAL_MODELS,
  PULPIT_IMPACT_QUOTES,
} from '../data/pulpitResources';
import {
  FontSizeScale,
  MinisterialAppointment,
  PersonalNote,
  PreachingRecord,
  SERMON_THEMES,
  SermonOutline,
  SermonTheme,
  SermonTopic,
} from '../types';
import { formatSermonPlainText, shareOrCopyText } from '../utils/exportHelpers';
import { buildSermonPrintDoc, PrintableDocument } from '../utils/printEngine';

interface SermonsModuleProps {
  sermons: SermonOutline[];
  appointments?: MinisterialAppointment[];
  selectedId: string | null;
  onSelect: (sermon: SermonOutline | null) => void;
  onSaveSermon: (sermon: SermonOutline) => void;
  onDeleteSermon: (id: string) => void;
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
  initialDraftVerse?: { ref: string; text: string } | null;
  onClearDraftVerse?: () => void;
  initialEditSermonId?: string | null;
  onClearInitialEdit?: () => void;
}

const READING_SCALE_CLASS: Record<FontSizeScale, string> = {
  sm: 'reading-sm',
  md: 'reading-md',
  lg: 'reading-lg',
  xl: 'reading-xl',
};

function createEmptySermon(draftVerse?: { ref: string; text: string } | null): SermonOutline {
  return {
    id: `custom-serm-${Date.now()}`,
    title: '',
    theme: 'Fé',
    baseText: draftVerse?.ref ?? '',
    keyVerse: draftVerse?.text ?? '',
    keyVerseRef: draftVerse?.ref ?? '',
    introduction: '',
    topics: [
      { title: '1. ', content: '', subpoints: [''], verses: [] },
      { title: '2. ', content: '', subpoints: [''], verses: [] },
      { title: '3. ', content: '', subpoints: [''], verses: [] },
    ],
    practicalApplication: '',
    conclusion: '',
    biblicalReferences: draftVerse?.ref ? [draftVerse.ref] : [],
    supportCommentary: '',
    bibliographicSource: 'Esboço autoral do ministro.',
    estimatedMinutes: 35,
    isCustom: true,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export const SermonsModule: React.FC<SermonsModuleProps> = ({
  sermons,
  appointments = [],
  selectedId,
  onSelect,
  onSaveSermon,
  onDeleteSermon,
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
  initialDraftVerse,
  onClearDraftVerse,
  initialEditSermonId,
  onClearInitialEdit,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTheme, setActiveTheme] = useState<'Todos' | SermonTheme>('Todos');
  const [onlyMine, setOnlyMine] = useState(false);
  const [editingSermon, setEditingSermon] = useState<SermonOutline | null>(() => {
    if (initialEditSermonId) {
      return sermons.find((s) => s.id === initialEditSermonId) ?? null;
    }
    return initialDraftVerse ? createEmptySermon(initialDraftVerse) : null;
  });
  const [quickNoteText, setQuickNoteText] = useState('');
  const [showPreachingForm, setShowPreachingForm] = useState(false);
  const [preachChurch, setPreachChurch] = useState('');
  const [preachEvent, setPreachEvent] = useState('');
  const [preachDate, setPreachDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [preachNotes, setPreachNotes] = useState('');
  const [showHomileticBank, setShowHomileticBank] = useState(false);
  const [homileticBankTab, setHomileticBankTab] = useState<'apelos' | 'ilustracoes' | 'frases'>('apelos');

  const getCombinedPreachingHistory = (sermon: SermonOutline) => {
    const manualRecords = (sermon.preachingHistory ?? []).map((r) => ({
      ...r,
      source: 'manual' as const,
    }));
    const agendaRecords = appointments
      .filter((a) => a.attachedSermonId === sermon.id && a.status !== 'cancelado')
      .map((a) => ({
        id: `agenda-${a.id}`,
        churchName: a.churchName,
        eventName: `${a.eventName}${a.time ? ` (${a.time})` : ''}`,
        date: a.date,
        notes: [
          a.churchAddress,
          a.seniorPastorName ? `Pr.: ${a.seniorPastorName}` : '',
          a.ministryLeaderName ? `Líder: ${a.ministryLeaderName}` : '',
          a.observations,
        ]
          .filter(Boolean)
          .join(' · '),
        source: 'agenda' as const,
        status: a.status,
      }));

    return [...manualRecords, ...agendaRecords].sort((a, b) => b.date.localeCompare(a.date));
  };

  React.useEffect(() => {
    if (initialDraftVerse) {
      setEditingSermon(createEmptySermon(initialDraftVerse));
      onClearDraftVerse?.();
    }
  }, [initialDraftVerse, onClearDraftVerse]);

  React.useEffect(() => {
    if (initialEditSermonId) {
      const target = sermons.find((s) => s.id === initialEditSermonId);
      if (target) {
        setEditingSermon(target);
      }
      onClearInitialEdit?.();
    }
  }, [initialEditSermonId, sermons, onClearInitialEdit]);

  const selectedSermon = useMemo(
    () => sermons.find((s) => s.id === selectedId) ?? null,
    [sermons, selectedId]
  );

  const filteredSermons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sermons.filter((s) => {
      if (activeTheme !== 'Todos' && s.theme !== activeTheme) return false;
      if (onlyMine && !s.isCustom) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.theme.toLowerCase().includes(q) ||
        s.baseText.toLowerCase().includes(q) ||
        s.keyVerse.toLowerCase().includes(q) ||
        s.introduction.toLowerCase().includes(q)
      );
    });
  }, [sermons, activeTheme, onlyMine, searchQuery]);

  const linkedNotes = useMemo(
    () =>
      selectedSermon
        ? notes.filter((n) => n.linkedItemType === 'esboco' && n.linkedItemId === selectedSermon.id)
        : [],
    [notes, selectedSermon]
  );

  const handleShare = async (sermon: SermonOutline) => {
    const res = await shareOrCopyText(sermon.title, formatSermonPlainText(sermon));
    if (res === 'shared') onNotify('Esboço compartilhado.');
    else if (res === 'copied') onNotify('Esboço copiado para a área de transferência.');
    else onNotify('Não foi possível copiar automaticamente.');
  };

  const handleSaveQuickNote = () => {
    if (!selectedSermon || !quickNoteText.trim()) return;
    onSaveNote({
      id: `note-${Date.now()}`,
      title: `Anotação: ${selectedSermon.title}`,
      category: 'Pregação',
      content: quickNoteText.trim(),
      linkedItemType: 'esboco',
      linkedItemId: selectedSermon.id,
      linkedItemTitle: selectedSermon.title,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setQuickNoteText('');
    onNotify('Anotação salva offline.');
  };

  const handleAddPreachingRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSermon) return;
    if (!preachChurch.trim() || !preachDate.trim()) {
      onNotify('Informe a Igreja/Congregação e a data da ministração.');
      return;
    }
    const newRec: PreachingRecord = {
      id: `preach-${Date.now()}`,
      churchName: preachChurch.trim(),
      eventName: preachEvent.trim() || 'Culto / Ministração',
      date: preachDate.trim(),
      notes: preachNotes.trim() || undefined,
    };
    const updated: SermonOutline = {
      ...selectedSermon,
      preachingHistory: [newRec, ...(selectedSermon.preachingHistory ?? [])],
    };
    onSaveSermon(updated);
    setPreachChurch('');
    setPreachEvent('');
    setPreachNotes('');
    setShowPreachingForm(false);
    onNotify(`Ministração na igreja "${newRec.churchName}" registrada no histórico deste esboço!`);
  };

  const handleDeletePreachingRecord = (recordId: string) => {
    if (!selectedSermon) return;
    const updated: SermonOutline = {
      ...selectedSermon,
      preachingHistory: (selectedSermon.preachingHistory ?? []).filter((r) => r.id !== recordId),
    };
    onSaveSermon(updated);
    onNotify('Registro removido do histórico de púlpito.');
  };

  // Sermon Editor View
  if (editingSermon) {
    const updateTopic = (index: number, patch: Partial<SermonTopic>) => {
      setEditingSermon((prev) => {
        if (!prev) return prev;
        const nextTopics = prev.topics.map((t, i) => (i === index ? { ...t, ...patch } : t));
        return { ...prev, topics: nextTopics };
      });
    };

    const handleFormSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingSermon.title.trim() || !editingSermon.baseText.trim()) {
        onNotify('Informe pelo menos o título e o texto base do esboço.');
        return;
      }
      const cleaned: SermonOutline = {
        ...editingSermon,
        title: editingSermon.title.trim(),
        baseText: editingSermon.baseText.trim(),
        topics: editingSermon.topics
          .filter((t) => t.title.trim() || t.content.trim())
          .map((t) => ({
            ...t,
            subpoints: t.subpoints.map((sp) => sp.trim()).filter(Boolean),
            verses: t.verses.map((v) => v.trim()).filter(Boolean),
          })),
      };
      onSaveSermon(cleaned);
      setEditingSermon(null);
      onSelect(cleaned);
      onNotify('Esboço salvo com sucesso no acervo offline.');
    };

    return (
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
          <div>
            <h2 className="text-2xl font-semibold text-stone-900 dark:text-stone-100">
              {sermons.some((s) => s.id === editingSermon.id) ? 'Editar Esboço' : 'Novo Esboço de Pregação'}
            </h2>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
              Estruture sua mensagem com clareza homilética. O conteúdo fica salvo localmente.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditingSermon(null)}
            className="p-2 rounded-lg border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
            aria-label="Cancelar edição"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                Título da Mensagem *
              </label>
              <input
                type="text"
                required
                value={editingSermon.title}
                onChange={(e) => setEditingSermon({ ...editingSermon, title: e.target.value })}
                placeholder="Ex.: A Fidelidade de Deus em Tempos de Crise"
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] dark:focus:ring-[#D4A359]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                Tema Ministerial
              </label>
              <select
                value={editingSermon.theme}
                onChange={(e) =>
                  setEditingSermon({ ...editingSermon, theme: e.target.value as SermonTheme })
                }
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2.5 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
              >
                {SERMON_THEMES.map((theme) => (
                  <option key={theme} value={theme}>
                    {theme}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                Texto Base *
              </label>
              <input
                type="text"
                required
                value={editingSermon.baseText}
                onChange={(e) => setEditingSermon({ ...editingSermon, baseText: e.target.value })}
                placeholder="Ex.: Salmo 46.1-11"
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                Referência do Versículo-Chave
              </label>
              <input
                type="text"
                value={editingSermon.keyVerseRef}
                onChange={(e) => setEditingSermon({ ...editingSermon, keyVerseRef: e.target.value })}
                placeholder="Ex.: Salmo 46.1"
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                Tempo Estimado (minutos)
              </label>
              <input
                type="number"
                min={5}
                max={180}
                value={editingSermon.estimatedMinutes}
                onChange={(e) =>
                  setEditingSermon({
                    ...editingSermon,
                    estimatedMinutes: Math.max(5, Number(e.target.value) || 30),
                  })
                }
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2.5 text-sm font-mono tabular-nums text-stone-900 dark:text-stone-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
              Versículo-Chave (Texto)
            </label>
            <textarea
              rows={2}
              value={editingSermon.keyVerse}
              onChange={(e) => setEditingSermon({ ...editingSermon, keyVerse: e.target.value })}
              placeholder="Transcreva o versículo central da pregação..."
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
              Introdução
            </label>
            <textarea
              rows={3}
              value={editingSermon.introduction}
              onChange={(e) => setEditingSermon({ ...editingSermon, introduction: e.target.value })}
              placeholder="Contextualize a passagem e apresente a tese da mensagem..."
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                Desenvolvimento dos Tópicos
              </h3>
              <button
                type="button"
                onClick={() =>
                  setEditingSermon({
                    ...editingSermon,
                    topics: [
                      ...editingSermon.topics,
                      {
                        title: `${editingSermon.topics.length + 1}. `,
                        content: '',
                        subpoints: [''],
                        verses: [],
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Adicionar tópico
              </button>
            </div>

            {editingSermon.topics.map((topic, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <input
                    type="text"
                    value={topic.title}
                    onChange={(e) => updateTopic(idx, { title: e.target.value })}
                    placeholder={`Título do tópico ${idx + 1}`}
                    className="flex-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-[#121417] px-3 py-2 text-sm font-medium text-stone-900 dark:text-stone-100"
                  />
                  {editingSermon.topics.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditingSermon({
                          ...editingSermon,
                          topics: editingSermon.topics.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-2 text-stone-400 hover:text-red-600 dark:hover:text-red-400"
                      aria-label="Remover tópico"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <textarea
                  rows={2}
                  value={topic.content}
                  onChange={(e) => updateTopic(idx, { content: e.target.value })}
                  placeholder="Explanação bíblica do tópico..."
                  className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-stone-500 dark:text-stone-400 mb-1">
                      Subtópicos (um por linha)
                    </label>
                    <textarea
                      rows={2}
                      value={topic.subpoints.join('\n')}
                      onChange={(e) =>
                        updateTopic(idx, { subpoints: e.target.value.split('\n') })
                      }
                      placeholder="Subtópico A&#10;Subtópico B"
                      className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-[#121417] px-3 py-2 text-xs text-stone-900 dark:text-stone-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-stone-500 dark:text-stone-400 mb-1">
                      Referências do tópico (separadas por ponto e vírgula)
                    </label>
                    <input
                      type="text"
                      value={topic.verses.join('; ')}
                      onChange={(e) =>
                        updateTopic(idx, {
                          verses: e.target.value.split(';').map((v) => v.trim()),
                        })
                      }
                      placeholder="Ex.: Rm 8.28; Sl 46.1"
                      className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50/70 dark:bg-[#121417] px-3 py-2 text-xs text-stone-900 dark:text-stone-100"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Banco Homilético Integrado: Ilustrações, Frases de Impacto & Modelos de Apelo Pastoral (Melhoria 4) */}
          <div className="rounded-xl border border-[#1E3A5F]/25 dark:border-[#D4A359]/30 bg-[#FAF8F4] dark:bg-[#15181E] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
                  Banco Homilético de Púlpito (Apelos Pastorais, Ilustrações e Frases de Impacto)
                </h3>
                <p className="text-xs text-stone-600 dark:text-stone-400">
                  Insira com 1 clique um modelo de apelo pastoral na conclusão, uma ilustração homilética em um tópico ou uma máxima de impacto.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHomileticBank((v) => !v)}
                className="px-3 py-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] text-xs font-semibold text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
              >
                {showHomileticBank ? 'Ocultar Banco Homilético' : 'Abrir Banco de Apelos & Ilustrações'}
              </button>
            </div>

            {showHomileticBank && (
              <div className="pt-2 border-t border-stone-200 dark:border-stone-800 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHomileticBankTab('apelos')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      homileticBankTab === 'apelos'
                        ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                        : 'bg-white dark:bg-[#1A1D22] border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    Modelos de Apelo Pastoral ({PASTORAL_APPEAL_MODELS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setHomileticBankTab('ilustracoes')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      homileticBankTab === 'ilustracoes'
                        ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                        : 'bg-white dark:bg-[#1A1D22] border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    Ilustrações Homiléticas ({HOMILETIC_ILLUSTRATIONS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setHomileticBankTab('frases')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      homileticBankTab === 'frases'
                        ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                        : 'bg-white dark:bg-[#1A1D22] border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    Frases de Impacto ({PULPIT_IMPACT_QUOTES.length})
                  </button>
                </div>

                {homileticBankTab === 'apelos' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                    {PASTORAL_APPEAL_MODELS.map((ap) => (
                      <div
                        key={ap.id}
                        className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-3.5 flex flex-col justify-between gap-2.5"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#1E3A5F]/10 text-[#1E3A5F] dark:bg-[#D4A359]/15 dark:text-[#D4A359]">
                              Apelo: {ap.category}
                            </span>
                            <span className="font-mono text-[11px] text-stone-500 dark:text-stone-400">
                              {ap.keyVerseRef}
                            </span>
                          </div>
                          <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100">
                            {ap.title}
                          </h4>
                          <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                            {ap.conclusionText}
                          </p>
                          <p className="text-[11px] italic text-stone-500 dark:text-stone-400">
                            Direção de altar: {ap.prayerDirection}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const formattedAppeal = `${ap.conclusionText}\n\n[Direção de Apelo (${ap.keyVerseRef}): ${ap.prayerDirection}]`;
                            setEditingSermon((prev) => {
                              if (!prev) return prev;
                              const nextConclusion = prev.conclusion.trim()
                                ? `${prev.conclusion.trim()}\n\n${formattedAppeal}`
                                : formattedAppeal;
                              return { ...prev, conclusion: nextConclusion };
                            });
                            onNotify(`Modelo de apelo (${ap.category}) inserido em Conclusão e Apelo!`);
                          }}
                          className="w-full py-1.5 px-3 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] text-xs font-semibold text-white dark:text-[#121417] hover:opacity-90"
                        >
                          + Inserir em Conclusão e Apelo
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {homileticBankTab === 'ilustracoes' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                    {HOMILETIC_ILLUSTRATIONS.map((il) => (
                      <div
                        key={il.id}
                        className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-3.5 flex flex-col justify-between gap-2.5"
                      >
                        <div className="space-y-1">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#1E3A5F]/10 text-[#1E3A5F] dark:bg-[#D4A359]/15 dark:text-[#D4A359]">
                            {il.theme}
                          </span>
                          <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100 mt-1">
                            {il.title}
                          </h4>
                          <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                            {il.narrative}
                          </p>
                          <p className="text-[11px] font-medium text-[#1E3A5F] dark:text-[#E5C287]">
                            Aplicação: {il.pulpitBridge}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              const block = `Ilustração (${il.title}): ${il.narrative} — ${il.pulpitBridge}`;
                              setEditingSermon((prev) => {
                                if (!prev) return prev;
                                const nextIntro = prev.introduction.trim()
                                  ? `${prev.introduction.trim()}\n\n${block}`
                                  : block;
                                return { ...prev, introduction: nextIntro };
                              });
                              onNotify(`Ilustração "${il.title}" inserida na Introdução!`);
                            }}
                            className="flex-1 py-1.5 px-2.5 rounded-lg border border-stone-300 dark:border-stone-700 text-[11px] font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
                          >
                            + Na Introdução
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const block = `[Ilustração — ${il.title}]: ${il.narrative} (${il.pulpitBridge})`;
                              setEditingSermon((prev) => {
                                if (!prev) return prev;
                                const nextSupport = prev.supportCommentary.trim()
                                  ? `${prev.supportCommentary.trim()} | ${block}`
                                  : block;
                                return { ...prev, supportCommentary: nextSupport };
                              });
                              onNotify(`Ilustração "${il.title}" adicionada ao Comentário de Apoio!`);
                            }}
                            className="flex-1 py-1.5 px-2.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] text-[11px] font-semibold text-white dark:text-[#121417] hover:opacity-90"
                          >
                            + No Apoio Exegético
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {homileticBankTab === 'frases' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
                    {PULPIT_IMPACT_QUOTES.map((qt) => (
                      <div
                        key={qt.id}
                        className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-3.5 flex flex-col justify-between gap-2"
                      >
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#1E3A5F] dark:text-[#D4A359]">
                            {qt.theme} · {qt.authorOrContext}
                          </span>
                          <p className="text-xs font-editorial italic text-stone-800 dark:text-stone-200 leading-relaxed">
                            “{qt.quote}”
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSermon((prev) => {
                                if (!prev) return prev;
                                const nextIntro = prev.introduction.trim()
                                  ? `${prev.introduction.trim()}\n\n“${qt.quote}”`
                                  : `“${qt.quote}”`;
                                return { ...prev, introduction: nextIntro };
                              });
                              onNotify('Frase de impacto inserida na Introdução!');
                            }}
                            className="flex-1 py-1 px-2.5 rounded-lg border border-stone-300 dark:border-stone-700 text-[11px] font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800"
                          >
                            + Na Introdução
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSermon((prev) => {
                                if (!prev) return prev;
                                const nextConc = prev.conclusion.trim()
                                  ? `${prev.conclusion.trim()}\n\n“${qt.quote}”`
                                  : `“${qt.quote}”`;
                                return { ...prev, conclusion: nextConc };
                              });
                              onNotify('Frase de impacto inserida na Conclusão!');
                            }}
                            className="flex-1 py-1 px-2.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] text-[11px] font-semibold text-white dark:text-[#121417] hover:opacity-90"
                          >
                            + Na Conclusão
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                Aplicação Prática
              </label>
              <textarea
                rows={3}
                value={editingSermon.practicalApplication}
                onChange={(e) =>
                  setEditingSermon({ ...editingSermon, practicalApplication: e.target.value })
                }
                placeholder="Como a igreja deve aplicar esta palavra hoje?"
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                Conclusão e Apelo
              </label>
              <textarea
                rows={3}
                value={editingSermon.conclusion}
                onChange={(e) => setEditingSermon({ ...editingSermon, conclusion: e.target.value })}
                placeholder="Síntese final e convite à oração ou decisão..."
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                Referências Bíblicas Utilizadas (separadas por ;)
              </label>
              <input
                type="text"
                value={editingSermon.biblicalReferences.join('; ')}
                onChange={(e) =>
                  setEditingSermon({
                    ...editingSermon,
                    biblicalReferences: e.target.value
                      .split(';')
                      .map((r) => r.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Ex.: Sl 46.1-11; Is 41.10; Fp 4.6-7"
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                Comentários de Apoio / Observações Exegéticas
              </label>
              <input
                type="text"
                value={editingSermon.supportCommentary}
                onChange={(e) =>
                  setEditingSermon({ ...editingSermon, supportCommentary: e.target.value })
                }
                placeholder="Notas históricas, lexicais ou ilustrações..."
                className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-200 dark:border-stone-800">
            <button
              type="button"
              onClick={() => setEditingSermon(null)}
              className="px-4 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 text-sm font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] text-sm font-medium text-white dark:text-[#121417] hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              Salvar Esboço
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Sermon Detail / Pulpit Reader View
  if (selectedSermon) {
    const fav = isFavorite(selectedSermon.id);

    return (
      <article className={`print-content mx-auto ${readingMode ? 'max-w-3xl py-4' : 'max-w-4xl'}`}>
        <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-stone-200 dark:border-stone-800">
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 transition-colors whitespace-nowrap"
          >
            ← Voltar à biblioteca de esboços
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onStartTimer(selectedSermon.estimatedMinutes, selectedSermon.title)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3.5 py-2 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <Timer className="w-3.5 h-3.5" />
              Ministrar ({selectedSermon.estimatedMinutes} min)
            </button>

            <button
              type="button"
              onClick={onToggleReadingMode}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Modo Púlpito
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(selectedSermon.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                fav
                  ? 'border-[#854D0E]/40 bg-[#854D0E]/10 text-[#854D0E] dark:border-[#D4A359]/50 dark:bg-[#D4A359]/15 dark:text-[#E5C287]'
                  : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22] text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${fav ? 'fill-current' : ''}`} />
              {fav ? 'Favoritado' : 'Favoritar'}
            </button>

            <button
              type="button"
              onClick={() => setEditingSermon(selectedSermon)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap shrink-0"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Editar
            </button>

            <button
              type="button"
              onClick={() => handleShare(selectedSermon)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" />
              Compartilhar
            </button>

            <button
              type="button"
              onClick={() => onPrintDocument(buildSermonPrintDoc(selectedSermon))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir / PDF
            </button>

            {selectedSermon.isCustom && (
              <button
                type="button"
                onClick={() => {
                  onDeleteSermon(selectedSermon.id);
                  onSelect(null);
                  onNotify('Esboço removido.');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900/60 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Excluir
              </button>
            )}
          </div>
        </div>

        {/* Editorial Header */}
        <header className="pt-8 pb-6 border-b border-stone-200 dark:border-stone-800">
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
            <span>{selectedSermon.theme}</span>
            <span aria-hidden="true">·</span>
            <VerseRefButton reference={selectedSermon.baseText} onOpenVerse={onOpenVerse} />
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{selectedSermon.estimatedMinutes} min estimados</span>
            {selectedSermon.isCustom && (
              <>
                <span aria-hidden="true">·</span>
                <span>Esboço pessoal</span>
              </>
            )}
          </div>
          <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 dark:text-stone-100 leading-tight">
            {selectedSermon.title}
          </h1>
          {selectedSermon.authorName && (
            <div className="mt-3 inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 text-xs text-stone-700 dark:text-stone-300">
              <span className="font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
                Preletor / Autoria:
              </span>
              <span className="font-bold">{selectedSermon.authorName}</span>
              {selectedSermon.authorRole && (
                <span className="text-stone-500 dark:text-stone-400">
                  ({selectedSermon.authorRole})
                </span>
              )}
              {selectedSermon.authorChurch && (
                <span className="text-stone-500 dark:text-stone-400">
                  • {selectedSermon.authorChurch}
                </span>
              )}
            </div>
          )}
        </header>

        {/* Key Verse Pull Quote — Clean Top/Bottom Hairlines (Zero thick left borders) */}
        <blockquote className="my-7 py-5 border-y border-stone-200 dark:border-stone-800">
          <p className="font-editorial italic text-xl sm:text-2xl leading-relaxed text-stone-800 dark:text-stone-200">
            “{selectedSermon.keyVerse}”
          </p>
          <footer className="mt-2.5 text-xs text-stone-500 dark:text-stone-400 flex flex-wrap items-center gap-1.5">
            <span>Versículo-chave —</span>
            <VerseRefButton reference={selectedSermon.keyVerseRef} onOpenVerse={onOpenVerse} />
          </footer>
        </blockquote>

        {/* Main Reading Body */}
        <div className={`space-y-8 text-stone-800 dark:text-stone-200 ${READING_SCALE_CLASS[fontSize]}`}>
          <section>
            <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100 mb-3">
              Introdução
            </h2>
            <p className="text-stone-700 dark:text-stone-300">
              <RichBiblicalText text={selectedSermon.introduction} onOpenVerse={onOpenVerse} />
            </p>
          </section>

          <section className="space-y-6">
            <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100">
              Desenvolvimento dos Tópicos
            </h2>
            {selectedSermon.topics.map((topic, index) => (
              <div
                key={index}
                className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 sm:p-6 space-y-3"
              >
                <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                  {topic.title}
                </h3>
                <p className="text-stone-700 dark:text-stone-300">
                  <RichBiblicalText text={topic.content} onOpenVerse={onOpenVerse} />
                </p>
                {topic.subpoints.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1.5 text-stone-700 dark:text-stone-300">
                    {topic.subpoints.map((sub, sIdx) => (
                      <li key={sIdx}>
                        <RichBiblicalText text={sub} onOpenVerse={onOpenVerse} />
                      </li>
                    ))}
                  </ul>
                )}
                {topic.verses.length > 0 && (
                  <VerseRefList
                    label="Referências:"
                    references={topic.verses}
                    onOpenVerse={onOpenVerse}
                    className="pt-2"
                  />
                )}
              </div>
            ))}
          </section>

          <section className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#F4F0E8]/70 dark:bg-[#16191E] p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100 mb-2">
              Aplicação Prática
            </h2>
            <p className="text-stone-700 dark:text-stone-300">
              <RichBiblicalText text={selectedSermon.practicalApplication} onOpenVerse={onOpenVerse} />
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100 mb-3">
              Conclusão
            </h2>
            <p className="text-stone-700 dark:text-stone-300">
              <RichBiblicalText text={selectedSermon.conclusion} onOpenVerse={onOpenVerse} />
            </p>
          </section>

          <section className="pt-6 border-t border-stone-200 dark:border-stone-800 space-y-4 text-sm">
            <div>
              <h3 className="font-sans text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1.5">
                Referências Bíblicas Utilizadas
              </h3>
              <VerseRefList
                references={selectedSermon.biblicalReferences}
                onOpenVerse={onOpenVerse}
              />
            </div>

            {selectedSermon.supportCommentary && (
              <div>
                <h3 className="font-sans text-xs font-semibold text-stone-500 dark:text-stone-400 mb-1.5">
                  Comentário de Apoio Ministerial
                </h3>
                <p className="text-stone-700 dark:text-stone-300 leading-relaxed">
                  <RichBiblicalText text={selectedSermon.supportCommentary} onOpenVerse={onOpenVerse} />
                </p>
                <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400 italic">
                  {selectedSermon.bibliographicSource}
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Preaching History Section (Melhoria 1 — Controle de Púlpito) */}
        {!readingMode && (() => {
          const combinedHistory = getCombinedPreachingHistory(selectedSermon);
          return (
            <section className="no-print mt-10 pt-8 border-t border-stone-200 dark:border-stone-800">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#1E3A5F] dark:text-[#D4A359]" />
                    <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                      Histórico de Púlpito — Onde este Esboço já foi Ministrado
                    </h3>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-[#1E3A5F]/10 text-[#1E3A5F] dark:bg-[#D4A359]/15 dark:text-[#D4A359]">
                      {combinedHistory.length} {combinedHistory.length === 1 ? 'ministração' : 'ministrações'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                    Controle pastoral para evitar repetir a mesma mensagem na mesma congregação. Reúne agendamentos vinculados e registros manuais.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPreachingForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3.5 py-2 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {showPreachingForm ? 'Fechar formulário' : 'Registrar Ministração'}
                </button>
              </div>

              {showPreachingForm && (
                <form
                  onSubmit={handleAddPreachingRecord}
                  className="mt-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-50/80 dark:bg-[#16191E] p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                        Igreja / Congregação *
                      </label>
                      <input
                        type="text"
                        required
                        value={preachChurch}
                        onChange={(e) => setPreachChurch(e.target.value)}
                        placeholder="Ex.: AD Sede / Congregação Betel"
                        className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs text-stone-900 dark:text-stone-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                        Culto / Evento
                      </label>
                      <input
                        type="text"
                        value={preachEvent}
                        onChange={(e) => setPreachEvent(e.target.value)}
                        placeholder="Ex.: Culto de Ensino, Santa Ceia, Congresso"
                        className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs text-stone-900 dark:text-stone-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                        Data da Ministração *
                      </label>
                      <input
                        type="date"
                        required
                        value={preachDate}
                        onChange={(e) => setPreachDate(e.target.value)}
                        className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs font-mono text-stone-900 dark:text-stone-100"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                    <div className="flex-1">
                      <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                        Observações / Frutos da Mensagem (opcional)
                      </label>
                      <input
                        type="text"
                        value={preachNotes}
                        onChange={(e) => setPreachNotes(e.target.value)}
                        placeholder="Ex.: 3 vidas aceitaram a Cristo; igreja muito receptiva..."
                        className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-2 text-xs text-stone-900 dark:text-stone-100"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] text-xs font-semibold text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
                    >
                      Salvar no Histórico
                    </button>
                  </div>
                </form>
              )}

              {combinedHistory.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-stone-200 dark:border-stone-800 p-4 text-xs text-stone-500 dark:text-stone-400 flex items-center justify-between gap-3">
                  <span>
                    Nenhuma ministração registrada para este esboço ainda. Registre acima ou vincule este esboço na Agenda Ministerial.
                  </span>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {combinedHistory.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-[#1E3A5F] dark:text-[#D4A359] tabular-nums">
                            {rec.date.split('-').reverse().join('/')}
                          </span>
                          <span aria-hidden="true" className="text-stone-400">·</span>
                          <span className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate">
                            {rec.churchName}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                              rec.source === 'agenda'
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20'
                                : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300'
                            }`}
                          >
                            {rec.source === 'agenda' ? 'Agenda Ministerial' : 'Registro de Púlpito'}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-stone-700 dark:text-stone-300">
                          {rec.eventName}
                        </p>
                        {rec.notes && (
                          <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                            {rec.notes}
                          </p>
                        )}
                      </div>

                      {rec.source === 'manual' && (
                        <button
                          type="button"
                          onClick={() => handleDeletePreachingRecord(rec.id)}
                          className="p-1.5 text-stone-400 hover:text-red-600 dark:hover:text-red-400 shrink-0"
                          title="Remover registro"
                          aria-label="Remover registro de ministração"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })()}

        {/* Linked Personal Notes Section */}
        {!readingMode && (
          <section className="no-print mt-10 pt-8 border-t border-stone-200 dark:border-stone-800">
            <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
              Anotações Pessoais sobre este Esboço
            </h3>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              Registre ilustrações, avisos ou observações específicas para a igreja local.
            </p>

            <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
              <textarea
                rows={2}
                value={quickNoteText}
                onChange={(e) => setQuickNoteText(e.target.value)}
                placeholder="Escreva uma anotação pessoal para esta ministração..."
                className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
              />
              <button
                type="button"
                onClick={handleSaveQuickNote}
                className="self-end sm:self-stretch px-4 py-2.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap shrink-0"
              >
                Salvar nota
              </button>
            </div>

            {linkedNotes.length > 0 && (
              <div className="mt-4 divide-y divide-stone-200 dark:divide-stone-800 border-t border-stone-200 dark:border-stone-800">
                {linkedNotes.map((note) => (
                  <div key={note.id} className="py-3.5 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm text-stone-800 dark:text-stone-200 whitespace-pre-line">
                        {note.content}
                      </p>
                      <span className="mt-1 block text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                        Atualizado em {note.updatedAt}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(note.id)}
                      className="p-1.5 text-stone-400 hover:text-red-600 dark:hover:text-red-400"
                      aria-label="Excluir anotação"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </article>
    );
  }

  // Library Index View
  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
        <div>
          <h1 className="text-3xl font-semibold text-stone-900 dark:text-stone-100">
            Biblioteca de Esboços Bíblicos
          </h1>
          <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
            Consulte pregações estruturadas em 20 temas ministeriais ou elabore seus próprios esboços com acesso integral offline.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditingSermon(createEmptySermon())}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2.5 text-sm font-medium text-white dark:text-[#121417] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Novo Esboço
        </button>
      </div>

      {/* Search + Mine Toggle */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por título, tema, texto base ou palavra-chave..."
            className="w-full rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] pl-10 pr-4 py-2.5 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#1E3A5F] dark:focus:ring-[#D4A359]"
          />
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-stone-200/70 dark:bg-stone-800/80 shrink-0">
          <button
            type="button"
            onClick={() => setOnlyMine(false)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              !onlyMine
                ? 'bg-white dark:bg-[#1A1D22] text-stone-900 dark:text-stone-100 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            Todos ({sermons.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyMine(true)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              onlyMine
                ? 'bg-white dark:bg-[#1A1D22] text-stone-900 dark:text-stone-100 shadow-xs'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
            }`}
          >
            Meus Esboços ({sermons.filter((s) => s.isCustom).length})
          </button>
        </div>
      </div>

      {/* 20 Theme Filter Buttons */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setActiveTheme('Todos')}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
            activeTheme === 'Todos'
              ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
              : 'bg-stone-100 dark:bg-stone-800/70 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
          }`}
        >
          Todos os temas
        </button>
        {SERMON_THEMES.map((theme) => (
          <button
            key={theme}
            type="button"
            onClick={() => setActiveTheme(theme)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              activeTheme === theme
                ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                : 'bg-stone-100 dark:bg-stone-800/70 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
            }`}
          >
            {theme}
          </button>
        ))}
      </div>

      {/* Catalog List */}
      {filteredSermons.length === 0 ? (
        <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-10 text-center">
          <p className="text-base font-medium text-stone-900 dark:text-stone-100">
            Nenhum esboço encontrado para este filtro.
          </p>
          <p className="mt-1.5 text-sm text-stone-500 dark:text-stone-400">
            Limpe a pesquisa ou crie um novo esboço personalizado para este tema.
          </p>
          <button
            type="button"
            onClick={() => setEditingSermon(createEmptySermon())}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs font-medium text-white dark:text-[#121417]"
          >
            <Plus className="w-3.5 h-3.5" />
            Criar primeiro esboço
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSermons.map((sermon) => {
            const fav = isFavorite(sermon.id);
            const preachHistory = getCombinedPreachingHistory(sermon);
            const lastPreached = preachHistory[0];
            return (
              <div
                key={sermon.id}
                onClick={() => onSelect(sermon)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(sermon);
                  }
                }}
                className="group cursor-pointer rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 hover:border-[#1E3A5F]/40 dark:hover:border-[#D4A359]/40 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359]">
                        {sermon.theme}
                      </span>
                      <span aria-hidden="true">·</span>
                      <VerseRefButton reference={sermon.baseText} onOpenVerse={onOpenVerse} />
                      {preachHistory.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium text-[11px]"
                            title={
                              lastPreached
                                ? `Última ministração: ${lastPreached.churchName} (${lastPreached.date.split('-').reverse().join('/')})`
                                : undefined
                            }
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Ministrado {preachHistory.length}x
                          </span>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(sermon.id);
                      }}
                      className={`p-1 rounded transition-colors shrink-0 ${
                        fav
                          ? 'text-[#854D0E] dark:text-[#D4A359]'
                          : 'text-stone-400 hover:text-stone-700 dark:hover:text-stone-200'
                      }`}
                      aria-label={fav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                    >
                      <Bookmark className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <h3 className="mt-2 text-lg font-semibold text-stone-900 dark:text-stone-100 group-hover:text-[#1E3A5F] dark:group-hover:text-[#E5C287] transition-colors">
                    {sermon.title}
                  </h3>

                  <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 line-clamp-2 leading-relaxed">
                    “{sermon.keyVerse}”
                  </p>

                  {lastPreached && (
                    <p className="mt-2.5 text-[11px] text-stone-500 dark:text-stone-400 flex items-center gap-1.5 truncate">
                      <Calendar className="w-3 h-3 text-[#1E3A5F] dark:text-[#D4A359] shrink-0" />
                      <span className="truncate">
                        Último púlpito: <strong>{lastPreached.churchName}</strong> ({lastPreached.date.split('-').reverse().join('/')})
                      </span>
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3.5 border-t border-stone-100 dark:border-stone-800/80 flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    {sermon.estimatedMinutes} min · {sermon.topics.length} tópicos
                  </span>
                  <span className="font-medium text-stone-700 dark:text-stone-300 group-hover:underline">
                    Abrir esboço →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
