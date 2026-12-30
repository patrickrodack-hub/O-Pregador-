import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Clock,
  Cloud,
  Database,
  Download,
  Edit3,
  FileText,
  GraduationCap,
  History,
  Library,
  Plus,
  Printer,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { MinisterialAgendaView } from '../components/MinisterialAgendaView';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { VerseRefButton } from '../components/VerseRefButton';
import { COMMENTARY_ENTRIES } from '../data/commentaries';
import { LITURGY_GUIDES } from '../data/liturgies';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  AgendaPrepConfig,
  AppointmentStatus,
  CommentaryEntry,
  DoctrineStudy,
  EbdLesson,
  FavoriteItem,
  HistoryEntry,
  MinisterialAppointment,
  OfflineDatabaseMeta,
  PersonalNote,
  SermonOutline,
} from '../types';
import { getTodayIso } from '../utils/agendaPrepEngine';
import { downloadTextFile } from '../utils/exportHelpers';
import {
  buildEbdPrintDoc,
  buildSermonPrintDoc,
  buildStudyPrintDoc,
  PrintableDocument,
} from '../utils/printEngine';

export type PersonalTab =
  | 'agenda'
  | 'geradas'
  | 'favoritos'
  | 'meus-materiais'
  | 'anotacoes'
  | 'historico'
  | 'backup';

interface PersonalAreaModuleProps {
  sermons: SermonOutline[];
  studies: DoctrineStudy[];
  ebdLessons: EbdLesson[];
  appointments: MinisterialAppointment[];
  agendaPrepConfig: AgendaPrepConfig;
  offlineCommentaries?: CommentaryEntry[];
  offlineMeta?: OfflineDatabaseMeta;
  knowledgeModulesCount?: number;
  favorites: FavoriteItem[];
  notes: PersonalNote[];
  history: HistoryEntry[];
  lastSyncedAt: string;
  initialTab?: PersonalTab | null;
  onClearInitialTab?: () => void;
  onOpenItem: (type: FavoriteItem['type'], itemId: string) => void;
  onOpenSermonInPulpit?: (sermon: SermonOutline) => void;
  onEditSermon: (sermon: SermonOutline) => void;
  onDeleteSermon: (id: string) => void;
  onDeleteStudy?: (id: string) => void;
  onDeleteEbdLesson?: (id: string) => void;
  onSaveAppointment: (appt: MinisterialAppointment) => void;
  onDeleteAppointment: (id: string) => void;
  onUpdateAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  onAcknowledgePrepDate: (appointmentId: string, isoDate: string) => void;
  onUpdateAgendaPrepConfig: (partial: Partial<AgendaPrepConfig>) => void;
  onOpenOfflineBase?: () => void;
  onOpenVerse: (reference: string) => void;
  onPrintDocument: (doc: PrintableDocument) => void;
  onGoToGenerator: () => void;
  onToggleFavorite: (type: FavoriteItem['type'], itemId: string) => void;
  onSaveNote: (note: PersonalNote) => void;
  onDeleteNote: (id: string) => void;
  onClearHistory: () => void;
  onExportBackup: () => string;
  onImportBackup: (raw: string, mode?: 'merge' | 'replace') => boolean;
  onMarkSynced: () => void;
  onOpenBackupCenter?: () => void;
  onNotify: (msg: string) => void;
}

const NOTE_CATEGORIES = ['Pregação', 'Doutrina', 'EBD', 'Liturgia', 'Pastoral', 'Geral'];

export const PersonalAreaModule: React.FC<PersonalAreaModuleProps> = ({
  sermons,
  studies,
  ebdLessons,
  appointments,
  agendaPrepConfig,
  offlineCommentaries = [],
  offlineMeta,
  knowledgeModulesCount = 0,
  favorites,
  notes,
  history,
  lastSyncedAt,
  initialTab,
  onClearInitialTab,
  onOpenItem,
  onOpenSermonInPulpit,
  onEditSermon,
  onDeleteSermon,
  onDeleteStudy,
  onDeleteEbdLesson,
  onSaveAppointment,
  onDeleteAppointment,
  onUpdateAppointmentStatus,
  onAcknowledgePrepDate,
  onUpdateAgendaPrepConfig,
  onOpenOfflineBase,
  onOpenVerse,
  onPrintDocument,
  onGoToGenerator,
  onToggleFavorite,
  onSaveNote,
  onDeleteNote,
  onClearHistory,
  onExportBackup,
  onImportBackup,
  onMarkSynced,
  onOpenBackupCenter,
  onNotify,
}) => {
  const [activeTab, setActiveTab] = useState<PersonalTab>(initialTab ?? 'agenda');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteCategory, setNoteCategory] = useState('Pregação');
  const [noteContent, setNoteContent] = useState('');
  const [noteFilter, setNoteFilter] = useState('Todas');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isOnline = useOnlineStatus();

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
      onClearInitialTab?.();
    }
  }, [initialTab, onClearInitialTab]);

  const resolveFavoriteMeta = (fav: FavoriteItem) => {
    if (fav.type === 'esboco') {
      const s = sermons.find((x) => x.id === fav.itemId);
      return s ? { title: s.title, subtitle: `Esboço · ${s.theme} · ${s.baseText}` } : null;
    }
    if (fav.type === 'estudo') {
      const st = studies.find((x) => x.id === fav.itemId);
      return st ? { title: st.title, subtitle: `Estudo · ${st.category}` } : null;
    }
    if (fav.type === 'ebd') {
      const l = ebdLessons.find((x) => x.id === fav.itemId);
      return l ? { title: l.title, subtitle: `EBD · Classe ${l.classLevel}` } : null;
    }
    if (fav.type === 'liturgia') {
      const lit = LITURGY_GUIDES.find((x) => x.id === fav.itemId);
      return lit ? { title: lit.title, subtitle: `Liturgia · ${lit.category}` } : null;
    }
    const com =
      offlineCommentaries.find((x) => x.id === fav.itemId) ||
      COMMENTARY_ENTRIES.find((x) => x.id === fav.itemId);
    return com ? { title: com.title, subtitle: `Comentário · ${com.passage}` } : null;
  };

  const generatedSermons = sermons.filter((s) => s.sourceType === 'generated');
  const generatedStudies = studies.filter((s) => s.sourceType === 'generated');
  const generatedEbd = ebdLessons.filter((l) => l.sourceType === 'generated');
  const totalGeneratedCount =
    generatedSermons.length + generatedStudies.length + generatedEbd.length;
  const customSermons = sermons.filter((s) => s.isCustom);
  const customStudies = studies.filter((s) => s.isCustom);
  const customEbd = ebdLessons.filter((l) => l.isCustom);

  const filteredNotes = notes.filter((n) =>
    noteFilter === 'Todas' ? true : n.category === noteFilter
  );

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) {
      onNotify('Informe o título e o texto da anotação.');
      return;
    }
    onSaveNote({
      id: `note-${Date.now()}`,
      title: noteTitle.trim(),
      category: noteCategory,
      content: noteContent.trim(),
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setNoteTitle('');
    setNoteContent('');
    onNotify('Anotação pessoal salva offline.');
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportBackup(String(reader.result ?? ''), restoreMode);
      onNotify(
        ok
          ? restoreMode === 'merge'
            ? 'Backup importado e mesclado com sucesso no seu acervo.'
            : 'Backup restaurado por substituição completa com sucesso.'
          : 'Arquivo inválido. Selecione um backup JSON exportado pelo aplicativo.'
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const todayIso = getTodayIso();
  const upcomingAppointmentsCount = appointments.filter(
    (a) => a.date >= todayIso && a.status !== 'cancelado'
  ).length;

  const tabs: { id: PersonalTab; label: string; count?: number }[] = [
    { id: 'agenda', label: 'Agenda Ministerial', count: upcomingAppointmentsCount },
    { id: 'geradas', label: 'Gerados Offline', count: totalGeneratedCount },
    { id: 'favoritos', label: 'Favoritos', count: favorites.length },
    {
      id: 'meus-materiais',
      label: 'Meus Materiais',
      count: customSermons.length + customStudies.length + customEbd.length,
    },
    { id: 'anotacoes', label: 'Anotações', count: notes.length },
    { id: 'historico', label: 'Histórico', count: history.length },
    { id: 'backup', label: 'Offline & Backup' },
  ];

  const handleDeleteWithConfirm = (sermon: SermonOutline) => {
    if (confirmDeleteId === sermon.id) {
      onDeleteSermon(sermon.id);
      setConfirmDeleteId(null);
      onNotify(`Ministração "${sermon.title}" excluída.`);
    } else {
      setConfirmDeleteId(sermon.id);
    }
  };

  return (
    <div className="space-y-8">
        <div className="pb-6 border-b border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold text-stone-900 dark:text-stone-100">
              Área Pessoal do Ministro
            </h1>
            <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
              Gerencie sua agenda de pregações com lembretes diários do texto da ministração, centralize materiais gerados offline, favoritos, anotações e backup do acervo.
            </p>
          </div>
          {onOpenBackupCenter && (
            <button
              type="button"
              onClick={onOpenBackupCenter}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2.5 text-xs font-bold text-white dark:text-[#121417] hover:opacity-90 shadow-sm shrink-0"
            >
              <Database className="w-4 h-4" />
              <span>Central de Backups &amp; Restauração</span>
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-stone-200 dark:border-stone-800 pb-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setConfirmDeleteId(null);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                activeTab === tab.id
                  ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                  : 'bg-stone-100 dark:bg-stone-800/70 text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
              }`}
            >
              {tab.label}
              {typeof tab.count === 'number' ? ` (${tab.count})` : ''}
            </button>
          ))}
        </div>

        {/* Agenda Ministerial do Pregador */}
        {activeTab === 'agenda' && (
          <MinisterialAgendaView
            appointments={appointments}
            prepConfig={agendaPrepConfig}
            sermons={sermons}
            onSaveAppointment={onSaveAppointment}
            onDeleteAppointment={onDeleteAppointment}
            onUpdateStatus={onUpdateAppointmentStatus}
            onAcknowledgePrepDate={onAcknowledgePrepDate}
            onUpdatePrepConfig={onUpdateAgendaPrepConfig}
            onOpenSermon={(sermonId) => onOpenItem('esboco', sermonId)}
            onOpenSermonInPulpit={onOpenSermonInPulpit}
            onOpenVerse={onOpenVerse}
            onPrintDocument={onPrintDocument}
            onNotify={onNotify}
          />
        )}

        {/* Materiais Gerados Offline (Ministrações, Estudos e EBD) */}
        {activeTab === 'geradas' && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                  Materiais Gerados Salvos Offline ({totalGeneratedCount})
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Todas as ministrações, estudos bíblicos e aulas de EBD gerados ficam salvos neste dispositivo para abrir, editar, imprimir em PDF ou usar no púlpito sem internet.
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToGenerator}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3.5 py-2 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Gerar Novo Material
              </button>
            </div>

            {totalGeneratedCount === 0 ? (
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-10 text-center space-y-3">
                <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                  Nenhum material gerado salvo offline ainda.
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-400 max-w-md mx-auto">
                  Use o Gerador Ministerial para criar ministrações, estudos doutrinários ou aulas de EBD e clique em “Salvar Offline”.
                </p>
                <button
                  type="button"
                  onClick={onGoToGenerator}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Ir para o Gerador Ministerial
                </button>
              </div>
            ) : (
              <div className="space-y-8">
                {generatedSermons.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-stone-700 dark:text-stone-300">
                      Ministrações e Pregações Geradas ({generatedSermons.length})
                    </h3>
                    {generatedSermons.map((sermon) => {
                  const awaitingConfirm = confirmDeleteId === sermon.id;
                  return (
                    <div
                      key={sermon.id}
                      className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                            <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359]">
                              {sermon.theme}
                            </span>
                            <span aria-hidden="true">·</span>
                            <VerseRefButton
                              reference={sermon.baseText}
                              onOpenVerse={onOpenVerse}
                            />
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="w-3 h-3" />
                              {sermon.estimatedMinutes} min
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{sermon.updatedAt}</span>
                          </div>

                          <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                            {sermon.title}
                          </h3>

                          {sermon.keyVerse && (
                            <p className="text-sm text-stone-600 dark:text-stone-400 line-clamp-2 italic font-editorial">
                              “{sermon.keyVerse}”
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                          {sermon.topics.length} tópico(s) · {sermon.biblicalReferences.length} referência(s)
                        </span>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenItem('esboco', sermon.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3 py-1.5 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            Abrir
                          </button>

                          <button
                            type="button"
                            onClick={() => onEditSermon(sermon)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Editar
                          </button>

                          <button
                            type="button"
                            onClick={() => onPrintDocument(buildSermonPrintDoc(sermon))}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Imprimir / PDF
                          </button>

                          {awaitingConfirm ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteWithConfirm(sermon)}
                                className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap"
                              >
                                Confirmar exclusão
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-stone-200 dark:border-stone-700 px-2.5 py-1.5 text-xs font-medium text-stone-600 dark:text-stone-300 whitespace-nowrap"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleDeleteWithConfirm(sermon)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900/60 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 whitespace-nowrap"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Excluir
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                  </div>
                )}

                {generatedStudies.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
                      <Library className="w-4 h-4 text-[#1E3A5F] dark:text-[#D4A359]" />
                      Estudos Doutrinários Gerados ({generatedStudies.length})
                    </h3>
                    {generatedStudies.map((study) => {
                      const awaitingConfirm = confirmDeleteId === study.id;
                      return (
                        <div
                          key={study.id}
                          className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                            <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359]">
                              {study.category}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{study.estimatedReadMinutes} min leitura</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{study.updatedAt}</span>
                          </div>
                          <h4 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                            {study.title}
                          </h4>
                          <p className="text-sm text-stone-600 dark:text-stone-400 line-clamp-2">
                            {study.objective}
                          </p>
                          <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                              {study.sections.length} seções · {study.references.length} referências
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onOpenItem('estudo', study.id)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3 py-1.5 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                Abrir estudo
                              </button>
                              <button
                                type="button"
                                onClick={() => onPrintDocument(buildStudyPrintDoc(study))}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                Imprimir / PDF
                              </button>
                              {onDeleteStudy &&
                                (awaitingConfirm ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onDeleteStudy(study.id);
                                        setConfirmDeleteId(null);
                                        onNotify(`Estudo "${study.title}" excluído.`);
                                      }}
                                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap"
                                    >
                                      Confirmar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="rounded-lg border border-stone-200 dark:border-stone-700 px-2.5 py-1.5 text-xs text-stone-600 dark:text-stone-300 whitespace-nowrap"
                                    >
                                      Cancelar
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(study.id)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900/60 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 whitespace-nowrap"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    Excluir
                                  </button>
                                ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {generatedEbd.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-stone-700 dark:text-stone-300 flex items-center gap-1.5">
                      <GraduationCap className="w-4 h-4 text-[#1E3A5F] dark:text-[#D4A359]" />
                      Aulas de EBD Geradas ({generatedEbd.length})
                    </h3>
                    {generatedEbd.map((lesson) => {
                      const awaitingConfirm = confirmDeleteId === lesson.id;
                      return (
                        <div
                          key={lesson.id}
                          className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                            <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359]">
                              Classe {lesson.classLevel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <VerseRefButton reference={lesson.goldenTextRef} onOpenVerse={onOpenVerse} />
                            <span aria-hidden="true">·</span>
                            <span>{lesson.durationMinutes} min</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{lesson.updatedAt}</span>
                          </div>
                          <h4 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                            {lesson.title}
                          </h4>
                          <p className="text-sm text-stone-600 dark:text-stone-400 line-clamp-2">
                            {lesson.practicalTruth}
                          </p>
                          <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                              {lesson.teachingScript.length} etapas · {lesson.questionnaire.length} perguntas
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onOpenItem('ebd', lesson.id)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3 py-1.5 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                Abrir aula
                              </button>
                              <button
                                type="button"
                                onClick={() => onPrintDocument(buildEbdPrintDoc(lesson))}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                Imprimir / PDF
                              </button>
                              {onDeleteEbdLesson &&
                                (awaitingConfirm ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onDeleteEbdLesson(lesson.id);
                                        setConfirmDeleteId(null);
                                        onNotify(`Aula "${lesson.title}" excluída.`);
                                      }}
                                      className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap"
                                    >
                                      Confirmar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="rounded-lg border border-stone-200 dark:border-stone-700 px-2.5 py-1.5 text-xs text-stone-600 dark:text-stone-300 whitespace-nowrap"
                                    >
                                      Cancelar
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(lesson.id)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900/60 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 whitespace-nowrap"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    Excluir
                                  </button>
                                ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

      {/* Favoritos */}
      {activeTab === 'favoritos' && (
        <section className="space-y-4">
          {favorites.length === 0 ? (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-10 text-center text-sm text-stone-600 dark:text-stone-400">
              Você ainda não favoritou nenhum esboço, estudo, aula ou liturgia. Clique no ícone de marcador em qualquer item para acesso rápido no púlpito.
            </div>
          ) : (
            <div className="divide-y divide-stone-200 dark:divide-stone-800 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22]">
              {favorites.map((fav) => {
                const meta = resolveFavoriteMeta(fav);
                if (!meta) return null;
                return (
                  <div
                    key={`${fav.type}-${fav.itemId}`}
                    className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-stone-50 dark:hover:bg-stone-900/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenItem(fav.type, fav.itemId)}
                      className="text-left flex-1 min-w-0"
                    >
                      <div className="text-xs text-stone-500 dark:text-stone-400">{meta.subtitle}</div>
                      <div className="mt-1 text-base font-semibold text-stone-900 dark:text-stone-100 truncate">
                        {meta.title}
                      </div>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenItem(fav.type, fav.itemId)}
                        className="text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap"
                      >
                        Abrir →
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(fav.type, fav.itemId)}
                        className="p-1.5 text-[#854D0E] dark:text-[#D4A359] hover:opacity-75"
                        aria-label="Remover dos favoritos"
                      >
                        <Bookmark className="w-4 h-4 fill-current" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Meus Materiais Autorais */}
      {activeTab === 'meus-materiais' && (
        <section className="space-y-6">
          {customSermons.length === 0 && customStudies.length === 0 && customEbd.length === 0 ? (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-10 text-center text-sm text-stone-600 dark:text-stone-400">
              Seus esboços, estudos doutrinários e planos de EBD criados aparecerão organizados aqui para acesso imediato offline.
            </div>
          ) : (
            <div className="space-y-6">
              {customSermons.length > 0 && (
                <div>
                  <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100 mb-3">
                    Meus Esboços ({customSermons.length})
                  </h2>
                  <div className="divide-y divide-stone-200 dark:divide-stone-800 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22]">
                    {customSermons.map((s) => (
                      <div
                        key={s.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-stone-50 dark:hover:bg-stone-900/40"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                            <span>{s.theme}</span>
                            <span aria-hidden="true">·</span>
                            <VerseRefButton reference={s.baseText} onOpenVerse={onOpenVerse} />
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{s.estimatedMinutes} min</span>
                            {s.sourceType === 'generated' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#1E3A5F] dark:text-[#D4A359] font-medium">
                                  Gerada
                                </span>
                              </>
                            )}
                          </div>
                          <div className="mt-0.5 text-sm font-semibold text-stone-900 dark:text-stone-100">
                            {s.title}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpenItem('esboco', s.id)}
                            className="text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap"
                          >
                            Abrir
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditSermon(s)}
                            className="text-xs font-medium text-stone-600 dark:text-stone-300 hover:underline whitespace-nowrap"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => onPrintDocument(buildSermonPrintDoc(s))}
                            className="text-xs font-medium text-stone-600 dark:text-stone-300 hover:underline whitespace-nowrap"
                          >
                            Imprimir / PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteWithConfirm(s)}
                            className="text-xs font-medium text-red-700 dark:text-red-400 hover:underline whitespace-nowrap"
                          >
                            {confirmDeleteId === s.id ? 'Confirmar?' : 'Excluir'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {customStudies.length > 0 && (
                <div>
                  <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100 mb-3">
                    Meus Estudos ({customStudies.length})
                  </h2>
                  <div className="divide-y divide-stone-200 dark:divide-stone-800 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22]">
                    {customStudies.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onOpenItem('estudo', st.id)}
                        className="w-full text-left p-4 flex items-center justify-between gap-4 hover:bg-stone-50 dark:hover:bg-stone-900/40"
                      >
                        <div>
                          <div className="text-xs text-stone-500 dark:text-stone-400">{st.category}</div>
                          <div className="mt-0.5 text-sm font-semibold text-stone-900 dark:text-stone-100">
                            {st.title}
                          </div>
                        </div>
                        <span className="text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] whitespace-nowrap">
                          Abrir →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {customEbd.length > 0 && (
                <div>
                  <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100 mb-3">
                    Minhas Aulas de EBD ({customEbd.length})
                  </h2>
                  <div className="divide-y divide-stone-200 dark:divide-stone-800 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22]">
                    {customEbd.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => onOpenItem('ebd', l.id)}
                        className="w-full text-left p-4 flex items-center justify-between gap-4 hover:bg-stone-50 dark:hover:bg-stone-900/40"
                      >
                        <div>
                          <div className="text-xs text-stone-500 dark:text-stone-400">
                            Classe {l.classLevel} · {l.durationMinutes} min
                          </div>
                          <div className="mt-0.5 text-sm font-semibold text-stone-900 dark:text-stone-100">
                            {l.title}
                          </div>
                        </div>
                        <span className="text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] whitespace-nowrap">
                          Abrir →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Anotações Pessoais */}
      {activeTab === 'anotacoes' && (
        <section className="space-y-6">
          <form
            onSubmit={handleAddNote}
            className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-4"
          >
            <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              Nova Anotação Ministerial
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Título da anotação..."
                className="md:col-span-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3.5 py-2 text-sm text-stone-900 dark:text-stone-100"
              />
              <select
                value={noteCategory}
                onChange={(e) => setNoteCategory(e.target.value)}
                className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3 py-2 text-sm text-stone-900 dark:text-stone-100"
              >
                {NOTE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              rows={3}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Escreva ilustrações, reflexões devocionais, pautas de obreiros ou lembretes pastorais..."
              className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#121417] px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs font-medium text-white dark:text-[#121417]"
              >
                <Plus className="w-3.5 h-3.5" />
                Salvar Anotação
              </button>
            </div>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {['Todas', ...NOTE_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setNoteFilter(cat)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  noteFilter === cat
                    ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredNotes.map((note) => (
              <div
                key={note.id}
                className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
                    <span className="font-medium text-[#1E3A5F] dark:text-[#D4A359]">
                      {note.category}
                    </span>
                    <span className="tabular-nums">{note.updatedAt}</span>
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-stone-900 dark:text-stone-100">
                    {note.title}
                  </h3>
                  <p className="mt-2 text-sm text-stone-600 dark:text-stone-400 whitespace-pre-line leading-relaxed">
                    {note.content}
                  </p>
                </div>
                <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between text-xs">
                  {note.linkedItemType && note.linkedItemId ? (
                    <button
                      type="button"
                      onClick={() => onOpenItem(note.linkedItemType!, note.linkedItemId!)}
                      className="inline-flex items-center gap-1 text-[#1E3A5F] dark:text-[#D4A359] hover:underline truncate max-w-[200px]"
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{note.linkedItemTitle ?? 'Abrir item vinculado'}</span>
                    </button>
                  ) : (
                    <span className="text-stone-400">Anotação livre</span>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteNote(note.id)}
                    className="text-stone-400 hover:text-red-600 dark:hover:text-red-400 p-1"
                    aria-label="Excluir anotação"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Histórico */}
      {activeTab === 'historico' && (
        <section className="space-y-4">
          {history.length === 0 ? (
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-10 text-center text-sm text-stone-600 dark:text-stone-400">
              Seu histórico de consultas recentes aparecerá aqui automaticamente conforme você abrir esboços, estudos, liturgias ou aulas de EBD.
            </div>
          ) : (
            <>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    onNotify('Histórico limpo.');
                  }}
                  className="text-xs font-medium text-stone-500 hover:text-red-600 dark:hover:text-red-400"
                >
                  Limpar histórico
                </button>
              </div>
              <div className="divide-y divide-stone-200 dark:divide-stone-800 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22]">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onOpenItem(item.type, item.itemId)}
                    className="w-full text-left p-4 flex items-center justify-between gap-4 hover:bg-stone-50 dark:hover:bg-stone-900/40"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <History className="w-4 h-4 text-stone-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                          {item.title}
                        </div>
                        <div className="text-xs text-stone-500 dark:text-stone-400 truncate">
                          {item.subtitle}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-stone-400 tabular-nums shrink-0">
                      {item.visitedAt}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* Offline & Backup */}
      {activeTab === 'backup' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                Banco de Dados Local (Offline)
              </h2>
              <Cloud className="w-4 h-4 text-stone-400" />
            </div>
            <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
              Todos os esboços, estudos doutrinários, planos de EBD, liturgias, pesquisa bíblica, favoritos, anotações e histórico estão armazenados localmente neste dispositivo para uso imediato sem internet.
            </p>
            <dl className="divide-y divide-stone-100 dark:divide-stone-800 text-xs">
              <div className="py-2.5 flex justify-between">
                <dt className="text-stone-500 dark:text-stone-400">Conexão atual</dt>
                <dd className="font-medium text-stone-900 dark:text-stone-100">
                  {isOnline ? 'Conectado à internet' : 'Modo offline ativo'}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-stone-500 dark:text-stone-400">Última atualização local</dt>
                <dd className="font-mono tabular-nums text-stone-900 dark:text-stone-100">
                  {new Date(lastSyncedAt).toLocaleString('pt-BR')}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-stone-500 dark:text-stone-400">Acervo ministerial offline</dt>
                <dd className="font-mono tabular-nums text-stone-900 dark:text-stone-100">
                  {sermons.length} esboços · {studies.length} estudos · {ebdLessons.length} aulas EBD
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-stone-500 dark:text-stone-400">Bíblia 100% offline (IndexedDB)</dt>
                <dd className="font-mono tabular-nums text-stone-900 dark:text-stone-100">
                  {offlineMeta && offlineMeta.bibleTotalBooks >= 66
                    ? `${offlineMeta.bibleTotalBooks} livros · ${offlineMeta.bibleTotalVerses.toLocaleString('pt-BR')} vers.`
                    : 'Pendente de sincronização'}
                </dd>
              </div>
              <div className="py-2.5 flex justify-between">
                <dt className="text-stone-500 dark:text-stone-400">Módulos PDF &amp; Comentários</dt>
                <dd className="font-mono tabular-nums text-stone-900 dark:text-stone-100">
                  {knowledgeModulesCount} módulo(s) PDF · {offlineCommentaries.length + COMMENTARY_ENTRIES.length} comentários
                </dd>
              </div>
            </dl>

            <div className="pt-2 space-y-2.5">
              {onOpenOfflineBase && (
                <button
                  type="button"
                  onClick={onOpenOfflineBase}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90"
                >
                  <Database className="w-3.5 h-3.5" />
                  Gerenciar Base Offline &amp; Importar PDFs
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onMarkSynced();
                  onNotify(
                    isOnline
                      ? 'Acervo local verificado e sincronizado com sucesso.'
                      : 'Sem conexão no momento; todas as alterações seguem salvas localmente.'
                  );
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Verificar e sincronizar agora
              </button>
              <PWAInstallButton />
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 space-y-4">
            <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
              Central de Backups (Computador, Servidor &amp; Nuvem)
            </h2>
            <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
              Exporte um arquivo de segurança para seu computador, crie Pontos de Restauração instantâneos no servidor com histórico automático diário ou sincronize com o Google Cloud.
            </p>

            <div className="space-y-2.5 pt-2">
              {onOpenBackupCenter && (
                <button
                  type="button"
                  onClick={onOpenBackupCenter}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-amber-500 px-4 py-3 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 shadow-sm"
                >
                  <Database className="w-4 h-4" />
                  Abrir Central Completa de Backups &amp; Pontos de Restauração
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const json = onExportBackup();
                  const date = new Date().toISOString().slice(0, 10);
                  downloadTextFile(`pulpito-e-palavra-backup-${date}.json`, json);
                  onNotify('Arquivo de backup exportado para o computador.');
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2.5 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90"
              >
                <Download className="w-3.5 h-3.5" />
                Baixar Backup Rápido no Computador (.json)
              </button>

              <div className="pt-2 border-t border-stone-200 dark:border-stone-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-stone-600 dark:text-stone-400 font-medium">
                    Modo ao restaurar arquivo:
                  </span>
                  <div className="inline-flex rounded-lg border border-stone-300 dark:border-stone-700 p-0.5">
                    <button
                      type="button"
                      onClick={() => setRestoreMode('merge')}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                        restoreMode === 'merge'
                          ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                          : 'text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      Mesclar
                    </button>
                    <button
                      type="button"
                      onClick={() => setRestoreMode('replace')}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold ${
                        restoreMode === 'replace'
                          ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                          : 'text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      Substituir
                    </button>
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileImport}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2.5 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Restaurar Arquivo de Backup do Computador (.json)
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
