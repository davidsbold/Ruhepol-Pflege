import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_KASSEN_ID,
  DEFAULT_CARE_FUND_ID,
  CARE_FUND_REGISTRY,
  KASSEN_CONFIG,
  NBA_GRADE_THRESHOLDS,
  getKassenConfig,
  getCareFundConfig,
  getSubmissionGuideSteps,
  validateConsentGate,
  calculateCareOrientation,
  calculateBavarianBenefits,
  calculate25WorkdaysTracker,
  applySituationChangePreset,
  generateUpgradeLetterText,
  generateObjectionLetterText,
  createInitialSampleProfiles,
  createInitialAccountState,
  createNewCareCase,
  addCareCaseToAccount,
  switchActiveCareCase,
  deleteCareCaseFromAccount,
  appendCaseChatMessage,
  clearCaseChatHistory,
  getActiveCareCase,
  CAREGIVER_KVT_CURRICULUM,
  completeCaregiverLessonInAccount,
  getAllCurriculumLessons,
  getRecommendedTodayLesson,
  isMedicalDeviceZoneForTab,
  recordCaregiverCheckInInAccount,
  updateCaregiverTherapyInAccount,
  verifyAiContextFirewall,
  generateCaregiverDoctorReportText,
  saveLessonJournalInTherapy,
  updateSafetyGateInTherapy,
  buildCareCaseFromOnboardingTriage,
  completeAccountValueTour,
  getOnboardingRecipientResonance,
  getPhaseCompanionSignal,
} from './careLogic';
import {
  buildSanitizedAssistantContext,
  getMilestoneSuggestedQuestions,
  getFollowUpSuggestedQuestions,
  buildAssistantSystemInstruction,
  extractGroundingSources,
  buildMultiTurnContents,
  formatAnswerForSpeech,
  sanitizeSmartCaptureInput,
  normalizeSmartCaptureResult,
  applySmartCaptureToCase,
  undoSmartCaptureBatch,
  enforceAiContextFirewall,
} from './assistantLogic';
import {
  getAccountData,
  saveCareCase,
  deleteCareCase,
  saveTherapyProgress,
  wipeAllUserData,
} from '../services/storageService';
import {
  DEFAULT_CARE_GEMINI_MODEL,
  GeminiServiceError,
  MAX_CHAT_HISTORY_MESSAGES,
  QUOTA_EXHAUSTED_MESSAGE,
  QUOTA_EXHAUSTED_TITLE,
  anonymizeTextForGemini,
  classifyGeminiUiError,
  parseAndSortCareEvent,
  sendCareChatMessage,
} from '../services/geminiService';
import {
  LOCAL_HELP_CATEGORIES,
  assertPlzSearchPrivacy,
  buildGoogleMapsEmbedUrl,
  buildGoogleMapsGroundingPrompt,
  createManualLocalServiceHit,
  extractPlzFromProfile,
  findLocalServicesByPlz,
  parseMapsGroundingItems,
  sanitizeGroundingPhone,
  saveContactedServiceToCase,
} from '../services/localHelpService';

test('modular KASSEN_CONFIG has BARMER Pflegekasse as active default and is extensible', () => {
  assert.equal(DEFAULT_KASSEN_ID, 'barmer');
  const barmer = getKassenConfig('barmer');
  assert.equal(barmer.kassenId, 'barmer');
  assert.equal(barmer.displayName, 'BARMER Pflegekasse');
  assert.equal(barmer.assessorBody, 'Medizinischer Dienst (MD)');
  assert.ok(barmer.powerOfAttorneyEmailWarning.includes('NICHT per unverschlüsselter E-Mail'));
  assert.equal(NBA_GRADE_THRESHOLDS[0].minPoints, 12.5);
  assert.equal(NBA_GRADE_THRESHOLDS[2].minPoints, 47.5);
});

test('validateConsentGate enforces Art. 9 DSGVO and caregiver authority', () => {
  const unconsented = validateConsentGate(
    {
      mvpAcknowledged: false,
      healthDataConsentArt9: false,
      caregiverAuthorityConfirmed: false,
      consentedAt: null,
    },
    'caregiver'
  );
  assert.equal(unconsented.valid, false);
  assert.equal(unconsented.errors.length, 3);

  const selfValid = validateConsentGate(
    {
      mvpAcknowledged: true,
      healthDataConsentArt9: true,
      caregiverAuthorityConfirmed: false,
      consentedAt: null,
    },
    'self'
  );
  assert.equal(selfValid.valid, true);
  assert.equal(selfValid.errors.length, 0);
});

test('calculateCareOrientation computes NBA weighted points (higher of Mod 2 vs Mod 3 at 15%) and plausibility warning', () => {
  const profiles = createInitialSampleProfiles();
  const sample = profiles[0];
  assert.equal(sample.kassenId, 'barmer');
  assert.equal(sample.insuranceProvider, 'BARMER Pflegekasse');

  const res = calculateCareOrientation(sample.interviewAnswers, sample.currentCareGrade, {
    insuranceCategory: sample.insuranceCategory,
    worseningStatus: sample.worseningStatus,
    kassenId: sample.kassenId,
  });
  assert.equal(res.assessorBody, 'Medizinischer Dienst (MD)');
  assert.equal(res.estimatedGrade >= 3, true);
  assert.equal(res.recommendationType, 'hoeherstufung_empfohlen');
  // In sample profile, m2_cognition=1 (5 pts) and m3_behavior=2 (10 pts), so Mod 3 is counted and Mod 2 is not counted
  const mod2 = res.moduleBreakdowns.find((m) => m.moduleNumber === 2);
  const mod3 = res.moduleBreakdowns.find((m) => m.moduleNumber === 3);
  assert.equal(mod2?.countedInTotal, false);
  assert.equal(mod3?.countedInTotal, true);

  const noWorsening = calculateCareOrientation(sample.interviewAnswers, sample.currentCareGrade, {
    insuranceCategory: 'privat',
    worseningStatus: 'nein_unveraendert',
  });
  assert.equal(noWorsening.assessorBody, 'MEDICPROOF (Privat / Beihilfe)');
  assert.equal(noWorsening.recommendationType, 'vorsicht_keine_verschlechterung');
  assert.ok(noWorsening.plausibilityWarning && noWorsening.plausibilityWarning.includes('Zunahme der Beeinträchtigungen'));
});

test('getSubmissionGuideSteps provides BARMER channels (Meine BARMER, Online-Antwort-Code, Briefpost lose ohne Klammern)', () => {
  const portalGuide = getSubmissionGuideSteps('BARMER Pflegekasse', 'online_portal', 'caregiver', true, 'barmer');
  assert.ok(portalGuide.channelTitle.includes('Meine BARMER'));
  assert.ok(portalGuide.securityWarning?.includes('NICHT per unverschlüsselter E-Mail'));

  const codeGuide = getSubmissionGuideSteps('BARMER Pflegekasse', 'online_code', 'caregiver', true, 'barmer');
  assert.ok(codeGuide.channelTitle.includes('Antwort- / Vorgangs-Code'));

  const postGuide = getSubmissionGuideSteps('BARMER Pflegekasse', 'briefpost', 'caregiver', true, 'barmer');
  assert.ok(postGuide.steps[1].title.includes('LOSE'));
});

test('calculateBavarianBenefits calculates 131 EUR relief budget, 40% conversion impact on care allowance, 42 EUR consumables and 4180 EUR adaptation', () => {
  const summary = calculateBavarianBenefits(2, {
    useCareAllowance: true,
    useOutpatientService: false,
    useReliefBudget: true,
    conversionPercent: 40,
    useConsumablesBudget: true,
    useEmergencyCallSystem: true,
    useHomeAdaptation: true,
    useBavarianCareAllowance: true,
    useRespiteCare: true,
    estimatedMonthlyCareNeedEur: 900,
    plannedAdaptationNotes: 'Badumbau',
  });

  assert.equal(summary.careAllowanceFullMonthly, 347);
  assert.equal(summary.inKindServiceFullMonthly, 796);
  assert.equal(summary.convertedEverydayHelpMonthly, 318);
  assert.equal(summary.careAllowanceAfterConversionMonthly, 208);
  assert.equal(summary.reliefBudgetMonthly, 131);
  assert.equal(summary.consumablesMonthly, 42);
  assert.equal(summary.oneTimeHomeAdaptationMax, 4180);
  assert.equal(summary.bavarianCareAllowanceYearly, 1000);
});

test('calculate25WorkdaysTracker skips weekends when counting 25 workdays', () => {
  const tracker = calculate25WorkdaysTracker('2026-11-02', '2026-11-16');
  assert.equal(tracker.deadlineIso, '2026-12-07');
  assert.equal(tracker.elapsedWorkdays, 10);
  assert.equal(tracker.remainingWorkdays, 15);
  assert.equal(tracker.isOverdue, false);
});

test('applySituationChangePreset updates profile for pflegegrad_erhoeht and sturz_krankenhaus', () => {
  const profile = createInitialSampleProfiles()[0];
  const upgraded = applySituationChangePreset(profile, 'pflegegrad_erhoeht');
  assert.equal(upgraded.currentCareGrade, 3);
  assert.equal(upgraded.homePackage.conversionPercent, 40);

  const fall = applySituationChangePreset(profile, 'sturz_krankenhaus');
  assert.equal(fall.homePackage.useHomeAdaptation, true);
  assert.equal(fall.homePackage.useEmergencyCallSystem, true);
});

test('generateUpgradeLetterText and generateObjectionLetterText include BARMER and neutral placeholder data', () => {
  const profile = createInitialSampleProfiles()[0];
  const orientation = calculateCareOrientation(profile.interviewAnswers, profile.currentCareGrade);
  const letter = generateUpgradeLetterText(profile, orientation, 'caregiver');
  assert.ok(letter.includes('BARMER Pflegekasse'));
  assert.ok(letter.includes('10–14-Tage-Pflegetagebuch'));
  assert.ok(letter.includes('[MUSTER-NR-BARMER]'));

  const objection = generateObjectionLetterText(profile, 'caregiver');
  assert.ok(objection.includes('W I D E R S P R U C H'));
  assert.ok(objection.includes('1-Monats-Frist'));
  assert.ok(objection.includes('Meine BARMER'));
});

test('assistantLogic filters all PII, builds multi-turn contents, and extracts grounding sources', () => {
  const base = createInitialSampleProfiles()[0];
  const profile = {
    ...base,
    name: 'MaxGeheim Mustermann',
    caregiverName: 'ErikaGeheim Musterfrau',
    birthDate: '14.08.1943',
    streetAddress: 'Geheimstraße 99',
    postalCodeCity: '80331 München-Geheim',
    insuranceNumber: 'A987654321',
  };

  const ctx = buildSanitizedAssistantContext(profile, 'caregiver', 3, '3. Versand & Timer', [
    { id: 1, title: '1. Check & Kasse', status: 'done' },
    { id: 2, title: '2. Antrag & Spickzettel', status: 'done' },
    { id: 3, title: '3. Versand & Timer', status: 'current' },
  ]);
  const serializedCtx = JSON.stringify(ctx);
  assert.equal(serializedCtx.includes('MaxGeheim'), false);
  assert.equal(serializedCtx.includes('ErikaGeheim'), false);
  assert.equal(serializedCtx.includes('14.08.1943'), false);
  assert.equal(serializedCtx.includes('Geheimstraße 99'), false);
  assert.equal(serializedCtx.includes('A987654321'), false);
  assert.equal(ctx.kassenName, 'BARMER Pflegekasse');
  assert.equal(ctx.currentCareGrade, 2);
  assert.equal(ctx.currentMilestoneId, 3);
  assert.equal(ctx.folderDocumentSummaries.length, 5);

  const suggestions = getMilestoneSuggestedQuestions(3);
  assert.equal(suggestions.length, 3);
  assert.ok(suggestions.includes('Wie sende ich eine Vollmacht an die BARMER?'));

  const followUps = getFollowUpSuggestedQuestions();
  assert.ok(followUps.includes('Erklär das einfacher'));
  assert.ok(followUps.includes('Was muss ich jetzt als Erstes tun?'));

  const systemPrompt = buildAssistantSystemInstruction(ctx);
  assert.equal(systemPrompt.includes('MaxGeheim'), false);
  assert.equal(systemPrompt.includes('A987654321'), false);
  assert.ok(systemPrompt.includes('**Direkte Antwort:**'));
  assert.ok(systemPrompt.includes('**Bezogen auf deinen aktuellen Stand:**'));
  assert.ok(systemPrompt.includes('**Konkreter nächster Schritt:**'));
  assert.ok(systemPrompt.includes('§ 7a SGB XI'));

  const multiTurn = buildMultiTurnContents(
    [
      { role: 'user', text: 'Was zählt beim MD-Gutachter am meisten?' },
      { role: 'model', text: 'Modul 4 Selbstversorgung zählt mit 40 Prozent am stärksten.' },
    ],
    'Erklär das einfacher'
  );
  assert.equal(multiTurn.length, 3);
  assert.equal(multiTurn[0].role, 'user');
  assert.equal(multiTurn[1].role, 'model');
  assert.equal(multiTurn[2].parts[0].text, 'Erklär das einfacher');

  const sources = extractGroundingSources([
    { web: { uri: 'https://www.barmer.de/pflege', title: 'BARMER Pflegekasse' } },
    { web: { uri: 'https://www.barmer.de/pflege', title: 'Duplikat' } },
    { web: { uri: 'https://www.bundesgesundheitsministerium.de/pflege', title: 'BMG Pflege' } },
  ]);
  assert.equal(sources.length, 2);
  assert.equal(sources[0].title, 'BARMER Pflegekasse');
  assert.equal(sources[1].uri, 'https://www.bundesgesundheitsministerium.de/pflege');

  const speechText = formatAnswerForSpeech('**Direkte Antwort:** Nach § 45b SGB XI stehen 131 € zu.');
  assert.equal(speechText, 'Direkte Antwort: Nach Paragraph 45b SGB XI stehen 131 € zu.');
});

test('3-layer architecture: AccountState, isolated CareCase[] with per-case chatHistory, and CARE_FUND_REGISTRY', () => {
  assert.equal(DEFAULT_CARE_FUND_ID, 'barmer');
  assert.equal(CARE_FUND_REGISTRY.barmer.isAvailableInMvp, true);
  assert.equal(CARE_FUND_REGISTRY.barmer.availabilityBadge, 'Aktiv');
  assert.equal(CARE_FUND_REGISTRY.barmer.brandPrimaryColor, '#74B928');
  assert.equal(CARE_FUND_REGISTRY.barmer.brandSoftBg, '#F2F9EC');
  assert.equal(CARE_FUND_REGISTRY.barmer.brandTextColor, '#1F4E1E');
  assert.equal(typeof CARE_FUND_REGISTRY.barmer.BrandLogo, 'function');

  assert.equal(CARE_FUND_REGISTRY.aok_bayern.isAvailableInMvp, false);
  assert.equal(CARE_FUND_REGISTRY.aok_bayern.availabilityBadge, 'Bald verfügbar');
  assert.equal(CARE_FUND_REGISTRY.aok_bayern.brandPrimaryColor, '#005E3F');
  assert.equal(CARE_FUND_REGISTRY.aok_bayern.brandSoftBg, '#EBF4F0');
  assert.equal(CARE_FUND_REGISTRY.aok_bayern.brandTextColor, '#005E3F');
  assert.equal(typeof CARE_FUND_REGISTRY.aok_bayern.BrandLogo, 'function');

  assert.equal(CARE_FUND_REGISTRY.tk.isAvailableInMvp, false);
  assert.equal(CARE_FUND_REGISTRY.tk.brandPrimaryColor, '#009EE3');
  assert.equal(CARE_FUND_REGISTRY.tk.brandSoftBg, '#EBF7FD');
  assert.equal(CARE_FUND_REGISTRY.tk.brandTextColor, '#004C73');
  assert.equal(typeof CARE_FUND_REGISTRY.tk.BrandLogo, 'function');

  assert.equal(CARE_FUND_REGISTRY.dak.isAvailableInMvp, false);
  assert.equal(CARE_FUND_REGISTRY.dak.brandPrimaryColor, '#007AC2');
  assert.equal(CARE_FUND_REGISTRY.dak.brandSoftBg, '#EBF4FB');
  assert.equal(typeof CARE_FUND_REGISTRY.dak.BrandLogo, 'function');

  assert.equal(CARE_FUND_REGISTRY.privat.isAvailableInMvp, false);
  assert.equal(CARE_FUND_REGISTRY.privat.brandPrimaryColor, '#334155');
  assert.equal(CARE_FUND_REGISTRY.privat.brandSoftBg, '#F1F5F9');
  assert.equal(CARE_FUND_REGISTRY.privat.brandTextColor, '#334155');
  assert.equal(typeof CARE_FUND_REGISTRY.privat.BrandLogo, 'function');
  assert.equal(CARE_FUND_REGISTRY.pkv_medicproof.isAvailableInMvp, false);

  let accountState = createInitialAccountState({ autostart: true });
  assert.equal(accountState.account.authStatus, 'local_mvp_account');
  assert.equal(accountState.cases.length, 2);

  const demoCase = getActiveCareCase(accountState);
  assert.equal(demoCase.careFundId, 'barmer');
  assert.equal(demoCase.chatHistory.length, 0);

  // Append a chat message to the first case
  accountState = appendCaseChatMessage(accountState, demoCase.id, {
    id: 'msg-1',
    sender: 'user',
    text: 'Frage zu Fall 1',
    createdAtIso: '2026-12-03T10:00:00Z',
  });
  assert.equal(getActiveCareCase(accountState).chatHistory.length, 1);

  // Create and add a new isolated case
  const newCase = createNewCareCase({
    id: 'case-own-test',
    displayLabel: 'Eigener Fall (Selbst-Nutzer)',
    role: 'self',
    careFundId: 'barmer',
    currentCareGrade: 1,
  });
  accountState = addCareCaseToAccount(accountState, newCase);
  assert.equal(accountState.activeCaseId, 'case-own-test');
  assert.equal(getActiveCareCase(accountState).role, 'self');
  // New case has its own empty chat history!
  assert.equal(getActiveCareCase(accountState).chatHistory.length, 0);

  // Switch back to demoCase and verify its chat history was preserved
  accountState = switchActiveCareCase(accountState, demoCase.id);
  assert.equal(getActiveCareCase(accountState).id, demoCase.id);
  assert.equal(getActiveCareCase(accountState).chatHistory.length, 1);

  // Clear chat history of demoCase
  accountState = clearCaseChatHistory(accountState, demoCase.id);
  assert.equal(getActiveCareCase(accountState).chatHistory.length, 0);

  // Delete the newly created case
  accountState = deleteCareCaseFromAccount(accountState, 'case-own-test');
  assert.equal(accountState.cases.some((c) => c.id === 'case-own-test'), false);
});

test('Smart Event Capture: privacy scrubbing, structured JSON normalization, automatic filing into 5 Fächer + Spickzettel + Tagebuch, and 1-click Undo', () => {
  const baseProfile = createInitialSampleProfiles()[0];
  const profileWithRealNames = {
    ...baseProfile,
    name: 'Hannelore Geheimname',
    caregiverName: 'Sabine Geheimtochter',
    insuranceNumber: 'A123456789',
  };

  const rawInput =
    'Gestern Nacht ist Hannelore Geheimname (Versichertennummer A123456789 oder B987654321) auf dem Weg zum Bad gestürzt. Sabine Geheimtochter hat heute mit der BARMER telefoniert.';
  const scrubbed = sanitizeSmartCaptureInput(rawInput, profileWithRealNames);
  assert.equal(scrubbed.includes('Hannelore Geheimname'), false);
  assert.equal(scrubbed.includes('Sabine Geheimtochter'), false);
  assert.equal(scrubbed.includes('A123456789'), false);
  assert.equal(scrubbed.includes('B987654321'), false);
  assert.ok(scrubbed.includes('[ANONYMISIERT]'));
  assert.ok(scrubbed.includes('[VERSICHERTEN-NR-ANONYMISIERT]'));

  const normalized = normalizeSmartCaptureResult(
    {
      documentEntries: [
        {
          folderId: 3,
          title: 'Sturzereignis & neues Blutdruck-Medikament',
          date: '03.12.2026',
          summary: 'Nächtlicher Sturz auf dem Weg zum Bad und Medikamentenanpassung.',
          nextStep: 'Hausarztbericht beim Begutachtungstermin bereitlegen.',
        },
        {
          folderId: 5,
          title: 'Telefonat mit der BARMER Pflegekasse',
          date: '03.12.2026',
          summary: 'Antrag auf Höherstufung ist eingegangen, MD-Termin folgt.',
          nextStep: 'Pflegetagebuch bis zum Hausbesuch weiterführen.',
        },
      ],
      nbaNotes: [
        {
          moduleNumber: 1,
          date: '03.12.2026',
          example: 'Nächtlicher Sturz auf dem Weg zum Bad, benötigt jetzt sichere Stütze und Begleitung.',
          supportType: 'Unterstützung & Begleitung',
          timeSpentMinutes: 25,
        },
      ],
      caseAlert: {
        type: 'verschlechterung',
        message: 'Das deutet auf einen höheren Hilfebedarf hin – soll das Zuhause-Paket geprüft werden?',
      },
    },
    '03.12.2026'
  );

  assert.equal(normalized.documentEntries.length, 2);
  assert.equal(normalized.nbaNotes.length, 1);
  assert.equal(normalized.caseAlert?.type, 'verschlechterung');

  const initialDocsCount = baseProfile.documents.length;
  const initialCallLogsCount = baseProfile.callLogs.length;
  const initialNotesCount = baseProfile.notes.length;
  const initialMod1Example = baseProfile.moduleExamples.m1_transfer_walking;

  const { updatedProfile, appliedBatch } = applySmartCaptureToCase(baseProfile, normalized);

  assert.equal(updatedProfile.documents.length, initialDocsCount + 2);
  assert.equal(updatedProfile.callLogs.length, initialCallLogsCount + 1);
  assert.equal(updatedProfile.notes.length, initialNotesCount + 1);
  assert.ok(
    updatedProfile.moduleExamples.m1_transfer_walking.includes(
      'Nächtlicher Sturz auf dem Weg zum Bad, benötigt jetzt sichere Stütze und Begleitung.'
    )
  );

  // 1-Click Undo restores documents, callLogs, notes, and moduleExamples cleanly
  const revertedProfile = undoSmartCaptureBatch(updatedProfile, appliedBatch);
  assert.equal(revertedProfile.documents.length, initialDocsCount);
  assert.equal(revertedProfile.callLogs.length, initialCallLogsCount);
  assert.equal(revertedProfile.notes.length, initialNotesCount);
  assert.equal(revertedProfile.moduleExamples.m1_transfer_walking, initialMod1Example);
});

test('DiGA Architecture (MDR & BfArM): Account-level caregiverTherapy isolation, deterministic 12-week CAREGIVER_KVT_CURRICULUM, and strict AI Firewall', () => {
  // 1. Account-level isolation (caregiverTherapy is on AccountState, NOT on CareCase)
  let accountState = createInitialAccountState({ autostart: true });
  assert.ok(accountState.caregiverTherapy);
  assert.equal(accountState.caregiverTherapy.currentWeek, 1);
  assert.equal(accountState.caregiverTherapy.programStatus, 'active');
  assert.equal(Array.isArray(accountState.caregiverTherapy.completedLessonIds), true);
  assert.equal(Array.isArray(accountState.caregiverTherapy.checkIns), true);
  assert.equal(typeof accountState.caregiverTherapy.personalEmergencyPlan.warningSigns, 'string');
  assert.equal(typeof accountState.caregiverTherapy.personalEmergencyPlan.safePerson, 'string');

  for (const careCase of accountState.cases) {
    assert.equal('caregiverTherapy' in careCase, false);
  }

  // Switching or deleting CareCase never alters accountState.caregiverTherapy
  accountState = completeCaregiverLessonInAccount(accountState, 'w1_u2_atem_anker');
  assert.ok(accountState.caregiverTherapy.completedLessonIds.includes('w1_u2_atem_anker'));

  accountState = recordCaregiverCheckInInAccount(accountState, {
    date: '03.12.2026',
    phq9Score: 8,
    stressScore: 5,
  });
  const latestCheckIn =
    accountState.caregiverTherapy.checkIns[accountState.caregiverTherapy.checkIns.length - 1];
  assert.equal(latestCheckIn.phq9Score, 8);
  assert.equal(latestCheckIn.stressScore, 5);

  accountState = updateCaregiverTherapyInAccount(accountState, {
    ...accountState.caregiverTherapy,
    activationCode: 'BARMER-DIGA-2026',
  });
  assert.equal(accountState.caregiverTherapy.activationCode, 'BARMER-DIGA-2026');

  // 2. Deterministic 12-week KVT curriculum verification
  assert.equal(CAREGIVER_KVT_CURRICULUM.length, 12);
  assert.ok(
    CAREGIVER_KVT_CURRICULUM[0].title.includes('Akute Überlastung stoppen & Nervensystem beruhigen')
  );
  assert.ok(
    CAREGIVER_KVT_CURRICULUM[1].title.includes('Schuldgefühle gegenüber Eltern/Partner einordnen')
  );
  assert.ok(
    CAREGIVER_KVT_CURRICULUM[2].title.includes('Gesunde Grenzen setzen trotz Pflegeverantwortung')
  );
  assert.ok(CAREGIVER_KVT_CURRICULUM[3].title.includes('Schlaf & Grübelstopp am Abend'));

  for (let i = 0; i < 12; i++) {
    const week = CAREGIVER_KVT_CURRICULUM[i];
    assert.equal(week.weekNumber, i + 1);
    assert.equal(week.lessons.length, 3);
    for (const lesson of week.lessons) {
      assert.equal(lesson.durationMinutes, 5);
      assert.equal(lesson.steps.length, 3);
      assert.equal(lesson.steps[0].stepType, 'psychoeducation');
      assert.equal(lesson.steps[1].stepType, 'cognitive_exercise');
      assert.ok(lesson.steps[1].writingPromptLabel);
      assert.equal(lesson.steps[2].stepType, 'reflection_check');
      assert.ok(lesson.steps[2].everydayTransferTask);
    }
  }

  const allLessons = getAllCurriculumLessons();
  assert.equal(allLessons.length, 36);
  const recommended = getRecommendedTodayLesson(accountState.caregiverTherapy);
  assert.equal(recommended.lesson.id, 'w1_u3_energiekonto');

  // Completing the remaining lesson of Week 1 advances currentWeek to 2
  accountState = completeCaregiverLessonInAccount(accountState, 'w1_u3_energiekonto');
  assert.equal(accountState.caregiverTherapy.currentWeek, 2);

  // Interactive writing journal & safety gate & doctor report
  const withJournal = saveLessonJournalInTherapy(
    accountState.caregiverTherapy,
    'w1_u1_alarmmodus',
    'Meine Schultern entspannen und tief ausatmen.'
  );
  assert.equal(
    withJournal.lessonJournalEntries?.w1_u1_alarmmodus,
    'Meine Schultern entspannen und tief ausatmen.'
  );
  const withSafetyBlocked = updateSafetyGateInTherapy(withJournal, 'crisis_blocked');
  assert.equal(withSafetyBlocked.safetyGateStatus, 'crisis_blocked');
  const doctorReport = generateCaregiverDoctorReportText(withSafetyBlocked);
  assert.ok(doctorReport.includes('ÄRZTLICHER VERLAUFSBERICHT · SELBSTFÜRSORGE'));
  assert.ok(doctorReport.includes('PHQ-9-Orientierung'));

  // 3. Strict AI Firewall & isMedicalDeviceZone flag
  assert.equal(isMedicalDeviceZoneForTab('dashboard', false), false);
  assert.equal(isMedicalDeviceZoneForTab('interview', false), false);
  assert.equal(isMedicalDeviceZoneForTab('documents', false), false);
  assert.equal(isMedicalDeviceZoneForTab('home_package', false), false);
  assert.equal(isMedicalDeviceZoneForTab('caregiver_therapy', false), true);
  assert.equal(isMedicalDeviceZoneForTab('dashboard', true), true);

  const activeCase = getActiveCareCase(accountState);
  const aiContext = buildSanitizedAssistantContext(activeCase, 'caregiver');
  assert.equal(verifyAiContextFirewall(aiContext), true);
  const aiSystemPrompt = buildAssistantSystemInstruction(aiContext);
  assert.equal(aiSystemPrompt.includes('Ruhepol Pflege'), true);
  assert.equal(aiSystemPrompt.includes('Pflege ordnen. Kraft behalten.'), true);
  assert.equal(aiSystemPrompt.includes('BARMER-DIGA-2026'), false);
  assert.equal(aiSystemPrompt.includes('phq9Score'), false);
  assert.equal(aiSystemPrompt.includes('caregiverTherapy'), false);

  // Verify enforceAiContextFirewall strips any accidental therapy keys
  const polluted = {
    ...aiContext,
    caregiverTherapy: accountState.caregiverTherapy,
    phq9Score: 12,
    stressScore: 8,
    activationCode: 'SECRET-CODE',
  };
  assert.equal(verifyAiContextFirewall(polluted), false);
  const cleaned = enforceAiContextFirewall(polluted);
  assert.equal(verifyAiContextFirewall(cleaned), true);
});

test('storageService async functions (getAccountData, saveCareCase, deleteCareCase, saveTherapyProgress, wipeAllUserData) work end-to-end', async () => {
  await wipeAllUserData();
  const initial = await getAccountData({ autostart: true });
  assert.equal(initial.cases.length, 2);
  assert.equal(initial.hasCompletedTour, false);

  const customCase = createNewCareCase({
    id: 'case-storage-test',
    displayLabel: 'Tante Erna',
    role: 'caregiver',
    careFundId: 'barmer',
    currentCareGrade: 3,
  });

  const afterSaveCase = await saveCareCase(customCase, { makeActive: true });
  assert.equal(afterSaveCase.cases.length, 3);
  assert.equal(afterSaveCase.activeCaseId, 'case-storage-test');

  const updatedTherapy = {
    ...afterSaveCase.caregiverTherapy,
    currentWeek: 4,
    activationCode: 'BARMER-TEST-99',
  };
  const afterTherapy = await saveTherapyProgress(updatedTherapy);
  assert.equal(afterTherapy.caregiverTherapy.currentWeek, 4);
  assert.equal(afterTherapy.caregiverTherapy.activationCode, 'BARMER-TEST-99');

  const afterDelete = await deleteCareCase('case-storage-test');
  assert.equal(afterDelete.cases.length, 2);
  assert.notEqual(afterDelete.activeCaseId, 'case-storage-test');

  const wiped = await wipeAllUserData();
  assert.equal(wiped.cases.length, 2);
  assert.equal(wiped.caregiverTherapy.currentWeek, 1);
});

test('geminiService enforces central AI firewall and PII anonymization', async () => {
  const state = createInitialAccountState({ autostart: true });
  const profile = getActiveCareCase(state);

  // 1. Must throw immediately if isMedicalDeviceZone === true
  await assert.rejects(
    () =>
      sendCareChatMessage({
        question: 'Was zahlt die BARMER?',
        profile,
        isMedicalDeviceZone: true,
      }),
    /Regulatorische KI-Firewall/
  );

  await assert.rejects(
    () =>
      parseAndSortCareEvent({
        rawText: 'Sturz im Bad',
        profile,
        isMedicalDeviceZone: true,
      }),
    /Regulatorische KI-Firewall/
  );

  // 2. Anonymizes names, emails, phones, and insurance numbers before calling fetchImpl
  const rawWithPii = `Anruf wegen ${profile.name}, Tel +49 89 12345678, Mail anna.test@example.com, Vers.-Nr. A123456789`;
  const scrubbed = anonymizeTextForGemini(rawWithPii, profile);
  assert.equal(scrubbed.includes('anna.test@example.com'), false);
  assert.equal(scrubbed.includes('12345678'), false);
  assert.equal(scrubbed.includes('A123456789'), false);

  let capturedChatPayload: {
    model?: string;
    question: string;
    history?: Array<{ role: string; text: string }>;
  } | null = null;
  const tenHistoryTurns = Array.from({ length: 10 }, (_, idx) => ({
    role: (idx % 2 === 0 ? 'user' : 'model') as 'user' | 'model',
    text: `Nachricht Nummer ${idx + 1}`,
  }));

  const chatRes = await sendCareChatMessage({
    question: rawWithPii,
    profile,
    history: tenHistoryTurns,
    isMedicalDeviceZone: false,
    fetchImpl: (async (_url: unknown, init?: RequestInit) => {
      capturedChatPayload = JSON.parse(String(init?.body || '{}'));
      return {
        ok: true,
        status: 200,
        json: async () => ({
          answer: '**Direkte Antwort:** Testantwort',
          sources: [],
        }),
      } as Response;
    }) as typeof fetch,
  });

  assert.ok(chatRes.answer.includes('Testantwort'));
  assert.ok(capturedChatPayload);
  assert.equal(DEFAULT_CARE_GEMINI_MODEL, 'gemini-2.5-flash');
  assert.equal((capturedChatPayload as { model?: string }).model, 'gemini-2.5-flash');
  assert.equal(
    (capturedChatPayload as { history?: unknown[] }).history?.length,
    MAX_CHAT_HISTORY_MESSAGES
  );
  assert.equal(
    (capturedChatPayload as { question: string }).question.includes('anna.test@example.com'),
    false
  );

  // 3. Automatic 1-time silent retry on HTTP 429 / RESOURCE_EXHAUSTED
  let retryAttempts = 0;
  const retrySuccessRes = await sendCareChatMessage({
    question: 'Verfällt mein 131-€-Entlastungsbetrag?',
    profile,
    retryDelayMs: 5,
    fetchImpl: (async () => {
      retryAttempts += 1;
      if (retryAttempts === 1) {
        return {
          ok: false,
          status: 429,
          json: async () => ({
            error: '{"error":{"code":429,"message":"You exceeded your current quota","status":"RESOURCE_EXHAUSTED"}}',
          }),
        } as Response;
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          answer: '**Direkte Antwort:** Nach einmaligem Retry erfolgreich.',
          sources: [],
        }),
      } as Response;
    }) as typeof fetch,
  });
  assert.equal(retryAttempts, 2);
  assert.ok(retrySuccessRes.answer.includes('Nach einmaligem Retry erfolgreich.'));

  // 4. If 429 persists after 1 retry, throws clean German GeminiServiceError (never raw JSON)
  let persistent429Attempts = 0;
  await assert.rejects(
    async () => {
      await sendCareChatMessage({
        question: 'Was zählt beim MD-Gutachter?',
        profile,
        retryDelayMs: 5,
        fetchImpl: (async () => {
          persistent429Attempts += 1;
          return {
            ok: false,
            status: 429,
            json: async () => ({
              error: '{"error":{"code":429,"status":"RESOURCE_EXHAUSTED"}}',
            }),
          } as Response;
        }) as typeof fetch,
      });
    },
    (err: unknown) => {
      assert.ok(err instanceof GeminiServiceError);
      assert.equal(err.isQuotaError, true);
      assert.equal(err.title, QUOTA_EXHAUSTED_TITLE);
      assert.equal(err.message, QUOTA_EXHAUSTED_MESSAGE);
      assert.equal(err.message.includes('RESOURCE_EXHAUSTED'), false);
      return true;
    }
  );
  assert.equal(persistent429Attempts, 2);

  const classifiedRawJson = classifyGeminiUiError(
    new Error('{"error":{"code":429,"message":"Quota exceeded","status":"RESOURCE_EXHAUSTED"}}')
  );
  assert.equal(classifiedRawJson.isQuotaError, true);
  assert.equal(classifiedRawJson.title, 'Kurze Verschnaufpause nötig');
  assert.equal(classifiedRawJson.message.includes('{'), false);
});

test('3-step triage onboarding, 3-point value tour state, and phase companion signals work deterministically', () => {
  const onboardingBuilt = buildCareCaseFromOnboardingTriage({
    recipient: 'parent',
    customLabel: 'Mutter Klara',
    careFundId: 'barmer',
    careGradeChoice: '2',
    pressingNeed: 'apply_or_upgrade',
  });

  assert.equal(onboardingBuilt.careCase.displayLabel, 'Mutter Klara');
  assert.equal(onboardingBuilt.careCase.careFundId, 'barmer');
  assert.equal(onboardingBuilt.careCase.currentCareGrade, 2);
  assert.ok(onboardingBuilt.reliefHeadline.includes('€/Monat im Blick · BARMER-Regeln aktiv'));

  // Phase signals
  const preSignal = getPhaseCompanionSignal(onboardingBuilt.careCase);
  assert.equal(preSignal.phaseId, 'pre_application');
  assert.ok(
    preSignal.message.includes('Wir bereiten alles in Ruhe vor – nichts wird ohne dich verschickt.')
  );

  // Waiting 25-day deadline phase
  const demoState = createInitialAccountState({ autostart: true });
  const demoCase = getActiveCareCase(demoState);
  const waitingSignal = getPhaseCompanionSignal(demoCase);
  assert.equal(waitingSignal.phaseId, 'waiting_25_workdays');
  assert.ok(
    waitingSignal.message.includes(
      'Der Antrag liegt bei der BARMER. Wir behalten die Frist für dich im Blick.'
    )
  );

  // Approved phase
  const approvedCase = {
    ...demoCase,
    applicationTracking: {
      ...demoCase.applicationTracking,
      outcomeStatus: 'bewilligt' as const,
      approvedGrade: 3 as const,
    },
  };
  const approvedSignal = getPhaseCompanionSignal(approvedCase);
  assert.equal(approvedSignal.phaseId, 'approved_benefits');
  assert.ok(
    approvedSignal.message.includes(
      'Geschafft – jetzt sichern wir die Leistungen für euren Alltag.'
    )
  );

  // Value tour flag
  assert.equal(demoState.hasCompletedTour, false);
  const completedTourState = completeAccountValueTour(demoState, true);
  assert.equal(completedTourState.hasCompletedTour, true);

  // Personal resonance & overwhelmed 2-minute start
  const motherResonance = getOnboardingRecipientResonance('mother');
  assert.equal(motherResonance.step2Heading, 'Wie ist die Situation bei deiner Mutter gerade?');
  assert.equal(motherResonance.relationshipLabel, 'Meine Mutter');

  const fatherResonance = getOnboardingRecipientResonance('father');
  assert.equal(fatherResonance.step2Heading, 'Wie ist die Situation bei deinem Vater gerade?');

  const overwhelmedBuilt = buildCareCaseFromOnboardingTriage({
    recipient: 'mother',
    careFundId: 'barmer',
    careGradeChoice: 'unsure',
    pressingNeed: 'overwhelmed',
  });
  assert.equal(overwhelmedBuilt.isOverwhelmed, true);
  assert.equal(overwhelmedBuilt.careCase.isOverwhelmedStart, true);
  assert.equal(overwhelmedBuilt.careCase.relationship, 'Meine Mutter');
  assert.equal(overwhelmedBuilt.careCase.recipientRelation, 'mother');
  assert.equal(overwhelmedBuilt.careCase.currentCareGradeStatus, 'unklar');
  assert.equal(
    overwhelmedBuilt.transitionHeadline,
    'Das ist völlig verständlich. Du musst heute nichts Großes schaffen – wir starten mit einem einzigen, 2-minütigen Schritt.'
  );
  const overwhelmedPhase = getPhaseCompanionSignal(overwhelmedBuilt.careCase);
  assert.equal(overwhelmedPhase.badgeLabel, 'Phase: Ein kleiner Anfang');
});

test('localHelpService: Art. 9 DSGVO privacy guard, Google Maps Grounding ITEM parser, groundingChunks linking, phone sanitization, 429 fallback, and Fach 5 persistence', async () => {
  // 1. Extract PLZ and enforce Art. 9 DSGVO privacy (only 5-digit PLZ + neutral category)
  assert.equal(extractPlzFromProfile('[80331 Musterort in Bayern]'), '80331');
  assert.throws(() => assertPlzSearchPrivacy('803', 'alltagshilfe'), /5-stellige Postleitzahl/);
  const privacyChecked = assertPlzSearchPrivacy('80331', 'alltagshilfe');
  assert.equal(privacyChecked.cleanPlz, '80331');
  assert.equal(privacyChecked.searchTerm, 'Alltagshilfe Seniorenbetreuung');

  const embedUrl = buildGoogleMapsEmbedUrl('80331', privacyChecked.searchTerm);
  assert.ok(embedUrl.includes('https://maps.google.com/maps?q='));
  assert.ok(embedUrl.includes('output=embed'));

  const groundingPrompt = buildGoogleMapsGroundingPrompt('80331', privacyChecked.searchTerm);
  assert.ok(groundingPrompt.includes('ITEM | Name | Adresse | Telefon'));

  // 2. Never invent phone numbers: placeholders or "In Google Maps ansehen" become null
  assert.equal(sanitizeGroundingPhone('In Google Maps ansehen'), null);
  assert.equal(sanitizeGroundingPhone('Telefonnummer in Google Maps prüfen'), null);
  assert.equal(sanitizeGroundingPhone('012345678'), null);
  assert.equal(sanitizeGroundingPhone('089 544970'), '089 544970');

  // 3. Parse ITEM lines and link with groundingChunks (plus supplement from groundingChunks up to max 3)
  const rawModelText = [
    'ITEM | Caritas Sozialstation München Mitte | Landwehrstraße 26, 80336 München | 089 544970 | 4.8 | Häusliche Pflege und Alltagsbegleitung',
    'ITEM | Nachbarschaftshilfe Altstadt e.V. | Tal 12, 80331 München | In Google Maps ansehen | 4,6 | Einkaufshilfe und stundenweise Betreuung',
  ].join('\n');

  const chunks = [
    {
      maps: {
        title: 'Caritas Sozialstation München Mitte',
        uri: 'https://maps.google.com/?cid=1111111111',
      },
    },
    {
      maps: {
        title: 'Nachbarschaftshilfe Altstadt e.V.',
        uri: 'https://maps.google.com/?cid=2222222222',
      },
    },
    {
      maps: {
        title: 'Malteser Hilfsdienst München',
        uri: 'https://maps.google.com/?cid=3333333333',
      },
    },
  ];

  const parsedHits = parseMapsGroundingItems(rawModelText, chunks, '80331', 'alltagshilfe');
  assert.equal(parsedHits.length, 3);
  assert.equal(parsedHits[0].name, 'Caritas Sozialstation München Mitte');
  assert.equal(parsedHits[0].phone, '089 544970');
  assert.equal(parsedHits[0].rating, '4,8');
  assert.equal(parsedHits[0].mapsUrl, 'https://maps.google.com/?cid=1111111111');

  // Second hit had "In Google Maps ansehen" -> phone must be null (never invented)
  assert.equal(parsedHits[1].name, 'Nachbarschaftshilfe Altstadt e.V.');
  assert.equal(parsedHits[1].phone, null);
  assert.equal(parsedHits[1].mapsUrl, 'https://maps.google.com/?cid=2222222222');

  // Third hit came directly from remaining groundingChunk
  assert.equal(parsedHits[2].name, 'Malteser Hilfsdienst München');
  assert.equal(parsedHits[2].phone, null);
  assert.equal(parsedHits[2].mapsUrl, 'https://maps.google.com/?cid=3333333333');

  // 4. Verify findLocalServicesByPlz sends ONLY { plz, category } and handles 429 fallback cleanly
  let sentBody: Record<string, unknown> | null = null;
  let attempts429 = 0;
  const fallbackRes = await findLocalServicesByPlz('80331', 'pflegedienst', {
    retryDelayMs: 5,
    fetchImpl: (async (_url: unknown, init?: RequestInit) => {
      attempts429 += 1;
      sentBody = JSON.parse(String(init?.body || '{}'));
      return {
        ok: false,
        status: 429,
        json: async () => ({ error: 'RESOURCE_EXHAUSTED' }),
      } as Response;
    }) as typeof fetch,
  });

  assert.equal(attempts429, 2); // 1 initial + 1 silent retry
  assert.deepEqual(sentBody, { plz: '80331', category: 'pflegedienst' });
  assert.equal(fallbackRes.isFallbackMode, true);
  assert.ok(
    fallbackRes.fallbackMessage?.includes(
      'Die automatische Vorauswahl macht gerade eine kurze Pause'
    )
  );

  // 5. Verify Step 4 saveContactedServiceToCase persists into contactedServices AND Fach 5 (documents + callLogs)
  const state = createInitialAccountState({ autostart: true });
  const baseCase = getActiveCareCase(state);
  const manualService = createManualLocalServiceHit({
    name: 'Diakonie Ambulante Pflege München',
    address: 'Sendlinger Str. 10, 80331 München',
    phone: '089 987654',
    plz: '80331',
    category: 'pflegedienst',
  });

  const savedCase = saveContactedServiceToCase(baseCase, {
    service: manualService,
    checkedQuestions: [LOCAL_HELP_CATEGORIES.pflegedienst.checklistQuestions[0]],
    status: 'kapazitaet_frei',
    notes: 'Erstbesuch am Dienstag um 10:00 Uhr vereinbart.',
    dateFormatted: '04.12.2026',
  });

  assert.equal(savedCase.contactedServices?.length, 1);
  assert.equal(savedCase.contactedServices?.[0].serviceName, 'Diakonie Ambulante Pflege München');
  assert.equal(savedCase.contactedServices?.[0].status, 'kapazitaet_frei');

  const fach5Doc = savedCase.documents.find(
    (d) =>
      d.folderId === 'fach_5_telefon_email_notizen' &&
      d.title.includes('Diakonie Ambulante Pflege München')
  );
  assert.ok(fach5Doc);
  assert.ok(fach5Doc.hint.includes('Erstbesuch am Dienstag um 10:00 Uhr vereinbart.'));

  const fach5Call = savedCase.callLogs.find((c) =>
    c.contactPartner.includes('Diakonie Ambulante Pflege München')
  );
  assert.ok(fach5Call);
});
