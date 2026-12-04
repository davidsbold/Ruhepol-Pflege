/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Printer,
  X,
  Copy,
  Check,
  ShieldCheck,
  Compass,
  FileText,
  FolderKanban,
  Home,
  Settings,
  Play,
  ChevronDown,
  UserPlus,
  Trash2,
  Users,
  HeartHandshake,
  HelpCircle,
} from 'lucide-react';
import {
  AccountState,
  CARE_FUND_REGISTRY,
  CareCase,
  CareProfile,
  CaregiverCheckInEntry,
  CaregiverTherapyState,
  ConsentState,
  DocumentFolderId,
  INTERVIEW_QUESTIONS,
  UserRole,
  addCareCaseToAccount,
  appendCaseChatMessage,
  calculateCareOrientation,
  clearCaseChatHistory,
  completeAccountValueTour,
  completeCaregiverLessonInAccount,
  createInitialAccountState,
  createNewCareCase,
  deleteCareCaseFromAccount,
  generateAssessorCheatSheetText,
  generateEmergencyAndAppointmentSummaryText,
  generateUpgradeLetterText,
  getActiveCareCase,
  isMedicalDeviceZoneForTab,
  recordCaregiverCheckInInAccount,
  switchActiveCareCase,
  updateCareCaseInAccount,
  updateCaregiverTherapyInAccount,
} from './utils/careLogic';
import { AssistantMessage } from './utils/assistantLogic';
import {
  deleteCareCase,
  getAccountData,
  loadAccountDataSync,
  saveAccountData,
  saveCareCase,
  saveTherapyProgress,
  wipeAllUserData,
} from './services/storageService';
import { ConsentGateView } from './components/ConsentGateView';
import { DashboardView } from './components/DashboardView';
import { UpgradeInterviewModule } from './components/UpgradeInterviewModule';
import { DocumentsNotesModule } from './components/DocumentsNotesModule';
import { HomePackageModule } from './components/HomePackageModule';
import { CaregiverSelfCareModule } from './components/CaregiverSelfCareModule';
import { ProfileManagerModal } from './components/ProfileManagerModal';
import { CareAssistantDrawer } from './components/CareAssistantDrawer';
import { RuhepolLogo } from './components/RuhepolLogo';

export type ActiveModuleTab =
  | 'dashboard'
  | 'interview'
  | 'documents'
  | 'home_package'
  | 'caregiver_therapy';

export default function App() {
  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [accountState, setAccountState] = useState<AccountState>(() =>
    loadAccountDataSync({ autostart: isAutostart })
  );

  const [hasEnteredApp, setHasEnteredApp] = useState<boolean>(() => {
    if (isAutostart) return true;
    return Boolean(
      accountState.consent.consentedAt &&
        accountState.consent.mvpAcknowledged &&
        accountState.consent.healthDataConsentArt9
    );
  });

  const [activeTab, setActiveTab] = useState<ActiveModuleTab>('dashboard');
  const [targetFolderId, setTargetFolderId] = useState<DocumentFolderId | undefined>(undefined);
  const [interviewFocusMode, setInterviewFocusMode] = useState<boolean>(false);
  const [kvtFocusLessonId, setKvtFocusLessonId] = useState<string | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState<boolean>(false);
  const [openModalInNewCaseMode, setOpenModalInNewCaseMode] = useState<boolean>(false);
  const [caseSwitcherOpen, setCaseSwitcherOpen] = useState<boolean>(false);
  const [printOverviewOpen, setPrintOverviewOpen] = useState<boolean>(false);
  const [copiedPrintAll, setCopiedPrintAll] = useState<boolean>(false);
  const [manualTourReplayOpen, setManualTourReplayOpen] = useState<boolean>(false);

  const caseSwitcherRef = useRef<HTMLDivElement | null>(null);

  const activeCase = getActiveCareCase(accountState);
  const activeFund =
    CARE_FUND_REGISTRY[activeCase.careFundId || activeCase.kassenId || 'barmer'] ||
    CARE_FUND_REGISTRY.barmer;
  const role: UserRole = activeCase.role || 'caregiver';
  const { highContrastLargeText, coCaregiverViewMode, autoReadAloud } = accountState.settings;
  const { consent, cases, caregiverTherapy, hasCompletedTour } = accountState;
  const isMedicalDeviceZone = isMedicalDeviceZoneForTab(activeTab, Boolean(kvtFocusLessonId));

  // Asynchrone Initial-Synchronisation über den zentralen Storage-Service (Vorbereitung auf Supabase)
  useEffect(() => {
    let mounted = true;
    void getAccountData({ autostart: isAutostart }).then((loaded) => {
      if (mounted) {
        setAccountState(loaded);
      }
    });
    return () => {
      mounted = false;
    };
  }, [isAutostart]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('high-contrast-large', highContrastLargeText);
    }
  }, [highContrastLargeText]);

  // Persistiere AccountState zentral über saveAccountData (kein direktes localStorage in UI-Komponenten)
  useEffect(() => {
    void saveAccountData(accountState);
  }, [accountState]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        caseSwitcherRef.current &&
        !caseSwitcherRef.current.contains(event.target as Node)
      ) {
        setCaseSwitcherOpen(false);
      }
    };
    if (caseSwitcherOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [caseSwitcherOpen]);

  const handleUpdateActiveProfile = (updated: CareProfile) => {
    setAccountState((prev) => {
      const next = updateCareCaseInAccount(prev, updated);
      void saveCareCase(updated, { currentState: prev });
      return next;
    });
  };

  const handleSelectCase = (caseId: string) => {
    setAccountState((prev) => switchActiveCareCase(prev, caseId));
    setCaseSwitcherOpen(false);
  };

  const handleAddCase = (newCase: CareCase) => {
    setAccountState((prev) => {
      const next = addCareCaseToAccount(prev, newCase);
      void saveCareCase(newCase, { makeActive: true, currentState: prev });
      return next;
    });
    setCaseSwitcherOpen(false);
  };

  const handleDeleteCase = (caseId: string) => {
    setAccountState((prev) => {
      const next = deleteCareCaseFromAccount(prev, caseId);
      void deleteCareCase(caseId, { currentState: prev });
      return next;
    });
  };

  const handleChangeRole = (nextRole: UserRole) => {
    setAccountState((prev) =>
      updateCareCaseInAccount(prev, {
        ...getActiveCareCase(prev),
        role: nextRole,
      })
    );
  };

  const handleToggleCoCaregiverMode = (enabled: boolean) => {
    setAccountState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        coCaregiverViewMode: enabled,
      },
    }));
  };

  const handleToggleHighContrastLargeText = () => {
    setAccountState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        highContrastLargeText: !prev.settings.highContrastLargeText,
      },
    }));
  };

  const handleToggleAutoReadAloud = (enabled: boolean) => {
    setAccountState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        autoReadAloud: enabled,
      },
    }));
  };

  const handleUpdateConsent = (nextConsent: ConsentState) => {
    setAccountState((prev) => ({
      ...prev,
      consent: nextConsent,
    }));
  };

  const handleAppendChatMessage = (msg: AssistantMessage) => {
    setAccountState((prev) => appendCaseChatMessage(prev, prev.activeCaseId, msg));
  };

  const handleClearChatHistory = () => {
    setAccountState((prev) => clearCaseChatHistory(prev, prev.activeCaseId));
  };

  const handleCompleteCaregiverLesson = (lessonId: string) => {
    setAccountState((prev) => {
      const next = completeCaregiverLessonInAccount(prev, lessonId);
      void saveTherapyProgress(next.caregiverTherapy, { currentState: prev });
      return next;
    });
  };

  const handleRecordCaregiverCheckIn = (entry: CaregiverCheckInEntry) => {
    setAccountState((prev) => {
      const next = recordCaregiverCheckInInAccount(prev, entry);
      void saveTherapyProgress(next.caregiverTherapy, { currentState: prev });
      return next;
    });
  };

  const handleUpdateCaregiverTherapy = (nextTherapy: CaregiverTherapyState) => {
    setAccountState((prev) => {
      const next = updateCaregiverTherapyInAccount(prev, nextTherapy);
      void saveTherapyProgress(next.caregiverTherapy, { currentState: prev });
      return next;
    });
  };

  const handleCompleteValueTour = () => {
    setManualTourReplayOpen(false);
    setAccountState((prev) => completeAccountValueTour(prev, true));
  };

  const handleStartManualValueTour = () => {
    setCaseSwitcherOpen(false);
    setProfileModalOpen(false);
    setPrintOverviewOpen(false);
    setKvtFocusLessonId(null);
    setInterviewFocusMode(false);
    setActiveTab('dashboard');
    setManualTourReplayOpen(true);
    setAccountState((prev) => completeAccountValueTour(prev, false));
  };

  const handleResetSampleData = () => {
    const fresh = createInitialAccountState();
    setAccountState((prev) => ({
      ...fresh,
      consent: prev.consent,
      settings: prev.settings,
    }));
  };

  const handleSelectDemoOrOwnMode = (mode: 'demo' | 'own') => {
    if (mode === 'demo') {
      const existingDemo = cases.find((p) => p.id === 'prof-hannelore');
      if (existingDemo) {
        handleSelectCase('prof-hannelore');
      } else {
        const freshDemo = createInitialAccountState().cases[0];
        handleAddCase(freshDemo);
      }
      return;
    }

    const existingOwn = cases.find((p) => p.id !== 'prof-hannelore' && p.id !== 'prof-franz');
    if (existingOwn) {
      handleSelectCase(existingOwn.id);
      return;
    }

    const cleanOwnCase = createNewCareCase({
      id: 'prof-eigenes',
      displayLabel: 'Eigener Fall (Neu)',
      role: 'caregiver',
      careFundId: 'barmer',
      currentCareGrade: 1,
    });
    handleAddCase(cleanOwnCase);
  };

  const handleEnterDemoCaseFromGate = () => {
    handleUpdateConsent({
      mvpAcknowledged: true,
      healthDataConsentArt9: true,
      caregiverAuthorityConfirmed: true,
      consentedAt: `Beispiel-Fall (Demo) · ${new Date().toLocaleString('de-DE')}`,
    });
    handleSelectDemoOrOwnMode('demo');
    setAccountState((prev) => completeAccountValueTour(prev, false));
    setHasEnteredApp(true);
    setActiveTab('dashboard');
    setInterviewFocusMode(false);
    setKvtFocusLessonId(null);
  };

  const handleCompleteOnboardingTriage = (configuredCase: CareCase) => {
    setAccountState((prev) => {
      const withCase = addCareCaseToAccount(prev, configuredCase);
      return completeAccountValueTour(withCase, false);
    });
    setHasEnteredApp(true);
    setActiveTab('dashboard');
    setInterviewFocusMode(false);
    setKvtFocusLessonId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFullResetToGate = () => {
    void wipeAllUserData().then((fresh) => {
      setAccountState(fresh);
      setHasEnteredApp(false);
      setActiveTab('dashboard');
      setInterviewFocusMode(false);
      setKvtFocusLessonId(null);
      setProfileModalOpen(false);
      setCaseSwitcherOpen(false);
      setManualTourReplayOpen(false);
    });
  };

  const handleStartFocusInterview = (startCursor = 0) => {
    handleUpdateActiveProfile({
      ...activeCase,
      interviewCursor: startCursor,
    });
    setActiveTab('interview');
    setKvtFocusLessonId(null);
    setInterviewFocusMode(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateModule = (tab: ActiveModuleTab, interviewCursor?: number) => {
    setKvtFocusLessonId(null);
    if (typeof interviewCursor === 'number') {
      handleUpdateActiveProfile({
        ...activeCase,
        interviewCursor,
      });
      if (interviewCursor <= INTERVIEW_QUESTIONS.length) {
        setActiveTab('interview');
        setInterviewFocusMode(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }
    setInterviewFocusMode(false);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateToFolder = (folderId: DocumentFolderId) => {
    setTargetFolderId(folderId);
    setInterviewFocusMode(false);
    setKvtFocusLessonId(null);
    setActiveTab('documents');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openNewCaseModal = () => {
    setCaseSwitcherOpen(false);
    setOpenModalInNewCaseMode(true);
    setProfileModalOpen(true);
  };

  const openManageCasesModal = () => {
    setCaseSwitcherOpen(false);
    setOpenModalInNewCaseMode(false);
    setProfileModalOpen(true);
  };

  // 1. STRICT SEPARATION: WELCOME SCREEN & 3-STEP TRIAGE ONBOARDING (BEFORE APP ENTRY)
  if (!hasEnteredApp) {
    return (
      <>
        <ConsentGateView
          consent={consent}
          role={role}
          coCaregiverViewMode={coCaregiverViewMode}
          sampleProfile={activeCase}
          highContrastLargeText={highContrastLargeText}
          onToggleHighContrastLargeText={handleToggleHighContrastLargeText}
          onUpdateConsent={handleUpdateConsent}
          onChangeRole={handleChangeRole}
          onToggleCoCaregiverMode={handleToggleCoCaregiverMode}
          onResetAllData={handleFullResetToGate}
          onEnterApp={() => {
            setHasEnteredApp(true);
            setActiveTab('dashboard');
          }}
          onEnterDemoCase={handleEnterDemoCaseFromGate}
          onCompleteOnboardingTriage={handleCompleteOnboardingTriage}
        />
        <CareAssistantDrawer
          profile={activeCase}
          role={role}
          isMedicalDeviceZone={false}
          messages={activeCase.chatHistory}
          onAppendMessage={handleAppendChatMessage}
          onClearHistory={handleClearChatHistory}
          autoReadAloud={autoReadAloud}
          onToggleAutoReadAloud={handleToggleAutoReadAloud}
        />
      </>
    );
  }

  // 2. DUOLINGO FOCUS MODE FOR INTERVIEW WIZARD (Sidebar & Tab Bar hidden!)
  if (interviewFocusMode) {
    return (
      <>
        <UpgradeInterviewModule
          profile={activeCase}
          role={role}
          coCaregiverViewMode={coCaregiverViewMode}
          focusMode={true}
          onStartFocusMode={handleStartFocusInterview}
          onExitFocusMode={() => setInterviewFocusMode(false)}
          onUpdateProfile={handleUpdateActiveProfile}
          onChangeRole={handleChangeRole}
          onJumpToHomePackage={() => {
            setInterviewFocusMode(false);
            setActiveTab('home_package');
          }}
          onJumpToDocuments={() => {
            setInterviewFocusMode(false);
            setActiveTab('documents');
          }}
          onBackToDashboard={() => {
            setInterviewFocusMode(false);
            setActiveTab('dashboard');
          }}
        />
        <CareAssistantDrawer
          profile={activeCase}
          role={role}
          isMedicalDeviceZone={false}
          messages={activeCase.chatHistory}
          onAppendMessage={handleAppendChatMessage}
          onClearHistory={handleClearChatHistory}
          autoReadAloud={autoReadAloud}
          onToggleAutoReadAloud={handleToggleAutoReadAloud}
        />
      </>
    );
  }

  // 3. DETERMINISTIC KVT FOCUS PLAYER (DiGA Medical Device Zone: Sidebar, Tab Bar & Gemini Chat hidden!)
  if (kvtFocusLessonId) {
    return (
      <>
        <CaregiverSelfCareModule
          therapy={caregiverTherapy}
          activeFocusLessonId={kvtFocusLessonId}
          onStartFocusLesson={(lessonId) => setKvtFocusLessonId(lessonId)}
          onExitFocusLesson={() => setKvtFocusLessonId(null)}
          onCompleteLesson={handleCompleteCaregiverLesson}
          onRecordCheckIn={handleRecordCaregiverCheckIn}
          onUpdateTherapy={handleUpdateCaregiverTherapy}
        />
        <CareAssistantDrawer
          profile={activeCase}
          role={role}
          isMedicalDeviceZone={true}
          messages={activeCase.chatHistory}
          onAppendMessage={handleAppendChatMessage}
          onClearHistory={handleClearChatHistory}
          autoReadAloud={autoReadAloud}
          onToggleAutoReadAloud={handleToggleAutoReadAloud}
        />
      </>
    );
  }

  const orientation = calculateCareOrientation(
    activeCase.interviewAnswers,
    activeCase.currentCareGrade,
    {
      insuranceCategory: activeCase.insuranceCategory,
      worseningStatus: activeCase.worseningStatus,
    }
  );
  const fullPrintBundle = [
    generateUpgradeLetterText(activeCase, orientation, role),
    '\n\n',
    generateAssessorCheatSheetText(activeCase, orientation),
    '\n\n',
    generateEmergencyAndAppointmentSummaryText(activeCase),
  ].join('');

  const NAV_TABS: { id: ActiveModuleTab; label: string; sub: string; icon: React.ReactNode }[] = [
    {
      id: 'dashboard',
      label: 'Heute',
      sub: 'Cockpit & Bilanz',
      icon: <Compass className="w-5 h-5 shrink-0" strokeWidth={1.6} />,
    },
    {
      id: 'interview',
      label: 'Antrag & Weg',
      sub: `${activeFund.shortName} & Fristen`,
      icon: <FileText className="w-5 h-5 shrink-0" strokeWidth={1.6} />,
    },
    {
      id: 'documents',
      label: '5 Fächer',
      sub: 'Akten & Tagebuch',
      icon: <FolderKanban className="w-5 h-5 shrink-0" strokeWidth={1.6} />,
    },
    {
      id: 'home_package',
      label: 'Leistungen',
      sub: 'Zuhause-Paket Bayern',
      icon: <Home className="w-5 h-5 shrink-0" strokeWidth={1.6} />,
    },
    {
      id: 'caregiver_therapy',
      label: 'Selbstfürsorge',
      sub: '12-Wochen-KVT (DiGA)',
      icon: <HeartHandshake className="w-5 h-5 shrink-0" strokeWidth={1.6} />,
    },
  ];

  const isValueTourVisible =
    activeTab === 'dashboard' && (manualTourReplayOpen || (!hasCompletedTour && !isAutostart));

  return (
    <div className="min-h-screen bg-[#F3EFE6] text-[#1C1917] flex flex-col md:flex-row">
      {/* ==================================================================== */}
      {/* LEFT DESKTOP SIDEBAR (Sand/Pergament #EAE4D7 + hauchzarter Rahmen) */}
      {/* ==================================================================== */}
      <aside
        aria-label="Hauptnavigation"
        className="hidden md:flex md:w-64 lg:w-68 shrink-0 bg-[#EAE4D7]/80 border-r border-[#1C1917]/[0.07] flex-col justify-between p-5 sticky top-0 h-screen no-print"
      >
        <div className="space-y-7">
          {/* Editorial Brand Header */}
          <div className="px-2 pb-4 border-b border-[#1C1917]/[0.06]">
            <button
              type="button"
              onClick={() => handleNavigateModule('dashboard')}
              className="text-left group cursor-pointer w-full flex flex-col justify-center gap-1"
            >
              <RuhepolLogo variant="header" />
              <span className="text-[11px] font-normal text-[#57534E] block pl-0.5">
                Pflege ordnen. Kraft behalten.
              </span>
              <span className="text-xs font-medium text-[#1A3A34] block pl-0.5">
                {activeFund.shortName}-Begleitung · Bayern
              </span>
            </button>
          </div>

          {/* 5 Isolated App-Shell Tabs */}
          <nav className="space-y-1.5" aria-label="5 Hauptbereiche">
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleNavigateModule(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full px-4 py-3 rounded-xl text-left transition-colors flex items-center justify-between gap-2.5 cursor-pointer ${
                    isActive
                      ? 'bg-[#1A3A34] text-[#FCFBF8] font-medium shadow-[0_2px_10px_rgba(26,58,52,0.12)]'
                      : 'bg-transparent text-[#1C1917] hover:bg-[#FCFBF8]/70 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={isActive ? 'text-[#FCFBF8]' : 'text-[#1A3A34]'}>{tab.icon}</span>
                    <div className="min-w-0">
                      <div className="text-sm leading-tight truncate">{tab.label}</div>
                      <div
                        className={`text-[11px] truncate ${
                          isActive ? 'text-[#FCFBF8]/80 font-normal' : 'text-[#57534E] font-normal'
                        }`}
                      >
                        {tab.sub}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Direct Duolingo Focus Mode Starter */}
          <div className="p-5 rounded-2xl bg-[#FCFBF8] border border-[#1C1917]/[0.07] shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-3">
            <div className="text-xs font-medium text-[#C2593F]">
              Fokus-Modus · ca. 2 Min.
            </div>
            <div className="font-display text-base font-medium text-[#1C1917] tracking-[-0.02em]">
              Geführter Alltags-Check
            </div>
            <p className="text-xs text-[#57534E] leading-relaxed">
              Eine Frage pro Karte – ganz in Ruhe und ohne Ablenkung.
            </p>
            <button
              type="button"
              onClick={() => handleStartFocusInterview(0)}
              className="w-full px-4 py-2.5 text-xs font-medium text-[#FCFBF8] bg-[#1A3A34] rounded-xl hover:bg-[#122925] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>In 2 Minuten starten</span>
            </button>
          </div>
        </div>

        {/* Quiet Bottom Legal & Privacy Modal Trigger */}
        <div className="pt-4 border-t border-[#1C1917]/[0.06]">
          <button
            type="button"
            onClick={openManageCasesModal}
            className="w-full px-3.5 py-2.5 rounded-xl text-left text-xs text-[#57534E] hover:text-[#1C1917] hover:bg-[#FCFBF8]/70 flex items-center gap-2.5 cursor-pointer transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-[#2A5C45] shrink-0" strokeWidth={1.6} />
            <span className="leading-snug">
              Datenschutz, Fälle &amp; 1-Klick-Löschung
            </span>
          </button>
        </div>
      </aside>

      {/* ==================================================================== */}
      {/* RIGHT MAIN WORKSPACE */}
      {/* ==================================================================== */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0">
        {/* Slim Top Header */}
        <header className="bg-[#EAE4D7]/75 backdrop-blur-md border-b border-[#1C1917]/[0.07] px-3.5 sm:px-8 py-3 sticky top-0 z-20 no-print">
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            {/* Mobile Brand Wordmark + FALL-WECHSLER nebeneinander ohne Umbruch-Chaos */}
            <div
              className="w-full md:w-auto flex items-center justify-between md:justify-start gap-2.5 min-w-0"
              ref={caseSwitcherRef}
            >
              <button
                type="button"
                onClick={() => handleNavigateModule('dashboard')}
                className="md:hidden shrink-0 cursor-pointer"
                aria-label="Ruhepol Pflege Startansicht"
              >
                <RuhepolLogo variant="header" />
              </button>

              <div className="relative min-w-0 max-w-[62%] sm:max-w-none">
                <button
                  type="button"
                  onClick={() => setCaseSwitcherOpen((prev) => !prev)}
                  aria-expanded={caseSwitcherOpen}
                  aria-haspopup="listbox"
                  aria-label="Fall-Wechsler öffnen"
                  className="max-w-full px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-[#FCFBF8] hover:bg-[#FCFBF8]/80 border border-[#1C1917]/[0.07] text-xs sm:text-sm font-medium text-[#1C1917] inline-flex items-center gap-1.5 sm:gap-2.5 cursor-pointer transition-colors min-w-0 overflow-hidden"
                >
                  <Users className="w-4 h-4 text-[#1A3A34] shrink-0 hidden sm:inline-block" strokeWidth={1.6} />
                  <span className="truncate max-w-[100px] sm:max-w-[250px]">
                    <span className="hidden sm:inline">Fall: </span>
                    {activeCase.displayLabel || activeCase.name}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold shrink-0"
                    style={{
                      backgroundColor: activeFund.brandSoftBg,
                      color: activeFund.brandTextColor,
                    }}
                  >
                    <activeFund.BrandLogo compact={true} className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    <span>{activeFund.shortName}</span>
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#57534E] shrink-0" strokeWidth={1.6} />
                </button>

                {/* FALL-WECHSLER DROPDOWN MENU */}
                {caseSwitcherOpen && (
                  <div
                    role="listbox"
                    aria-label="Gespeicherte Pflegefälle"
                    className="absolute right-0 md:left-0 md:right-auto mt-2 w-80 sm:w-[410px] rounded-2xl bg-[#FCFBF8] border border-[#1C1917]/[0.07] shadow-[0_2px_14px_rgba(28,25,23,0.04)] p-4 z-40 space-y-3.5"
                  >
                    <div className="flex items-center justify-between px-1 pb-2.5 border-b border-[#1C1917]/[0.06]">
                      <span className="text-xs font-semibold text-[#1A3A34]">
                        Gespeicherte Fälle (<span className="font-mono tabular-nums">{cases.length}</span>)
                      </span>
                      <span className="text-[11px] text-[#57534E]">
                        {accountState.account.displayName}
                      </span>
                    </div>

                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {cases.map((c) => {
                        const isCurrent = c.id === activeCase.id;
                        const cFund =
                          CARE_FUND_REGISTRY[c.careFundId || c.kassenId || 'barmer'] ||
                          CARE_FUND_REGISTRY.barmer;
                        const CaseFundLogo = cFund.BrandLogo;
                        return (
                          <div
                            key={c.id}
                            className={`p-3 rounded-xl border border-[#1C1917]/[0.06] flex items-stretch justify-between gap-2.5 transition-colors ${
                              isCurrent
                                ? 'bg-[#EAE4D7]/80'
                                : 'bg-[#F3EFE6]/55 hover:bg-[#F3EFE6]'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className="w-1 rounded-full shrink-0 my-0.5"
                              style={{ backgroundColor: cFund.brandPrimaryColor }}
                            />
                            <button
                              type="button"
                              onClick={() => handleSelectCase(c.id)}
                              className="flex-1 text-left cursor-pointer space-y-1.5 min-w-0"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-xs sm:text-sm text-[#1C1917] truncate">
                                  {c.displayLabel || c.name}
                                </span>
                                {isCurrent && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#1A3A34] text-[#FCFBF8] text-[10px] font-medium shrink-0">
                                    Aktiv
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className="inline-flex items-center px-2 py-0.5 rounded-md"
                                  style={{ backgroundColor: cFund.brandSoftBg }}
                                >
                                  <CaseFundLogo className="h-5 w-auto" />
                                </span>
                                <span className="text-[11px] text-[#57534E]">
                                  PG <span className="font-mono tabular-nums">{c.currentCareGrade}</span> ·{' '}
                                  {c.role === 'self' ? 'Selbst-Nutzer' : 'Angehöriger'}
                                </span>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteCase(c.id)}
                              aria-label={`Fall ${c.displayLabel || c.name} einzeln löschen`}
                              title="Diesen Fall einzeln löschen (1-Klick DSGVO)"
                              className="p-2 rounded-xl text-[#57534E] hover:text-[#9A5B13] hover:bg-[#FBF3E4] inline-flex items-center justify-center cursor-pointer shrink-0 self-center"
                            >
                              <Trash2 className="w-4 h-4" strokeWidth={1.6} />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-2.5 border-t border-[#1C1917]/[0.06] flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={openNewCaseModal}
                        className="w-full px-4 py-2.5 rounded-xl bg-[#1A3A34] hover:bg-[#122925] text-[#FCFBF8] text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <UserPlus className="w-4 h-4" strokeWidth={1.6} />
                        <span>+ Neuen Fall anlegen (Kassen-Auswahl)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          handleSelectDemoOrOwnMode('demo');
                          setCaseSwitcherOpen(false);
                        }}
                        className="w-full px-4 py-2.5 rounded-xl bg-[#F3EFE6] hover:bg-[#EAE4D7] text-xs font-medium text-[#1C1917] cursor-pointer"
                      >
                        1-Klick Beispiel-Fall (Demo · PG 2) laden
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={openNewCaseModal}
                className="hidden md:inline-flex px-4 py-2 rounded-xl bg-[#FCFBF8] hover:bg-[#FCFBF8]/80 border border-[#1C1917]/[0.07] text-xs font-medium text-[#1A3A34] items-center gap-1.5 cursor-pointer transition-colors shrink-0"
              >
                <UserPlus className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                <span>+ Neuen Fall anlegen</span>
              </button>
            </div>

            {/* Right: Kurze Einführung (3-Punkte-Tour), A+ Large Font, Print Bundle & Settings/Privacy */}
            <div className="w-full md:w-auto flex items-center justify-end gap-2 ml-auto">
              <button
                type="button"
                onClick={handleStartManualValueTour}
                aria-label="Kurze Einführung (3-Punkte-Tour) starten"
                title="3-Punkte-Einführung erneut abspielen"
                className="px-3.5 py-2 rounded-xl bg-[#FCFBF8] border border-[#1C1917]/[0.07] text-[#1A3A34] hover:bg-[#FCFBF8]/80 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <HelpCircle className="w-4 h-4 text-[#C2593F]" strokeWidth={1.6} />
                <span className="hidden sm:inline">Kurze Einführung</span>
              </button>

              <button
                type="button"
                onClick={handleToggleHighContrastLargeText}
                aria-pressed={highContrastLargeText}
                aria-label="Große Schrift / Hoher Kontrast"
                title="Große Schrift / Hoher Kontrast umschalten"
                className={`px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  highContrastLargeText
                    ? 'bg-[#1C1917] text-[#FCFBF8] border-[#1C1917]'
                    : 'bg-[#FCFBF8] text-[#1C1917] border-[#1C1917]/[0.07] hover:bg-[#FCFBF8]/80'
                }`}
              >
                <span className="font-semibold text-sm">A+</span>
                <span className="hidden sm:inline">Große Schrift</span>
              </button>

              <button
                type="button"
                onClick={() => setPrintOverviewOpen(true)}
                aria-label="Druck- und Übersichtsansicht öffnen"
                title="Komplette Druck- & Übersichtsansicht"
                className="px-3.5 py-2 rounded-xl bg-[#FCFBF8] border border-[#1C1917]/[0.07] text-[#1C1917] hover:bg-[#FCFBF8]/80 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#1A3A34]" strokeWidth={1.6} />
                <span className="hidden sm:inline">Drucken</span>
              </button>

              <button
                type="button"
                onClick={openManageCasesModal}
                aria-label="Fall-Verwaltung, Kassen-Auswahl und Datenschutz öffnen"
                title="Fälle, Kassen-Auswahl, Account & 1-Klick-Löschung"
                className="px-3.5 py-2 rounded-xl bg-[#FCFBF8] border border-[#1C1917]/[0.07] text-[#1C1917] hover:bg-[#FCFBF8]/80 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Settings className="w-4 h-4 text-[#1A3A34]" strokeWidth={1.6} />
                <span className="hidden sm:inline">Fälle &amp; Datenschutz</span>
              </button>
            </div>
          </div>
        </header>

        {/* Active Isolated View Content (Generous whitespace) */}
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-8 sm:py-10">
          {activeTab === 'dashboard' && (
            <DashboardView
              profile={activeCase}
              onNavigate={handleNavigateModule}
              onNavigateToFolder={handleNavigateToFolder}
              onStartExpressSetup={() => handleStartFocusInterview(0)}
              onUpdateProfile={handleUpdateActiveProfile}
              onSwitchToDemoProfile={() => handleSelectDemoOrOwnMode('demo')}
              onSwitchToOwnProfile={() => handleSelectDemoOrOwnMode('own')}
              isValueTourActive={isValueTourVisible}
              onCompleteValueTour={handleCompleteValueTour}
            />
          )}

          {activeTab === 'interview' && (
            <UpgradeInterviewModule
              profile={activeCase}
              role={role}
              coCaregiverViewMode={coCaregiverViewMode}
              focusMode={false}
              onStartFocusMode={handleStartFocusInterview}
              onExitFocusMode={() => setInterviewFocusMode(false)}
              onUpdateProfile={handleUpdateActiveProfile}
              onChangeRole={handleChangeRole}
              onJumpToHomePackage={() => handleNavigateModule('home_package')}
              onJumpToDocuments={() => handleNavigateModule('documents')}
              onBackToDashboard={() => handleNavigateModule('dashboard')}
            />
          )}

          {activeTab === 'documents' && (
            <DocumentsNotesModule
              profile={activeCase}
              coCaregiverViewMode={coCaregiverViewMode}
              initialFolderId={targetFolderId}
              onUpdateProfile={handleUpdateActiveProfile}
              onBackToDashboard={() => handleNavigateModule('dashboard')}
              onNextToHomePackage={() => handleNavigateModule('home_package')}
            />
          )}

          {activeTab === 'home_package' && (
            <HomePackageModule
              profile={activeCase}
              coCaregiverViewMode={coCaregiverViewMode}
              onUpdateProfile={handleUpdateActiveProfile}
              onBackToDashboard={() => handleNavigateModule('dashboard')}
              onNavigateToFolder={handleNavigateToFolder}
            />
          )}

          {activeTab === 'caregiver_therapy' && (
            <CaregiverSelfCareModule
              therapy={caregiverTherapy}
              activeFocusLessonId={kvtFocusLessonId}
              onStartFocusLesson={(lessonId) => setKvtFocusLessonId(lessonId)}
              onExitFocusLesson={() => setKvtFocusLessonId(null)}
              onCompleteLesson={handleCompleteCaregiverLesson}
              onRecordCheckIn={handleRecordCaregiverCheckIn}
              onUpdateTherapy={handleUpdateCaregiverTherapy}
            />
          )}
        </main>
      </div>

      {/* ==================================================================== */}
      {/* MOBILE BOTTOM TAB BAR */}
      {/* ==================================================================== */}
      <nav
        aria-label="Mobile Hauptnavigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#EAE4D7]/95 backdrop-blur-md border-t border-[#1C1917]/[0.07] px-1.5 py-1.5 grid grid-cols-5 gap-1 no-print"
      >
        {NAV_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavigateModule(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`px-1.5 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors cursor-pointer ${
                isActive ? 'bg-[#1A3A34] text-[#FCFBF8]' : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {tab.icon}
              <span className="text-[10px] sm:text-[11px] truncate max-w-full">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ==================================================================== */}
      {/* CASE SWITCHER, CARE FUND SELECTION & PRIVACY MODAL */}
      {/* ==================================================================== */}
      <ProfileManagerModal
        isOpen={profileModalOpen}
        initialOpenNewCaseForm={openModalInNewCaseMode}
        onClose={() => {
          setProfileModalOpen(false);
          setOpenModalInNewCaseMode(false);
        }}
        account={accountState.account}
        profiles={cases}
        activeProfileId={activeCase.id}
        role={role}
        coCaregiverViewMode={coCaregiverViewMode}
        onSelectProfile={handleSelectCase}
        onAddProfile={handleAddCase}
        onDeleteProfile={handleDeleteCase}
        onChangeRole={handleChangeRole}
        onToggleCoCaregiverMode={handleToggleCoCaregiverMode}
        onResetSampleData={handleResetSampleData}
        onFullResetToGate={handleFullResetToGate}
      />

      {/* ==================================================================== */}
      {/* COMPLETE PRINT / ON-SITE OVERVIEW MODAL */}
      {/* ==================================================================== */}
      {printOverviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="print-overview-modal-title"
          className="fixed inset-0 z-50 bg-[#1C1917]/40 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl max-w-4xl w-full p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] my-8 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#1C1917]/[0.06]">
              <div>
                <h2 id="print-overview-modal-title" className="font-display text-xl font-medium text-[#1C1917]">
                  Komplette Druck- &amp; Übersichtsansicht ({activeCase.displayLabel || activeCase.name})
                </h2>
                <p className="text-xs sm:text-sm text-[#57534E] mt-0.5">
                  1. Formloser Höherstufungsantrag ({activeFund.displayName}) · 2. 1-seitiger Spickzettel ({activeFund.assessorBody}) · 3. Termin- &amp; Notfall-Übersicht.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPrintOverviewOpen(false)}
                aria-label="Druckansicht schließen"
                className="p-2 text-[#57534E] hover:text-[#1C1917] rounded-xl hover:bg-[#EAE4D7]/60 cursor-pointer inline-flex items-center justify-center"
              >
                <X className="w-5 h-5" strokeWidth={1.6} />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(fullPrintBundle);
                  } catch {
                    // ignore
                  }
                  setCopiedPrintAll(true);
                  setTimeout(() => setCopiedPrintAll(false), 2500);
                }}
                className="px-4 py-2.5 text-xs sm:text-sm font-medium text-[#1C1917] bg-[#F3EFE6] rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedPrintAll ? (
                  <Check className="w-4 h-4 text-[#2A5C45]" strokeWidth={1.6} />
                ) : (
                  <Copy className="w-4 h-4" strokeWidth={1.6} />
                )}
                <span>{copiedPrintAll ? 'Alle Unterlagen kopiert!' : 'Alles kopieren'}</span>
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
                className="px-5 py-2.5 text-xs sm:text-sm font-medium text-[#FCFBF8] bg-[#1A3A34] rounded-xl hover:bg-[#122925] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" strokeWidth={1.6} />
                <span>Jetzt drucken / Als PDF speichern</span>
              </button>
            </div>

            <div className="p-5 rounded-xl bg-[#F3EFE6] space-y-4 max-h-[55vh] overflow-y-auto">
              <RuhepolLogo variant="print" />
              <pre className="text-xs sm:text-sm font-mono text-[#1C1917] whitespace-pre-wrap leading-relaxed overflow-x-auto">
                {fullPrintBundle}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* JEDERZEIT ERREICHBARER PFLEGE-ASSISTENT (AUSGEBLENDET IN DER DiGA-ZONE) */}
      {/* ==================================================================== */}
      <CareAssistantDrawer
        profile={activeCase}
        role={role}
        isMedicalDeviceZone={isMedicalDeviceZone}
        messages={activeCase.chatHistory}
        onAppendMessage={handleAppendChatMessage}
        onClearHistory={handleClearChatHistory}
        autoReadAloud={autoReadAloud}
        onToggleAutoReadAloud={handleToggleAutoReadAloud}
      />
    </div>
  );
}
