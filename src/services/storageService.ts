/**
 * ZENTRALE SPEICHER-SCHNITTSTELLE (Vorbereitung auf Antigravity & Supabase)
 * ----------------------------------------------------------------------------
 * Kapselt alle Lese-, Speicher- und Löschvorgänge für `AccountState`,
 * `CareCase[]` und `caregiverTherapy` in klar typisierte, asynchrone
 * Service-Funktionen (`getAccountData`, `saveCareCase`, `deleteCareCase`,
 * `saveTherapyProgress`, `wipeAllUserData`).
 *
 * Im aktuellen AI-Studio-Modus nutzt dieser Adapter `localStorage` (mit
 * In-Memory-Fallback für Node-Unit-Tests) unter der Haube und kann 1:1
 * durch Supabase-Queries ersetzt werden, ohne dass UI-Komponenten geändert
 * werden müssen.
 */

import {
  AccountState,
  CareCase,
  CareProfile,
  CaregiverTherapyState,
  addCareCaseToAccount,
  createInitialAccountState,
  deleteCareCaseFromAccount,
  normalizeCaregiverTherapyState,
  updateCareCaseInAccount,
  updateCaregiverTherapyInAccount,
} from '../utils/careLogic';

export const STORAGE_KEY_ACCOUNT_STATE = 'pflege_guide_bayern_account_state_v3';

// In-Memory-Fallback für Umgebungen ohne Browser-localStorage (z. B. Node.js Unit-Tests)
let memoryStorageFallback: string | null = null;

function readRawStorage(key: string): string | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    // Fallback auf In-Memory-Speicher
  }
  return memoryStorageFallback;
}

function writeRawStorage(key: string, value: string): void {
  memoryStorageFallback = value;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // ignore storage quota / privacy mode errors
  }
}

function removeRawStorage(key: string): void {
  memoryStorageFallback = null;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
}

/**
 * Normalisiert einen geladenen AccountState deterministisch.
 */
export function normalizeStoredAccountState(
  parsed: Partial<AccountState> | null | undefined,
  options?: { autostart?: boolean }
): AccountState {
  const isAutostart = Boolean(options?.autostart);
  const initial = createInitialAccountState({ autostart: isAutostart });

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.cases) || parsed.cases.length === 0) {
    return initial;
  }

  const normalizedCases: CareCase[] = parsed.cases.map((c) => ({
    ...c,
    displayLabel: c.displayLabel || c.name,
    role: c.role || 'caregiver',
    careFundId: c.careFundId || c.kassenId || 'barmer',
    kassenId: c.careFundId || c.kassenId || 'barmer',
    chatHistory: Array.isArray(c.chatHistory) ? c.chatHistory : [],
  }));

  const activeId =
    parsed.activeCaseId && normalizedCases.some((c) => c.id === parsed.activeCaseId)
      ? parsed.activeCaseId
      : normalizedCases[0].id;

  return {
    account: parsed.account || initial.account,
    settings: {
      ...initial.settings,
      ...(parsed.settings || {}),
    },
    consent: isAutostart
      ? {
          mvpAcknowledged: true,
          healthDataConsentArt9: true,
          caregiverAuthorityConfirmed: true,
          consentedAt: 'Autostart-Modus',
        }
      : parsed.consent || initial.consent,
    activeCaseId: activeId,
    cases: normalizedCases,
    hasCompletedTour:
      typeof parsed.hasCompletedTour === 'boolean'
        ? parsed.hasCompletedTour
        : initial.hasCompletedTour,
    caregiverTherapy: normalizeCaregiverTherapyState(parsed.caregiverTherapy),
  };
}

/**
 * Synchroner Initial-Lesezugriff für das erste React-Render-Frame (verhindert Layout-Flicker),
 * nutzt denselben zentralen Adapter wie `getAccountData`.
 */
export function loadAccountDataSync(options?: { autostart?: boolean }): AccountState {
  const raw = readRawStorage(STORAGE_KEY_ACCOUNT_STATE);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<AccountState>;
      return normalizeStoredAccountState(parsed, options);
    } catch {
      // ignore corrupted JSON
    }
  }
  return createInitialAccountState({ autostart: options?.autostart });
}

/**
 * 1. Liest den gesamten AccountState (inkl. CareCase[] und caregiverTherapy) asynchron.
 * (Späterer Supabase-Ersatz: `SELECT * FROM accounts, care_cases, caregiver_therapy WHERE user_id = ...`)
 */
export async function getAccountData(options?: { autostart?: boolean }): Promise<AccountState> {
  return loadAccountDataSync(options);
}

/**
 * Persistiert den gesamten AccountState asynchron.
 */
export async function saveAccountData(accountState: AccountState): Promise<AccountState> {
  const normalized = normalizeStoredAccountState(accountState);
  writeRawStorage(STORAGE_KEY_ACCOUNT_STATE, JSON.stringify(normalized));
  return normalized;
}

/**
 * 2. Speichert oder aktualisiert einen einzelnen Pflegefall (`CareCase`) asynchron.
 * Existiert die `id` bereits, wird der Fall aktualisiert; andernfalls wird er neu angelegt.
 * (Späterer Supabase-Ersatz: `UPSERT INTO care_cases ...`)
 */
export async function saveCareCase(
  careCase: CareCase | CareProfile,
  options?: { makeActive?: boolean; currentState?: AccountState }
): Promise<AccountState> {
  const baseState = options?.currentState ?? (await getAccountData());
  const exists = baseState.cases.some((c) => c.id === careCase.id);

  let nextState: AccountState;
  if (exists) {
    nextState = updateCareCaseInAccount(baseState, careCase);
    if (options?.makeActive) {
      nextState = {
        ...nextState,
        activeCaseId: careCase.id,
      };
    }
  } else {
    const normalizedNewCase: CareCase = {
      ...careCase,
      displayLabel: careCase.displayLabel || careCase.name,
      role: careCase.role || 'caregiver',
      careFundId: careCase.careFundId || careCase.kassenId || 'barmer',
      kassenId: careCase.careFundId || careCase.kassenId || 'barmer',
      chatHistory: Array.isArray((careCase as CareCase).chatHistory)
        ? (careCase as CareCase).chatHistory
        : [],
    };
    nextState = addCareCaseToAccount(baseState, normalizedNewCase);
    if (options?.makeActive === false) {
      nextState = {
        ...nextState,
        activeCaseId: baseState.activeCaseId,
      };
    }
  }

  return saveAccountData(nextState);
}

/**
 * 3. Löscht einen Pflegefall (`CareCase`) anhand seiner `caseId` asynchron.
 * (Späterer Supabase-Ersatz: `DELETE FROM care_cases WHERE id = caseId`)
 */
export async function deleteCareCase(
  caseId: string,
  options?: { currentState?: AccountState }
): Promise<AccountState> {
  const baseState = options?.currentState ?? (await getAccountData());
  const nextState = deleteCareCaseFromAccount(baseState, caseId);
  return saveAccountData(nextState);
}

/**
 * 4. Speichert den DiGA-Selbstfürsorge-Fortschritt (`caregiverTherapy`) auf Account-Ebene asynchron.
 * (Späterer Supabase-Ersatz: `UPSERT INTO caregiver_therapy ...`)
 */
export async function saveTherapyProgress(
  therapy: CaregiverTherapyState,
  options?: { currentState?: AccountState }
): Promise<AccountState> {
  const baseState = options?.currentState ?? (await getAccountData());
  const normalizedTherapy = normalizeCaregiverTherapyState(therapy);
  const nextState = updateCaregiverTherapyInAccount(baseState, normalizedTherapy);
  return saveAccountData(nextState);
}

/**
 * 5. Löscht sämtliche Nutzerdaten (1-Klick-Löschung nach DSGVO) asynchron und setzt auf Initialzustand zurück.
 * (Späterer Supabase-Ersatz: `RPC wipe_all_user_data()`)
 */
export async function wipeAllUserData(options?: { autostart?: boolean }): Promise<AccountState> {
  removeRawStorage(STORAGE_KEY_ACCOUNT_STATE);
  const fresh = createInitialAccountState({ autostart: options?.autostart });
  return fresh;
}
