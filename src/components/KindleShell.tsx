import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BatteryFull,
  BellRing,
  BookMarked,
  BookOpen,
  ChevronDown,
  Cloud,
  Database,
  Flame,
  FolderKanban,
  GraduationCap,
  Home,
  LayoutGrid,
  Library,
  Maximize2,
  Minus,
  Moon,
  MoreVertical,
  Palette,
  Pause,
  PenTool,
  Play,
  Plus,
  RefreshCw,
  ScrollText,
  Search,
  Shield,
  Sparkles,
  Sun,
  Timer,
  User,
  UserCheck,
  Wifi,
  WifiOff,
  X,
  LogOut,
} from 'lucide-react';
import { LITURGY_GUIDES } from '../data/liturgies';
import { formatTimerSeconds, TimerAlertLevel } from '../hooks/usePulpitTimer';
import {
  AppThemeMode,
  CommentaryEntry,
  DoctrineStudy,
  EbdLesson,
  FavoriteItem,
  FontSizeScale,
  formatPreacherDisplayName,
  KindleFontFamily,
  KindleSettings,
  KindleSurface,
  NavSection,
  PreacherUserProfile,
  SermonOutline,
} from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface KindleShellProps {
  section: NavSection;
  activeNavLabel: string;
  homeView: 'home' | 'library';
  onChangeHomeView: (view: 'home' | 'library') => void;
  onNavigate: (section: NavSection) => void;
  onOpenItem: (type: FavoriteItem['type'], itemId: string) => void;
  onOpenPulpitMode: () => void;
  onOpenAgenda: () => void;
  onOpenVerse: (ref: string) => void;
  // Kindle settings & Theme controls
  themeMode: AppThemeMode;
  onSetThemeMode: (mode: AppThemeMode) => void;
  kindleSettings: KindleSettings;
  onUpdateKindleSettings: (partial: Partial<KindleSettings>) => void;
  fontSize: FontSizeScale;
  onSetFontSize: (scale: FontSizeScale) => void;
  // Data for instant global Kindle Search
  sermons: SermonOutline[];
  studies: DoctrineStudy[];
  ebdLessons: EbdLesson[];
  commentaries: CommentaryEntry[];
  // Status & Timer
  isOnline: boolean;
  unreadDailyPrepCount: number;
  timerRemainingSeconds: number;
  timerTotalSeconds: number;
  timerIsRunning: boolean;
  timerAlertLevel: TimerAlertLevel;
  onToggleTimerRunning: () => void;
  onOpenFullscreenTimer: () => void;
  onOpenCloudSync?: () => void;
  onSyncNow: () => void;
  activeUser?: PreacherUserProfile | null;
  onOpenPreacherProfile?: () => void;
  onLogout?: () => void;
  children: React.ReactNode;
}

const FONT_SCALES: { id: FontSizeScale; label: string }[] = [
  { id: 'sm', label: 'P' },
  { id: 'md', label: 'M' },
  { id: 'lg', label: 'G' },
  { id: 'xl', label: 'XG' },
];

const SURFACES: { id: KindleSurface; label: string; bg: string; ink: string }[] = [
  { id: 'paper', label: 'Papel', bg: '#F5F4EE', ink: '#111111' },
  { id: 'sepia', label: 'Sépia', bg: '#F3EBD8', ink: '#261D12' },
  { id: 'white', label: 'Branco', bg: '#FFFFFF', ink: '#0A0A0A' },
  { id: 'night', label: 'Noturno', bg: '#0D0D0E', ink: '#E6E4DC' },
];

const FONTS: { id: KindleFontFamily; label: string; previewClass: string }[] = [
  { id: 'bookerly', label: 'Bookerly', previewClass: 'font-editorial' },
  { id: 'sans', label: 'Sans', previewClass: 'font-sans' },
  { id: 'mono', label: 'Mono', previewClass: 'font-mono' },
];

const TOOL_SECTIONS: {
  id: NavSection;
  label: string;
  subtitle: string;
  group: 'Gabinete & Pregação' | 'Estudo & Ensino' | 'Púlpito & Acervo';
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'esbocos', label: 'Esboços Bíblicos', subtitle: 'Acervo homilético', group: 'Gabinete & Pregação', icon: ScrollText },
  { id: 'oficina', label: 'Oficina do Pregador', subtitle: 'Editor Word + IA', group: 'Gabinete & Pregação', icon: PenTool },
  { id: 'gerador', label: 'Gerar Ministração', subtitle: 'Esboço, Estudo e EBD', group: 'Gabinete & Pregação', icon: Sparkles },
  { id: 'coletanea', label: 'Importar & Coletânea', subtitle: 'Organizar séries', group: 'Gabinete & Pregação', icon: FolderKanban },
  { id: 'estudos', label: 'Estudos Doutrinários', subtitle: 'Teologia sistemática', group: 'Estudo & Ensino', icon: Library },
  { id: 'ebd', label: 'Escola Bíblica (EBD)', subtitle: 'Revista e slides', group: 'Estudo & Ensino', icon: GraduationCap },
  { id: 'comentarios', label: 'Comentários Bíblicos', subtitle: 'Exegese offline', group: 'Estudo & Ensino', icon: BookMarked },
  { id: 'liturgias', label: 'Liturgias', subtitle: 'Cerimônias e hinário', group: 'Púlpito & Acervo', icon: Flame },
  { id: 'cronometro', label: 'Cronômetro de Púlpito', subtitle: 'Controle de tempo', group: 'Púlpito & Acervo', icon: Timer },
  { id: 'base-offline', label: 'Base Offline & PDF', subtitle: 'Bíblia e módulos PDF', group: 'Púlpito & Acervo', icon: Database },
];

const TOOL_GROUPS: ('Gabinete & Pregação' | 'Estudo & Ensino' | 'Púlpito & Acervo')[] = [
  'Gabinete & Pregação',
  'Estudo & Ensino',
  'Púlpito & Acervo',
];

const TOOL_SECTION_IDS = new Set<NavSection>(TOOL_SECTIONS.map((t) => t.id));

interface GlobalSearchHit {
  key: string;
  kind: FavoriteItem['type'];
  itemId: string;
  title: string;
  meta: string;
  tag: string;
}

export const KindleShell: React.FC<KindleShellProps> = ({
  section,
  activeNavLabel,
  homeView,
  onChangeHomeView,
  onNavigate,
  onOpenItem,
  onOpenPulpitMode,
  onOpenAgenda,
  onOpenCloudSync,
  onOpenVerse,
  onSetThemeMode,
  kindleSettings,
  onUpdateKindleSettings,
  fontSize,
  onSetFontSize,
  sermons,
  studies,
  ebdLessons,
  commentaries,
  isOnline,
  unreadDailyPrepCount,
  timerRemainingSeconds,
  timerTotalSeconds,
  timerIsRunning,
  timerAlertLevel,
  onToggleTimerRunning,
  onOpenFullscreenTimer,
  onSyncNow,
  activeUser,
  onOpenPreacherProfile,
  onLogout,
  children,
}) => {
  const [clockText, setClockText] = useState(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });
  const [quickShadeOpen, setQuickShadeOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [toolsSheetOpen, setToolsSheetOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);

  // Live Kindle status bar clock
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setClockText(
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
      );
    };
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Close popovers on outside click / Escape
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setQuickShadeOpen(false);
        setMoreMenuOpen(false);
        setToolsSheetOpen(false);
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Live Kindle global search across all library items
  const searchResults = useMemo<GlobalSearchHit[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const hits: GlobalSearchHit[] = [];

    for (const s of sermons) {
      if (
        s.title.toLowerCase().includes(q) ||
        s.baseText.toLowerCase().includes(q) ||
        s.theme.toLowerCase().includes(q)
      ) {
        hits.push({
          key: `s:${s.id}`,
          kind: 'esboco',
          itemId: s.id,
          title: s.title,
          meta: `${s.baseText} · ${s.theme}`,
          tag: 'Esboço',
        });
      }
    }
    for (const st of studies) {
      if (
        st.title.toLowerCase().includes(q) ||
        st.category.toLowerCase().includes(q) ||
        st.goldenTextRef.toLowerCase().includes(q)
      ) {
        hits.push({
          key: `st:${st.id}`,
          kind: 'estudo',
          itemId: st.id,
          title: st.title,
          meta: `${st.category} · ${st.goldenTextRef}`,
          tag: 'Doutrina',
        });
      }
    }
    for (const l of ebdLessons) {
      if (
        l.title.toLowerCase().includes(q) ||
        l.quarterTitle.toLowerCase().includes(q) ||
        l.goldenTextRef.toLowerCase().includes(q)
      ) {
        hits.push({
          key: `ebd:${l.id}`,
          kind: 'ebd',
          itemId: l.id,
          title: `Lição ${l.lessonNumber}: ${l.title}`,
          meta: `EBD ${l.classLevel} · ${l.goldenTextRef}`,
          tag: 'EBD',
        });
      }
    }
    for (const lit of LITURGY_GUIDES) {
      if (lit.title.toLowerCase().includes(q) || lit.category.toLowerCase().includes(q)) {
        hits.push({
          key: `lit:${lit.id}`,
          kind: 'liturgia',
          itemId: lit.id,
          title: lit.title,
          meta: lit.category,
          tag: 'Liturgia',
        });
      }
    }
    for (const c of commentaries) {
      if (
        c.title.toLowerCase().includes(q) ||
        c.passage.toLowerCase().includes(q) ||
        c.book.toLowerCase().includes(q)
      ) {
        hits.push({
          key: `com:${c.id}`,
          kind: 'comentario',
          itemId: c.id,
          title: c.title,
          meta: `${c.passage} · ${c.book}`,
          tag: 'Comentário',
        });
      }
    }

    return hits.slice(0, 8);
  }, [searchQuery, sermons, studies, ebdLessons, commentaries]);

  const isNight = kindleSettings.surface === 'night';
  const warmthOpacity = kindleSettings.warmth > 0 ? (kindleSettings.warmth / 24) * 0.16 : 0;
  const dimOpacity = kindleSettings.brightness < 24 ? ((24 - kindleSettings.brightness) / 24) * 0.34 : 0;

  const timerActive = timerIsRunning || timerRemainingSeconds !== timerTotalSeconds;
  const isHomeTabActive = section === 'inicio' && homeView === 'home' && !toolsSheetOpen;
  const isLibraryTabActive = section === 'inicio' && homeView === 'library' && !toolsSheetOpen;
  const isBibleTabActive = section === 'pesquisa' && !toolsSheetOpen;
  const isToolsTabActive = toolsSheetOpen || TOOL_SECTION_IDS.has(section);
  const isMoreTabActive = section === 'area-pessoal' && !toolsSheetOpen;

  const handleDockNav = (target: 'home' | 'library' | 'bible' | 'tools' | 'more') => {
    setQuickShadeOpen(false);
    setMoreMenuOpen(false);
    if (target === 'home') {
      setToolsSheetOpen(false);
      onChangeHomeView('home');
      onNavigate('inicio');
    } else if (target === 'library') {
      setToolsSheetOpen(false);
      onChangeHomeView('library');
      onNavigate('inicio');
    } else if (target === 'bible') {
      setToolsSheetOpen(false);
      onNavigate('pesquisa');
    } else if (target === 'tools') {
      setToolsSheetOpen((v) => !v);
    } else if (target === 'more') {
      setToolsSheetOpen(false);
      onNavigate('area-pessoal');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--kindle-bg)] text-[var(--kindle-ink)] transition-colors duration-200">
      {/* Paperwhite Warm Light & Frontlight Brightness Overlays (non-blocking) */}
      {warmthOpacity > 0 && (
        <div
          className="no-print pointer-events-none fixed inset-0 z-[70]"
          style={{ backgroundColor: `rgba(255, 168, 52, ${warmthOpacity.toFixed(3)})` }}
          aria-hidden="true"
        />
      )}
      {dimOpacity > 0 && (
        <div
          className="no-print pointer-events-none fixed inset-0 z-[70]"
          style={{ backgroundColor: `rgba(0, 0, 0, ${dimOpacity.toFixed(3)})` }}
          aria-hidden="true"
        />
      )}

      {/* 1. AUTHENTIC KINDLE SYSTEM STATUS BAR (Top Strip) */}
      <div className="no-print sticky top-0 z-40 border-b border-[var(--kindle-border)] bg-[var(--kindle-surface)] text-[var(--kindle-ink)]">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-7 flex items-center justify-between gap-2 text-[11px] font-medium">
          {/* Left: Device / Section Name */}
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-semibold tracking-tight truncate">
              Kindle · {section === 'inicio' ? (homeView === 'library' ? 'Biblioteca' : 'Púlpito & Palavra') : activeNavLabel}
            </span>
          </div>

          {/* Center: Signature Pull-Down Quick Settings Handle */}
          <button
            type="button"
            onClick={() => {
              setQuickShadeOpen((v) => !v);
              setMoreMenuOpen(false);
              setToolsSheetOpen(false);
            }}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--kindle-ink-soft)] hover:bg-[var(--kindle-surface-alt)] transition-colors whitespace-nowrap"
            aria-expanded={quickShadeOpen}
            title="Abrir painel rápido do Kindle (Brilho, Luz Quente, Fonte e Tema)"
          >
            <span>Configurações</span>
            <ChevronDown className={`w-3 h-3 transition-transform ${quickShadeOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Right: Live Timer (if active) + Connectivity + Clock + Battery */}
          <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
            {timerActive && (
              <div
                className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-mono font-bold ${
                  timerAlertLevel === 'red' || timerAlertLevel === 'overtime'
                    ? 'border-[var(--kindle-ink)] bg-[var(--kindle-ink)] text-[var(--kindle-bg)]'
                    : 'border-[var(--kindle-border-strong)] bg-[var(--kindle-surface-alt)] text-[var(--kindle-ink)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onNavigate('cronometro')}
                  className="hover:underline"
                  title="Abrir cronômetro"
                >
                  {formatTimerSeconds(timerRemainingSeconds)}
                </button>
                <button
                  type="button"
                  onClick={onToggleTimerRunning}
                  aria-label={timerIsRunning ? 'Pausar cronômetro' : 'Retomar cronômetro'}
                >
                  {timerIsRunning ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
                </button>
                <button
                  type="button"
                  onClick={onOpenFullscreenTimer}
                  aria-label="Relógio em tela cheia"
                  title="Relógio discreto em tela cheia"
                >
                  <Maximize2 className="w-2.5 h-2.5" />
                </button>
              </div>
            )}

            <span
              className="inline-flex items-center gap-1 text-[var(--kindle-ink-muted)]"
              title={isOnline ? 'Conectado · Base Offline pronta' : 'Modo Offline ativo'}
            >
              {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            </span>

            <span className="font-mono text-[11px] font-semibold">{clockText}</span>

            <span className="hidden sm:inline-flex items-center gap-1 text-[var(--kindle-ink-muted)]" title="Bateria E-Ink">
              <BatteryFull className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>

        {/* 2. AUTHENTIC KINDLE SEARCH & ACTION HEADER */}
        <header className="border-t border-[var(--kindle-border)] bg-[var(--kindle-bg)]/95 backdrop-blur-sm">
          <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-3">
            {/* Back button when inside a sub-module */}
            {section !== 'inicio' && (
              <button
                type="button"
                onClick={() => {
                  onChangeHomeView('home');
                  onNavigate('inicio');
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--kindle-border-strong)] bg-[var(--kindle-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--kindle-ink)] hover:bg-[var(--kindle-surface-alt)] whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Início</span>
              </button>
            )}

            {/* Signature Kindle Rounded Search Pill */}
            <div ref={searchWrapRef} className="relative flex-1 min-w-0 max-w-2xl">
              <div className="flex items-center gap-2 rounded-full border border-[var(--kindle-border-strong)] bg-[var(--kindle-surface)] px-3.5 h-9 focus-within:border-[var(--kindle-ink)]">
                <Search className="w-4 h-4 text-[var(--kindle-ink-muted)] shrink-0" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && searchQuery.trim()) {
                      if (searchResults.length > 0) {
                        const first = searchResults[0];
                        onOpenItem(first.kind, first.itemId);
                        setSearchQuery('');
                        setSearchFocused(false);
                      } else {
                        onOpenVerse(searchQuery.trim());
                        setSearchFocused(false);
                      }
                    }
                  }}
                  placeholder="Pesquisar no Kindle (esboços, estudos, EBD, versículos)..."
                  className="w-full bg-transparent text-xs sm:text-sm text-[var(--kindle-ink)] placeholder:text-[var(--kindle-ink-muted)] focus:outline-none"
                  aria-label="Pesquisar no Kindle"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="p-0.5 text-[var(--kindle-ink-muted)] hover:text-[var(--kindle-ink)]"
                    aria-label="Limpar busca"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Live Global Search Dropdown */}
              {searchFocused && searchQuery.trim().length >= 2 && (
                <div className="absolute left-0 right-0 top-11 z-50 rounded-xl border border-[var(--kindle-border-strong)] bg-[var(--kindle-surface)] text-[var(--kindle-ink)] shadow-xl overflow-hidden">
                  {searchResults.length > 0 ? (
                    <div className="divide-y divide-[var(--kindle-border)] max-h-80 overflow-y-auto">
                      {searchResults.map((hit) => (
                        <button
                          key={hit.key}
                          type="button"
                          onClick={() => {
                            onOpenItem(hit.kind, hit.itemId);
                            setSearchQuery('');
                            setSearchFocused(false);
                          }}
                          className="w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 hover:bg-[var(--kindle-surface-alt)] transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="font-editorial text-sm font-bold text-[var(--kindle-ink)] truncate">
                              {hit.title}
                            </p>
                            <p className="text-[11px] text-[var(--kindle-ink-muted)] truncate">
                              {hit.meta}
                            </p>
                          </div>
                          <span className="text-[10px] font-mono uppercase tracking-[0.08em] border border-[var(--kindle-border-strong)] rounded px-1.5 py-0.5 shrink-0">
                            {hit.tag}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 text-xs text-[var(--kindle-ink-muted)] space-y-2">
                      <p>Nenhum título encontrado para &ldquo;{searchQuery}&rdquo;.</p>
                      <button
                        type="button"
                        onClick={() => {
                          onOpenVerse(searchQuery.trim());
                          setSearchFocused(false);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--kindle-border-strong)] px-2.5 py-1.5 text-xs font-semibold text-[var(--kindle-ink)] hover:bg-[var(--kindle-surface-alt)]"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>Abrir referência bíblica &ldquo;{searchQuery.trim()}&rdquo;</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Kindle Toolbar Icons */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {activeUser && (
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenPreacherProfile) onOpenPreacherProfile();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--kindle-border-strong)] bg-[var(--kindle-surface)] pl-1 pr-2.5 py-1 text-xs font-semibold text-[var(--kindle-ink)] hover:bg-[var(--kindle-surface-alt)] max-w-[175px]"
                  title="Credencial Ministerial e Dados Eclesiásticos do Preletor"
                >
                  <span className="w-6 h-6 rounded-full bg-[var(--kindle-surface-alt)] border border-[var(--kindle-border-strong)] overflow-hidden flex items-center justify-center shrink-0">
                    {activeUser.photoDataUrl ? (
                      <img
                        src={activeUser.photoDataUrl}
                        alt={activeUser.fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-3.5 h-3.5" />
                    )}
                  </span>
                  <span className="truncate hidden sm:inline">
                    {formatPreacherDisplayName(activeUser)}
                  </span>
                </button>
              )}

              {unreadDailyPrepCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenAgenda}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--kindle-border-strong)] bg-[var(--kindle-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--kindle-ink)] hover:bg-[var(--kindle-surface-alt)] tabular-nums"
                  title="Lembretes diários da Agenda Ministerial"
                >
                  <BellRing className="w-3.5 h-3.5" />
                  <span>{unreadDailyPrepCount}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenPulpitMode}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--kindle-border-strong)] bg-[var(--kindle-surface)] px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[var(--kindle-ink)] hover:bg-[var(--kindle-surface-alt)] whitespace-nowrap"
                title="Abrir Leitor Kindle / Modo Púlpito"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Ler</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setQuickShadeOpen((v) => !v);
                  setMoreMenuOpen(false);
                }}
                className={`inline-flex items-center justify-center rounded-full border px-2.5 h-8 text-xs font-editorial font-bold transition-colors ${
                  quickShadeOpen
                    ? 'bg-[var(--kindle-ink)] text-[var(--kindle-bg)] border-[var(--kindle-ink)]'
                    : 'bg-[var(--kindle-surface)] text-[var(--kindle-ink)] border-[var(--kindle-border-strong)] hover:bg-[var(--kindle-surface-alt)]'
                }`}
                aria-label="Aparência, brilho e fonte Kindle"
                title="Aparência Kindle (Aa, Brilho e Luz Quente)"
              >
                Aa
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen((v) => !v);
                    setQuickShadeOpen(false);
                  }}
                  className={`inline-flex items-center justify-center rounded-full border w-8 h-8 transition-colors ${
                    moreMenuOpen
                      ? 'bg-[var(--kindle-ink)] text-[var(--kindle-bg)] border-[var(--kindle-ink)]'
                      : 'bg-[var(--kindle-surface)] text-[var(--kindle-ink)] border-[var(--kindle-border-strong)] hover:bg-[var(--kindle-surface-alt)]'
                  }`}
                  aria-label="Menu de opções do Kindle"
                  title="Menu do Kindle"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>

                {/* Kindle Overflow Menu (⋮) */}
                {moreMenuOpen && (
                  <div className="absolute right-0 top-10 z-50 w-64 rounded-xl border border-[var(--kindle-border-strong)] bg-[var(--kindle-surface)] text-[var(--kindle-ink)] shadow-xl py-1.5 text-xs">
                    <div className="px-3.5 py-2 border-b border-[var(--kindle-border)]">
                      <p className="font-editorial font-bold text-sm truncate">
                        {activeUser ? formatPreacherDisplayName(activeUser) : 'Púlpito & Palavra'}
                      </p>
                      <p className="text-[11px] text-[var(--kindle-ink-muted)] truncate">
                        {activeUser?.ecclesiastical?.churchName ||
                          activeUser?.ecclesiastical?.ministerialRole ||
                          'Tema Kindle ativo'}
                      </p>
                    </div>
                    {activeUser && onOpenPreacherProfile && (
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onOpenPreacherProfile();
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-[var(--kindle-surface-alt)] font-semibold"
                      >
                        <User className="w-4 h-4 shrink-0" />
                        <span>Minha Credencial &amp; Dados Eclesiásticos</span>
                      </button>
                    )}
                    {activeUser?.role === 'developer' && (
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onNavigate('desenvolvedor');
                        }}
                        className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-[var(--kindle-surface-alt)] font-bold"
                      >
                        <Shield className="w-4 h-4 shrink-0" />
                        <span>Área do Desenvolvedor (Usuários)</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onOpenPulpitMode();
                      }}
                      className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 hover:bg-[var(--kindle-surface-alt)] font-semibold"
                    >
                      <BookOpen className="w-4 h-4 shrink-0" />
                      <span>Abrir Leitor Kindle (Púlpito)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onNavigate('oficina');
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-[var(--kindle-surface-alt)]"
                    >
                      <PenTool className="w-4 h-4 shrink-0" />
                      <span>Oficina do Pregador</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onNavigate('gerador');
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-[var(--kindle-surface-alt)]"
                    >
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>Gerar Ministração</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onNavigate('base-offline');
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-[var(--kindle-surface-alt)]"
                    >
                      <Database className="w-4 h-4 shrink-0" />
                      <span>Base Offline &amp; PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onOpenAgenda();
                      }}
                      className="w-full px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-[var(--kindle-surface-alt)]"
                    >
                      <UserCheck className="w-4 h-4 shrink-0" />
                      <span>Agenda &amp; Área do Ministro</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        if (onOpenCloudSync) onOpenCloudSync();
                      }}
                      className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 hover:bg-[var(--kindle-surface-alt)] font-semibold text-[var(--kindle-ink)]"
                    >
                      <Cloud className="w-4 h-4 shrink-0" />
                      <span>Sincronizar em Nuvem (Google / Firestore)</span>
                    </button>
                    <div className="my-1 border-t border-[var(--kindle-border)]" />
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        onSetThemeMode('editorial');
                      }}
                      className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 hover:bg-[var(--kindle-surface-alt)] font-semibold"
                    >
                      <Palette className="w-4 h-4 shrink-0" />
                      <span>Alternar para Tema Clássico</span>
                    </button>
                    {onLogout && (
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onLogout();
                        }}
                        className="w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 hover:bg-[var(--kindle-surface-alt)] font-semibold text-red-700 dark:text-red-400"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span>Sair da Conta (Trocar Preletor)</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* 3. KINDLE PULL-DOWN QUICK SETTINGS SHADE (Authentic Paperwhite Control Panel) */}
        {quickShadeOpen && (
          <div className="border-t border-[var(--kindle-border-strong)] bg-[var(--kindle-surface)] shadow-xl">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 space-y-5">
              {/* Row 1: 4 Iconic Kindle Quick Toggle Tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateKindleSettings({ surface: isNight ? 'paper' : 'night' })
                  }
                  className={`rounded-lg border p-3 flex flex-col items-center gap-1.5 text-xs font-semibold transition-colors ${
                    isNight
                      ? 'bg-[var(--kindle-ink)] text-[var(--kindle-bg)] border-[var(--kindle-ink)]'
                      : 'bg-[var(--kindle-bg)] text-[var(--kindle-ink)] border-[var(--kindle-border)] hover:border-[var(--kindle-border-strong)]'
                  }`}
                >
                  {isNight ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  <span>Modo Noturno</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setQuickShadeOpen(false);
                    onNavigate('base-offline');
                  }}
                  className="rounded-lg border border-[var(--kindle-border)] bg-[var(--kindle-bg)] text-[var(--kindle-ink)] hover:border-[var(--kindle-border-strong)] p-3 flex flex-col items-center gap-1.5 text-xs font-semibold transition-colors"
                >
                  <Database className="w-4 h-4" />
                  <span>Base Offline</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onSyncNow();
                  }}
                  className="rounded-lg border border-[var(--kindle-border)] bg-[var(--kindle-bg)] text-[var(--kindle-ink)] hover:border-[var(--kindle-border-strong)] p-3 flex flex-col items-center gap-1.5 text-xs font-semibold transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Sincronizar</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setQuickShadeOpen(false);
                    onSetThemeMode('editorial');
                  }}
                  className="rounded-lg border border-[var(--kindle-border)] bg-[var(--kindle-bg)] text-[var(--kindle-ink)] hover:border-[var(--kindle-border-strong)] p-3 flex flex-col items-center gap-1.5 text-xs font-semibold transition-colors"
                >
                  <Palette className="w-4 h-4" />
                  <span>Tema Clássico</span>
                </button>
              </div>

              {/* Row 2: Brightness (0..24) & Warm Light (0..24) Sliders */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Brilho da Tela</span>
                    <span className="font-mono tabular-nums text-[var(--kindle-ink-muted)]">
                      {kindleSettings.brightness} / 24
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateKindleSettings({
                          brightness: Math.max(4, kindleSettings.brightness - 2),
                        })
                      }
                      className="w-7 h-7 rounded-full border border-[var(--kindle-border-strong)] flex items-center justify-center hover:bg-[var(--kindle-surface-alt)]"
                      aria-label="Diminuir brilho"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="range"
                      min={4}
                      max={24}
                      step={1}
                      value={kindleSettings.brightness}
                      onChange={(e) =>
                        onUpdateKindleSettings({ brightness: Number(e.target.value) })
                      }
                      className="flex-1 accent-[var(--kindle-ink)] cursor-pointer"
                      aria-label="Brilho da tela"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateKindleSettings({
                          brightness: Math.min(24, kindleSettings.brightness + 2),
                        })
                      }
                      className="w-7 h-7 rounded-full border border-[var(--kindle-border-strong)] flex items-center justify-center hover:bg-[var(--kindle-surface-alt)]"
                      aria-label="Aumentar brilho"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Luz Quente (Calor da Tela)</span>
                    <span className="font-mono tabular-nums text-[var(--kindle-ink-muted)]">
                      {kindleSettings.warmth} / 24
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateKindleSettings({
                          warmth: Math.max(0, kindleSettings.warmth - 2),
                        })
                      }
                      className="w-7 h-7 rounded-full border border-[var(--kindle-border-strong)] flex items-center justify-center hover:bg-[var(--kindle-surface-alt)]"
                      aria-label="Diminuir luz quente"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={24}
                      step={1}
                      value={kindleSettings.warmth}
                      onChange={(e) =>
                        onUpdateKindleSettings({ warmth: Number(e.target.value) })
                      }
                      className="flex-1 accent-[var(--kindle-ink)] cursor-pointer"
                      aria-label="Luz quente"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateKindleSettings({
                          warmth: Math.min(24, kindleSettings.warmth + 2),
                        })
                      }
                      className="w-7 h-7 rounded-full border border-[var(--kindle-border-strong)] flex items-center justify-center hover:bg-[var(--kindle-surface-alt)]"
                      aria-label="Aumentar luz quente"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Row 3: Screen Surface + Font Family + Font Size */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[var(--kindle-border)]">
                {/* Surfaces */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-mono uppercase tracking-[0.1em] text-[var(--kindle-ink-muted)]">
                    Papel E-Ink
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {SURFACES.map((sf) => {
                      const active = kindleSettings.surface === sf.id;
                      return (
                        <button
                          key={sf.id}
                          type="button"
                          onClick={() => onUpdateKindleSettings({ surface: sf.id })}
                          className={`rounded-md border px-2 py-1.5 text-[11px] font-semibold transition-all ${
                            active
                              ? 'ring-2 ring-[var(--kindle-ink)] ring-offset-1 ring-offset-[var(--kindle-surface)]'
                              : 'opacity-85 hover:opacity-100'
                          }`}
                          style={{
                            backgroundColor: sf.bg,
                            color: sf.ink,
                            borderColor: active ? sf.ink : 'rgba(128,128,128,0.45)',
                          }}
                        >
                          {sf.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Font Family */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-mono uppercase tracking-[0.1em] text-[var(--kindle-ink-muted)]">
                    Fonte
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {FONTS.map((f) => {
                      const active = kindleSettings.fontFamily === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => onUpdateKindleSettings({ fontFamily: f.id })}
                          className={`rounded-md border px-2 py-1.5 text-xs font-semibold transition-colors ${f.previewClass} ${
                            active
                              ? 'bg-[var(--kindle-ink)] text-[var(--kindle-bg)] border-[var(--kindle-ink)]'
                              : 'bg-[var(--kindle-bg)] text-[var(--kindle-ink)] border-[var(--kindle-border)]'
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Font Size */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-mono uppercase tracking-[0.1em] text-[var(--kindle-ink-muted)]">
                    Tamanho do Texto
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {FONT_SCALES.map((sc) => {
                      const active = fontSize === sc.id;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => onSetFontSize(sc.id)}
                          className={`rounded-md border px-2 py-1.5 text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-[var(--kindle-ink)] text-[var(--kindle-bg)] border-[var(--kindle-ink)]'
                              : 'bg-[var(--kindle-bg)] text-[var(--kindle-ink)] border-[var(--kindle-border)]'
                          }`}
                        >
                          {sc.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--kindle-border)]">
                <div className="max-w-xs">
                  <PWAInstallButton />
                </div>
                <button
                  type="button"
                  onClick={() => setQuickShadeOpen(false)}
                  className="rounded-md border border-[var(--kindle-border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--kindle-ink)] hover:bg-[var(--kindle-surface-alt)]"
                >
                  Fechar painel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 4. MAIN E-INK VIEWPORT */}
      <main
        key={`${section}-${homeView}`}
        className="kindle-viewport-main kindle-eink-refresh flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24"
      >
        {children}
      </main>

      {/* 5. KINDLE TOOLS DRAWER SHEET (Triggered from Bottom Dock 'Ferramentas') */}
      {toolsSheetOpen && (
        <div
          className="no-print fixed inset-0 z-40 flex items-end justify-center bg-black/45"
          onClick={() => setToolsSheetOpen(false)}
        >
          <div
            className="w-full max-w-3xl rounded-t-2xl border-t border-x border-[var(--kindle-border-strong)] bg-[var(--kindle-surface)] text-[var(--kindle-ink)] p-5 pb-20 shadow-2xl space-y-4 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--kindle-border)] pb-3">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--kindle-ink-muted)]">
                  Kindle · Estúdio Ministerial
                </p>
                <h2 className="font-editorial text-lg font-bold">Ferramentas &amp; Módulos</h2>
              </div>
              <button
                type="button"
                onClick={() => setToolsSheetOpen(false)}
                className="p-2 rounded-full border border-[var(--kindle-border)] hover:bg-[var(--kindle-surface-alt)]"
                aria-label="Fechar ferramentas"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {TOOL_GROUPS.map((groupName) => (
                <div key={groupName} className="space-y-2">
                  <p className="text-[11px] font-semibold text-[var(--kindle-ink-muted)]">
                    {groupName}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {TOOL_SECTIONS.filter((t) => t.group === groupName).map((tool) => {
                      const Icon = tool.icon;
                      const active = section === tool.id;
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => {
                            setToolsSheetOpen(false);
                            onNavigate(tool.id);
                          }}
                          className={`rounded-lg border p-3 flex items-center gap-3 text-left transition-colors ${
                            active
                              ? 'bg-[var(--kindle-ink)] text-[var(--kindle-bg)] border-[var(--kindle-ink)]'
                              : 'bg-[var(--kindle-bg)] text-[var(--kindle-ink)] border-[var(--kindle-border)] hover:border-[var(--kindle-border-strong)]'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold truncate">{tool.label}</p>
                            <p
                              className={`text-[11px] truncate ${
                                active ? 'opacity-75' : 'text-[var(--kindle-ink-muted)]'
                              }`}
                            >
                              {tool.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 6. AUTHENTIC KINDLE BOTTOM DOCK NAVIGATION BAR */}
      <nav
        aria-label="Navegação Kindle"
        className="no-print fixed bottom-0 inset-x-0 z-50 border-t border-[var(--kindle-border-strong)] bg-[var(--kindle-surface)]/95 backdrop-blur-sm"
      >
        <div className="max-w-5xl mx-auto grid grid-cols-5 h-16">
          {(
            [
              { id: 'home', label: 'Início', icon: Home, active: isHomeTabActive },
              { id: 'library', label: 'Biblioteca', icon: Library, active: isLibraryTabActive },
              { id: 'bible', label: 'Bíblia', icon: Search, active: isBibleTabActive },
              { id: 'tools', label: 'Ferramentas', icon: LayoutGrid, active: isToolsTabActive },
              { id: 'more', label: 'Mais', icon: UserCheck, active: isMoreTabActive },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleDockNav(tab.id)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] transition-colors ${
                  tab.active
                    ? 'text-[var(--kindle-ink)] font-bold'
                    : 'text-[var(--kindle-ink-muted)] font-medium hover:text-[var(--kindle-ink)]'
                }`}
              >
                {tab.active && (
                  <span className="absolute top-0 inset-x-4 h-[2.5px] bg-[var(--kindle-ink)] rounded-b" />
                )}
                <Icon className="w-4 h-4" />
                <span className="whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
