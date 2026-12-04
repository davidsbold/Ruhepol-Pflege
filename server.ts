import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================================================
// SERVER-SIDE TYPES & PURE HELPERS (Self-contained for Node 22 native execution)
// ============================================================================

type CareFundId = 'barmer' | 'aok_bayern' | 'tk' | 'dak' | 'privat_medicproof';

interface AssistantChatTurn {
  role: 'user' | 'model';
  text: string;
}

interface GroundingSourceChip {
  title: string;
  uri: string;
}

interface SanitizedAssistantContext {
  caseId: string;
  role: 'caregiver' | 'self';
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

interface ServerFundRuleSummary {
  displayName: string;
  shortName: string;
  editionBadge: string;
  assessorBody: string;
  portalName: string;
  counselingLabel: string;
  onlineUploadHint: string;
  onlineCodeHint: string;
  postalPrepRules: string[];
  powerOfAttorneyEmailWarning: string;
  objectionRulesHint: string;
}

const SERVER_FUND_RULES: Record<CareFundId, ServerFundRuleSummary> = {
  barmer: {
    displayName: 'BARMER Pflegekasse',
    shortName: 'BARMER',
    editionBadge: 'Ausgabe Bayern · BARMER-Begleitung',
    assessorBody: 'Medizinischer Dienst (MD)',
    portalName: 'Meine BARMER (App / Web)',
    counselingLabel: 'Pflegeberatung der BARMER (§ 7a SGB XI) oder Pflegestützpunkt in Bayern',
    onlineUploadHint:
      'Direkt-Upload von Antrag, Vollmacht und Befunden über „Meine BARMER“ (Postfach / Dokumenten-Upload) mit Eingangsbestätigung.',
    onlineCodeHint:
      'Nach telefonischer Antragstellung sendet die BARMER häufig ein Formular mit Online-Code zur direkten Eingabe auf barmer.de.',
    postalPrepRules: [
      'Originale niemals aus der Hand geben – nur gut lesbare Kopien versenden.',
      'Keine Büroklammern, Heftklammern oder Trennblätter verwenden (automatisierte Scannstraße der BARMER).',
      'Auf jede Seite oben rechts gut sichtbar die BARMER-Versichertennummer schreiben.',
    ],
    powerOfAttorneyEmailWarning:
      'Wichtig bei der BARMER: Eine Vorsorgevollmacht wird aus Datenschutzgründen nicht per einfacher E-Mail akzeptiert – bitte über den Dokumenten-Upload in „Meine BARMER“ oder per Post einreichen.',
    objectionRulesHint:
      'Widerspruchsfrist: 1 Monat nach Bekanntgabe des Bescheids. Ein Widerspruch per einfacher E-Mail ist rechtlich unwirksam – er muss schriftlich mit eigenhändiger Unterschrift per Post oder über das authentifizierte Postfach in „Meine BARMER“ erfolgen.',
  },
  aok_bayern: {
    displayName: 'AOK Bayern – Die Gesundheitskasse',
    shortName: 'AOK Bayern',
    editionBadge: 'Ausgabe Bayern · AOK Bayern',
    assessorBody: 'Medizinischer Dienst (MD) Bayern',
    portalName: 'Meine AOK (Online-Portal / App)',
    counselingLabel: 'AOK-Pflegeberatung (§ 7a SGB XI) oder örtlicher Pflegestützpunkt in Bayern',
    onlineUploadHint: 'Dokumenten-Einreichung über das Online-Portal „Meine AOK“.',
    onlineCodeHint: 'Online-Pflegeantrag direkt über „Meine AOK“ möglich.',
    postalPrepRules: [
      'Nur Kopien versenden, Originale für den MD-Hausbesuch im Ordner behalten.',
      'Versichertennummer auf allen Belegen vermerken.',
    ],
    powerOfAttorneyEmailWarning:
      'Vorsorgevollmacht bitte über „Meine AOK“ hochladen oder als Kopie per Post an die AOK Bayern senden.',
    objectionRulesHint:
      'Widerspruchsfrist: 1 Monat nach Bekanntgabe. Schriftlich mit Unterschrift per Post oder über „Meine AOK“.',
  },
  tk: {
    displayName: 'Techniker Krankenkasse (TK-Pflegeversicherung)',
    shortName: 'TK',
    editionBadge: 'Ausgabe Bayern · TK-Begleitung',
    assessorBody: 'Medizinischer Dienst (MD)',
    portalName: 'Meine TK (App / Web)',
    counselingLabel: 'TK-Pflegeberatung (§ 7a SGB XI) oder Pflegestützpunkt in Bayern',
    onlineUploadHint: 'Schneller Nachrichten- und Dokumenten-Upload über „Meine TK“.',
    onlineCodeHint: 'Online-Antrag direkt in „Meine TK“ verfügbar.',
    postalPrepRules: [
      'Nur Kopien ohne Heftklammern einreichen.',
      'TK-Versichertennummer auf jedem Blatt angeben.',
    ],
    powerOfAttorneyEmailWarning:
      'Vollmachten bitte über „Meine TK“ hochladen oder postalisch einreichen.',
    objectionRulesHint:
      'Widerspruchsfrist: 1 Monat nach Bekanntgabe. Schriftlich mit Unterschrift oder über „Meine TK“.',
  },
  dak: {
    displayName: 'DAK-Gesundheit Pflegekasse',
    shortName: 'DAK',
    editionBadge: 'Ausgabe Bayern · DAK-Begleitung',
    assessorBody: 'Medizinischer Dienst (MD)',
    portalName: 'Meine DAK (App / Web)',
    counselingLabel: 'DAK-Pflegeberatung (§ 7a SGB XI) oder Pflegestützpunkt in Bayern',
    onlineUploadHint: 'Dokumenten-Upload über die „DAK App“ bzw. „Meine DAK“.',
    onlineCodeHint: 'Digitaler Pflegeantrag im Portal „Meine DAK“.',
    postalPrepRules: [
      'Nur Kopien versenden und Versichertennummer oben rechts notieren.',
    ],
    powerOfAttorneyEmailWarning:
      'Vollmacht bitte über „Meine DAK“ oder per Post einreichen.',
    objectionRulesHint:
      'Widerspruchsfrist: 1 Monat nach Bekanntgabe. Schriftlich mit Unterschrift oder über „Meine DAK“.',
  },
  privat_medicproof: {
    displayName: 'Private Pflegeversicherung (PKV / Beihilfe)',
    shortName: 'Privat / PKV',
    editionBadge: 'Ausgabe Bayern · PKV / MEDICPROOF',
    assessorBody: 'MEDICPROOF (Gutachterdienst der PKV)',
    portalName: 'Leistungs-App / Kundenportal Ihrer PKV',
    counselingLabel: 'COMPASS Private Pflegeberatung (§ 7a SGB XI)',
    onlineUploadHint: 'Einreichung über die Leistungs-App Ihrer privaten Kranken-/Pflegeversicherung.',
    onlineCodeHint: 'Formloser Antrag an Ihr PKV-Unternehmen bzw. die Beihilfestelle.',
    postalPrepRules: [
      'Nur Kopien einreichen; Versicherungsnummer auf allen Unterlagen vermerken.',
    ],
    powerOfAttorneyEmailWarning:
      'Vorsorgevollmacht als Kopie beim PKV-Versicherer und bei der Beihilfestelle hinterlegen.',
    objectionRulesHint:
      'Einwendungen gegen das MEDICPROOF-Gutachten schriftlich beim privaten Pflegeversicherer einreichen.',
  },
};

const FORBIDDEN_THERAPY_FIREWALL_KEYS = [
  'caregiverTherapy',
  'phq9Score',
  'stressScore',
  'personalEmergencyPlan',
  'completedLessonIds',
  'activationCode',
  'checkIns',
  'safetyGateStatus',
  'lessonJournalEntries',
] as const;

function verifyAiContextFirewall(payload: unknown): boolean {
  if (!payload || typeof payload !== 'object') return true;
  const serialized = JSON.stringify(payload);
  for (const forbiddenKey of FORBIDDEN_THERAPY_FIREWALL_KEYS) {
    if (serialized.includes(`"${forbiddenKey}"`)) {
      return false;
    }
  }
  return true;
}

function enforceAiContextFirewall<T extends object>(contextObj: T): T {
  const clone = { ...(contextObj as Record<string, unknown>) };
  for (const forbiddenKey of FORBIDDEN_THERAPY_FIREWALL_KEYS) {
    if (forbiddenKey in clone) {
      delete clone[forbiddenKey];
    }
  }
  return clone as T;
}

function formatAssistantContextBlock(context: SanitizedAssistantContext): string {
  const availableDocsText =
    Array.isArray(context.availableDocuments) && context.availableDocuments.length > 0
      ? context.availableDocuments.join('; ')
      : 'Noch keine Dokumente als vorhanden markiert';

  const missingDocsText =
    Array.isArray(context.missingOrInProgressDocuments) &&
    context.missingOrInProgressDocuments.length > 0
      ? context.missingOrInProgressDocuments.join('; ')
      : 'Alle Standard-Nachweise sind als vorhanden markiert';

  return [
    `Rolle: ${context.roleLabel}`,
    `Pflegekasse: ${context.kassenName} (Gutachter: ${context.assessorBody}, Online-Portal: ${context.portalName})`,
    `Aktueller Pflegegrad: ${context.currentCareGradeLabel} (${context.worseningStatusLabel})`,
    `Status im 5-Meilenstein-Pfad: Aktuell bei Meilenstein ${context.currentMilestoneId} von 5 (${context.currentMilestoneTitle}) | Gesamt: ${(context.milestoneOverview || []).join(' · ')}`,
    `Ergebnisse aus dem Alltags-Check (NBA): ca. ${context.weightedNbaPoints} gewichtete Punkte -> Orientierungs-Tendenz Pflegegrad ${context.estimatedCareGrade} (${(context.nbaModuleSummaries || []).join(' | ')})`,
    `Laufender 25-Arbeitstage-Timer (§ 18 SGB XI): ${
      context.hasSubmissionDate
        ? `Aktiv (${context.elapsedWorkdays25} Arbeitstage verstrichen, noch ${context.remainingWorkdays25} Arbeitstage bis ${context.deadlineDateFormatted}, Versandweg: ${context.submissionChannel}, Bescheid-Status: ${context.outcomeStatus})`
        : 'Noch kein Absendedatum eingetragen'
    }`,
    `Übersicht der 5 Dokumenten-Fächer: ${(context.folderDocumentSummaries || []).join(' | ')}`,
    `Vorhandene Dokumente: ${availableDocsText}`,
    `Fehlende / offene Dokumente: ${missingDocsText}`,
    `Einträge im 10–14-Tage-Pflegetagebuch: ${context.diaryEntriesCount}`,
    `Zuhause-Bleiben-Paket (Bayern): ${context.selectedRecurringMonthlyTotalEur} EUR/Monat gewählt (Umwandlungsanspruch: ${context.conversionPercent} %)`,
  ].join('\n- ');
}

function buildAssistantSystemInstruction(context: SanitizedAssistantContext): string {
  const fundCfg = SERVER_FUND_RULES[context.careFundId] || SERVER_FUND_RULES.barmer;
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

function buildMultiTurnContents(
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

function extractGroundingSources(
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

function buildSmartCaptureSystemInstruction(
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

function mapFolderNumberToFolderMeta(folderNum: number) {
  switch (folderNum) {
    case 1:
      return {
        folderNumber: 1 as const,
        targetFolderKey: 'fach_1_bescheide_gutachten' as const,
        folderLabel: 'Fach 1: Bescheide & Gutachten',
      };
    case 2:
      return {
        folderNumber: 2 as const,
        targetFolderKey: 'fach_2_antraege_vollmachten' as const,
        folderLabel: 'Fach 2: Anträge & Vollmachten',
      };
    case 4:
      return {
        folderNumber: 4 as const,
        targetFolderKey: 'fach_4_rechnungen_budgets' as const,
        folderLabel: 'Fach 4: Rechnungen, Belege & Budgets',
      };
    case 5:
      return {
        folderNumber: 5 as const,
        targetFolderKey: 'fach_5_telefon_email_notizen' as const,
        folderLabel: 'Fach 5: Telefon- & E-Mail-Notizen',
      };
    case 3:
    default:
      return {
        folderNumber: 3 as const,
        targetFolderKey: 'fach_3_medizin_alltagshilfen' as const,
        folderLabel: 'Fach 3: Medizin & Alltagshilfen',
      };
  }
}

function mapModuleNumberToNbaMeta(moduleNum: number) {
  switch (moduleNum) {
    case 1:
      return {
        moduleNumber: 1 as const,
        moduleLabel: 'NBA Modul 1: Mobilität (10 %)',
        area: 'Mobilität' as const,
        questionId: 'm1_transfer_walking',
      };
    case 2:
      return {
        moduleNumber: 2 as const,
        moduleLabel: 'NBA Modul 2: Kognition & Orientierung (15 %)',
        area: 'Kognition & Verhalten' as const,
        questionId: 'm2_cognition',
      };
    case 3:
      return {
        moduleNumber: 3 as const,
        moduleLabel: 'NBA Modul 3: Verhaltensweisen & Nacht (15 %)',
        area: 'Kognition & Verhalten' as const,
        questionId: 'm3_behavior',
      };
    case 5:
      return {
        moduleNumber: 5 as const,
        moduleLabel: 'NBA Modul 5: Krankheits- & Therapiemaßnahmen (20 %)',
        area: 'Medikamente & Therapie' as const,
        questionId: 'm5_medication_therapy',
      };
    case 6:
      return {
        moduleNumber: 6 as const,
        moduleLabel: 'NBA Modul 6: Alltagsleben & soziale Kontakte (15 %)',
        area: 'Alltagsleben' as const,
        questionId: 'm6_daily_life',
      };
    case 4:
    default:
      return {
        moduleNumber: 4 as const,
        moduleLabel: 'NBA Modul 4: Selbstversorgung (40 %)',
        area: 'Selbstversorgung' as const,
        questionId: 'm4_washing_dressing',
      };
  }
}

function normalizeSmartCaptureResult(
  rawJson: unknown,
  fallbackDateDe: string = new Date().toLocaleDateString('de-DE')
) {
  const obj = (rawJson && typeof rawJson === 'object' ? rawJson : {}) as Record<string, unknown>;

  const rawDocs = Array.isArray(obj.documentEntries) ? obj.documentEntries : [];
  const documentEntries = rawDocs
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const num = Number(item.folderId);
      const folderMeta = mapFolderNumberToFolderMeta(Number.isFinite(num) ? num : 3);
      const title =
        typeof item.title === 'string' && item.title.trim() ? item.title.trim() : 'Ereignis-Vermerk';
      const date =
        typeof item.date === 'string' && item.date.trim() ? item.date.trim() : fallbackDateDe;
      const summary =
        typeof item.summary === 'string' && item.summary.trim() ? item.summary.trim() : title;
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

  const nbaNotes = rawNotes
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
        ? (rawSupport as (typeof validSupportTypes)[number])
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

  let caseAlert: { type: 'verschlechterung' | 'bescheid' | 'termin'; message: string } | null = null;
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

function getGenAIClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '512kb' }));

  app.post('/api/assistant/ask', async (req, res) => {
    try {
      const { question, history, context, isMedicalDeviceZone } = req.body as {
        question?: string;
        history?: AssistantChatTurn[];
        context?: SanitizedAssistantContext;
        isMedicalDeviceZone?: boolean;
      };

      if (isMedicalDeviceZone) {
        res.status(403).json({
          error:
            'Regulatorische KI-Firewall (DiGA/MDR): Im Bereich „Selbstfürsorge“ sind Aufrufe an generative KI-Dienste gesperrt.',
        });
        return;
      }

      const trimmedQuestion = typeof question === 'string' ? question.trim() : '';
      if (!trimmedQuestion) {
        res.status(400).json({
          error: 'Bitte geben Sie eine Frage ein oder nutzen Sie die Spracheingabe.',
        });
        return;
      }

      if (!context || typeof context !== 'object') {
        res.status(400).json({
          error: 'Fehlender Profil-Kontext für den Pflege-Assistenten.',
        });
        return;
      }

      if (!verifyAiContextFirewall(context)) {
        res.status(403).json({
          error:
            'Regulatorische KI-Firewall (DiGA/MDR): Der Kontext enthält gesperrte Felder aus caregiverTherapy.',
        });
        return;
      }

      const safeContext = enforceAiContextFirewall(context);
      const systemInstruction = buildAssistantSystemInstruction(safeContext);
      const contents = buildMultiTurnContents(Array.isArray(history) ? history : [], trimmedQuestion);
      const ai = getGenAIClient();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction,
          tools: [{ googleSearch: {} }],
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const answerText = (response.text ?? '').trim();
      if (!answerText) {
        res.status(502).json({
          error: 'Der Pflege-Assistent konnte keine Antwort generieren. Bitte versuchen Sie es erneut.',
        });
        return;
      }

      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks as
        | Array<{ web?: { uri?: string; title?: string } }>
        | undefined;
      const sources = extractGroundingSources(groundingChunks);

      res.json({
        answer: answerText,
        sources,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unbekannter Fehler bei der Anfrage an den Pflege-Assistenten.';
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      res.status(status).json({
        error: message,
      });
    }
  });

  app.post('/api/events/capture', async (req, res) => {
    try {
      const { rawText, context, isMedicalDeviceZone } = req.body as {
        rawText?: string;
        context?: SanitizedAssistantContext;
        isMedicalDeviceZone?: boolean;
      };

      if (isMedicalDeviceZone) {
        res.status(403).json({
          error:
            'Regulatorische KI-Firewall (DiGA/MDR): Im Bereich „Selbstfürsorge“ sind Aufrufe an generative KI-Dienste gesperrt.',
        });
        return;
      }

      const trimmedText = typeof rawText === 'string' ? rawText.trim() : '';
      if (!trimmedText) {
        res.status(400).json({
          error: 'Bitte geben Sie ein Ereignis ein oder nutzen Sie die Spracheingabe.',
        });
        return;
      }

      if (!context || typeof context !== 'object') {
        res.status(400).json({
          error: 'Fehlender Fall-Kontext für die Ereignis-Analyse.',
        });
        return;
      }

      if (!verifyAiContextFirewall(context)) {
        res.status(403).json({
          error:
            'Regulatorische KI-Firewall (DiGA/MDR): Der Kontext enthält gesperrte Felder aus caregiverTherapy.',
        });
        return;
      }

      const safeContext = enforceAiContextFirewall(context);
      const todayDe = new Date().toLocaleDateString('de-DE');
      const systemInstruction = buildSmartCaptureSystemInstruction(safeContext, todayDe);
      const ai = getGenAIClient();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: trimmedText,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              documentEntries: {
                type: Type.ARRAY,
                description:
                  'Einträge für die 5 Dokumenten-Fächer (1=Bescheide & Gutachten, 2=Anträge & Vollmachten, 3=Medizin & Alltagshilfen, 4=Rechnungen/Belege, 5=Telefon- & E-Mail-Notizen).',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    folderId: {
                      type: Type.INTEGER,
                      description: 'Nummer des Ziel-Fachs von 1 bis 5.',
                    },
                    title: {
                      type: Type.STRING,
                      description: 'Kurzer, präziser Titel des Dokuments, Bescheids, Anrufs oder Befunds.',
                    },
                    date: {
                      type: Type.STRING,
                      description: 'Datum im Format TT.MM.JJJJ.',
                    },
                    summary: {
                      type: Type.STRING,
                      description: 'Sachliche Zusammenfassung in einem klaren Satz.',
                    },
                    nextStep: {
                      type: Type.STRING,
                      description: 'Konkreter nächster Schritt oder Frist.',
                    },
                  },
                  required: ['folderId', 'title', 'date', 'summary', 'nextStep'],
                },
              },
              nbaNotes: {
                type: Type.ARRAY,
                description:
                  'Alltagsbeispiele für den 1-seitigen Gutachter-Spickzettel und das 10-14-Tage-Pflegetagebuch, zugeordnet zu den NBA-Modulen 1 bis 6.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    moduleNumber: {
                      type: Type.INTEGER,
                      description:
                        'NBA-Modulnummer (1=Mobilität, 2=Kognition, 3=Verhalten/Nacht, 4=Selbstversorgung, 5=Krankheit/Therapie/Medikamente, 6=Alltagsleben).',
                    },
                    date: {
                      type: Type.STRING,
                      description: 'Datum im Format TT.MM.JJJJ.',
                    },
                    example: {
                      type: Type.STRING,
                      description: 'Konkretes Alltagsbeispiel für die Begutachtung.',
                    },
                    supportType: {
                      type: Type.STRING,
                      description:
                        'Art der Hilfeleistung: "Anleitung / Aufsicht", "Teilweise Übernahme", "Vollständige Übernahme" oder "Unterstützung & Begleitung".',
                    },
                    timeSpentMinutes: {
                      type: Type.INTEGER,
                      description: 'Geschätzter Zeitaufwand in Minuten (5 bis 180).',
                    },
                  },
                  required: ['moduleNumber', 'date', 'example'],
                },
              },
              caseAlert: {
                type: Type.OBJECT,
                description:
                  'Optionaler ruhiger Hinweis bei kritischem Ereignis ("verschlechterung", "bescheid", "termin" oder "none").',
                properties: {
                  type: {
                    type: Type.STRING,
                    description: 'Einer der Werte: "verschlechterung", "bescheid", "termin" oder "none".',
                  },
                  message: {
                    type: Type.STRING,
                    description:
                      'Kurze, ruhige Empfehlung (z. B. "Das deutet auf einen höheren Hilfebedarf hin – soll das Zuhause-Paket geprüft werden?"). Leer lassen, wenn type="none".',
                  },
                },
                required: ['type', 'message'],
              },
            },
            required: ['documentEntries', 'nbaNotes'],
          },
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const rawJsonText = (response.text ?? '').trim();
      if (!rawJsonText) {
        res.status(502).json({
          error: 'Die Ereignis-Analyse konnte kein strukturiertes Ergebnis erzeugen. Bitte versuchen Sie es erneut.',
        });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawJsonText);
      } catch {
        res.status(502).json({
          error: 'Antwort der Ereignis-Analyse war kein gültiges JSON. Bitte erneut versuchen.',
        });
        return;
      }

      const normalized = normalizeSmartCaptureResult(parsed, todayDe);
      res.json({
        result: normalized,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unbekannter Fehler bei der automatischen Ereignis-Einsortierung.';
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      res.status(status).json({
        error: message,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
