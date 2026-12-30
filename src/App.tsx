/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  BookMarked,
  BookOpen,
  Database,
  Flame,
  FolderKanban,
  GraduationCap,
  Home,
  Library,
  LogOut,
  Maximize2,
  Menu,
  Moon,
  Pause,
  PenTool,
  Play,
  ScrollText,
  Search,
  Shield,
  Sparkles,
  Sun,
  Timer,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AuthLoginRegisterView,
  PreacherProfileModal,
} from './components/AuthLoginRegisterView';
import { CloudSyncModal } from './components/CloudSyncModal';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { HighlighterProvider, ReadingHighlighterBar } from './components/HighlighterContext';
import { HymnModal } from './components/HymnModal';
import { KindleHomeLibrary } from './components/KindleHomeLibrary';
import { KindleShell } from './components/KindleShell';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PrintEngineModal } from './components/PrintEngineModal';
import { PulpitContent, PulpitModeView } from './components/PulpitModeView';
import { VerseModal } from './components/VerseModal';
import { COMMENTARY_ENTRIES } from './data/commentaries';
import { LITURGY_GUIDES } from './data/liturgies';
import { useMinisterStore } from './hooks/useMinisterStore';
import { useOfflineKnowledgeBase } from './hooks/useOfflineKnowledgeBase';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { formatTimerSeconds, usePulpitTimer } from './hooks/usePulpitTimer';
import { BibleSearchModule } from './modules/BibleSearchModule';
import { CommentariesModule } from './modules/CommentariesModule';
import { DeveloperAreaModule } from './modules/DeveloperAreaModule';
import { DoctrinesModule } from './modules/DoctrinesModule';
import { EbdModule } from './modules/EbdModule';
import { HomeModule } from './modules/HomeModule';
import { ImportCollectionModule } from './modules/ImportCollectionModule';
import { LiturgiesModule } from './modules/LiturgiesModule';
import { OfflineBaseModule } from './modules/OfflineBaseModule';
import { PersonalAreaModule, PersonalTab } from './modules/PersonalAreaModule';
import { PreacherWorkshopModule } from './modules/PreacherWorkshopModule';
import { PulpitTimerModule } from './modules/PulpitTimerModule';
import { GeneratorModuleSeed, SermonGeneratorModule } from './modules/SermonGeneratorModule';
import { SermonsModule } from './modules/SermonsModule';
import { parseJsonResponseSafe } from './utils/safeApiResponse';
import {
  FavoriteItem,
  FontSizeScale,
  formatPreacherDisplayName,
  formatPreacherFullCitation,
  NavSection,
  PreacherUserProfile,
} from './types';
import {
  describeCountdown,
  fireBrowserNotification,
  getActiveDailyPrepMessages,
  getTodayIso,
  hasDispatchedToday,
} from './utils/agendaPrepEngine';
import { PrintableDocument } from './utils/printEngine';

type NavGroupId = 'gabinete' | 'estudo' | 'pulpito' | 'conta';

const NAV_GROUP_LABELS: Record<NavGroupId, string> = {
  gabinete: 'Gabinete & Pregação',
  estudo: 'Estudo & Ensino',
  pulpito: 'Púlpito & Celebrações',
  conta: 'Acervo & Conta',
};

const NAV_GROUP_ORDER: NavGroupId[] = ['gabinete', 'estudo', 'pulpito', 'conta'];

const BASE_NAV_ITEMS: {
  id: NavSection;
  label: string;
  group: NavGroupId;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'inicio', label: 'Início', group: 'gabinete', icon: Home },
  { id: 'esbocos', label: 'Esboços Bíblicos', group: 'gabinete', icon: ScrollText },
  { id: 'oficina', label: 'Oficina do Pregador', group: 'gabinete', icon: PenTool },
  { id: 'gerador', label: 'Gerar Ministração', group: 'gabinete', icon: Sparkles },
  { id: 'coletanea', label: 'Importar & Coletânea', group: 'gabinete', icon: FolderKanban },
  { id: 'estudos', label: 'Estudos Doutrinários', group: 'estudo', icon: Library },
  { id: 'ebd', label: 'Escola Bíblica (EBD)', group: 'estudo', icon: GraduationCap },
  { id: 'pesquisa', label: 'Bíblia & Pesquisa', group: 'estudo', icon: Search },
  { id: 'comentarios', label: 'Comentários Bíblicos', group: 'estudo', icon: BookMarked },
  { id: 'liturgias', label: 'Liturgias e Cerimônias', group: 'pulpito', icon: Flame },
  { id: 'cronometro', label: 'Cronômetro de Púlpito', group: 'pulpito', icon: Timer },
  { id: 'area-pessoal', label: 'Área do Ministro', group: 'conta', icon: UserCheck },
  { id: 'base-offline', label: 'Base Offline & PDF', group: 'conta', icon: Database },
];

const FONT_SCALES: { id: FontSizeScale; label: string }[] = [
  { id: 'sm', label: 'P' },
  { id: 'md', label: 'M' },
  { id: 'lg', label: 'G' },
  { id: 'xl', label: 'XG' },
];

const AUTH_SESSION_STORAGE_KEY = 'pulpito_palavra_auth_session_v1';

function loadStoredAuthSession(): {
  user: PreacherUserProfile | null;
  token: string | null;
  keepSignedIn: boolean;
} {
  try {
    const localRaw = localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (localRaw) {
      const parsed = JSON.parse(localRaw);
      if (parsed?.user && parsed?.token) {
        return {
          user: parsed.user as PreacherUserProfile,
          token: String(parsed.token),
          keepSignedIn: true,
        };
      }
    }
    const sessionRaw = sessionStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (sessionRaw) {
      const parsed = JSON.parse(sessionRaw);
      if (parsed?.user && parsed?.token) {
        return {
          user: parsed.user as PreacherUserProfile,
          token: String(parsed.token),
          keepSignedIn: false,
        };
      }
    }
  } catch {
    // Ignore parse errors
  }
  return { user: null, token: null, keepSignedIn: true };
}

function saveStoredAuthSession(
  user: PreacherUserProfile,
  token: string,
  keepSignedIn = true
): void {
  try {
    const payload = JSON.stringify({ user, token, savedAt: new Date().toISOString() });
    if (keepSignedIn) {
      localStorage.setItem(AUTH_SESSION_STORAGE_KEY, payload);
      sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    } else {
      sessionStorage.setItem(AUTH_SESSION_STORAGE_KEY, payload);
      localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function clearStoredAuthSession(): void {
  try {
    localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export default function App() {
  const initialSession = useMemo(() => loadStoredAuthSession(), []);
  const [activeUser, setActiveUser] = useState<PreacherUserProfile | null>(initialSession.user);
  const [authToken, setAuthToken] = useState<string | null>(initialSession.token);
  const [keepSignedInPref, setKeepSignedInPref] = useState<boolean>(initialSession.keepSignedIn);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const store = useMinisterStore(activeUser, authToken);
  const timer = usePulpitTimer();

  const [section, setSection] = useState<NavSection>('inicio');
  const [kindleHomeView, setKindleHomeView] = useState<'home' | 'library'>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pulpitContent, setPulpitContent] = useState<PulpitContent | null>(null);

  const [selectedSermonId, setSelectedSermonId] = useState<string | null>(null);
  const [selectedStudyId, setSelectedStudyId] = useState<string | null>(null);
  const [selectedEbdId, setSelectedEbdId] = useState<string | null>(null);
  const [selectedLiturgyId, setSelectedLiturgyId] = useState<string | null>(null);
  const [selectedCommentaryId, setSelectedCommentaryId] = useState<string | null>(null);
  const [draftVerseForSermon, setDraftVerseForSermon] = useState<{ ref: string; text: string } | null>(null);
  const [editSermonId, setEditSermonId] = useState<string | null>(null);
  const [personalInitialTab, setPersonalInitialTab] = useState<PersonalTab | null>(null);
  const [activeVerseRef, setActiveVerseRef] = useState<string | null>(null);
  const [activeHymnId, setActiveHymnId] = useState<string | null>(null);
  const [generatorSeedVerse, setGeneratorSeedVerse] = useState<{ ref: string; text: string } | null>(null);
  const [generatorSeedModule, setGeneratorSeedModule] = useState<GeneratorModuleSeed | null>(null);
  const [bibleInitialView, setBibleInitialView] = useState<'search' | 'reader' | undefined>(undefined);
  const [activePrintDoc, setActivePrintDoc] = useState<PrintableDocument | null>(null);
  const [cloudSyncModalOpen, setCloudSyncModalOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Global Keyboard Shortcut: Ctrl+K or Cmd+K opens Unified Global Search (Melhoria 8)
  useEffect(() => {
    const handleGlobalSearchShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handleGlobalSearchShortcut);
    return () => window.removeEventListener('keydown', handleGlobalSearchShortcut);
  }, []);

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const isOnline = useOnlineStatus();
  const offlineKb = useOfflineKnowledgeBase(isOnline, notify);

  const todayIso = getTodayIso();
  const activeDailyPrepMessages = useMemo(
    () => getActiveDailyPrepMessages(store.appointments, store.sermons, todayIso),
    [store.appointments, store.sermons, todayIso]
  );
  const unreadDailyPrepMessages = useMemo(
    () => activeDailyPrepMessages.filter((m) => !m.acknowledged),
    [activeDailyPrepMessages]
  );

  // Automatic daily dispatch check for scheduled sermon-connection reminders
  useEffect(() => {
    if (!store.agendaPrepConfig.browserNotificationsEnabled || activeDailyPrepMessages.length === 0) {
      return;
    }
    const runCheck = () => {
      const now = new Date();
      const nowHm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      for (const msg of activeDailyPrepMessages) {
        if (nowHm >= msg.scheduledTime && !hasDispatchedToday(msg.appointmentId, msg.dateIso)) {
          fireBrowserNotification(msg);
        }
      }
    };
    runCheck();
    const intervalId = window.setInterval(runCheck, 60_000);
    return () => window.clearInterval(intervalId);
  }, [activeDailyPrepMessages, store.agendaPrepConfig.browserNotificationsEnabled]);

  const navigateTo = useCallback((next: NavSection) => {
    setSection(next);
    setMobileMenuOpen(false);
    setPulpitContent(null);
    if (next !== 'esbocos') setSelectedSermonId(null);
    if (next !== 'estudos') setSelectedStudyId(null);
    if (next !== 'ebd') setSelectedEbdId(null);
    if (next !== 'liturgias') setSelectedLiturgyId(null);
    if (next !== 'comentarios') setSelectedCommentaryId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openAnyItem = useCallback(
    (type: FavoriteItem['type'], itemId: string) => {
      setMobileMenuOpen(false);
      setPulpitContent(null);
      if (type === 'esboco') {
        const s = store.sermons.find((x) => x.id === itemId);
        if (s) {
          store.recordHistory({ type, itemId, title: s.title, subtitle: `Esboço · ${s.baseText}` });
          setSelectedSermonId(itemId);
          setSection('esbocos');
        }
      } else if (type === 'estudo') {
        const st = store.studies.find((x) => x.id === itemId);
        if (st) {
          store.recordHistory({ type, itemId, title: st.title, subtitle: `Estudo · ${st.category}` });
          setSelectedStudyId(itemId);
          setSection('estudos');
        }
      } else if (type === 'ebd') {
        const l = store.ebdLessons.find((x) => x.id === itemId);
        if (l) {
          store.recordHistory({ type, itemId, title: l.title, subtitle: `EBD · ${l.classLevel}` });
          setSelectedEbdId(itemId);
          setSection('ebd');
        }
      } else if (type === 'liturgia') {
        const lit = LITURGY_GUIDES.find((x) => x.id === itemId);
        if (lit) {
          store.recordHistory({ type, itemId, title: lit.title, subtitle: `Liturgia · ${lit.category}` });
          setSelectedLiturgyId(itemId);
          setSection('liturgias');
        }
      } else if (type === 'comentario') {
        const com =
          offlineKb.offlineCommentaries.find((x) => x.id === itemId) ||
          COMMENTARY_ENTRIES.find((x) => x.id === itemId);
        if (com) {
          store.recordHistory({ type, itemId, title: com.title, subtitle: `Comentário · ${com.passage}` });
          setSelectedCommentaryId(itemId);
          setSection('comentarios');
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [store, offlineKb.offlineCommentaries]
  );

  const handleStartTimerForContent = useCallback(
    (minutes: number, title: string) => {
      timer.startWithSermon(minutes, title);
      notify(`Cronômetro iniciado: ${minutes} minutos.`);
    },
    [timer, notify]
  );

  const openPulpitMode = useCallback(
    (target?: PulpitContent, autoStartTimer = false) => {
      let resolved: PulpitContent | null = target ?? null;

      if (!resolved) {
        if (section === 'esbocos' && selectedSermonId) {
          const s = store.sermons.find((x) => x.id === selectedSermonId);
          if (s) resolved = { kind: 'esboco', data: s };
        } else if (section === 'estudos' && selectedStudyId) {
          const st = store.studies.find((x) => x.id === selectedStudyId);
          if (st) resolved = { kind: 'estudo', data: st };
        } else if (section === 'ebd' && selectedEbdId) {
          const l = store.ebdLessons.find((x) => x.id === selectedEbdId);
          if (l) resolved = { kind: 'ebd', data: l };
        } else if (section === 'liturgias' && selectedLiturgyId) {
          const lit = LITURGY_GUIDES.find((x) => x.id === selectedLiturgyId);
          if (lit) resolved = { kind: 'liturgia', data: lit };
        }
      }

      if (!resolved && store.sermons.length > 0) {
        resolved = { kind: 'esboco', data: store.sermons[0] };
      }

      if (!resolved) return;

      const mins =
        resolved.kind === 'esboco'
          ? resolved.data.estimatedMinutes
          : resolved.kind === 'ebd'
            ? resolved.data.durationMinutes
            : resolved.kind === 'liturgia'
              ? resolved.data.estimatedMinutes
              : Math.max(20, resolved.data.estimatedReadMinutes * 2);

      if (autoStartTimer) {
        timer.startWithSermon(mins, resolved.data.title);
        notify(`Modo Púlpito ativo · Cronômetro de ${mins} min iniciado.`);
      } else if (!timer.isRunning && timer.linkedTitle !== resolved.data.title) {
        timer.setMinutes(mins, resolved.data.title);
      }

      setMobileMenuOpen(false);
      setPulpitContent(resolved);
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    },
    [
      section,
      selectedSermonId,
      selectedStudyId,
      selectedEbdId,
      selectedLiturgyId,
      store.sermons,
      store.studies,
      store.ebdLessons,
      timer,
      notify,
    ]
  );

  const navItems = useMemo(() => {
    if (activeUser?.role === 'developer') {
      return [
        ...BASE_NAV_ITEMS,
        {
          id: 'desenvolvedor' as NavSection,
          label: 'Área do Desenvolvedor',
          group: 'conta' as NavGroupId,
          icon: Shield,
        },
      ];
    }
    return BASE_NAV_ITEMS;
  }, [activeUser?.role]);

  const groupedNavItems = useMemo(
    () =>
      NAV_GROUP_ORDER.map((groupId) => ({
        groupId,
        label: NAV_GROUP_LABELS[groupId],
        items: navItems.filter((item) => item.group === groupId),
      })).filter((g) => g.items.length > 0),
    [navItems]
  );

  const activeNavEntry = navItems.find((i) => i.id === section);
  const activeNavLabel = activeNavEntry?.label ?? 'Início';
  const activeNavGroupLabel = activeNavEntry ? NAV_GROUP_LABELS[activeNavEntry.group] : 'Gabinete & Pregação';

  const handleLogout = useCallback(() => {
    clearStoredAuthSession();
    setActiveUser(null);
    setAuthToken(null);
    setShowProfileModal(false);
    setSection('inicio');
    setPulpitContent(null);
    setSelectedSermonId(null);
    setSelectedStudyId(null);
    setSelectedEbdId(null);
  }, []);

  // Validate stored session silently against /api/auth/me when online (Melhoria 6)
  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then(async (res) => {
        if (cancelled) return;
        if (res.status === 401) {
          clearStoredAuthSession();
          setActiveUser(null);
          setAuthToken(null);
          return;
        }
        if (res.ok) {
          const data = await parseJsonResponseSafe<{ user?: PreacherUserProfile }>(res);
          if (data?.user && !cancelled) {
            const refreshedUser = data.user as PreacherUserProfile;
            setActiveUser(refreshedUser);
            saveStoredAuthSession(refreshedUser, authToken, keepSignedInPref);
          }
        }
      })
      .catch(() => {
        // Offline: keep cached session active so the preacher can use the system offline
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, keepSignedInPref]);

  const timerColorClass =
    timer.alertLevel === 'red' || timer.alertLevel === 'overtime'
      ? 'text-red-700 dark:text-red-400 border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/50'
      : timer.alertLevel === 'orange'
        ? 'text-orange-700 dark:text-orange-400 border-orange-300 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/50'
        : timer.alertLevel === 'yellow'
          ? 'text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50'
          : 'text-stone-800 dark:text-stone-200 border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22]';

  const activeHighlightDoc = useMemo<{ key: string; title: string } | null>(() => {
    if (pulpitContent) {
      return {
        key: `${pulpitContent.kind}:${pulpitContent.data.id}`,
        title: pulpitContent.data.title,
      };
    }
    if (section === 'esbocos' && selectedSermonId) {
      const s = store.sermons.find((x) => x.id === selectedSermonId);
      if (s) return { key: `esboco:${s.id}`, title: s.title };
    }
    if (section === 'estudos' && selectedStudyId) {
      const st = store.studies.find((x) => x.id === selectedStudyId);
      if (st) return { key: `estudo:${st.id}`, title: st.title };
    }
    if (section === 'ebd' && selectedEbdId) {
      const l = store.ebdLessons.find((x) => x.id === selectedEbdId);
      if (l) return { key: `ebd:${l.id}`, title: l.title };
    }
    if (section === 'liturgias' && selectedLiturgyId) {
      const lit = LITURGY_GUIDES.find((x) => x.id === selectedLiturgyId);
      if (lit) return { key: `liturgia:${lit.id}`, title: lit.title };
    }
    if (section === 'comentarios' && selectedCommentaryId) {
      const com =
        offlineKb.offlineCommentaries.find((x) => x.id === selectedCommentaryId) ||
        COMMENTARY_ENTRIES.find((x) => x.id === selectedCommentaryId);
      if (com) return { key: `comentario:${com.id}`, title: com.title };
    }
    return null;
  }, [
    pulpitContent,
    section,
    selectedSermonId,
    selectedStudyId,
    selectedEbdId,
    selectedLiturgyId,
    selectedCommentaryId,
    store.sermons,
    store.studies,
    store.ebdLessons,
    offlineKb.offlineCommentaries,
  ]);

  // Require Preacher Login / Registration before entering the application
  if (!activeUser || !authToken) {
    return (
      <AuthLoginRegisterView
        onAuthenticated={(user, token, keepSignedIn = true) => {
          setKeepSignedInPref(keepSignedIn);
          saveStoredAuthSession(user, token, keepSignedIn);
          setActiveUser(user);
          setAuthToken(token);
          setSection('inicio');
          notify(
            `Acesso liberado para ${formatPreacherDisplayName(user)}. Seu acervo individual e autoria foram ativados.`
          );
        }}
      />
    );
  }

  // Fullscreen discreet pulpit timer overlay (triggered from anywhere)
  if (timer.discreetMode) {
    return (
      <PulpitTimerModule
        totalSeconds={timer.totalSeconds}
        remainingSeconds={timer.remainingSeconds}
        isRunning={timer.isRunning}
        vibrateEnabled={timer.vibrateEnabled}
        discreetMode={timer.discreetMode}
        linkedTitle={timer.linkedTitle}
        alertLevel={timer.alertLevel}
        alertLabel={timer.alertLabel}
        onSetMinutes={timer.setMinutes}
        onAdjustMinutes={timer.adjustMinutes}
        onToggleRunning={timer.toggleRunning}
        onReset={timer.reset}
        onSetVibrate={timer.setVibrateEnabled}
        onSetDiscreetMode={timer.setDiscreetMode}
        sermons={store.sermons}
        onOpenSermon={(s) => {
          timer.setDiscreetMode(false);
          openPulpitMode({ kind: 'esboco', data: s }, false);
        }}
      />
    );
  }

  // Dedicated High-Contrast Pulpit Mode View (hides all edit/navigation menus)
  if (pulpitContent) {
    return (
      <HighlighterProvider
        activeDocKey={activeHighlightDoc?.key ?? null}
        activeDocTitle={activeHighlightDoc?.title ?? ''}
        isPulpitMode
        highlights={store.highlights}
        onAddHighlight={store.addHighlight}
        onUpdateHighlight={store.updateHighlight}
        onDeleteHighlight={store.deleteHighlight}
        onClearDocHighlights={store.clearDocHighlights}
        onNotify={notify}
      >
        <PulpitModeView
          content={pulpitContent}
          allSermons={store.sermons}
          onSwitchSermon={(sermon) => {
            setPulpitContent({ kind: 'esboco', data: sermon });
            store.recordHistory({
              type: 'esboco',
              itemId: sermon.id,
              title: sermon.title,
              subtitle: `Esboço · ${sermon.baseText}`,
            });
            if (!timer.isRunning) {
              timer.setMinutes(sermon.estimatedMinutes, sermon.title);
            }
          }}
          notes={store.notes}
          onSaveNote={store.saveNote}
          onExit={() => setPulpitContent(null)}
          onOpenVerse={setActiveVerseRef}
          onOpenHymn={setActiveHymnId}
          onNotify={notify}
          totalSeconds={timer.totalSeconds}
          remainingSeconds={timer.remainingSeconds}
          isRunning={timer.isRunning}
          vibrateEnabled={timer.vibrateEnabled}
          alertLevel={timer.alertLevel}
          alertLabel={timer.alertLabel}
          onSetMinutes={timer.setMinutes}
          onAdjustMinutes={timer.adjustMinutes}
          onToggleRunning={timer.toggleRunning}
          onResetTimer={timer.reset}
          onSetVibrate={timer.setVibrateEnabled}
          onOpenFullscreenTimer={() => timer.setDiscreetMode(true)}
          isKindleTheme={store.themeMode === 'kindle'}
          kindleSettings={store.kindleSettings}
          onUpdateKindleSettings={store.updateKindleSettings}
          activeUser={activeUser}
        />

        <HymnModal
          hymnId={activeHymnId}
          onClose={() => setActiveHymnId(null)}
          onOpenVerse={(ref) => {
            setActiveHymnId(null);
            setActiveVerseRef(ref);
          }}
          onNotify={notify}
        />

        <VerseModal
          reference={activeVerseRef}
          onClose={() => setActiveVerseRef(null)}
          onGenerateFromVerse={(ref, text) => {
            setGeneratorSeedVerse({ ref, text });
            setPulpitContent(null);
            setSection('gerador');
            notify(`Referência ${ref} carregada no Gerador de Ministrações.`);
          }}
          onNotify={notify}
        />

        {toastMessage && (
          <div
            role="status"
            className="no-print fixed bottom-20 md:bottom-6 right-5 z-50 rounded-lg border border-stone-600 bg-stone-900 text-white px-4 py-2.5 text-sm font-medium shadow-xl"
          >
            {toastMessage}
          </div>
        )}
      </HighlighterProvider>
    );
  }

  const isKindle = store.themeMode === 'kindle';

  const activeModuleContent = (
    <>
      {/* Daily Sermon-Connection Reminder Ribbon (when outside Agenda tab and in Editorial mode; Kindle Home renders its own E-Ink strip) */}
      {!isKindle &&
        section !== 'area-pessoal' &&
        unreadDailyPrepMessages.length > 0 &&
        store.agendaPrepConfig.bannerDismissedDate !== todayIso && (
          <div className="no-print mb-6 rounded-xl border border-[#E4D5B7] dark:border-[#3D3422] bg-[#FAF6EC] dark:bg-[#1C1A14] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <BellRing className="w-4 h-4 mt-0.5 shrink-0 text-[#9C6E21] dark:text-[#D4A359]" />
              <div className="min-w-0 space-y-0.5">
                <p className="text-[11px] uppercase tracking-[0.12em] font-semibold text-[#9C6E21] dark:text-[#D4A359]">
                  Conexão Diária da Ministração · {describeCountdown(unreadDailyPrepMessages[0].daysRemaining)} · {unreadDailyPrepMessages[0].focusLabel}
                </p>
                <p className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                  {unreadDailyPrepMessages[0].headline}
                </p>
                <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-1">
                  {unreadDailyPrepMessages[0].eventName} · {unreadDailyPrepMessages[0].churchName}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setPersonalInitialTab('agenda');
                  navigateTo('area-pessoal');
                }}
                className="rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3 py-1.5 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 whitespace-nowrap"
              >
                Ler na Agenda
              </button>
              {unreadDailyPrepMessages[0].attachedSermonId && (
                <button
                  type="button"
                  onClick={() => openAnyItem('esboco', unreadDailyPrepMessages[0].attachedSermonId!)}
                  className="rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#14171D] px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 whitespace-nowrap"
                >
                  Abrir Ministração
                </button>
              )}
              <button
                type="button"
                onClick={() => store.updateAgendaPrepConfig({ bannerDismissedDate: todayIso })}
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-200/60 dark:hover:bg-stone-800"
                aria-label="Dispensar lembrete hoje"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

      {section === 'inicio' &&
        (isKindle ? (
          <KindleHomeLibrary
            mode={kindleHomeView}
            onChangeMode={setKindleHomeView}
            sermons={store.sermons}
            studies={store.studies}
            ebdLessons={store.ebdLessons}
            commentaries={
              offlineKb.offlineCommentaries.length > 0
                ? offlineKb.offlineCommentaries
                : COMMENTARY_ENTRIES
            }
            favorites={store.favorites}
            history={store.history}
            dailyPrepMessages={unreadDailyPrepMessages}
            isFavorite={store.isFavorite}
            onToggleFavorite={store.toggleFavorite}
            onNavigate={navigateTo}
            onOpenItem={openAnyItem}
            onOpenInKindleReader={(target) => openPulpitMode(target, false)}
            onOpenAgenda={() => {
              setPersonalInitialTab('agenda');
              navigateTo('area-pessoal');
            }}
          />
        ) : (
          <HomeModule
            sermons={store.sermons}
            studies={store.studies}
            ebdLessons={store.ebdLessons}
            favorites={store.favorites}
            history={store.history}
            appointments={store.appointments}
            notesCount={store.notes.length}
            highlightsCount={store.highlights.length}
            activeUser={activeUser}
            onNavigate={navigateTo}
            onOpenItem={openAnyItem}
            onOpenPulpit={(sermon, startTimer) =>
              openPulpitMode(sermon ? { kind: 'esboco', data: sermon } : undefined, startTimer)
            }
            onOpenVerse={setActiveVerseRef}
            onOpenAgenda={() => {
              setPersonalInitialTab('agenda');
              navigateTo('area-pessoal');
            }}
            onOpenGlobalSearch={() => setGlobalSearchOpen(true)}
          />
        ))}

      {section === 'esbocos' && (
        <SermonsModule
          sermons={store.sermons}
          appointments={store.appointments}
          selectedId={selectedSermonId}
          onSelect={(sermon) => {
            setSelectedSermonId(sermon?.id ?? null);
            if (sermon) {
              store.recordHistory({
                type: 'esboco',
                itemId: sermon.id,
                title: sermon.title,
                subtitle: `Esboço · ${sermon.baseText}`,
              });
            }
          }}
          onSaveSermon={store.saveSermon}
          onDeleteSermon={store.deleteSermon}
          isFavorite={(id) => store.isFavorite('esboco', id)}
          onToggleFavorite={(id) => store.toggleFavorite('esboco', id)}
          onStartTimer={(mins, title) => {
            const s = store.sermons.find((x) => x.id === selectedSermonId);
            if (s) {
              openPulpitMode({ kind: 'esboco', data: s }, true);
            } else {
              handleStartTimerForContent(mins, title);
            }
          }}
          readingMode={false}
          onToggleReadingMode={() => {
            const s = store.sermons.find((x) => x.id === selectedSermonId);
            openPulpitMode(s ? { kind: 'esboco', data: s } : undefined, false);
          }}
          fontSize={store.fontSize}
          notes={store.notes}
          onSaveNote={store.saveNote}
          onDeleteNote={store.deleteNote}
          onNotify={notify}
          onOpenVerse={setActiveVerseRef}
          onPrintDocument={setActivePrintDoc}
          initialDraftVerse={draftVerseForSermon}
          onClearDraftVerse={() => setDraftVerseForSermon(null)}
          initialEditSermonId={editSermonId}
          onClearInitialEdit={() => setEditSermonId(null)}
        />
      )}

      {section === 'base-offline' && (
        <OfflineBaseModule
          meta={offlineKb.meta}
          knowledgeModules={offlineKb.knowledgeModules}
          offlineCommentariesCount={offlineKb.offlineCommentaries.length}
          storageMB={offlineKb.storageMB}
          isOnline={isOnline}
          status={offlineKb.status}
          fontSize={store.fontSize}
          onSyncAllOnline={offlineKb.syncAllOnlineBase}
          onDownloadBible={offlineKb.downloadFullBibleOnline}
          onDownloadCommentaries={offlineKb.downloadCommentariesOnline}
          onToggleAutoSync={offlineKb.setAutoSyncEnabled}
          onRemoveOfflineBible={offlineKb.removeOfflineBible}
          onImportLocalFile={offlineKb.importLocalFileAsModule}
          onIndexBuiltInWiersbe={offlineKb.indexBuiltInWiersbePdf}
          onRemoveModule={offlineKb.removeKnowledgeModule}
          onOpenBibleReader={() => {
            setBibleInitialView('reader');
            navigateTo('pesquisa');
          }}
          onGenerateFromModule={(payload) => {
            setGeneratorSeedModule(payload);
            navigateTo('gerador');
            notify(`Módulo "${payload.moduleTitle}" carregado no Gerador.`);
          }}
          onOpenVerse={setActiveVerseRef}
          onPrintDocument={setActivePrintDoc}
          onNotify={notify}
        />
      )}

      {section === 'oficina' && (
        <PreacherWorkshopModule
          sermons={store.sermons}
          studies={store.studies}
          collections={store.collections}
          offlineCommentaries={offlineKb.offlineCommentaries}
          knowledgeModules={offlineKb.knowledgeModules}
          offlineBibleVersesCount={offlineKb.meta.bibleTotalVerses}
          activeUser={activeUser}
          onSaveSermon={store.saveSermon}
          onOpenSermon={(sermon) => openPulpitMode({ kind: 'esboco', data: sermon }, false)}
          onEditSermon={(sermon) => {
            setSelectedSermonId(sermon.id);
            setEditSermonId(sermon.id);
            setSection('esbocos');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenPersonalGenerated={() => {
            setPersonalInitialTab('geradas');
            setSection('area-pessoal');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenOfflineBase={() => navigateTo('base-offline')}
          onPrintDocument={setActivePrintDoc}
          onOpenVerse={setActiveVerseRef}
          onNotify={notify}
        />
      )}

      {section === 'gerador' && (
        <SermonGeneratorModule
          sermons={store.sermons}
          studies={store.studies}
          collections={store.collections}
          offlineCommentaries={offlineKb.offlineCommentaries}
          knowledgeModules={offlineKb.knowledgeModules}
          offlineBibleVersesCount={offlineKb.meta.bibleTotalVerses}
          onSaveSermon={store.saveSermon}
          onSaveStudy={store.saveStudy}
          onSaveEbdLesson={store.saveEbdLesson}
          onOpenSermon={(sermon) => openPulpitMode({ kind: 'esboco', data: sermon }, false)}
          onOpenStudy={(study) => openAnyItem('estudo', study.id)}
          onOpenEbdLesson={(lesson) => openAnyItem('ebd', lesson.id)}
          onEditSermon={(sermon) => {
            setSelectedSermonId(sermon.id);
            setEditSermonId(sermon.id);
            setSection('esbocos');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenPersonalGenerated={() => {
            setPersonalInitialTab('geradas');
            setSection('area-pessoal');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenOfflineBase={() => navigateTo('base-offline')}
          onStartTimer={handleStartTimerForContent}
          onOpenVerse={setActiveVerseRef}
          onPrintDocument={setActivePrintDoc}
          onNotify={notify}
          seedVerse={generatorSeedVerse}
          onClearSeedVerse={() => setGeneratorSeedVerse(null)}
          seedModule={generatorSeedModule}
          onClearSeedModule={() => setGeneratorSeedModule(null)}
        />
      )}

      {section === 'coletanea' && (
        <ImportCollectionModule
          customSermons={store.sermons.filter((s) => s.isCustom)}
          collections={store.collections}
          onCreateCollection={store.createCollection}
          onDeleteCollection={store.deleteCollection}
          onSaveSermonsBatch={store.saveSermonsBatch}
          onAssignCollection={store.assignSermonToCollection}
          onDeleteSermon={store.deleteSermon}
          onOpenSermon={(sermon) => openAnyItem('esboco', sermon.id)}
          onStartTimer={(mins, title) => {
            const s = store.sermons.find((x) => x.title === title);
            if (s) {
              openPulpitMode({ kind: 'esboco', data: s }, true);
            } else {
              handleStartTimerForContent(mins, title);
            }
          }}
          onOpenVerse={setActiveVerseRef}
          onNotify={notify}
        />
      )}

      {section === 'estudos' && (
        <DoctrinesModule
          studies={store.studies}
          selectedId={selectedStudyId}
          onSelect={(study) => {
            setSelectedStudyId(study?.id ?? null);
            if (study) {
              store.recordHistory({
                type: 'estudo',
                itemId: study.id,
                title: study.title,
                subtitle: `Estudo · ${study.category}`,
              });
            }
          }}
          onSaveStudy={store.saveStudy}
          onDeleteStudy={store.deleteStudy}
          isFavorite={(id) => store.isFavorite('estudo', id)}
          onToggleFavorite={(id) => store.toggleFavorite('estudo', id)}
          readingMode={false}
          onToggleReadingMode={() => {
            const st = store.studies.find((x) => x.id === selectedStudyId);
            openPulpitMode(st ? { kind: 'estudo', data: st } : undefined, false);
          }}
          fontSize={store.fontSize}
          notes={store.notes}
          onSaveNote={store.saveNote}
          onDeleteNote={store.deleteNote}
          onNotify={notify}
          onOpenVerse={setActiveVerseRef}
          onPrintDocument={setActivePrintDoc}
        />
      )}

      {section === 'ebd' && (
        <EbdModule
          lessons={store.ebdLessons}
          selectedId={selectedEbdId}
          onSelect={(lesson) => {
            setSelectedEbdId(lesson?.id ?? null);
            if (lesson) {
              store.recordHistory({
                type: 'ebd',
                itemId: lesson.id,
                title: lesson.title,
                subtitle: `EBD · Classe ${lesson.classLevel}`,
              });
            }
          }}
          onSaveLesson={store.saveEbdLesson}
          onDeleteLesson={store.deleteEbdLesson}
          isFavorite={(id) => store.isFavorite('ebd', id)}
          onToggleFavorite={(id) => store.toggleFavorite('ebd', id)}
          onStartTimer={(mins, title) => {
            const l = store.ebdLessons.find((x) => x.id === selectedEbdId);
            if (l) {
              openPulpitMode({ kind: 'ebd', data: l }, true);
            } else {
              handleStartTimerForContent(mins, title);
            }
          }}
          readingMode={false}
          onToggleReadingMode={() => {
            const l = store.ebdLessons.find((x) => x.id === selectedEbdId);
            openPulpitMode(l ? { kind: 'ebd', data: l } : undefined, false);
          }}
          fontSize={store.fontSize}
          notes={store.notes}
          onSaveNote={store.saveNote}
          onDeleteNote={store.deleteNote}
          onNotify={notify}
          onOpenVerse={setActiveVerseRef}
          onPrintDocument={setActivePrintDoc}
        />
      )}

      {section === 'liturgias' && (
        <LiturgiesModule
          selectedId={selectedLiturgyId}
          onSelect={(liturgy) => {
            setSelectedLiturgyId(liturgy?.id ?? null);
            if (liturgy) {
              store.recordHistory({
                type: 'liturgia',
                itemId: liturgy.id,
                title: liturgy.title,
                subtitle: `Liturgia · ${liturgy.category}`,
              });
            }
          }}
          isFavorite={(id) => store.isFavorite('liturgia', id)}
          onToggleFavorite={(id) => store.toggleFavorite('liturgia', id)}
          onStartTimer={(mins, title) => {
            const lit = LITURGY_GUIDES.find((x) => x.id === selectedLiturgyId);
            if (lit) {
              openPulpitMode({ kind: 'liturgia', data: lit }, true);
            } else {
              handleStartTimerForContent(mins, title);
            }
          }}
          readingMode={false}
          onToggleReadingMode={() => {
            const lit = LITURGY_GUIDES.find((x) => x.id === selectedLiturgyId);
            openPulpitMode(lit ? { kind: 'liturgia', data: lit } : undefined, false);
          }}
          fontSize={store.fontSize}
          notes={store.notes}
          onSaveNote={store.saveNote}
          onDeleteNote={store.deleteNote}
          onNotify={notify}
          onOpenVerse={setActiveVerseRef}
          onOpenHymn={setActiveHymnId}
          onPrintDocument={setActivePrintDoc}
        />
      )}

      {section === 'pesquisa' && (
        <BibleSearchModule
          offlineBibleBooks={offlineKb.bibleBooks}
          offlineBibleVersionName={offlineKb.meta.bibleVersionName}
          knowledgeModules={offlineKb.knowledgeModules}
          initialView={bibleInitialView}
          onClearInitialView={() => setBibleInitialView(undefined)}
          onCreateSermonFromVerse={(ref, text) => {
            setDraftVerseForSermon({ ref, text });
            setSelectedSermonId(null);
            setSection('esbocos');
            notify(`Versículo ${ref} inserido no novo esboço.`);
          }}
          onGenerateFromVerse={(ref, text) => {
            setGeneratorSeedVerse({ ref, text });
            setSection('gerador');
            notify(`Referência ${ref} carregada no Gerador Ministerial.`);
          }}
          onOpenOfflineBase={() => navigateTo('base-offline')}
          onOpenVerse={setActiveVerseRef}
          onNotify={notify}
        />
      )}

      {section === 'comentarios' && (
        <CommentariesModule
          offlineCommentaries={offlineKb.offlineCommentaries}
          selectedId={selectedCommentaryId}
          onSelect={(entry) => {
            setSelectedCommentaryId(entry?.id ?? null);
            if (entry) {
              store.recordHistory({
                type: 'comentario',
                itemId: entry.id,
                title: entry.title,
                subtitle: `Comentário · ${entry.passage}`,
              });
            }
          }}
          isFavorite={(id) => store.isFavorite('comentario', id)}
          onToggleFavorite={(id) => store.toggleFavorite('comentario', id)}
          fontSize={store.fontSize}
          onOpenOfflineBase={() => navigateTo('base-offline')}
          onOpenVerse={setActiveVerseRef}
          onPrintDocument={setActivePrintDoc}
        />
      )}

      {section === 'cronometro' && (
        <PulpitTimerModule
          totalSeconds={timer.totalSeconds}
          remainingSeconds={timer.remainingSeconds}
          isRunning={timer.isRunning}
          vibrateEnabled={timer.vibrateEnabled}
          discreetMode={timer.discreetMode}
          linkedTitle={timer.linkedTitle}
          alertLevel={timer.alertLevel}
          alertLabel={timer.alertLabel}
          onSetMinutes={timer.setMinutes}
          onAdjustMinutes={timer.adjustMinutes}
          onToggleRunning={timer.toggleRunning}
          onReset={timer.reset}
          onSetVibrate={timer.setVibrateEnabled}
          onSetDiscreetMode={timer.setDiscreetMode}
          sermons={store.sermons}
          onOpenSermon={(s) => openAnyItem('esboco', s.id)}
        />
      )}

      {section === 'area-pessoal' && (
        <PersonalAreaModule
          sermons={store.sermons}
          studies={store.studies}
          ebdLessons={store.ebdLessons}
          appointments={store.appointments}
          agendaPrepConfig={store.agendaPrepConfig}
          offlineCommentaries={offlineKb.offlineCommentaries}
          offlineMeta={offlineKb.meta}
          knowledgeModulesCount={offlineKb.knowledgeModules.length}
          favorites={store.favorites}
          notes={store.notes}
          history={store.history}
          lastSyncedAt={store.lastSyncedAt}
          initialTab={personalInitialTab}
          onClearInitialTab={() => setPersonalInitialTab(null)}
          onOpenItem={openAnyItem}
          onOpenSermonInPulpit={(sermon) =>
            openPulpitMode({ kind: 'esboco', data: sermon }, false)
          }
          onEditSermon={(sermon) => {
            setSelectedSermonId(sermon.id);
            setEditSermonId(sermon.id);
            setSection('esbocos');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onDeleteSermon={store.deleteSermon}
          onDeleteStudy={store.deleteStudy}
          onDeleteEbdLesson={store.deleteEbdLesson}
          onSaveAppointment={store.saveAppointment}
          onDeleteAppointment={store.deleteAppointment}
          onUpdateAppointmentStatus={store.updateAppointmentStatus}
          onAcknowledgePrepDate={store.acknowledgePrepDate}
          onUpdateAgendaPrepConfig={store.updateAgendaPrepConfig}
          onOpenOfflineBase={() => navigateTo('base-offline')}
          onOpenVerse={setActiveVerseRef}
          onPrintDocument={setActivePrintDoc}
          onGoToGenerator={() => navigateTo('gerador')}
          onToggleFavorite={store.toggleFavorite}
          onSaveNote={store.saveNote}
          onDeleteNote={store.deleteNote}
          onClearHistory={store.clearHistory}
          onExportBackup={store.exportBackupJson}
          onImportBackup={store.importBackupJson}
          onMarkSynced={store.markSyncedNow}
          onOpenBackupCenter={() => setCloudSyncModalOpen(true)}
          onNotify={notify}
        />
      )}

      {section === 'desenvolvedor' && (
        <DeveloperAreaModule
          activeUser={activeUser}
          authToken={authToken}
          onActiveUserUpdated={setActiveUser}
          onOpenPrint={setActivePrintDoc}
          onOpenBackupCenter={() => setCloudSyncModalOpen(true)}
        />
      )}
    </>
  );

  const globalModals = (
    <>
      {toastMessage && (
        <div
          role="status"
          className={`no-print fixed ${isKindle ? 'bottom-20' : 'bottom-5'} right-5 z-[60] rounded-lg border border-stone-700 bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 px-4 py-2.5 text-xs font-medium shadow-lg`}
        >
          {toastMessage}
        </div>
      )}

      {showProfileModal && (
        <PreacherProfileModal
          user={activeUser}
          authToken={authToken}
          onClose={() => setShowProfileModal(false)}
          onUpdated={(updated) => {
            setActiveUser(updated);
            notify('Credencial e dados eclesiásticos atualizados!');
          }}
        />
      )}

      <HymnModal
        hymnId={activeHymnId}
        onClose={() => setActiveHymnId(null)}
        onOpenVerse={(ref) => {
          setActiveHymnId(null);
          setActiveVerseRef(ref);
        }}
        onNotify={notify}
      />

      <VerseModal
        reference={activeVerseRef}
        onClose={() => setActiveVerseRef(null)}
        onGenerateFromVerse={(ref, text) => {
          setGeneratorSeedVerse({ ref, text });
          setPulpitContent(null);
          setSection('gerador');
          notify(`Referência ${ref} carregada no Gerador de Ministrações.`);
        }}
        onNotify={notify}
      />

      <PrintEngineModal
        document={activePrintDoc}
        activeUser={activeUser}
        onClose={() => setActivePrintDoc(null)}
        onNotify={notify}
      />

      <GlobalSearchModal
        isOpen={globalSearchOpen}
        onClose={() => setGlobalSearchOpen(false)}
        sermons={store.sermons}
        studies={store.studies}
        ebdLessons={store.ebdLessons}
        appointments={store.appointments}
        notes={store.notes}
        highlights={store.highlights}
        onOpenItem={openAnyItem}
        onOpenAgenda={() => {
          setPersonalInitialTab('agenda');
          navigateTo('area-pessoal');
        }}
        onOpenNotes={() => {
          setPersonalInitialTab('anotacoes');
          navigateTo('area-pessoal');
        }}
      />

      <OfflineIndicator />
    </>
  );

  // Full Kindle OS Theme Shell
  if (isKindle) {
    return (
      <HighlighterProvider
        activeDocKey={activeHighlightDoc?.key ?? null}
        activeDocTitle={activeHighlightDoc?.title ?? ''}
        highlights={store.highlights}
        onAddHighlight={store.addHighlight}
        onUpdateHighlight={store.updateHighlight}
        onDeleteHighlight={store.deleteHighlight}
        onClearDocHighlights={store.clearDocHighlights}
        onNotify={notify}
      >
        <KindleShell
          section={section}
          activeNavLabel={activeNavLabel}
          homeView={kindleHomeView}
          onChangeHomeView={setKindleHomeView}
          onNavigate={navigateTo}
          onOpenItem={openAnyItem}
          onOpenPulpitMode={() => openPulpitMode()}
          onOpenAgenda={() => {
            setPersonalInitialTab('agenda');
            navigateTo('area-pessoal');
          }}
          onOpenCloudSync={() => setCloudSyncModalOpen(true)}
          onOpenVerse={setActiveVerseRef}
          themeMode={store.themeMode}
          onSetThemeMode={(mode) => {
            store.setThemeMode(mode);
            notify(mode === 'kindle' ? 'Tema Kindle ativado.' : 'Tema Clássico ativado.');
          }}
          kindleSettings={store.kindleSettings}
          onUpdateKindleSettings={store.updateKindleSettings}
          fontSize={store.fontSize}
          onSetFontSize={store.setFontSize}
          sermons={store.sermons}
          studies={store.studies}
          ebdLessons={store.ebdLessons}
          commentaries={
            offlineKb.offlineCommentaries.length > 0
              ? offlineKb.offlineCommentaries
              : COMMENTARY_ENTRIES
          }
          isOnline={isOnline}
          unreadDailyPrepCount={unreadDailyPrepMessages.length}
          timerRemainingSeconds={timer.remainingSeconds}
          timerTotalSeconds={timer.totalSeconds}
          timerIsRunning={timer.isRunning}
          timerAlertLevel={timer.alertLevel}
          onToggleTimerRunning={timer.toggleRunning}
          onOpenFullscreenTimer={() => timer.setDiscreetMode(true)}
          onSyncNow={() => {
            store.markSyncedNow();
            setCloudSyncModalOpen(true);
          }}
          activeUser={activeUser}
          onOpenPreacherProfile={() => setShowProfileModal(true)}
          onLogout={handleLogout}
        >
          {activeModuleContent}
        </KindleShell>
        <ReadingHighlighterBar isKindleTheme />
        <CloudSyncModal
          isOpen={cloudSyncModalOpen}
          onClose={() => setCloudSyncModalOpen(false)}
          lastSyncedAt={store.lastSyncedAt}
          onExportBackup={store.exportBackupJson}
          onImportBackup={store.importBackupJson}
          onNotify={notify}
          activeUser={activeUser}
          authToken={authToken}
          counts={{
            sermons: store.sermons.length,
            studies: store.studies.length,
            ebdLessons: store.ebdLessons.length,
            appointments: store.appointments.length,
            notes: store.notes.length,
            highlights: store.highlights.length,
          }}
        />
        {globalModals}
      </HighlighterProvider>
    );
  }

  return (
    <HighlighterProvider
      activeDocKey={activeHighlightDoc?.key ?? null}
      activeDocTitle={activeHighlightDoc?.title ?? ''}
      highlights={store.highlights}
      onAddHighlight={store.addHighlight}
      onUpdateHighlight={store.updateHighlight}
      onDeleteHighlight={store.deleteHighlight}
      onClearDocHighlights={store.clearDocHighlights}
      onNotify={notify}
    >
      <div className="min-h-screen flex bg-[#FAF8F5] text-[#1C1917] dark:bg-[#121417] dark:text-[#ECE9E2]">
        {/* Desktop Sidebar */}
        <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-stone-200 dark:border-stone-800 bg-white/80 dark:bg-[#16191E] sticky top-0 h-screen">
          <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800 space-y-3">
            <button
              type="button"
              onClick={() => navigateTo('inicio')}
              className="font-editorial text-xl font-semibold tracking-tight text-stone-900 dark:text-stone-100 whitespace-nowrap"
            >
              Púlpito &amp; Palavra
            </button>

            {/* Logged-in Preacher Credential Card */}
            <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-[#121417] border border-stone-200 dark:border-stone-800 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                className="w-10 h-10 rounded-full bg-stone-200 dark:bg-stone-800 border border-amber-500/60 overflow-hidden flex items-center justify-center shrink-0"
                title="Editar Credencial & Dados Eclesiásticos"
              >
                {activeUser.photoDataUrl ? (
                  <img
                    src={activeUser.photoDataUrl}
                    alt={activeUser.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-5 h-5 text-stone-500" />
                )}
              </button>
              <div className="flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  className="text-left block w-full"
                >
                  <p className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate">
                    {formatPreacherDisplayName(activeUser)}
                  </p>
                  <p className="text-[10px] text-stone-500 dark:text-stone-400 truncate">
                    {activeUser.ecclesiastical.churchName ||
                      activeUser.ecclesiastical.ministerialRole}
                  </p>
                </button>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 dark:hover:text-red-400"
                title="Sair da Conta (Trocar Preletor)"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          <nav
            className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
            aria-label="Navegação ministerial"
          >
            {groupedNavItems.map((group) => (
              <div key={group.groupId} className="space-y-1">
                <div className="px-3 pb-1 text-[11px] font-semibold text-stone-400 dark:text-stone-500">
                  {group.label}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                          : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800/70'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Sidebar Bottom Controls: Quick Pulpit Mode + Font Size + Dark Mode + PWA Install */}
          <div className="p-4 border-t border-stone-200 dark:border-stone-800 space-y-3">
            <button
              type="button"
              onClick={() => openPulpitMode()}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3 py-2.5 text-xs font-semibold text-white dark:text-[#121417] hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Abrir Modo Púlpito</span>
            </button>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-stone-500 dark:text-stone-400">Tamanho da letra</span>
              <div className="inline-flex items-center rounded-md border border-stone-200 dark:border-stone-700 p-0.5 bg-stone-50 dark:bg-[#121417]">
                {FONT_SCALES.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => store.setFontSize(sc.id)}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                      store.fontSize === sc.id
                        ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                    }`}
                    aria-label={`Fonte ${sc.label}`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCloudSyncModalOpen(true)}
              className="w-full flex items-center justify-between gap-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#121417] px-3 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            >
              <span>Backups &amp; Restauração</span>
              <Database className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359]" />
            </button>

            <button
              type="button"
              onClick={() => {
                store.setThemeMode('kindle');
                notify('Tema Kindle ativado.');
              }}
              className="w-full flex items-center justify-between gap-2 rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#121417] px-3 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            >
              <span>Ativar Tema Kindle</span>
              <BookOpen className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => store.setDarkMode(!store.darkMode)}
              className="w-full flex items-center justify-between gap-2 rounded-lg border border-stone-200 dark:border-stone-700 px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
            >
              <span>{store.darkMode ? 'Modo Claro' : 'Modo Escuro'}</span>
              {store.darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            <PWAInstallButton />
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#16191E] h-full flex flex-col border-r border-stone-200 dark:border-stone-800">
              <div className="px-5 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
                <span className="font-editorial text-lg font-semibold text-stone-900 dark:text-stone-100">
                  Púlpito &amp; Palavra
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
                  aria-label="Fechar menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
                {groupedNavItems.map((group) => (
                  <div key={group.groupId} className="space-y-1">
                    <div className="px-3 pb-0.5 text-[11px] font-semibold text-stone-400 dark:text-stone-500">
                      {group.label}
                    </div>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = section === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => navigateTo(item.id)}
                          className={`w-full min-h-[44px] flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap ${
                            active
                              ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                              : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </nav>

              <div className="p-4 border-t border-stone-200 dark:border-stone-800 space-y-3">
                <button
                  type="button"
                  onClick={() => openPulpitMode()}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3 py-2.5 text-xs font-semibold text-white dark:text-[#121417] whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Abrir Modo Púlpito</span>
                </button>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-stone-500 dark:text-stone-400">Letra</span>
                  <div className="inline-flex rounded-md border border-stone-200 dark:border-stone-700 p-0.5">
                    {FONT_SCALES.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => store.setFontSize(sc.id)}
                        className={`px-2 py-0.5 rounded text-xs font-medium ${
                          store.fontSize === sc.id
                            ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                            : 'text-stone-600 dark:text-stone-400'
                        }`}
                      >
                        {sc.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setCloudSyncModalOpen(true);
                  }}
                  className="w-full flex items-center justify-between rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#121417] px-3 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100"
                >
                  <span>Backups &amp; Restauração</span>
                  <Database className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    store.setThemeMode('kindle');
                    notify('Tema Kindle ativado.');
                  }}
                  className="w-full flex items-center justify-between rounded-lg border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-[#121417] px-3 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100"
                >
                  <span>Ativar Tema Kindle</span>
                  <BookOpen className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => store.setDarkMode(!store.darkMode)}
                  className="w-full flex items-center justify-between rounded-lg border border-stone-200 dark:border-stone-700 px-3 py-2 text-xs font-medium text-stone-700 dark:text-stone-200"
                >
                  <span>{store.darkMode ? 'Modo Claro' : 'Modo Escuro'}</span>
                  {store.darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full flex items-center justify-between rounded-lg border border-red-200 dark:border-red-900 px-3 py-2 text-xs font-semibold text-red-600 dark:text-red-400"
                >
                  <span>Sair da Conta ({formatPreacherDisplayName(activeUser)})</span>
                  <LogOut className="w-3.5 h-3.5" />
                </button>
                <PWAInstallButton />
              </div>
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Workspace Bar (Clean 3-zone hierarchy, compact h-12 mobile / h-14 desktop) */}
          <header className="no-print sticky top-0 z-30 border-b border-stone-200 dark:border-stone-800 bg-[#FAF8F5]/95 dark:bg-[#121417]/95 backdrop-blur-sm">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-12 lg:h-14 flex items-center justify-between gap-4">
              {/* Left Zone: Mobile Title or Desktop Contextual Breadcrumb */}
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="lg:hidden font-editorial text-base font-semibold text-stone-900 dark:text-stone-100 whitespace-nowrap truncate">
                  Púlpito &amp; Palavra
                </span>
                <div className="hidden lg:flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 truncate">
                  <span>{activeNavGroupLabel}</span>
                  <span aria-hidden="true">/</span>
                  <span className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                    {activeNavLabel}
                  </span>
                </div>
              </div>

              {/* Right Zone: Search Trigger + Contextual Alerts/Timer + Primary Pulpit CTA */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setGlobalSearchOpen(true)}
                  className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1A1D22] px-3 py-1.5 text-xs font-medium text-stone-600 dark:text-stone-300 hover:border-stone-300 dark:hover:border-stone-600 hover:text-stone-900 dark:hover:text-stone-100 transition-colors whitespace-nowrap"
                  title="Busca Geral Unificada (Ctrl + K)"
                >
                  <Search className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359]" />
                  <span>Buscar no acervo</span>
                  <kbd className="px-1.5 py-0.5 text-[10px] font-mono rounded bg-stone-100 dark:bg-stone-800 text-stone-500">
                    Ctrl+K
                  </kbd>
                </button>

                {(timer.isRunning || timer.remainingSeconds !== timer.totalSeconds) && (
                  <div
                    className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-mono tabular-nums ${timerColorClass}`}
                  >
                    <button
                      type="button"
                      onClick={() => navigateTo('cronometro')}
                      className="font-semibold hover:underline"
                      title="Abrir cronômetro completo"
                    >
                      {formatTimerSeconds(timer.remainingSeconds)}
                    </button>
                    <button
                      type="button"
                      onClick={timer.toggleRunning}
                      className="p-0.5 hover:opacity-75"
                      aria-label={timer.isRunning ? 'Pausar cronômetro' : 'Retomar cronômetro'}
                    >
                      {timer.isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => timer.setDiscreetMode(true)}
                      className="p-0.5 hover:opacity-75"
                      aria-label="Modo discreto de púlpito"
                      title="Modo discreto de púlpito"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {unreadDailyPrepMessages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPersonalInitialTab('agenda');
                      navigateTo('area-pessoal');
                    }}
                    title="Mensagens diárias de conexão com sua ministração agendada"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4D5B7] dark:border-[#3E3522] bg-[#FAF6EC] dark:bg-[#1E1C14] px-2.5 py-1.5 text-xs font-semibold text-[#9C6E21] dark:text-[#D4A359] hover:opacity-90 whitespace-nowrap shrink-0 tabular-nums"
                  >
                    <BellRing className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Agenda</span>
                    <span>({unreadDailyPrepMessages.length})</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  className="lg:hidden w-8 h-8 rounded-full border border-stone-300 dark:border-stone-700 bg-white dark:bg-[#1A1D22] overflow-hidden flex items-center justify-center shrink-0"
                  title={`Credencial: ${formatPreacherDisplayName(activeUser)}`}
                  aria-label="Perfil do Preletor"
                >
                  {activeUser.photoDataUrl ? (
                    <img
                      src={activeUser.photoDataUrl}
                      alt={activeUser.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-4 h-4 text-stone-500" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openPulpitMode()}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-3.5 py-1.5 text-xs font-semibold text-white dark:text-[#121417] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Modo Púlpito</span>
                </button>

                <button
                  type="button"
                  onClick={() => store.setDarkMode(!store.darkMode)}
                  className="lg:hidden p-2 rounded-lg text-stone-700 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800"
                  aria-label="Alternar modo escuro"
                >
                  {store.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </header>

          {/* Main Viewport */}
          <main
            key={section}
            className="ui-view-enter flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10 pb-24 lg:pb-10"
          >
            {activeModuleContent}
          </main>

          {/* Quiet Editorial Footer */}
          <footer className="no-print border-t border-stone-200 dark:border-stone-800 py-5 pb-20 lg:pb-5 px-4 sm:px-6 lg:px-8 text-xs text-stone-500 dark:text-stone-400">
            <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
              <span>
                Púlpito &amp; Palavra — Preletor / Autoria:{' '}
                <strong className="text-stone-700 dark:text-stone-200">
                  {formatPreacherFullCitation(activeUser)}
                </strong>
              </span>
              <span>Acervo Individual Isolado · Funcionamento Offline &amp; Nuvem</span>
            </div>
          </footer>
        </div>

        {/* Mobile Bottom Pulpit Navigation Dock (One-handed thumb-zone access, >= 44px touch targets) */}
        <nav
          aria-label="Atalhos rápidos de púlpito"
          className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-stone-200 dark:border-stone-800 bg-white/95 dark:bg-[#16191E]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-5 h-14 items-center">
            <button
              type="button"
              onClick={() => navigateTo('inicio')}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                section === 'inicio'
                  ? 'text-[#1E3A5F] dark:text-[#D4A359] font-semibold'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              <Home className="w-4 h-4" />
              <span>Início</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('esbocos')}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                section === 'esbocos'
                  ? 'text-[#1E3A5F] dark:text-[#D4A359] font-semibold'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              <ScrollText className="w-4 h-4" />
              <span>Esboços</span>
            </button>

            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-stone-500 dark:text-stone-400 active:text-[#1E3A5F] dark:active:text-[#D4A359]"
            >
              <Search className="w-4 h-4" />
              <span>Busca</span>
            </button>

            <button
              type="button"
              onClick={() => openPulpitMode()}
              className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#1E3A5F] dark:text-[#D4A359]"
            >
              <BookOpen className="w-4 h-4" />
              <span>Púlpito</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                mobileMenuOpen
                  ? 'text-[#1E3A5F] dark:text-[#D4A359] font-semibold'
                  : 'text-stone-500 dark:text-stone-400'
              }`}
            >
              <Menu className="w-4 h-4" />
              <span>Menu</span>
            </button>
          </div>
        </nav>

        <ReadingHighlighterBar isKindleTheme={false} />
        <CloudSyncModal
          isOpen={cloudSyncModalOpen}
          onClose={() => setCloudSyncModalOpen(false)}
          lastSyncedAt={store.lastSyncedAt}
          onExportBackup={store.exportBackupJson}
          onImportBackup={store.importBackupJson}
          onNotify={notify}
          activeUser={activeUser}
          authToken={authToken}
          counts={{
            sermons: store.sermons.length,
            studies: store.studies.length,
            ebdLessons: store.ebdLessons.length,
            appointments: store.appointments.length,
            notes: store.notes.length,
            highlights: store.highlights.length,
          }}
        />
        {globalModals}
      </div>
    </HighlighterProvider>
  );
}
