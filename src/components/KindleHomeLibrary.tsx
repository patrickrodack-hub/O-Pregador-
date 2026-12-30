import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  BookMarked,
  BookOpen,
  Calendar,
  Check,
  ChevronRight,
  Database,
  FileText,
  Flame,
  GraduationCap,
  LayoutGrid,
  Library,
  List,
  MoreVertical,
  PenTool,
  ScrollText,
  Search,
  Sparkles,
  Star,
  Timer,
} from 'lucide-react';
import { LITURGY_GUIDES } from '../data/liturgies';
import {
  CommentaryEntry,
  DoctrineStudy,
  EbdLesson,
  FavoriteItem,
  HistoryEntry,
  LiturgyGuide,
  NavSection,
  SermonOutline,
} from '../types';
import { DailyPrepMessage, describeCountdown } from '../utils/agendaPrepEngine';
import { PulpitContent } from './PulpitModeView';

export type KindleLibraryFilter =
  | 'todos'
  | 'esboco'
  | 'estudo'
  | 'ebd'
  | 'liturgia'
  | 'comentario'
  | 'favoritos';

interface LibraryBookItem {
  id: string;
  kind: FavoriteItem['type'];
  title: string;
  subtitle: string;
  seriesTag: string;
  meta: string;
  minutes: number;
  updatedAt: string;
  pulpitTarget?: PulpitContent;
}

interface KindleHomeLibraryProps {
  mode: 'home' | 'library';
  onChangeMode: (mode: 'home' | 'library') => void;
  sermons: SermonOutline[];
  studies: DoctrineStudy[];
  ebdLessons: EbdLesson[];
  commentaries: CommentaryEntry[];
  favorites: FavoriteItem[];
  history: HistoryEntry[];
  dailyPrepMessages: DailyPrepMessage[];
  isFavorite: (type: FavoriteItem['type'], itemId: string) => boolean;
  onToggleFavorite: (type: FavoriteItem['type'], itemId: string) => void;
  onNavigate: (section: NavSection) => void;
  onOpenItem: (type: FavoriteItem['type'], itemId: string) => void;
  onOpenInKindleReader: (target: PulpitContent) => void;
  onOpenAgenda: () => void;
}

const COVER_VARIANTS: Record<
  FavoriteItem['type'],
  {
    bg: string;
    border: string;
    accent: string;
    label: string;
  }
> = {
  esboco: {
    bg: 'bg-[#18181A] text-[#F5F4EE]',
    border: 'border-[#2E2E32]',
    accent: 'text-[#D6D3C9]',
    label: 'ESBOÇO',
  },
  estudo: {
    bg: 'bg-[#EFECE3] text-[#111111]',
    border: 'border-[#C9C4B8]',
    accent: 'text-[#4D4A43]',
    label: 'DOUTRINA',
  },
  ebd: {
    bg: 'bg-[#262629] text-[#F5F4EE]',
    border: 'border-[#3E3E44]',
    accent: 'text-[#CFCBC0]',
    label: 'EBD · REVISTA',
  },
  liturgia: {
    bg: 'bg-[#E7E2D4] text-[#171614]',
    border: 'border-[#BEB6A4]',
    accent: 'text-[#524C40]',
    label: 'LITURGIA',
  },
  comentario: {
    bg: 'bg-[#333337] text-[#F7F6F1]',
    border: 'border-[#4D4D54]',
    accent: 'text-[#D2CFC6]',
    label: 'EXEGESE',
  },
};

function KindleBookCoverCard({
  item,
  favorited,
  compact = false,
  menuOpen,
  onToggleMenu,
  onPrimaryAction,
  onOpenFull,
  onToggleFavorite,
}: {
  item: LibraryBookItem;
  favorited: boolean;
  compact?: boolean;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onPrimaryAction: () => void;
  onOpenFull: () => void;
  onToggleFavorite: () => void;
}) {
  const variant = COVER_VARIANTS[item.kind];

  return (
    <div className={`group relative flex flex-col ${compact ? 'w-[138px] sm:w-[152px] shrink-0' : 'w-full'}`}>
      {/* Physical Kindle Book Jacket */}
      <div className="relative">
        <button
          type="button"
          onClick={onPrimaryAction}
          className={`kindle-book-cover w-full aspect-[2/3] rounded-[3px] border ${variant.bg} ${variant.border} p-3.5 pl-4 flex flex-col justify-between text-left transition-transform duration-150 group-hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2`}
          title={`Abrir "${item.title}"`}
        >
          {/* Top Series Rule */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-1">
              <span className={`text-[9px] font-mono uppercase tracking-[0.14em] font-semibold ${variant.accent}`}>
                {variant.label}
              </span>
              <span
                className="inline-flex items-center justify-center w-4 h-4 rounded-full border border-current/30 text-[9px]"
                title="Disponível 100% offline"
              >
                <Check className="w-2.5 h-2.5" />
              </span>
            </div>
            <div className="h-[1px] w-full bg-current opacity-20" />
          </div>

          {/* Center Typographic Book Title */}
          <div className="my-auto py-2 space-y-1.5">
            <h4 className="font-editorial text-[13px] sm:text-[14px] font-bold leading-[1.24] line-clamp-4">
              {item.title}
            </h4>
            <p className={`text-[10px] leading-snug line-clamp-2 ${variant.accent}`}>
              {item.subtitle}
            </p>
          </div>

          {/* Bottom Publisher Strip + Reading Progress */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-1 text-[9px] font-mono opacity-75 tabular-nums">
              <span className="truncate">{item.seriesTag}</span>
              <span>{item.minutes}m</span>
            </div>
            <div className="h-[2px] w-full bg-current/20 overflow-hidden">
              <div className="h-full bg-current opacity-75" style={{ width: favorited ? '65%' : '18%' }} />
            </div>
          </div>
        </button>

        {/* Favorite Corner Badge */}
        {favorited && (
          <span
            className="pointer-events-none absolute top-2 right-2 w-5 h-5 rounded-full bg-[var(--kindle-ink)] text-[var(--kindle-bg)] flex items-center justify-center shadow-sm"
            aria-label="Favorito"
          >
            <Star className="w-2.5 h-2.5 fill-current" />
          </span>
        )}

        {/* 3-dot Kindle Quick Action Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMenu();
          }}
          className="absolute bottom-2 right-2 w-7 h-7 rounded-full bg-[var(--kindle-surface)]/95 text-[var(--kindle-ink)] border border-[var(--kindle-border)] flex items-center justify-center opacity-90 hover:opacity-100 shadow-sm"
          aria-label={`Opções para ${item.title}`}
        >
          <MoreVertical className="w-3.5 h-3.5" />
        </button>

        {/* Kindle Quick Action Popover */}
        {menuOpen && (
          <div
            className="absolute right-1 bottom-10 z-30 w-44 rounded-lg border border-[var(--kindle-border-strong)] bg-[var(--kindle-surface)] text-[var(--kindle-ink)] shadow-lg py-1 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            {item.pulpitTarget && (
              <button
                type="button"
                onClick={() => {
                  onPrimaryAction();
                  onToggleMenu();
                }}
                className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-[var(--kindle-surface-alt)] font-medium"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>Ler no Kindle</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onOpenFull();
                onToggleMenu();
              }}
              className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-[var(--kindle-surface-alt)]"
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span>Abrir página completa</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onToggleFavorite();
                onToggleMenu();
              }}
              className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-[var(--kindle-surface-alt)]"
            >
              <Star className={`w-3.5 h-3.5 shrink-0 ${favorited ? 'fill-current' : ''}`} />
              <span>{favorited ? 'Remover favorito' : 'Salvar favorito'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Caption Under Jacket (Classic Kindle Library Style) */}
      <button
        type="button"
        onClick={onOpenFull}
        className="mt-2 text-left space-y-0.5 focus-visible:outline-none"
      >
        <p className="text-xs font-semibold leading-snug text-[var(--kindle-ink)] line-clamp-2 group-hover:underline">
          {item.title}
        </p>
        <p className="text-[11px] text-[var(--kindle-ink-muted)] truncate">{item.meta}</p>
      </button>
    </div>
  );
}

export const KindleHomeLibrary: React.FC<KindleHomeLibraryProps> = ({
  mode,
  onChangeMode,
  sermons,
  studies,
  ebdLessons,
  commentaries,
  favorites,
  history,
  dailyPrepMessages,
  isFavorite,
  onToggleFavorite,
  onNavigate,
  onOpenItem,
  onOpenInKindleReader,
  onOpenAgenda,
}) => {
  const [libraryFilter, setLibraryFilter] = useState<KindleLibraryFilter>('todos');
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'type'>('recent');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);

  const allBooks = useMemo<LibraryBookItem[]>(() => {
    const items: LibraryBookItem[] = [];

    for (const s of sermons) {
      items.push({
        id: s.id,
        kind: 'esboco',
        title: s.title,
        subtitle: s.baseText,
        seriesTag: s.theme,
        meta: `Esboço · ${s.baseText}`,
        minutes: s.estimatedMinutes,
        updatedAt: s.updatedAt,
        pulpitTarget: { kind: 'esboco', data: s },
      });
    }

    for (const st of studies) {
      items.push({
        id: st.id,
        kind: 'estudo',
        title: st.title,
        subtitle: st.goldenTextRef,
        seriesTag: st.category,
        meta: `Doutrina · ${st.category}`,
        minutes: st.estimatedReadMinutes,
        updatedAt: st.updatedAt,
        pulpitTarget: { kind: 'estudo', data: st },
      });
    }

    for (const l of ebdLessons) {
      items.push({
        id: l.id,
        kind: 'ebd',
        title: `Lição ${l.lessonNumber}: ${l.title}`,
        subtitle: l.goldenTextRef,
        seriesTag: l.classLevel,
        meta: `EBD · ${l.classLevel}`,
        minutes: l.durationMinutes,
        updatedAt: l.updatedAt,
        pulpitTarget: { kind: 'ebd', data: l },
      });
    }

    for (const lit of LITURGY_GUIDES) {
      items.push({
        id: lit.id,
        kind: 'liturgia',
        title: lit.title,
        subtitle: lit.subtitle,
        seriesTag: lit.category,
        meta: `Liturgia · ${lit.category}`,
        minutes: lit.estimatedMinutes,
        updatedAt: '2025-01-01',
        pulpitTarget: { kind: 'liturgia', data: lit as LiturgyGuide },
      });
    }

    for (const c of commentaries) {
      items.push({
        id: c.id,
        kind: 'comentario',
        title: c.title,
        subtitle: c.passage,
        seriesTag: c.book,
        meta: `Comentário · ${c.passage}`,
        minutes: 10,
        updatedAt: '2025-01-01',
      });
    }

    return items;
  }, [sermons, studies, ebdLessons, commentaries]);

  const historyRank = useMemo(() => {
    const map = new Map<string, number>();
    history.forEach((h, idx) => {
      map.set(`${h.type}:${h.itemId}`, idx);
    });
    return map;
  }, [history]);

  // Featured "Continuar Lendo" book
  const continueReadingBook = useMemo<LibraryBookItem | null>(() => {
    for (const h of history) {
      const found = allBooks.find((b) => b.kind === h.type && b.id === h.itemId);
      if (found) return found;
    }
    return allBooks[0] ?? null;
  }, [history, allBooks]);

  // Filtered & sorted library books
  const filteredLibraryBooks = useMemo(() => {
    const base = allBooks.filter((b) => {
      if (libraryFilter === 'todos') return true;
      if (libraryFilter === 'favoritos') return isFavorite(b.kind, b.id);
      return b.kind === libraryFilter;
    });

    return [...base].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title, 'pt-BR');
      if (sortBy === 'type') return a.kind.localeCompare(b.kind) || a.title.localeCompare(b.title, 'pt-BR');
      // recent: prioritize history, then updatedAt
      const ra = historyRank.get(`${a.kind}:${a.id}`);
      const rb = historyRank.get(`${b.kind}:${b.id}`);
      if (ra !== undefined && rb !== undefined) return ra - rb;
      if (ra !== undefined) return -1;
      if (rb !== undefined) return 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [allBooks, libraryFilter, sortBy, isFavorite, historyRank]);

  const handlePrimaryBookClick = (book: LibraryBookItem) => {
    if (book.pulpitTarget) {
      onOpenInKindleReader(book.pulpitTarget);
    } else {
      onOpenItem(book.kind, book.id);
    }
  };

  // Shelves for Home view
  const recentShelf = useMemo(() => {
    const sorted = [...allBooks].sort((a, b) => {
      const ra = historyRank.get(`${a.kind}:${a.id}`);
      const rb = historyRank.get(`${b.kind}:${b.id}`);
      if (ra !== undefined && rb !== undefined) return ra - rb;
      if (ra !== undefined) return -1;
      if (rb !== undefined) return 1;
      return 0;
    });
    return sorted.slice(0, 10);
  }, [allBooks, historyRank]);

  const doctrineShelf = useMemo(
    () => allBooks.filter((b) => b.kind === 'estudo').slice(0, 8),
    [allBooks]
  );

  const ebdShelf = useMemo(
    () => allBooks.filter((b) => b.kind === 'ebd').slice(0, 8),
    [allBooks]
  );

  const quickTools: {
    id: NavSection;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'oficina', label: 'Oficina do Pregador', desc: 'Editor estilo Word + IA', icon: PenTool },
    { id: 'gerador', label: 'Gerar Ministração', desc: 'Esboço, Estudo ou EBD', icon: Sparkles },
    { id: 'pesquisa', label: 'Bíblia Offline', desc: 'Leitura e concordância', icon: Search },
    { id: 'area-pessoal', label: 'Agenda Ministerial', desc: 'Eventos e avisos diários', icon: Calendar },
    { id: 'cronometro', label: 'Cronômetro', desc: 'Tempo no púlpito', icon: Timer },
    { id: 'base-offline', label: 'Base Offline & PDF', desc: 'Importar módulos PDF', icon: Database },
  ];

  // ===================== LIBRARY VIEW =====================
  if (mode === 'library') {
    const filters: { id: KindleLibraryFilter; label: string; count: number }[] = [
      { id: 'todos', label: 'Todos', count: allBooks.length },
      { id: 'esboco', label: 'Esboços', count: sermons.length },
      { id: 'estudo', label: 'Doutrina', count: studies.length },
      { id: 'ebd', label: 'EBD', count: ebdLessons.length },
      { id: 'liturgia', label: 'Liturgias', count: LITURGY_GUIDES.length },
      { id: 'comentario', label: 'Comentários', count: commentaries.length },
      { id: 'favoritos', label: 'Favoritos', count: favorites.length },
    ];

    return (
      <div className="space-y-6" onClick={() => setOpenMenuKey(null)}>
        {/* Library Header Strip */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--kindle-border)] pb-4">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--kindle-ink-muted)]">
              Biblioteca Kindle · 100% Offline
            </p>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[var(--kindle-ink)] mt-0.5">
              Sua Biblioteca ({filteredLibraryBooks.length})
            </h1>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'title' | 'type')}
              aria-label="Ordenar biblioteca"
              className="rounded-md border border-[var(--kindle-border-strong)] bg-[var(--kindle-surface)] text-[var(--kindle-ink)] px-2.5 py-1.5 text-xs font-medium"
            >
              <option value="recent">Ordenar: Recentes</option>
              <option value="title">Ordenar: Título (A–Z)</option>
              <option value="type">Ordenar: Tipo</option>
            </select>

            <div className="inline-flex rounded-md border border-[var(--kindle-border-strong)] bg-[var(--kindle-surface)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[var(--kindle-ink)] text-[var(--kindle-bg)]'
                    : 'text-[var(--kindle-ink-soft)] hover:text-[var(--kindle-ink)]'
                }`}
                aria-label="Visualização em grade"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Grade</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewMode === 'list'
                    ? 'bg-[var(--kindle-ink)] text-[var(--kindle-bg)]'
                    : 'text-[var(--kindle-ink-soft)] hover:text-[var(--kindle-ink)]'
                }`}
                aria-label="Visualização em lista"
              >
                <List className="w-3.5 h-3.5" />
                <span>Lista</span>
              </button>
            </div>
          </div>
        </div>

        {/* Kindle Monochrome Filter Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {filters.map((f) => {
            const active = libraryFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setLibraryFilter(f.id)}
                className={`rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                  active
                    ? 'bg-[var(--kindle-ink)] text-[var(--kindle-bg)] border-[var(--kindle-ink)]'
                    : 'bg-[var(--kindle-surface)] text-[var(--kindle-ink-soft)] border-[var(--kindle-border)] hover:border-[var(--kindle-border-strong)]'
                }`}
              >
                {f.label} <span className="opacity-70">({f.count})</span>
              </button>
            );
          })}
        </div>

        {filteredLibraryBooks.length === 0 ? (
          <div className="rounded-lg border border-[var(--kindle-border)] bg-[var(--kindle-surface)] p-10 text-center space-y-2">
            <BookOpen className="w-6 h-6 mx-auto text-[var(--kindle-ink-muted)]" />
            <p className="font-editorial text-base font-semibold text-[var(--kindle-ink)]">
              Nenhum volume encontrado neste filtro.
            </p>
            <p className="text-xs text-[var(--kindle-ink-muted)]">
              Adicione favoritos ou gere novos esboços, estudos e lições na Oficina do Pregador.
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-5 gap-y-7">
            {filteredLibraryBooks.map((book) => {
              const key = `${book.kind}:${book.id}`;
              return (
                <KindleBookCoverCard
                  key={key}
                  item={book}
                  favorited={isFavorite(book.kind, book.id)}
                  menuOpen={openMenuKey === key}
                  onToggleMenu={() => setOpenMenuKey((curr) => (curr === key ? null : key))}
                  onPrimaryAction={() => handlePrimaryBookClick(book)}
                  onOpenFull={() => onOpenItem(book.kind, book.id)}
                  onToggleFavorite={() => onToggleFavorite(book.kind, book.id)}
                />
              );
            })}
          </div>
        ) : (
          <div className="divide-y divide-[var(--kindle-border)] border-y border-[var(--kindle-border)]">
            {filteredLibraryBooks.map((book) => {
              const key = `${book.kind}:${book.id}`;
              const fav = isFavorite(book.kind, book.id);
              const variant = COVER_VARIANTS[book.kind];
              return (
                <div
                  key={key}
                  className="py-3.5 flex items-center justify-between gap-4 hover:bg-[var(--kindle-surface)]/70 px-2 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => handlePrimaryBookClick(book)}
                    className="flex items-center gap-3.5 min-w-0 flex-1 text-left"
                  >
                    <div
                      className={`kindle-book-cover w-10 h-14 rounded-[2px] border shrink-0 p-1 flex flex-col justify-between ${variant.bg} ${variant.border}`}
                    >
                      <span className="text-[6px] font-mono uppercase opacity-75 truncate">
                        {variant.label}
                      </span>
                      <span className="text-[7px] font-editorial font-bold leading-tight line-clamp-2">
                        {book.title}
                      </span>
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-editorial text-sm sm:text-base font-bold text-[var(--kindle-ink)] truncate">
                        {book.title}
                      </p>
                      <p className="text-xs text-[var(--kindle-ink-muted)] truncate">
                        {book.meta} · <span className="tabular-nums">{book.minutes} min</span> · ✓ Baixado
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(book.kind, book.id)}
                      className="p-2 rounded-md text-[var(--kindle-ink-muted)] hover:text-[var(--kindle-ink)]"
                      aria-label={fav ? 'Remover favorito' : 'Favoritar'}
                    >
                      <Star className={`w-4 h-4 ${fav ? 'fill-current text-[var(--kindle-ink)]' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenItem(book.kind, book.id)}
                      className="rounded-md border border-[var(--kindle-border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--kindle-ink)] hover:bg-[var(--kindle-surface-alt)] whitespace-nowrap"
                    >
                      Abrir
                    </button>
                    {book.pulpitTarget && (
                      <button
                        type="button"
                        onClick={() => handlePrimaryBookClick(book)}
                        className="rounded-md bg-[var(--kindle-ink)] text-[var(--kindle-bg)] px-2.5 py-1.5 text-xs font-semibold hover:opacity-90 whitespace-nowrap"
                      >
                        Ler
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ===================== KINDLE HOME VIEW =====================
  return (
    <div className="space-y-8" onClick={() => setOpenMenuKey(null)}>
      {/* 1. Active Daily Agenda Connection Card (Crisp E-Ink Strip) */}
      {dailyPrepMessages.length > 0 && (
        <section className="rounded-lg border border-[var(--kindle-border-strong)] bg-[var(--kindle-surface)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <BellRing className="w-4 h-4 mt-0.5 shrink-0 text-[var(--kindle-ink)]" />
            <div className="min-w-0 space-y-0.5">
              <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--kindle-ink-muted)]">
                Agenda Ministerial · {describeCountdown(dailyPrepMessages[0].daysRemaining)} · {dailyPrepMessages[0].focusLabel}
              </p>
              <p className="font-editorial text-sm sm:text-base font-bold text-[var(--kindle-ink)] truncate">
                {dailyPrepMessages[0].headline}
              </p>
              <p className="text-xs text-[var(--kindle-ink-muted)] truncate">
                {dailyPrepMessages[0].eventName} — {dailyPrepMessages[0].churchName}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAgenda}
              className="rounded-md bg-[var(--kindle-ink)] text-[var(--kindle-bg)] px-3 py-1.5 text-xs font-semibold hover:opacity-90 whitespace-nowrap"
            >
              Ver na Agenda
            </button>
            {dailyPrepMessages[0].attachedSermonId && (
              <button
                type="button"
                onClick={() => onOpenItem('esboco', dailyPrepMessages[0].attachedSermonId!)}
                className="rounded-md border border-[var(--kindle-border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--kindle-ink)] hover:bg-[var(--kindle-surface-alt)] whitespace-nowrap"
              >
                Abrir Ministração
              </button>
            )}
          </div>
        </section>
      )}

      {/* 2. Signature Kindle "Continuar Lendo" Card */}
      {continueReadingBook && (
        <section aria-labelledby="kindle-continue-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="kindle-continue-heading"
              className="text-xs font-mono uppercase tracking-[0.14em] text-[var(--kindle-ink-muted)] font-semibold"
            >
              Continuar Lendo
            </h2>
            <button
              type="button"
              onClick={() => onChangeMode('library')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--kindle-ink)] hover:underline whitespace-nowrap"
            >
              <span>Toda a biblioteca ({allBooks.length})</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-lg border border-[var(--kindle-border-strong)] bg-[var(--kindle-surface)] p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-5">
            {/* Cover Preview */}
            <button
              type="button"
              onClick={() => handlePrimaryBookClick(continueReadingBook)}
              className={`kindle-book-cover w-24 sm:w-28 aspect-[2/3] rounded-[3px] border shrink-0 p-3 pl-3.5 flex flex-col justify-between text-left ${
                COVER_VARIANTS[continueReadingBook.kind].bg
              } ${COVER_VARIANTS[continueReadingBook.kind].border}`}
            >
              <span className="text-[8px] font-mono uppercase tracking-[0.12em] opacity-75">
                {COVER_VARIANTS[continueReadingBook.kind].label}
              </span>
              <span className="font-editorial text-xs font-bold leading-snug line-clamp-4">
                {continueReadingBook.title}
              </span>
              <span className="text-[8px] font-mono opacity-70 truncate">
                {continueReadingBook.subtitle}
              </span>
            </button>

            {/* Book Details & Kindle Read CTA */}
            <div className="flex-1 min-w-0 space-y-3">
              <div className="space-y-1">
                <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--kindle-ink-muted)]">
                  {continueReadingBook.meta} · ✓ Baixado offline
                </p>
                <h1 className="font-editorial text-xl sm:text-2xl font-bold text-[var(--kindle-ink)] leading-snug">
                  {continueReadingBook.title}
                </h1>
                <p className="text-xs text-[var(--kindle-ink-muted)] tabular-nums">
                  Leitura estimada: {continueReadingBook.minutes} min · Posição inicial salva no dispositivo
                </p>
              </div>

              <div className="h-[3px] w-full max-w-sm bg-[var(--kindle-border)] overflow-hidden rounded-full">
                <div className="h-full bg-[var(--kindle-ink)] w-1/4" />
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handlePrimaryBookClick(continueReadingBook)}
                  className="inline-flex items-center gap-2 rounded-md bg-[var(--kindle-ink)] text-[var(--kindle-bg)] px-4 py-2 text-xs sm:text-sm font-semibold hover:opacity-90 whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Ler no Kindle</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenItem(continueReadingBook.kind, continueReadingBook.id)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--kindle-border-strong)] bg-transparent text-[var(--kindle-ink)] px-3.5 py-2 text-xs sm:text-sm font-medium hover:bg-[var(--kindle-surface-alt)] whitespace-nowrap"
                >
                  <span>Abrir ficha completa</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. Shelf: "Da sua Biblioteca" */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b border-[var(--kindle-border)] pb-2">
          <h2 className="font-editorial text-lg font-bold text-[var(--kindle-ink)]">
            Da sua Biblioteca
          </h2>
          <button
            type="button"
            onClick={() => onChangeMode('library')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--kindle-ink)] hover:underline whitespace-nowrap"
          >
            <span>Ver tudo</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-3 pt-1">
          {recentShelf.map((book) => {
            const key = `recent:${book.kind}:${book.id}`;
            return (
              <KindleBookCoverCard
                key={key}
                item={book}
                compact
                favorited={isFavorite(book.kind, book.id)}
                menuOpen={openMenuKey === key}
                onToggleMenu={() => setOpenMenuKey((curr) => (curr === key ? null : key))}
                onPrimaryAction={() => handlePrimaryBookClick(book)}
                onOpenFull={() => onOpenItem(book.kind, book.id)}
                onToggleFavorite={() => onToggleFavorite(book.kind, book.id)}
              />
            );
          })}
        </div>
      </section>

      {/* 4. Ministerial Quick Tools Grid (Kindle Monochrome Tiles) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b border-[var(--kindle-border)] pb-2">
          <h2 className="font-editorial text-lg font-bold text-[var(--kindle-ink)]">
            Ferramentas do Pregador
          </h2>
          <span className="text-[11px] font-mono text-[var(--kindle-ink-muted)]">
            Acesso direto
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.id)}
                className="rounded-lg border border-[var(--kindle-border)] bg-[var(--kindle-surface)] hover:border-[var(--kindle-border-strong)] p-3.5 text-left flex items-start gap-3 transition-colors"
              >
                <div className="w-8 h-8 rounded-md border border-[var(--kindle-border)] bg-[var(--kindle-surface-alt)] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-[var(--kindle-ink)]" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-[var(--kindle-ink)] truncate">
                    {tool.label}
                  </p>
                  <p className="text-[11px] text-[var(--kindle-ink-muted)] truncate mt-0.5">
                    {tool.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Shelf: "Estudos Doutrinários" */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b border-[var(--kindle-border)] pb-2">
          <div className="flex items-center gap-2">
            <Library className="w-4 h-4 text-[var(--kindle-ink)]" />
            <h2 className="font-editorial text-lg font-bold text-[var(--kindle-ink)]">
              Estudos Doutrinários
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('estudos')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--kindle-ink)] hover:underline whitespace-nowrap"
          >
            <span>Abrir módulo ({studies.length})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-3 pt-1">
          {doctrineShelf.map((book) => {
            const key = `doc:${book.kind}:${book.id}`;
            return (
              <KindleBookCoverCard
                key={key}
                item={book}
                compact
                favorited={isFavorite(book.kind, book.id)}
                menuOpen={openMenuKey === key}
                onToggleMenu={() => setOpenMenuKey((curr) => (curr === key ? null : key))}
                onPrimaryAction={() => handlePrimaryBookClick(book)}
                onOpenFull={() => onOpenItem(book.kind, book.id)}
                onToggleFavorite={() => onToggleFavorite(book.kind, book.id)}
              />
            );
          })}
        </div>
      </section>

      {/* 6. Shelf: "Revistas da Escola Bíblica (EBD)" */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b border-[var(--kindle-border)] pb-2">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-[var(--kindle-ink)]" />
            <h2 className="font-editorial text-lg font-bold text-[var(--kindle-ink)]">
              Revistas da EBD
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('ebd')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--kindle-ink)] hover:underline whitespace-nowrap"
          >
            <span>Abrir módulo ({ebdLessons.length})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex gap-4 overflow-x-auto pb-3 pt-1">
          {ebdShelf.map((book) => {
            const key = `ebd:${book.kind}:${book.id}`;
            return (
              <KindleBookCoverCard
                key={key}
                item={book}
                compact
                favorited={isFavorite(book.kind, book.id)}
                menuOpen={openMenuKey === key}
                onToggleMenu={() => setOpenMenuKey((curr) => (curr === key ? null : key))}
                onPrimaryAction={() => handlePrimaryBookClick(book)}
                onOpenFull={() => onOpenItem(book.kind, book.id)}
                onToggleFavorite={() => onToggleFavorite(book.kind, book.id)}
              />
            );
          })}
        </div>
      </section>

      {/* 7. Compact Collections Links (Esboços, Liturgias, Comentários) */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
        <button
          type="button"
          onClick={() => onNavigate('esbocos')}
          className="rounded-lg border border-[var(--kindle-border)] bg-[var(--kindle-surface)] p-3.5 flex items-center justify-between hover:border-[var(--kindle-border-strong)]"
        >
          <span className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[var(--kindle-ink)]">
            <ScrollText className="w-4 h-4" />
            Esboços ({sermons.length})
          </span>
          <ChevronRight className="w-4 h-4 text-[var(--kindle-ink-muted)]" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('liturgias')}
          className="rounded-lg border border-[var(--kindle-border)] bg-[var(--kindle-surface)] p-3.5 flex items-center justify-between hover:border-[var(--kindle-border-strong)]"
        >
          <span className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[var(--kindle-ink)]">
            <Flame className="w-4 h-4" />
            Liturgias ({LITURGY_GUIDES.length})
          </span>
          <ChevronRight className="w-4 h-4 text-[var(--kindle-ink-muted)]" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('comentarios')}
          className="rounded-lg border border-[var(--kindle-border)] bg-[var(--kindle-surface)] p-3.5 flex items-center justify-between hover:border-[var(--kindle-border-strong)]"
        >
          <span className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[var(--kindle-ink)]">
            <BookMarked className="w-4 h-4" />
            Comentários ({commentaries.length})
          </span>
          <ChevronRight className="w-4 h-4 text-[var(--kindle-ink-muted)]" />
        </button>
      </section>
    </div>
  );
};
