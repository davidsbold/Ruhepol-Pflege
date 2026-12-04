import React from 'react';

export interface BrandLogoProps {
  className?: string;
  compact?: boolean;
}

/**
 * BARMER (barmer, aktiv)
 * Charakteristisches BARMER-Grün (#74B928 als Marken-Akzent, #1F4E1E für kontraststarken Text auf #F2F9EC),
 * modernes, freundlich gerundetes SVG-Emblem + „BARMER“-Wortmarke.
 * 1:1 gegen offizielle Vektor-SVG-Datei austauschbar.
 */
export const BarmerBrandLogo: React.FC<BrandLogoProps> = ({ className = '', compact = false }) => {
  if (compact) {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="BARMER Emblem"
        className={`h-5 w-5 shrink-0 ${className}`}
      >
        <rect x="1" y="1" width="30" height="30" rx="8" fill="#74B928" />
        <path
          d="M9.5 19.5C11.5 14.5 15.5 11.5 22.5 11.5"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M9.5 23C13 19.5 17 17.5 22.5 17.5"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="11.5" cy="11.5" r="2.2" fill="#FFFFFF" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 164 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="BARMER Pflegekasse Logo"
      className={`h-8 w-auto shrink-0 ${className}`}
    >
      {/* Freundlich gerundetes BARMER-Emblem */}
      <g data-logo-part="emblem">
        <rect x="2" y="2" width="32" height="32" rx="9" fill="#74B928" />
        <path
          d="M10 21C12.2 15.6 16.5 12.4 24 12.4"
          stroke="#FFFFFF"
          strokeWidth="2.7"
          strokeLinecap="round"
        />
        <path
          d="M10 24.8C13.8 21 18.2 18.8 24 18.8"
          stroke="#FFFFFF"
          strokeWidth="2.7"
          strokeLinecap="round"
        />
        <circle cx="12.2" cy="12.2" r="2.3" fill="#FFFFFF" />
      </g>
      {/* Gestochen scharfe BARMER-Wortmarke */}
      <g data-logo-part="wordmark">
        <text
          x="43"
          y="21"
          fill="#1F4E1E"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="800"
          fontSize="16.5"
          letterSpacing="0.06em"
        >
          BARMER
        </text>
        <text
          x="43.5"
          y="31.5"
          fill="#1F4E1E"
          fillOpacity="0.82"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="600"
          fontSize="8.5"
          letterSpacing="0.04em"
        >
          PFLEGEKASSE
        </text>
      </g>
    </svg>
  );
};

/**
 * AOK Bayern (aok_bayern, bald verfügbar)
 * Offizielles AOK-Grün (#005E3F auf #EBF4F0), SVG-Lebensbaum-Symbol + „AOK Bayern“-Wortmarke.
 */
export const AokBayernBrandLogo: React.FC<BrandLogoProps> = ({ className = '', compact = false }) => {
  if (compact) {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="AOK Bayern Lebensbaum Emblem"
        className={`h-5 w-5 shrink-0 ${className}`}
      >
        <rect x="1" y="1" width="30" height="30" rx="8" fill="#005E3F" />
        {/* Lebensbaum-Symbol */}
        <path
          d="M16 24.5V13.5M16 17.5L12 14M16 16.5L20 13"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <circle cx="16" cy="9.5" r="2.2" fill="#FFFFFF" />
        <circle cx="11" cy="12" r="2" fill="#FFFFFF" />
        <circle cx="21" cy="12" r="2" fill="#FFFFFF" />
        <circle cx="9.5" cy="16.5" r="1.8" fill="#FFFFFF" />
        <circle cx="22.5" cy="16.5" r="1.8" fill="#FFFFFF" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 176 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="AOK Bayern Logo"
      className={`h-8 w-auto shrink-0 ${className}`}
    >
      {/* Lebensbaum-Emblem */}
      <g data-logo-part="emblem">
        <rect x="2" y="2" width="32" height="32" rx="9" fill="#005E3F" />
        <path
          d="M18 26.5V14.5M18 19L13.5 15.2M18 18L22.5 14.2"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="18" cy="10.2" r="2.3" fill="#FFFFFF" />
        <circle cx="12.6" cy="12.8" r="2.1" fill="#FFFFFF" />
        <circle cx="23.4" cy="12.8" r="2.1" fill="#FFFFFF" />
        <circle cx="10.8" cy="17.6" r="1.9" fill="#FFFFFF" />
        <circle cx="25.2" cy="17.6" r="1.9" fill="#FFFFFF" />
      </g>
      {/* Wortmarke AOK Bayern */}
      <g data-logo-part="wordmark">
        <text
          x="43"
          y="21"
          fill="#005E3F"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="800"
          fontSize="16.5"
          letterSpacing="0.04em"
        >
          AOK Bayern
        </text>
        <text
          x="43.5"
          y="31.5"
          fill="#005E3F"
          fillOpacity="0.8"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="600"
          fontSize="8.5"
          letterSpacing="0.03em"
        >
          DIE GESUNDHEITSKASSE
        </text>
      </g>
    </svg>
  );
};

/**
 * Techniker Krankenkasse (tk, bald verfügbar)
 * Charakteristisches TK-Blau (#009EE3 als Rahmen-Akzent, #004C73 als Text auf #EBF7FD),
 * quadratisches Rahmen-SVG mit „TK“ + „Die Techniker“.
 */
export const TkBrandLogo: React.FC<BrandLogoProps> = ({ className = '', compact = false }) => {
  if (compact) {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="TK Emblem"
        className={`h-5 w-5 shrink-0 ${className}`}
      >
        <rect
          x="2.2"
          y="2.2"
          width="27.6"
          height="27.6"
          rx="6"
          fill="#FFFFFF"
          stroke="#009EE3"
          strokeWidth="2.8"
        />
        <text
          x="16"
          y="20.5"
          textAnchor="middle"
          fill="#004C73"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="800"
          fontSize="12.5"
          letterSpacing="0.02em"
        >
          TK
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 182 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="TK Die Techniker Logo"
      className={`h-8 w-auto shrink-0 ${className}`}
    >
      {/* Quadratisches Rahmen-SVG mit TK */}
      <g data-logo-part="emblem">
        <rect
          x="2.5"
          y="2.5"
          width="31"
          height="31"
          rx="7"
          fill="#FFFFFF"
          stroke="#009EE3"
          strokeWidth="2.8"
        />
        <text
          x="18"
          y="22.8"
          textAnchor="middle"
          fill="#004C73"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="800"
          fontSize="13.5"
          letterSpacing="0.02em"
        >
          TK
        </text>
      </g>
      {/* Wortmarke Die Techniker */}
      <g data-logo-part="wordmark">
        <text
          x="44"
          y="21"
          fill="#004C73"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="800"
          fontSize="15.5"
          letterSpacing="0.01em"
        >
          Die Techniker
        </text>
        <text
          x="44.5"
          y="31.5"
          fill="#004C73"
          fillOpacity="0.82"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="600"
          fontSize="8.5"
          letterSpacing="0.03em"
        >
          TECHNIKER KRANKENKASSE
        </text>
      </g>
    </svg>
  );
};

/**
 * DAK-Gesundheit (dak, bald verfügbar)
 * Charakteristisches DAK-Blau (#007AC2 auf #EBF4FB), SVG-Emblem + „DAK-Gesundheit“.
 */
export const DakBrandLogo: React.FC<BrandLogoProps> = ({ className = '', compact = false }) => {
  if (compact) {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="DAK-Gesundheit Emblem"
        className={`h-5 w-5 shrink-0 ${className}`}
      >
        <rect x="1" y="1" width="30" height="30" rx="8" fill="#007AC2" />
        <path
          d="M16 7.5V24.5M7.5 16H24.5M10.5 10.5L21.5 21.5M21.5 10.5L10.5 21.5"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="16" cy="16" r="3.2" fill="#007AC2" stroke="#FFFFFF" strokeWidth="2" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 192 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="DAK-Gesundheit Logo"
      className={`h-8 w-auto shrink-0 ${className}`}
    >
      {/* DAK SVG-Emblem */}
      <g data-logo-part="emblem">
        <rect x="2" y="2" width="32" height="32" rx="9" fill="#007AC2" />
        <path
          d="M18 8.5V27.5M8.5 18H27.5M11.6 11.6L24.4 24.4M24.4 11.6L11.6 24.4"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <circle cx="18" cy="18" r="3.6" fill="#007AC2" stroke="#FFFFFF" strokeWidth="2.1" />
      </g>
      {/* Wortmarke DAK-Gesundheit */}
      <g data-logo-part="wordmark">
        <text
          x="43"
          y="21"
          fill="#007AC2"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="800"
          fontSize="15.5"
          letterSpacing="0.01em"
        >
          DAK-Gesundheit
        </text>
        <text
          x="43.5"
          y="31.5"
          fill="#007AC2"
          fillOpacity="0.85"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="600"
          fontSize="8.5"
          letterSpacing="0.03em"
        >
          PFLEGEKASSE
        </text>
      </g>
    </svg>
  );
};

/**
 * Private Pflegeversicherung / MEDICPROOF (privat / pkv_medicproof, bald verfügbar)
 * Ruhiges Anthrazit-Blau (#334155 auf #F1F5F9), schlichtes Schild-/Dokument-SVG.
 */
export const PrivatMedicproofBrandLogo: React.FC<BrandLogoProps> = ({
  className = '',
  compact = false,
}) => {
  if (compact) {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Private Pflegeversicherung MEDICPROOF Emblem"
        className={`h-5 w-5 shrink-0 ${className}`}
      >
        <rect x="1" y="1" width="30" height="30" rx="8" fill="#334155" />
        <path
          d="M16 6.8L23 9.8V15.8C23 20.3 20 23.9 16 25.4C12 23.9 9 20.3 9 15.8V9.8L16 6.8Z"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M13 16.2L15.2 18.4L19.4 13.8"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 212 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Private Pflegeversicherung MEDICPROOF Logo"
      className={`h-8 w-auto shrink-0 ${className}`}
    >
      {/* Schlichtes Schild-/Dokument-SVG */}
      <g data-logo-part="emblem">
        <rect x="2" y="2" width="32" height="32" rx="9" fill="#334155" />
        <path
          d="M18 7.5L25.5 10.6V16.8C25.5 21.7 22.3 25.5 18 27.1C13.7 25.5 10.5 21.7 10.5 16.8V10.6L18 7.5Z"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M14.8 17.5L17.1 19.8L21.6 14.9"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      {/* Wortmarke Private Pflege / MEDICPROOF */}
      <g data-logo-part="wordmark">
        <text
          x="43"
          y="20.5"
          fill="#334155"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="800"
          fontSize="14.5"
          letterSpacing="0.01em"
        >
          PKV · MEDICPROOF
        </text>
        <text
          x="43.5"
          y="31.5"
          fill="#334155"
          fillOpacity="0.82"
          fontFamily="'Plus Jakarta Sans', sans-serif"
          fontWeight="600"
          fontSize="8.5"
          letterSpacing="0.03em"
        >
          PRIVATE PFLEGEVERSICHERUNG
        </text>
      </g>
    </svg>
  );
};
