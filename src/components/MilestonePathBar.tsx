import React from 'react';
import { Check, ArrowRight } from 'lucide-react';
import { CARE_FUND_REGISTRY, CareProfile, INTERVIEW_QUESTIONS, getCareFundConfig } from '../utils/careLogic';
import { ActiveModuleTab } from './DashboardView';

export interface MilestoneStepInfo {
  id: number;
  code: string;
  title: string;
  durationLabel: string;
  description: string;
  completedFeedback: string;
  nextActionLabel: string;
  status: 'done' | 'current' | 'upcoming';
  onAction?: () => void;
}

export function buildMilestonePath(
  profile: CareProfile,
  onNavigate?: (tab: ActiveModuleTab, interviewCursor?: number) => void
): {
  steps: MilestoneStepInfo[];
  currentStep: MilestoneStepInfo;
  encouragingBanner: string;
} {
  const fundId = profile.careFundId || getCareFundConfig(profile.kassenId || profile.insuranceProvider).careFundId;
  const fundCfg = CARE_FUND_REGISTRY[fundId];

  const answeredCount = INTERVIEW_QUESTIONS.filter(
    (q) => typeof profile.interviewAnswers[q.id] === 'number'
  ).length;

  const step1Done = answeredCount >= 4;
  const step2Done = answeredCount >= INTERVIEW_QUESTIONS.length;
  const step3Done = Boolean(profile.applicationTracking.submissionDate) && step2Done;
  const prepValues = Object.values(profile.applicationTracking.prepChecklist);
  const step4Done =
    prepValues.filter(Boolean).length >= 3 &&
    profile.documents.filter((d) => d.status === 'vorhanden').length >= 3;
  const step5Done = profile.applicationTracking.outcomeStatus === 'bewilligt';

  const rawDone = [step1Done, step2Done, step3Done, step4Done, step5Done];
  let firstOpenIndex = rawDone.findIndex((d) => !d);
  if (firstOpenIndex === -1) firstOpenIndex = 4;

  const getStatus = (idx: number): 'done' | 'current' | 'upcoming' => {
    if (rawDone[idx]) return 'done';
    if (idx === firstOpenIndex) return 'current';
    return 'upcoming';
  };

  const steps: MilestoneStepInfo[] = [
    {
      id: 1,
      code: '01',
      title: '1. Check & Kasse',
      durationLabel: 'ca. 2 Min.',
      description: `${fundCfg.displayName} (${fundCfg.assessorBody}) & 6 NBA-Module im Wochendurchschnitt prüfen.`,
      completedFeedback: `Geschafft – ${fundCfg.shortName}-Kasse und Alltagsfragen sind gespeichert.`,
      nextActionLabel: 'Alltags-Check fortsetzen',
      status: getStatus(0),
      onAction: () => onNavigate?.('interview', 0),
    },
    {
      id: 2,
      code: '02',
      title: '2. Antrag & Spickzettel',
      durationLabel: 'ca. 1 Min.',
      description: `${fundCfg.shortName}-Antrag & 1-seitigen Gutachter-Spickzettel mit 1 Klick erzeugen.`,
      completedFeedback: `Geschafft – ${fundCfg.shortName}-Antrag und Spickzettel stehen bereit.`,
      nextActionLabel: 'Antrag & Spickzettel öffnen',
      status: getStatus(1),
      onAction: () => onNavigate?.('interview', INTERVIEW_QUESTIONS.length + 1),
    },
    {
      id: 3,
      code: '03',
      title: '3. Versand & Timer',
      durationLabel: 'ca. 2 Min.',
      description: `Über „${fundCfg.portalName}“, Code oder Post senden & 25-Tage-Timer starten.`,
      completedFeedback: 'Geschafft – Eingangsdatum notiert und 25-Arbeitstage-Timer läuft.',
      nextActionLabel: `${fundCfg.shortName}-Versand & Timer öffnen`,
      status: getStatus(2),
      onAction: () => onNavigate?.('interview', INTERVIEW_QUESTIONS.length + 2),
    },
    {
      id: 4,
      code: '04',
      title: '4. Termin-Vorbereitung',
      durationLabel: '30 Sek. Notiz',
      description: '10–14-Tage-Pflegetagebuch, Medikamentenplan & Vollmacht in 5 Fächern.',
      completedFeedback: 'Geschafft – die wichtigsten Unterlagen für den Gutachter-Termin liegen bereit.',
      nextActionLabel: '5 Fächer & Tagebuch öffnen',
      status: getStatus(3),
      onAction: () => onNavigate?.('documents'),
    },
    {
      id: 5,
      code: '05',
      title: '5. Bescheid & Leistungen',
      durationLabel: 'ca. 2 Min.',
      description: `${fundCfg.shortName}-Bescheid prüfen (1-Monats-Widerspruch) & Zuhause-Paket nutzen.`,
      completedFeedback: 'Ziel erreicht – euer bayerisches Zuhause-Bleiben-Paket ist aktiv.',
      nextActionLabel: 'Zuhause-Bleiben-Paket anpassen',
      status: getStatus(4),
      onAction: () => onNavigate?.('home_package'),
    },
  ];

  const currentStep = steps[firstOpenIndex] || steps[0];
  const lastCompletedStep = [...steps].reverse().find((s) => s.status === 'done');

  const encouragingBanner = lastCompletedStep
    ? lastCompletedStep.completedFeedback
    : 'Wir gehen jeden Schritt in kleinen, ruhigen 2-Minuten-Häppchen gemeinsam durch.';

  return {
    steps,
    currentStep,
    encouragingBanner,
  };
}

interface MilestonePathBarProps {
  profile: CareProfile;
  onNavigate?: (tab: ActiveModuleTab, interviewCursor?: number) => void;
  compactPreview?: boolean;
}

export const MilestonePathBar: React.FC<MilestonePathBarProps> = ({
  profile,
  onNavigate,
  compactPreview = false,
}) => {
  const { steps, encouragingBanner } = buildMilestonePath(profile, onNavigate);

  return (
    <section
      aria-label="Dein Weg zum Ziel – 5-Schritte-Meilenstein-Pfad"
      className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1C1917]/[0.06]">
        <div>
          <span className="text-xs font-medium text-[#57534E] block">
            Begleiteter 5-Schritte-Pfad
          </span>
          <h2 className="font-display text-xl font-medium text-[#1C1917] tracking-[-0.02em]">
            Dein Weg zum Ziel
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#2A5C45] font-medium bg-[#EAF2ED] px-4 py-1.5 rounded-full">
          {encouragingBanner}
        </p>
      </div>

      {/* Horizontal Progress Line with Soft Rounded Indicators (no nested heavy boxes) */}
      <div className="relative">
        {/* Continuous Hairline Horizontal Axis on Desktop */}
        <div
          aria-hidden="true"
          className="hidden lg:block absolute top-4 left-6 right-6 h-px bg-[#1C1917]/[0.08] z-0"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 relative z-10">
          {steps.map((step) => {
            const isDone = step.status === 'done';
            const isCurrent = step.status === 'current';

            return (
              <div key={step.id} className="flex flex-col gap-3">
                {/* Step Indicator on the Line */}
                <div className="flex items-center gap-2.5">
                  <span
                    className={`w-8 h-8 rounded-full font-mono text-xs font-medium tabular-nums inline-flex items-center justify-center shrink-0 transition-colors ${
                      isCurrent
                        ? 'bg-[#C2593F] text-[#FCFBF8]'
                        : isDone
                        ? 'bg-[#EAF2ED] text-[#2A5C45]'
                        : 'bg-[#F3EFE6] text-[#57534E]'
                    }`}
                  >
                    {isDone ? <Check className="w-3.5 h-3.5" strokeWidth={1.6} /> : step.id}
                  </span>

                  <div className="bg-[#FCFBF8] pr-2">
                    <span
                      className={`text-xs font-medium block ${
                        isCurrent
                          ? 'text-[#C2593F]'
                          : isDone
                          ? 'text-[#2A5C45]'
                          : 'text-[#57534E]'
                      }`}
                    >
                      {isDone ? 'Erledigt' : isCurrent ? 'Aktiver Schritt' : 'Folgt'}
                    </span>
                    <span className="text-[11px] text-[#57534E] block">
                      {step.durationLabel}
                    </span>
                  </div>
                </div>

                {/* Light, Unboxed Interactive Milestone Area */}
                <button
                  type="button"
                  onClick={step.onAction}
                  className={`flex-1 text-left p-4 rounded-xl transition-colors flex flex-col justify-between gap-3 cursor-pointer ${
                    isCurrent
                      ? 'bg-[#F3EFE6] text-[#1C1917] ring-1 ring-[#C2593F]/30'
                      : isDone
                      ? 'bg-[#EAF2ED]/45 text-[#1C1917] hover:bg-[#EAF2ED]/80'
                      : 'bg-transparent hover:bg-[#F3EFE6]/60 text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  <div className="space-y-1.5 w-full">
                    <div className="font-semibold text-sm text-[#1C1917] flex items-center justify-between gap-1.5">
                      <span>{step.title}</span>
                    </div>
                    <p className="text-xs text-[#57534E] leading-relaxed line-clamp-2">
                      {step.description}
                    </p>
                  </div>

                  {!compactPreview && (
                    <div
                      className={`w-full pt-2 border-t border-[#1C1917]/[0.06] text-xs font-medium inline-flex items-center justify-between ${
                        isCurrent
                          ? 'text-[#C2593F]'
                          : isDone
                          ? 'text-[#2A5C45]'
                          : 'text-[#1A3A34]'
                      }`}
                    >
                      <span>{isDone ? 'Erledigt · Öffnen' : isCurrent ? 'Jetzt starten' : 'Öffnen'}</span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                    </div>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
