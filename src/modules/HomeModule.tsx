import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Calendar,
  Clock,
  Flame,
  GraduationCap,
  History,
  Library,
  MapPin,
  PenTool,
  ScrollText,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import { VerseRefButton } from '../components/VerseRefButton';
import { LITURGY_GUIDES } from '../data/liturgies';
import {
  DoctrineStudy,
  EbdLesson,
  FavoriteItem,
  formatPreacherDisplayName,
  HistoryEntry,
  MinisterialAppointment,
  NavSection,
  PreacherUserProfile,
  SermonOutline,
} from '../types';
import { daysBetweenIso, describeCountdown, getTodayIso } from '../utils/agendaPrepEngine';

interface HomeModuleProps {
  sermons: SermonOutline[];
  studies: DoctrineStudy[];
  ebdLessons: EbdLesson[];
  favorites: FavoriteItem[];
  history: HistoryEntry[];
  appointments?: MinisterialAppointment[];
  notesCount?: number;
  highlightsCount?: number;
  activeUser?: PreacherUserProfile | null;
  onNavigate: (section: NavSection) => void;
  onOpenItem: (type: FavoriteItem['type'], itemId: string) => void;
  onOpenPulpit: (sermon?: SermonOutline, startTimer?: boolean) => void;
  onOpenVerse: (reference: string) => void;
  onOpenAgenda?: () => void;
  onOpenGlobalSearch?: () => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/hero_open_scripture_1796484189612.jpg';

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function formatBrDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export const HomeModule: React.FC<HomeModuleProps> = ({
  sermons,
  studies,
  ebdLessons,
  favorites,
  history,
  appointments = [],
  notesCount = 0,
  highlightsCount = 0,
  activeUser,
  onNavigate,
  onOpenItem,
  onOpenPulpit,
  onOpenVerse,
  onOpenAgenda,
  onOpenGlobalSearch,
}) => {
  const [imgError, setImgError] = useState(false);

  const todayIso = getTodayIso();
  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
      }),
    []
  );

  // Next upcoming ministerial appointment (chronologically sorted)
  const nextAppointment = useMemo(() => {
    const upcoming = appointments
      .filter((a) => a.status !== 'realizado' && a.status !== 'cancelado' && a.date >= todayIso)
      .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
    return upcoming[0] ?? null;
  }, [appointments, todayIso]);

  // Linked sermon for the next appointment, if any
  const linkedAppointmentSermon = useMemo(() => {
    if (!nextAppointment?.attachedSermonId) return null;
    return sermons.find((s) => s.id === nextAppointment.attachedSermonId) ?? null;
  }, [nextAppointment, sermons]);

  // Smart featured sermon: prioritize next appointment's linked sermon, then user's most recent custom sermon, then first built-in
  const featuredSermon = useMemo(() => {
    if (linkedAppointmentSermon) return linkedAppointmentSermon;
    const customSermons = sermons.filter((s) => s.isCustom);
    if (customSermons.length > 0) return customSermons[0];
    return sermons[0];
  }, [linkedAppointmentSermon, sermons]);

  const featuredSermonKicker = linkedAppointmentSermon
    ? 'Vinculado à Próxima Pregação'
    : featuredSermon?.isCustom
      ? 'Seu Esboço Mais Recente'
      : 'Esboço em Destaque';

  const lastVisitedItem = history[0] ?? null;
  const quickLiturgies = LITURGY_GUIDES.slice(0, 4);

  const resolveFavorite = (fav: FavoriteItem) => {
    if (fav.type === 'esboco') {
      const s = sermons.find((x) => x.id === fav.itemId);
      return s ? { title: s.title, meta: `Esboço · ${s.baseText}` } : null;
    }
    if (fav.type === 'estudo') {
      const st = studies.find((x) => x.id === fav.itemId);
      return st ? { title: st.title, meta: `Estudo · ${st.category}` } : null;
    }
    if (fav.type === 'ebd') {
      const l = ebdLessons.find((x) => x.id === fav.itemId);
      return l ? { title: l.title, meta: `EBD · ${l.classLevel}` } : null;
    }
    if (fav.type === 'liturgia') {
      const lit = LITURGY_GUIDES.find((x) => x.id === fav.itemId);
      return lit ? { title: lit.title, meta: `Liturgia · ${lit.category}` } : null;
    }
    return null;
  };

  const preacherName = activeUser ? formatPreacherDisplayName(activeUser) : 'Preletor';
  const churchOrRole =
    activeUser?.ecclesiastical?.churchName ||
    activeUser?.ecclesiastical?.ministerialRole ||
    'Gabinete Pastoral';

  return (
    <div className="space-y-10">
      {/* 1. Personalized Editorial Hero Split — 2-column balanced height */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pb-8 border-b border-stone-200 dark:border-stone-800">
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            {/* Preacher Greeting Bar (Unboxed metadata with typographic separators) */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-stone-200 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 overflow-hidden flex items-center justify-center shrink-0">
                {activeUser?.photoDataUrl ? (
                  <img
                    src={activeUser.photoDataUrl}
                    alt={preacherName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-5 h-5 text-stone-500 dark:text-stone-400" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359] truncate">
                  {getTimeGreeting()}, {preacherName}
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 truncate capitalize">
                  {todayFormatted} · {churchOrRole}
                </p>
              </div>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[2.5rem] font-semibold tracking-tight text-stone-900 dark:text-stone-100 leading-[1.14]">
              Preparação sólida e presença serena no púlpito.
            </h1>

            <p className="text-sm sm:text-[15px] text-stone-600 dark:text-stone-400 leading-relaxed max-w-xl">
              Seu gabinete pastoral offline reúne esboços em 20 temas bíblicos, estudos doutrinários, Escola Bíblica, cerimônias oficiais, comentários e cronômetro de púlpito em um só lugar.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('esbocos')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-5 py-2.5 text-sm font-medium text-white dark:text-[#121417] hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              Explorar Esboços
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('oficina')}
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-4 py-2.5 text-sm font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
            >
              <PenTool className="w-4 h-4 text-[#1E3A5F] dark:text-[#D4A359]" />
              Oficina do Pregador
            </button>

            <button
              type="button"
              onClick={() => onNavigate('gerador')}
              className="inline-flex items-center gap-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-4 py-2.5 text-sm font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-[#1E3A5F] dark:text-[#D4A359]" />
              Gerar Ministração
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative h-60 sm:h-68 lg:h-full min-h-[240px] w-full overflow-hidden rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-200 dark:bg-stone-900">
            {!imgError ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="Bíblia Sagrada aberta sobre púlpito de madeira em luz natural suave"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#1E3A5F] to-[#121417] text-stone-100">
                <BookOpen className="w-10 h-10 text-[#D4A359] mb-3" />
                <p className="font-editorial text-lg">Púlpito &amp; Palavra</p>
                <p className="text-xs text-stone-300 mt-1">2 Timóteo 2.15</p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-5">
              <p className="font-editorial italic text-sm sm:text-[15px] text-stone-100 leading-snug">
                “Procura apresentar-te a Deus aprovado, como obreiro que não tem de que se envergonhar, que maneja bem a palavra da verdade.”
              </p>
              <p className="mt-1.5">
                <VerseRefButton
                  reference="2 Timóteo 2.15"
                  onOpenVerse={onOpenVerse}
                  className="text-xs !text-stone-200 !decoration-stone-300/60 hover:!text-white"
                />
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Live Operational Strip: Next Scheduled Preaching + Continue Where You Left Off */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Next Scheduled Appointment Card */}
        <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 flex flex-col justify-between gap-4">
          {nextAppointment ? (
            <>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#1E3A5F] dark:text-[#D4A359] inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Próxima Pregação Agendada
                  </span>
                  <span className="font-mono text-stone-600 dark:text-stone-300 tabular-nums">
                    {describeCountdown(daysBetweenIso(todayIso, nextAppointment.date))} · {formatBrDate(nextAppointment.date)} às {nextAppointment.time}
                  </span>
                </div>

                <h2 className="text-xl font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                  {nextAppointment.eventName}
                </h2>

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-600 dark:text-stone-400">
                  <span className="inline-flex items-center gap-1 font-medium text-stone-800 dark:text-stone-200">
                    <MapPin className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    {nextAppointment.churchName}
                  </span>
                  {nextAppointment.eventTheme && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Tema: {nextAppointment.eventTheme}</span>
                    </>
                  )}
                  {nextAppointment.seniorPastorName && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Pr. {nextAppointment.seniorPastorName}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-100 dark:border-stone-800">
                <span className="text-xs text-stone-500 dark:text-stone-400 truncate max-w-[260px]">
                  {linkedAppointmentSermon
                    ? `Esboço vinculado: ${linkedAppointmentSermon.title}`
                    : 'Nenhum esboço vinculado ainda'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => (onOpenAgenda ? onOpenAgenda() : onNavigate('area-pessoal'))}
                    className="px-3.5 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
                  >
                    Ver agenda
                  </button>
                  {linkedAppointmentSermon && (
                    <button
                      type="button"
                      onClick={() => onOpenPulpit(linkedAppointmentSermon, true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 transition-opacity whitespace-nowrap"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      Abrir no Púlpito
                    </button>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 h-full">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359] inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Agenda Ministerial
                </div>
                <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
                  Nenhum compromisso futuro agendado
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 max-w-md">
                  Cadastre seus próximos cultos, congressos ou aulas da EBD para receber lembretes diários de preparo e vincular o esboço certo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => (onOpenAgenda ? onOpenAgenda() : onNavigate('area-pessoal'))}
                className="px-4 py-2.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#121417] text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
              >
                Agendar ministração
              </button>
            </div>
          )}
        </div>

        {/* Continue Where You Left Off + Quick Cabinet Summary */}
        <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 flex flex-col justify-between gap-4">
          {lastVisitedItem ? (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-stone-700 dark:text-stone-300 inline-flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359]" />
                    Continuar de onde parou
                  </span>
                  <span className="font-mono text-stone-400 tabular-nums">
                    {lastVisitedItem.visitedAt}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100 leading-snug line-clamp-2">
                  {lastVisitedItem.title}
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 truncate">
                  {lastVisitedItem.subtitle}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 pt-4 border-t border-stone-100 dark:border-stone-800">
                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  {notesCount} anotações · {highlightsCount} grifos
                </span>
                <button
                  type="button"
                  onClick={() => onOpenItem(lastVisitedItem.type, lastVisitedItem.itemId)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
                >
                  Retomar leitura
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col justify-between h-full gap-4">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-stone-700 dark:text-stone-300 inline-flex items-center gap-1.5">
                  <Search className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359]" />
                  Busca Unificada no Gabinete
                </div>
                <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                  Encontre qualquer tema ou referência em segundos
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Pesquise simultaneamente em esboços, estudos, EBD, agenda, anotações e grifos com Ctrl + K.
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-stone-100 dark:border-stone-800">
                <span className="text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                  {notesCount} anotações · {highlightsCount} grifos
                </span>
                <button
                  type="button"
                  onClick={() => (onOpenGlobalSearch ? onOpenGlobalSearch() : onNavigate('pesquisa'))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
                >
                  <Search className="w-3.5 h-3.5" />
                  Busca Geral
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. Quiet Ministerial Inventory Row (4-column full-width strip) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Esboços Bíblicos',
            value: `${sermons.length}`,
            detail: '20 temas ministeriais',
            target: 'esbocos' as NavSection,
            icon: ScrollText,
          },
          {
            label: 'Estudos Doutrinários',
            value: `${studies.length}`,
            detail: '12 áreas teológicas',
            target: 'estudos' as NavSection,
            icon: Library,
          },
          {
            label: 'Aulas de EBD',
            value: `${ebdLessons.length}`,
            detail: 'Roteiros e questionários',
            target: 'ebd' as NavSection,
            icon: GraduationCap,
          },
          {
            label: 'Cerimônias Oficiais',
            value: `${LITURGY_GUIDES.length}`,
            detail: 'Ceia, Batismo, Ordenação...',
            target: 'liturgias' as NavSection,
            icon: Flame,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.target)}
              className="ui-card-interactive text-left rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-4 sm:p-5 hover:border-[#1E3A5F]/45 dark:hover:border-[#D4A359]/45"
            >
              <div className="flex items-center justify-between text-stone-500 dark:text-stone-400">
                <span className="text-xs font-medium">{item.label}</span>
                <Icon className="w-4 h-4 shrink-0" />
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold tabular-nums text-stone-900 dark:text-stone-100">
                {item.value}
              </div>
              <div className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">{item.detail}</div>
            </button>
          );
        })}
      </section>

      {/* 4. Main Editorial Workspace Grid: Smart Featured Sermon + Favorites & Quick Liturgies */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Featured Sermon */}
        {featuredSermon && (
          <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
                <span className="font-semibold text-[#1E3A5F] dark:text-[#D4A359]">
                  {featuredSermonKicker}
                </span>
                <span aria-hidden="true">·</span>
                <span>{featuredSermon.theme}</span>
                <span aria-hidden="true">·</span>
                <VerseRefButton reference={featuredSermon.baseText} onOpenVerse={onOpenVerse} />
              </div>

              <h2 className="mt-3 text-2xl font-semibold text-stone-900 dark:text-stone-100 leading-snug">
                {featuredSermon.title}
              </h2>

              <p className="mt-4 font-editorial italic text-base text-stone-700 dark:text-stone-300 py-3.5 border-y border-stone-100 dark:border-stone-800">
                “{featuredSermon.keyVerse}” (
                <VerseRefButton
                  reference={featuredSermon.keyVerseRef}
                  onOpenVerse={onOpenVerse}
                  className="not-italic text-xs"
                />
                )
              </p>

              <p className="mt-4 text-sm text-stone-600 dark:text-stone-400 leading-relaxed line-clamp-3">
                {featuredSermon.introduction}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-100 dark:border-stone-800">
              <span className="inline-flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                <Clock className="w-3.5 h-3.5" />
                {featuredSermon.estimatedMinutes} min estimados · {featuredSermon.topics.length} tópicos
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenItem('esboco', featuredSermon.id)}
                  className="px-4 py-2 rounded-lg border border-stone-300 dark:border-stone-700 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
                >
                  Ler esboço
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPulpit(featuredSermon, true)}
                  className="px-4 py-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  Ministrar no Púlpito
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Right Column: Quick Favorites + Fast Access Liturgies */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-stone-800">
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-[#854D0E] dark:text-[#D4A359]" />
                Acesso Rápido aos Favoritos
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('area-pessoal')}
                className="text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap"
              >
                Ver todos
              </button>
            </div>

            {favorites.length === 0 ? (
              <p className="mt-4 text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                Favorite seus esboços e liturgias mais utilizados para abri-los em um clique antes do culto.
              </p>
            ) : (
              <div className="mt-2 divide-y divide-stone-100 dark:divide-stone-800">
                {favorites.slice(0, 4).map((fav) => {
                  const info = resolveFavorite(fav);
                  if (!info) return null;
                  return (
                    <button
                      key={`${fav.type}-${fav.itemId}`}
                      type="button"
                      onClick={() => onOpenItem(fav.type, fav.itemId)}
                      className="w-full text-left py-3 hover:text-[#1E3A5F] dark:hover:text-[#E5C287] transition-colors"
                    >
                      <div className="text-xs text-stone-500 dark:text-stone-400">{info.meta}</div>
                      <div className="mt-0.5 text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                        {info.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-stone-800">
              <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
                Cerimônias mais Consultadas
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('liturgias')}
                className="text-xs font-medium text-[#1E3A5F] dark:text-[#D4A359] hover:underline whitespace-nowrap"
              >
                Todas ({LITURGY_GUIDES.length})
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {quickLiturgies.map((lit) => (
                <button
                  key={lit.id}
                  type="button"
                  onClick={() => onOpenItem('liturgia', lit.id)}
                  className="ui-card-interactive text-left rounded-lg border border-stone-200 dark:border-stone-800 px-3 py-2.5 hover:bg-stone-50 dark:hover:bg-stone-900/50"
                >
                  <div className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate">
                    {lit.category}
                  </div>
                  <div className="text-[11px] text-stone-500 dark:text-stone-400 tabular-nums mt-0.5">
                    {lit.estimatedMinutes} min
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Quick Tools Footer Row: Bible Search & Recent History */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#F4F0E8]/70 dark:bg-[#16191E] p-6 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
              Pesquisa Bíblica e Comentários Expositivos
            </h3>
            <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
              Consulte todos os 66 livros da Bíblia, versículos por tema, personagens, eventos e comentários integrados com referências bibliográficas.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('pesquisa')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <Search className="w-3.5 h-3.5" />
              Pesquisar nas Escrituras
            </button>
            <button
              type="button"
              onClick={() => onNavigate('comentarios')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-4 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
            >
              Ver Comentários Bíblicos
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] p-6">
          <h3 className="text-lg font-semibold text-stone-900 dark:text-stone-100">
            Consultas Recentes
          </h3>
          {history.length === 0 ? (
            <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">
              Os últimos esboços, estudos e liturgias abertos ficam salvos aqui para você retomar rapidamente durante o culto.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-stone-100 dark:divide-stone-800">
              {history.slice(0, 3).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenItem(item.type, item.itemId)}
                  className="w-full text-left py-2.5 flex items-center justify-between gap-3 hover:text-[#1E3A5F] dark:hover:text-[#E5C287] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-stone-500 dark:text-stone-400 truncate">
                      {item.subtitle}
                    </div>
                  </div>
                  <span className="font-mono text-xs text-stone-400 tabular-nums shrink-0">
                    {item.visitedAt}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
