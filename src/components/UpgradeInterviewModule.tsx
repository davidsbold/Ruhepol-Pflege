import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  AlertTriangle,
  Copy,
  Printer,
  Clock,
  Send,
  FolderCheck,
  Info,
  BookOpen,
  X,
  Play,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  ApplicationOutcomeStatus,
  CARE_FUND_REGISTRY,
  CareFundId,
  CareGrade,
  CareGradeInputStatus,
  CareProfile,
  DocumentItem,
  INTERVIEW_QUESTIONS,
  InsuranceCategory,
  NBA_GRADE_THRESHOLDS,
  SubmissionChannel,
  UserRole,
  WorseningStatus,
  calculate25WorkdaysTracker,
  calculateCareOrientation,
  generateAssessorCheatSheetText,
  generateObjectionLetterText,
  generateUpgradeLetterText,
  getSubmissionGuideSteps,
} from '../utils/careLogic';
import { JargonInfo } from './JargonInfo';
import { RuhepolLogo } from './RuhepolLogo';

export type AntragSubStep = 'nba_overview' | 'documents_output' | 'shipping_timer' | 'decision_objection';

interface UpgradeInterviewModuleProps {
  profile: CareProfile;
  role: UserRole;
  coCaregiverViewMode: boolean;
  focusMode: boolean;
  onStartFocusMode: (startCursor?: number) => void;
  onExitFocusMode: () => void;
  onUpdateProfile: (updated: CareProfile) => void;
  onChangeRole: (role: UserRole) => void;
  onJumpToHomePackage: () => void;
  onJumpToDocuments: () => void;
  onBackToDashboard: () => void;
}

const TOTAL_FOCUS_STEPS = INTERVIEW_QUESTIONS.length + 1; // 9 focus steps (0 = Setup, 1..8 = NBA Questions)
const STEP_OUTPUT_INDEX = INTERVIEW_QUESTIONS.length + 1; // 9
const STEP_TRACKER_INDEX = INTERVIEW_QUESTIONS.length + 2; // 10

export const UpgradeInterviewModule: React.FC<UpgradeInterviewModuleProps> = ({
  profile,
  role,
  coCaregiverViewMode,
  focusMode,
  onStartFocusMode,
  onExitFocusMode,
  onUpdateProfile,
  onChangeRole,
  onJumpToHomePackage,
  onJumpToDocuments,
}) => {
  const rawCursor = profile.interviewCursor || 0;
  const focusCursor = Math.min(Math.max(0, rawCursor > INTERVIEW_QUESTIONS.length ? 0 : rawCursor), INTERVIEW_QUESTIONS.length);

  const [activeSubStep, setActiveSubStep] = useState<AntragSubStep>(() => {
    if (rawCursor === STEP_OUTPUT_INDEX) return 'documents_output';
    if (rawCursor >= STEP_TRACKER_INDEX) return 'shipping_timer';
    return 'nba_overview';
  });

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeDocTab, setActiveDocTab] = useState<'antrag' | 'spickzettel'>('antrag');
  const [stepFeedbackMessage, setStepFeedbackMessage] = useState<string | null>(null);
  const [deferredSubmissionDate, setDeferredSubmissionDate] = useState(false);
  const [showExampleInputInFocus, setShowExampleInputInFocus] = useState(false);
  const [showPostalRulesDrawer, setShowPostalRulesDrawer] = useState(false);

  const activeFundId: CareFundId = profile.careFundId || profile.kassenId || 'barmer';
  const kassenCfg = CARE_FUND_REGISTRY[activeFundId] || CARE_FUND_REGISTRY.barmer;

  const orientation = calculateCareOrientation(profile.interviewAnswers, profile.currentCareGrade, {
    insuranceCategory: profile.insuranceCategory,
    worseningStatus: profile.worseningStatus,
  });

  const ensureDraftsSavedInDocuments = (targetProfile: CareProfile): CareProfile => {
    const hasAntragDoc = targetProfile.documents.some((d) => d.id === 'doc-auto-antrag');
    const hasSpickzettelDoc = targetProfile.documents.some((d) => d.id === 'doc-auto-spickzettel');
    const todayDe = new Date().toLocaleDateString('de-DE');

    let nextDocs: DocumentItem[] = [...targetProfile.documents];

    if (!hasAntragDoc) {
      nextDocs = [
        {
          id: 'doc-auto-antrag',
          folderId: 'fach_2_antraege_vollmachten',
          title: `Formloser Höherstufungsantrag an ${kassenCfg.displayName} (1-Klick-Entwurf)`,
          status: 'vorhanden',
          updatedAt: todayDe,
          hint: `Automatisch aus dem ${kassenCfg.shortName}-Höherstufungs-Assistenten gespeichert.`,
          requiredFor: ['begutachtung', 'widerspruch'],
        },
        ...nextDocs,
      ];
    }

    if (!hasSpickzettelDoc) {
      nextDocs = [
        {
          id: 'doc-auto-spickzettel',
          folderId: 'fach_3_medizin_alltagshilfen',
          title: `1-seitiger Gutachter-Spickzettel für ${kassenCfg.assessorBody}`,
          status: 'vorhanden',
          updatedAt: todayDe,
          hint: 'Automatisch mit Ihren Alltagsbeispielen im Wochendurchschnitt gespeichert.',
          requiredFor: ['begutachtung'],
        },
        ...nextDocs,
      ];
    }

    return {
      ...targetProfile,
      documents: nextDocs,
    };
  };

  const setFocusStep = (nextStep: number) => {
    const clamped = Math.min(Math.max(0, nextStep), INTERVIEW_QUESTIONS.length);
    onUpdateProfile({
      ...profile,
      interviewCursor: clamped,
    });
    setShowExampleInputInFocus(false);
  };

  const handleFinishFocusInterview = () => {
    const updated = ensureDraftsSavedInDocuments({
      ...profile,
      interviewCursor: STEP_OUTPUT_INDEX,
    });
    onUpdateProfile(updated);
    setActiveSubStep('documents_output');
    setStepFeedbackMessage(
      `Geschafft – Ihr ${kassenCfg.shortName}-Antragsentwurf und Ihr 1-Seiten-Spickzettel sind fertig und in den 5 Fächern gespeichert!`
    );
    onExitFocusMode();
  };

  const handleCopyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback if clipboard blocked in sandboxed iframe
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handlePrintDocument = (title: string) => {
    try {
      window.print();
    } catch {
      // Ignore in headless environment
    }
    setCopiedId(`print-${title}`);
    setTimeout(() => setCopiedId(null), 2500);
  };

  const handleCareGradeStatusChange = (status: CareGradeInputStatus) => {
    if (coCaregiverViewMode) return;
    const numericGrade: CareGrade =
      status === 'unklar' ? (profile.currentCareGrade || 1) : (Number(status) as CareGrade);
    onUpdateProfile({
      ...profile,
      currentCareGradeStatus: status,
      currentCareGrade: numericGrade,
    });
  };

  const handleSelectFundId = (nextFundId: CareFundId) => {
    const selectedFund = CARE_FUND_REGISTRY[nextFundId];
    if (!selectedFund || !selectedFund.isAvailableInMvp) return;
    const nextCat: InsuranceCategory = selectedFund.insuranceCategory;
    onUpdateProfile({
      ...profile,
      careFundId: selectedFund.kassenId,
      kassenId: selectedFund.kassenId,
      insuranceProvider: selectedFund.displayName,
      insuranceCategory: nextCat,
    });
  };

  const currentQuestion =
    focusCursor >= 1 && focusCursor <= INTERVIEW_QUESTIONS.length ? INTERVIEW_QUESTIONS[focusCursor - 1] : null;

  const submissionGuide = getSubmissionGuideSteps(
    profile.insuranceProvider,
    profile.applicationTracking.submissionChannel,
    role,
    profile.hasPowerOfAttorney
  );

  const trackerInfo = calculate25WorkdaysTracker(profile.applicationTracking.submissionDate);
  const letterText = generateUpgradeLetterText(profile, orientation, role);
  const cheatSheetText = generateAssessorCheatSheetText(profile, orientation);
  const objectionText = generateObjectionLetterText(profile, role);
  const prepCompletedCount = Object.values(profile.applicationTracking.prepChecklist).filter(Boolean).length;

  // ============================================================================
  // 1. DUOLINGO-FOKUS-MODUS (Full-screen centered max-w-xl, 1 card, fixed footer)
  // ============================================================================
  if (focusMode) {
    const focusProgressPercent = Math.round(((focusCursor + 1) / TOTAL_FOCUS_STEPS) * 100);

    return (
      <div className="min-h-screen bg-[#F3EFE6] text-[#1C1917] flex flex-col justify-between p-4 sm:p-8">
        {/* Focus Top Bar: Progress bar + Save/Cancel X */}
        <header className="max-w-xl w-full mx-auto space-y-3 pt-1">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="px-3 py-1 rounded-full bg-[#C2593F]/12 text-[#C2593F] text-xs font-semibold whitespace-nowrap shrink-0">
                Schritt <span className="font-mono tabular-nums">{focusCursor + 1}</span> /{' '}
                <span className="font-mono tabular-nums">{TOTAL_FOCUS_STEPS}</span>
              </span>
              <span className="text-xs font-medium text-[#57534E] truncate">
                {focusCursor === 0
                  ? 'Kasse & Ausgangslage'
                  : `Modul ${currentQuestion?.moduleNumber}: ${currentQuestion?.moduleShortTitle}`}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline-flex px-3 py-1 rounded-full bg-[#FCFBF8] border border-[#1C1917]/[0.07] text-xs font-medium text-[#1A3A34] whitespace-nowrap">
                <span className="font-mono tabular-nums">{orientation.weightedPoints}</span> Pkt. (PG{' '}
                <span className="font-mono tabular-nums">{orientation.estimatedGrade}</span>)
              </span>
              <button
                type="button"
                onClick={onExitFocusMode}
                aria-label="Fokus-Modus speichern und schließen"
                title="Zwischenstand speichern & schließen"
                className="px-4 py-2 rounded-xl bg-[#FCFBF8] border border-[#1C1917]/[0.07] hover:bg-[#FCFBF8]/80 text-xs font-medium text-[#1C1917] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <X className="w-4 h-4 text-[#57534E]" strokeWidth={1.6} />
                <span>Speichern &amp; Beenden</span>
              </button>
            </div>
          </div>

          <div className="w-full h-2 bg-[#EAE4D7] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#C2593F] rounded-full transition-all duration-200"
              style={{ width: `${focusProgressPercent}%` }}
            />
          </div>
        </header>

        {/* Focus Middle: EXACTLY ONE Question Card (max-w-xl) with soft shadow */}
        <main className="flex-1 flex items-center justify-center py-6">
          <div className="max-w-xl w-full bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6">
            {focusCursor === 0 ? (
              <>
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#1C1917]/[0.06]">
                  <div>
                    <span className="text-xs font-medium text-[#C2593F]">
                      Start-Check · ca. 1 Min.
                    </span>
                    <h1 className="font-display text-xl sm:text-2xl font-medium text-[#1C1917] tracking-[-0.02em] mt-0.5">
                      {kassenCfg.shortName}-Kasse, Pflegegrad &amp; Veränderung im Alltag
                    </h1>
                  </div>
                  <JargonInfo
                    term="MD vs. MEDICPROOF"
                    explanation={kassenCfg.privateDistinctionHint}
                    compact={true}
                  />
                </div>

                {/* Role & Kasse */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="focus-role" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                      1. Wer füllt den Check aus?
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F3EFE6] rounded-xl">
                      <button
                        type="button"
                        onClick={() => onChangeRole('caregiver')}
                        className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                          role === 'caregiver' ? 'bg-[#1A3A34] text-[#FCFBF8]' : 'text-[#57534E]'
                        }`}
                      >
                        Angehöriger
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeRole('self')}
                        className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                          role === 'self' ? 'bg-[#1A3A34] text-[#FCFBF8]' : 'text-[#57534E]'
                        }`}
                      >
                        Selbst-Nutzer
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="focus-kasse" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                      2. Pflegekasse (Gutachter: {kassenCfg.assessorBody})
                    </label>
                    <select
                      id="focus-kasse"
                      disabled={coCaregiverViewMode}
                      value={activeFundId}
                      onChange={(e) => handleSelectFundId(e.target.value as CareFundId)}
                      className="w-full px-4 py-2.5 text-xs sm:text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.07] rounded-xl text-[#1C1917] font-medium"
                    >
                      {Object.values(CARE_FUND_REGISTRY).map((entry) => (
                        <option
                          key={entry.kassenId}
                          value={entry.kassenId}
                          disabled={!entry.isAvailableInMvp}
                        >
                          {entry.displayName}{' '}
                          {entry.isAvailableInMvp ? '(Aktiv)' : `(${entry.availabilityBadge})`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Current Care Grade */}
                <div>
                  <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                    3. Aktueller Pflegegrad
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { status: '1', label: 'Pflegegrad 1' },
                        { status: '2', label: 'Pflegegrad 2' },
                        { status: '3', label: 'Pflegegrad 3' },
                        { status: '4', label: 'Pflegegrad 4' },
                        { status: '0', label: 'Erstantrag' },
                        { status: 'unklar', label: 'Noch unklar' },
                      ] as { status: CareGradeInputStatus; label: string }[]
                    ).map((item) => {
                      const active = profile.currentCareGradeStatus === item.status;
                      return (
                        <button
                          key={item.status}
                          type="button"
                          disabled={coCaregiverViewMode}
                          onClick={() => handleCareGradeStatusChange(item.status)}
                          className={`px-3.5 py-2.5 text-xs font-medium rounded-xl transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1A3A34] text-[#FCFBF8]'
                              : 'bg-[#F3EFE6] text-[#1C1917] hover:bg-[#EAE4D7]'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Worsening Check */}
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#1C1917]">
                    4. Hat sich die Selbstständigkeit im Alltag spürbar verschlechtert?
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        { val: 'ja_deutlich', title: 'Ja, deutlich mehr Hilfe' },
                        { val: 'ja_schleichend', title: 'Ja, schleichend mehr' },
                        { val: 'nein_unveraendert', title: 'Nein, unverändert' },
                      ] as { val: WorseningStatus; title: string }[]
                    ).map((item) => {
                      const active = profile.worseningStatus === item.val;
                      return (
                        <button
                          key={item.val}
                          type="button"
                          disabled={coCaregiverViewMode}
                          onClick={() =>
                            onUpdateProfile({
                              ...profile,
                              worseningStatus: item.val,
                            })
                          }
                          className={`p-3.5 rounded-xl text-left text-xs font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                            active
                              ? 'bg-[#EAE4D7] text-[#1C1917] ring-1 ring-[#1A3A34]'
                              : 'bg-[#F3EFE6] text-[#57534E] hover:bg-[#EAE4D7]/60'
                          }`}
                        >
                          <span>{item.title}</span>
                          {active && <Check className="w-4 h-4 text-[#1A3A34] shrink-0" strokeWidth={1.6} />}
                        </button>
                      );
                    })}
                  </div>

                  {profile.worseningStatus === 'nein_unveraendert' && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-xl bg-[#FBF3E4] text-xs text-[#1C1917] flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 text-[#9A5B13] shrink-0 mt-0.5" strokeWidth={1.6} />
                      <span>
                        <strong className="text-[#9A5B13]">Plausibilitätshinweis:</strong> Eine Höherstufung setzt eine
                        Zunahme der Beeinträchtigungen im Wochendurchschnitt voraus.
                      </span>
                    </div>
                  )}
                </div>
              </>
            ) : (
              currentQuestion && (
                <>
                  <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#1C1917]/[0.06]">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-medium text-[#C2593F]">
                          Frage <span className="font-mono tabular-nums">{focusCursor}</span> von{' '}
                          <span className="font-mono tabular-nums">{INTERVIEW_QUESTIONS.length}</span>
                        </span>
                        <span>·</span>
                        <span
                          className={
                            currentQuestion.isHighWeight
                              ? 'text-[11px] font-medium text-[#9A5B13] bg-[#FBF3E4] px-2.5 py-0.5 rounded-full'
                              : 'text-[11px] text-[#57534E]'
                          }
                        >
                          {currentQuestion.moduleWeightLabel}
                        </span>
                      </div>
                      <h1 className="font-display text-lg sm:text-xl font-medium text-[#1C1917] tracking-[-0.02em] leading-snug">
                        {currentQuestion.everydayQuestion}
                      </h1>
                      <p className="text-xs sm:text-sm text-[#57534E]">
                        <strong className="font-semibold text-[#1C1917]">Wochendurchschnitt:</strong> {currentQuestion.weeklyAverageHint}
                      </p>
                    </div>
                    <JargonInfo
                      term={currentQuestion.jargonLabel}
                      explanation={currentQuestion.jargonTooltip}
                      compact={true}
                    />
                  </div>

                  {/* 4 Rounded-xl Answer Cards */}
                  <div className="space-y-2.5" role="radiogroup" aria-label={currentQuestion.everydayQuestion}>
                    {currentQuestion.options.map((opt) => {
                      const isSelected = profile.interviewAnswers[currentQuestion.id] === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={coCaregiverViewMode}
                          onClick={() =>
                            onUpdateProfile({
                              ...profile,
                              interviewAnswers: {
                                ...profile.interviewAnswers,
                                [currentQuestion.id]: opt.value,
                              },
                            })
                          }
                          aria-pressed={isSelected}
                          className={`w-full px-5 py-3.5 rounded-xl text-left transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                            isSelected
                              ? 'bg-[#EAE4D7]/80 text-[#1C1917] ring-1 ring-[#1A3A34]'
                              : 'bg-[#F3EFE6]/70 text-[#57534E] hover:bg-[#F3EFE6]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-mono text-[#1A3A34] tabular-nums">
                                {opt.scaleLabel}
                              </span>
                              <span className="font-semibold text-sm text-[#1C1917]">
                                {opt.everydayTitle}
                              </span>
                            </div>
                            <p className="text-xs text-[#57534E] mt-0.5 leading-snug">{opt.description}</p>
                          </div>

                          <div
                            className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${
                              isSelected
                                ? 'border-[#1A3A34] bg-[#1A3A34] text-[#FCFBF8]'
                                : 'border-[#1C1917]/20 bg-[#FCFBF8]'
                            }`}
                          >
                            {isSelected && <Check className="w-3.5 h-3.5" strokeWidth={1.6} />}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Collapsible Optional Note for Assessor Cheat Sheet */}
                  <div className="pt-2 border-t border-[#1C1917]/[0.06]">
                    <button
                      type="button"
                      onClick={() => setShowExampleInputInFocus((prev) => !prev)}
                      className="text-xs font-medium text-[#1A3A34] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {showExampleInputInFocus ? (
                        <ChevronUp className="w-4 h-4" strokeWidth={1.6} />
                      ) : (
                        <ChevronDown className="w-4 h-4" strokeWidth={1.6} />
                      )}
                      <span>
                        Optional: Konkretes Alltagsbeispiel für den Spickzettel notieren
                      </span>
                    </button>

                    {showExampleInputInFocus && (
                      <textarea
                        rows={2}
                        disabled={coCaregiverViewMode}
                        value={profile.moduleExamples[currentQuestion.id] || ''}
                        onChange={(e) =>
                          onUpdateProfile({
                            ...profile,
                            moduleExamples: {
                              ...profile.moduleExamples,
                              [currentQuestion.id]: e.target.value,
                            },
                          })
                        }
                        placeholder={currentQuestion.examplePlaceholder}
                        className="mt-2 w-full px-4 py-3 text-xs sm:text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                      />
                    )}
                  </div>
                </>
              )
            )}
          </div>
        </main>

        {/* Focus Bottom Bar: Fixed Back & Next Buttons */}
        <footer className="max-w-xl w-full mx-auto flex items-center justify-between gap-3 pt-4 border-t border-[#1C1917]/[0.06]">
          <button
            type="button"
            onClick={() => (focusCursor === 0 ? onExitFocusMode() : setFocusStep(focusCursor - 1))}
            className="px-5 py-3 text-xs sm:text-sm font-medium text-[#1C1917] bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-xl hover:bg-[#FCFBF8]/80 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
            <span>{focusCursor === 0 ? 'Zurück zur App' : 'Zurück'}</span>
          </button>

          {focusCursor < INTERVIEW_QUESTIONS.length ? (
            <button
              type="button"
              onClick={() => setFocusStep(focusCursor + 1)}
              className="px-5 py-3 text-sm font-medium text-[#FCFBF8] bg-[#C2593F] rounded-xl hover:bg-[#A84A32] transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Weiter zu Frage {focusCursor + 1}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinishFocusInterview}
              className="px-5 py-3 text-sm font-medium text-[#FCFBF8] bg-[#2A5C45] rounded-xl hover:bg-[#214a37] transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" strokeWidth={1.6} />
              <span>Abschließen &amp; Antrag zeigen</span>
            </button>
          )}
        </footer>
      </div>
    );
  }

  // ============================================================================
  // 2. TAB "ANTRAG & WEG": Segmented 4-Step Workspace (Airy, Light, No Box-in-Box)
  // ============================================================================
  return (
    <div className="space-y-7">
      {/* Header & Sleek Segmented Step Selector */}
      <header className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#1C1917]/[0.06]">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#57534E] block">
              Begleiteter Prozess · {kassenCfg.displayName}
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917] tracking-[-0.02em]">
              {kassenCfg.shortName}-Höherstufung, Versand &amp; Fristen ({profile.displayLabel || profile.name})
            </h1>
            <p className="text-xs sm:text-sm text-[#57534E]">
              Gewichteter NBA-Orientierungswert:{' '}
              <strong className="font-semibold text-[#1A3A34]">
                <span className="font-mono tabular-nums">{orientation.weightedPoints}</span> /{' '}
                <span className="font-mono tabular-nums">100</span> Punkte (Pflegegrad{' '}
                <span className="font-mono tabular-nums">{orientation.estimatedGrade}</span>)
              </strong>{' '}
              · Gutachter: <strong className="font-semibold text-[#1C1917]">{kassenCfg.assessorBody}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={() => onStartFocusMode(0)}
            className="px-5 py-3 text-xs sm:text-sm font-medium text-[#FCFBF8] bg-[#C2593F] rounded-xl hover:bg-[#A84A32] inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Play className="w-4 h-4" strokeWidth={1.6} />
            <span>Alltags-Check im Fokus-Modus starten</span>
          </button>
        </div>

        {/* 4 Segmented Steps in a Sleek Tab Bar */}
        <div className="p-1.5 rounded-2xl bg-[#EAE4D7]/65 border border-[#1C1917]/[0.06] grid grid-cols-2 lg:grid-cols-4 gap-1.5">
          {(
            [
              { id: 'nba_overview', num: '1', label: 'NBA-Stand & Check' },
              { id: 'documents_output', num: '2', label: 'Antrag & Spickzettel' },
              { id: 'shipping_timer', num: '3', label: 'Versand & 25-Tage-Timer' },
              { id: 'decision_objection', num: '4', label: 'Bescheid & Widerspruch' },
            ] as { id: AntragSubStep; num: string; label: string }[]
          ).map((tab) => {
            const active = activeSubStep === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubStep(tab.id)}
                className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  active
                    ? 'bg-[#FCFBF8] text-[#1C1917] font-semibold shadow-[0_2px_10px_rgba(28,25,23,0.05)]'
                    : 'bg-transparent text-[#57534E] hover:text-[#1C1917] font-medium'
                }`}
              >
                <span className="font-mono text-xs text-[#C2593F] tabular-nums">{tab.num}.</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {stepFeedbackMessage && (
          <div
            role="status"
            className="p-4 rounded-xl bg-[#EAF2ED] text-xs sm:text-sm text-[#2A5C45] flex items-center justify-between gap-3"
          >
            <span className="flex items-center gap-2 font-medium">
              <Check className="w-4 h-4 text-[#2A5C45] shrink-0" strokeWidth={1.6} />
              <span>{stepFeedbackMessage}</span>
            </span>
            <button
              type="button"
              onClick={() => setStepFeedbackMessage(null)}
              className="px-3 py-1 text-xs font-semibold underline cursor-pointer"
            >
              OK
            </button>
          </div>
        )}
      </header>

      {/* ELEGANTE KASSEN-KOPFKARTE (rounded-2xl) MIT BRANDLOGO, SCHMALEM LINKEM AKZENTBALKEN & VERSAND-/VOLLMACHTS-HINWEISEN */}
      <section
        aria-label={`Kassen-Kopfkarte ${kassenCfg.displayName}`}
        className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-5 sm:p-6 shadow-[0_2px_14px_rgba(28,25,23,0.04)] flex items-stretch gap-4"
      >
        {/* Schmaler linker Akzentbalken in brandPrimaryColor */}
        <span
          aria-hidden="true"
          className="w-1.5 rounded-full shrink-0 my-0.5"
          style={{ backgroundColor: kassenCfg.brandPrimaryColor }}
        />

        <div className="flex-1 min-w-0 space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#1C1917]/[0.06]">
            <div className="flex flex-wrap items-center gap-3">
              <div
                className="px-3 py-1.5 rounded-xl inline-flex items-center"
                style={{ backgroundColor: kassenCfg.brandSoftBg }}
              >
                <kassenCfg.BrandLogo className="h-7 w-auto" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#1C1917]">
                  Aktive Kassen-Regeln · {kassenCfg.displayName}
                </div>
                <div className="text-[11px] text-[#57534E]">
                  Ruhepol Pflege ist ein unabhängiger Begleiter · Ausgerichtet auf Ihre Kasse · Gutachter: <strong className="font-medium text-[#1C1917]">{kassenCfg.assessorBody}</strong> · Portal: <strong className="font-medium text-[#1C1917]">{kassenCfg.portalName}</strong>
                </div>
              </div>
            </div>

            <span
              className="self-start sm:self-center px-3 py-1 rounded-full text-xs font-semibold shrink-0"
              style={{
                backgroundColor: kassenCfg.brandSoftBg,
                color: kassenCfg.brandTextColor,
              }}
            >
              25-Arbeitstage-Frist · Noch <span className="font-mono tabular-nums">{trackerInfo.remainingWorkdays}</span> Tage
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#57534E] leading-relaxed">
            <div>
              <strong className="font-semibold text-[#1C1917] block mb-0.5">
                Direkte {kassenCfg.shortName}-Versandwege (Online &amp; Briefpost):
              </strong>
              <span>
                Direkt-Upload über <strong className="font-medium text-[#1C1917]">{kassenCfg.portalName}</strong>, Online-Antwort mit Vorgangs-Code oder Briefpost (<strong className="font-medium text-[#1C1917]">lose ohne Heftklammern</strong>, Druckbuchstaben, nur Kopien).
              </span>
            </div>

            <div>
              <strong className="font-semibold text-[#9A5B13] block mb-0.5">
                Wichtiger {kassenCfg.shortName}-Vollmachts- &amp; Datenschutzhinweis:
              </strong>
              <span>{kassenCfg.powerOfAttorneyEmailWarning}</span>
            </div>
          </div>
        </div>
      </section>

      {/* SUB-STEP 1: NBA-STAND & ALLTAGS-CHECK */}
      {activeSubStep === 'nba_overview' && (
        <section className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#1C1917]/[0.06]">
            <div>
              <span className="text-xs font-medium text-[#1A3A34]">
                Schritt 1 · NBA-Bewertung im Wochendurchschnitt ({kassenCfg.displayName})
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-medium text-[#1C1917] tracking-[-0.02em] mt-0.5">
                {orientation.summaryTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[#57534E] mt-1">{orientation.summaryText}</p>
            </div>
            <JargonInfo
              term="NBA-Regel Modul 2/3 & Nicht-Punkte-Bereiche"
              explanation={`${orientation.higherOfMod2Mod3Note} ${orientation.nonScoredModulesNote}`}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left: 6 NBA Modules (Unboxed clean rows) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#1C1917]">
                  6 NBA-Module (§ 15 SGB XI)
                </h3>
                <button
                  type="button"
                  onClick={() => onStartFocusMode(1)}
                  className="text-xs font-medium text-[#1A3A34] hover:underline cursor-pointer"
                >
                  Fragen 1–8 bearbeiten →
                </button>
              </div>
              <ul className="divide-y divide-[#1C1917]/[0.06] text-xs sm:text-sm">
                {orientation.moduleBreakdowns.map((m) => (
                  <li
                    key={m.moduleNumber}
                    className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                  >
                    <span className="text-[#1C1917] font-medium">
                      Modul {m.moduleNumber}: {m.title}{' '}
                      <span className="font-mono text-[#57534E] tabular-nums">({m.weightPercent} %)</span>
                    </span>
                    <span className="font-mono font-medium text-[#1A3A34] tabular-nums shrink-0">
                      {m.weightedPoints} / {m.maxWeightedPoints} Pkt.
                    </span>
                  </li>
                ))}
              </ul>
              <div className="p-3.5 rounded-xl bg-[#FBF3E4]/75 text-xs text-[#9A5B13] flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.6} />
                <span>
                  <strong>Modul 2 vs. Modul 3 (15 %):</strong> Es zählt nur der höhere Wert aus Kognition oder Verhalten.
                </span>
              </div>
            </div>

            {/* Right: Official Thresholds & Quick Jump to Questions */}
            <div className="space-y-4 lg:pl-8 lg:border-l lg:border-[#1C1917]/[0.06] flex flex-col justify-between">
              <div className="space-y-3">
                <h3 className="text-base font-semibold text-[#1C1917]">
                  Offizielle NBA-Punkteschwellen (PG 1 bis 5)
                </h3>
                <div className="divide-y divide-[#1C1917]/[0.06] text-xs sm:text-sm">
                  {NBA_GRADE_THRESHOLDS.map((th) => {
                    const isCurrentEst = orientation.estimatedGrade === th.grade;
                    return (
                      <div
                        key={th.grade}
                        className={`py-2.5 px-3 rounded-xl flex items-center justify-between gap-2 ${
                          isCurrentEst
                            ? 'bg-[#EAF2ED] text-[#2A5C45] font-semibold'
                            : 'text-[#1C1917]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          {isCurrentEst && <Check className="w-3.5 h-3.5 text-[#2A5C45] shrink-0" strokeWidth={1.6} />}
                          <span>Pflegegrad {th.grade}</span>
                        </span>
                        <span className="font-mono tabular-nums">{th.rangeLabel}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#1C1917]/[0.06]">
                <button
                  type="button"
                  onClick={() => onStartFocusMode(0)}
                  className="px-5 py-3 text-xs font-medium text-[#1A3A34] bg-[#F3EFE6] rounded-xl hover:bg-[#EAE4D7] cursor-pointer transition-colors"
                >
                  Im Fokus-Modus durchgehen
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubStep('documents_output')}
                  className="px-5 py-3 text-xs font-medium text-[#FCFBF8] bg-[#1A3A34] rounded-xl hover:bg-[#122925] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <span>Weiter zu Antrag &amp; Spickzettel</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SUB-STEP 2: KASSEN-ANTRAG & 1-SEITEN-GUTACHTER-SPICKZETTEL */}
      {activeSubStep === 'documents_output' && (
        <section className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1C1917]/[0.06]">
            <div className="flex items-center gap-2">
              <div className="inline-flex p-1 rounded-xl bg-[#F3EFE6]">
                <button
                  type="button"
                  onClick={() => setActiveDocTab('antrag')}
                  className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    activeDocTab === 'antrag' ? 'bg-[#1A3A34] text-[#FCFBF8]' : 'text-[#57534E]'
                  }`}
                >
                  a) Formloser {kassenCfg.shortName}-Antrag
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDocTab('spickzettel')}
                  className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    activeDocTab === 'spickzettel' ? 'bg-[#1A3A34] text-[#FCFBF8]' : 'text-[#57534E]'
                  }`}
                >
                  b) 1-Seiten-Spickzettel ({kassenCfg.assessorBody})
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  handleCopyText(
                    activeDocTab,
                    activeDocTab === 'antrag' ? letterText : cheatSheetText
                  )
                }
                className="px-4 py-2.5 text-xs font-medium text-[#1C1917] bg-[#F3EFE6] rounded-xl hover:bg-[#EAE4D7] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedId === activeDocTab ? (
                  <Check className="w-4 h-4 text-[#2A5C45]" strokeWidth={1.6} />
                ) : (
                  <Copy className="w-4 h-4" strokeWidth={1.6} />
                )}
                <span>{copiedId === activeDocTab ? 'Kopiert!' : 'Text kopieren'}</span>
              </button>

              <button
                type="button"
                onClick={() => handlePrintDocument(activeDocTab)}
                className="px-4 py-2.5 text-xs font-medium text-[#FCFBF8] bg-[#1A3A34] rounded-xl hover:bg-[#122925] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" strokeWidth={1.6} />
                <span>Drucken / PDF</span>
              </button>

              <button
                type="button"
                onClick={onJumpToDocuments}
                className="px-4 py-2.5 text-xs font-medium text-[#2A5C45] bg-[#EAF2ED] rounded-xl hover:bg-[#dcebe1] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FolderCheck className="w-4 h-4" strokeWidth={1.6} />
                <span>In 5 Fächern abgelegt</span>
              </button>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-[#F3EFE6]/70 space-y-4 max-h-[410px] overflow-y-auto">
            <RuhepolLogo variant="print" />
            <pre className="text-xs font-mono text-[#1C1917] whitespace-pre-wrap leading-relaxed">
              {activeDocTab === 'antrag' ? letterText : cheatSheetText}
            </pre>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-xs text-[#57534E]">
              Nichts wird automatisch verschickt – Sie prüfen erst alles in Ruhe.
            </span>
            <button
              type="button"
              onClick={() => setActiveSubStep('shipping_timer')}
              className="px-5 py-3 text-xs sm:text-sm font-medium text-[#FCFBF8] bg-[#1A3A34] rounded-xl hover:bg-[#122925] inline-flex items-center gap-2 cursor-pointer"
            >
              <span>Weiter zu {kassenCfg.shortName}-Versand &amp; 25-Tage-Frist</span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>
        </section>
      )}

      {/* SUB-STEP 3: KASSEN-VERSANDWEGE, 25-TAGE-TIMER & TERMIN-CHECKLISTE */}
      {activeSubStep === 'shipping_timer' && (
        <section className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6">
          {/* 4 Kassen Channel Cards from CARE_FUND_REGISTRY */}
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg sm:text-xl font-medium text-[#1C1917] flex items-center gap-2">
                <Send className="w-4 h-4 text-[#1A3A34]" strokeWidth={1.6} />
                <span>1. {kassenCfg.shortName}-Versandweg wählen</span>
              </h2>
              <button
                type="button"
                onClick={() => setShowPostalRulesDrawer((prev) => !prev)}
                className="px-3 text-xs font-medium text-[#1A3A34] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" strokeWidth={1.6} />
                <span>
                  {showPostalRulesDrawer
                    ? `${kassenCfg.shortName}-Versandregeln ausblenden`
                    : `${kassenCfg.shortName}-Vollmachts- & Postregeln`}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(
                [
                  {
                    id: 'online_portal',
                    label: kassenCfg.channelLabels.onlinePortalLabel,
                    sub: kassenCfg.channelLabels.onlinePortalSub,
                  },
                  {
                    id: 'online_code',
                    label: kassenCfg.channelLabels.onlineCodeLabel,
                    sub: kassenCfg.channelLabels.onlineCodeSub,
                  },
                  {
                    id: 'briefpost',
                    label: kassenCfg.channelLabels.briefpostLabel,
                    sub: kassenCfg.channelLabels.briefpostSub,
                  },
                  {
                    id: 'email_fax',
                    label: kassenCfg.channelLabels.emailFaxLabel,
                    sub: kassenCfg.channelLabels.emailFaxSub,
                  },
                ] as { id: SubmissionChannel; label: string; sub: string }[]
              ).map((ch) => {
                const active = profile.applicationTracking.submissionChannel === ch.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    disabled={coCaregiverViewMode}
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        applicationTracking: {
                          ...profile.applicationTracking,
                          submissionChannel: ch.id,
                        },
                      })
                    }
                    className={`p-4 rounded-xl text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EAE4D7] text-[#1C1917] ring-1 ring-[#1A3A34]'
                        : 'bg-[#F3EFE6]/70 text-[#57534E] hover:bg-[#F3EFE6]'
                    }`}
                  >
                    <div className="font-semibold text-xs flex items-center justify-between text-[#1C1917]">
                      <span>{ch.label}</span>
                      {active && <Check className="w-4 h-4 text-[#1A3A34] shrink-0" strokeWidth={1.6} />}
                    </div>
                    <p className="text-[11px] text-[#57534E] mt-1 leading-snug">{ch.sub}</p>
                  </button>
                );
              })}
            </div>

            {profile.applicationTracking.submissionChannel === 'online_code' && (
              <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <label htmlFor="kasse-response-code" className="text-xs font-medium text-[#1C1917]">
                  {kassenCfg.shortName} Antwort-/Vorgangs-Code notieren:
                </label>
                <input
                  id="kasse-response-code"
                  type="text"
                  disabled={coCaregiverViewMode}
                  value={profile.applicationTracking.responseCode || ''}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      applicationTracking: {
                        ...profile.applicationTracking,
                        responseCode: e.target.value,
                      },
                    })
                  }
                  placeholder="[MUSTER-CODE]"
                  className="px-4 py-2.5 text-xs bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl font-mono text-[#1C1917]"
                />
              </div>
            )}

            {/* Warm Ochre Power of Attorney Notice */}
            <div className="p-4 rounded-xl bg-[#FBF3E4]/75 text-xs text-[#1C1917] flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#9A5B13] shrink-0 mt-0.5" strokeWidth={1.6} />
              <div>
                <strong className="font-semibold text-[#9A5B13]">
                  {kassenCfg.shortName}-Datenschutzregel zu Vollmachten:{' '}
                </strong>
                <span>{kassenCfg.powerOfAttorneyEmailWarning}</span>
              </div>
            </div>

            {showPostalRulesDrawer && (
              <div className="p-4 rounded-xl bg-[#F3EFE6]/70 text-xs text-[#57534E] space-y-2">
                <div className="font-semibold text-[#1C1917]">{submissionGuide.channelTitle}</div>
                <ul className="list-disc list-inside space-y-1">
                  {kassenCfg.postalPrepRules.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* 25-Workday Timer & Prep Checklist side-by-side (separated by subtle hairline, no Box-in-Box) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-5 border-t border-[#1C1917]/[0.06]">
            {/* Left: 25-Workday Timer */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="input-submission-date" className="text-xs sm:text-sm font-semibold text-[#1C1917]">
                  2. Absendedatum &amp; 25-Arbeitstage-Timer (§ 18 SGB XI)
                </label>
                <button
                  type="button"
                  onClick={() => setDeferredSubmissionDate((prev) => !prev)}
                  className="px-2 text-xs font-medium text-[#1A3A34] hover:underline cursor-pointer"
                >
                  {deferredSubmissionDate ? 'Datum eintragen' : 'Später'}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  id="input-submission-date"
                  type="date"
                  disabled={coCaregiverViewMode || deferredSubmissionDate}
                  value={profile.applicationTracking.submissionDate}
                  onChange={(e) =>
                    onUpdateProfile({
                      ...profile,
                      applicationTracking: {
                        ...profile.applicationTracking,
                        submissionDate: e.target.value,
                      },
                    })
                  }
                  className="px-4 py-2.5 text-xs sm:text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl font-mono text-[#1C1917]"
                />
                <div className="text-right">
                  <div className="text-sm font-semibold text-[#9A5B13]">
                    Noch <span className="font-mono tabular-nums">{trackerInfo.remainingWorkdays}</span> von{' '}
                    <span className="font-mono tabular-nums">25</span> Arbeitstagen
                  </div>
                  <div className="text-xs text-[#57534E]">
                    Fristende: <span className="font-mono tabular-nums">{trackerInfo.deadlineDateFormatted}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: 4-Point Prep Checklist */}
            <div className="space-y-3 lg:pl-8 lg:border-l lg:border-[#1C1917]/[0.06]">
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-semibold text-[#1C1917]">
                  3. Gutachter-Hausbesuch Vorbereitung (<span className="font-mono tabular-nums">{prepCompletedCount}</span>/4)
                </span>
                <button
                  type="button"
                  onClick={onJumpToDocuments}
                  className="px-2 text-xs font-medium text-[#2A5C45] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" strokeWidth={1.6} />
                  <span>Pflegetagebuch</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    { key: 'medicationPlanReady', label: 'Medikamentenplan bereit' },
                    { key: 'medicalReportsCopied', label: 'Arztberichte in Kopie' },
                    { key: 'cheatSheetPrinted', label: 'Spickzettel & Tagebuch' },
                    { key: 'companionInformed', label: 'Begleitperson eingeplant' },
                  ] as { key: keyof CareProfile['applicationTracking']['prepChecklist']; label: string }[]
                ).map((item) => {
                  const checked = profile.applicationTracking.prepChecklist[item.key];
                  return (
                    <label
                      key={item.key}
                      className={`flex items-center gap-2 p-3 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#EAF2ED] text-[#2A5C45]'
                          : 'bg-[#F3EFE6]/70 text-[#1C1917] hover:bg-[#F3EFE6]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={coCaregiverViewMode}
                        checked={checked}
                        onChange={(e) =>
                          onUpdateProfile({
                            ...profile,
                            applicationTracking: {
                              ...profile.applicationTracking,
                              prepChecklist: {
                                ...profile.applicationTracking.prepChecklist,
                                [item.key]: e.target.checked,
                              },
                            },
                          })
                        }
                        className="w-4 h-4 rounded border-[#1C1917]/20 text-[#1A3A34]"
                      />
                      <span>{item.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* SUB-STEP 4: BESCHEID-PRÜFUNG & 1-MONATS-WIDERSPRUCH */}
      {activeSubStep === 'decision_objection' && (
        <section className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-medium text-[#1C1917]">
                {kassenCfg.shortName}-Bescheid &amp; Gutachten-Abgleich (1-Monats-Widerspruchsfrist)
              </h2>
              <p className="text-xs text-[#57534E] mt-0.5">
                {kassenCfg.transparencyPortalHint}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {(
              [
                {
                  status: 'offen',
                  title: 'Bescheid noch offen',
                  desc: '25-Arbeitstage-Timer läuft.',
                },
                {
                  status: 'bewilligt',
                  title: 'Bewilligt (Ziel erreicht)',
                  desc: 'Pflegegrad aktualisieren & Budgets nutzen.',
                },
                {
                  status: 'abgelehnt_zu_niedrig',
                  title: 'Abgelehnt / Zu niedrig',
                  desc: '1-Monats-Widerspruch & MD-Gutachten-Abgleich.',
                },
              ] as { status: ApplicationOutcomeStatus; title: string; desc: string }[]
            ).map((opt) => {
              const active = profile.applicationTracking.outcomeStatus === opt.status;
              return (
                <button
                  key={opt.status}
                  type="button"
                  disabled={coCaregiverViewMode}
                  onClick={() => {
                    const nextGrade =
                      opt.status === 'bewilligt'
                        ? (Math.max(profile.currentCareGrade, orientation.estimatedGrade) as CareGrade)
                        : profile.currentCareGrade;
                    onUpdateProfile({
                      ...profile,
                      currentCareGrade: nextGrade,
                      currentCareGradeStatus: String(nextGrade) as CareGradeInputStatus,
                      applicationTracking: {
                        ...profile.applicationTracking,
                        outcomeStatus: opt.status,
                        approvedGrade: nextGrade,
                      },
                    });
                  }}
                  className={`p-4 rounded-xl text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EAE4D7] text-[#1C1917] ring-1 ring-[#1A3A34]'
                      : 'bg-[#F3EFE6]/70 text-[#57534E] hover:bg-[#F3EFE6]'
                  }`}
                >
                  <div className="font-semibold text-xs sm:text-sm flex items-center justify-between text-[#1C1917]">
                    <span>{opt.title}</span>
                    {active && <Check className="w-4 h-4 text-[#1A3A34] shrink-0" strokeWidth={1.6} />}
                  </div>
                  <p className="text-xs text-[#57534E] mt-1">{opt.desc}</p>
                </button>
              );
            })}
          </div>

          {profile.applicationTracking.outcomeStatus === 'bewilligt' && (
            <div className="p-5 rounded-xl bg-[#EAF2ED] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#2A5C45] flex items-center gap-1.5">
                  <Check className="w-4 h-4" strokeWidth={1.6} />
                  <span>
                    Geschafft – Pflegegrad <span className="font-mono tabular-nums">{profile.currentCareGrade}</span> ist im Profil aktiv!
                  </span>
                </div>
                <p className="text-xs text-[#57534E]">
                  Passen Sie jetzt im Tab „Leistungen“ Ihr Zuhause-Bleiben-Paket (131 € Entlastung, 40 % Umwandlung, 1.000 € Bayern-Bonus) an.
                </p>
              </div>
              <button
                type="button"
                onClick={onJumpToHomePackage}
                className="px-5 py-3 text-xs font-medium text-[#FCFBF8] bg-[#2A5C45] rounded-xl hover:bg-[#214a37] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <span>Zu „Leistungen“ wechseln</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
              </button>
            </div>
          )}

          {profile.applicationTracking.outcomeStatus === 'abgelehnt_zu_niedrig' && (
            <div className="p-5 rounded-xl bg-[#FBF3E4]/80 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#9A5B13] flex items-center gap-1.5">
                    <Clock className="w-4 h-4" strokeWidth={1.6} />
                    <span>1-Monats-Widerspruchsfrist (§ 84 SGG) · MD-Gutachten anfordern</span>
                  </div>
                  <p className="text-xs text-[#57534E] mt-0.5">{kassenCfg.objectionRulesHint}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyText('widerspruch', objectionText)}
                    className="px-4 py-2.5 text-xs font-medium text-[#1C1917] bg-[#FCFBF8] rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedId === 'widerspruch' ? (
                      <Check className="w-4 h-4 text-[#2A5C45]" strokeWidth={1.6} />
                    ) : (
                      <Copy className="w-4 h-4" strokeWidth={1.6} />
                    )}
                    <span>{copiedId === 'widerspruch' ? 'Kopiert!' : 'Widerspruch kopieren'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintDocument('widerspruch')}
                    className="px-4 py-2.5 text-xs font-medium text-[#FCFBF8] bg-[#1A3A34] rounded-xl hover:bg-[#122925] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" strokeWidth={1.6} />
                    <span>Drucken</span>
                  </button>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#FCFBF8] space-y-4 max-h-[300px] overflow-y-auto">
                <RuhepolLogo variant="print" />
                <pre className="text-xs font-mono text-[#1C1917] whitespace-pre-wrap leading-relaxed">
                  {objectionText}
                </pre>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
