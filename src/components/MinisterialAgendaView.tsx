import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  BookOpen,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Church,
  Clock,
  Edit3,
  FileText,
  MapPin,
  Phone,
  Play,
  Printer,
  Settings2,
  Share2,
  Sparkles,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { RichBiblicalText, VerseRefButton, VerseRefList } from './VerseRefButton';
import {
  AgendaPrepConfig,
  AppointmentStatus,
  MinisterialAppointment,
  SermonOutline,
} from '../types';
import {
  addDaysIso,
  buildPrepPlanForAppointment,
  canUseBrowserNotifications,
  DailyPrepMessage,
  daysBetweenIso,
  describeCountdown,
  fireBrowserNotification,
  formatDateBr,
  formatDateLongBr,
  getActiveDailyPrepMessages,
  getTodayIso,
  requestBrowserNotificationPermission,
} from '../utils/agendaPrepEngine';
import { shareOrCopyText } from '../utils/exportHelpers';
import { buildAppointmentPrintDoc, PrintableDocument } from '../utils/printEngine';

interface MinisterialAgendaViewProps {
  appointments: MinisterialAppointment[];
  prepConfig: AgendaPrepConfig;
  sermons: SermonOutline[];
  onSaveAppointment: (appt: MinisterialAppointment) => void;
  onDeleteAppointment: (id: string) => void;
  onUpdateStatus: (id: string, status: AppointmentStatus) => void;
  onAcknowledgePrepDate: (appointmentId: string, isoDate: string) => void;
  onUpdatePrepConfig: (partial: Partial<AgendaPrepConfig>) => void;
  onOpenSermon: (sermonId: string) => void;
  onOpenSermonInPulpit?: (sermon: SermonOutline) => void;
  onOpenVerse: (reference: string) => void;
  onPrintDocument: (doc: PrintableDocument) => void;
  onNotify: (msg: string) => void;
}

const WEEKDAYS_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];
const PREP_DAY_PRESETS = [3, 5, 7, 10, 14, 21, 30];

const STATUS_META: Record<
  AppointmentStatus,
  { label: string; dotClass: string; textClass: string }
> = {
  confirmado: {
    label: 'Confirmado',
    dotClass: 'bg-emerald-600 dark:bg-emerald-400',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  },
  pendente: {
    label: 'Aguardando confirmação',
    dotClass: 'bg-amber-500 dark:bg-amber-400',
    textClass: 'text-amber-700 dark:text-amber-400',
  },
  realizado: {
    label: 'Realizado',
    dotClass: 'bg-stone-400 dark:bg-stone-500',
    textClass: 'text-stone-500 dark:text-stone-400',
  },
  cancelado: {
    label: 'Cancelado',
    dotClass: 'bg-red-500 dark:bg-red-400',
    textClass: 'text-red-700 dark:text-red-400',
  },
};

type AgendaListFilter = 'proximos' | 'dia' | 'confirmados' | 'pendentes' | 'todos';

interface FormState {
  id?: string;
  createdAt?: string;
  confirmedAt?: string;
  acknowledgedPrepDates?: string[];
  date: string;
  time: string;
  status: AppointmentStatus;
  eventName: string;
  eventTheme: string;
  eventBaseVerse: string;
  expectedAudience: string;
  preachingDurationMinutes: number;
  churchName: string;
  churchAddress: string;
  churchPhone: string;
  seniorPastorName: string;
  seniorPastorPhone: string;
  ministryLeaderName: string;
  ministryLeaderRole: string;
  ministryLeaderPhone: string;
  attachedSermonId: string;
  observations: string;
  dailyPrepEnabled: boolean;
  prepDaysBefore: number;
  prepReminderTime: string;
}

function buildEmptyForm(defaultDate: string, config: AgendaPrepConfig): FormState {
  return {
    date: defaultDate,
    time: '19:30',
    status: 'pendente',
    eventName: '',
    eventTheme: '',
    eventBaseVerse: '',
    expectedAudience: 'Igreja Geral',
    preachingDurationMinutes: 45,
    churchName: '',
    churchAddress: '',
    churchPhone: '',
    seniorPastorName: '',
    seniorPastorPhone: '',
    ministryLeaderName: '',
    ministryLeaderRole: '',
    ministryLeaderPhone: '',
    attachedSermonId: '',
    observations: '',
    dailyPrepEnabled: true,
    prepDaysBefore: config.defaultDaysBefore || 7,
    prepReminderTime: config.defaultReminderTime || '07:30',
  };
}

function appointmentToForm(appt: MinisterialAppointment): FormState {
  return {
    id: appt.id,
    createdAt: appt.createdAt,
    confirmedAt: appt.confirmedAt,
    acknowledgedPrepDates: appt.acknowledgedPrepDates ?? [],
    date: appt.date,
    time: appt.time,
    status: appt.status,
    eventName: appt.eventName,
    eventTheme: appt.eventTheme,
    eventBaseVerse: appt.eventBaseVerse ?? '',
    expectedAudience: appt.expectedAudience ?? '',
    preachingDurationMinutes: appt.preachingDurationMinutes ?? 45,
    churchName: appt.churchName,
    churchAddress: appt.churchAddress ?? '',
    churchPhone: appt.churchPhone ?? '',
    seniorPastorName: appt.seniorPastorName,
    seniorPastorPhone: appt.seniorPastorPhone ?? '',
    ministryLeaderName: appt.ministryLeaderName,
    ministryLeaderRole: appt.ministryLeaderRole ?? '',
    ministryLeaderPhone: appt.ministryLeaderPhone ?? '',
    attachedSermonId: appt.attachedSermonId ?? '',
    observations: appt.observations,
    dailyPrepEnabled: appt.dailyPrepEnabled,
    prepDaysBefore: appt.prepDaysBefore || 7,
    prepReminderTime: appt.prepReminderTime || '07:30',
  };
}

function formatWhatsAppConfirmationMessage(
  appt: MinisterialAppointment,
  attachedSermon?: SermonOutline
): string {
  const statusLabel =
    appt.status === 'confirmado'
      ? 'CONFIRMADO'
      : appt.status === 'realizado'
        ? 'REALIZADO'
        : 'EM CONFIRMAÇÃO';
  const preacherLine = appt.authorName
    ? `*Preletor Convidado:* ${appt.authorName}`
    : `*Preletor:* Gabinete Púlpito & Palavra`;
  const sermonLine = attachedSermon
    ? `*Ministração:* ${attachedSermon.title} (${attachedSermon.baseText})`
    : appt.eventBaseVerse
      ? `*Texto Base:* ${appt.eventBaseVerse}`
      : '';

  return [
    `*FICHA DE CONFIRMAÇÃO DE AGENDA MINISTERIAL (${statusLabel})*`,
    `A Paz do Senhor! Segue a confirmação oficial do nosso agendamento para ministração da Palavra:`,
    ``,
    `• *Evento / Culto:* ${appt.eventName}`,
    `• *Tema:* ${appt.eventTheme}`,
    `• *Data e Horário:* ${formatDateBr(appt.date)} às ${appt.time}`,
    `• *Igreja / Congregação:* ${appt.churchName}`,
    appt.churchAddress ? `• *Endereço:* ${appt.churchAddress}` : '',
    appt.seniorPastorName && appt.seniorPastorName !== 'Não informado'
      ? `• *Pastor Presidente:* ${appt.seniorPastorName}`
      : '',
    appt.ministryLeaderName && appt.ministryLeaderName !== 'Não informado'
      ? `• *Liderança Responsável:* ${appt.ministryLeaderName}${appt.ministryLeaderRole ? ` (${appt.ministryLeaderRole})` : ''}`
      : '',
    `• ${preacherLine}`,
    sermonLine ? `• ${sermonLine}` : '',
    `• *Tempo Estimado de Palavra:* ${appt.preachingDurationMinutes || 45} min`,
    ``,
    `_Seguimos em oração por este culto, crendo que o Senhor operará grandemente por meio da Sua Palavra!_`,
    `_"Procura apresentar-te a Deus aprovado, como obreiro que não tem de que se envergonhar, que maneja bem a palavra da verdade." (2 Timóteo 2.15)_`,
  ]
    .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
    .join('\n');
}

export const MinisterialAgendaView: React.FC<MinisterialAgendaViewProps> = ({
  appointments,
  prepConfig,
  sermons,
  onSaveAppointment,
  onDeleteAppointment,
  onUpdateStatus,
  onAcknowledgePrepDate,
  onUpdatePrepConfig,
  onOpenSermon,
  onOpenSermonInPulpit,
  onOpenVerse,
  onPrintDocument,
  onNotify,
}) => {
  const todayIso = getTodayIso();
  const [todayYear, todayMonth] = todayIso.split('-').map(Number);

  const [viewYear, setViewYear] = useState(todayYear);
  const [viewMonth, setViewMonth] = useState(todayMonth - 1); // 0..11
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [listFilter, setListFilter] = useState<AgendaListFilter>('proximos');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(() => buildEmptyForm(todayIso, prepConfig));
  const [sermonSearch, setSermonSearch] = useState('');
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showGlobalPrepPanel, setShowGlobalPrepPanel] = useState(false);

  const sermonsById = useMemo(() => {
    const map = new Map<string, SermonOutline>();
    sermons.forEach((s) => map.set(s.id, s));
    return map;
  }, [sermons]);

  const activeTodayMessages = useMemo(
    () => getActiveDailyPrepMessages(appointments, sermons, todayIso),
    [appointments, sermons, todayIso]
  );

  // Map dates -> appointments for calendar dots
  const appointmentsByDate = useMemo(() => {
    const map = new Map<string, MinisterialAppointment[]>();
    for (const appt of appointments) {
      const list = map.get(appt.date) ?? [];
      list.push(appt);
      map.set(appt.date, list);
    }
    return map;
  }, [appointments]);

  // Map dates that fall inside an active daily preparation window
  const prepActiveDates = useMemo(() => {
    const set = new Set<string>();
    for (const appt of appointments) {
      if (!appt.dailyPrepEnabled || appt.status === 'cancelado' || appt.status === 'realizado') {
        continue;
      }
      const daysBefore = Math.max(1, Math.min(30, Math.round(appt.prepDaysBefore || 7)));
      for (let d = daysBefore; d >= 0; d--) {
        set.add(addDaysIso(appt.date, -d));
      }
    }
    return set;
  }, [appointments]);

  // Calendar grid cells for viewYear/viewMonth
  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDay.getDay(); // 0 (Sun) .. 6 (Sat)
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: { iso: string | null; day: number | null }[] = [];

    for (let i = 0; i < startWeekday; i++) {
      cells.push({ iso: null, day: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, day: d });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ iso: null, day: null });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const filteredAppointments = useMemo(() => {
    const sorted = [...appointments].sort((a, b) =>
      `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
    );
    if (listFilter === 'dia') {
      return sorted.filter((a) => a.date === selectedDate);
    }
    if (listFilter === 'confirmados') {
      return sorted.filter((a) => a.status === 'confirmado');
    }
    if (listFilter === 'pendentes') {
      return sorted.filter((a) => a.status === 'pendente');
    }
    if (listFilter === 'proximos') {
      return sorted.filter((a) => a.date >= todayIso && a.status !== 'cancelado');
    }
    return sorted;
  }, [appointments, listFilter, selectedDate, todayIso]);

  const counts = useMemo(() => {
    let upcoming = 0;
    let confirmed = 0;
    let pending = 0;
    for (const a of appointments) {
      if (a.date >= todayIso && a.status !== 'cancelado') upcoming++;
      if (a.status === 'confirmado') confirmed++;
      if (a.status === 'pendente') pending++;
    }
    return {
      total: appointments.length,
      upcoming,
      confirmed,
      pending,
      selectedDay: (appointmentsByDate.get(selectedDate) ?? []).length,
    };
  }, [appointments, appointmentsByDate, selectedDate, todayIso]);

  const filteredModalSermons = useMemo(() => {
    const q = sermonSearch.trim().toLowerCase();
    if (!q) return sermons;
    return sermons.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.theme.toLowerCase().includes(q) ||
        s.baseText.toLowerCase().includes(q)
    );
  }, [sermons, sermonSearch]);

  const openNewAppointmentModal = (dateIso?: string) => {
    setForm(buildEmptyForm(dateIso || selectedDate || todayIso, prepConfig));
    setSermonSearch('');
    setModalOpen(true);
  };

  const openEditAppointmentModal = (appt: MinisterialAppointment) => {
    setForm(appointmentToForm(appt));
    setSermonSearch('');
    setModalOpen(true);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    setViewYear(todayYear);
    setViewMonth(todayMonth - 1);
    setSelectedDate(todayIso);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.date || !form.eventName.trim() || !form.churchName.trim()) {
      onNotify('Preencha a data, o nome do evento e o nome da igreja.');
      return;
    }

    const safeDaysBefore = Math.max(1, Math.min(30, Number(form.prepDaysBefore) || 7));
    const nowIso = getTodayIso();
    const record: MinisterialAppointment = {
      id: form.id || `appt-${Date.now()}`,
      date: form.date,
      time: form.time || '19:30',
      status: form.status,
      confirmedAt:
        form.status === 'confirmado' ? form.confirmedAt || nowIso : form.confirmedAt,
      eventName: form.eventName.trim(),
      eventTheme: form.eventTheme.trim() || form.eventName.trim(),
      eventBaseVerse: form.eventBaseVerse.trim() || undefined,
      expectedAudience: form.expectedAudience.trim() || undefined,
      preachingDurationMinutes: Math.max(10, Math.min(180, Number(form.preachingDurationMinutes) || 45)),
      churchName: form.churchName.trim(),
      churchAddress: form.churchAddress.trim() || undefined,
      churchPhone: form.churchPhone.trim() || undefined,
      seniorPastorName: form.seniorPastorName.trim() || 'Não informado',
      seniorPastorPhone: form.seniorPastorPhone.trim() || undefined,
      ministryLeaderName: form.ministryLeaderName.trim() || 'Não informado',
      ministryLeaderRole: form.ministryLeaderRole.trim() || undefined,
      ministryLeaderPhone: form.ministryLeaderPhone.trim() || undefined,
      attachedSermonId: form.attachedSermonId || undefined,
      observations: form.observations.trim(),
      dailyPrepEnabled: form.dailyPrepEnabled,
      prepDaysBefore: safeDaysBefore,
      prepReminderTime: form.prepReminderTime || '07:30',
      acknowledgedPrepDates: form.acknowledgedPrepDates ?? [],
      createdAt: form.createdAt || nowIso,
      updatedAt: nowIso,
    };

    onSaveAppointment(record);
    setSelectedDate(record.date);
    const [y, m] = record.date.split('-').map(Number);
    if (y && m) {
      setViewYear(y);
      setViewMonth(m - 1);
    }
    setModalOpen(false);
    onNotify(
      form.id
        ? 'Agendamento ministerial atualizado offline.'
        : 'Agendamento salvo na Agenda do Pregador!'
    );
  };

  const handleToggleBrowserNotifications = async () => {
    if (prepConfig.browserNotificationsEnabled) {
      onUpdatePrepConfig({ browserNotificationsEnabled: false });
      onNotify('Notificações do navegador desativadas. As mensagens diárias continuam ativas no aplicativo.');
      return;
    }
    const perm = await requestBrowserNotificationPermission();
    if (perm === 'granted') {
      onUpdatePrepConfig({ browserNotificationsEnabled: true });
      onNotify('Alertas diários no navegador ativados com sucesso!');
    } else if (perm === 'unsupported') {
      onNotify('Este navegador não oferece suporte a alertas externos; os avisos aparecerão no topo do aplicativo.');
    } else {
      onNotify('Permissão de notificação negada no navegador. Você ainda verá todos os disparos diários aqui no aplicativo.');
    }
  };

  const handleApplyGlobalScheduleToAll = () => {
    const safeDays = Math.max(1, Math.min(30, prepConfig.defaultDaysBefore || 7));
    const safeTime = prepConfig.defaultReminderTime || '07:30';
    let updatedCount = 0;
    for (const appt of appointments) {
      if (appt.status !== 'cancelado' && appt.status !== 'realizado' && appt.date >= todayIso) {
        onSaveAppointment({
          ...appt,
          prepDaysBefore: safeDays,
          prepReminderTime: safeTime,
          dailyPrepEnabled: true,
        });
        updatedCount++;
      }
    }
    onNotify(
      updatedCount > 0
        ? `Programação (${safeDays} dias antes às ${safeTime}) aplicada a ${updatedCount} agendamento(s).`
        : 'Padrão salvo para todos os próximos agendamentos.'
    );
  };

  const handleTestDailyDispatch = (msg: DailyPrepMessage) => {
    const fired = fireBrowserNotification(msg);
    if (fired) {
      onNotify(`Alerta diário disparado para "${msg.eventName}".`);
    } else {
      onNotify(`Mensagem diária pronta: ${msg.focusLabel} — ${msg.headline}`);
    }
  };

  const selectedFormSermon = form.attachedSermonId
    ? sermonsById.get(form.attachedSermonId)
    : undefined;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#9C6E21] dark:text-[#D4A359] font-semibold">
            Agenda Ministerial &amp; Conexão Diária com a Palavra
          </p>
          <h2 className="text-xl sm:text-2xl font-serif-display font-semibold text-stone-900 dark:text-stone-100 mt-0.5">
            Agenda do Pregador
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 mt-1">
            Gerencie convites, dados da igreja e liderança, anexe sua ministração, confirme eventos e receba mensagens diárias de preparo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowGlobalPrepPanel((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
              showGlobalPrepPanel
                ? 'border-[#1E3A5F] dark:border-[#D4A359] bg-[#1E3A5F]/5 dark:bg-[#D4A359]/10 text-[#1E3A5F] dark:text-[#D4A359]'
                : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22] text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            Programar Disparos ({prepConfig.defaultDaysBefore}d · {prepConfig.defaultReminderTime})
          </button>

          <button
            type="button"
            onClick={() => openNewAppointmentModal(selectedDate >= todayIso ? selectedDate : todayIso)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
          >
            <CalendarPlus className="w-4 h-4" />
            Novo Agendamento
          </button>
        </div>
      </div>

      {/* Collapsible Global Daily Prep Schedule Configuration */}
      {showGlobalPrepPanel && (
        <section className="rounded-xl border border-[#E2DDD3] dark:border-[#2A313D] bg-[#FAF8F4] dark:bg-[#171B22] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#1E3A5F] dark:text-[#F0F3F8] flex items-center gap-2">
                <BellRing className="w-4 h-4 text-[#9C6E21] dark:text-[#D4A359]" />
                Programação Padrão das Mensagens Diárias de Conexão
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 max-w-2xl">
                Defina quantos dias antes da ministração o sistema deve iniciar o disparo diário de mensagens baseadas no texto do seu esboço (você também pode personalizar esse período individualmente em cada agendamento).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowGlobalPrepPanel(false)}
              className="p-1 text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
              aria-label="Fechar configurações"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-stone-700 dark:text-stone-300">
                Período antes da ministração (dias)
              </label>
              <div className="flex flex-wrap gap-1.5">
                {PREP_DAY_PRESETS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onUpdatePrepConfig({ defaultDaysBefore: d })}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium tabular-nums transition-colors ${
                      prepConfig.defaultDaysBefore === d
                        ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                        : 'bg-white dark:bg-[#12161C] border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    {d === 7 ? '7d (Semana)' : `${d}d`}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={prepConfig.defaultDaysBefore}
                  onChange={(e) =>
                    onUpdatePrepConfig({
                      defaultDaysBefore: Math.max(1, Math.min(30, Number(e.target.value) || 7)),
                    })
                  }
                  className="w-20 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#12161C] px-2.5 py-1.5 text-xs tabular-nums"
                />
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  dias antes até o dia do evento (1 a 30)
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-stone-700 dark:text-stone-300">
                Horário diário programado
              </label>
              <input
                type="time"
                value={prepConfig.defaultReminderTime}
                onChange={(e) => onUpdatePrepConfig({ defaultReminderTime: e.target.value || '07:30' })}
                className="w-full max-w-[160px] rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#12161C] px-3 py-2 text-sm font-mono"
              />
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                Horário de referência para o disparo diário da meditação do texto.
              </p>
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-medium text-stone-700 dark:text-stone-300">
                Canal de Alertas &amp; Aplicação
              </label>
              <div className="flex flex-col gap-2">
                {canUseBrowserNotifications() && (
                  <button
                    type="button"
                    onClick={handleToggleBrowserNotifications}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                      prepConfig.browserNotificationsEnabled
                        ? 'border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                        : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-[#12161C] text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    {prepConfig.browserNotificationsEnabled ? (
                      <>
                        <Bell className="w-3.5 h-3.5" />
                        Alertas do navegador ativos
                      </>
                    ) : (
                      <>
                        <BellOff className="w-3.5 h-3.5" />
                        Ativar alertas no navegador
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleApplyGlobalScheduleToAll}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3 py-2 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  Aplicar aos agendamentos futuros
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Active Daily Sermon-Connection Dispatch Feed (Today's Messages) */}
      {activeTodayMessages.length > 0 && (
        <section className="rounded-xl border border-[#E4D5B7] dark:border-[#3D3422] bg-[#FAF6EC] dark:bg-[#1C1A14] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#9C6E21] dark:text-[#D4A359] shrink-0" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#9C6E21] dark:text-[#D4A359]">
                  Conexão Diária com a Ministração · Disparo de Hoje ({formatDateBr(todayIso)})
                </p>
              </div>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#7C5E26] dark:text-[#D4A359]">
              {activeTodayMessages.length} mensagem(ns) ativa(s) hoje
            </span>
          </div>

          <div className="space-y-3.5">
            {activeTodayMessages.map((msg) => {
              const attachedSermon = msg.attachedSermonId
                ? sermonsById.get(msg.attachedSermonId)
                : undefined;
              return (
                <div
                  key={`${msg.appointmentId}-${msg.dateIso}`}
                  className="rounded-xl border border-[#E6DAC2] dark:border-[#342D1F] bg-white dark:bg-[#14171D] p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-1.5 text-[#9C6E21] dark:text-[#D4A359] font-semibold">
                      <span>{describeCountdown(msg.daysRemaining)}</span>
                      <span className="opacity-45">·</span>
                      <span>
                        Dia {msg.dayIndexInPlan}/{msg.totalPlanDays} do preparo
                      </span>
                      <span className="opacity-45">·</span>
                      <span>{msg.focusLabel}</span>
                    </div>
                    <span className="font-mono text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                      Programado {msg.scheduledTime} · Culto {formatDateBr(msg.eventDateIso)} às {msg.eventTime}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-base sm:text-lg font-serif-display font-semibold text-[#1E3A5F] dark:text-[#F0F3F8]">
                      {msg.headline}
                    </h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400">
                      <span className="font-medium text-stone-700 dark:text-stone-300">{msg.eventName}</span>
                      {' · '}
                      {msg.churchName}
                      {msg.attachedSermonTitle ? ` · Ministração: ${msg.attachedSermonTitle}` : ''}
                    </p>
                    <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300 pt-1">
                      <RichBiblicalText text={msg.messageBody} onOpenVerse={onOpenVerse} />
                    </p>
                  </div>

                  {msg.scriptureRefs.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] uppercase tracking-[0.12em] font-semibold text-stone-500 dark:text-stone-400 mr-1">
                        Textos de hoje:
                      </span>
                      <VerseRefList references={msg.scriptureRefs} onOpenVerse={onOpenVerse} />
                    </div>
                  )}

                  <div className="p-3 rounded-lg bg-[#FAF8F4] dark:bg-[#191D25] border border-stone-200/80 dark:border-stone-800 text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                    <span className="font-semibold text-[#1E3A5F] dark:text-[#D4A359]">Direção de Oração: </span>
                    {msg.prayerPrompt}
                  </div>

                  <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {attachedSermon && (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenSermon(attachedSermon.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3 py-1.5 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            Abrir Ministração
                          </button>
                          {onOpenSermonInPulpit && (
                            <button
                              type="button"
                              onClick={() => onOpenSermonInPulpit(attachedSermon)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                            >
                              <Play className="w-3.5 h-3.5" />
                              Modo Púlpito
                            </button>
                          )}
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handleTestDailyDispatch(msg)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 dark:border-stone-700 px-3 py-1.5 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                      >
                        <BellRing className="w-3.5 h-3.5" />
                        Testar Disparo
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onAcknowledgePrepDate(msg.appointmentId, msg.dateIso);
                        onNotify('Conexão diária registrada como meditada!');
                      }}
                      disabled={msg.acknowledged}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                        msg.acknowledged
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50'
                          : 'border border-[#1E3A5F]/30 dark:border-[#D4A359]/40 text-[#1E3A5F] dark:text-[#D4A359] hover:bg-[#1E3A5F]/5 dark:hover:bg-[#D4A359]/10'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {msg.acknowledged ? 'Meditado hoje' : 'Marcar como meditado'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Split Workspace: Monthly Calendar + Appointments Briefing List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Interactive Monthly Calendar */}
        <section className="lg:col-span-5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-serif-display font-semibold text-stone-900 dark:text-stone-100">
                {MONTHS_PT[viewMonth]} {viewYear}
              </h3>
              <p className="text-[11px] text-stone-500 dark:text-stone-400">
                Clique em uma data para consultar ou agendar
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleJumpToday}
                className="px-2.5 py-1 rounded-md border border-stone-200 dark:border-stone-700 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
              >
                Hoje
              </button>
              <button
                type="button"
                onClick={handlePrevMonth}
                className="p-1.5 rounded-md border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800"
                aria-label="Mês anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                className="p-1.5 rounded-md border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800"
                aria-label="Próximo mês"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] uppercase tracking-wider font-semibold text-stone-400 dark:text-stone-500 pt-1">
            {WEEKDAYS_PT.map((wd) => (
              <div key={wd} className="py-1">
                {wd}
              </div>
            ))}
          </div>

          {/* Day Cells */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((cell, idx) => {
              if (!cell.iso || !cell.day) {
                return <div key={`empty-${idx}`} className="h-11" />;
              }
              const dayAppts = appointmentsByDate.get(cell.iso) ?? [];
              const isToday = cell.iso === todayIso;
              const isSelected = cell.iso === selectedDate;
              const isInPrepWindow = prepActiveDates.has(cell.iso);
              const hasConfirmed = dayAppts.some((a) => a.status === 'confirmado');
              const hasPending = dayAppts.some((a) => a.status === 'pendente');
              const hasRealized = dayAppts.some((a) => a.status === 'realizado');

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => {
                    setSelectedDate(cell.iso!);
                    if (dayAppts.length > 0) {
                      setListFilter('dia');
                    }
                  }}
                  title={
                    dayAppts.length > 0
                      ? dayAppts.map((a) => `${a.time} — ${a.eventName} (${a.churchName})`).join('\n')
                      : isInPrepWindow
                        ? 'Dia com disparo diário de preparo ativo'
                        : `Selecionar ${formatDateBr(cell.iso)}`
                  }
                  className={`relative h-11 rounded-lg flex flex-col items-center justify-center transition-all text-xs tabular-nums ${
                    isSelected
                      ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417] font-semibold'
                      : isToday
                        ? 'bg-[#FAF6EC] dark:bg-[#232018] text-[#1E3A5F] dark:text-[#D4A359] border border-[#D4A359]/60 font-semibold'
                        : isInPrepWindow
                          ? 'bg-[#FAF8F4] dark:bg-[#1F242C] text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
                          : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800/70'
                  }`}
                >
                  <span>{cell.day}</span>
                  {/* Event / Prep Markers */}
                  <div className="flex items-center gap-0.5 mt-0.5 h-1.5">
                    {hasConfirmed && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-white dark:bg-[#121417]' : 'bg-emerald-600 dark:bg-emerald-400'
                        }`}
                      />
                    )}
                    {hasPending && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-amber-200 dark:bg-[#121417]' : 'bg-amber-500 dark:bg-amber-400'
                        }`}
                      />
                    )}
                    {!hasConfirmed && !hasPending && hasRealized && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-white/70 dark:bg-[#121417]/70' : 'bg-stone-400'
                        }`}
                      />
                    )}
                    {dayAppts.length === 0 && isInPrepWindow && (
                      <span
                        className={`w-3 h-0.5 rounded-full ${
                          isSelected ? 'bg-white/60 dark:bg-[#121417]/60' : 'bg-[#D4A359]/70'
                        }`}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Calendar Legend */}
          <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-stone-500 dark:text-stone-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400" />
              Confirmado
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500 dark:bg-amber-400" />
              Pendente
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 rounded-full bg-[#D4A359]" />
              Semana de preparo
            </span>
          </div>

          {/* Selected Date Action Footer */}
          <div className="pt-3 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-stone-900 dark:text-stone-100 capitalize truncate">
                {formatDateLongBr(selectedDate)}
              </p>
              <p className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums">
                {counts.selectedDay === 0
                  ? 'Nenhum compromisso marcado nesta data'
                  : `${counts.selectedDay} agendamento(s) nesta data`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openNewAppointmentModal(selectedDate)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3 py-1.5 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              Agendar nesta data
            </button>
          </div>
        </section>

        {/* RIGHT COLUMN: Appointments List & Complete Briefing Cards */}
        <section className="lg:col-span-7 space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'proximos', label: 'Próximos', count: counts.upcoming },
                { id: 'dia', label: `Dia ${formatDateBr(selectedDate).slice(0, 5)}`, count: counts.selectedDay },
                { id: 'confirmados', label: 'Confirmados', count: counts.confirmed },
                { id: 'pendentes', label: 'Pendentes', count: counts.pending },
                { id: 'todos', label: 'Todos', count: counts.total },
              ] as { id: AgendaListFilter; label: string; count: number }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setListFilter(f.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap tabular-nums transition-colors ${
                  listFilter === f.id
                    ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                    : 'bg-white dark:bg-[#1A1D22] border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800'
                }`}
              >
                {f.label} ({f.count})
              </button>
            ))}
          </div>

          {/* Empty State */}
          {filteredAppointments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] p-10 text-center space-y-3">
              <Calendar className="w-7 h-7 mx-auto text-stone-400" />
              <p className="text-sm font-medium text-stone-900 dark:text-stone-100">
                {listFilter === 'dia'
                  ? `Nenhum compromisso marcado para ${formatDateBr(selectedDate)}.`
                  : 'Nenhum agendamento encontrado neste filtro.'}
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400 max-w-md mx-auto">
                Registre um novo convite ministerial com os dados da igreja, pastor presidente, líder de ministério, tema e ministração anexada.
              </p>
              <button
                type="button"
                onClick={() => openNewAppointmentModal(listFilter === 'dia' ? selectedDate : todayIso)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90"
              >
                <CalendarPlus className="w-3.5 h-3.5" />
                {listFilter === 'dia'
                  ? `Agendar em ${formatDateBr(selectedDate)}`
                  : 'Criar Primeiro Agendamento'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAppointments.map((appt) => {
                const statusInfo = STATUS_META[appt.status];
                const daysUntil = daysBetweenIso(todayIso, appt.date);
                const attachedSermon = appt.attachedSermonId
                  ? sermonsById.get(appt.attachedSermonId)
                  : undefined;
                const planExpanded = expandedPlanId === appt.id;
                const prepPlan = planExpanded
                  ? buildPrepPlanForAppointment(appt, attachedSermon)
                  : [];
                const awaitingDelete = confirmDeleteId === appt.id;
                const prepStartIso = addDaysIso(appt.date, -(appt.prepDaysBefore || 7));

                return (
                  <article
                    key={appt.id}
                    className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-5 space-y-4"
                  >
                    {/* Card Header: Date, Status & Countdown */}
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-stone-100 dark:border-stone-800">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-[#1E3A5F] dark:text-[#D4A359] tabular-nums">
                            {formatDateBr(appt.date)} · {appt.time}
                          </span>
                          <span className="text-stone-300 dark:text-stone-700">·</span>
                          <span className={`inline-flex items-center gap-1.5 font-medium ${statusInfo.textClass}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotClass}`} />
                            {statusInfo.label}
                          </span>
                          {appt.status !== 'cancelado' && (
                            <>
                              <span className="text-stone-300 dark:text-stone-700">·</span>
                              <span className="text-stone-500 dark:text-stone-400 tabular-nums">
                                {describeCountdown(daysUntil)}
                              </span>
                            </>
                          )}
                        </div>

                        <h3 className="text-lg font-serif-display font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                          {appt.eventName}
                        </h3>

                        <p className="text-sm text-stone-700 dark:text-stone-300">
                          <span className="text-stone-500 dark:text-stone-400">Tema: </span>
                          <span className="font-medium">{appt.eventTheme}</span>
                          {appt.eventBaseVerse && (
                            <>
                              {' · '}
                              <VerseRefButton
                                reference={appt.eventBaseVerse}
                                onOpenVerse={onOpenVerse}
                                className="text-xs"
                              />
                            </>
                          )}
                        </p>
                      </div>

                      {/* Quick Confirm Toggle */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        {appt.status === 'pendente' && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateStatus(appt.id, 'confirmado');
                              onNotify(`Evento "${appt.eventName}" confirmado na agenda!`);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap transition-colors"
                          >
                            <CalendarCheck className="w-3.5 h-3.5" />
                            Confirmar Evento
                          </button>
                        )}
                        {appt.status === 'confirmado' && daysUntil <= 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateStatus(appt.id, 'realizado');
                              onNotify(`Evento "${appt.eventName}" marcado como realizado.`);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Marcar Realizado
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Church & Leadership Briefing Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3 rounded-lg bg-[#FAF8F5] dark:bg-[#14171D] border border-stone-200/80 dark:border-stone-800 space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400">
                          <Church className="w-3.5 h-3.5 text-[#9C6E21] dark:text-[#D4A359]" />
                          <span>Igreja</span>
                        </div>
                        <p className="text-xs font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                          {appt.churchName}
                        </p>
                        {appt.churchAddress && (
                          <p className="text-[11px] text-stone-500 dark:text-stone-400 flex items-start gap-1">
                            <MapPin className="w-3 h-3 mt-0.5 shrink-0" />
                            <span>{appt.churchAddress}</span>
                          </p>
                        )}
                        {appt.churchPhone && (
                          <p className="text-[11px] text-stone-500 dark:text-stone-400 flex items-center gap-1 font-mono">
                            <Phone className="w-3 h-3 shrink-0" />
                            <span>{appt.churchPhone}</span>
                          </p>
                        )}
                      </div>

                      <div className="p-3 rounded-lg bg-[#FAF8F5] dark:bg-[#14171D] border border-stone-200/80 dark:border-stone-800 space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400">
                          <User className="w-3.5 h-3.5 text-[#9C6E21] dark:text-[#D4A359]" />
                          <span>Pastor Presidente</span>
                        </div>
                        <p className="text-xs font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                          {appt.seniorPastorName}
                        </p>
                        {appt.seniorPastorPhone && (
                          <p className="text-[11px] text-stone-500 dark:text-stone-400 flex items-center gap-1 font-mono">
                            <Phone className="w-3 h-3 shrink-0" />
                            <span>{appt.seniorPastorPhone}</span>
                          </p>
                        )}
                        {appt.expectedAudience && (
                          <p className="text-[11px] text-stone-500 dark:text-stone-400">
                            Público: {appt.expectedAudience}
                          </p>
                        )}
                      </div>

                      <div className="p-3 rounded-lg bg-[#FAF8F5] dark:bg-[#14171D] border border-stone-200/80 dark:border-stone-800 space-y-1">
                        <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-semibold text-stone-500 dark:text-stone-400">
                          <Users className="w-3.5 h-3.5 text-[#9C6E21] dark:text-[#D4A359]" />
                          <span>Líder de Ministério</span>
                        </div>
                        <p className="text-xs font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                          {appt.ministryLeaderName}
                        </p>
                        {appt.ministryLeaderRole && (
                          <p className="text-[11px] text-stone-500 dark:text-stone-400">
                            {appt.ministryLeaderRole}
                          </p>
                        )}
                        {appt.ministryLeaderPhone && (
                          <p className="text-[11px] text-stone-500 dark:text-stone-400 flex items-center gap-1 font-mono">
                            <Phone className="w-3 h-3 shrink-0" />
                            <span>{appt.ministryLeaderPhone}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Attached Ministração Block */}
                    <div className="p-3.5 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#14171D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      {attachedSermon ? (
                        <>
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400">
                              <span className="uppercase tracking-wider font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
                                Ministração Anexada
                              </span>
                              <span>·</span>
                              <VerseRefButton
                                reference={attachedSermon.baseText}
                                onOpenVerse={onOpenVerse}
                                className="text-[11px]"
                              />
                              <span>·</span>
                              <span className="inline-flex items-center gap-1 tabular-nums">
                                <Clock className="w-3 h-3" />
                                {attachedSermon.estimatedMinutes} min
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                              {attachedSermon.title}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onOpenSermon(attachedSermon.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3 py-1.5 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              Abrir
                            </button>
                            {onOpenSermonInPulpit && (
                              <button
                                type="button"
                                onClick={() => onOpenSermonInPulpit(attachedSermon)}
                                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 dark:border-stone-700 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-white dark:hover:bg-stone-800 whitespace-nowrap"
                              >
                                <Play className="w-3.5 h-3.5" />
                                Púlpito
                              </button>
                            )}
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="text-xs text-stone-500 dark:text-stone-400 flex items-center gap-2">
                            <FileText className="w-4 h-4 shrink-0" />
                            <span>
                              Nenhuma ministração anexada ainda. Anexe um esboço para gerar mensagens diárias do texto.
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => openEditAppointmentModal(appt)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#1E3A5F]/40 dark:border-[#D4A359]/50 px-3 py-1.5 text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:bg-[#1E3A5F]/5 whitespace-nowrap shrink-0"
                          >
                            Anexar Ministração
                          </button>
                        </>
                      )}
                    </div>

                    {/* Event Observations */}
                    {appt.observations && (
                      <div className="text-xs leading-relaxed text-stone-600 dark:text-stone-400 space-y-1">
                        <span className="font-semibold uppercase tracking-wider text-[11px] text-stone-500 dark:text-stone-400">
                          Observações sobre o Evento:
                        </span>
                        <p className="whitespace-pre-line text-stone-700 dark:text-stone-300">
                          {appt.observations}
                        </p>
                      </div>
                    )}

                    {/* Daily Preparation Schedule Summary + Expandable Timeline */}
                    <div className="rounded-lg border border-stone-200/80 dark:border-stone-800 bg-[#FAF8F4] dark:bg-[#151920] px-3.5 py-2.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          {appt.dailyPrepEnabled ? (
                            <BellRing className="w-3.5 h-3.5 text-[#9C6E21] dark:text-[#D4A359] shrink-0" />
                          ) : (
                            <BellOff className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                          )}
                          <span className="text-stone-700 dark:text-stone-300">
                            {appt.dailyPrepEnabled
                              ? `Mensagens diárias programadas: ${appt.prepDaysBefore} dias antes (${formatDateBr(prepStartIso)} até ${formatDateBr(appt.date)}) às ${appt.prepReminderTime}`
                              : 'Disparo diário de preparo desativado para este evento'}
                          </span>
                        </div>
                        {appt.dailyPrepEnabled && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPlanId((curr) => (curr === appt.id ? null : appt.id))
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap shrink-0"
                          >
                            {planExpanded ? (
                              <>
                                Ocultar roteiro diário
                                <ChevronUp className="w-3.5 h-3.5" />
                              </>
                            ) : (
                              <>
                                Ver roteiro diário ({appt.prepDaysBefore + 1} dias)
                                <ChevronDown className="w-3.5 h-3.5" />
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      {planExpanded && prepPlan.length > 0 && (
                        <div className="pt-2 border-t border-stone-200 dark:border-stone-800 space-y-2 max-h-72 overflow-y-auto pr-1">
                          {prepPlan.map((step) => {
                            const isTodayStep = step.dateIso === todayIso;
                            return (
                              <div
                                key={step.dateIso}
                                className={`p-2.5 rounded-lg border text-xs space-y-1 ${
                                  isTodayStep
                                    ? 'border-[#D4A359] bg-[#FAF6EC] dark:bg-[#1E1C15]'
                                    : 'border-stone-200/70 dark:border-stone-800 bg-white dark:bg-[#1A1D22]'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono font-semibold text-[#1E3A5F] dark:text-[#D4A359] tabular-nums">
                                    {formatDateBr(step.dateIso)} · {step.scheduledTime}
                                    {isTodayStep ? ' (HOJE)' : ''}
                                  </span>
                                  <span className="text-[11px] text-stone-500 dark:text-stone-400">
                                    {step.acknowledged ? '✓ Meditado' : step.focusLabel}
                                  </span>
                                </div>
                                <p className="font-medium text-stone-900 dark:text-stone-100">
                                  {step.headline}
                                </p>
                                <p className="text-stone-600 dark:text-stone-400 line-clamp-2">
                                  {step.messageBody}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Footer Actions */}
                    <div className="pt-2 border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                        <span>Palavra: {appt.preachingDurationMinutes || 45} min</span>
                        {appt.confirmedAt && appt.status === 'confirmado' && (
                          <>
                            <span>·</span>
                            <span>Confirmado em {formatDateBr(appt.confirmedAt)}</span>
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const text = formatWhatsAppConfirmationMessage(appt, attachedSermon);
                            const res = await shareOrCopyText(
                              `Confirmação: ${appt.eventName}`,
                              text
                            );
                            onNotify(
                              res === 'copied' || res === 'shared'
                                ? 'Ficha de confirmação para WhatsApp copiada com sucesso! Basta colar na conversa.'
                                : 'Não foi possível copiar automaticamente.'
                            );
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-600/40 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20 whitespace-nowrap"
                          title="Copiar texto formatado pronto para enviar no WhatsApp do Pastor Presidente ou Líder"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          Copiar Confirmação p/ WhatsApp
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditAppointmentModal(appt)}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 dark:border-stone-700 px-2.5 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Editar / Programar
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onPrintDocument(buildAppointmentPrintDoc(appt, attachedSermon))
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 dark:border-stone-700 px-2.5 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Imprimir Ficha
                        </button>

                        {awaitingDelete ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteAppointment(appt.id);
                                setConfirmDeleteId(null);
                                onNotify(`Agendamento "${appt.eventName}" excluído.`);
                              }}
                              className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-stone-200 dark:border-stone-700 px-2 py-1.5 text-xs text-stone-600 dark:text-stone-300"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(appt.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 dark:border-red-900/60 px-2.5 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Excluir
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Create / Edit Ministerial Appointment Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/55 backdrop-blur-[2px]"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-xl bg-white dark:bg-[#161B22] border border-[#E2DDD3] dark:border-[#2A313D] shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <CalendarPlus className="w-4 h-4 text-[#9C6E21] dark:text-[#D4A359]" />
                <h2 className="font-serif-display font-semibold text-lg text-stone-900 dark:text-stone-100">
                  {form.id ? 'Editar Agendamento Ministerial' : 'Novo Agendamento na Agenda do Pregador'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleSaveForm} className="overflow-y-auto p-5 space-y-6">
              {/* 1. Data, Hora e Confirmação */}
              <div className="space-y-3">
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#9C6E21] dark:text-[#D4A359]">
                  1. Data, Horário e Situação do Evento
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Data do Evento *</label>
                    <input
                      type="date"
                      required
                      value={form.date}
                      onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Horário *</label>
                    <input
                      type="time"
                      required
                      value={form.time}
                      onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Tempo da Palavra (min)</label>
                    <input
                      type="number"
                      min={10}
                      max={180}
                      value={form.preachingDurationMinutes}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          preachingDurationMinutes: Number(e.target.value) || 45,
                        }))
                      }
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Situação / Confirmação</label>
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, status: e.target.value as AppointmentStatus }))
                      }
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm"
                    >
                      <option value="pendente">Aguardando confirmação</option>
                      <option value="confirmado">Evento Confirmado</option>
                      <option value="realizado">Realizado</option>
                      <option value="cancelado">Cancelado</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* 2. Informações do Evento */}
              <div className="space-y-3 pt-4 border-t border-stone-200 dark:border-stone-800">
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#9C6E21] dark:text-[#D4A359]">
                  2. Dados do Evento e Temática
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium mb-1">Nome do Evento *</label>
                    <input
                      type="text"
                      required
                      value={form.eventName}
                      onChange={(e) => setForm((f) => ({ ...f, eventName: e.target.value }))}
                      placeholder="Ex.: Congresso de Jovens, Culto de Doutrina, Cruzada..."
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Tema do Evento *</label>
                    <input
                      type="text"
                      required
                      value={form.eventTheme}
                      onChange={(e) => setForm((f) => ({ ...f, eventTheme: e.target.value }))}
                      placeholder="Ex.: Firmes na Palavra em Tempos Difíceis"
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Divisa / Versículo do Evento</label>
                    <input
                      type="text"
                      value={form.eventBaseVerse}
                      onChange={(e) => setForm((f) => ({ ...f, eventBaseVerse: e.target.value }))}
                      placeholder="Ex.: 2 Timóteo 3:14"
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Público / Departamento</label>
                    <input
                      type="text"
                      value={form.expectedAudience}
                      onChange={(e) => setForm((f) => ({ ...f, expectedAudience: e.target.value }))}
                      placeholder="Ex.: Igreja Geral, Jovens, Obreiros, Círculo de Oração"
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Dados da Igreja, Pastor Presidente e Líder de Ministério */}
              <div className="space-y-3 pt-4 border-t border-stone-200 dark:border-stone-800">
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#9C6E21] dark:text-[#D4A359]">
                  3. Dados da Igreja e Liderança Anfitriã
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium mb-1">Nome da Igreja / Congregação *</label>
                    <input
                      type="text"
                      required
                      value={form.churchName}
                      onChange={(e) => setForm((f) => ({ ...f, churchName: e.target.value }))}
                      placeholder="Ex.: Igreja Evangélica Assembleia de Deus — Congregação Jardim Esperança"
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Endereço / Cidade</label>
                    <input
                      type="text"
                      value={form.churchAddress}
                      onChange={(e) => setForm((f) => ({ ...f, churchAddress: e.target.value }))}
                      placeholder="Rua, número, bairro e cidade"
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Telefone / WhatsApp da Igreja</label>
                    <input
                      type="text"
                      value={form.churchPhone}
                      onChange={(e) => setForm((f) => ({ ...f, churchPhone: e.target.value }))}
                      placeholder="(00) 00000-0000"
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">Pastor Presidente *</label>
                    <input
                      type="text"
                      required
                      value={form.seniorPastorName}
                      onChange={(e) => setForm((f) => ({ ...f, seniorPastorName: e.target.value }))}
                      placeholder="Ex.: Pr. João Batista da Silva"
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">Contato do Pastor Presidente</label>
                    <input
                      type="text"
                      value={form.seniorPastorPhone}
                      onChange={(e) => setForm((f) => ({ ...f, seniorPastorPhone: e.target.value }))}
                      placeholder="(00) 00000-0000"
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1">Líder de Ministério / Responsável *</label>
                    <input
                      type="text"
                      required
                      value={form.ministryLeaderName}
                      onChange={(e) => setForm((f) => ({ ...f, ministryLeaderName: e.target.value }))}
                      placeholder="Ex.: Ev. Lucas Ferreira / Ir. Ana Paula"
                      className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium mb-1">Cargo / Depto.</label>
                      <input
                        type="text"
                        value={form.ministryLeaderRole}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, ministryLeaderRole: e.target.value }))
                        }
                        placeholder="Ex.: Líder de Jovens"
                        className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-2.5 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Contato do Líder</label>
                      <input
                        type="text"
                        value={form.ministryLeaderPhone}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, ministryLeaderPhone: e.target.value }))
                        }
                        placeholder="(00) 00000-0000"
                        className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-2.5 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. Anexar Ministração + Observações */}
              <div className="space-y-3 pt-4 border-t border-stone-200 dark:border-stone-800">
                <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#9C6E21] dark:text-[#D4A359]">
                  4. Anexar Ministração &amp; Observações do Evento
                </p>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-medium">
                      Ministração / Esboço Anexado (base para as mensagens diárias)
                    </label>
                    <input
                      type="text"
                      value={sermonSearch}
                      onChange={(e) => setSermonSearch(e.target.value)}
                      placeholder="Filtrar ministrações..."
                      className="rounded-lg border border-stone-200 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-2.5 py-1 text-xs w-48"
                    />
                  </div>
                  <select
                    value={form.attachedSermonId}
                    onChange={(e) => setForm((f) => ({ ...f, attachedSermonId: e.target.value }))}
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm"
                  >
                    <option value="">— Selecionar depois (sem ministração anexada) —</option>
                    {filteredModalSermons.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.baseText} · {s.theme})
                      </option>
                    ))}
                  </select>

                  {selectedFormSermon && (
                    <div className="p-3 rounded-lg bg-[#FAF6EC] dark:bg-[#1D1B14] border border-[#E5D5B5] dark:border-[#3D3422] text-xs space-y-1">
                      <p className="font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
                        {selectedFormSermon.title} · {selectedFormSermon.baseText}
                      </p>
                      <p className="italic text-stone-700 dark:text-stone-300 line-clamp-2">
                        “{selectedFormSermon.keyVerse}”
                      </p>
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">
                        {selectedFormSermon.topics.length} tópicos serão distribuídos automaticamente nas mensagens diárias antes do culto.
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">
                    Observações sobre o Evento (logística, chegada, protocolo, pedidos de oração)
                  </label>
                  <textarea
                    rows={3}
                    value={form.observations}
                    onChange={(e) => setForm((f) => ({ ...f, observations: e.target.value }))}
                    placeholder="Ex.: Horário de chegada, vestimenta, traslado, ordem do culto, necessidades espirituais informadas pelo pastor..."
                    className="w-full rounded-lg border border-stone-300 dark:border-stone-700 bg-[#FAF8F5] dark:bg-[#12161C] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* 5. Programação do Disparo Diário de Conexão com a Ministração */}
              <div className="space-y-3 pt-4 border-t border-stone-200 dark:border-stone-800">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#9C6E21] dark:text-[#D4A359]">
                    5. Programação de Mensagens Diárias da Ministração
                  </p>
                  <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.dailyPrepEnabled}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, dailyPrepEnabled: e.target.checked }))
                      }
                      className="rounded border-stone-300 accent-[#1E3A5F]"
                    />
                    Ativar disparo diário
                  </label>
                </div>

                {form.dailyPrepEnabled && (
                  <div className="p-4 rounded-xl bg-[#FAF8F4] dark:bg-[#141820] border border-stone-200 dark:border-stone-800 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <label className="block text-xs font-medium">
                          Iniciar quantos dias antes da ministração?
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {[3, 5, 7, 10, 14, 21].map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => setForm((f) => ({ ...f, prepDaysBefore: d }))}
                              className={`px-2.5 py-1 rounded-md text-xs font-medium tabular-nums ${
                                form.prepDaysBefore === d
                                  ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                                  : 'bg-white dark:bg-[#1A1D22] border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                              }`}
                            >
                              {d === 7 ? '7d (Semana)' : `${d}d`}
                            </button>
                          ))}
                        </div>
                        <input
                          type="number"
                          min={1}
                          max={30}
                          value={form.prepDaysBefore}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              prepDaysBefore: Math.max(1, Math.min(30, Number(e.target.value) || 7)),
                            }))
                          }
                          className="w-28 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-2.5 py-1.5 text-xs tabular-nums"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="block text-xs font-medium">
                          Horário diário da mensagem
                        </label>
                        <input
                          type="time"
                          value={form.prepReminderTime}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, prepReminderTime: e.target.value || '07:30' }))
                          }
                          className="w-36 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-1.5 text-sm font-mono"
                        />
                        {form.date && (
                          <p className="text-[11px] text-stone-600 dark:text-stone-400">
                            Janela ativa:{' '}
                            <strong className="text-[#1E3A5F] dark:text-[#D4A359]">
                              {formatDateBr(addDaysIso(form.date, -(form.prepDaysBefore || 7)))} até{' '}
                              {formatDateBr(form.date)}
                            </strong>{' '}
                            às {form.prepReminderTime}.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Actions */}
              <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-medium text-stone-700 dark:text-stone-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417] text-xs font-semibold hover:opacity-90"
                >
                  <CalendarCheck className="w-4 h-4" />
                  {form.id ? 'Salvar Alterações' : 'Salvar Agendamento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
