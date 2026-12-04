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
 * 3. Server-Side API-Routing (`/api/assistant/ask` und `/api/events/capture`),
 *    sodass niemals direkte Browser-API-Keys verwendet werden.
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

export const RUHEPOL_PFLEGE_ASSISTANT_IDENTITY =
  'Begleiter innerhalb von „Ruhepol Pflege“ (Pflege ordnen. Kraft behalten.) – Ruhepol Pflege ist ein unabhängiger Begleiter, ausgerichtet auf Ihre Kasse.';

export const MEDICAL_DEVICE_FIREWALL_ERROR_MESSAGE =
  'Regulatorische KI-Firewall (DiGA/MDR): Im Bereich „Selbstfürsorge“ (Medical Device Zone) sind Aufrufe an generative KI-Dienste technisch gesperrt.';

/**
 * Entfernt zusätzlich zu Klarnamen, Adressen, Geburtsdaten und Versichertennummern
 * auch E-Mail-Adressen und Telefonnummern vor der Übermittlung an den KI-Endpunkt.
 */
export function anonymizeTextForGemini(rawText: string, profile?: CareProfile): string {
  const baseScrubbed = sanitizeSmartCaptureInput(rawText, profile);
  return baseScrubbed
    // E-Mail-Adressen anonymisieren
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[KONTAKT-ANONYMISIERT]')
    // Telefonnummern (+49 / 089 / 0171 etc., ab 7 Ziffern) anonymisieren, ohne Datum TT.MM.JJJJ zu treffen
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
}

export interface SendCareChatMessageResult {
  answer: string;
  sources: GroundingSourceChip[];
  sanitizedQuestion: string;
  sanitizedContext: SanitizedAssistantContext;
}

/**
 * 1. Zentraler Service-Aufruf für den Gemini-Gesprächspartner („Persönliche Rückfrage“).
 * Erzwingt KI-Firewall und PII-Anonymisierung vor dem Netzwerkaufruf.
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
  } = params;

  // 1. Zentrale Firewall-Prüfung (blockiert sofort in der Medical Device Zone)
  if (isMedicalDeviceZone) {
    throw new Error(MEDICAL_DEVICE_FIREWALL_ERROR_MESSAGE);
  }

  const trimmedQuestion = typeof question === 'string' ? question.trim() : '';
  if (!trimmedQuestion) {
    throw new Error('Bitte geben Sie eine Frage ein oder nutzen Sie die Spracheingabe.');
  }

  // 2. Zentrale Datenschutz-Anonymisierung (Klarnamen, Adresse, Versicherten-Nr., Kontaktdaten entfernen)
  const sanitizedQuestion = anonymizeTextForGemini(trimmedQuestion, profile);

  const sanitizedHistory: AssistantChatTurn[] = (Array.isArray(history) ? history : []).map(
    (entry) => {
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
    }
  );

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
    throw new Error('Netzwerk-Schnittstelle (fetch) ist in dieser Umgebung nicht verfügbar.');
  }

  // 4. Server-Side Proxy-Aufruf (kein Browser-API-Key!)
  const response = await fetchImpl('/api/assistant/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question: sanitizedQuestion,
      history: sanitizedHistory,
      context: sanitizedContext,
    }),
  });

  const data = (await response.json()) as {
    answer?: string;
    sources?: GroundingSourceChip[];
    error?: string;
  };

  if (!response.ok || !data.answer) {
    throw new Error(
      data.error ||
        'Der Pflege-Assistent ist momentan nicht erreichbar. Bitte prüfen Sie Ihre Verbindung.'
    );
  }

  return {
    answer: data.answer,
    sources: Array.isArray(data.sources) ? data.sources : [],
    sanitizedQuestion,
    sanitizedContext,
  };
}

export interface ParseAndSortCareEventParams {
  rawText: string;
  profile: CareProfile;
  role?: UserRole;
  isMedicalDeviceZone?: boolean;
  contextOverride?: SanitizedAssistantContext;
  fetchImpl?: typeof fetch;
}

export interface ParseAndSortCareEventResult {
  result: SmartCaptureStructuredResult;
  sanitizedText: string;
  sanitizedContext: SanitizedAssistantContext;
}

/**
 * 2. Zentraler Service-Aufruf für die automatische Ereignis-Einsortierung („Neues Ereignis festhalten“).
 * Erzwingt KI-Firewall und PII-Anonymisierung vor dem Netzwerkaufruf.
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
  } = params;

  // 1. Zentrale Firewall-Prüfung (blockiert sofort in der Medical Device Zone)
  if (isMedicalDeviceZone) {
    throw new Error(MEDICAL_DEVICE_FIREWALL_ERROR_MESSAGE);
  }

  const trimmed = typeof rawText === 'string' ? rawText.trim() : '';
  if (!trimmed) {
    throw new Error('Bitte beschreiben Sie kurz das neue Ereignis oder nutzen Sie das Mikrofon.');
  }

  // 2. Zentrale Datenschutz-Anonymisierung
  const sanitizedText = anonymizeTextForGemini(trimmed, profile);

  // 3. Anonymisierten Fall-Kontext bauen & durch KI-Firewall bereinigen + verifizieren
  const rawContext = contextOverride ?? buildSanitizedAssistantContext(profile, role);
  const sanitizedContext = enforceAiContextFirewall(rawContext);
  assertMedicalDeviceAiFirewall(isMedicalDeviceZone, sanitizedContext);

  if (!fetchImpl) {
    throw new Error('Netzwerk-Schnittstelle (fetch) ist in dieser Umgebung nicht verfügbar.');
  }

  // 4. Server-Side Proxy-Aufruf (kein Browser-API-Key!)
  const response = await fetchImpl('/api/events/capture', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      rawText: sanitizedText,
      context: sanitizedContext,
    }),
  });

  const data = (await response.json()) as {
    result?: SmartCaptureStructuredResult;
    error?: string;
  };

  if (!response.ok || !data.result) {
    throw new Error(
      data.error ||
        'Die automatische Zuordnung war momentan nicht erreichbar. Bitte versuchen Sie es erneut.'
    );
  }

  return {
    result: data.result,
    sanitizedText,
    sanitizedContext,
  };
}
