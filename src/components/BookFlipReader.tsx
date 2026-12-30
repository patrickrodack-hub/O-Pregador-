import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Music } from 'lucide-react';
import { useHighlighter } from './HighlighterContext';
import { RichBiblicalText, VerseRefButton, VerseRefList } from './VerseRefButton';
import { getHymnById } from '../data/hymns';

export type BookReaderTheme = 'paper' | 'sepia' | 'dark';
export type BookFontScale = 1 | 2 | 3 | 4;
export type BookViewMode = 'book' | 'single-page';

export type A4MarginPreset = 'narrow' | 'standard' | 'wide';
export type A4NumberingStyle = 'roman' | 'numeric' | 'bullets';
export type A4LineDensity = 'compact' | 'standard' | 'pulpit';
export type A4ViewportFit = 'full' | 'fit';

export interface A4OutlinePageConfig {
  viewportFit: A4ViewportFit;
  margins: A4MarginPreset;
  numberingStyle: A4NumberingStyle;
  lineDensity: A4LineDensity;
  showMinisterialHeader: boolean;
  showBaseTextBox: boolean;
  showOutlineIndex: boolean;
  showReferences: boolean;
  showPulpitGuideLines: boolean;
  showFooterMeta: boolean;
}

export const DEFAULT_A4_OUTLINE_CONFIG: A4OutlinePageConfig = {
  viewportFit: 'full',
  margins: 'standard',
  numberingStyle: 'roman',
  lineDensity: 'standard',
  showMinisterialHeader: true,
  showBaseTextBox: true,
  showOutlineIndex: true,
  showReferences: true,
  showPulpitGuideLines: false,
  showFooterMeta: true,
};

export interface BookPreacherMeta {
  displayName?: string;
  churchName?: string;
  ministryRole?: string;
  dateLabel?: string;
}

export interface BookSectionInput {
  id: string;
  label: string;
  title: string;
  body?: string;
  bullets?: string[];
  verses?: string[];
  hymnIds?: string[];
  emphasis?: boolean;
}

export interface BookReaderDocument {
  id: string;
  kicker: string;
  title: string;
  baseRef?: string;
  estimatedMinutes: number;
  keyVerse?: { text: string; ref: string };
  supportNote?: string;
  allReferences: string[];
  sections: BookSectionInput[];
}

interface BookPageItem {
  pageNumber: number;
  sectionIndex: number;
  sectionId: string;
  sectionLabel: string;
  isCover?: boolean;
  isColophon?: boolean;
  heading?: string;
  continuation?: boolean;
  paragraphs: string[];
  bullets?: string[];
  verses?: string[];
  hymnIds?: string[];
  keyVerse?: { text: string; ref: string };
  baseRef?: string;
  kicker?: string;
  docTitle?: string;
  estimatedMinutes?: number;
  supportNote?: string;
  emphasis?: boolean;
}

interface BookFlipReaderProps {
  doc: BookReaderDocument;
  theme: BookReaderTheme;
  fontScale: BookFontScale;
  viewMode?: BookViewMode;
  a4Config?: A4OutlinePageConfig;
  preacherMeta?: BookPreacherMeta;
  onOpenVerse: (reference: string) => void;
  onOpenHymn?: (hymnId: string) => void;
  onActiveSectionChange?: (sectionIndex: number) => void;
  requestedSectionJump?: { index: number; nonce: number } | null;
  completedSections?: Record<string, boolean>;
  onToggleSectionCompleted?: (sectionId: string) => void;
}

const FONT_CHAR_BUDGET: Record<BookFontScale, number> = {
  1: 920,
  2: 740,
  3: 580,
  4: 440,
};

// Calibrated to real A4 210x297mm portrait sheet capacity
const A4_CHAR_BUDGET: Record<BookFontScale, number> = {
  1: 2150,
  2: 1680,
  3: 1280,
  4: 940,
};

const PAGE_TYPOGRAPHY: Record<
  BookFontScale,
  {
    coverTitle: string;
    heading: string;
    quote: string;
    body: string;
    bullet: string;
    meta: string;
  }
> = {
  1: {
    coverTitle: 'text-2xl sm:text-[1.75rem] leading-[1.2]',
    heading: 'text-lg sm:text-xl leading-snug',
    quote: 'text-base sm:text-[1.06rem] leading-[1.58]',
    body: 'text-[0.98rem] sm:text-[1.04rem] leading-[1.74]',
    bullet: 'text-[0.94rem] sm:text-[0.99rem] leading-[1.64]',
    meta: 'text-xs',
  },
  2: {
    coverTitle: 'text-2xl sm:text-[2rem] leading-[1.18]',
    heading: 'text-xl sm:text-[1.35rem] leading-snug',
    quote: 'text-lg sm:text-[1.18rem] leading-[1.55]',
    body: 'text-[1.08rem] sm:text-[1.16rem] leading-[1.74]',
    bullet: 'text-[1.02rem] sm:text-[1.1rem] leading-[1.64]',
    meta: 'text-xs sm:text-[13px]',
  },
  3: {
    coverTitle: 'text-3xl sm:text-[2.2rem] leading-[1.16]',
    heading: 'text-xl sm:text-[1.52rem] leading-snug',
    quote: 'text-xl sm:text-[1.3rem] leading-[1.52]',
    body: 'text-[1.2rem] sm:text-[1.3rem] leading-[1.7]',
    bullet: 'text-[1.14rem] sm:text-[1.22rem] leading-[1.62]',
    meta: 'text-sm',
  },
  4: {
    coverTitle: 'text-3xl sm:text-[2.4rem] leading-[1.14]',
    heading: 'text-2xl sm:text-[1.68rem] leading-snug',
    quote: 'text-xl sm:text-[1.42rem] leading-[1.48]',
    body: 'text-[1.34rem] sm:text-[1.45rem] leading-[1.66]',
    bullet: 'text-[1.24rem] sm:text-[1.34rem] leading-[1.58]',
    meta: 'text-sm',
  },
};

const A4_TYPOGRAPHY: Record<
  BookFontScale,
  {
    coverTitle: string;
    heading: string;
    quote: string;
    body: string;
    bullet: string;
    meta: string;
  }
> = {
  1: {
    coverTitle: 'text-xl sm:text-[1.75rem] leading-[1.16]',
    heading: 'text-lg sm:text-[1.2rem] leading-snug',
    quote: 'text-[0.95rem] sm:text-[1.02rem] leading-[1.56]',
    body: 'text-[0.95rem] sm:text-[1.01rem]',
    bullet: 'text-[0.92rem] sm:text-[0.97rem]',
    meta: 'text-[11px] sm:text-xs',
  },
  2: {
    coverTitle: 'text-2xl sm:text-[2rem] leading-[1.15]',
    heading: 'text-xl sm:text-[1.35rem] leading-snug',
    quote: 'text-base sm:text-[1.12rem] leading-[1.54]',
    body: 'text-[1.04rem] sm:text-[1.12rem]',
    bullet: 'text-[1rem] sm:text-[1.06rem]',
    meta: 'text-xs sm:text-[13px]',
  },
  3: {
    coverTitle: 'text-2xl sm:text-[2.25rem] leading-[1.14]',
    heading: 'text-xl sm:text-[1.55rem] leading-snug',
    quote: 'text-lg sm:text-[1.26rem] leading-[1.5]',
    body: 'text-[1.18rem] sm:text-[1.28rem]',
    bullet: 'text-[1.12rem] sm:text-[1.2rem]',
    meta: 'text-xs sm:text-sm',
  },
  4: {
    coverTitle: 'text-3xl sm:text-[2.5rem] leading-[1.12]',
    heading: 'text-2xl sm:text-[1.72rem] leading-snug',
    quote: 'text-xl sm:text-[1.38rem] leading-[1.46]',
    body: 'text-[1.32rem] sm:text-[1.42rem]',
    bullet: 'text-[1.22rem] sm:text-[1.32rem]',
    meta: 'text-sm',
  },
};

function toRomanNumeral(num: number): string {
  const map: [number, string][] = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let n = Math.max(1, num);
  let out = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

function getHomileticSectionMarker(
  sectionIndex: number,
  sectionId: string,
  sectionLabel: string,
  style: A4NumberingStyle,
  allSections: BookSectionInput[]
): string | null {
  if (sectionId === 'references-colophon' || style === 'bullets') return null;
  const lower = sectionLabel.toLowerCase();
  if (
    lower.includes('introdu') ||
    lower.includes('objetivo') ||
    lower.includes('verdade prática') ||
    lower.includes('leitura') ||
    lower.includes('aplicaç') ||
    lower.includes('conclus') ||
    lower.includes('oraç')
  ) {
    return style === 'numeric' ? `${sectionIndex + 1}.` : null;
  }

  // Count only main body topics before this section for clean Roman I., II., III.
  let topicOrder = 0;
  for (let i = 0; i <= sectionIndex; i++) {
    const s = allSections[i];
    if (!s) continue;
    const lbl = s.label.toLowerCase();
    const isFraming =
      lbl.includes('introdu') ||
      lbl.includes('objetivo') ||
      lbl.includes('verdade prática') ||
      lbl.includes('leitura') ||
      lbl.includes('aplicaç') ||
      lbl.includes('conclus') ||
      lbl.includes('oraç');
    if (!isFraming) topicOrder++;
  }

  if (topicOrder <= 0) return style === 'numeric' ? `${sectionIndex + 1}.` : null;
  return style === 'roman' ? `${toRomanNumeral(topicOrder)}.` : `${topicOrder}.`;
}

function getSubpointMarker(
  sectionIndex: number,
  bulletIdx: number,
  style: A4NumberingStyle
): string {
  if (style === 'roman') {
    const letter = String.fromCharCode(97 + (bulletIdx % 26));
    return `${letter})`;
  }
  if (style === 'numeric') {
    return `${sectionIndex + 1}.${bulletIdx + 1}`;
  }
  return '•';
}

function splitIntoBalancedChunks(text: string, maxChars: number): string[][] {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (paragraphs.length === 0) return [];

  const pages: string[][] = [];
  let current: string[] = [];
  let currentLen = 0;

  for (const para of paragraphs) {
    if (para.length > maxChars) {
      const sentences = para.split(/(?<=[.!?])\s+/).filter(Boolean);
      let acc = '';
      for (const sent of sentences) {
        if (currentLen + acc.length + sent.length > maxChars && (current.length > 0 || acc)) {
          if (acc.trim()) current.push(acc.trim());
          pages.push(current);
          current = [];
          currentLen = 0;
          acc = sent;
        } else {
          acc = acc ? `${acc} ${sent}` : sent;
        }
      }
      if (acc.trim()) {
        current.push(acc.trim());
        currentLen += acc.length + 40;
      }
    } else if (currentLen + para.length > maxChars && current.length > 0) {
      pages.push(current);
      current = [para];
      currentLen = para.length + 40;
    } else {
      current.push(para);
      currentLen += para.length + 40;
    }
  }

  if (current.length > 0) pages.push(current);
  return pages;
}

/**
 * Splits a ministerial document into balanced pages for either
 * 2-page Open Book spreads or A4 Single-Page Ministration Outline sheets,
 * preserving every section heading, bullet list, hymn link, and biblical reference.
 */
function paginateBookDocument(
  doc: BookReaderDocument,
  fontScale: BookFontScale,
  viewMode: BookViewMode,
  a4Config: A4OutlinePageConfig
): BookPageItem[] {
  let budget =
    viewMode === 'single-page' ? A4_CHAR_BUDGET[fontScale] : FONT_CHAR_BUDGET[fontScale];

  if (viewMode === 'single-page') {
    const marginFactor =
      a4Config.margins === 'narrow' ? 1.12 : a4Config.margins === 'wide' ? 0.84 : 1;
    const densityFactor =
      a4Config.lineDensity === 'compact' ? 1.16 : a4Config.lineDensity === 'pulpit' ? 0.82 : 1;
    const guidePenalty = a4Config.showPulpitGuideLines ? 0.86 : 1;
    budget = Math.max(420, Math.round(budget * marginFactor * densityFactor * guidePenalty));
  }

  const pages: BookPageItem[] = [];

  const pushPage = (item: Omit<BookPageItem, 'pageNumber'>) => {
    pages.push({ ...item, pageNumber: pages.length + 1 });
  };

  // Page 1: Opening Leaf / A4 Ministration Outline Front Sheet
  const firstSec = doc.sections[0];
  let consumedFirstSection = false;
  let coverParagraphs: string[] = [];
  let coverBullets: string[] | undefined;

  let coverRatio = 0.55;
  if (viewMode === 'single-page') {
    coverRatio = 0.58;
    if (a4Config.showMinisterialHeader) coverRatio -= 0.08;
    if (a4Config.showOutlineIndex) coverRatio -= 0.14;
    if (!a4Config.showBaseTextBox) coverRatio += 0.1;
    coverRatio = Math.max(0.28, Math.min(0.7, coverRatio));
  }

  const firstSecBullets = firstSec?.bullets?.filter((b) => b.trim().length > 0) || [];
  const firstSecTotalChars =
    (firstSec?.body?.length || 0) +
    firstSecBullets.join(' ').length +
    firstSecBullets.length * 45;

  if (
    firstSec &&
    firstSecTotalChars > 0 &&
    firstSecTotalChars <= Math.round(budget * coverRatio) &&
    (viewMode === 'single-page' || firstSecBullets.length === 0)
  ) {
    coverParagraphs = firstSec.body
      ? firstSec.body
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean)
      : [];
    coverBullets = firstSecBullets.length > 0 ? firstSecBullets : undefined;
    consumedFirstSection = true;
  }

  pushPage({
    sectionIndex: 0,
    sectionId: firstSec?.id || 'cover',
    sectionLabel: firstSec?.label || 'Abertura',
    isCover: true,
    kicker: doc.kicker,
    docTitle: doc.title,
    baseRef: doc.baseRef,
    estimatedMinutes: doc.estimatedMinutes,
    keyVerse: doc.keyVerse,
    heading: consumedFirstSection ? firstSec.title : undefined,
    paragraphs: coverParagraphs,
    bullets: coverBullets,
    verses: consumedFirstSection ? firstSec.verses : undefined,
    hymnIds: consumedFirstSection ? firstSec.hymnIds : undefined,
    emphasis: consumedFirstSection ? firstSec.emphasis : undefined,
  });

  // Remaining sections paginated naturally
  doc.sections.forEach((sec, secIdx) => {
    if (secIdx === 0 && consumedFirstSection) return;

    const bodyChunks = sec.body ? splitIntoBalancedChunks(sec.body, budget) : [];
    const bullets = sec.bullets?.filter((b) => b.trim().length > 0) || [];

    if (bodyChunks.length === 0 && bullets.length === 0) {
      pushPage({
        sectionIndex: secIdx,
        sectionId: sec.id,
        sectionLabel: sec.label,
        heading: sec.title,
        paragraphs: [],
        verses: sec.verses,
        hymnIds: sec.hymnIds,
        emphasis: sec.emphasis,
      });
      return;
    }

    if (bodyChunks.length === 0 && bullets.length > 0) {
      let curBullets: string[] = [];
      let curLen = 0;
      let chunkIdx = 0;
      const flushBullets = (isLast: boolean) => {
        pushPage({
          sectionIndex: secIdx,
          sectionId: sec.id,
          sectionLabel: sec.label,
          heading: sec.title,
          continuation: chunkIdx > 0,
          paragraphs: [],
          bullets: curBullets,
          verses: isLast ? sec.verses : undefined,
          hymnIds: isLast ? sec.hymnIds : undefined,
          emphasis: sec.emphasis,
        });
        curBullets = [];
        curLen = 0;
        chunkIdx++;
      };

      bullets.forEach((b, idx) => {
        if (curLen + b.length > budget && curBullets.length > 0) {
          flushBullets(false);
        }
        curBullets.push(b);
        curLen += b.length + 55;
        if (idx === bullets.length - 1) {
          flushBullets(true);
        }
      });
      return;
    }

    // Body + optional bullets
    bodyChunks.forEach((chunk, cIdx) => {
      const isLastChunk = cIdx === bodyChunks.length - 1;
      const chunkChars = chunk.join(' ').length;
      const bulletsChars = bullets.join(' ').length + bullets.length * 45;
      const bulletsFitOnLastChunk =
        isLastChunk && bullets.length > 0 && chunkChars + bulletsChars <= budget * 1.12;

      pushPage({
        sectionIndex: secIdx,
        sectionId: sec.id,
        sectionLabel: sec.label,
        heading: sec.title,
        continuation: cIdx > 0,
        paragraphs: chunk,
        bullets: bulletsFitOnLastChunk ? bullets : undefined,
        verses: isLastChunk && (bullets.length === 0 || bulletsFitOnLastChunk) ? sec.verses : undefined,
        hymnIds:
          isLastChunk && (bullets.length === 0 || bulletsFitOnLastChunk) ? sec.hymnIds : undefined,
        emphasis: sec.emphasis,
      });

      if (isLastChunk && bullets.length > 0 && !bulletsFitOnLastChunk) {
        let curBullets: string[] = [];
        let curLen = 0;
        bullets.forEach((b, bIdx) => {
          if (curLen + b.length > budget && curBullets.length > 0) {
            pushPage({
              sectionIndex: secIdx,
              sectionId: sec.id,
              sectionLabel: sec.label,
              heading: sec.title,
              continuation: true,
              paragraphs: [],
              bullets: curBullets,
              emphasis: sec.emphasis,
            });
            curBullets = [];
            curLen = 0;
          }
          curBullets.push(b);
          curLen += b.length + 55;
          if (bIdx === bullets.length - 1) {
            pushPage({
              sectionIndex: secIdx,
              sectionId: sec.id,
              sectionLabel: sec.label,
              heading: sec.title,
              continuation: true,
              paragraphs: [],
              bullets: curBullets,
              verses: sec.verses,
              hymnIds: sec.hymnIds,
              emphasis: sec.emphasis,
            });
          }
        });
      }
    });
  });

  // Final Expository Support & Consolidated References page if available
  if ((doc.supportNote && doc.supportNote.trim()) || doc.allReferences.length > 0) {
    pushPage({
      sectionIndex: Math.max(0, doc.sections.length - 1),
      sectionId: 'references-colophon',
      sectionLabel: 'Referências',
      heading: 'Apoio Ministerial e Referências',
      paragraphs: [],
      supportNote: doc.supportNote,
      verses: doc.allReferences,
    });
  }

  return pages;
}

const FLIP_DURATION_MS = 620;

export const BookFlipReader: React.FC<BookFlipReaderProps> = ({
  doc,
  theme,
  fontScale,
  viewMode = 'book',
  a4Config = DEFAULT_A4_OUTLINE_CONFIG,
  preacherMeta,
  onOpenVerse,
  onOpenHymn,
  onActiveSectionChange,
  requestedSectionJump,
  completedSections,
  onToggleSectionCompleted,
}) => {
  const [viewportWide, setViewportWide] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 820 : true
  );

  // Track viewport width cleanly for 2-page spread when in 'book' mode
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 820px)');
    const update = () => setViewportWide(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const isSingleA4 = viewMode === 'single-page';
  const isTwoPage = !isSingleA4 && viewportWide;

  const pages = useMemo(
    () => paginateBookDocument(doc, fontScale, viewMode, a4Config),
    [doc, fontScale, viewMode, a4Config]
  );
  const step = isTwoPage ? 2 : 1;

  // Current spread start index (always even in 2-page mode)
  const [pageIndex, setPageIndex] = useState(0);
  const lastSectionIndexRef = useRef(0);

  // Flip animation state (supports both animated button turn AND interactive pointer drag!)
  const [flipState, setFlipState] = useState<{
    direction: 'next' | 'prev';
    fromIndex: number;
    toIndex: number;
    angle: number; // 0 to 180
    isDragging: boolean;
    isAnimating: boolean;
  } | null>(null);

  const bookRef = useRef<HTMLDivElement | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const dragMetaRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    direction: 'next' | 'prev' | null;
    activated: boolean;
  } | null>(null);

  // Reset to page 1 when switching sermon/document
  useEffect(() => {
    if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    setFlipState(null);
    setPageIndex(0);
    lastSectionIndexRef.current = 0;
  }, [doc.id]);

  // Preserve current section when toggling between Open Book and Single-Page A4 Ministration
  useEffect(() => {
    if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    setFlipState(null);
    const targetSec = lastSectionIndexRef.current;
    const foundIdx = pages.findIndex((p) => p.sectionIndex === targetSec);
    const maxStart = Math.max(
      0,
      isTwoPage ? Math.floor((pages.length - 1) / 2) * 2 : pages.length - 1
    );
    const resolved = foundIdx >= 0 ? foundIdx : 0;
    const aligned = isTwoPage ? Math.floor(resolved / 2) * 2 : resolved;
    setPageIndex(Math.min(aligned, maxStart));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode]);

  // Clamp pageIndex if font scale / viewport / A4 config changes page count
  useEffect(() => {
    const maxStart = Math.max(0, isTwoPage ? Math.floor((pages.length - 1) / 2) * 2 : pages.length - 1);
    setPageIndex((prev) => {
      const aligned = isTwoPage ? Math.floor(prev / 2) * 2 : prev;
      return Math.min(aligned, maxStart);
    });
  }, [pages.length, isTwoPage]);

  // Report current section back to PulpitModeView ribbon
  useEffect(() => {
    const current = pages[pageIndex];
    if (current) {
      lastSectionIndexRef.current = current.sectionIndex;
      if (onActiveSectionChange) {
        onActiveSectionChange(current.sectionIndex);
      }
    }
  }, [pageIndex, pages, onActiveSectionChange]);

  const maxPageStart = Math.max(
    0,
    isTwoPage ? Math.floor((pages.length - 1) / 2) * 2 : pages.length - 1
  );

  const canGoPrev = pageIndex > 0 && !flipState?.isAnimating;
  const canGoNext = pageIndex < maxPageStart && !flipState?.isAnimating;

  const commitFlip = useCallback(
    (direction: 'next' | 'prev', targetIndex?: number) => {
      if (flipState?.isAnimating) return;

      const resolvedTarget =
        targetIndex !== undefined
          ? Math.max(0, Math.min(maxPageStart, isTwoPage ? Math.floor(targetIndex / 2) * 2 : targetIndex))
          : direction === 'next'
            ? Math.min(maxPageStart, pageIndex + step)
            : Math.max(0, pageIndex - step);

      if (resolvedTarget === pageIndex) return;

      const effectiveDir: 'next' | 'prev' = resolvedTarget > pageIndex ? 'next' : 'prev';

      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) {
        setPageIndex(resolvedTarget);
        setFlipState(null);
        return;
      }

      setFlipState({
        direction: effectiveDir,
        fromIndex: pageIndex,
        toIndex: resolvedTarget,
        angle: 0,
        isDragging: false,
        isAnimating: true,
      });

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          setFlipState((curr) => (curr ? { ...curr, angle: 180 } : null));
        });
      });

      flipTimerRef.current = window.setTimeout(() => {
        setPageIndex(resolvedTarget);
        setFlipState(null);
      }, FLIP_DURATION_MS);
    },
    [flipState?.isAnimating, maxPageStart, isTwoPage, pageIndex, step]
  );

  const jumpToSectionWithFlip = useCallback(
    (sectionIndex: number) => {
      const targetPageIdx = pages.findIndex((p) => p.sectionIndex === sectionIndex);
      if (targetPageIdx >= 0) {
        const aligned = isTwoPage ? Math.floor(targetPageIdx / 2) * 2 : targetPageIdx;
        if (aligned !== pageIndex) {
          commitFlip(aligned > pageIndex ? 'next' : 'prev', aligned);
        }
      }
    },
    [pages, isTwoPage, pageIndex, commitFlip]
  );

  // Jump cleanly with page-turn animation when clicking section ribbon buttons
  useEffect(() => {
    if (!requestedSectionJump) return;
    jumpToSectionWithFlip(requestedSectionJump.index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedSectionJump?.nonce]);

  // Keyboard arrow navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        commitFlip('next');
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        commitFlip('prev');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commitFlip]);

  // Cleanup timer
  useEffect(() => {
    return () => {
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    };
  }, []);

  // ============================================================
  // INTERACTIVE POINTER DRAG / SWIPE PAGE CURL (PRESERVES ALL LINK CLICKS!)
  // ============================================================
  const highlighter = useHighlighter();
  const penEnabled = Boolean(highlighter?.penEnabled);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (penEnabled) return;
    if (flipState?.isAnimating) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, textarea, mark, [role="button"]')) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    dragMetaRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      direction: null,
      activated: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragMetaRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.activated) {
      if (Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx)) {
        dragMetaRef.current = null;
        return;
      }
      if (Math.abs(dx) < 14) return;

      const dir: 'next' | 'prev' = dx < 0 ? 'next' : 'prev';
      if (dir === 'next' && pageIndex >= maxPageStart) {
        dragMetaRef.current = null;
        return;
      }
      if (dir === 'prev' && pageIndex <= 0) {
        dragMetaRef.current = null;
        return;
      }

      drag.activated = true;
      drag.direction = dir;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture fails
      }
    }

    if (!drag.activated || !drag.direction) return;

    const rect = bookRef.current?.getBoundingClientRect();
    const halfWidth = Math.max(180, (rect?.width || 720) * (isTwoPage ? 0.48 : 0.72));
    const rawProgress =
      drag.direction === 'next' ? Math.max(0, -dx) / halfWidth : Math.max(0, dx) / halfWidth;
    const clampedAngle = Math.max(2, Math.min(176, rawProgress * 180));

    const targetIndex =
      drag.direction === 'next'
        ? Math.min(maxPageStart, pageIndex + step)
        : Math.max(0, pageIndex - step);

    setFlipState({
      direction: drag.direction,
      fromIndex: pageIndex,
      toIndex: targetIndex,
      angle: clampedAngle,
      isDragging: true,
      isAnimating: false,
    });
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragMetaRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragMetaRef.current = null;

    if (!drag.activated || !flipState) return;

    const shouldComplete = flipState.angle >= 42;
    const finalTarget = shouldComplete ? flipState.toIndex : flipState.fromIndex;
    const finalAngle = shouldComplete ? 180 : 0;

    setFlipState((curr) =>
      curr
        ? {
            ...curr,
            isDragging: false,
            isAnimating: true,
            angle: finalAngle,
          }
        : null
    );

    if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    flipTimerRef.current = window.setTimeout(() => {
      setPageIndex(finalTarget);
      setFlipState(null);
    }, 360);
  };

  // ============================================================
  // THEME PALETTE (AUTHENTIC PAPER / SEPIA / PULPIT NIGHT)
  // ============================================================
  const palette = useMemo(() => {
    if (theme === 'sepia') {
      return {
        desk: 'bg-[#DDD1BA]',
        pageBg: 'bg-[#F8F0DF]',
        pageBackBg: 'bg-[#EFE3CA]',
        pageText: 'text-[#2B2014]',
        mutedText: 'text-[#735D43]',
        accentText: 'text-[#7A3E12]',
        refBtn: '!text-[#7A3E12] !decoration-[#7A3E12]/55 font-semibold',
        border: 'border-[#D9C7A7]',
        quoteBg: 'bg-[#F0E4CC]/80 border-[#CBB48E]',
        headerBandBg: 'bg-[#F2E6CE]/75 border-[#D9C7A7]',
        guideLineColor: 'border-[#D5C2A1]/70',
        pageEdgeShadow: 'shadow-[0_22px_60px_rgba(62,40,14,0.22)]',
        spineLeftGradient:
          'linear-gradient(to left, rgba(64,42,16,0.16) 0%, rgba(64,42,16,0.05) 14%, transparent 32%)',
        spineRightGradient:
          'linear-gradient(to right, rgba(64,42,16,0.16) 0%, rgba(64,42,16,0.05) 14%, transparent 32%)',
        paperStackColor: 'bg-[#EFE3CA] border-[#CBB590]',
      };
    }
    if (theme === 'dark') {
      return {
        desk: 'bg-[#07080B]',
        pageBg: 'bg-[#14171D]',
        pageBackBg: 'bg-[#101319]',
        pageText: 'text-[#F1F2F4]',
        mutedText: 'text-[#9BA3B0]',
        accentText: 'text-[#F6C85F]',
        refBtn: '!text-[#F6C85F] !decoration-[#F6C85F]/60 font-semibold',
        border: 'border-[#282E38]',
        quoteBg: 'bg-[#1B2029] border-[#333B48]',
        headerBandBg: 'bg-[#181C24] border-[#282E38]',
        guideLineColor: 'border-[#2B3240]',
        pageEdgeShadow: 'shadow-[0_24px_65px_rgba(0,0,0,0.65)]',
        spineLeftGradient:
          'linear-gradient(to left, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.18) 14%, transparent 34%)',
        spineRightGradient:
          'linear-gradient(to right, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.18) 14%, transparent 34%)',
        paperStackColor: 'bg-[#1B2028] border-[#2C3340]',
      };
    }
    // Paper (Authentic bright A4 archival bond paper)
    return {
      desk: 'bg-[#E5E1D8]',
      pageBg: 'bg-[#FFFFFF]',
      pageBackBg: 'bg-[#F3F0E9]',
      pageText: 'text-[#1C1A18]',
      mutedText: 'text-[#666058]',
      accentText: 'text-[#1E3A5F]',
      refBtn: '!text-[#1E3A5F] !decoration-[#1E3A5F]/50 font-semibold',
      border: 'border-[#DED9CE]',
      quoteBg: 'bg-[#F7F5F0] border-[#D6CFC3]',
      headerBandBg: 'bg-[#F8F6F1] border-[#DED9CE]',
      guideLineColor: 'border-[#E5E0D5]',
      pageEdgeShadow: 'shadow-[0_20px_55px_rgba(24,20,16,0.17)]',
      spineLeftGradient:
        'linear-gradient(to left, rgba(0,0,0,0.13) 0%, rgba(0,0,0,0.04) 12%, transparent 28%)',
      spineRightGradient:
        'linear-gradient(to right, rgba(0,0,0,0.11) 0%, rgba(0,0,0,0.035) 12%, transparent 26%)',
      paperStackColor: 'bg-[#F3F0E9] border-[#D5CFC4]',
    };
  }, [theme]);

  const typo = isSingleA4 ? A4_TYPOGRAPHY[fontScale] : PAGE_TYPOGRAPHY[fontScale];

  const a4PaddingCls =
    a4Config.margins === 'narrow'
      ? 'px-5 sm:px-9 py-5 sm:py-7'
      : a4Config.margins === 'wide'
        ? 'px-8 sm:px-16 py-8 sm:py-12'
        : 'px-6 sm:px-12 py-6 sm:py-9';

  const a4LeadingCls =
    a4Config.lineDensity === 'compact'
      ? 'leading-[1.54]'
      : a4Config.lineDensity === 'pulpit'
        ? 'leading-[1.88]'
        : 'leading-[1.7]';

  const a4StackGapCls =
    a4Config.lineDensity === 'compact'
      ? 'space-y-3'
      : a4Config.lineDensity === 'pulpit'
        ? 'space-y-5'
        : 'space-y-4';

  const todayDisplayDate = useMemo(() => {
    if (preacherMeta?.dateLabel) return preacherMeta.dateLabel;
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(new Date());
    } catch {
      return '';
    }
  }, [preacherMeta?.dateLabel]);

  // ============================================================
  // A4 STANDARD MINISTRATION OUTLINE SHEET RENDERER (210 x 297 mm)
  // ============================================================
  const renderA4MinistrationPage = (page: BookPageItem | undefined) => {
    if (!page) return null;

    const totalSections = Math.max(1, doc.sections.length);
    const sectionOrderText = `${String(page.sectionIndex + 1).padStart(2, '0')}/${String(totalSections).padStart(2, '0')}`;
    const isSecDone = Boolean(completedSections?.[page.sectionId]);
    const canToggleSec =
      Boolean(onToggleSectionCompleted) &&
      page.sectionId !== 'cover' &&
      page.sectionId !== 'references-colophon';
    const sectionMarker = getHomileticSectionMarker(
      page.sectionIndex,
      page.sectionId,
      page.sectionLabel,
      a4Config.numberingStyle,
      doc.sections
    );

    return (
      <div
        className={`relative h-full w-full flex flex-col justify-between ${a4PaddingCls} ${palette.pageBg} ${palette.pageText}`}
      >
        {/* Subtle left A4 folder crease shading */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-6"
          style={{ background: palette.spineRightGradient }}
        />

        {/* TOP HEADER ZONE: Institutional A4 Ministerial Header (Page 1) OR Running Folio Header (Pages 2+) */}
        {page.isCover && a4Config.showMinisterialHeader ? (
          <header className={`shrink-0 pb-3.5 mb-4 border-b-2 ${palette.border}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className={`text-[11px] font-semibold tracking-wide ${palette.accentText} truncate`}>
                  {preacherMeta?.churchName?.trim() || 'Púlpito & Palavra · Gabinete Ministerial'}
                </div>
                <div className={`text-[11px] ${palette.mutedText} truncate`}>
                  Esboço de Ministração · Formato A4 (210 × 297 mm)
                </div>
              </div>
              <div className={`text-right font-mono text-[11px] tabular-nums ${palette.mutedText} shrink-0`}>
                {preacherMeta?.displayName && (
                  <div className={`font-sans font-semibold ${palette.pageText}`}>
                    {preacherMeta.displayName}
                  </div>
                )}
                <div>
                  {todayDisplayDate}
                  {page.estimatedMinutes ? ` · ${page.estimatedMinutes} min` : ''}
                </div>
              </div>
            </div>
          </header>
        ) : (
          <header
            className={`shrink-0 pb-2.5 mb-4 border-b ${palette.border} flex items-center justify-between gap-3`}
          >
            <div className="min-w-0 flex items-center gap-2 text-[11px] sm:text-xs">
              <span className={`font-semibold truncate ${palette.accentText}`}>
                {doc.title}
              </span>
              {doc.baseRef && (
                <>
                  <span aria-hidden="true" className={palette.mutedText}>·</span>
                  <span className={`hidden sm:inline font-mono shrink-0 ${palette.mutedText}`}>
                    {doc.baseRef}
                  </span>
                </>
              )}
            </div>
            <div className={`shrink-0 flex items-center gap-2 font-mono text-[11px] tabular-nums ${palette.mutedText}`}>
              <span className="truncate max-w-[140px] sm:max-w-none">{page.sectionLabel}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${palette.accentText}`}>{sectionOrderText}</span>
            </div>
          </header>
        )}

        {/* SCROLLABLE SAFE A4 CONTENT BODY */}
        <div className={`flex-1 min-h-0 overflow-y-auto pr-1 ${a4StackGapCls}`}>
          {/* PAGE 1: HOMILETIC TITLE BLOCK, KEY VERSE & OUTLINE ROADMAP */}
          {page.isCover && (
            <div className={`pb-4 border-b ${palette.border} space-y-3.5`}>
              {/* Clean Metadata Line (Zero-Pill Discipline) */}
              <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 font-medium ${typo.meta} ${palette.mutedText}`}>
                <span className={`font-semibold ${palette.accentText}`}>{page.kicker}</span>
                {page.baseRef && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Texto-Base:</span>
                    <VerseRefButton
                      reference={page.baseRef}
                      onOpenVerse={onOpenVerse}
                      className={palette.refBtn}
                    />
                  </>
                )}
                {!a4Config.showMinisterialHeader && page.estimatedMinutes && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{page.estimatedMinutes} min</span>
                  </>
                )}
              </div>

              <h1 className={`font-editorial font-bold tracking-tight ${typo.coverTitle}`}>
                {page.docTitle}
              </h1>

              {/* Base Verse / Key Verse Editorial Block */}
              {a4Config.showBaseTextBox && page.keyVerse && page.keyVerse.text && (
                <blockquote className={`mt-2 border-y px-4 py-3 rounded-sm ${palette.quoteBg}`}>
                  <p className={`font-editorial italic ${typo.quote}`}>
                    “{page.keyVerse.text}”
                  </p>
                  <footer className={`mt-1.5 flex flex-wrap items-center gap-1.5 ${typo.meta}`}>
                    <span className={palette.mutedText}>Versículo-chave:</span>
                    <VerseRefButton
                      reference={page.keyVerse.ref}
                      onOpenVerse={onOpenVerse}
                      className={palette.refBtn}
                    />
                  </footer>
                </blockquote>
              )}

              {/* Panoramic Outline Structure (Esboço Panorâmico na Folha 1) */}
              {a4Config.showOutlineIndex && doc.sections.length > 1 && (
                <div className={`rounded-md border px-3.5 py-3 ${palette.headerBandBg}`}>
                  <div className={`text-[11px] font-semibold mb-2 ${palette.accentText}`}>
                    Estrutura da Ministração ({doc.sections.length} partes)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1">
                    {doc.sections.map((sec, idx) => {
                      const idxMarker = getHomileticSectionMarker(
                        idx,
                        sec.id,
                        sec.label,
                        a4Config.numberingStyle,
                        doc.sections
                      );
                      const done = Boolean(completedSections?.[sec.id]);
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => jumpToSectionWithFlip(idx)}
                          className={`text-left text-xs py-0.5 flex items-baseline gap-1.5 hover:underline underline-offset-2 truncate ${
                            done ? 'line-through opacity-60' : ''
                          }`}
                          title={`Ir para ${sec.title}`}
                        >
                          <span className={`font-mono text-[11px] font-bold tabular-nums shrink-0 ${palette.accentText}`}>
                            {idxMarker || `${idx + 1}.`}
                          </span>
                          <span className="truncate">{sec.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* HOMILETIC SECTION HEADING */}
          {page.heading && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
              <div className="flex items-baseline gap-2 min-w-0">
                {sectionMarker && (
                  <span className={`font-editorial font-bold shrink-0 ${palette.accentText} ${typo.heading}`}>
                    {sectionMarker}
                  </span>
                )}
                <h2
                  className={`font-editorial font-bold ${palette.accentText} ${typo.heading} ${
                    isSecDone ? 'line-through opacity-75' : ''
                  }`}
                >
                  {page.heading}
                  {page.continuation && (
                    <span className={`ml-2 text-xs font-normal italic ${palette.mutedText}`}>
                      (continuação)
                    </span>
                  )}
                </h2>
              </div>

              {canToggleSec && (
                <button
                  type="button"
                  onClick={() => onToggleSectionCompleted?.(page.sectionId)}
                  className={`min-h-[32px] inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isSecDone
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : `${palette.border} ${palette.mutedText} hover:opacity-100`
                  }`}
                  title={isSecDone ? 'Desmarcar tópico' : 'Marcar tópico como ministrado'}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSecDone ? 'Ministrado' : 'Concluir'}</span>
                </button>
              )}
            </div>
          )}

          {/* HOMILETIC PARAGRAPHS */}
          {page.paragraphs.length > 0 && (
            <div
              className={`${a4StackGapCls} ${
                page.emphasis && !page.isCover
                  ? `rounded-md border px-4 py-3.5 ${palette.headerBandBg}`
                  : ''
              }`}
            >
              {page.paragraphs.map((para, idx) => (
                <p
                  key={idx}
                  className={`font-editorial text-left ${typo.body} ${a4LeadingCls}`}
                >
                  <RichBiblicalText
                    text={para}
                    onOpenVerse={onOpenVerse}
                    buttonClassName={palette.refBtn}
                  />
                </p>
              ))}
            </div>
          )}

          {/* HOMILETIC SUBPOINTS (a), b), c) / 1.1, 1.2 / •) */}
          {page.bullets && page.bullets.length > 0 && (
            <ol className={`pl-1 space-y-2.5 font-editorial text-left ${typo.bullet} ${a4LeadingCls}`}>
              {page.bullets.map((b, idx) => {
                const marker = getSubpointMarker(page.sectionIndex, idx, a4Config.numberingStyle);
                return (
                  <li key={idx} className="flex items-baseline gap-2.5">
                    <span
                      className={`font-mono text-xs font-bold tabular-nums shrink-0 min-w-[22px] ${palette.accentText}`}
                    >
                      {marker}
                    </span>
                    <span className="flex-1">
                      <RichBiblicalText
                        text={b}
                        onOpenVerse={onOpenVerse}
                        buttonClassName={palette.refBtn}
                      />
                    </span>
                  </li>
                );
              })}
            </ol>
          )}

          {/* EXPOSITORY SUPPORT COMMENTARY */}
          {page.supportNote && page.supportNote.trim() && (
            <div className={`rounded-md border px-4 py-3.5 space-y-1.5 ${palette.quoteBg}`}>
              <div className={`text-xs font-semibold ${palette.accentText}`}>
                Comentário Expositivo de Apoio
              </div>
              <p className={`font-editorial text-left ${typo.bullet} ${a4LeadingCls}`}>
                <RichBiblicalText
                  text={page.supportNote}
                  onOpenVerse={onOpenVerse}
                  buttonClassName={palette.refBtn}
                />
              </p>
            </div>
          )}

          {/* HYMNS & BIBLICAL REFERENCES BLOCK */}
          {a4Config.showReferences && page.hymnIds && page.hymnIds.length > 0 && onOpenHymn && (
            <div className={`pt-3 border-t ${palette.border} flex flex-wrap items-center gap-x-3 gap-y-1.5 ${typo.meta}`}>
              <span className={`inline-flex items-center gap-1.5 font-semibold ${palette.mutedText}`}>
                <Music className={`w-3.5 h-3.5 ${palette.accentText}`} />
                Hinos sugeridos:
              </span>
              {page.hymnIds.map((hid) => {
                const h = getHymnById(hid);
                if (!h) return null;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => onOpenHymn(h.id)}
                    className={`underline underline-offset-4 hover:opacity-80 cursor-pointer font-semibold ${palette.accentText}`}
                  >
                    HC {h.number} — {h.title}
                  </button>
                );
              })}
            </div>
          )}

          {a4Config.showReferences && page.verses && page.verses.length > 0 && (
            <div className={`pt-3 border-t ${palette.border}`}>
              <VerseRefList
                label="Referências bíblicas:"
                references={page.verses}
                onOpenVerse={onOpenVerse}
                className={`${typo.meta} font-semibold ${
                  theme === 'dark'
                    ? '[&_button]:!text-[#F6C85F] [&_button]:!decoration-[#F6C85F]/60'
                    : theme === 'sepia'
                      ? '[&_button]:!text-[#7A3E12] [&_button]:!decoration-[#7A3E12]/55'
                      : '[&_button]:!text-[#1E3A5F] [&_button]:!decoration-[#1E3A5F]/50'
                }`}
              />
            </div>
          )}
        </div>

        {/* OPTIONAL PULPIT WRITING / NOTES GUIDE LINES AT BOTTOM OF A4 SHEET */}
        {a4Config.showPulpitGuideLines && (
          <div className={`shrink-0 mt-4 pt-2.5 border-t ${palette.border}`} aria-hidden="true">
            <div className={`text-[10px] font-mono tracking-wide ${palette.mutedText} mb-2`}>
              Anotações de Púlpito / Aplicações Locais
            </div>
            <div className="space-y-4">
              <div className={`border-b border-dashed ${palette.guideLineColor}`} />
              <div className={`border-b border-dashed ${palette.guideLineColor}`} />
              <div className={`border-b border-dashed ${palette.guideLineColor}`} />
            </div>
          </div>
        )}

        {/* A4 INSTITUTIONAL FOOTER */}
        {a4Config.showFooterMeta && (
          <footer
            className={`shrink-0 pt-2.5 mt-3 border-t ${palette.border} flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums ${palette.mutedText}`}
          >
            <span className="truncate max-w-[68%]">
              {preacherMeta?.displayName
                ? `${preacherMeta.displayName} · ${page.sectionLabel}`
                : `Esboço de Ministração · ${page.sectionLabel}`}
            </span>
            <span className="shrink-0">
              A4 · Página {page.pageNumber} de {pages.length}
            </span>
          </footer>
        )}
      </div>
    );
  };

  // ============================================================
  // OPEN-BOOK LEAF RENDERER (ALL REFS & HYMNS 100% CLICKABLE)
  // ============================================================
  const renderPageContent = (page: BookPageItem | undefined, side: 'left' | 'right' | 'single') => {
    if (isSingleA4) {
      return renderA4MinistrationPage(page);
    }

    const headerText = side === 'left' ? doc.kicker : doc.title;

    if (!page) {
      return (
        <div
          className={`relative h-full w-full flex flex-col justify-between px-7 sm:px-11 py-6 sm:py-8 ${palette.pageBg} ${palette.pageText}`}
        >
          <div
            className={`text-center font-editorial text-[11px] sm:text-xs tracking-wide truncate ${palette.mutedText}`}
          >
            {headerText}
          </div>
          <div className="my-auto text-center space-y-3 opacity-60">
            <div className={`w-12 h-px mx-auto ${theme === 'dark' ? 'bg-stone-600' : 'bg-stone-400'}`} />
            <div className="font-editorial italic text-base">Fim da Ministração</div>
            <div className="text-xs font-mono">Soli Deo Gloria · Púlpito &amp; Palavra</div>
            <div className={`w-12 h-px mx-auto ${theme === 'dark' ? 'bg-stone-600' : 'bg-stone-400'}`} />
          </div>
          <div className={`text-center font-mono text-[11px] tabular-nums ${palette.mutedText}`}>
            ·
          </div>
        </div>
      );
    }

    return (
      <div
        className={`relative h-full w-full flex flex-col justify-between px-6 sm:px-10 lg:px-12 py-5 sm:py-7 ${palette.pageBg} ${palette.pageText}`}
      >
        {/* Book Running Header */}
        <header
          className={`shrink-0 pb-3 mb-2 text-center font-editorial text-[11px] sm:text-xs tracking-wide truncate ${palette.mutedText}`}
        >
          {headerText}
        </header>

        {/* Scrollable safe body area in case huge font scale slightly exceeds height */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4">
          {page.isCover && (
            <div className={`pb-4 border-b ${palette.border} space-y-3`}>
              <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 font-medium ${typo.meta} ${palette.mutedText}`}>
                <span className={`font-semibold ${palette.accentText}`}>{page.kicker}</span>
                {page.baseRef && (
                  <>
                    <span aria-hidden="true">·</span>
                    <VerseRefButton
                      reference={page.baseRef}
                      onOpenVerse={onOpenVerse}
                      className={palette.refBtn}
                    />
                  </>
                )}
                {page.estimatedMinutes && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{page.estimatedMinutes} min</span>
                  </>
                )}
              </div>

              <h1 className={`font-editorial font-bold tracking-tight ${typo.coverTitle}`}>
                {page.docTitle}
              </h1>

              {page.keyVerse && page.keyVerse.text && (
                <blockquote className={`mt-3 rounded-lg border-y px-4 py-3.5 ${palette.quoteBg}`}>
                  <p className={`font-editorial italic ${typo.quote}`}>
                    “{page.keyVerse.text}”
                  </p>
                  <footer className={`mt-2 flex flex-wrap items-center gap-1.5 ${typo.meta}`}>
                    <span className={palette.mutedText}>Versículo-chave:</span>
                    <VerseRefButton
                      reference={page.keyVerse.ref}
                      onOpenVerse={onOpenVerse}
                      className={palette.refBtn}
                    />
                  </footer>
                </blockquote>
              )}
            </div>
          )}

          {page.heading && (
            <div className="flex items-baseline justify-between gap-2">
              <h2 className={`font-editorial font-bold ${palette.accentText} ${typo.heading}`}>
                {page.heading}
                {page.continuation && (
                  <span className={`ml-1.5 text-xs font-normal italic ${palette.mutedText}`}>
                    (cont.)
                  </span>
                )}
              </h2>
            </div>
          )}

          {page.paragraphs.length > 0 && (
            <div className="space-y-3.5">
              {page.paragraphs.map((para, idx) => (
                <p
                  key={idx}
                  className={`font-editorial text-justify hyphens-auto ${typo.body} ${
                    idx > 0 ? 'indent-5' : ''
                  }`}
                >
                  <RichBiblicalText
                    text={para}
                    onOpenVerse={onOpenVerse}
                    buttonClassName={palette.refBtn}
                  />
                </p>
              ))}
            </div>
          )}

          {page.bullets && page.bullets.length > 0 && (
            <ul className={`list-disc pl-5 space-y-2.5 font-editorial ${typo.bullet}`}>
              {page.bullets.map((b, idx) => (
                <li key={idx} className="pl-0.5">
                  <RichBiblicalText
                    text={b}
                    onOpenVerse={onOpenVerse}
                    buttonClassName={palette.refBtn}
                  />
                </li>
              ))}
            </ul>
          )}

          {page.supportNote && page.supportNote.trim() && (
            <div className={`rounded-lg border px-4 py-3.5 space-y-1.5 ${palette.quoteBg}`}>
              <div className={`text-xs font-semibold ${palette.accentText}`}>
                Comentário Expositivo de Apoio
              </div>
              <p className={`font-editorial ${typo.bullet}`}>
                <RichBiblicalText
                  text={page.supportNote}
                  onOpenVerse={onOpenVerse}
                  buttonClassName={palette.refBtn}
                />
              </p>
            </div>
          )}

          {page.hymnIds && page.hymnIds.length > 0 && onOpenHymn && (
            <div className={`pt-3 border-t ${palette.border} flex flex-wrap items-center gap-x-3 gap-y-1.5 ${typo.meta}`}>
              <span className={`inline-flex items-center gap-1 font-semibold ${palette.mutedText}`}>
                <Music className={`w-3.5 h-3.5 ${palette.accentText}`} />
                Hinos:
              </span>
              {page.hymnIds.map((hid) => {
                const h = getHymnById(hid);
                if (!h) return null;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => onOpenHymn(h.id)}
                    className={`underline underline-offset-4 hover:opacity-80 cursor-pointer font-semibold ${palette.accentText}`}
                  >
                    HC {h.number} — {h.title}
                  </button>
                );
              })}
            </div>
          )}

          {page.verses && page.verses.length > 0 && (
            <div className={`pt-3 border-t ${palette.border}`}>
              <VerseRefList
                label="Referências bíblicas:"
                references={page.verses}
                onOpenVerse={onOpenVerse}
                className={`${typo.meta} font-semibold ${
                  theme === 'dark'
                    ? '[&_button]:!text-[#F6C85F] [&_button]:!decoration-[#F6C85F]/60'
                    : theme === 'sepia'
                      ? '[&_button]:!text-[#7A3E12] [&_button]:!decoration-[#7A3E12]/55'
                      : '[&_button]:!text-[#1E3A5F] [&_button]:!decoration-[#1E3A5F]/50'
                }`}
              />
            </div>
          )}
        </div>

        {/* Book Page Number Footer */}
        <footer
          className={`shrink-0 pt-3 mt-2 flex items-center justify-between text-[11px] font-mono tabular-nums ${palette.mutedText}`}
        >
          <span className="truncate max-w-[60%] opacity-75">{page.sectionLabel}</span>
          <span>
            {page.pageNumber} / {pages.length}
          </span>
        </footer>

        {/* Subtle Inner Spine Shading */}
        {isTwoPage && side === 'left' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-10"
            style={{ background: palette.spineLeftGradient }}
          />
        )}
        {isTwoPage && side === 'right' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-10"
            style={{ background: palette.spineRightGradient }}
          />
        )}
      </div>
    );
  };

  // ============================================================
  // COMPUTE VISIBLE BASE LEAVES & TURNING 3D LEAF
  // ============================================================
  const activeFrom = flipState ? flipState.fromIndex : pageIndex;
  const activeTo = flipState ? flipState.toIndex : pageIndex;

  const staticLeftPage = isTwoPage
    ? flipState?.direction === 'prev'
      ? pages[activeTo]
      : pages[activeFrom]
    : undefined;

  const staticRightPage = isTwoPage
    ? flipState?.direction === 'next'
      ? pages[activeTo + 1]
      : pages[activeFrom + 1]
    : flipState
      ? flipState.direction === 'next'
        ? pages[activeTo]
        : pages[activeFrom]
      : pages[pageIndex];

  const leafFrontPage = flipState
    ? isTwoPage
      ? flipState.direction === 'next'
        ? pages[activeFrom + 1]
        : pages[activeFrom]
      : flipState.direction === 'next'
        ? pages[activeFrom]
        : pages[activeTo]
    : undefined;

  const leafBackPage = flipState
    ? isTwoPage
      ? flipState.direction === 'next'
        ? pages[activeTo]
        : pages[activeTo + 1]
      : flipState.direction === 'next'
        ? pages[activeTo]
        : pages[activeFrom]
    : undefined;

  const flipProgress = flipState ? flipState.angle / 180 : 0;
  const midFlipShadowOpacity = Math.sin(flipProgress * Math.PI) * 0.34;
  const leafTransform = flipState
    ? flipState.direction === 'next'
      ? `rotateY(${-flipState.angle}deg)`
      : `rotateY(${flipState.angle}deg)`
    : 'rotateY(0deg)';

  const leafTransition = flipState?.isDragging
    ? 'none'
    : `transform ${FLIP_DURATION_MS}ms cubic-bezier(0.32, 0.08, 0.24, 1)`;

  const currentPageLabel = isTwoPage
    ? `Páginas ${pageIndex + 1}${pageIndex + 2 <= pages.length ? `–${pageIndex + 2}` : ''} de ${pages.length}`
    : isSingleA4
      ? `Folha A4 · Página ${pageIndex + 1} de ${pages.length}`
      : `Página ${pageIndex + 1} de ${pages.length}`;

  // Authentic A4 210x297mm proportions in Single-Page mode (either Real 794px A4 or Fit-to-Screen A4)
  const stageWrapperCls = isSingleA4
    ? a4Config.viewportFit === 'fit'
      ? 'w-full max-w-[794px] flex items-center justify-center'
      : 'w-full max-w-[794px]'
    : 'w-full max-w-[1140px]';

  const sheetDimensionCls = isSingleA4
    ? a4Config.viewportFit === 'fit'
      ? 'h-[74vh] min-h-[500px] max-h-[1060px] w-auto max-w-full aspect-[210/297] mx-auto'
      : 'w-full aspect-[210/297] min-h-[540px]'
    : 'w-full h-[70vh] min-h-[480px] max-h-[780px]';

  return (
    <div
      className={`flex-1 flex flex-col items-center justify-between px-3 sm:px-6 lg:px-10 py-5 sm:py-7 ${
        penEnabled ? 'select-text highlighter-pen-active' : 'select-none sm:select-auto'
      } ${palette.desk}`}
    >
      {/* 3D PAGE-TURN STAGE (OPEN BOOK SPREAD OR TRUE A4 210x297mm MINISTRATION OUTLINE SHEET) */}
      <div className={`${stageWrapperCls} flex-1 flex items-center justify-center`}>
        <div
          className={`relative book-stage-perspective ${
            isSingleA4 && a4Config.viewportFit === 'fit' ? 'inline-block max-w-full' : 'w-full'
          }`}
        >
          {/* Outer Layered Paper Stack Edges */}
          {isSingleA4 ? (
            <>
              <div
                aria-hidden="true"
                className={`hidden sm:block absolute -right-2.5 inset-y-2.5 left-2 rounded-sm border ${palette.paperStackColor} opacity-85`}
              />
              <div
                aria-hidden="true"
                className={`hidden sm:block absolute -right-1.5 inset-y-1.5 left-1 rounded-sm border ${palette.paperStackColor}`}
              />
            </>
          ) : (
            <>
              <div
                aria-hidden="true"
                className={`hidden sm:block absolute -inset-x-2 inset-y-2 rounded-md border ${palette.paperStackColor} opacity-90`}
              />
              <div
                aria-hidden="true"
                className={`hidden sm:block absolute -inset-x-1 inset-y-1 rounded-md border ${palette.paperStackColor}`}
              />
            </>
          )}

          {/* Main Interactive Page Surface */}
          <div
            ref={bookRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishPointerDrag}
            onPointerCancel={finishPointerDrag}
            className={`relative ${sheetDimensionCls} ${
              isSingleA4 ? 'rounded-sm' : 'rounded-md'
            } border overflow-hidden ${palette.border} ${palette.pageBg} ${palette.pageEdgeShadow} flex touch-pan-y`}
          >
            {/* TWO-PAGE OPEN BOOK SPREAD */}
            {isTwoPage ? (
              <>
                {/* Left Static Page */}
                <div className="relative w-1/2 h-full overflow-hidden">
                  {renderPageContent(staticLeftPage, 'left')}
                  {flipState && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(to left, rgba(0,0,0,0.45), rgba(0,0,0,0.08) 55%, transparent)',
                        opacity:
                          flipState.direction === 'next'
                            ? Math.max(0, (flipProgress - 0.45) * 0.75)
                            : Math.max(0, (0.65 - flipProgress) * 0.75),
                      }}
                    />
                  )}

                  {canGoPrev && (
                    <button
                      type="button"
                      onClick={() => commitFlip('prev')}
                      aria-label="Virar para página anterior"
                      title="Página anterior (ou arraste da esquerda para a direita)"
                      className="group absolute bottom-0 left-0 z-20 w-16 h-16 flex items-end justify-start p-2 cursor-pointer focus:outline-none"
                    >
                      <span
                        aria-hidden="true"
                        className="book-corner-peel-left absolute bottom-0 left-0 w-6 h-6 group-hover:w-12 group-hover:h-12 opacity-45 group-hover:opacity-95 rounded-tr-md"
                      />
                      <ChevronLeft className={`relative z-10 w-4 h-4 opacity-50 group-hover:opacity-100 transition-opacity ${palette.accentText}`} />
                    </button>
                  )}
                </div>

                {/* Central Spine Crease Hairline */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1px] z-10 ${
                    theme === 'dark' ? 'bg-black/70' : 'bg-stone-400/50'
                  }`}
                />

                {/* Right Static Page */}
                <div className="relative w-1/2 h-full overflow-hidden">
                  {renderPageContent(staticRightPage, 'right')}
                  {flipState && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(to right, rgba(0,0,0,0.48), rgba(0,0,0,0.08) 55%, transparent)',
                        opacity:
                          flipState.direction === 'next'
                            ? Math.max(0, (0.65 - flipProgress) * 0.8)
                            : Math.max(0, (flipProgress - 0.45) * 0.75),
                      }}
                    />
                  )}

                  {canGoNext && (
                    <button
                      type="button"
                      onClick={() => commitFlip('next')}
                      aria-label="Virar para próxima página"
                      title="Próxima página (ou arraste da direita para a esquerda)"
                      className="group absolute bottom-0 right-0 z-20 w-16 h-16 flex items-end justify-end p-2 cursor-pointer focus:outline-none"
                    >
                      <span
                        aria-hidden="true"
                        className="book-corner-peel-right absolute bottom-0 right-0 w-7 h-7 group-hover:w-14 group-hover:h-14 opacity-55 group-hover:opacity-100 rounded-tl-md"
                      />
                      <ChevronRight className={`relative z-10 w-4 h-4 opacity-55 group-hover:opacity-100 transition-opacity ${palette.accentText}`} />
                    </button>
                  )}
                </div>

                {/* REALISTIC 3D TURNING LEAF OVERLAY (2-PAGE SPREAD) */}
                {flipState && (
                  <div
                    className={`pointer-events-none absolute top-0 bottom-0 z-30 w-1/2 book-leaf-3d ${
                      flipState.direction === 'next' ? 'left-1/2 origin-left' : 'left-0 origin-right'
                    }`}
                    style={{
                      transform: leafTransform,
                      transition: leafTransition,
                    }}
                  >
                    <div className="book-face-3d absolute inset-0 overflow-hidden shadow-2xl">
                      {renderPageContent(
                        leafFrontPage,
                        flipState.direction === 'next' ? 'right' : 'left'
                      )}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{
                          background:
                            flipState.direction === 'next'
                              ? 'linear-gradient(to left, rgba(255,255,255,0.22) 0%, rgba(0,0,0,0.06) 18%, rgba(0,0,0,0.22) 100%)'
                              : 'linear-gradient(to right, rgba(255,255,255,0.22) 0%, rgba(0,0,0,0.06) 18%, rgba(0,0,0,0.22) 100%)',
                          opacity: midFlipShadowOpacity * 2.2,
                        }}
                      />
                    </div>

                    <div className="book-face-back-3d absolute inset-0 overflow-hidden shadow-2xl">
                      {renderPageContent(
                        leafBackPage,
                        flipState.direction === 'next' ? 'left' : 'right'
                      )}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{
                          background:
                            flipState.direction === 'next'
                              ? 'linear-gradient(to right, rgba(255,255,255,0.2) 0%, rgba(0,0,0,0.05) 22%, rgba(0,0,0,0.2) 100%)'
                              : 'linear-gradient(to left, rgba(255,255,255,0.2) 0%, rgba(0,0,0,0.05) 22%, rgba(0,0,0,0.2) 100%)',
                          opacity: midFlipShadowOpacity * 2.2,
                        }}
                      />
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* SINGLE-PAGE A4 VIEW (MINISTRATION OUTLINE SHEET OR NARROW MOBILE BOOK) */
              <div className="relative w-full h-full overflow-hidden">
                {renderPageContent(staticRightPage, 'single')}

                {/* Dynamic cast shadow on underlying A4 sheet during 3D page turn */}
                {flipState && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-10"
                    style={{
                      background:
                        'linear-gradient(to right, rgba(0,0,0,0.44), rgba(0,0,0,0.1) 52%, transparent)',
                      opacity:
                        flipState.direction === 'next'
                          ? Math.max(0, (0.72 - flipProgress) * 0.78)
                          : Math.max(0, (flipProgress - 0.28) * 0.78),
                    }}
                  />
                )}

                {canGoPrev && (
                  <button
                    type="button"
                    onClick={() => commitFlip('prev')}
                    aria-label="Virar para página anterior"
                    title="Página anterior (ou arraste da esquerda para a direita)"
                    className="group absolute bottom-0 left-0 z-20 w-16 h-16 flex items-end justify-start p-2 cursor-pointer focus:outline-none"
                  >
                    <span
                      aria-hidden="true"
                      className="book-corner-peel-left absolute bottom-0 left-0 w-6 h-6 group-hover:w-12 group-hover:h-12 opacity-50 group-hover:opacity-95 rounded-tr-md"
                    />
                    <ChevronLeft className={`relative z-10 w-4 h-4 opacity-55 group-hover:opacity-100 transition-opacity ${palette.accentText}`} />
                  </button>
                )}

                {canGoNext && (
                  <button
                    type="button"
                    onClick={() => commitFlip('next')}
                    aria-label="Virar para próxima página"
                    title="Próxima página (ou arraste da direita para a esquerda)"
                    className="group absolute bottom-0 right-0 z-20 w-16 h-16 flex items-end justify-end p-2 cursor-pointer focus:outline-none"
                  >
                    <span
                      aria-hidden="true"
                      className="book-corner-peel-right absolute bottom-0 right-0 w-7 h-7 group-hover:w-14 group-hover:h-14 opacity-60 group-hover:opacity-100 rounded-tl-md"
                    />
                    <ChevronRight className={`relative z-10 w-4 h-4 opacity-55 group-hover:opacity-100 transition-opacity ${palette.accentText}`} />
                  </button>
                )}

                {/* REALISTIC SINGLE-PAGE A4 3D TURNING LEAF OVERLAY (MATCHES OPEN-BOOK PHYSICS) */}
                {flipState && (
                  <div
                    className="pointer-events-none absolute inset-0 z-30 book-leaf-3d origin-left"
                    style={{
                      transform:
                        flipState.direction === 'next'
                          ? `rotateY(${-flipState.angle}deg)`
                          : `rotateY(${-(180 - flipState.angle)}deg)`,
                      transition: leafTransition,
                    }}
                  >
                    <div className="book-face-3d absolute inset-0 overflow-hidden shadow-2xl">
                      {renderPageContent(leafFrontPage, 'single')}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(to left, rgba(255,255,255,0.22) 0%, rgba(0,0,0,0.06) 20%, rgba(0,0,0,0.24) 100%)',
                          opacity: midFlipShadowOpacity * 2.2,
                        }}
                      />
                    </div>

                    <div
                      className={`book-face-back-3d absolute inset-0 overflow-hidden shadow-2xl ${palette.pageBackBg}`}
                    >
                      <div
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(to right, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.04) 24%, rgba(255,255,255,0.14) 100%)',
                          opacity: Math.max(0.25, midFlipShadowOpacity * 2.2),
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CLEAN PAGINATION CONTROLS BAR */}
      <div
        className={`no-print mt-4 w-full ${
          isSingleA4 ? 'max-w-[794px]' : 'max-w-[1140px]'
        } flex items-center justify-between gap-3`}
      >
        <button
          type="button"
          onClick={() => commitFlip('prev')}
          disabled={!canGoPrev}
          className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs sm:text-sm font-semibold transition-colors disabled:opacity-35 whitespace-nowrap ${
            theme === 'dark'
              ? 'border-[#333B48] bg-[#14171D] text-[#F1F2F4] hover:bg-[#1E242E]'
              : theme === 'sepia'
                ? 'border-[#CBB590] bg-[#F8F0DF] text-[#2B2014] hover:bg-[#EFE3CA]'
                : 'border-[#CFC9BE] bg-[#FCFBF8] text-[#1E1C1A] hover:bg-[#F2EFE8]'
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Página Anterior</span>
        </button>

        <div className="flex flex-col items-center gap-1 min-w-0">
          <div className={`text-xs sm:text-sm font-mono font-semibold tabular-nums ${palette.mutedText}`}>
            {currentPageLabel}
          </div>
          <div className={`hidden sm:block text-[11px] ${palette.mutedText} opacity-80`}>
            {penEnabled
              ? 'Caneta Marca-Texto ativa · Arraste sobre o texto para destacar · Use os cantos ou botões para virar a página'
              : isSingleA4
                ? 'Esboço de Ministração A4 (210×297 mm) · Arraste o canto ou use as setas para virar a folha'
                : 'Livro aberto · Arraste o canto da página ou use as setas para folhear · Toque nas referências para abrir'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => commitFlip('next')}
          disabled={!canGoNext}
          className={`min-h-[42px] inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-colors disabled:opacity-35 whitespace-nowrap ${
            theme === 'dark'
              ? 'bg-[#F6C85F] text-[#07080B] hover:bg-[#FAD680]'
              : theme === 'sepia'
                ? 'bg-[#7A3E12] text-[#FCFBF8] hover:opacity-90'
                : 'bg-[#1E3A5F] text-white hover:opacity-90'
          }`}
        >
          <span>Próxima Página</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
