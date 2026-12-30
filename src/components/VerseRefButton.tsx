import React from 'react';
import { splitReferences } from '../data/verseDictionary';
import { TextHighlight } from '../types';
import { useHighlighter } from './HighlighterContext';

interface VerseRefButtonProps {
  reference: string;
  onOpenVerse: (reference: string) => void;
  className?: string;
}

export const VerseRefButton: React.FC<VerseRefButtonProps> = ({
  reference,
  onOpenVerse,
  className = '',
}) => {
  const parts = splitReferences(reference);
  if (parts.length === 0) return null;

  return (
    <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
      {parts.map((part, idx) => (
        <React.Fragment key={`${part}-${idx}`}>
          {idx > 0 && (
            <span aria-hidden="true" className="text-stone-400">
              ·
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenVerse(part);
            }}
            title={`Ler texto e explanação de ${part}`}
            className={`font-mono text-[#1E3A5F] dark:text-[#D4A359] underline decoration-[#1E3A5F]/35 dark:decoration-[#D4A359]/40 underline-offset-2 hover:decoration-current transition-colors cursor-pointer ${className}`}
          >
            {part}
          </button>
        </React.Fragment>
      ))}
    </span>
  );
};

interface VerseRefListProps {
  references: string[];
  onOpenVerse: (reference: string) => void;
  label?: string;
  className?: string;
}

export const VerseRefList: React.FC<VerseRefListProps> = ({
  references,
  onOpenVerse,
  label,
  className = '',
}) => {
  const flattened = references.flatMap((r) => splitReferences(r));
  if (flattened.length === 0) return null;

  return (
    <div className={`flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs ${className}`}>
      {label && <span className="text-stone-500 dark:text-stone-400 mr-0.5">{label}</span>}
      {flattened.map((ref, idx) => (
        <React.Fragment key={`${ref}-${idx}`}>
          {idx > 0 && (
            <span aria-hidden="true" className="text-stone-400">
              ·
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenVerse(ref);
            }}
            title={`Ler texto e explanação de ${ref}`}
            className="font-mono text-[#1E3A5F] dark:text-[#D4A359] underline decoration-[#1E3A5F]/35 dark:decoration-[#D4A359]/40 underline-offset-2 hover:decoration-current transition-colors cursor-pointer"
          >
            {ref}
          </button>
        </React.Fragment>
      ))}
    </div>
  );
};

// Ordered longest-first so full names match before short abbreviations.
// Case-sensitive to prevent matching common lowercase words ("os", "am", "em", "no").
const BIBLE_BOOK_NAMES = [
  '1 Tessalonicenses', '2 Tessalonicenses', '1 Coríntios', '2 Coríntios',
  '1 Crônicas', '2 Crônicas', '1 Timóteo', '2 Timóteo', '1 Samuel', '2 Samuel',
  '1 Reis', '2 Reis', '1 Pedro', '2 Pedro', '1 João', '2 João', '3 João',
  '1 Ts', '2 Ts', '1 Co', '2 Co', '1 Cr', '2 Cr', '1 Tm', '2 Tm', '1 Sm', '2 Sm',
  '1 Rs', '2 Rs', '1 Pe', '2 Pe', '1 Jo', '2 Jo', '3 Jo',
  'Deuteronômio', 'Eclesiastes', 'Lamentações', 'Filipenses', 'Colossenses',
  'Apocalipse', 'Cantares', 'Provérbios', 'Zacarias', 'Malaquias', 'Sofonias',
  'Habacuque', 'Ezequiel', 'Jeremias', 'Neemias', 'Levítico', 'Números',
  'Gênesis', 'Gálatas', 'Efésios', 'Filemom', 'Hebreus', 'Romanos', 'Mateus',
  'Marcos', 'Lucas', 'Isaías', 'Daniel', 'Oséias', 'Obadias', 'Miqueias',
  'Salmos', 'Salmo', 'Juízes', 'Josué', 'Êxodo', 'Exodo', 'Esdras', 'Ester',
  'Tiago', 'Judas', 'Jonas', 'Naum', 'Ageu', 'Joel', 'Amós', 'Rute', 'Atos',
  'João', 'Tito', 'Jó',
  'Dt', 'Ec', 'Lm', 'Fp', 'Cl', 'Ap', 'Ct', 'Pv', 'Zc', 'Ml', 'Sf', 'Hc', 'Ez',
  'Jr', 'Ne', 'Lv', 'Nm', 'Gn', 'Gl', 'Ef', 'Fm', 'Hb', 'Rm', 'Mt', 'Mc', 'Lc',
  'Is', 'Dn', 'Os', 'Ob', 'Mq', 'Sl', 'Jz', 'Js', 'Êx', 'Ex', 'Ed', 'Et', 'Tg',
  'Jd', 'Jn', 'Na', 'Ag', 'Jl', 'Am', 'Rt', 'At', 'Jo', 'Tt',
];

const ESCAPED_BOOKS = BIBLE_BOOK_NAMES.map((b) =>
  b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
).join('|');

const INLINE_REF_PATTERN = new RegExp(
  `(^|[^\\p{L}\\p{N}])((?:${ESCAPED_BOOKS})\\s+\\d{1,3}(?:[.:]\\d{1,3}(?:\\s*[-–]\\s*\\d{1,3})?(?:\\s*,\\s*\\d{1,3}(?:\\s*[-–]\\s*\\d{1,3})?)*)?)`,
  'gu'
);

function renderBiblicalRefsInSegment(
  segment: string,
  keyPrefix: string,
  onOpenVerse: (reference: string) => void,
  buttonClassName: string
): React.ReactNode {
  if (!segment) return null;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;

  INLINE_REF_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = INLINE_REF_PATTERN.exec(segment)) !== null) {
    const leadingSep = match[1] ?? '';
    const refText = match[2];
    const refStart = match.index + leadingSep.length;

    if (refStart > lastIndex) {
      nodes.push(segment.slice(lastIndex, refStart));
    }

    nodes.push(
      <button
        key={`${keyPrefix}-ref-${refStart}-${refText}`}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onOpenVerse(refText.trim());
        }}
        title={`Ler texto e explanação de ${refText.trim()}`}
        className={`inline font-mono text-[0.92em] text-[#1E3A5F] dark:text-[#D4A359] underline decoration-[#1E3A5F]/40 dark:decoration-[#D4A359]/45 underline-offset-2 hover:decoration-current transition-colors cursor-pointer ${buttonClassName}`}
      >
        {refText}
      </button>
    );

    lastIndex = refStart + refText.length;
  }

  if (lastIndex === 0) return segment;
  if (lastIndex < segment.length) {
    nodes.push(segment.slice(lastIndex));
  }
  return nodes;
}

interface HighlightSpan {
  start: number;
  end: number;
  highlight: TextHighlight;
}

function findHighlightSpans(text: string, highlights: TextHighlight[]): HighlightSpan[] {
  if (!text || highlights.length === 0) return [];

  // Sort longest quotes first so broader highlights take precedence cleanly
  const ordered = [...highlights].sort((a, b) => b.quote.length - a.quote.length);
  const occupied: { start: number; end: number }[] = [];
  const spans: HighlightSpan[] = [];

  for (const hl of ordered) {
    const q = hl.quote.trim();
    if (q.length < 2) continue;
    const escaped = q
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\s+/g, '\\s+');
    let regex: RegExp;
    try {
      regex = new RegExp(escaped, 'gi');
    } catch {
      continue;
    }

    let m: RegExpExecArray | null;
    while ((m = regex.exec(text)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      if (end <= start) break;

      const overlaps = occupied.some((o) => start < o.end && end > o.start);
      if (!overlaps) {
        occupied.push({ start, end });
        spans.push({ start, end, highlight: hl });
      }
    }
  }

  return spans.sort((a, b) => a.start - b.start);
}

interface RichBiblicalTextProps {
  text: string;
  onOpenVerse: (reference: string) => void;
  buttonClassName?: string;
}

export const RichBiblicalText: React.FC<RichBiblicalTextProps> = ({
  text,
  onOpenVerse,
  buttonClassName = '',
}) => {
  const highlighter = useHighlighter();

  if (!text) return null;

  const docHighlights = highlighter?.docHighlights ?? [];
  const spans = docHighlights.length > 0 ? findHighlightSpans(text, docHighlights) : [];

  if (spans.length === 0) {
    return <>{renderBiblicalRefsInSegment(text, 'seg', onOpenVerse, buttonClassName)}</>;
  }

  const output: React.ReactNode[] = [];
  let cursor = 0;

  spans.forEach((span, idx) => {
    if (span.start > cursor) {
      output.push(
        <React.Fragment key={`plain-${idx}`}>
          {renderBiblicalRefsInSegment(
            text.slice(cursor, span.start),
            `p-${idx}`,
            onOpenVerse,
            buttonClassName
          )}
        </React.Fragment>
      );
    }

    const highlightedSlice = text.slice(span.start, span.end);
    const hl = span.highlight;
    output.push(
      <mark
        key={`hl-${hl.id}-${span.start}`}
        onClick={(e) => {
          e.stopPropagation();
          highlighter?.openInspector(hl.id);
        }}
        title={
          hl.note
            ? `Anotação: ${hl.note} (clique para editar ou remover)`
            : 'Destaque salvo — clique para adicionar nota, trocar cor ou remover'
        }
        className={`minister-highlight-mark minister-highlight-${hl.color}`}
      >
        {renderBiblicalRefsInSegment(highlightedSlice, `h-${idx}`, onOpenVerse, buttonClassName)}
        {hl.note && (
          <span
            aria-label="Possui anotação"
            className="inline-block ml-1 align-super text-[0.68em] font-mono font-bold opacity-85"
          >
            ✎
          </span>
        )}
      </mark>
    );

    cursor = span.end;
  });

  if (cursor < text.length) {
    output.push(
      <React.Fragment key="plain-tail">
        {renderBiblicalRefsInSegment(text.slice(cursor), 'tail', onOpenVerse, buttonClassName)}
      </React.Fragment>
    );
  }

  return <>{output}</>;
};


