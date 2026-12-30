import React, { useEffect, useMemo } from 'react';
import { Copy, Music, X } from 'lucide-react';
import { VerseRefButton } from './VerseRefButton';
import { getHymnById } from '../data/hymns';
import { shareOrCopyText } from '../utils/exportHelpers';

interface HymnModalProps {
  hymnId: string | null;
  onClose: () => void;
  onOpenVerse: (reference: string) => void;
  onNotify: (msg: string) => void;
}

export const HymnModal: React.FC<HymnModalProps> = ({
  hymnId,
  onClose,
  onOpenVerse,
  onNotify,
}) => {
  const hymn = useMemo(() => (hymnId ? getHymnById(hymnId) ?? null : null), [hymnId]);

  useEffect(() => {
    if (!hymnId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [hymnId, onClose]);

  if (!hymn) return null;

  const formatPlainLyrics = () => {
    const lines: string[] = [
      `${hymn.hinario} nº ${hymn.number} — ${hymn.title}`,
      `Inspiração bíblica: ${hymn.biblicalInspiration}`,
      '',
    ];
    hymn.verses.forEach((stanza, idx) => {
      lines.push(`${idx + 1}.`);
      lines.push(...stanza);
      lines.push('');
      if (idx === 0 && hymn.chorus && hymn.chorus.length > 0) {
        lines.push('Coro:');
        lines.push(...hymn.chorus);
        lines.push('');
      }
    });
    return lines.join('\n').trim();
  };

  const handleCopyLyrics = async () => {
    const res = await shareOrCopyText(`${hymn.hinario} ${hymn.number} — ${hymn.title}`, formatPlainLyrics());
    onNotify(res === 'copied' ? 'Letra do hino copiada.' : 'Letra do hino compartilhada.');
  };

  return (
    <div
      className="no-print fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="hymn-modal-title"
    >
      <div
        className="w-full max-w-xl max-h-[88vh] flex flex-col rounded-2xl border border-stone-200 dark:border-stone-800 bg-[#FAF8F5] dark:bg-[#16191E] text-stone-900 dark:text-stone-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-start justify-between gap-4 bg-white dark:bg-[#1A1D22]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
              <Music className="w-3.5 h-3.5 text-[#1E3A5F] dark:text-[#D4A359] shrink-0" />
              <span className="font-mono font-semibold text-[#1E3A5F] dark:text-[#D4A359] tabular-nums">
                {hymn.hinario} · nº {hymn.number}
              </span>
              <span aria-hidden="true">·</span>
              <span>{hymn.occasion}</span>
            </div>
            <h2
              id="hymn-modal-title"
              className="mt-1 font-editorial text-2xl font-semibold text-stone-900 dark:text-stone-100 leading-tight"
            >
              {hymn.title}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
              <span>Inspiração bíblica:</span>
              <VerseRefButton
                reference={hymn.biblicalInspiration}
                onOpenVerse={onOpenVerse}
                className="text-xs font-semibold"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors shrink-0"
            aria-label="Fechar letra do hino"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Lyrics */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {hymn.verses.map((stanza, idx) => (
            <React.Fragment key={idx}>
              <div className="flex gap-3.5">
                <span className="font-mono text-xs font-semibold text-[#1E3A5F] dark:text-[#D4A359] tabular-nums pt-1 shrink-0 w-5">
                  {idx + 1}.
                </span>
                <p className="font-editorial text-base sm:text-lg leading-relaxed text-stone-900 dark:text-stone-100">
                  {stanza.map((line, lIdx) => (
                    <React.Fragment key={lIdx}>
                      {line}
                      {lIdx < stanza.length - 1 && <br />}
                    </React.Fragment>
                  ))}
                </p>
              </div>

              {idx === 0 && hymn.chorus && hymn.chorus.length > 0 && (
                <div className="py-4 border-y border-stone-200 dark:border-stone-800 pl-8">
                  <div className="text-xs font-sans font-semibold text-[#854D0E] dark:text-[#D4A359] mb-1.5">
                    Coro
                  </div>
                  <p className="font-editorial italic text-base sm:text-lg leading-relaxed text-stone-800 dark:text-stone-200">
                    {hymn.chorus.map((line, cIdx) => (
                      <React.Fragment key={cIdx}>
                        {line}
                        {cIdx < hymn.chorus!.length - 1 && <br />}
                      </React.Fragment>
                    ))}
                  </p>
                </div>
              )}
            </React.Fragment>
          ))}

          <p className="pt-3 border-t border-stone-200 dark:border-stone-800 text-xs text-stone-500 dark:text-stone-400">
            {hymn.author}
          </p>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1A1D22] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleCopyLyrics}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-stone-700 px-3.5 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            Copiar letra
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg bg-[#1E3A5F] dark:bg-[#D4A359] px-4 py-2 text-xs font-medium text-white dark:text-[#121417] hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
