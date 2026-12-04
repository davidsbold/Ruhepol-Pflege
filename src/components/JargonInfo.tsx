import React, { useState } from 'react';
import { Info, X } from 'lucide-react';

interface JargonInfoProps {
  term: string;
  explanation: string;
  compact?: boolean;
}

export const JargonInfo: React.FC<JargonInfoProps> = ({ term, explanation, compact = false }) => {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex items-center no-print">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`Fachbegriff erklären: ${term}`}
        title={`Fachinfo: ${term}`}
        className="jargon-tooltip-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1A3A34] hover:text-[#122925] rounded-full border border-[#1C1917]/[0.08] bg-[#FCFBF8] hover:bg-[#EAE4D7]/60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A3A34] whitespace-nowrap shrink-0"
      >
        <Info className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
        <span>{compact ? 'Info' : 'Fachinfo'}</span>
      </button>

      {open && (
        <span
          role="region"
          aria-label={`Erklärung zu ${term}`}
          className="block mt-2 sm:mt-0 sm:absolute sm:right-0 sm:top-full sm:z-30 sm:w-80 p-5 bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl shadow-[0_2px_14px_rgba(28,25,23,0.04)] text-xs text-[#57534E] leading-relaxed"
        >
          <span className="flex items-start justify-between gap-2 mb-2 pb-2 border-b border-[#1C1917]/[0.06]">
            <strong className="font-semibold text-sm text-[#1C1917]">{term}</strong>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fachinfo schließen"
              className="jargon-tooltip-btn text-[#57534E] hover:text-[#1C1917] p-1.5 rounded-xl hover:bg-[#EAE4D7]/60 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </span>
          <span className="block text-[#57534E] leading-relaxed">{explanation}</span>
        </span>
      )}
    </span>
  );
};
