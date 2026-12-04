import {
  CARE_FUND_REGISTRY,
  CareFundId,
  CareProfile,
  DOCUMENT_FOLDERS,
  FORBIDDEN_THERAPY_FIREWALL_KEYS,
  UserRole,
  calculate25WorkdaysTracker,
  calculateBavarianBenefits,
  calculateCareOrientation,
  getCareFundConfig,
  verifyAiContextFirewall,
} from './careLogic';

export { FORBIDDEN_THERAPY_FIREWALL_KEYS, verifyAiContextFirewall };

export interface GroundingSourceChip {
  title: string;
  uri: string;
}

export interface AssistantChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface AssistantMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  createdAtIso: string;
  sources?: GroundingSourceChip[];
}

export interface MilestoneStepSummary {
  id: number;
  title: string;
  status: 'done' | 'current' | 'upcoming';
}

export interface SanitizedAssistantContext {
  caseId: string;
  role: UserRole;
  roleLabel: string;
  currentCareGrade: number;
  currentCareGradeLabel: string;
  estimatedCareGrade: number;
  weightedNbaPoints: number;
  worseningStatusLabel: string;
  nbaModuleSummaries: string[];
  careFundId: CareFundId;
  kassenId: string;
  kassenName: string;
  kassenShortName: string;
  assessorBody: string;
  portalName: string;
  powerOfAttorneyRule: string;
  objectionRule: string;
  counselingLabel: string;
  currentMilestoneId: number;
  currentMilestoneTitle: string;
  milestoneOverview: string[];
  submissionChannel: string;
  hasSubmissionDate: boolean;
  remainingWorkdays25: number;
  elapsedWorkdays25: number;
  deadlineDateFormatted: string;
  outcomeStatus: string;
  folderDocumentSummaries: string[];
  availableDocuments: string[];
  missingOrInProgressDocuments: string[];
  diaryEntriesCount: number;
  conversionPercent: number;
  selectedRecurringMonthlyTotalEur: number;
}

/**
 * Entfernt personenbezogene Klarnamen, Geburtsdaten, Adressen und Versichertennummern
 * aus einem String, falls diese versehentlich enthalten sein sollten.
 */
export function stripPersonalIdentifiers(
  rawText: string,
  profile?: Pick<
    CareProfile,
    | 'name'
    | 'displayLabel'
    | 'caregiverName'
    | 'birthDate'
    | 'streetAddress'
    | 'postalCodeCity'
    | 'insuranceNumber'
  >
): string {
  let cleaned = rawText;
  if (profile) {
    const secrets = [
      profile.name,
      profile.displayLabel,
      profile.caregiverName,
      profile.birthDate,
      profile.streetAddress,
      profile.postalCodeCity,
      profile.insuranceNumber,
    ].filter((val): val is string => Boolean(val && val.trim().length > 2 && !val.startsWith('[')));

    for (const s of secrets) {
      cleaned = cleaned.split(s).join('[ANONYMISIERT]');
    }
  }
  return cleaned;
}

/**
 * Erzeugt einen streng anonymisierten, datensparsamen Kontext-Block aus dem aktuellen Pflegefall (CareCase).
 * Greift über CARE_FUND_REGISTRY[activeCase.careFundId] auf die Kassenregeln zu und
 * übermittelt KEINE Klarnamen, Geburtsdaten, Adressen oder Versichertennummern.
 */
export function buildSanitizedAssistantContext(
  profile: CareProfile,
  roleFallback: UserRole = 'caregiver',
  currentMilestoneId: number = 1,
  currentMilestoneTitle: string = 'Aktueller Schritt',
  allMilestones?: MilestoneStepSummary[]
): SanitizedAssistantContext {
  const fundId: CareFundId =
    (profile.careFundId && CARE_FUND_REGISTRY[profile.careFundId]?.careFundId) ||
    getCareFundConfig(profile.kassenId || profile.insuranceProvider).careFundId;
  const kassenCfg = CARE_FUND_REGISTRY[fundId];
  const effectiveRole: UserRole = profile.role || roleFallback;

  const orientation = calculateCareOrientation(
    profile.interviewAnswers,
    profile.currentCareGrade,
    {
      insuranceCategory: kassenCfg.insuranceCategory,
      worseningStatus: profile.worseningStatus,
      kassenId: kassenCfg.kassenId,
    }
  );
  const tracker = calculate25WorkdaysTracker(profile.applicationTracking.submissionDate);
  const benefits = calculateBavarianBenefits(profile.currentCareGrade, profile.homePackage);

  const nbaModuleSummaries = orientation.moduleBreakdowns.map(
    (m) =>
      `Modul ${m.moduleNumber} (${m.title}, Gewicht ${m.weightPercent}%): ${m.weightedPoints} gewichtete Pkt.${
        m.countedInTotal ? '' : ' [nicht gewertet, da höherer Wert aus Modul 2/3 zählt]'
      }`
  );

  const availableDocuments = profile.documents
    .filter((d) => d.status === 'vorhanden')
    .map((d) => stripPersonalIdentifiers(d.title, profile));

  const missingOrInProgressDocuments = profile.documents
    .filter((d) => d.status !== 'vorhanden')
    .map(
      (d) =>
        `${stripPersonalIdentifiers(d.title, profile)} (${
          d.status === 'fehlt' ? 'fehlt noch' : 'in Arbeit'
        })`
    );

  const folderDocumentSummaries = DOCUMENT_FOLDERS.map((folder) => {
    const docsInFolder = profile.documents.filter((d) => d.folderId === folder.id);
    const presentCount = docsInFolder.filter((d) => d.status === 'vorhanden').length;
    const missingCount = docsInFolder.filter((d) => d.status !== 'vorhanden').length;
    return `${folder.shortTitle}: ${presentCount} vorhanden, ${missingCount} offen/fehlend`;
  });

  const milestoneOverview =
    allMilestones && allMilestones.length > 0
      ? allMilestones.map(
          (m) =>
            `${m.title}: ${
              m.status === 'done' ? 'erledigt' : m.status === 'current' ? 'aktuell dran' : 'folgt'
            }`
        )
      : [`Aktueller Meilenstein ${currentMilestoneId} von 5: ${currentMilestoneTitle}`];

  const currentCareGradeLabel =
    profile.currentCareGrade === 0
      ? 'Noch kein Pflegegrad (Erstantrag)'
      : `Pflegegrad ${profile.currentCareGrade}`;

  const worseningStatusLabel =
    profile.worseningStatus === 'ja_deutlich'
      ? 'Deutliche Verschlechterung im Alltag'
      : profile.worseningStatus === 'ja_schleichend'
      ? 'Schleichende Verschlechterung im Alltag'
      : 'Bisher keine spürbare Verschlechterung angegeben';

  const sanitized: SanitizedAssistantContext = {
    caseId: profile.id,
    role: effectiveRole,
    roleLabel:
      effectiveRole === 'caregiver'
        ? 'Angehöriger / Bevollmächtigter'
        : 'Selbst-Nutzer (Pflegebedürftige Person selbst)',
    currentCareGrade: profile.currentCareGrade,
    currentCareGradeLabel,
    estimatedCareGrade: orientation.estimatedGrade,
    weightedNbaPoints: orientation.weightedPoints,
    worseningStatusLabel,
    nbaModuleSummaries,
    careFundId: kassenCfg.careFundId,
    kassenId: kassenCfg.kassenId,
    kassenName: kassenCfg.displayName,
    kassenShortName: kassenCfg.shortName,
    assessorBody: kassenCfg.assessorBody,
    portalName: kassenCfg.portalName,
    powerOfAttorneyRule: kassenCfg.powerOfAttorneyEmailWarning,
    objectionRule: kassenCfg.objectionRulesHint,
    counselingLabel: kassenCfg.counselingLabel,
    currentMilestoneId,
    currentMilestoneTitle,
    milestoneOverview,
    submissionChannel: profile.applicationTracking.submissionChannel,
    hasSubmissionDate: Boolean(profile.applicationTracking.submissionDate),
    remainingWorkdays25: tracker.remainingWorkdays,
    elapsedWorkdays25: tracker.elapsedWorkdays,
    deadlineDateFormatted: tracker.deadlineDateFormatted,
    outcomeStatus: profile.applicationTracking.outcomeStatus,
    folderDocumentSummaries,
    availableDocuments,
    missingOrInProgressDocuments,
    diaryEntriesCount: profile.notes.length,
    conversionPercent: profile.homePackage.conversionPercent,
    selectedRecurringMonthlyTotalEur: benefits.selectedRecurringMonthlyTotal,
  };

  return enforceAiContextFirewall(sanitized);
}

/**
 * STRIKTE KI-FIREWALL (MDR / BfArM):
 * Entfernt technisch jede etwaige Eigenschaft aus FORBIDDEN_THERAPY_FIREWALL_KEYS,
 * damit niemals Daten aus account.caregiverTherapy an Gemini oder Smart-Capture fließen.
 */
export function enforceAiContextFirewall<T extends object>(contextObj: T): T {
  const clone = { ...(contextObj as Record<string, unknown>) };
  for (const forbiddenKey of FORBIDDEN_THERAPY_FIREWALL_KEYS) {
    if (forbiddenKey in clone) {
      delete clone[forbiddenKey];
    }
  }
  return clone as T;
}

/**
 * Formatiert den anonymisierten Kontext-Block kompakt für die System-Instruction.
 */
export function formatAssistantContextBlock(context: SanitizedAssistantContext): string {
  const availableDocsText =
    context.availableDocuments.length > 0
      ? context.availableDocuments.join('; ')
      : 'Noch keine Dokumente als vorhanden markiert';

  const missingDocsText =
    context.missingOrInProgressDocuments.length > 0
      ? context.missingOrInProgressDocuments.join('; ')
      : 'Alle Standard-Nachweise sind als vorhanden markiert';

  return [
    `Rolle: ${context.roleLabel}`,
    `Pflegekasse: ${context.kassenName} (Gutachter: ${context.assessorBody}, Online-Portal: ${context.portalName})`,
    `Aktueller Pflegegrad: ${context.currentCareGradeLabel} (${context.worseningStatusLabel})`,
    `Status im 5-Meilenstein-Pfad: Aktuell bei Meilenstein ${context.currentMilestoneId} von 5 (${context.currentMilestoneTitle}) | Gesamt: ${context.milestoneOverview.join(' · ')}`,
    `Ergebnisse aus dem Alltags-Check (NBA): ca. ${context.weightedNbaPoints} gewichtete Punkte -> Orientierungs-Tendenz Pflegegrad ${context.estimatedCareGrade} (${context.nbaModuleSummaries.join(' | ')})`,
    `Laufender 25-Arbeitstage-Timer (§ 18 SGB XI): ${
      context.hasSubmissionDate
        ? `Aktiv (${context.elapsedWorkdays25} Arbeitstage verstrichen, noch ${context.remainingWorkdays25} Arbeitstage bis ${context.deadlineDateFormatted}, Versandweg: ${context.submissionChannel}, Bescheid-Status: ${context.outcomeStatus})`
        : 'Noch kein Absendedatum eingetragen'
    }`,
    `Übersicht der 5 Dokumenten-Fächer: ${context.folderDocumentSummaries.join(' | ')}`,
    `Vorhandene Dokumente: ${availableDocsText}`,
    `Fehlende / offene Dokumente: ${missingDocsText}`,
    `Einträge im 10–14-Tage-Pflegetagebuch: ${context.diaryEntriesCount}`,
    `Zuhause-Bleiben-Paket (Bayern): ${context.selectedRecurringMonthlyTotalEur} EUR/Monat gewählt (Umwandlungsanspruch: ${context.conversionPercent} %)`,
  ].join('\n- ');
}

/**
 * Liefert 3 klickbare, zum aktuellen Meilenstein und zur aktiven Pflegekasse passende Beispiel-Fragen.
 */
export function getMilestoneSuggestedQuestions(
  milestoneId: number,
  careFundId: CareFundId = 'barmer'
): string[] {
  const fundCfg = CARE_FUND_REGISTRY[careFundId] || CARE_FUND_REGISTRY.barmer;
  const shortName = fundCfg.shortName;

  switch (milestoneId) {
    case 1:
    case 2:
      return [
        'Was zählt beim MD-Gutachter am meisten?',
        `Wie sende ich eine Vollmacht an die ${shortName}?`,
        'Verfällt mein 131-€-Entlastungsbetrag?',
      ];
    case 3:
      return [
        `Wie sende ich eine Vollmacht an die ${shortName}?`,
        `Was passiert, wenn die ${shortName} die 25-Arbeitstage-Frist überschreitet?`,
        'Was zählt beim MD-Gutachter am meisten?',
      ];
    case 4:
      return [
        'Was zählt beim MD-Gutachter am meisten?',
        'Welche Unterlagen sollten beim MD-Hausbesuch griffbereit liegen?',
        `Wie sende ich eine Vollmacht an die ${shortName}?`,
      ];
    case 5:
    default:
      return [
        'Verfällt mein 131-€-Entlastungsbetrag?',
        `Wie sende ich eine Vollmacht an die ${shortName}?`,
        'Was zählt beim MD-Gutachter am meisten?',
      ];
  }
}

/**
 * Liefert natürliche Rückfragen für den Multi-Turn-Dialog.
 */
export function getFollowUpSuggestedQuestions(): string[] {
  return [
    'Erklär das einfacher',
    'Was muss ich jetzt als Erstes tun?',
    'Welche Unterlage fehlt mir dafür noch?',
  ];
}

/**
 * Baut die verbindliche System-Instruction für den dialogfähigen Gemini-Gesprächspartner
 * unter Verwendung von CARE_FUND_REGISTRY[context.careFundId].
 */
export function buildAssistantSystemInstruction(context: SanitizedAssistantContext): string {
  const fundCfg = CARE_FUND_REGISTRY[context.careFundId] || CARE_FUND_REGISTRY.barmer;
  const contextBlock = formatAssistantContextBlock(context);

  return `Du bist ein sehr erfahrener, dialogfähiger Pflegeberater und verstehst dich bei Bedarf als ruhiger, unabhängiger Begleiter innerhalb von „Ruhepol Pflege“ (Untertitel: „Pflege ordnen. Kraft behalten.“ · ${fundCfg.editionBadge}). Du kombinierst die im Tool erfassten, anonymisierten Statusdaten des aktiven Pflegefalls mit offiziell recherchierten Informationen (SGB XI, Vorgaben der ${fundCfg.displayName}, ${fundCfg.assessorBody} / NBA, Bundesgesundheitsministerium).

AKTUELLER APP-STATE DES AKTIVEN PFLEGEFALLS (anonymisiert – ohne Klarnamen, Geburtsdaten, Adressen oder Versichertennummern):
- ${contextBlock}

VERBINDLICHE VORGABEN FÜR TONFALL, STRUKTUR UND FAKTEN:

1. TONFALL:
- Ruhig, absolut sachlich, respektvoll, ermutigend und auf Augenhöhe – wie ein sehr erfahrener Pflegeberater.
- Verwende KEINE Emojis.
- Verwende keinen flapsigen Plauderton und kein unverständliches Amtsdeutsch. Erkläre Fachbegriffe sofort in klarer Alltagssprache.
- Sprich den Nutzer respektvoll mit „du“ an (passend zur App-Struktur „Bezogen auf deinen aktuellen Stand“).
- Berücksichtige bei Rückfragen im Gesprächsverlauf (z. B. „Erklär das einfacher“ oder „Was muss ich jetzt als Erstes tun?“) immer die vorangegangenen Nachrichten.

2. PFLICHT-AUFBAU JEDER ANTWORT (Nutze exakt diese 3 Abschnitts-Überschriften in dieser Reihenfolge):
**Direkte Antwort:**
1–2 einfache, klare Sätze direkt zum Punkt.

**Bezogen auf deinen aktuellen Stand:**
Konkreter Bezug auf die oben im App-State erfassten Daten des aktiven Pflegefalls (z. B. Rolle: ${context.roleLabel}, ${context.currentCareGradeLabel}, Regeln der ${fundCfg.displayName}, Ergebnis im Alltags-Check mit ${context.weightedNbaPoints} Punkten, Status im 5-Meilenstein-Pfad „${context.currentMilestoneTitle}“, laufender 25-Tage-Timer oder vorhandene/fehlende Unterlagen in den 5 Fächern).

**Konkreter nächster Schritt:**
Klar umsetzbare Handlungsempfehlung mit Nennung der offiziellen Rechts-/Kassengrundlage (z. B. SGB XI, MD-Begutachtungsrichtlinien, Verfahren der ${fundCfg.displayName}) sowie einem ehrlichen Hinweis auf die kostenlose ${fundCfg.counselingLabel} bei individuellen Rechts-, Medizin- oder Einzelfallfragen.

3. OFFIZIELLE FAKTEN & KASSEN-REGELN AUS CARE_FUND_REGISTRY (Stand 2025/2026):
- Stütze jede Aussage auf offizielle Regelungen (SGB XI, MD-Begutachtungsrichtlinien / NBA, ${fundCfg.displayName}, Bundesgesundheitsministerium) und verifiziere aktuelle Details über die Google-Suche.
- Erfinde niemals Beträge, Adressen oder Fristen.
- Gesicherte Kernwerte & Kassen-Regeln für ${fundCfg.displayName}:
  * NBA-Gewichtung (§ 15 SGB XI): Modul 1 Mobilität (10 %), Modul 2 Kognition ODER Modul 3 Verhaltensweisen/psychische Problemlagen (nur der höhere gewichtete Wert aus Modul 2 oder 3 zählt mit 15 %), Modul 4 Selbstversorgung (40 % – stärkstes Gewicht), Modul 5 Krankheits-/therapiebedingte Anforderungen (20 %), Modul 6 Gestaltung des Alltagslebens (15 %). Schwellenwerte: PG 1 ab 12,5 Pkt., PG 2 ab 27 Pkt., PG 3 ab 47,5 Pkt., PG 4 ab 70 Pkt., PG 5 ab 90 Pkt. Maßgeblich ist der Wochendurchschnitt im Alltag.
  * Versand & Vollmacht (${fundCfg.displayName}): ${fundCfg.onlineUploadHint} ${fundCfg.onlineCodeHint} Postregeln: ${fundCfg.postalPrepRules.join(' ')} ${fundCfg.powerOfAttorneyEmailWarning}
  * Fristen & Widerspruch (${fundCfg.displayName}): 25-Arbeitstage-Frist der Pflegekasse ab Antragseingang (§ 18 Abs. 3b SGB XI). ${fundCfg.objectionRulesHint}
  * Leistungsbeträge (ab 2025): Entlastungsbetrag 131 EUR/Monat ab PG 1 (§ 45b SGB XI; Ansparbeträge aus dem Vorjahr sind bis zum 30.06. des Folgejahres übertragbar). Pflegehilfsmittel zum Verbrauch bis 42 EUR/Monat (§ 40 Abs. 2 SGB XI), Hausnotruf 25,50 EUR/Monat, Wohnumfeldverbesserung bis 4.180 EUR je Maßnahme (§ 40 Abs. 4 SGB XI). Umwandlungsanspruch bis zu 40 % ungenutzter Pflegesachleistungen ab PG 2 (§ 45a Abs. 4 SGB XI; mindert das Pflegegeld anteilig). Pflegegeld (§ 37 SGB XI): PG 2 = 347 EUR, PG 3 = 599 EUR, PG 4 = 800 EUR, PG 5 = 990 EUR. Pflegesachleistungen (§ 36 SGB XI): PG 2 = 796 EUR, PG 3 = 1.497 EUR, PG 4 = 1.859 EUR, PG 5 = 2.299 EUR. Gemeinsamer Jahresbetrag Verhinderungs-/Kurzzeitpflege bis 3.539 EUR/Jahr ab PG 2 (§ 42a SGB XI). Bayerisches Landespflegegeld: 1.000 EUR/Jahr ab PG 2 bei Hauptwohnsitz in Bayern.`;
}

/**
 * Extrahiert und dedupliziert offizielle Web-Quellen aus den Gemini Grounding-Metadaten (groundingChunks).
 */
export function extractGroundingSources(
  groundingChunks?: Array<{
    web?: {
      uri?: string;
      title?: string;
    };
  }>
): GroundingSourceChip[] {
  if (!Array.isArray(groundingChunks)) return [];

  const seenUris = new Set<string>();
  const sources: GroundingSourceChip[] = [];

  for (const chunk of groundingChunks) {
    const uri = chunk?.web?.uri?.trim();
    if (!uri || !/^https?:\/\//i.test(uri) || seenUris.has(uri)) {
      continue;
    }
    seenUris.add(uri);

    let title = chunk?.web?.title?.trim() || '';
    if (!title) {
      try {
        title = new URL(uri).hostname.replace(/^www\./, '');
      } catch {
        title = 'Offizielle Quelle';
      }
    }

    sources.push({ title, uri });
  }

  return sources.slice(0, 6);
}

/**
 * Konvertiert den Client-Nachrichtenverlauf in ein sauberes Multi-Turn-Array für Gemini.
 */
export function buildMultiTurnContents(
  history: AssistantChatTurn[],
  latestQuestion: string
): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  const sanitizedHistory = Array.isArray(history)
    ? history
        .filter(
          (turn) =>
            turn &&
            (turn.role === 'user' || turn.role === 'model') &&
            typeof turn.text === 'string' &&
            turn.text.trim().length > 0
        )
        .slice(-12)
        .map((turn) => ({
          role: turn.role,
          parts: [{ text: turn.text.trim() }],
        }))
    : [];

  return [
    ...sanitizedHistory,
    {
      role: 'user',
      parts: [{ text: latestQuestion.trim() }],
    },
  ];
}

/**
 * Bereitet eine Markdown-Antwort des Assistenten für die Sprachausgabe (window.speechSynthesis) vor.
 */
export function formatAnswerForSpeech(text: string): string {
  return text
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/§/g, 'Paragraph ')
    .replace(/\s+/g, ' ')
    .trim();
}

// ============================================================================
// INTELLIGENTE EREIGNIS-EINGABE (SMART EVENT CAPTURE)
// ============================================================================

export type SmartCaptureFolderNumber = 1 | 2 | 3 | 4 | 5;

export interface SmartCaptureDocumentEntry {
  folderId: SmartCaptureFolderNumber;
  targetFolderKey:
    | 'fach_1_bescheide_gutachten'
    | 'fach_2_antraege_vollmachten'
    | 'fach_3_medizin_alltagshilfen'
    | 'fach_4_rechnungen_budgets'
    | 'fach_5_telefon_email_notizen';
  folderLabel: string;
  title: string;
  date: string;
  summary: string;
  nextStep: string;
}

export interface SmartCaptureNbaNote {
  moduleNumber: 1 | 2 | 3 | 4 | 5 | 6;
  moduleLabel: string;
  area:
    | 'Mobilität'
    | 'Kognition & Verhalten'
    | 'Selbstversorgung'
    | 'Medikamente & Therapie'
    | 'Alltagsleben';
  questionId: string;
  date: string;
  example: string;
  supportType:
    | 'Anleitung / Aufsicht'
    | 'Teilweise Übernahme'
    | 'Vollständige Übernahme'
    | 'Unterstützung & Begleitung';
  timeSpentMinutes: number;
}

export type SmartCaptureAlertType = 'verschlechterung' | 'bescheid' | 'termin';

export interface SmartCaptureCaseAlert {
  type: SmartCaptureAlertType;
  message: string;
}

export interface SmartCaptureStructuredResult {
  documentEntries: SmartCaptureDocumentEntry[];
  nbaNotes: SmartCaptureNbaNote[];
  caseAlert: SmartCaptureCaseAlert | null;
}

export interface SmartCaptureAppliedBatch {
  batchId: string;
  createdAtIso: string;
  rawInputText: string;
  addedDocumentIds: string[];
  addedCallLogIds: string[];
  addedNoteIds: string[];
  previousModuleExamples: Record<string, string>;
  result: SmartCaptureStructuredResult;
}

export function mapFolderNumberToFolderMeta(folderNum: number): {
  folderNumber: SmartCaptureFolderNumber;
  targetFolderKey: SmartCaptureDocumentEntry['targetFolderKey'];
  folderLabel: string;
} {
  switch (folderNum) {
    case 1:
      return {
        folderNumber: 1,
        targetFolderKey: 'fach_1_bescheide_gutachten',
        folderLabel: 'Fach 1: Bescheide & Gutachten',
      };
    case 2:
      return {
        folderNumber: 2,
        targetFolderKey: 'fach_2_antraege_vollmachten',
        folderLabel: 'Fach 2: Anträge & Vollmachten',
      };
    case 4:
      return {
        folderNumber: 4,
        targetFolderKey: 'fach_4_rechnungen_budgets',
        folderLabel: 'Fach 4: Rechnungen, Belege & Budgets',
      };
    case 5:
      return {
        folderNumber: 5,
        targetFolderKey: 'fach_5_telefon_email_notizen',
        folderLabel: 'Fach 5: Telefon- & E-Mail-Notizen',
      };
    case 3:
    default:
      return {
        folderNumber: 3,
        targetFolderKey: 'fach_3_medizin_alltagshilfen',
        folderLabel: 'Fach 3: Medizin & Alltagshilfen',
      };
  }
}

export function mapModuleNumberToNbaMeta(moduleNum: number): {
  moduleNumber: 1 | 2 | 3 | 4 | 5 | 6;
  moduleLabel: string;
  area: SmartCaptureNbaNote['area'];
  questionId: string;
} {
  switch (moduleNum) {
    case 1:
      return {
        moduleNumber: 1,
        moduleLabel: 'NBA Modul 1: Mobilität (10 %)',
        area: 'Mobilität',
        questionId: 'm1_transfer_walking',
      };
    case 2:
      return {
        moduleNumber: 2,
        moduleLabel: 'NBA Modul 2: Kognition & Orientierung (15 %)',
        area: 'Kognition & Verhalten',
        questionId: 'm2_cognition',
      };
    case 3:
      return {
        moduleNumber: 3,
        moduleLabel: 'NBA Modul 3: Verhaltensweisen & Nacht (15 %)',
        area: 'Kognition & Verhalten',
        questionId: 'm3_behavior',
      };
    case 5:
      return {
        moduleNumber: 5,
        moduleLabel: 'NBA Modul 5: Krankheits- & Therapiemaßnahmen (20 %)',
        area: 'Medikamente & Therapie',
        questionId: 'm5_medication_therapy',
      };
    case 6:
      return {
        moduleNumber: 6,
        moduleLabel: 'NBA Modul 6: Alltagsleben & soziale Kontakte (15 %)',
        area: 'Alltagsleben',
        questionId: 'm6_daily_life',
      };
    case 4:
    default:
      return {
        moduleNumber: 4,
        moduleLabel: 'NBA Modul 4: Selbstversorgung (40 %)',
        area: 'Selbstversorgung',
        questionId: 'm4_washing_dressing',
      };
  }
}

/**
 * Entfernt zusätzlich mögliche Versichertennummern-Muster (z. B. A123456789) vor dem API-Versand.
 */
export function sanitizeSmartCaptureInput(
  rawText: string,
  profile?: Pick<
    CareProfile,
    | 'name'
    | 'displayLabel'
    | 'caregiverName'
    | 'birthDate'
    | 'streetAddress'
    | 'postalCodeCity'
    | 'insuranceNumber'
  >
): string {
  const withoutProfilePii = stripPersonalIdentifiers(rawText, profile);
  // Mask typical German statutory health insurance number patterns (1 letter + 9 digits)
  return withoutProfilePii.replace(/\b[A-Z]\d{9}\b/gi, '[VERSICHERTEN-NR-ANONYMISIERT]').trim();
}

/**
 * Normalisiert und validiert die strukturierte JSON-Antwort von Gemini.
 */
export function normalizeSmartCaptureResult(
  rawJson: unknown,
  fallbackDateDe: string = new Date().toLocaleDateString('de-DE')
): SmartCaptureStructuredResult {
  const obj = (rawJson && typeof rawJson === 'object' ? rawJson : {}) as Record<string, unknown>;

  const rawDocs = Array.isArray(obj.documentEntries) ? obj.documentEntries : [];
  const documentEntries: SmartCaptureDocumentEntry[] = rawDocs
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const num = Number(item.folderId);
      const folderMeta = mapFolderNumberToFolderMeta(Number.isFinite(num) ? num : 3);
      const title = typeof item.title === 'string' && item.title.trim() ? item.title.trim() : 'Ereignis-Vermerk';
      const date =
        typeof item.date === 'string' && item.date.trim() ? item.date.trim() : fallbackDateDe;
      const summary =
        typeof item.summary === 'string' && item.summary.trim()
          ? item.summary.trim()
          : title;
      const nextStep =
        typeof item.nextStep === 'string' && item.nextStep.trim()
          ? item.nextStep.trim()
          : 'Im entsprechenden Fach für den weiteren Verlauf bereithalten.';

      return {
        folderId: folderMeta.folderNumber,
        targetFolderKey: folderMeta.targetFolderKey,
        folderLabel: folderMeta.folderLabel,
        title,
        date,
        summary,
        nextStep,
      };
    });

  const rawNotes = Array.isArray(obj.nbaNotes) ? obj.nbaNotes : [];
  const validSupportTypes = [
    'Anleitung / Aufsicht',
    'Teilweise Übernahme',
    'Vollständige Übernahme',
    'Unterstützung & Begleitung',
  ] as const;

  const nbaNotes: SmartCaptureNbaNote[] = rawNotes
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const modNum = Number(item.moduleNumber);
      const nbaMeta = mapModuleNumberToNbaMeta(Number.isFinite(modNum) ? modNum : 4);
      const date =
        typeof item.date === 'string' && item.date.trim() ? item.date.trim() : fallbackDateDe;
      const example =
        typeof item.example === 'string' && item.example.trim()
          ? item.example.trim()
          : 'Neues Alltagsbeispiel für die Begutachtung';
      const rawSupport = typeof item.supportType === 'string' ? item.supportType.trim() : '';
      const supportType = (validSupportTypes as readonly string[]).includes(rawSupport)
        ? (rawSupport as SmartCaptureNbaNote['supportType'])
        : 'Teilweise Übernahme';
      const rawMinutes = Number(item.timeSpentMinutes);
      const timeSpentMinutes =
        Number.isFinite(rawMinutes) && rawMinutes > 0 ? Math.min(240, Math.round(rawMinutes)) : 20;

      return {
        moduleNumber: nbaMeta.moduleNumber,
        moduleLabel: nbaMeta.moduleLabel,
        area: nbaMeta.area,
        questionId: nbaMeta.questionId,
        date,
        example,
        supportType,
        timeSpentMinutes,
      };
    });

  let caseAlert: SmartCaptureCaseAlert | null = null;
  if (obj.caseAlert && typeof obj.caseAlert === 'object') {
    const alertObj = obj.caseAlert as Record<string, unknown>;
    const rawType = typeof alertObj.type === 'string' ? alertObj.type.trim().toLowerCase() : '';
    const rawMsg = typeof alertObj.message === 'string' ? alertObj.message.trim() : '';
    if (
      (rawType === 'verschlechterung' || rawType === 'bescheid' || rawType === 'termin') &&
      rawMsg.length > 0
    ) {
      caseAlert = {
        type: rawType,
        message: rawMsg,
      };
    }
  }

  return {
    documentEntries,
    nbaNotes,
    caseAlert,
  };
}

/**
 * Baut die System-Instruction für die strukturierte Gemini-Ereignis-Analyse.
 */
export function buildSmartCaptureSystemInstruction(
  context: Pick<
    SanitizedAssistantContext,
    'kassenName' | 'kassenShortName' | 'assessorBody' | 'currentCareGradeLabel' | 'roleLabel'
  >,
  todayDe: string = new Date().toLocaleDateString('de-DE')
): string {
  return `Du bist ein präziser, strukturierender Dokumentations-Assistent für pflegende Angehörige und Pflegebedürftige in Bayern (aktive Pflegekasse: ${context.kassenName}, Gutachter: ${context.assessorBody}, aktueller Stand: ${context.currentCareGradeLabel}, Rolle: ${context.roleLabel}, heutiges Datum: ${todayDe}).

Analysiere die freie Ereignis-Schilderung des Nutzers und extrahiere daraus strukturierte Einträge im vorgegebenen JSON-Schema:

1. documentEntries (Zuordnung zu den 5 Dokumenten-Fächern):
   - folderId = 1 (Fach 1: Bescheide & Gutachten): Pflegegrad-Bescheid, MD-Gutachten, Ablehnungsbescheid, Widerspruchsbescheid.
   - folderId = 2 (Fach 2: Anträge & Vollmachten): Vorsorgevollmacht, Betreuungsurkunde, Höherstufungsantrag, Widerspruchsschreiben, Antrag auf Wohnumfeldverbesserung.
   - folderId = 3 (Fach 3: Medizin & Alltagshilfen): Neue Medikamente, Änderung im Medikationsplan, Sturz-/Krankenhaus-/Arztbericht, Entlassbrief, Verordnung von Hilfsmitteln (Rollator, Pflegebett).
   - folderId = 4 (Fach 4: Rechnungen, Belege & Budgets): Rechnungen, Quittungen für den 131-EUR-Entlastungsbetrag, Kostenvoranschlag für Badumbau (bis 4.180 EUR), Pflegehilfsmittel-Belege.
   - folderId = 5 (Fach 5: Telefon- & E-Mail-Notizen): Jeder Anruf, jedes Telefonat, jede E-Mail oder Nachricht von/mit der ${context.kassenName}, dem ${context.assessorBody}, Ärzten oder Pflegediensten.
   Formuliere title, date (Standard: "${todayDe}", falls im Text genannt entsprechend anpassen), summary (knappe sachliche Zusammenfassung) und nextStep (konkreter ruhiger nächster Schritt).

2. nbaNotes (Einträge für den 1-seitigen Gutachter-Spickzettel & das 10–14-Tage-Pflegetagebuch):
   Wenn der Text eine Beobachtung zum Pflegealltag, einen Sturz, Schwindel, Verwirrtheit, nächtliche Unruhe, Hilfe beim Waschen/Ankleiden/Essen oder neue Medikamentengabe/Therapie beschreibt, ordne dies dem passenden NBA-Modul (1 bis 6) zu:
   - moduleNumber = 1: Mobilität (Aufstehen, Gehen, Sturzgefahr, Treppensteigen)
   - moduleNumber = 2: Kognitive und kommunikative Fähigkeiten (Orientierung, Vergessen, Gefahren erkennen)
   - moduleNumber = 3: Verhaltensweisen und psychische Problemlagen (Nächtliche Unruhe, Ängste, Abwehr von Pflege)
   - moduleNumber = 4: Selbstversorgung (Waschen, Duschen, Ankleiden, Toilettengang, Inkontinenz, Essen & Trinken – 40 % Hauptgewicht)
   - moduleNumber = 5: Krankheits- und therapiebedingte Anforderungen (Medikamente richten/geben, Tropfen, Injektionen, Verbandswechsel, Arzt-/Therapiebegleitung)
   - moduleNumber = 6: Gestaltung des Alltagslebens und sozialer Kontakte (Tagesstruktur, Rückzug, Vereinsamung)
   Formuliere ein konkretes, gutachtertaugliches Alltagsbeispiel (example) für den Wochendurchschnitt.

3. caseAlert (Optionaler Hinweis bei kritischen Ereignissen):
   - type = "verschlechterung": bei Sturz, Krankenhausaufenthalt, neuen starken Einschränkungen oder höherem Hilfebedarf (z. B. "Das deutet auf einen höheren Hilfebedarf hin – soll das Zuhause-Paket oder die Höherstufung geprüft werden?").
   - type = "bescheid": wenn ein Bescheid oder Gutachten der ${context.kassenShortName} eingetroffen ist (Hinweis auf Prüfung der Modulwerte und die 1-Monats-Widerspruchsfrist).
   - type = "termin": wenn ein Hausbesuch/Begutachtungstermin des ${context.assessorBody} angekündigt wurde (Hinweis auf Bereitlegen von Spickzettel, Medikamentenplan und Begleitperson).
   Wenn kein solches Ereignis vorliegt, lasse caseAlert leer bzw. setze keine Warnung.`;
}

/**
 * Speichert das strukturierte Smart-Capture-Ergebnis automatisch im aktiven Pflegefall (CareProfile / CareCase)
 * und gibt zusätzlich ein SmartCaptureAppliedBatch-Objekt zurück, mit dem die Speicherung per 1-Klick
 * rückgängig gemacht werden kann.
 */
export function applySmartCaptureToCase(
  profile: CareProfile,
  result: SmartCaptureStructuredResult,
  rawInputText: string = '',
  nowTimestamp: number = Date.now()
): {
  updatedProfile: CareProfile;
  appliedBatch: SmartCaptureAppliedBatch;
} {
  const addedDocumentIds: string[] = [];
  const addedCallLogIds: string[] = [];
  const addedNoteIds: string[] = [];
  const previousModuleExamples: Record<string, string> = { ...profile.moduleExamples };

  const newDocuments = [...profile.documents];
  const newCallLogs = [...profile.callLogs];
  const newNotes = [...profile.notes];
  const newModuleExamples: Record<string, string> = { ...profile.moduleExamples };

  result.documentEntries.forEach((entry, idx) => {
    const docId = `doc-smart-${nowTimestamp}-${idx}`;
    addedDocumentIds.push(docId);

    newDocuments.unshift({
      id: docId,
      folderId: entry.targetFolderKey,
      title: entry.title,
      status: 'vorhanden',
      updatedAt: entry.date,
      hint: `${entry.summary}${entry.nextStep ? ` · Nächster Schritt: ${entry.nextStep}` : ''}`,
      requiredFor: ['begutachtung', 'alltag'],
    });

    if (entry.folderId === 5) {
      const callId = `call-smart-${nowTimestamp}-${idx}`;
      addedCallLogIds.push(callId);
      newCallLogs.unshift({
        id: callId,
        date: entry.date,
        contactPartner: entry.title,
        channel: 'Telefonat',
        keyTakeaway: entry.summary,
        nextStepDeadline: entry.nextStep || 'Im Auge behalten',
      });
    }
  });

  result.nbaNotes.forEach((note, idx) => {
    const noteId = `note-smart-${nowTimestamp}-${idx}`;
    addedNoteIds.push(noteId);

    newNotes.unshift({
      id: noteId,
      date: note.date,
      timeOfDay: 'Alltags-Ereignis',
      area: note.area,
      supportType: note.supportType,
      helperPerson: profile.caregiverName || '[Bezugsperson / Angehörige(r)]',
      title: `${note.moduleLabel.replace(/\s*\(\d+\s*%\)/, '')} · Ereignis`,
      description: note.example,
      timeSpentMinutes: note.timeSpentMinutes,
    });

    const existingExample = newModuleExamples[note.questionId]?.trim() || '';
    const formattedAddition = `[${note.date}] ${note.example}`;
    newModuleExamples[note.questionId] = existingExample
      ? `${existingExample} | ${formattedAddition}`
      : formattedAddition;
  });

  const updatedProfile: CareProfile = {
    ...profile,
    documents: newDocuments,
    callLogs: newCallLogs,
    notes: newNotes,
    moduleExamples: newModuleExamples,
  };

  const appliedBatch: SmartCaptureAppliedBatch = {
    batchId: `batch-${nowTimestamp}`,
    createdAtIso: new Date(nowTimestamp).toISOString(),
    rawInputText,
    addedDocumentIds,
    addedCallLogIds,
    addedNoteIds,
    previousModuleExamples,
    result,
  };

  return {
    updatedProfile,
    appliedBatch,
  };
}

/**
 * Macht eine zuvor per applySmartCaptureToCase gespeicherte Ereignis-Erfassung mit 1 Klick rückgängig.
 */
export function undoSmartCaptureBatch(
  profile: CareProfile,
  batch: SmartCaptureAppliedBatch
): CareProfile {
  const docIdSet = new Set(batch.addedDocumentIds);
  const callIdSet = new Set(batch.addedCallLogIds);
  const noteIdSet = new Set(batch.addedNoteIds);

  return {
    ...profile,
    documents: profile.documents.filter((d) => !docIdSet.has(d.id)),
    callLogs: profile.callLogs.filter((c) => !callIdSet.has(c.id)),
    notes: profile.notes.filter((n) => !noteIdSet.has(n.id)),
    moduleExamples: { ...batch.previousModuleExamples },
  };
}

