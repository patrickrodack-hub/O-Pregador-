import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  FileText,
  Flame,
  GraduationCap,
  Highlighter,
  Library,
  Search,
  X,
} from 'lucide-react';
import { LITURGY_GUIDES } from '../data/liturgies';
import {
  DoctrineStudy,
  EbdLesson,
  FavoriteItem,
  MinisterialAppointment,
  PersonalNote,
  SermonOutline,
  TextHighlight,
} from '../types';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  sermons: SermonOutline[];
  studies: DoctrineStudy[];
  ebdLessons: EbdLesson[];
  appointments: MinisterialAppointment[];
  notes: PersonalNote[];
  highlights: TextHighlight[];
  onOpenItem: (type: FavoriteItem['type'], itemId: string) => void;
  onOpenAgenda: () => void;
  onOpenNotes: () => void;
}

type SearchCategoryFilter =
  | 'todos'
  | 'esboco'
  | 'estudo'
  | 'ebd'
  | 'agenda'
  | 'nota'
  | 'destaque'
  | 'liturgia';

interface UnifiedSearchResult {
  id: string;
  category: Exclude<SearchCategoryFilter, 'todos'>;
  categoryLabel: string;
  title: string;
  subtitle: string;
  snippet: string;
  onSelect: () => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  sermons,
  studies,
  ebdLessons,
  appointments,
  notes,
  highlights,
  onOpenItem,
  onOpenAgenda,
  onOpenNotes,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchCategoryFilter>('todos');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
      setFilter('todos');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const allResults = useMemo<UnifiedSearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const results: UnifiedSearchResult[] = [];

    // 1. Esboços
    for (const s of sermons) {
      const hay = `${s.title} ${s.theme} ${s.baseText} ${s.keyVerse} ${s.introduction} ${s.conclusion}`.toLowerCase();
      if (!q || hay.includes(q)) {
        results.push({
          id: `esboco-${s.id}`,
          category: 'esboco',
          categoryLabel: 'Esboço',
          title: s.title,
          subtitle: `${s.theme} · ${s.baseText} · ${s.estimatedMinutes} min`,
          snippet: s.keyVerse || s.introduction,
          onSelect: () => {
            onClose();
            onOpenItem('esboco', s.id);
          },
        });
      }
    }

    // 2. Estudos Doutrinários
    for (const st of studies) {
      const hay = `${st.title} ${st.category} ${st.goldenTextRef} ${st.goldenText} ${st.objective}`.toLowerCase();
      if (!q || hay.includes(q)) {
        results.push({
          id: `estudo-${st.id}`,
          category: 'estudo',
          categoryLabel: 'Estudo Doutrinário',
          title: st.title,
          subtitle: `${st.category} · ${st.goldenTextRef}`,
          snippet: st.objective || st.goldenText,
          onSelect: () => {
            onClose();
            onOpenItem('estudo', st.id);
          },
        });
      }
    }

    // 3. EBD
    for (const l of ebdLessons) {
      const hay = `${l.title} ${l.classLevel} ${l.goldenTextRef} ${l.goldenText} ${l.practicalTruth}`.toLowerCase();
      if (!q || hay.includes(q)) {
        results.push({
          id: `ebd-${l.id}`,
          category: 'ebd',
          categoryLabel: 'Escola Bíblica (EBD)',
          title: `Lição ${l.lessonNumber}: ${l.title}`,
          subtitle: `Classe ${l.classLevel} · ${l.goldenTextRef}`,
          snippet: l.practicalTruth,
          onSelect: () => {
            onClose();
            onOpenItem('ebd', l.id);
          },
        });
      }
    }

    // 4. Agenda Ministerial
    for (const a of appointments) {
      const hay = `${a.eventName} ${a.eventTheme} ${a.churchName} ${a.seniorPastorName} ${a.ministryLeaderName} ${a.date} ${a.observations}`.toLowerCase();
      if (!q || hay.includes(q)) {
        results.push({
          id: `agenda-${a.id}`,
          category: 'agenda',
          categoryLabel: 'Agenda Ministerial',
          title: `${a.eventName} — ${a.churchName}`,
          subtitle: `${a.date.split('-').reverse().join('/')} às ${a.time} · Status: ${a.status.toUpperCase()}`,
          snippet: `Tema: ${a.eventTheme}${a.seniorPastorName ? ` · Pr.: ${a.seniorPastorName}` : ''}`,
          onSelect: () => {
            onClose();
            onOpenAgenda();
          },
        });
      }
    }

    // 5. Anotações Pessoais
    for (const n of notes) {
      const hay = `${n.title} ${n.category} ${n.content} ${n.linkedItemTitle || ''}`.toLowerCase();
      if (!q || hay.includes(q)) {
        results.push({
          id: `nota-${n.id}`,
          category: 'nota',
          categoryLabel: 'Anotação Pessoal',
          title: n.title,
          subtitle: `${n.category} · ${n.updatedAt}`,
          snippet: n.content,
          onSelect: () => {
            onClose();
            if (n.linkedItemType && n.linkedItemId) {
              onOpenItem(n.linkedItemType, n.linkedItemId);
            } else {
              onOpenNotes();
            }
          },
        });
      }
    }

    // 6. Destaques (Marca-Texto)
    for (const h of highlights) {
      const hay = `${h.quote} ${h.note || ''} ${h.docTitle}`.toLowerCase();
      if (!q || hay.includes(q)) {
        const [docType, docId] = h.docKey.split(':');
        results.push({
          id: `destaque-${h.id}`,
          category: 'destaque',
          categoryLabel: 'Marca-Texto',
          title: `“${h.quote.slice(0, 80)}${h.quote.length > 80 ? '...' : ''}”`,
          subtitle: `Em: ${h.docTitle}`,
          snippet: h.note ? `Nota: ${h.note}` : 'Trecho grifado no acervo',
          onSelect: () => {
            onClose();
            if (
              docId &&
              (docType === 'esboco' ||
                docType === 'estudo' ||
                docType === 'ebd' ||
                docType === 'liturgia' ||
                docType === 'comentario')
            ) {
              onOpenItem(docType, docId);
            }
          },
        });
      }
    }

    // 7. Liturgias
    for (const lit of LITURGY_GUIDES) {
      const hay = `${lit.title} ${lit.category} ${lit.subtitle}`.toLowerCase();
      if (!q || hay.includes(q)) {
        results.push({
          id: `liturgia-${lit.id}`,
          category: 'liturgia',
          categoryLabel: 'Liturgia',
          title: lit.title,
          subtitle: `${lit.category} · ${lit.estimatedMinutes} min`,
          snippet: lit.subtitle,
          onSelect: () => {
            onClose();
            onOpenItem('liturgia', lit.id);
          },
        });
      }
    }

    return results;
  }, [query, sermons, studies, ebdLessons, appointments, notes, highlights, onClose, onOpenItem, onOpenAgenda, onOpenNotes]);

  const filteredResults = useMemo(() => {
    const list = filter === 'todos' ? allResults : allResults.filter((r) => r.category === filter);
    return list.slice(0, 40);
  }, [allResults, filter]);

  if (!isOpen) return null;

  const getCategoryIcon = (cat: UnifiedSearchResult['category']) => {
    switch (cat) {
      case 'esboco':
        return <BookOpen className="w-4 h-4 text-[#1E3A5F] dark:text-[#D4A359]" />;
      case 'estudo':
        return <Library className="w-4 h-4 text-[#1E3A5F] dark:text-[#D4A359]" />;
      case 'ebd':
        return <GraduationCap className="w-4 h-4 text-[#1E3A5F] dark:text-[#D4A359]" />;
      case 'agenda':
        return <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      case 'nota':
        return <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      case 'destaque':
        return <Highlighter className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />;
      case 'liturgia':
        return <Flame className="w-4 h-4 text-orange-600 dark:text-orange-400" />;
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-black/60 backdrop-blur-xs p-4 pt-12 sm:pt-20"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Busca Global Unificada"
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="p-4 border-b border-stone-200 dark:border-stone-800 flex items-center gap-3">
          <Search className="w-5 h-5 text-[#1E3A5F] dark:text-[#D4A359] shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busca Geral (Ctrl+K): esboços, estudos, EBD, agenda, notas, grifos ou liturgias..."
            className="flex-1 bg-transparent text-sm sm:text-base text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
            aria-label="Fechar busca global"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="px-4 py-2.5 border-b border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#14171C] flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              { id: 'todos', label: 'Tudo' },
              { id: 'esboco', label: 'Esboços' },
              { id: 'estudo', label: 'Estudos' },
              { id: 'ebd', label: 'EBD' },
              { id: 'agenda', label: 'Agenda' },
              { id: 'nota', label: 'Notas' },
              { id: 'destaque', label: 'Marca-Texto' },
              { id: 'liturgia', label: 'Liturgias' },
            ] as { id: SearchCategoryFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#1E3A5F] dark:bg-[#D4A359] text-white dark:text-[#121417]'
                  : 'text-stone-600 dark:text-stone-400 hover:bg-stone-200/70 dark:hover:bg-stone-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto divide-y divide-stone-100 dark:divide-stone-800/80">
          {filteredResults.length === 0 ? (
            <div className="p-10 text-center text-sm text-stone-500 dark:text-stone-400">
              Nenhum resultado encontrado em seu acervo para &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filteredResults.map((res) => (
              <button
                key={res.id}
                type="button"
                onClick={res.onSelect}
                className="w-full text-left px-5 py-3.5 hover:bg-stone-50 dark:hover:bg-stone-800/50 transition-colors flex items-start gap-3.5"
              >
                <div className="mt-0.5 p-2 rounded-lg bg-stone-100 dark:bg-stone-800 shrink-0">
                  {getCategoryIcon(res.category)}
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                    <span className="font-bold uppercase tracking-wider text-[#1E3A5F] dark:text-[#D4A359]">
                      {res.categoryLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{res.subtitle}</span>
                  </div>
                  <div className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                    {res.title}
                  </div>
                  {res.snippet && (
                    <div className="text-xs text-stone-600 dark:text-stone-400 line-clamp-1">
                      {res.snippet}
                    </div>
                  )}
                </div>
              </button>
            ))
          )}
        </div>

        {/* Footer Info */}
        <div className="px-4 py-2.5 border-t border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-[#14171C] flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
          <span>
            Atalho rápido: <kbd className="px-1.5 py-0.5 rounded bg-stone-200 dark:bg-stone-800 font-mono">Ctrl + K</kbd>
          </span>
          <span>{allResults.length} itens indexados no seu acervo</span>
        </div>
      </div>
    </div>
  );
};
