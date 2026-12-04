import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  ShieldCheck,
  Play,
  PhoneCall,
  Activity,
  KeyRound,
  HeartHandshake,
  X,
  BookOpen,
  AlertTriangle,
  FileText,
  Printer,
  Copy,
  Info,
  PenLine,
} from 'lucide-react';
import {
  CAREGIVER_KVT_CURRICULUM,
  CAREGIVER_PHQ9_CHECKIN_QUESTIONS,
  CaregiverCheckInEntry,
  CaregiverSafetyGateStatus,
  CaregiverTherapyState,
  KvtLessonUnit,
  classifyPhq9LoadLevel,
  generateCaregiverDoctorReportText,
  getAllCurriculumLessons,
  getRecommendedTodayLesson,
  saveLessonJournalInTherapy,
  updateSafetyGateInTherapy,
} from '../utils/careLogic';
import { RuhepolLogo } from './RuhepolLogo';

interface CaregiverSelfCareModuleProps {
  therapy: CaregiverTherapyState;
  activeFocusLessonId: string | null;
  onStartFocusLesson: (lessonId: string) => void;
  onExitFocusLesson: () => void;
  onCompleteLesson: (lessonId: string) => void;
  onRecordCheckIn: (entry: CaregiverCheckInEntry) => void;
  onUpdateTherapy: (nextTherapy: CaregiverTherapyState) => void;
}

export const CaregiverSelfCareModule: React.FC<CaregiverSelfCareModuleProps> = ({
  therapy,
  activeFocusLessonId,
  onStartFocusLesson,
  onExitFocusLesson,
  onCompleteLesson,
  onRecordCheckIn,
  onUpdateTherapy,
}) => {
  const allLessons = getAllCurriculumLessons();
  const {
    weekModule: recommendedWeek,
    lesson: recommendedLesson,
    isAlreadyCompleted: isRecommendedCompleted,
  } = getRecommendedTodayLesson(therapy);

  // Selected week in the 12-week curriculum explorer
  const [selectedWeekNum, setSelectedWeekNum] = useState<number>(therapy.currentWeek || 1);

  // Focus Player step cursor (0..steps.length-1) and selected deterministic option per step
  const [focusStepIndex, setFocusStepIndex] = useState<number>(0);
  const [selectedStepOptions, setSelectedStepOptions] = useState<Record<number, string>>({});

  // Activation code input state
  const [codeInput, setCodeInput] = useState<string>(therapy.activationCode || '');
  const [codeSavedFeedback, setCodeSavedFeedback] = useState<boolean>(false);

  // Validated 2-minute Belastungs-Check modal/panel state
  const [checkInOpen, setCheckInOpen] = useState<boolean>(false);
  const [phqAnswers, setPhqAnswers] = useState<Record<string, number>>({
    phq_1_interest: 1,
    phq_2_mood: 1,
    phq_3_sleep_fatigue: 1,
  });
  const [stressSliderValue, setStressSliderValue] = useState<number>(
    therapy.checkIns.length > 0 ? therapy.checkIns[therapy.checkIns.length - 1].stressScore : 6
  );
  const [checkInSavedMessage, setCheckInSavedMessage] = useState<string | null>(null);

  // Personal emergency plan inline editor state
  const [emergencyPlanOpen, setEmergencyPlanOpen] = useState<boolean>(false);
  const [warningSignsInput, setWarningSignsInput] = useState<string>(
    therapy.personalEmergencyPlan.warningSigns
  );
  const [safePersonInput, setSafePersonInput] = useState<string>(
    therapy.personalEmergencyPlan.safePerson
  );
  const [emergencySavedFeedback, setEmergencySavedFeedback] = useState<boolean>(false);

  // Regulatory DiGA Intended Use Modal ("Zweckbestimmung & Gebrauchsanweisung")
  const [intendedUseModalOpen, setIntendedUseModalOpen] = useState<boolean>(false);

  // 1-Page Doctor Report Print Preview Modal ("Verlaufsbericht für Arztgespräch drucken")
  const [doctorReportModalOpen, setDoctorReportModalOpen] = useState<boolean>(false);
  const [copiedDoctorReport, setCopiedDoctorReport] = useState<boolean>(false);

  const completedSet = new Set(therapy.completedLessonIds);
  const completedCount = therapy.completedLessonIds.length;
  const totalLessonsCount = allLessons.length;

  const safetyGateStatus: CaregiverSafetyGateStatus = therapy.safetyGateStatus || 'pending';
  const isCrisisBlocked = safetyGateStatus === 'crisis_blocked';

  const latestCheckIn =
    therapy.checkIns.length > 0 ? therapy.checkIns[therapy.checkIns.length - 1] : null;
  const previousCheckIn =
    therapy.checkIns.length > 1 ? therapy.checkIns[therapy.checkIns.length - 2] : null;
  const loadClassification = classifyPhq9LoadLevel(latestCheckIn ? latestCheckIn.phq9Score : 9);

  const handleSetSafetyGateStatus = (nextStatus: CaregiverSafetyGateStatus) => {
    onUpdateTherapy(updateSafetyGateInTherapy(therapy, nextStatus));
  };

  const handleOpenLessonInFocus = (lesson: KvtLessonUnit) => {
    if (isCrisisBlocked) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (safetyGateStatus === 'pending') {
      onUpdateTherapy(updateSafetyGateInTherapy(therapy, 'cleared'));
    }
    setFocusStepIndex(0);
    setSelectedStepOptions({});
    onStartFocusLesson(lesson.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveActivationCode = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateTherapy({
      ...therapy,
      activationCode: codeInput.trim(),
      programStatus: therapy.programStatus === 'not_started' ? 'active' : therapy.programStatus,
    });
    setCodeSavedFeedback(true);
    setTimeout(() => setCodeSavedFeedback(false), 2500);
  };

  const handleSubmitCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    const raw3Sum =
      (phqAnswers.phq_1_interest ?? 1) +
      (phqAnswers.phq_2_mood ?? 1) +
      (phqAnswers.phq_3_sleep_fatigue ?? 1);
    const calculatedPhq9 = Math.min(27, Math.max(0, raw3Sum * 3));
    const todayDe = new Date().toLocaleDateString('de-DE');

    onRecordCheckIn({
      date: todayDe,
      phq9Score: calculatedPhq9,
      stressScore: stressSliderValue,
    });
    setCheckInOpen(false);
    setCheckInSavedMessage(
      `Belastungs-Check vom ${todayDe} gespeichert (PHQ-9-Orientierungswert: ${calculatedPhq9}/27 · Stress-Skala: ${stressSliderValue}/10).`
    );
  };

  const handleSaveEmergencyPlan = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateTherapy({
      ...therapy,
      personalEmergencyPlan: {
        warningSigns: warningSignsInput.trim(),
        safePerson: safePersonInput.trim(),
      },
    });
    setEmergencySavedFeedback(true);
    setTimeout(() => setEmergencySavedFeedback(false), 2500);
  };

  const handleUpdateLessonJournalNote = (lessonId: string, text: string) => {
    onUpdateTherapy(saveLessonJournalInTherapy(therapy, lessonId, text));
  };

  // ============================================================================
  // DETERMINISTISCHER VOLLBILD-FOKUS-PLAYER FÜR KVT-ÜBUNGEN
  // (Gleicher ruhiger Duolingo-Fokus-Modus wie beim Höherstufungs-Assistenten)
  // ============================================================================
  if (activeFocusLessonId) {
    const activeLesson =
      allLessons.find((l) => l.id === activeFocusLessonId) || recommendedLesson;
    const activeLessonWeek =
      CAREGIVER_KVT_CURRICULUM.find((w) => w.weekNumber === activeLesson.weekNumber) ||
      recommendedWeek;
    const totalSteps = activeLesson.steps.length;
    const safeStepIdx = Math.min(Math.max(0, focusStepIndex), totalSteps - 1);
    const currentStep = activeLesson.steps[safeStepIdx];
    const progressPercent = Math.round(((safeStepIdx + 1) / totalSteps) * 100);
    const chosenOptionId = selectedStepOptions[safeStepIdx] || currentStep.options[0]?.id;
    const chosenOption =
      currentStep.options.find((o) => o.id === chosenOptionId) || currentStep.options[0];
    const journalNoteValue = therapy.lessonJournalEntries?.[activeLesson.id] || '';

    const handleNextOrFinish = () => {
      if (safeStepIdx < totalSteps - 1) {
        setFocusStepIndex(safeStepIdx + 1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        onCompleteLesson(activeLesson.id);
        setSelectedWeekNum(
          activeLesson.weekNumber < 12 &&
            activeLessonWeek.lessons.every(
              (l) => l.id === activeLesson.id || completedSet.has(l.id)
            )
            ? activeLesson.weekNumber + 1
            : activeLesson.weekNumber
        );
        onExitFocusLesson();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    return (
      <div className="min-h-screen bg-[#F3EFE6] text-[#1C1917] flex flex-col justify-between p-4 sm:p-8">
        {/* Focus Top Bar: Progress bar + Deterministischer Hinweis + Close button */}
        <header className="max-w-xl w-full mx-auto space-y-3 pt-1">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="px-3 py-1 rounded-full bg-[#C2593F]/12 text-[#C2593F] text-xs font-semibold whitespace-nowrap shrink-0">
                Schritt <span className="font-mono tabular-nums">{safeStepIdx + 1}</span> /{' '}
                <span className="font-mono tabular-nums">{totalSteps}</span>
              </span>
              <span className="text-xs font-medium text-[#57534E] truncate">
                Woche <span className="font-mono tabular-nums">{String(activeLesson.weekNumber).padStart(2, '0')}</span> ·{' '}
                {activeLesson.title}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF2ED] text-[#2A5C45] text-xs font-medium whitespace-nowrap">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
                <span>Deterministisch · Ohne KI</span>
              </span>
              <button
                type="button"
                onClick={onExitFocusLesson}
                aria-label="KVT-Übung schließen und zur Übersicht zurückkehren"
                className="px-3.5 py-2 rounded-xl bg-[#FCFBF8] hover:bg-[#EAE4D7] border border-[#1C1917]/[0.07] text-xs font-medium text-[#1C1917] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.6} />
                <span>Beenden</span>
              </button>
            </div>
          </div>

          {/* Ruhiger Fortschrittsbalken */}
          <div
            className="w-full h-2 rounded-full bg-[#EAE4D7] overflow-hidden"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-[#1A3A34] transition-all duration-200 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </header>

        {/* Center: 1 Fokuskarte in der Mitte */}
        <main className="max-w-xl w-full mx-auto my-6 sm:my-10">
          <article className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#1C1917]/[0.06]">
              <span className="text-xs font-semibold text-[#1A3A34]">
                {currentStep.stepBadgeLabel}
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E]">
                <Clock className="w-3.5 h-3.5 text-[#1A3A34]" strokeWidth={1.6} />
                <span>ca. {activeLesson.durationMinutes} Min. Gesamtdauer</span>
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917] tracking-[-0.02em] leading-snug">
                {currentStep.title}
              </h1>
              <p className="text-base font-medium text-[#1C1917] leading-relaxed">
                {currentStep.leadText}
              </p>
            </div>

            <div className="space-y-3 text-sm sm:text-base text-[#57534E] leading-relaxed">
              {currentStep.bodyParagraphs.map((paragraph, pIdx) => (
                <p key={pIdx}>{paragraph}</p>
              ))}
            </div>

            {/* KVT-Merksatz */}
            <div className="p-4 rounded-xl bg-[#F3EFE6] text-xs sm:text-sm text-[#1C1917] space-y-1">
              <div className="font-semibold text-[#1A3A34]">Leitgedanke dieser Übung:</div>
              <p className="leading-relaxed">{currentStep.keyTakeaway}</p>
            </div>

            {/* Konkreter Alltags-Transfer im 3. Schritt */}
            {currentStep.everydayTransferTask && (
              <div className="p-4 rounded-xl bg-[#EAF2ED] border border-[#2A5C45]/15 text-xs sm:text-sm text-[#1C1917] space-y-1">
                <div className="font-semibold text-[#2A5C45]">
                  Konkreter Alltags-Transfer für diese Woche:
                </div>
                <p className="leading-relaxed">{currentStep.everydayTransferTask}</p>
              </div>
            )}

            {/* Interaktive Reflexions- oder Schreibübung (Gedanken-Check / Kraft-Bilanz) im 2. Schritt */}
            {currentStep.writingPromptLabel && (
              <div className="pt-2 border-t border-[#1C1917]/[0.06] space-y-2.5">
                <label
                  htmlFor={`kvt-writing-exercise-${activeLesson.id}`}
                  className="text-xs sm:text-sm font-semibold text-[#1A3A34] flex items-center gap-1.5"
                >
                  <PenLine className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                  <span>{currentStep.writingPromptLabel}</span>
                </label>
                <textarea
                  id={`kvt-writing-exercise-${activeLesson.id}`}
                  rows={3}
                  value={journalNoteValue}
                  onChange={(e) => handleUpdateLessonJournalNote(activeLesson.id, e.target.value)}
                  placeholder={
                    currentStep.writingPromptPlaceholder ||
                    'Notiere hier deinen persönlichen Entlastungssatz oder deine Kraft-Bilanz (bleibt 100 % lokal im DiGA-Schutzbereich)…'
                  }
                  className="w-full rounded-xl bg-[#F3EFE6]/80 border border-[#1C1917]/[0.08] p-3.5 text-xs sm:text-sm text-[#1C1917] placeholder:text-[#57534E]/80 focus:border-[#1A3A34] focus:outline-none leading-relaxed"
                />
                <p className="text-[11px] text-[#57534E]">
                  Deine Notiz wird deterministisch nur in deinem Selbstfürsorge-Bereich gespeichert (100 % durch die KI-Firewall geschützt).
                </p>
              </div>
            )}

            {/* Deterministische Reflexions-Auswahl (Feste KVT-Antworten ohne KI) */}
            <div className="pt-2 border-t border-[#1C1917]/[0.06] space-y-3">
              <div className="text-sm font-semibold text-[#1C1917]">
                {currentStep.interactivePromptQuestion}
              </div>

              <div className="space-y-2.5" role="radiogroup" aria-label={currentStep.interactivePromptQuestion}>
                {currentStep.options.map((opt) => {
                  const isSelected = chosenOption?.id === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() =>
                        setSelectedStepOptions((prev) => ({
                          ...prev,
                          [safeStepIdx]: opt.id,
                        }))
                      }
                      className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                        isSelected
                          ? 'bg-[#1A3A34] text-[#FCFBF8] border-[#1A3A34]'
                          : 'bg-[#F3EFE6]/70 hover:bg-[#EAE4D7] text-[#1C1917] border-[#1C1917]/[0.07]'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-xs shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-[#FCFBF8] text-[#1A3A34] font-semibold'
                            : 'bg-[#FCFBF8] text-[#57534E] border border-[#1C1917]/20'
                        }`}
                      >
                        {isSelected ? <Check className="w-3.5 h-3.5" strokeWidth={2} /> : null}
                      </span>
                      <div className="space-y-1 min-w-0">
                        <div className="text-sm font-semibold leading-snug">{opt.label}</div>
                        <div
                          className={`text-xs leading-relaxed ${
                            isSelected ? 'text-[#FCFBF8]/85' : 'text-[#57534E]'
                          }`}
                        >
                          {opt.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Deterministische therapeutische Einordnung zur gewählten Option */}
              {chosenOption && (
                <div className="p-4 rounded-xl bg-[#EAF2ED] text-xs sm:text-sm text-[#1C1917] space-y-1">
                  <div className="font-semibold text-[#2A5C45]">
                    KVT-Einordnung (fest hinterlegter Therapieschritt):
                  </div>
                  <p className="leading-relaxed">{chosenOption.therapeuticFeedback}</p>
                </div>
              )}
            </div>
          </article>
        </main>

        {/* Bottom Bar: Zurück / Weiter */}
        <footer className="max-w-xl w-full mx-auto pt-2 pb-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                if (safeStepIdx > 0) {
                  setFocusStepIndex(safeStepIdx - 1);
                } else {
                  onExitFocusLesson();
                }
              }}
              className="px-5 py-3 rounded-xl bg-[#FCFBF8] hover:bg-[#EAE4D7] border border-[#1C1917]/[0.07] text-sm font-medium text-[#1C1917] inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
              <span>{safeStepIdx > 0 ? 'Zurück' : 'Zur Übersicht'}</span>
            </button>

            <button
              type="button"
              onClick={handleNextOrFinish}
              className="flex-1 sm:flex-none px-6 py-3 rounded-xl bg-[#C2593F] hover:bg-[#A84A32] text-[#FCFBF8] text-sm sm:text-base font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>
                {safeStepIdx < totalSteps - 1
                  ? 'Weiter'
                  : 'Einheit abschließen & Fortschritt speichern'}
              </span>
              {safeStepIdx < totalSteps - 1 ? (
                <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
              ) : (
                <Check className="w-4 h-4" strokeWidth={1.8} />
              )}
            </button>
          </div>

          <div className="text-center text-[11px] text-[#57534E]">
            Akute Krise? Ärztlicher Bereitschaftsdienst <strong className="font-mono">116 117</strong> ·
            TelefonSeelsorge <strong className="font-mono">0800 111 0 111</strong> · Notruf{' '}
            <strong className="font-mono">112</strong>
          </div>
        </footer>
      </div>
    );
  }

  const selectedWeekModule =
    CAREGIVER_KVT_CURRICULUM.find((w) => w.weekNumber === selectedWeekNum) ||
    CAREGIVER_KVT_CURRICULUM[0];
  const doctorReportText = generateCaregiverDoctorReportText(therapy);

  // SVG Chart geometry for PHQ-9 (0..27) and Stress (0..10)
  const chartPoints = therapy.checkIns.slice(-8);
  const chartWidth = 340;
  const chartHeight = 115;
  const padX = 24;
  const padY = 18;
  const innerW = chartWidth - padX * 2;
  const innerH = chartHeight - padY * 2;

  const getChartX = (idx: number, total: number) =>
    total <= 1 ? padX + innerW / 2 : padX + (idx / (total - 1)) * innerW;
  const getPhqY = (score: number) =>
    padY + innerH - (Math.min(27, Math.max(0, score)) / 27) * innerH;
  const getStressY = (score: number) =>
    padY + innerH - (Math.min(10, Math.max(0, score)) / 10) * innerH;

  const phqPolyline = chartPoints
    .map((ci, idx) => `${getChartX(idx, chartPoints.length)},${getPhqY(ci.phq9Score)}`)
    .join(' ');
  const stressPolyline = chartPoints
    .map((ci, idx) => `${getChartX(idx, chartPoints.length)},${getStressY(ci.stressScore)}`)
    .join(' ');

  // ============================================================================
  // AUFGERÄUMTE STARTANSICHT IM 5. TAB „SELBSTFÜRSORGE“ (OHNE SCROLL-WAND)
  // ============================================================================
  return (
    <div className="space-y-8">
      {/* 1. RUHIGE SERIFEN-ÜBERSCHRIFT + SUB-MARKE RUHEPOL BALANCE + SYSTEM-HINWEIS-BADGE + ZWECKBESTIMMUNG LINK */}
      <header className="pb-6 border-b border-[#1C1917]/[0.06] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <RuhepolLogo variant="header" subBrand="balance" />

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EAF2ED] text-[#2A5C45] text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 shrink-0" strokeWidth={1.6} />
              <span>Leitlinienbasierter Therapie-Pfad · Deterministisch &amp; ohne KI-Einfluss</span>
            </div>

            <button
              type="button"
              onClick={() => setIntendedUseModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3EFE6] hover:bg-[#EAE4D7] text-xs font-medium text-[#1A3A34] cursor-pointer transition-colors"
            >
              <Info className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
              <span>Zweckbestimmung &amp; Gebrauchsanweisung</span>
            </button>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917] tracking-[-0.02em]">
            Mentale Entlastung für dich als Pflegeperson
          </h1>
          <p className="text-sm text-[#57534E] max-w-2xl">
            Isolierter Selbstfürsorge-Bereich auf Account-Ebene (12-Wochen-KVT-Programm mit 36 praxisnahen 5-Minuten-Einheiten nach DiGA-/BfArM-Logik, technisch 100 % getrennt von deinen Pflegefällen und vom KI-Chat).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setDoctorReportModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#FCFBF8] hover:bg-[#EAE4D7] border border-[#1C1917]/[0.07] text-[#1A3A34] text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Printer className="w-4 h-4 shrink-0" strokeWidth={1.6} />
            <span>Verlaufsbericht für Arztgespräch drucken</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCheckInOpen((prev) => !prev);
              setCheckInSavedMessage(null);
            }}
            className="px-4 py-2.5 rounded-xl bg-[#1A3A34] hover:bg-[#122925] text-[#FCFBF8] text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Activity className="w-4 h-4 shrink-0" strokeWidth={1.6} />
            <span>Wöchentlichen Belastungs-Check durchführen</span>
          </button>
        </div>
      </header>

      {/* REGULATORISCHES SICHERHEITS-GATE & EIGNUNGS-CHECK-IN (DiGA-STANDARD) */}
      <section
        aria-label="Sicherheits- und Eignungs-Check-in"
        className={`rounded-2xl p-5 sm:p-6 border shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-4 ${
          isCrisisBlocked
            ? 'bg-[#FBF3E4] border-[#C2593F]/30'
            : 'bg-[#FCFBF8] border-[#1C1917]/[0.07]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[#1A3A34]">
                Sicherheits- &amp; Eignungs-Check-in (DiGA-Standard)
              </span>
              {safetyGateStatus === 'cleared' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EAF2ED] text-[#2A5C45] text-[11px] font-semibold">
                  <Check className="w-3 h-3" strokeWidth={2} />
                  <span>Keine akute Krise bestätigt · Programm freigegeben</span>
                </span>
              )}
            </div>
            <p className="text-sm font-medium text-[#1C1917]">
              Liegt bei dir aktuell eine akute psychische Krise oder akute Selbstgefährdung vor?
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleSetSafetyGateStatus('cleared')}
              aria-pressed={safetyGateStatus === 'cleared'}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                safetyGateStatus === 'cleared'
                  ? 'bg-[#1A3A34] text-[#FCFBF8]'
                  : 'bg-[#F3EFE6] hover:bg-[#EAE4D7] text-[#1C1917]'
              }`}
            >
              <Check className="w-3.5 h-3.5" strokeWidth={1.8} />
              <span>Nein, keine akute Krise</span>
            </button>

            <button
              type="button"
              onClick={() => handleSetSafetyGateStatus('crisis_blocked')}
              aria-pressed={isCrisisBlocked}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                isCrisisBlocked
                  ? 'bg-[#C2593F] text-[#FCFBF8]'
                  : 'bg-[#F3EFE6] hover:bg-[#EAE4D7] text-[#9A5B13]'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>Ja, ich brauche sofortige Krisenhilfe</span>
            </button>
          </div>
        </div>

        {/* WENN „JA“ GEWÄHLT WURDE: PROGRAMM STARTET NICHT, SONDERN ZEIGT SOFORT RUHIG & RESPEKTVOLL DIE DIREKTEN NOTFALLHILFEN */}
        {isCrisisBlocked && (
          <div
            role="alert"
            className="pt-4 border-t border-[#9A5B13]/20 space-y-4 text-xs sm:text-sm text-[#1C1917]"
          >
            <div className="space-y-1.5">
              <div className="font-semibold text-[#C2593F] text-base">
                Du musst diese Situation nicht allein durchstehen – bitte wende dich jetzt direkt an eine persönliche Krisenhilfe.
              </div>
              <p className="text-[#57534E] leading-relaxed">
                Aus Sicherheitsgründen pausiert das 12-Wochen-Selbsthilfeprogramm, solange eine akute psychische Krise oder Selbstgefährdung vorliegt. Ein digitales Trainingsprogramm kann in akuten Ausnahmesituationen kein persönliches ärztliches oder therapeutisches Gespräch ersetzen.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div className="p-4 rounded-xl bg-[#FCFBF8] border border-[#C2593F]/25 space-y-1">
                <div className="text-xs font-semibold text-[#C2593F]">
                  1. Akuter Notruf (Rettungsdienst)
                </div>
                <div className="text-lg font-mono font-semibold text-[#C2593F] tabular-nums">
                  <a href="tel:112" className="hover:underline inline-flex items-center gap-2">
                    <PhoneCall className="w-4 h-4" strokeWidth={1.8} />
                    <span>112</span>
                  </a>
                </div>
                <p className="text-xs text-[#57534E]">
                  Sofortige Hilfe bei unmittelbarer Gefahr oder akuter Selbstgefährdung (24/7).
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#FCFBF8] border border-[#1C1917]/[0.08] space-y-1">
                <div className="text-xs font-semibold text-[#1A3A34]">
                  2. Ärztlicher Bereitschaftsdienst
                </div>
                <div className="text-lg font-mono font-semibold text-[#1C1917] tabular-nums">
                  <a href="tel:116117" className="hover:underline inline-flex items-center gap-2">
                    <PhoneCall className="w-4 h-4 text-[#1A3A34]" strokeWidth={1.8} />
                    <span>116 117</span>
                  </a>
                </div>
                <p className="text-xs text-[#57534E]">
                  Ärztliche Akuthilfe rund um die Uhr – auch nachts und am Wochenende.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#FCFBF8] border border-[#1C1917]/[0.08] space-y-1">
                <div className="text-xs font-semibold text-[#1A3A34]">
                  3. TelefonSeelsorge (Anonym &amp; kostenfrei)
                </div>
                <div className="text-lg font-mono font-semibold text-[#1C1917] tabular-nums">
                  <a href="tel:08001110111" className="hover:underline inline-flex items-center gap-2">
                    <PhoneCall className="w-4 h-4 text-[#1A3A34]" strokeWidth={1.8} />
                    <span>0800 111 0 111</span>
                  </a>
                </div>
                <p className="text-xs text-[#57534E]">
                  Vertrauliches Gespräch mit geschulten Krisenbegleitern zu jeder Tages- und Nachtzeit.
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Bestätigung nach gespeichertem Belastungs-Check */}
      {checkInSavedMessage && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-[#EAF2ED] border border-[#2A5C45]/15 flex items-center justify-between gap-3 text-xs sm:text-sm text-[#1C1917]"
        >
          <div className="flex items-center gap-2.5">
            <Check className="w-4 h-4 text-[#2A5C45] shrink-0" strokeWidth={1.8} />
            <span className="font-medium">{checkInSavedMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setCheckInSavedMessage(null)}
            className="text-xs font-semibold text-[#2A5C45] hover:underline cursor-pointer"
          >
            Ausblenden
          </button>
        </div>
      )}

      {/* VALIDIERTER 2-MINUTEN-BELASTUNGS-CHECK (PHQ-9 / STRESS-SKALA PANEL) */}
      {checkInOpen && (
        <section
          aria-label="Wöchentlicher 2-Minuten-Belastungs-Check"
          className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-7 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6"
        >
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#1C1917]/[0.06]">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-[#1A3A34]">
                Validierte Verlaufs-Skala · PHQ-9 &amp; Pflege-Stress-Index
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-medium text-[#1C1917]">
                Wöchentlicher 2-Minuten-Belastungs-Check
              </h2>
              <p className="text-xs sm:text-sm text-[#57534E]">
                Dokumentiert deinen persönlichen Belastungsverlauf für Arztgespräche und den Nachweis des positiven Versorgungseffekts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCheckInOpen(false)}
              aria-label="Belastungs-Check schließen"
              className="p-2 rounded-xl text-[#57534E] hover:text-[#1C1917] hover:bg-[#EAE4D7]/60 cursor-pointer"
            >
              <X className="w-5 h-5" strokeWidth={1.6} />
            </button>
          </div>

          <form onSubmit={handleSubmitCheckIn} className="space-y-6">
            <div className="space-y-5">
              {CAREGIVER_PHQ9_CHECKIN_QUESTIONS.map((q) => {
                const currentVal = phqAnswers[q.id] ?? 1;
                return (
                  <div key={q.id} className="space-y-2.5 pb-4 border-b border-[#1C1917]/[0.06]">
                    <div className="text-sm font-semibold text-[#1C1917]">{q.title}</div>
                    <p className="text-xs text-[#57534E]">{q.subtitle}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
                      {q.options.map((opt) => {
                        const active = currentVal === opt.score;
                        return (
                          <button
                            key={opt.score}
                            type="button"
                            onClick={() =>
                              setPhqAnswers((prev) => ({
                                ...prev,
                                [q.id]: opt.score,
                              }))
                            }
                            className={`px-3.5 py-2.5 rounded-xl text-xs font-medium text-left border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#1A3A34] text-[#FCFBF8] border-[#1A3A34]'
                                : 'bg-[#F3EFE6]/70 hover:bg-[#EAE4D7] text-[#1C1917] border-[#1C1917]/[0.07]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Subjektive Pflege-Stress-Skala (0 bis 10) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="caregiver-stress-range" className="text-sm font-semibold text-[#1C1917]">
                    4. Aktuelles subjektives Stress-Level im Pflegealltag (0 bis 10)
                  </label>
                  <span className="font-mono text-base font-semibold text-[#1A3A34] tabular-nums">
                    {stressSliderValue} / 10
                  </span>
                </div>
                <input
                  id="caregiver-stress-range"
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={stressSliderValue}
                  onChange={(e) => setStressSliderValue(Number(e.target.value))}
                  className="w-full accent-[#1A3A34] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#57534E] font-mono tabular-nums">
                  <span>0 (Ruhig &amp; erholt)</span>
                  <span>5 (Spürbar gefordert)</span>
                  <span>10 (Akute Überlastung)</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCheckInOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-[#F3EFE6] hover:bg-[#EAE4D7] text-xs sm:text-sm font-medium text-[#1C1917] cursor-pointer"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#C2593F] hover:bg-[#A84A32] text-[#FCFBF8] text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Check className="w-4 h-4" strokeWidth={1.8} />
                <span>Belastungs-Check speichern</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* 2. ASYMMETRISCHES 2-SPALTEN-LAYOUT (DESKTOP 8 / 4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* LINKE HAUPTSPALTE (8 SPALTEN): 1 PROMINENTE FOKUS-KARTE FÜR DIE HEUTIGE 5-MINUTEN-ÜBUNG + KOMPAKTER 12-WOCHEN-PFAD */}
        <div className="lg:col-span-8 space-y-7">
          {/* 1 PROMINENTE FOKUS-KARTE FÜR DIE HEUTIGE 5-MINUTEN-ÜBUNG */}
          <section
            aria-label="Deine heutige 5-Minuten-KVT-Übung"
            className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] flex flex-col justify-between gap-6"
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1C1917]/[0.06]">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3 py-1 rounded-full bg-[#C2593F]/12 text-[#C2593F] text-xs font-semibold">
                    Woche{' '}
                    <span className="font-mono tabular-nums">
                      {String(recommendedWeek.weekNumber).padStart(2, '0')}
                    </span>{' '}
                    von <span className="font-mono tabular-nums">12</span>
                  </span>
                  <span className="text-xs font-medium text-[#57534E]">
                    {isRecommendedCompleted
                      ? 'Empfohlene Wiederholungs-Einheit'
                      : 'Deine heutige 5-Minuten-Einheit'}
                  </span>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3EFE6] text-[#57534E] text-xs font-medium">
                  <Clock className="w-3.5 h-3.5 text-[#1A3A34]" strokeWidth={1.6} />
                  <span>{recommendedLesson.categoryLabel}</span>
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[#1A3A34]">
                  Modul {recommendedWeek.weekNumber}: {recommendedWeek.title}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917] tracking-[-0.02em] leading-snug">
                  {recommendedLesson.title}
                </h2>
                <p className="text-base text-[#57534E] leading-relaxed">
                  {recommendedLesson.subtitle}
                </p>
              </div>

              <div className="pt-4 border-t border-[#1C1917]/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#57534E]">
                <span>
                  Therapeutisches Ziel:{' '}
                  <strong className="font-medium text-[#1C1917]">
                    {recommendedLesson.clinicalGoal}
                  </strong>
                </span>
                <span className="text-[#1A3A34] font-medium whitespace-nowrap">
                  3 geführte KVT-Schritte
                </span>
              </div>
            </div>

            <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <button
                type="button"
                disabled={isCrisisBlocked}
                onClick={() => handleOpenLessonInFocus(recommendedLesson)}
                className="flex-1 inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#C2593F] hover:bg-[#A84A32] disabled:opacity-45 text-[#FCFBF8] font-medium text-base transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                <span>
                  {isCrisisBlocked
                    ? 'In akuter Krise pausiert – Bitte Notfallhilfe nutzen'
                    : 'Übung starten'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setEmergencyPlanOpen((prev) => !prev)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F3EFE6]/85 hover:bg-[#EAE4D7] text-[#1A3A34] font-medium text-sm transition-colors cursor-pointer"
              >
                <HeartHandshake className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                <span>Persönlicher Notfallplan</span>
              </button>
            </div>
          </section>

          {/* OPTIONAL AUFKLAPPBARER PERSÖNLICHER NOTFALL- & SCHUTZPLAN */}
          {emergencyPlanOpen && (
            <section
              aria-label="Persönlicher Notfall- und Schutzplan"
              className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-4"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#1C1917]/[0.06]">
                <div>
                  <h3 className="font-display text-lg font-medium text-[#1C1917]">
                    Persönlicher Notfall- &amp; Schutzplan („Gelbe Ampel“)
                  </h3>
                  <p className="text-xs text-[#57534E]">
                    Deine persönlichen Frühwarnzeichen und deine sichere Vertrauensperson für Phasen hoher Belastung.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEmergencyPlanOpen(false)}
                  aria-label="Notfallplan schließen"
                  className="p-1.5 rounded-lg text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.6} />
                </button>
              </div>

              <form onSubmit={handleSaveEmergencyPlan} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="emergency-warning-signs" className="text-xs font-semibold text-[#1C1917] block">
                    Meine persönlichen Frühwarnzeichen („Gelbe Ampel“):
                  </label>
                  <input
                    id="emergency-warning-signs"
                    type="text"
                    value={warningSignsInput}
                    onChange={(e) => setWarningSignsInput(e.target.value)}
                    placeholder="z. B. Nächtliches Grübeln ab 2 Uhr, Nackenverspannung, Gereiztheit"
                    className="w-full rounded-xl bg-[#F3EFE6]/75 border border-[#1C1917]/[0.08] px-3.5 py-2.5 text-xs sm:text-sm text-[#1C1917] focus:border-[#1A3A34] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="emergency-safe-person" className="text-xs font-semibold text-[#1C1917] block">
                    Meine sichere Vertrauensperson / Anlaufstelle bei Überlastung:
                  </label>
                  <input
                    id="emergency-safe-person"
                    type="text"
                    value={safePersonInput}
                    onChange={(e) => setSafePersonInput(e.target.value)}
                    placeholder="z. B. Schwester, Hausarztpraxis, BARMER Pflegeberatung"
                    className="w-full rounded-xl bg-[#F3EFE6]/75 border border-[#1C1917]/[0.08] px-3.5 py-2.5 text-xs sm:text-sm text-[#1C1917] focus:border-[#1A3A34] focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  {emergencySavedFeedback ? (
                    <span className="text-xs font-medium text-[#2A5C45] inline-flex items-center gap-1.5">
                      <Check className="w-4 h-4" strokeWidth={1.8} />
                      <span>Persönlicher Schutzplan gespeichert</span>
                    </span>
                  ) : (
                    <span className="text-[11px] text-[#57534E]">
                      100 % lokal im Account-Schutzbereich gespeichert
                    </span>
                  )}

                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-[#1A3A34] hover:bg-[#122925] text-[#FCFBF8] text-xs font-medium cursor-pointer transition-colors"
                  >
                    Schutzplan speichern
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* KOMPAKTER 12-WOCHEN-KVT-LEHRPLAN (MODUL-WÄHLER OHNE SCROLL-WAND) */}
          <section
            aria-label="Deterministischer 12-Wochen-KVT-Lehrplan"
            className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#1C1917]/[0.06]">
              <div>
                <h3 className="font-display text-lg sm:text-xl font-medium text-[#1C1917]">
                  12-Wochen-KVT-Lehrplan für pflegende Angehörige
                </h3>
                <p className="text-xs text-[#57534E]">
                  Wähle eine Woche (01 bis 12), um die 3 zugehörigen 5-Minuten-Einheiten einzusehen oder zu starten.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#1A3A34] font-semibold whitespace-nowrap shrink-0">
                {completedCount} / {totalLessonsCount} Einheiten erledigt
              </span>
            </div>

            {/* 12 Wochen-Buttons kompakt in einer Zeile / Grid */}
            <div
              className="grid grid-cols-6 sm:grid-cols-12 gap-1.5"
              role="tablist"
              aria-label="12 KVT-Wochenmodule"
            >
              {CAREGIVER_KVT_CURRICULUM.map((week) => {
                const isSelected = week.weekNumber === selectedWeekModule.weekNumber;
                const weekDone = week.lessons.every((l) => completedSet.has(l.id));
                return (
                  <button
                    key={week.weekNumber}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedWeekNum(week.weekNumber)}
                    className={`py-2 px-1 rounded-xl font-mono text-xs font-medium tabular-nums transition-colors cursor-pointer flex flex-col items-center justify-center gap-0.5 border ${
                      isSelected
                        ? 'bg-[#1A3A34] text-[#FCFBF8] border-[#1A3A34]'
                        : weekDone
                        ? 'bg-[#EAF2ED] text-[#2A5C45] border-[#2A5C45]/20 hover:bg-[#EAF2ED]/80'
                        : 'bg-[#F3EFE6]/70 text-[#1C1917] border-[#1C1917]/[0.06] hover:bg-[#EAE4D7]'
                    }`}
                  >
                    <span>{String(week.weekNumber).padStart(2, '0')}</span>
                    {weekDone && <Check className="w-3 h-3" strokeWidth={2} />}
                  </button>
                );
              })}
            </div>

            {/* Ausgewähltes Wochen-Modul und seine 3 kurzen 5-Minuten-Einheiten */}
            <div className="pt-2 space-y-4">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#C2593F] font-mono tabular-nums">
                  Woche {String(selectedWeekModule.weekNumber).padStart(2, '0')} / 12 ·{' '}
                  {selectedWeekModule.clinicalFocus}
                </div>
                <h4 className="font-display text-lg font-medium text-[#1C1917]">
                  {selectedWeekModule.title}
                </h4>
                <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                  {selectedWeekModule.summary}
                </p>
              </div>

              <div className="divide-y divide-[#1C1917]/[0.06] border-t border-[#1C1917]/[0.06]">
                {selectedWeekModule.lessons.map((lesson) => {
                  const isDone = completedSet.has(lesson.id);
                  return (
                    <div
                      key={lesson.id}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-[#1A3A34]">
                            Einheit {lesson.unitNumber}: {lesson.categoryLabel}
                          </span>
                          {isDone && (
                            <span className="inline-flex items-center gap-1 text-[#2A5C45] font-medium">
                              <Check className="w-3.5 h-3.5" strokeWidth={1.8} />
                              <span>Abgeschlossen</span>
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-semibold text-[#1C1917]">
                          {lesson.title}
                        </div>
                        <p className="text-xs text-[#57534E]">{lesson.subtitle}</p>
                      </div>

                      <button
                        type="button"
                        disabled={isCrisisBlocked}
                        onClick={() => handleOpenLessonInFocus(lesson)}
                        className={`self-start sm:self-center shrink-0 px-4 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-45 ${
                          isDone
                            ? 'bg-[#F3EFE6] hover:bg-[#EAE4D7] text-[#1A3A34]'
                            : 'bg-[#1A3A34] hover:bg-[#122925] text-[#FCFBF8]'
                        }`}
                      >
                        <BookOpen className="w-3.5 h-3.5" strokeWidth={1.6} />
                        <span>{isDone ? 'Wiederholen' : 'Übung starten'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* RECHTE NEBENSPALTE (4 SPALTEN): AKTUELLER VERLAUFS-KOMPASS + VERLAUFS-CHART + ARZTBERICHT + KASSEN-CODE */}
        <aside
          aria-label="Verlaufs-Kompass Selbstfürsorge"
          className="lg:col-span-4 bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 shadow-[0_2px_14px_rgba(28,25,23,0.04)] divide-y divide-[#1C1917]/[0.06]"
        >
          {/* Position 1: Aktuelle Woche 01 / 12 & Programm-Status */}
          <div className="pb-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1A3A34]">
                Verlaufs-Kompass
              </span>
              <span className="text-xs font-medium text-[#2A5C45] bg-[#EAF2ED] px-2.5 py-0.5 rounded-full">
                {therapy.programStatus === 'completed'
                  ? 'Abgeschlossen'
                  : therapy.programStatus === 'active'
                  ? 'Aktiv'
                  : 'Bereit'}
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xs text-[#57534E]">Aktuelle Programm-Woche</span>
              <span className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums whitespace-nowrap shrink-0">
                {String(therapy.currentWeek).padStart(2, '0')} / 12
              </span>
            </div>

            <p className="text-xs text-[#57534E] leading-relaxed">
              <span className="font-mono tabular-nums text-[#1C1917] font-semibold">
                {completedCount}
              </span>{' '}
              von{' '}
              <span className="font-mono tabular-nums text-[#1C1917] font-semibold">
                {totalLessonsCount}
              </span>{' '}
              KVT-Einheiten abgeschlossen.
            </p>
          </div>

          {/* Position 2: Letzter Belastungs-Check, Verlaufs-Diagramm & Arzt-Bericht */}
          <div className="py-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#1A3A34]">
                Belastungs-Verlauf (PHQ-9 &amp; Stress)
              </span>
              {latestCheckIn && (
                <span className="text-xs font-mono tabular-nums text-[#57534E]">
                  {latestCheckIn.date}
                </span>
              )}
            </div>

            {latestCheckIn ? (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs text-[#57534E]">PHQ-9-Orientierung:</span>
                    <span className="font-mono text-base font-semibold text-[#1C1917] tabular-nums">
                      {latestCheckIn.phq9Score} / 27 Pkt.
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs text-[#57534E]">Pflege-Stress-Skala:</span>
                    <span className="font-mono text-base font-semibold text-[#C2593F] tabular-nums">
                      {latestCheckIn.stressScore} / 10
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[#2A5C45]">
                    {loadClassification.label}
                    {previousCheckIn && (
                      <span className="text-[#57534E] font-normal">
                        {' '}
                        · Vorwert:{' '}
                        <span className="font-mono tabular-nums">{previousCheckIn.phq9Score}</span> Pkt.
                      </span>
                    )}
                  </div>
                </div>

                {/* RUHIGES VERLAUFS-DIAGRAMM IN TANNENGRÜN (#1A3A34) & TERRAKOTTA (#C2593F) */}
                {chartPoints.length > 0 && (
                  <div className="p-3 rounded-xl bg-[#F3EFE6]/75 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#1A3A34]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#1A3A34] inline-block" />
                        <span>PHQ-9 (0–27)</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#C2593F]">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#C2593F] inline-block" />
                        <span>Stress (0–10)</span>
                      </span>
                    </div>

                    <svg
                      viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                      className="w-full h-28 overflow-visible"
                      role="img"
                      aria-label="Verlaufsdiagramm der wöchentlichen PHQ-9 und Stress-Messwerte"
                    >
                      {/* Horizontale Orientierungslinien */}
                      <line
                        x1={padX}
                        y1={padY}
                        x2={chartWidth - padX}
                        y2={padY}
                        stroke="#1C1917"
                        strokeOpacity={0.08}
                        strokeDasharray="3 3"
                      />
                      <line
                        x1={padX}
                        y1={padY + innerH / 2}
                        x2={chartWidth - padX}
                        y2={padY + innerH / 2}
                        stroke="#1C1917"
                        strokeOpacity={0.08}
                        strokeDasharray="3 3"
                      />
                      <line
                        x1={padX}
                        y1={padY + innerH}
                        x2={chartWidth - padX}
                        y2={padY + innerH}
                        stroke="#1C1917"
                        strokeOpacity={0.14}
                      />

                      {/* PHQ-9 Linie (Tannengrün #1A3A34) */}
                      {chartPoints.length > 1 && (
                        <polyline
                          fill="none"
                          stroke="#1A3A34"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={phqPolyline}
                        />
                      )}

                      {/* Stress Linie (Terrakotta #C2593F) */}
                      {chartPoints.length > 1 && (
                        <polyline
                          fill="none"
                          stroke="#C2593F"
                          strokeWidth="2.2"
                          strokeDasharray="4 3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={stressPolyline}
                        />
                      )}

                      {/* Messpunkte */}
                      {chartPoints.map((ci, idx) => {
                        const cx = getChartX(idx, chartPoints.length);
                        const cyPhq = getPhqY(ci.phq9Score);
                        const cyStress = getStressY(ci.stressScore);
                        return (
                          <g key={`${ci.date}-${idx}`}>
                            <circle cx={cx} cy={cyPhq} r="3.8" fill="#1A3A34" />
                            <circle cx={cx} cy={cyStress} r="3.4" fill="#C2593F" />
                            <text
                              x={cx}
                              y={chartHeight - 2}
                              textAnchor="middle"
                              fontSize="9"
                              fill="#57534E"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {ci.date.slice(0, 5)}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                )}

                {/* Kompakte Verlaufs-Historie für Arztgespräche / Studien-Endpunkte */}
                {therapy.checkIns.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-medium text-[#57534E]">
                      Messpunkte ({therapy.checkIns.length}):
                    </div>
                    <div className="space-y-1.5 max-h-28 overflow-y-auto">
                      {therapy.checkIns.slice(-4).map((ci, idx) => (
                        <div
                          key={`${ci.date}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10.5px] font-mono tabular-nums text-[#1C1917] bg-[#F3EFE6]/75 px-2.5 py-1.5 rounded-lg"
                        >
                          <span className="text-[#57534E]">{ci.date}</span>
                          <span className="font-medium">
                            PHQ-9: {ci.phq9Score} · Stress: {ci.stressScore}/10
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#57534E]">
                Noch kein Belastungs-Check erfasst. Starte jetzt deinen ersten 2-Minuten-Check.
              </p>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => setCheckInOpen(true)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#F3EFE6] hover:bg-[#EAE4D7] text-xs font-semibold text-[#1A3A34] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Activity className="w-3.5 h-3.5" strokeWidth={1.6} />
                <span>Neuen Belastungs-Check erfassen</span>
              </button>

              <button
                type="button"
                onClick={() => setDoctorReportModalOpen(true)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FCFBF8] hover:bg-[#EAE4D7] border border-[#1C1917]/[0.08] text-xs font-semibold text-[#1A3A34] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <FileText className="w-3.5 h-3.5" strokeWidth={1.6} />
                <span>Verlaufsbericht für Arztgespräch drucken</span>
              </button>
            </div>
          </div>

          {/* Position 3: Dezentes Feld für den späteren Kassen-Freischaltcode */}
          <div className="pt-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="diga-activation-code-input"
                className="text-xs font-medium text-[#1A3A34] inline-flex items-center gap-1.5"
              >
                <KeyRound className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
                <span>Kassen-Freischaltcode (Optional)</span>
              </label>
              <span className="text-[11px] text-[#57534E]">DiGA / Kasse</span>
            </div>

            <form onSubmit={handleSaveActivationCode} className="flex items-center gap-2">
              <input
                id="diga-activation-code-input"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="z. B. BARMER-DIGA-2026"
                className="flex-1 min-w-0 rounded-xl bg-[#F3EFE6]/80 border border-[#1C1917]/[0.08] px-3 py-2 text-xs font-mono text-[#1C1917] focus:border-[#1A3A34] focus:outline-none"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-[#1A3A34] hover:bg-[#122925] text-[#FCFBF8] text-xs font-medium cursor-pointer shrink-0 transition-colors"
              >
                Speichern
              </button>
            </form>

            {codeSavedFeedback ? (
              <p className="text-[11px] font-medium text-[#2A5C45]">
                Freischaltcode im Account hinterlegt.
              </p>
            ) : (
              <p className="text-[11px] text-[#57534E] leading-snug">
                Alle 12 Wochenmodule sind im MVP direkt nutzbar. Platzhalter für spätere Kassen-Verordnung.
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* 3. DAUERHAFT SICHTBARE SICHERHEITS- UND KRISEN-INFO-BOX AM UNTEREN RAND */}
      <footer
        aria-label="Sicherheits- und Krisen-Info-Box mit offiziellen Hilfsnummern"
        className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#1C1917]/[0.06]">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#9A5B13] shrink-0" strokeWidth={1.6} />
            <h3 className="text-sm font-semibold text-[#1C1917]">
              Pflicht-Sicherheitsnetz &amp; sofortige Krisenhilfe (24/7 erreichbar)
            </h3>
          </div>
          <span className="text-xs text-[#57534E]">
            Wichtiger Hinweis: Dieses Selbsthilfe-Programm ersetzt in akuten Krisen keine ärztliche Notfallversorgung.
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-[#F3EFE6]/75 space-y-1">
            <div className="text-xs font-medium text-[#57534E]">
              Ärztlicher Bereitschaftsdienst
            </div>
            <div className="flex items-center gap-2 text-base font-semibold text-[#1C1917] font-mono tabular-nums">
              <PhoneCall className="w-4 h-4 text-[#1A3A34] shrink-0" strokeWidth={1.6} />
              <a href="tel:116117" className="hover:underline">
                116 117
              </a>
            </div>
            <p className="text-xs text-[#57534E]">
              Medizinische Hilfe außerhalb der Sprechzeiten &amp; Terminservice (kostenfrei).
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F3EFE6]/75 space-y-1">
            <div className="text-xs font-medium text-[#57534E]">
              TelefonSeelsorge (Anonym &amp; 24/7)
            </div>
            <div className="flex items-center gap-2 text-base font-semibold text-[#1C1917] font-mono tabular-nums">
              <PhoneCall className="w-4 h-4 text-[#1A3A34] shrink-0" strokeWidth={1.6} />
              <a href="tel:08001110111" className="hover:underline">
                0800 111 0 111
              </a>
            </div>
            <p className="text-xs text-[#57534E]">
              Kostenfreie, anonyme Entlastungsgespräche bei akuter seelischer Überforderung.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F3EFE6]/75 space-y-1">
            <div className="text-xs font-medium text-[#57534E]">
              Akuter Notruf (Rettungsdienst)
            </div>
            <div className="flex items-center gap-2 text-base font-semibold text-[#C2593F] font-mono tabular-nums">
              <PhoneCall className="w-4 h-4 text-[#C2593F] shrink-0" strokeWidth={1.6} />
              <a href="tel:112" className="hover:underline">
                112
              </a>
            </div>
            <p className="text-xs text-[#57534E]">
              Bei unmittelbarer Lebensgefahr, medizinischen Notfällen oder akuten Selbstgefährdungskrisen.
            </p>
          </div>
        </div>
      </footer>

      {/* ==================================================================== */}
      {/* MODAL 1: ZWECKBESTIMMUNG & GEBRAUCHSANWEISUNG (DiGA-STANDARD) */}
      {/* ==================================================================== */}
      {intendedUseModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="diga-intended-use-title"
          className="fixed inset-0 z-50 bg-[#1C1917]/40 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#1C1917]/[0.06]">
              <div>
                <span className="text-xs font-semibold text-[#1A3A34]">
                  Regulatorische Produktinformation · DiGA-Konzept nach MDR / BfArM
                </span>
                <h2 id="diga-intended-use-title" className="font-display text-xl sm:text-2xl font-medium text-[#1C1917] mt-0.5">
                  Zweckbestimmung &amp; Gebrauchsanweisung
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIntendedUseModalOpen(false)}
                aria-label="Zweckbestimmung schließen"
                className="p-2 rounded-xl text-[#57534E] hover:text-[#1C1917] hover:bg-[#EAE4D7]/60 cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.6} />
              </button>
            </div>

            <div className="space-y-4 text-xs sm:text-sm text-[#57534E] leading-relaxed">
              <div className="p-4 rounded-xl bg-[#F3EFE6]/80 space-y-1.5">
                <div className="font-semibold text-[#1C1917]">
                  1. Medizinische Zweckbestimmung &amp; Zielgruppe
                </div>
                <p>
                  Dieses deterministische 12-Wochen-Selbsthilfeprogramm richtet sich an <strong className="text-[#1C1917]">pflegende Angehörige mit Erschöpfungs-, Überlastungs- und chronischen Stresssymptomen</strong>. Es vermittelt leitlinienbasierte Methoden der Kognitiven Verhaltenstherapie (KVT) zur Reduktion von Pflege-Stress, Schuldgefühlen und Schlafstörungen.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F3EFE6]/80 space-y-1.5">
                <div className="font-semibold text-[#1C1917]">
                  2. Empfohlene Anwendung (Gebrauchsanweisung)
                </div>
                <p>
                  Das Programm umfasst <strong className="text-[#1C1917]">12 aufeinander aufbauende Wochenmodule mit jeweils 3 kurzen 5-Minuten-Einheiten (insgesamt 36 Einheiten)</strong>. Empfohlen wird die Bearbeitung von 3 Einheiten pro Woche sowie die Durchführung des wöchentlichen 2-Minuten-Belastungs-Checks (PHQ-9-Orientierung &amp; Pflege-Stress-Skala). Alle Inhalte sind zu 100 % deterministisch und arbeiten ohne generative Künstliche Intelligenz.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#FBF3E4] border border-[#9A5B13]/20 space-y-1.5 text-[#1C1917]">
                <div className="font-semibold text-[#9A5B13]">
                  3. Gegenanzeigen (Kontraindikationen) &amp; Krisenhinweis
                </div>
                <p className="text-xs sm:text-sm leading-relaxed">
                  Das Programm ersetzt <strong className="font-semibold">keine akute Krisenintervention oder psychiatrische Notfallbehandlung</strong>. Bei akuten Suizidgedanken, schwerer Selbstgefährdung oder psychotischen Krisen darf das Programm nicht als alleinige Maßnahme genutzt werden – bitte wenden Sie sich in diesem Fall sofort an den Notruf (<strong className="font-mono">112</strong>), den Ärztlichen Bereitschaftsdienst (<strong className="font-mono">116 117</strong>) oder die TelefonSeelsorge (<strong className="font-mono">0800 111 0 111</strong>).
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-[#1C1917]/[0.06]">
              <button
                type="button"
                onClick={() => setIntendedUseModalOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-[#1A3A34] hover:bg-[#122925] text-[#FCFBF8] text-xs sm:text-sm font-medium cursor-pointer"
              >
                Verstanden &amp; schließen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 2: 1-SEITEN-DRUCKANSICHT VERLAUFSBERICHT FÜR ARZTGESPRÄCH */}
      {/* ==================================================================== */}
      {doctorReportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="doctor-report-modal-title"
          className="fixed inset-0 z-50 bg-[#1C1917]/40 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl max-w-3xl w-full p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#1C1917]/[0.06]">
              <div>
                <span className="text-xs font-semibold text-[#1A3A34]">
                  1-Seiten-Druckansicht · Ärztliches / Psychotherapeutisches Begleitgespräch
                </span>
                <h2 id="doctor-report-modal-title" className="font-display text-xl sm:text-2xl font-medium text-[#1C1917] mt-0.5">
                  Verlaufsbericht Selbstfürsorge (12-Wochen-KVT-Programm)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDoctorReportModalOpen(false)}
                aria-label="Verlaufsbericht schließen"
                className="p-2 rounded-xl text-[#57534E] hover:text-[#1C1917] hover:bg-[#EAE4D7]/60 cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.6} />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(doctorReportText);
                  } catch {
                    // ignore
                  }
                  setCopiedDoctorReport(true);
                  setTimeout(() => setCopiedDoctorReport(false), 2500);
                }}
                className="px-4 py-2.5 rounded-xl bg-[#F3EFE6] hover:bg-[#EAE4D7] text-xs sm:text-sm font-medium text-[#1C1917] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedDoctorReport ? (
                  <Check className="w-4 h-4 text-[#2A5C45]" strokeWidth={1.8} />
                ) : (
                  <Copy className="w-4 h-4" strokeWidth={1.6} />
                )}
                <span>{copiedDoctorReport ? 'Bericht kopiert!' : 'Bericht kopieren'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  try {
                    window.print();
                  } catch {
                    // ignore
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-[#1A3A34] hover:bg-[#122925] text-[#FCFBF8] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" strokeWidth={1.6} />
                <span>Jetzt drucken / Als PDF speichern</span>
              </button>
            </div>

            <div className="p-5 rounded-xl bg-[#F3EFE6] space-y-4 max-h-[55vh] overflow-y-auto">
              <RuhepolLogo variant="print" subBrand="balance" />
              <pre className="text-xs sm:text-sm font-mono text-[#1C1917] whitespace-pre-wrap leading-relaxed overflow-x-auto">
                {doctorReportText}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
