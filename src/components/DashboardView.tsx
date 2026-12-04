import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  ChevronRight,
  AlertTriangle,
  Sparkles,
  Compass,
  HeartHandshake,
  X,
} from 'lucide-react';
import {
  CARE_FUND_REGISTRY,
  CareProfile,
  DocumentFolderId,
  calculate25WorkdaysTracker,
  calculateBavarianBenefits,
  getCareFundConfig,
  getPhaseCompanionSignal,
} from '../utils/careLogic';
import { MilestonePathBar, buildMilestonePath } from './MilestonePathBar';
import { SmartEventCaptureCard } from './SmartEventCaptureCard';

export type ActiveModuleTab =
  | 'dashboard'
  | 'interview'
  | 'documents'
  | 'home_package'
  | 'caregiver_therapy';

interface DashboardViewProps {
  profile: CareProfile;
  onNavigate: (tab: ActiveModuleTab, interviewCursor?: number) => void;
  onNavigateToFolder?: (folderId: DocumentFolderId) => void;
  onStartExpressSetup: () => void;
  onUpdateProfile: (profile: CareProfile) => void;
  onSwitchToDemoProfile: () => void;
  onSwitchToOwnProfile: () => void;
  isValueTourActive?: boolean;
  onCompleteValueTour?: () => void;
}

const VALUE_TOUR_STEPS: {
  stepNum: 1 | 2 | 3;
  stepLabel: string;
  title: string;
  sentenceOne: string;
  sentenceTwo: string;
}[] = [
  {
    stepNum: 1,
    stepLabel: 'Schritt 1 von 3',
    title: 'Fokus-Karte: Dein nächster Schritt heute',
    sentenceOne:
      'Hier steht immer nur der eine kleine Schritt, der heute für euch zählt – ganz ohne Behörden-Überforderung.',
    sentenceTwo:
      'Du musst nicht alles auf einmal erledigen: Wir führen dich ruhig durch alle 5 Meilensteine.',
  },
  {
    stepNum: 2,
    stepLabel: 'Schritt 2 von 3',
    title: 'Neues Ereignis einfach festhalten',
    sentenceOne:
      'Tippe oder sprich in normaler Alltagssprache ein, was neu passiert ist (z. B. ein Sturz, ein Medikament oder ein Anruf der BARMER).',
    sentenceTwo:
      'Wir sortieren deine Notiz automatisch in das passende der 5 Fächer und in deinen 1-seitigen Gutachter-Spickzettel ein.',
  },
  {
    stepNum: 3,
    stepLabel: 'Schritt 3 von 3',
    title: 'Persönliche Rückfrage & Selbstfürsorge',
    sentenceOne:
      'Über „Persönliche Rückfrage“ unten rechts kannst du jederzeit Fragen in Alltagssprache stellen oder dir Antworten vorlesen lassen.',
    sentenceTwo:
      'Und im 5. Tab „Selbstfürsorge“ findest du deinen geschützten 12-Wochen-Entlastungspfad nur für dich selbst (100 % ohne KI).',
  },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  onNavigate,
  onNavigateToFolder,
  onStartExpressSetup,
  onUpdateProfile,
  isValueTourActive = false,
  onCompleteValueTour,
}) => {
  const [tourStep, setTourStep] = useState<1 | 2 | 3>(1);

  const step1Ref = useRef<HTMLElement | null>(null);
  const step2Ref = useRef<HTMLDivElement | null>(null);
  const step3Ref = useRef<HTMLElement | null>(null);

  const fundId =
    profile.careFundId ||
    getCareFundConfig(profile.kassenId || profile.insuranceProvider).careFundId;
  const kassenCfg = CARE_FUND_REGISTRY[fundId];
  const trackerInfo = calculate25WorkdaysTracker(profile.applicationTracking.submissionDate);
  const benefitSummary = calculateBavarianBenefits(profile.currentCareGrade, profile.homePackage);
  const { steps: milestoneSteps, currentStep: activeMilestone } = buildMilestonePath(
    profile,
    onNavigate
  );
  const phaseSignal = getPhaseCompanionSignal(profile);

  const readyDocsCount = profile.documents.filter((d) => d.status === 'vorhanden').length;
  const totalDocsCount = Math.max(1, profile.documents.length);
  const doneCount = milestoneSteps.filter((m) => m.status === 'done').length;

  const activeTourMeta =
    VALUE_TOUR_STEPS.find((s) => s.stepNum === tourStep) || VALUE_TOUR_STEPS[0];

  // Beim Start der Tour immer bei Schritt 1 beginnen
  useEffect(() => {
    if (isValueTourActive) {
      setTourStep(1);
    }
  }, [isValueTourActive]);

  // ESC-Taste schließt die Tour jederzeit sicher
  useEffect(() => {
    if (!isValueTourActive) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setTourStep(1);
        onCompleteValueTour?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isValueTourActive, onCompleteValueTour]);

  // Automatisches, sanftes Scrollen zum jeweiligen Ziel-Element (mit sicherem Fallback)
  useEffect(() => {
    if (!isValueTourActive) return;

    const targetEl =
      tourStep === 1
        ? step1Ref.current
        : tourStep === 2
        ? step2Ref.current
        : step3Ref.current;

    if (targetEl && typeof targetEl.scrollIntoView === 'function') {
      try {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch {
        // Fallback für ältere Browser oder Testumgebungen
        targetEl.scrollIntoView();
      }
    }
  }, [isValueTourActive, tourStep, profile.isOverwhelmedStart]);

  const handleNextTourStep = () => {
    if (tourStep < 3) {
      setTourStep((prev) => (prev + 1) as 1 | 2 | 3);
    } else {
      setTourStep(1);
      onCompleteValueTour?.();
    }
  };

  const handlePrevTourStep = () => {
    if (tourStep > 1) {
      setTourStep((prev) => (prev - 1) as 1 | 2 | 3);
    }
  };

  const handleSkipTour = () => {
    setTourStep(1);
    onCompleteValueTour?.();
  };

  return (
    <div className="space-y-7 relative">
      {/* ==================================================================== */}
      {/* VIEWPORT-SICHERES 3-PUNKTE-WERT-TOUR OVERLAY (FIXED z-[100] & z-[110]) */}
      {/* ==================================================================== */}
      {isValueTourActive && (
        <>
          {/* Hochpriorisiertes Vollbild-Backdrop: Klick schließt die Tour sofort */}
          <div
            aria-hidden="true"
            data-testid="value-tour-backdrop"
            onClick={handleSkipTour}
            className="fixed inset-0 z-[100] bg-[#1C1917]/45 backdrop-blur-[2px] transition-opacity cursor-pointer"
          />

          {/* Garantiert sichtbare, fest im Viewport verankerte Elfenbein-Erklärkarte */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Kurze Einführung ${activeTourMeta.stepLabel}`}
            data-testid="value-tour-card"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[110] bg-[#FCFBF8] rounded-2xl shadow-xl border border-[#1C1917]/10 max-w-md w-[calc(100%-2rem)] p-5 sm:p-6 space-y-4"
          >
            {/* Kopfzeile: Schritt-Anzeige in JetBrains Mono + sichtbares ×-Schließen-Icon */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-[#C2593F]/12 text-[#C2593F] text-xs font-semibold font-mono tabular-nums">
                  {activeTourMeta.stepLabel}
                </span>
                <span className="text-xs font-medium text-[#57534E]">
                  Kurze Einführung
                </span>
              </div>

              <button
                type="button"
                onClick={handleSkipTour}
                aria-label="Kurze Einführung schließen"
                title="Schließen (ESC)"
                className="p-1.5 rounded-xl text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3EFE6] inline-flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.8} />
              </button>
            </div>

            {/* Hauptinhalt: Fraunces-Überschrift + 2 kurze, beruhigende Sätze */}
            <div className="space-y-2">
              <h3 className="font-display text-lg sm:text-xl font-medium text-[#1C1917] tracking-[-0.02em] leading-snug">
                {activeTourMeta.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#1C1917] leading-relaxed">
                {activeTourMeta.sentenceOne}
              </p>
              <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                {activeTourMeta.sentenceTwo}
              </p>
            </div>

            {tourStep === 3 && (
              <div className="p-3 rounded-xl bg-[#F3EFE6] flex flex-wrap items-center justify-between gap-2 text-xs text-[#1C1917]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#1A3A34]">
                  <Compass className="w-3.5 h-3.5" strokeWidth={1.7} />
                  <span>Unten rechts: „Persönliche Rückfrage“</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-[#C2593F]">
                  <HeartHandshake className="w-3.5 h-3.5" strokeWidth={1.7} />
                  <span>5. Tab: „Selbstfürsorge“</span>
                </span>
              </div>
            )}

            {/* Fußzeile: Links „Überspringen“, rechts „Zurück“ (ab Schritt 2) und „Weiter“ / „Los geht's“ */}
            <div className="pt-3 border-t border-[#1C1917]/[0.07] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleSkipTour}
                className="px-3 py-2 rounded-xl text-xs font-medium text-[#57534E] hover:text-[#1C1917] hover:bg-[#F3EFE6] cursor-pointer transition-colors"
              >
                Überspringen
              </button>

              <div className="flex items-center gap-2">
                {tourStep > 1 && (
                  <button
                    type="button"
                    onClick={handlePrevTourStep}
                    className="px-3.5 py-2 rounded-xl bg-[#F3EFE6] hover:bg-[#EAE4D7] text-xs font-medium text-[#1C1917] inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.7} />
                    <span>Zurück</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleNextTourStep}
                  className="px-4 py-2 rounded-xl bg-[#C2593F] hover:bg-[#A84A32] text-[#FCFBF8] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>{tourStep < 3 ? 'Weiter' : "Los geht's"}</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.8} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* SANFTES BEGLEIT-SIGNAL PASSEND ZUR AKTUELLEN PHASE */}
      <section
        aria-label="Aktuelles Begleit-Signal"
        className="bg-[#EAF2ED] border border-[#2A5C45]/15 rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
      >
        <div className="flex items-start sm:items-center gap-2.5">
          <Sparkles className="w-4 h-4 text-[#2A5C45] shrink-0 mt-0.5 sm:mt-0" strokeWidth={1.8} />
          <div>
            <p className="text-xs sm:text-sm font-semibold text-[#1C1917]">
              {phaseSignal.message}
            </p>
            <p className="text-xs text-[#57534E]">{phaseSignal.subHint}</p>
          </div>
        </div>
        <span className="self-start sm:self-center px-3 py-1 rounded-full bg-[#FCFBF8] text-[#2A5C45] text-[11px] font-semibold whitespace-nowrap shrink-0">
          {phaseSignal.badgeLabel}
        </span>
      </section>

      {/* 1. LUFTIGER EDITORIAL HEADER: Ruhige Fraunces-Begrüßung (font-medium) + dezente Fall-Zeile */}
      <header className="pb-6 border-b border-[#1C1917]/[0.06] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="text-xs font-medium text-[#57534E] flex flex-wrap items-center gap-2">
            <span>Fall: {profile.displayLabel || profile.name}</span>
            {profile.relationship && profile.relationship !== profile.displayLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span>{profile.relationship}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{kassenCfg.displayName}</span>
            <span aria-hidden="true">·</span>
            <span>
              {profile.currentCareGradeStatus === 'unklar' ? (
                'Pflegegrad wird noch geklärt'
              ) : profile.currentCareGrade === 0 ? (
                'Erstantrag'
              ) : (
                <>
                  Pflegegrad <span className="font-mono tabular-nums">{profile.currentCareGrade}</span>
                </>
              )}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917] tracking-[-0.02em]">
            {profile.isOverwhelmedStart
              ? 'Atme kurz durch. Ein einziger kleiner Satz reicht für heute.'
              : 'Guten Tag. Heute zählt nur ein Schritt.'}
          </h1>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EAF2ED] text-[#2A5C45] text-xs font-medium self-start lg:self-auto">
          <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
          <span>
            <span className="font-mono tabular-nums">{doneCount}</span> von{' '}
            <span className="font-mono tabular-nums">5</span> Meilensteinen erledigt
          </span>
        </div>
      </header>

      {/* 2. ASYMMETRISCHES 2-SPALTEN-LAYOUT (DESKTOP 8 / 4) MIT WEICHEM SCHATTEN & GROSSEM WEISSRAUM */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* LINKE HAUPTSPALTE (8 SPALTEN) */}
        <div className="lg:col-span-8 space-y-7">
          {/* Wenn „Mir wächst gerade alles über den Kopf“ gewählt wurde:
              Stelle den niedrigschwelligsten 2-Minuten-Einstieg (1 Satz notieren oder einsprechen) ganz nach oben */}
          {profile.isOverwhelmedStart && (
            <div
              ref={step2Ref}
              className={
                isValueTourActive && tourStep === 2
                  ? 'ring-4 ring-[#C2593F] relative z-[105] bg-[#FCFBF8] rounded-2xl p-2 space-y-3 transition-all'
                  : 'space-y-3'
              }
            >
              <div className="p-4 sm:p-5 rounded-2xl bg-[#FCFBF8] border border-[#1C1917]/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1A3A34]">
                    <Clock className="w-3.5 h-3.5 text-[#C2593F]" strokeWidth={1.7} />
                    <span>Dein 2-Minuten-Anfang für heute · Kein Formular-Druck</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                    Notiere einfach einen einzigen Satz oder sprich kurz ein, was heute im Alltag schwer war – wir sortieren es im Hintergrund ruhig für dich ein.
                  </p>
                </div>
              </div>

              <SmartEventCaptureCard
                profile={profile}
                onUpdateProfile={onUpdateProfile}
                onNavigate={onNavigate}
                onNavigateToFolder={onNavigateToFolder}
              />
            </div>
          )}

          {/* SCHRITT 1 ZIEL-ELEMENT: FOKUS-KARTE „DEIN NÄCHSTER SCHRITT HEUTE“ */}
          <section
            ref={step1Ref}
            aria-label="Dein nächster Schritt heute"
            className={`bg-[#FCFBF8] border rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] flex flex-col justify-between gap-7 transition-all ${
              isValueTourActive && tourStep === 1
                ? 'ring-4 ring-[#C2593F] relative z-[105] bg-[#FCFBF8] border-[#C2593F]'
                : 'border-[#1C1917]/[0.07]'
            }`}
          >
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1C1917]/[0.06]">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3 py-1 rounded-full bg-[#C2593F]/12 text-[#C2593F] text-xs font-semibold">
                    Schritt <span className="font-mono tabular-nums">{activeMilestone.id}</span> von{' '}
                    <span className="font-mono tabular-nums">5</span>
                  </span>
                  <span className="text-xs font-medium text-[#57534E]">
                    Dein nächster Schritt heute
                  </span>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3EFE6] text-[#57534E] text-xs font-medium">
                  <Clock className="w-3.5 h-3.5 text-[#1A3A34]" strokeWidth={1.6} />
                  <span>{activeMilestone.durationLabel}</span>
                </span>
              </div>

              <div className="space-y-3">
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917] tracking-[-0.02em] leading-snug">
                  {activeMilestone.title}
                </h2>
                <p className="text-base text-[#57534E] leading-relaxed max-w-2xl">
                  {activeMilestone.description}
                </p>
              </div>

              {/* Ruhige Trennlinie statt verschachtelter Box-in-Box */}
              <div className="pt-4 border-t border-[#1C1917]/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#57534E]">
                <span>
                  Zuständige Stelle:{' '}
                  <strong className="font-semibold text-[#1C1917]">{kassenCfg.displayName}</strong>{' '}
                  · Begutachtung durch{' '}
                  <strong className="font-semibold text-[#1C1917]">{kassenCfg.assessorBody}</strong>
                </span>
                <span className="text-[#1A3A34] font-medium">
                  Nichts wird ohne dich verschickt
                </span>
              </div>
            </div>

            <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <button
                type="button"
                onClick={() => activeMilestone.onAction?.()}
                className="flex-1 inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#C2593F] hover:bg-[#A84A32] text-[#FCFBF8] font-medium text-base transition-colors cursor-pointer"
              >
                <span>{activeMilestone.nextActionLabel}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
              </button>

              <button
                type="button"
                onClick={onStartExpressSetup}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F3EFE6]/80 hover:bg-[#EAE4D7] text-[#1A3A34] font-medium text-sm transition-colors cursor-pointer"
              >
                <span>Alltags-Check im Fokus-Modus (2 Min.)</span>
              </button>
            </div>
          </section>

          {/* SCHRITT 2 ZIEL-ELEMENT: INTELLIGENTE EREIGNIS-EINGABE (DIREKT UNTER DER HAUPT-FOKUSKARTE, WENN NICHT BEREITS OBEN) */}
          {!profile.isOverwhelmedStart && (
            <div
              ref={step2Ref}
              className={
                isValueTourActive && tourStep === 2
                  ? 'ring-4 ring-[#C2593F] relative z-[105] bg-[#FCFBF8] rounded-2xl transition-all'
                  : ''
              }
            >
              <SmartEventCaptureCard
                profile={profile}
                onUpdateProfile={onUpdateProfile}
                onNavigate={onNavigate}
                onNavigateToFolder={onNavigateToFolder}
              />
            </div>
          )}
        </div>

        {/* RECHTE NEBENSPALTE (4 SPALTEN): Leicht gegliederte „Bilanz-Leiste“ + Selbstfürsorge-Wegweiser */}
        <aside
          ref={step3Ref}
          aria-label="Nutzen- und Sicherheits-Bilanz"
          className={`lg:col-span-4 bg-[#FCFBF8] border rounded-2xl p-6 shadow-[0_2px_14px_rgba(28,25,23,0.04)] divide-y divide-[#1C1917]/[0.06] transition-all ${
            isValueTourActive && tourStep === 3
              ? 'ring-4 ring-[#C2593F] relative z-[105] bg-[#FCFBF8] border-[#C2593F]'
              : 'border-[#1C1917]/[0.07]'
          }`}
        >
          {/* Aktive Pflegekasse mit BrandLogo, dezentem Farb-Akzent und Untertitel */}
          <div className="pb-4 space-y-3">
            <div className="flex items-stretch justify-between gap-3">
              <div className="flex items-stretch gap-3 min-w-0">
                <span
                  aria-hidden="true"
                  className="w-1 rounded-full shrink-0 my-0.5"
                  style={{ backgroundColor: kassenCfg.brandPrimaryColor }}
                />
                <div className="space-y-1.5 min-w-0">
                  <div
                    className="inline-flex items-center px-3 py-1.5 rounded-xl"
                    style={{ backgroundColor: kassenCfg.brandSoftBg }}
                  >
                    <kassenCfg.BrandLogo className="h-7 w-auto" />
                  </div>
                  <p className="text-[11px] font-medium text-[#57534E] leading-snug">
                    Ruhepol Pflege ist ein unabhängiger Begleiter · Ausgerichtet auf Ihre Kasse
                  </p>
                </div>
              </div>

              <span className="self-start text-xs font-medium text-[#1A3A34] px-3 py-1 rounded-full bg-[#F3EFE6] whitespace-nowrap shrink-0">
                PG <span className="font-mono tabular-nums">{profile.currentCareGrade}</span>
              </span>
            </div>

            <div className="pt-1 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#1C1917]">
                Nutzen- &amp; Sicherheits-Kompass
              </h3>
              <span className="text-[11px] text-[#57534E]">
                Gutachter: {kassenCfg.assessorBody}
              </span>
            </div>
          </div>

          {/* Position 1: Euro-Entlastung */}
          <div className="py-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#2A5C45]">
                Monatliche Entlastung
              </span>
              <span className="text-xs text-[#2A5C45] bg-[#EAF2ED] px-2.5 py-0.5 rounded-full font-medium">
                + <span className="font-mono tabular-nums">4.180 €</span> Umbau
              </span>
            </div>
            <div className="text-xl font-semibold text-[#1C1917]">
              <span className="font-mono tabular-nums">{benefitSummary.selectedRecurringMonthlyTotal} €</span>{' '}
              <span className="text-sm font-normal text-[#57534E]">/ Monat</span>
            </div>
            <p className="text-xs text-[#57534E] leading-relaxed">
              Inkl. <span className="font-mono tabular-nums text-[#1C1917]">131 €</span> Entlastungsbetrag,{' '}
              <span className="font-mono tabular-nums text-[#1C1917]">42 €</span> Hilfsmittel &amp; bis{' '}
              <span className="font-mono tabular-nums text-[#1C1917]">40 %</span> Umwandlung.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('home_package')}
              className="w-full inline-flex items-center justify-between pt-1 text-xs font-semibold text-[#1A3A34] hover:text-[#C2593F] cursor-pointer transition-colors"
            >
              <span>Leistungen &amp; Budgets öffnen</span>
              <ChevronRight className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>

          {/* Position 2: 25-Tage-Frist */}
          <div className="py-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#9A5B13] inline-flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
                <span>25-Tage-Bearbeitungsfrist</span>
              </span>
              <span className="text-xs text-[#9A5B13] bg-[#FBF3E4] px-2.5 py-0.5 rounded-full font-medium">
                § 18 SGB XI
              </span>
            </div>
            <div className="text-base font-semibold text-[#1C1917]">
              Noch <span className="font-mono tabular-nums">{trackerInfo.remainingWorkdays}</span> Arbeitstage{' '}
              <span className="text-xs font-normal text-[#57534E]">
                (bis <span className="font-mono tabular-nums">{trackerInfo.deadlineDateFormatted}</span>)
              </span>
            </div>
            <p className="text-xs text-[#57534E] leading-relaxed">
              Gesetzliche Frist · Nach Bescheid:{' '}
              <strong className="font-medium text-[#9A5B13]">1 Monat Widerspruch</strong>.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('interview', 10)}
              className="w-full inline-flex items-center justify-between pt-1 text-xs font-semibold text-[#9A5B13] hover:text-[#1C1917] cursor-pointer transition-colors"
            >
              <span>Versand &amp; Fristen-Timer</span>
              <ChevronRight className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>

          {/* Position 3: Unterlagen-Status */}
          <div className="py-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#1A3A34]">
                Unterlagen-Status
              </span>
              <span className="text-xs text-[#57534E]">
                5 Fächer
              </span>
            </div>
            <div className="text-base font-semibold text-[#1C1917]">
              <span className="font-mono tabular-nums">{readyDocsCount}</span> von{' '}
              <span className="font-mono tabular-nums">{totalDocsCount}</span> Nachweisen bereit
            </div>
            <p className="text-xs text-[#57534E] leading-relaxed">
              <span className="font-mono tabular-nums text-[#1C1917]">{profile.notes.length}</span> Tagebuch-Einträge (10–14 Tage) &amp;{' '}
              <span className="font-mono tabular-nums text-[#1C1917]">{profile.callLogs.length}</span> Gesprächsnotizen.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('documents')}
              className="w-full inline-flex items-center justify-between pt-1 text-xs font-semibold text-[#1A3A34] hover:text-[#C2593F] cursor-pointer transition-colors"
            >
              <span>5 Fächer &amp; Tagebuch öffnen</span>
              <ChevronRight className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>

          {/* Position 4: Deine eigene Kraft (Selbstfürsorge & Rückfrage) */}
          <div className="pt-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#C2593F] inline-flex items-center gap-1.5">
                <HeartHandshake className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
                <span>Deine eigene Kraft</span>
              </span>
              <span className="text-[11px] text-[#57534E]">
                Ruhepol Balance
              </span>
            </div>
            <p className="text-xs text-[#57534E] leading-relaxed">
              5-Minuten-Entlastungseinheiten speziell für pflegende Angehörige – 100 % geschützt &amp; ohne KI.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('caregiver_therapy')}
              className="w-full inline-flex items-center justify-between pt-1 text-xs font-semibold text-[#1A3A34] hover:text-[#C2593F] cursor-pointer transition-colors"
            >
              <span>Zum Tab „Selbstfürsorge“</span>
              <ChevronRight className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>
        </aside>
      </div>

      {/* 3. HORIZONTALER 5-MEILENSTEIN-PFAD */}
      <MilestonePathBar profile={profile} onNavigate={onNavigate} />
    </div>
  );
};
