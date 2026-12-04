/**
 * ZENTRALE KI-SCHNITTSTELLE (Vorbereitung auf Antigravity & Supabase Edge Functions)
 * ----------------------------------------------------------------------------
 * Kapselt alle Aufrufe an den Gemini-Gesprächspartner (`sendCareChatMessage`)
 * sowie die automatische Ereignis-Einsortierung (`parseAndSortCareEvent`)
 * an einer einzigen zentralen Stelle.
 *
 * Erzwingt vor jedem Aufruf zentral:
 * 1. Strikte Regulatorische KI-Firewall (`if (isMedicalDeviceZone) throw new Error(...)`
 *    sowie Bereinigung & Verifikation über `enforceAiContextFirewall` / `verifyAiContextFirewall`),
 *    damit DiGA-Therapiedaten (`account.caregiverTherapy`) technisch niemals mit
 *    generativer KI in Berührung kommen.
 * 2. Vollständige Datenschutz-Anonymisierung (Entfernen von Klarnamen, Adressen,
 *    Geburtsdaten, Versichertennummern, Telefonnummern und E-Mail-Adressen).
 * 3. Kontingent-schonendes Standard-Modell (`gemini-2.5-flash`), Begrenzung des
 *    Chat-Verlaufs auf die letzten 6 Nachrichten sowie einmaliger, stiller Retry
 *    nach 2 Sekunden bei HTTP 429 / RESOURCE_EXHAUSTED.
 * 4. Saubere Fehler-Klassifizierung ohne rohes JSON oder englische Fehlermeldungen.
 */

import {
  CareProfile,
  UserRole,
  verifyAiContextFirewall,
} from '../utils/careLogic';
import {
  AssistantChatTurn,
  AssistantMessage,
  GroundingSourceChip,
  MilestoneStepSummary,
  SanitizedAssistantContext,
  SmartCaptureStructuredResult,
  buildAssistantSystemInstruction,
  buildSanitizedAssistantContext,
  enforceAiContextFirewall,
  sanitizeSmartCaptureInput,
  stripPersonalIdentifiers,
} from '../utils/assistantLogic';

export { buildAssistantSystemInstruction };

export const DEFAULT_CARE_GEMINI_MODEL = 'gemini-2.5-flash';
export const MAX_CHAT_HISTORY_MESSAGES = 6;
export const DEFAULT_QUOTA_RETRY_DELAY_MS = 2000;

export const RUHEPOL_PFLEGE_ASSISTANT_IDENTITY =
  'Begleiter innerhalb von „Ruhepol Pflege“ (Pflege ordnen. Kraft behalten.) – Ruhepol Pflege ist ein unabhängiger Begleiter, ausgerichtet auf Ihre Kasse.';

export const MEDICAL_DEVICE_FIREWALL_ERROR_MESSAGE =
  'Regulatorische KI-Firewall (DiGA/MDR): Im Bereich „Selbstfürsorge“ (Medical Device Zone) sind Aufrufe an generative KI-Dienste technisch gesperrt.';

export const QUOTA_EXHAUSTED_TITLE = 'Kurze Verschnaufpause nötig';
export const QUOTA_EXHAUSTED_MESSAGE =
  'Der Antwort-Dienst hat gerade sein aktuelles Nutzungslimit erreicht. Warte bitte einen kurzen Moment und versuche es dann noch einmal – deine bisherige Eingabe geht nicht verloren.';

export const NETWORK_ERROR_TITLE = 'Verbindung gerade unterbrochen';
export const NETWORK_ERROR_MESSAGE =
  'Der Antwort-Dienst ist im Moment kurzzeitig nicht erreichbar. Bitte prüfe deine Verbindung und versuche es gleich noch einmal.';

export interface ClassifiedGeminiUiError {
  isQuotaError: boolean;
  isFirewallError: boolean;
  title: string;
  message: string;
}

export class GeminiServiceError extends Error {
  public readonly isQuotaError: boolean;
  public readonly isFirewallError: boolean;
  public readonly title: string;

  constructor(classified: ClassifiedGeminiUiError) {
    super(classified.message);
    this.name = 'GeminiServiceError';
    this.isQuotaError = classified.isQuotaError;
    this.isFirewallError = classified.isFirewallError;
    this.title = classified.title;
  }
}

/**
 * Prüft, ob ein HTTP-Status oder Fehlertext auf HTTP 429 / RESOURCE_EXHAUSTED / Quota hinweist.
 */
export function isQuotaOrRateLimitError(status?: number, rawTextOrError?: unknown): boolean {
  if (status === 429) return true;
  if (rawTextOrError instanceof GeminiServiceError && rawTextOrError.isQuotaError) {
    return true;
  }
  const text =
    typeof rawTextOrError === 'string'
      ? rawTextOrError
      : rawTextOrError instanceof Error
      ? rawTextOrError.message
      : rawTextOrError
      ? JSON.stringify(rawTextOrError)
      : '';
  return /429|RESOURCE_EXHAUSTED|quota|rate[\s_-]*limit|too many requests|Nutzungslimit|Verschnaufpause/i.test(
    text
  );
}

/**
 * Wandelt jeden Fehler (inkl. rohem JSON oder englischer API-Ausgaben) in eine
 * ruhige, deutschsprachige Editorial-Fehlermeldung ohne technische Details um.
 */
export function classifyGeminiUiError(
  rawError: unknown,
  httpStatus?: number
): ClassifiedGeminiUiError {
  if (rawError instanceof GeminiServiceError) {
    return {
      isQuotaError: rawError.isQuotaError,
      isFirewallError: rawError.isFirewallError,
      title: rawError.title,
      message: rawError.message,
    };
  }

  const rawMessage =
    typeof rawError === 'string'
      ? rawError
      : rawError instanceof Error
      ? rawError.message
      : '';

  if (rawMessage.includes('Regulatorische KI-Firewall')) {
    return {
      isQuotaError: false,
      isFirewallError: true,
      title: 'Geschützter Selbstfürsorge-Bereich',
      message: rawMessage,
    };
  }

  if (isQuotaOrRateLimitError(httpStatus, rawMessage || rawError)) {
    return {
      isQuotaError: true,
      isFirewallError: false,
      title: QUOTA_EXHAUSTED_TITLE,
      message: QUOTA_EXHAUSTED_MESSAGE,
    };
  }

  return {
    isQuotaError: false,
    isFirewallError: false,
    title: NETWORK_ERROR_TITLE,
    message: NETWORK_ERROR_MESSAGE,
  };
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Entfernt zusätzlich zu Klarnamen, Adressen, Geburtsdaten und Versichertennummern
 * auch E-Mail-Adressen und Telefonnummern vor der Übermittlung an den KI-Endpunkt.
 */
export function anonymizeTextForGemini(rawText: string, profile?: CareProfile): string {
  const baseScrubbed = sanitizeSmartCaptureInput(rawText, profile);
  return baseScrubbed
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[KONTAKT-ANONYMISIERT]')
    .replace(/(?:\+49|0049|0)\s*[1-9][0-9\s/\-]{5,16}[0-9]/g, '[TELEFON-ANONYMISIERT]')
    .trim();
}

/**
 * Zentrale Firewall-Prüfung vor jedem KI-Aufruf.
 */
export function assertMedicalDeviceAiFirewall(
  isMedicalDeviceZone: boolean,
  contextPayload?: unknown
): void {
  if (isMedicalDeviceZone) {
    throw new Error(MEDICAL_DEVICE_FIREWALL_ERROR_MESSAGE);
  }
  if (contextPayload !== undefined && !verifyAiContextFirewall(contextPayload)) {
    throw new Error(
      'Regulatorische KI-Firewall (DiGA/MDR): Der KI-Kontext enthält unzulässige Felder aus caregiverTherapy.'
    );
  }
}

async function safeParseResponseJson<T>(response: Response): Promise<{
  parsed: T | null;
  rawText: string;
}> {
  try {
    const json = (await response.json()) as T;
    return { parsed: json, rawText: JSON.stringify(json) };
  } catch {
    try {
      const text = await response.text();
      return { parsed: null, rawText: text };
    } catch {
      return { parsed: null, rawText: '' };
    }
  }
}

export interface SendCareChatMessageParams {
  question: string;
  profile: CareProfile;
  role?: UserRole;
  isMedicalDeviceZone?: boolean;
  history?: AssistantMessage[] | AssistantChatTurn[];
  currentMilestoneId?: number;
  currentMilestoneTitle?: string;
  allMilestones?: MilestoneStepSummary[];
  contextOverride?: SanitizedAssistantContext;
  fetchImpl?: typeof fetch;
  retryDelayMs?: number;
}

export interface SendCareChatMessageResult {
  answer: string;
  sources: GroundingSourceChip[];
  sanitizedQuestion: string;
  sanitizedContext: SanitizedAssistantContext;
}

/**
 * 1. Zentraler Service-Aufruf für den Gemini-Gesprächspartner („Persönliche Rückfrage“).
 * - Nutzt standardmäßig `gemini-2.5-flash`
 * - Begrenzt den gesendeten Verlauf auf die letzten 6 Nachrichten
 * - Führt bei HTTP 429 / RESOURCE_EXHAUSTED einen einmaligen, stillen Retry nach 2 Sekunden durch
 * - Gibt niemals rohes JSON oder englische Fehlermeldungen weiter
 */
export async function sendCareChatMessage(
  params: SendCareChatMessageParams
): Promise<SendCareChatMessageResult> {
  const {
    question,
    profile,
    role = profile.role || 'caregiver',
    isMedicalDeviceZone = false,
    history = [],
    currentMilestoneId,
    currentMilestoneTitle,
    allMilestones,
    contextOverride,
    fetchImpl = typeof fetch !== 'undefined' ? fetch : undefined,
    retryDelayMs = DEFAULT_QUOTA_RETRY_DELAY_MS,
  } = params;

  // 1. Zentrale Firewall-Prüfung (blockiert sofort in der Medical Device Zone)
  if (isMedicalDeviceZone) {
    throw new Error(MEDICAL_DEVICE_FIREWALL_ERROR_MESSAGE);
  }

  const trimmedQuestion = typeof question === 'string' ? question.trim() : '';
  if (!trimmedQuestion) {
    throw new Error('Bitte gib eine Frage ein oder nutze die Spracheingabe.');
  }

  // 2. Zentrale Datenschutz-Anonymisierung & Begrenzung auf die letzten 6 Nachrichten
  const sanitizedQuestion = anonymizeTextForGemini(trimmedQuestion, profile);

  const recentHistorySlice = (Array.isArray(history) ? history : []).slice(
    -MAX_CHAT_HISTORY_MESSAGES
  );

  const sanitizedHistory: AssistantChatTurn[] = recentHistorySlice.map((entry) => {
    if ('sender' in entry) {
      return {
        role: entry.sender === 'user' ? 'user' : 'model',
        text: anonymizeTextForGemini(stripPersonalIdentifiers(entry.text, profile), profile),
      };
    }
    return {
      role: entry.role === 'user' ? 'user' : 'model',
      text: anonymizeTextForGemini(stripPersonalIdentifiers(entry.text, profile), profile),
    };
  });

  // 3. Anonymisierten Fall-Kontext bauen & durch KI-Firewall bereinigen + verifizieren
  const rawContext =
    contextOverride ??
    buildSanitizedAssistantContext(
      profile,
      role,
      currentMilestoneId,
      currentMilestoneTitle,
      allMilestones
    );
  const sanitizedContext = enforceAiContextFirewall(rawContext);
  assertMedicalDeviceAiFirewall(isMedicalDeviceZone, sanitizedContext);

  if (!fetchImpl) {
    throw new GeminiServiceError({
      isQuotaError: false,
      isFirewallError: false,
      title: NETWORK_ERROR_TITLE,
      message: NETWORK_ERROR_MESSAGE,
    });
  }

  const requestBody = JSON.stringify({
    model: DEFAULT_CARE_GEMINI_MODEL,
    question: sanitizedQuestion,
    history: sanitizedHistory,
    context: sanitizedContext,
  });

  // 4. Server-Side Proxy-Aufruf mit einmaligem, stillem Retry nach 2 Sekunden bei 429 / Quota
  for (let attempt = 0; attempt < 2; attempt++) {
    let response: Response;
    try {
      response = await fetchImpl('/api/assistant/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: requestBody,
      });
    } catch (networkErr: unknown) {
      throw new GeminiServiceError(classifyGeminiUiError(networkErr));
    }

    const { parsed: data, rawText } = await safeParseResponseJson<{
      answer?: string;
      sources?: GroundingSourceChip[];
      error?: string;
      errorCode?: string;
    }>(response);

    if (response.ok && data?.answer) {
      return {
        answer: data.answer,
        sources: Array.isArray(data.sources) ? data.sources : [],
        sanitizedQuestion,
        sanitizedContext,
      };
    }

    const combinedErrHint = data?.error || data?.errorCode || rawText;
    const isQuota = isQuotaOrRateLimitError(response.status, combinedErrHint);

    if (isQuota && attempt === 0) {
      await waitMs(retryDelayMs);
      continue;
    }

    throw new GeminiServiceError(classifyGeminiUiError(combinedErrHint, response.status));
  }

  throw new GeminiServiceError({
    isQuotaError: true,
    isFirewallError: false,
    title: QUOTA_EXHAUSTED_TITLE,
    message: QUOTA_EXHAUSTED_MESSAGE,
  });
}

export interface ParseAndSortCareEventParams {
  rawText: string;
  profile: CareProfile;
  role?: UserRole;
  isMedicalDeviceZone?: boolean;
  contextOverride?: SanitizedAssistantContext;
  fetchImpl?: typeof fetch;
  retryDelayMs?: number;
}

export interface ParseAndSortCareEventResult {
  result: SmartCaptureStructuredResult;
  sanitizedText: string;
  sanitizedContext: SanitizedAssistantContext;
}

/**
 * 2. Zentraler Service-Aufruf für die automatische Ereignis-Einsortierung („Neues Ereignis festhalten“).
 * - Nutzt standardmäßig `gemini-2.5-flash`
 * - Führt bei HTTP 429 / RESOURCE_EXHAUSTED einen einmaligen, stillen Retry nach 2 Sekunden durch
 * - Gibt niemals rohes JSON oder englische Fehlermeldungen weiter
 */
export async function parseAndSortCareEvent(
  params: ParseAndSortCareEventParams
): Promise<ParseAndSortCareEventResult> {
  const {
    rawText,
    profile,
    role = profile.role || 'caregiver',
    isMedicalDeviceZone = false,
    contextOverride,
    fetchImpl = typeof fetch !== 'undefined' ? fetch : undefined,
    retryDelayMs = DEFAULT_QUOTA_RETRY_DELAY_MS,
  } = params;

  // 1. Zentrale Firewall-Prüfung (blockiert sofort in der Medical Device Zone)
  if (isMedicalDeviceZone) {
    throw new Error(MEDICAL_DEVICE_FIREWALL_ERROR_MESSAGE);
  }

  const trimmed = typeof rawText === 'string' ? rawText.trim() : '';
  if (!trimmed) {
    throw new Error('Bitte beschreibe kurz das neue Ereignis oder nutze das Mikrofon.');
  }

  // 2. Zentrale Datenschutz-Anonymisierung
  const sanitizedText = anonymizeTextForGemini(trimmed, profile);

  // 3. Anonymisierten Fall-Kontext bauen & durch KI-Firewall bereinigen + verifizieren
  const rawContext = contextOverride ?? buildSanitizedAssistantContext(profile, role);
  const sanitizedContext = enforceAiContextFirewall(rawContext);
  assertMedicalDeviceAiFirewall(isMedicalDeviceZone, sanitizedContext);

  if (!fetchImpl) {
    throw new GeminiServiceError({
      isQuotaError: false,
      isFirewallError: false,
      title: NETWORK_ERROR_TITLE,
      message: NETWORK_ERROR_MESSAGE,
    });
  }

  const requestBody = JSON.stringify({
    model: DEFAULT_CARE_GEMINI_MODEL,
    rawText: sanitizedText,
    context: sanitizedContext,
  });

  // 4. Server-Side Proxy-Aufruf mit einmaligem, stillem Retry nach 2 Sekunden bei 429 / Quota
  for (let attempt = 0; attempt < 2; attempt++) {
    let response: Response;
    try {
      response = await fetchImpl('/api/events/capture', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: requestBody,
      });
    } catch (networkErr: unknown) {
      throw new GeminiServiceError(classifyGeminiUiError(networkErr));
    }

    const { parsed: data, rawText: rawErrText } = await safeParseResponseJson<{
      result?: SmartCaptureStructuredResult;
      error?: string;
      errorCode?: string;
    }>(response);

    if (response.ok && data?.result) {
      return {
        result: data.result,
        sanitizedText,
        sanitizedContext,
      };
    }

    const combinedErrHint = data?.error || data?.errorCode || rawErrText;
    const isQuota = isQuotaOrRateLimitError(response.status, combinedErrHint);

    if (isQuota && attempt === 0) {
      await waitMs(retryDelayMs);
      continue;
    }

    throw new GeminiServiceError(classifyGeminiUiError(combinedErrHint, response.status));
  }

  throw new GeminiServiceError({
    isQuotaError: true,
    isFirewallError: false,
    title: QUOTA_EXHAUSTED_TITLE,
    message: QUOTA_EXHAUSTED_MESSAGE,
  });
}
