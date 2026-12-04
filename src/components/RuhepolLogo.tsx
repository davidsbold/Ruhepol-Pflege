import React from 'react';

export interface RuhepolLogoProps {
  variant?: 'header' | 'hero' | 'print';
  subBrand?: 'pflege' | 'balance';
  layout?: 'horizontal' | 'stacked';
  createdAtLabel?: string;
  className?: string;
}

/**
 * Offizielle Marken-Komponente „Ruhepol Pflege“ / „Ruhepol Balance“
 * ------------------------------------------------------------------
 * - Exaktes Signet (viewBox 0 0 40 40): Nach oben geöffneter tannengrüner Kreisbogen (#1A3A34,
 *   strokeWidth 2.1, strokeLinecap="round"), der den warmen Terrakotta-Ruhepol-Punkt (#C2593F)
 *   sanft in der unteren Schale hält.
 * - Wortmarke: „Ruhepol“ in Fraunces (#1A3A34) + „Pflege“ bzw. „Balance“ in Plus Jakarta Sans (#57534E).
 * - variant="hero": Zeigt zusätzlich den Untertitel „Pflege ordnen. Kraft behalten.“.
 * - variant="print": Kompakte Druck-Kopfzeile mit Erstellungsdatum.
 */
export const RuhepolSignetSvg: React.FC<{ className?: string }> = ({ className = 'w-8 h-8 shrink-0' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M 29.64 8.51 A 15 15 0 1 1 10.36 8.51"
      stroke="#1A3A34"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <circle cx="20" cy="26.5" r="3.3" fill="#C2593F" />
  </svg>
);

export const RuhepolLogo: React.FC<RuhepolLogoProps> = ({
  variant = 'header',
  subBrand = 'pflege',
  layout = 'horizontal',
  createdAtLabel,
  className = '',
}) => {
  const subBrandText = subBrand === 'balance' ? 'Balance' : 'Pflege';
  const todayLabel =
    createdAtLabel ||
    new Date().toLocaleDateString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });

  if (variant === 'print') {
    return (
      <div
        aria-label={`Ruhepol ${subBrandText} Druckkopf`}
        className={`flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1C1917]/[0.08] ${className}`}
      >
        <div className="inline-flex items-center gap-2.5">
          <RuhepolSignetSvg className="w-8 h-8 shrink-0" />
          <div className="flex flex-col">
            <span className="inline-flex items-baseline gap-1.5 leading-none">
              <span className="font-display font-medium text-base text-[#1A3A34] tracking-[-0.02em]">
                Ruhepol
              </span>
              <span className="font-sans font-medium text-xs uppercase text-[#57534E] tracking-[0.14em]">
                {subBrandText}
              </span>
            </span>
            <span className="text-[11px] text-[#57534E] mt-0.5">
              Pflege ordnen. Kraft behalten.
            </span>
          </div>
        </div>

        <span className="text-[11px] font-mono tabular-nums text-[#57534E]">
          Erstellt am {todayLabel}
        </span>
      </div>
    );
  }

  if (variant === 'hero') {
    if (layout === 'stacked') {
      return (
        <div
          aria-label={`Ruhepol ${subBrandText} – Pflege ordnen. Kraft behalten.`}
          className={`inline-flex flex-col items-center text-center ${className}`}
        >
          <RuhepolSignetSvg className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 mb-1.5" />
          <span className="font-display font-medium text-2xl sm:text-3xl text-[#1A3A34] tracking-[-0.02em] leading-none">
            Ruhepol
          </span>
          <span className="font-sans font-normal text-xs sm:text-sm text-[#57534E] tracking-[0.2em] mt-1">
            {subBrandText}
          </span>
          <span className="text-xs sm:text-sm font-normal text-[#57534E] mt-2 tracking-[0.005em]">
            Pflege ordnen. Kraft behalten.
          </span>
        </div>
      );
    }

    return (
      <div
        aria-label={`Ruhepol ${subBrandText} – Pflege ordnen. Kraft behalten.`}
        className={`inline-flex items-center gap-3 ${className}`}
      >
        <RuhepolSignetSvg className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" />
        <div className="flex flex-col">
          <span className="inline-flex items-baseline gap-2 leading-none">
            <span className="font-display font-medium text-xl sm:text-2xl text-[#1A3A34] tracking-[-0.02em]">
              Ruhepol
            </span>
            <span className="font-sans font-normal text-sm sm:text-base text-[#57534E] tracking-[0.14em]">
              {subBrandText}
            </span>
          </span>
          <span className="text-xs sm:text-sm font-normal text-[#57534E] mt-1 tracking-[0.005em]">
            Pflege ordnen. Kraft behalten.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-label={`Ruhepol ${subBrandText}`}
      className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}
    >
      <RuhepolSignetSvg className="w-7 h-7 sm:w-8 sm:h-8 shrink-0" />
      <span className="inline-flex items-baseline gap-1.5 leading-none whitespace-nowrap">
        <span className="font-display font-medium text-lg sm:text-xl text-[#1A3A34] tracking-[-0.02em]">
          Ruhepol
        </span>
        <span className="font-sans font-normal text-sm sm:text-base text-[#57534E] tracking-[0.12em]">
          {subBrandText}
        </span>
      </span>
    </div>
  );
};
