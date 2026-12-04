import React from 'react';
import {
  AokBayernBrandLogo,
  BarmerBrandLogo,
  BrandLogoProps,
  DakBrandLogo,
  PrivatMedicproofBrandLogo,
  TkBrandLogo,
} from '../components/CareFundBrandLogos';
import {
  CAREGIVER_KVT_CURRICULUM,
  CAREGIVER_PHQ9_CHECKIN_QUESTIONS,
  CaregiverCheckInEntry,
  CaregiverEmergencyPlan,
  CaregiverProgramStatus,
  CaregiverSafetyGateStatus,
  CaregiverTherapyState,
  FORBIDDEN_THERAPY_FIREWALL_KEYS,
  KvtLessonStep,
  KvtLessonUnit,
  KvtStepOption,
  KvtUnitCategory,
  KvtWeekModule,
  ValidatedCheckInQuestion,
  classifyPhq9LoadLevel,
  completeKvtLessonInTherapy,
  createInitialCaregiverTherapyState,
  generateCaregiverDoctorReportText,
  getAllCurriculumLessons,
  getRecommendedTodayLesson,
  isMedicalDeviceZoneForTab,
  normalizeCaregiverTherapyState,
  recordCaregiverCheckIn,
  saveLessonJournalInTherapy,
  updateSafetyGateInTherapy,
  verifyAiContextFirewall,
} from './caregiverTherapyLogic';

export {
  CAREGIVER_KVT_CURRICULUM,
  CAREGIVER_PHQ9_CHECKIN_QUESTIONS,
  FORBIDDEN_THERAPY_FIREWALL_KEYS,
  classifyPhq9LoadLevel,
  completeKvtLessonInTherapy,
  createInitialCaregiverTherapyState,
  generateCaregiverDoctorReportText,
  getAllCurriculumLessons,
  getRecommendedTodayLesson,
  isMedicalDeviceZoneForTab,
  normalizeCaregiverTherapyState,
  recordCaregiverCheckIn,
  saveLessonJournalInTherapy,
  updateSafetyGateInTherapy,
  verifyAiContextFirewall,
};
export type {
  CaregiverCheckInEntry,
  CaregiverEmergencyPlan,
  CaregiverProgramStatus,
  CaregiverSafetyGateStatus,
  CaregiverTherapyState,
  KvtLessonStep,
  KvtLessonUnit,
  KvtStepOption,
  KvtUnitCategory,
  KvtWeekModule,
  ValidatedCheckInQuestion,
};

export type UserRole = 'self' | 'caregiver';

export type CareGrade = 0 | 1 | 2 | 3 | 4 | 5;

export type CareGradeInputStatus = '0' | '1' | '2' | '3' | '4' | 'unklar';

export type InsuranceCategory = 'gesetzlich' | 'privat';

export type KassenId =
  | 'barmer'
  | 'aok_bayern'
  | 'tk'
  | 'dak'
  | 'privat'
  | 'bkk_ikk'
  | 'pkv_medicproof'
  | 'sonstige';

export type InsuranceProvider =
  | 'BARMER Pflegekasse'
  | 'BARMER'
  | 'AOK Bayern'
  | 'Techniker Krankenkasse (TK)'
  | 'DAK-Gesundheit'
  | 'BKK / IKK Bayern'
  | 'Private Pflegeversicherung (PKV / Beihilfe)'
  | 'Private Pflegeversicherung / MEDICPROOF'
  | 'Sonstige Pflegekasse';

export type WorseningStatus = 'ja_deutlich' | 'ja_schleichend' | 'nein_unveraendert';

export type SubmissionChannel = 'online_portal' | 'online_code' | 'briefpost' | 'email_fax';

export type ApplicationOutcomeStatus = 'offen' | 'bewilligt' | 'abgelehnt_zu_niedrig';

export type CareFundId = KassenId;

export interface CareFundChannelLabels {
  onlinePortalLabel: string;
  onlinePortalSub: string;
  onlineCodeLabel: string;
  onlineCodeSub: string;
  briefpostLabel: string;
  briefpostSub: string;
  emailFaxLabel: string;
  emailFaxSub: string;
}

export interface KassenConfigEntry {
  careFundId: CareFundId;
  kassenId: KassenId;
  displayName: InsuranceProvider;
  shortName: string;
  insuranceCategory: InsuranceCategory;
  assessorBody: 'Medizinischer Dienst (MD)' | 'MEDICPROOF (Privat / Beihilfe)';
  privateDistinctionHint: string;
  portalName: string;
  onlineUploadHint: string;
  onlineCodeHint: string;
  postalPrepRules: string[];
  powerOfAttorneyEmailWarning: string;
  objectionRulesHint: string;
  transparencyPortalHint: string;
  isDefaultPrimary: boolean;
  isAvailableInMvp: boolean;
  availabilityBadge: 'Aktiv' | 'Bald verfügbar';
  editionBadge: string;
  counselingLabel: string;
  samplePlaceholderNumber: string;
  channelLabels: CareFundChannelLabels;
  brandPrimaryColor: string;
  brandSoftBg: string;
  brandTextColor: string;
  BrandLogo: React.FC<BrandLogoProps>;
}

export type CareFundRegistryEntry = KassenConfigEntry;

export const DEFAULT_KASSEN_ID: KassenId = 'barmer';
export const DEFAULT_CARE_FUND_ID: CareFundId = 'barmer';

const PRIVAT_MEDICPROOF_ENTRY: CareFundRegistryEntry = {
  careFundId: 'privat',
  kassenId: 'privat',
  displayName: 'Private Pflegeversicherung (PKV / Beihilfe)',
  shortName: 'PKV / MEDICPROOF',
  insuranceCategory: 'privat',
  assessorBody: 'MEDICPROOF (Privat / Beihilfe)',
  privateDistinctionHint:
    'Abgrenzung zur gesetzlichen Pflegekasse (wie der BARMER mit dem Medizinischen Dienst / MD): Bei privaten Pflegeversicherungen übernimmt MEDICPROOF die Begutachtung.',
  portalName: 'PKV-Kundenportal / Leistungs-App',
  onlineUploadHint: 'Upload über die Leistungs-App oder das Kundenportal Ihrer privaten Pflegeversicherung.',
  onlineCodeHint: 'Einreichung unter Angabe der Schaden-/Leistungsnummer.',
  postalPrepRules: ['Unterlagen lose ohne Klammern einlegen.', 'Kopie der Vollmacht beilegen.'],
  powerOfAttorneyEmailWarning:
    'Vollmachten nicht per unverschlüsselter E-Mail senden, sondern über das verschlüsselte Portal oder per Brief.',
  objectionRulesHint: 'Einwendungen gegen das Gutachten / den Leistungsbescheid zeitnah (innerhalb 1 Monats) einreichen.',
  transparencyPortalHint: 'Leistungsabrechnung im PKV-Portal einsehbar.',
  isDefaultPrimary: false,
  isAvailableInMvp: false,
  availabilityBadge: 'Bald verfügbar',
  editionBadge: 'PKV / MEDICPROOF',
  counselingLabel: 'COMPASS Private Pflegeberatung (§ 7a SGB XI)',
  samplePlaceholderNumber: '[MUSTER-NR-PKV]',
  channelLabels: {
    onlinePortalLabel: '1. PKV-Leistungs-App / Portal',
    onlinePortalSub: 'Geschützter Direkt-Upload im Konto',
    onlineCodeLabel: '2. Einreichung mit Vorgangs-Nr.',
    onlineCodeSub: 'Mit Schaden-/Leistungsnummer einreichen',
    briefpostLabel: '3. Briefpost (lose ohne Klammern)',
    briefpostSub: 'Druckbuchstaben, nur Kopien, nicht tackern',
    emailFaxLabel: '4. Geschäftsstelle / Sonstiges',
    emailFaxSub: 'Wichtig: Vollmachten NICHT per E-Mail!',
  },
  brandPrimaryColor: '#334155',
  brandSoftBg: '#F1F5F9',
  brandTextColor: '#334155',
  BrandLogo: PrivatMedicproofBrandLogo,
};

const BKK_IKK_FALLBACK_ENTRY: CareFundRegistryEntry = {
  careFundId: 'bkk_ikk',
  kassenId: 'bkk_ikk',
  displayName: 'BKK / IKK Bayern',
  shortName: 'BKK / IKK',
  insuranceCategory: 'gesetzlich',
  assessorBody: 'Medizinischer Dienst (MD)',
  privateDistinctionHint:
    'Gutachter bei gesetzlichen Pflegekassen ist der Medizinische Dienst (MD). (MEDICPROOF nur bei PKV.)',
  portalName: 'Online-Geschäftsstelle (App / Web)',
  onlineUploadHint: 'Upload über die Online-Geschäftsstelle Ihrer Pflegekasse.',
  onlineCodeHint: 'Online-Einreichung mit Vorgangscode.',
  postalPrepRules: ['Unterlagen lose ohne Klammern einlegen.', 'Kopie der Vollmacht beilegen.'],
  powerOfAttorneyEmailWarning:
    'Vollmachten nicht per unverschlüsselter E-Mail senden, sondern über die Online-Geschäftsstelle oder per Brief.',
  objectionRulesHint: '1-Monats-Frist nach Bekanntgabe des Bescheids.',
  transparencyPortalHint: 'Leistungsübersicht im Kassenportal.',
  isDefaultPrimary: false,
  isAvailableInMvp: false,
  availabilityBadge: 'Bald verfügbar',
  editionBadge: 'BKK/IKK-Edition',
  counselingLabel: 'Pflegeberatung nach § 7a SGB XI (BKK/IKK)',
  samplePlaceholderNumber: '[MUSTER-NR-BKK]',
  channelLabels: {
    onlinePortalLabel: '1. Online-Geschäftsstelle (App/Web)',
    onlinePortalSub: 'Geschützter Direkt-Upload im Konto',
    onlineCodeLabel: '2. Online-Antwort mit Code',
    onlineCodeSub: 'Direkt mit Vorgangs-Code einreichen',
    briefpostLabel: '3. Briefpost (lose ohne Klammern)',
    briefpostSub: 'Druckbuchstaben, nur Kopien, nicht tackern',
    emailFaxLabel: '4. Geschäftsstelle / Sonstiges',
    emailFaxSub: 'Wichtig: Vollmachten NICHT per E-Mail!',
  },
  brandPrimaryColor: '#007AC2',
  brandSoftBg: '#EBF4FB',
  brandTextColor: '#004C73',
  BrandLogo: DakBrandLogo,
};

const SONSTIGE_FALLBACK_ENTRY: CareFundRegistryEntry = {
  careFundId: 'sonstige',
  kassenId: 'sonstige',
  displayName: 'Sonstige Pflegekasse',
  shortName: 'Sonstige Kasse',
  insuranceCategory: 'gesetzlich',
  assessorBody: 'Medizinischer Dienst (MD)',
  privateDistinctionHint:
    'Gutachter bei gesetzlichen Pflegekassen ist der Medizinische Dienst (MD); bei privaten Versicherungen MEDICPROOF.',
  portalName: 'Digitales Kassenportal (App / Web)',
  onlineUploadHint: 'Upload über das digitale Mitgliederportal Ihrer Pflegekasse.',
  onlineCodeHint: 'Online-Antwort mit Vorgangs- oder Antwort-Code.',
  postalPrepRules: ['Unterlagen lose ohne Klammern einlegen.', 'Kopie der Vollmacht beilegen.'],
  powerOfAttorneyEmailWarning:
    'Vollmachten nicht per unverschlüsselter E-Mail senden, sondern über das Kassenportal, per Brief oder vor Ort.',
  objectionRulesHint: '1-Monats-Frist nach Bekanntgabe des Bescheids.',
  transparencyPortalHint: 'Leistungsübersicht im Kassenportal.',
  isDefaultPrimary: false,
  isAvailableInMvp: false,
  availabilityBadge: 'Bald verfügbar',
  editionBadge: 'Pflegekassen-Lotse',
  counselingLabel: 'Pflegeberatung nach § 7a SGB XI',
  samplePlaceholderNumber: '[MUSTER-NR-KASSE]',
  channelLabels: {
    onlinePortalLabel: '1. Digitales Kassenportal (App/Web)',
    onlinePortalSub: 'Geschützter Direkt-Upload im Konto',
    onlineCodeLabel: '2. Online-Antwort mit Code',
    onlineCodeSub: 'Mit Antwort- oder Vorgangs-Code',
    briefpostLabel: '3. Briefpost (lose ohne Klammern)',
    briefpostSub: 'Druckbuchstaben, nur Kopien, nicht tackern',
    emailFaxLabel: '4. Geschäftsstelle / Sonstiges',
    emailFaxSub: 'Wichtig: Vollmachten NICHT per E-Mail!',
  },
  brandPrimaryColor: '#334155',
  brandSoftBg: '#F1F5F9',
  brandTextColor: '#334155',
  BrandLogo: PrivatMedicproofBrandLogo,
};

/**
 * EBENE 3: CARE_FUND_REGISTRY ("BARMER zuerst, modular erweiterbar")
 * Zentrales Konfigurations-Register für alle kassenspezifischen Texte, Versandwege,
 * Vollmachts-Regeln, Widerspruchs-Infos, offiziellen Markenfarben und Inline-SVG-BrandLogos.
 */
export const CARE_FUND_REGISTRY: Record<CareFundId, CareFundRegistryEntry> = {
  barmer: {
    careFundId: 'barmer',
    kassenId: 'barmer',
    displayName: 'BARMER Pflegekasse',
    shortName: 'BARMER',
    insuranceCategory: 'gesetzlich',
    assessorBody: 'Medizinischer Dienst (MD)',
    privateDistinctionHint:
      'Gutachter bei der BARMER Pflegekasse ist der Medizinische Dienst (MD). (Abgrenzung: MEDICPROOF prüft ausschließlich bei privaten Pflegeversicherungen.)',
    portalName: 'Meine BARMER (App / Web)',
    onlineUploadHint:
      'Direkt-Upload über „Meine BARMER“ (App oder Web): Im geschützten, eingeloggten Mitgliederbereich können Anträge und Unterlagen direkt hochgeladen werden (oft ohne erneute handschriftliche Unterschrift im eingeloggten Konto).',
    onlineCodeHint:
      'Online-Antwort mit Antwort-/Vorgangs-Code: Wenn Sie ein BARMER-Schreiben mit Antwort- oder Vorgangs-Code erhalten haben, können Sie Unterlagen gezielt zu diesem Vorgang online einreichen.',
    postalPrepRules: [
      'Unterlagen bitte lose einlegen – nicht klammern und nicht tackern (automatisierte Scan-Verarbeitung).',
      'Angaben gut lesbar in Druckbuchstaben ausfüllen und Versichertennummer auf jedem Blatt vermerken.',
      'Nur Kopien versenden (keine Original-Urkunden); bei Vertretung eine Kopie der Vorsorgevollmacht oder Betreuungsurkunde beilegen.',
    ],
    powerOfAttorneyEmailWarning:
      'Wichtige BARMER-Datenschutzregel für Vollmachten: Senden Sie Vorsorgevollmachten oder Betreuungsurkunden aus Datenschutzgründen NICHT per unverschlüsselter E-Mail! Nutzen Sie dafür den geschützten Upload über „Meine BARMER“, die Briefpost mit Unterschrift oder geben Sie diese in einer BARMER-Geschäftsstelle ab.',
    objectionRulesHint:
      '1-Monats-Widerspruchsfrist nach Bekanntgabe des BARMER-Bescheids: Einreichung schriftlich per Briefpost (mit Unterschrift), über das digitale Postfach in „Meine BARMER“ oder persönlich zur Niederschrift vor Ort in einer BARMER-Geschäftsstelle.',
    transparencyPortalHint:
      'Leistungsübersicht & Transparenz: Im Portal „Meine BARMER“ können Sie den Bearbeitungsstatus, Ihre aktuelle Leistungsübersicht sowie bewilligte Pflegebudgets jederzeit transparent einsehen.',
    isDefaultPrimary: true,
    isAvailableInMvp: true,
    availabilityBadge: 'Aktiv',
    editionBadge: 'BARMER-Edition',
    counselingLabel: 'BARMER Pflegeberatung nach § 7a SGB XI',
    samplePlaceholderNumber: '[MUSTER-NR-BARMER]',
    channelLabels: {
      onlinePortalLabel: '1. „Meine BARMER“ (App/Web)',
      onlinePortalSub: 'Geschützter Direkt-Upload im Konto',
      onlineCodeLabel: '2. Online-Antwort mit Code',
      onlineCodeSub: 'Direkt mit Antwort-Code vom Schreiben',
      briefpostLabel: '3. Briefpost (lose ohne Klammern)',
      briefpostSub: 'Druckbuchstaben, nur Kopien, nicht tackern',
      emailFaxLabel: '4. Geschäftsstelle / Sonstiges',
      emailFaxSub: 'Wichtig: Vollmachten NICHT per E-Mail!',
    },
    brandPrimaryColor: '#74B928',
    brandSoftBg: '#F2F9EC',
    brandTextColor: '#1F4E1E',
    BrandLogo: BarmerBrandLogo,
  },
  aok_bayern: {
    careFundId: 'aok_bayern',
    kassenId: 'aok_bayern',
    displayName: 'AOK Bayern',
    shortName: 'AOK Bayern',
    insuranceCategory: 'gesetzlich',
    assessorBody: 'Medizinischer Dienst (MD)',
    privateDistinctionHint:
      'Gutachter bei gesetzlichen Pflegekassen ist der Medizinische Dienst (MD). (Abgrenzung: MEDICPROOF gilt nur für die private Pflegeversicherung.)',
    portalName: 'Meine AOK (App / Web)',
    onlineUploadHint: 'Upload über das Online-Portal „Meine AOK“ im geschützten Mitgliederbereich.',
    onlineCodeHint: 'Online-Einreichung mit Vorgangsnummer über das Kassenportal.',
    postalPrepRules: [
      'Unterlagen lose ohne Heftklammern einlegen.',
      'Gut lesbar in Druckbuchstaben ausfüllen und Kopie der Vollmacht beifügen.',
    ],
    powerOfAttorneyEmailWarning:
      'Datenschutz-Hinweis: Vollmachten und sensible Gesundheitsunterlagen nicht per unverschlüsselter E-Mail senden, sondern über das Kassenportal, per Briefpost oder in der Geschäftsstelle.',
    objectionRulesHint: '1-Monats-Frist nach Bekanntgabe (schriftlich, über das Kassenportal oder vor Ort).',
    transparencyPortalHint: 'Leistungsübersicht im Online-Portal der Pflegekasse einsehbar.',
    isDefaultPrimary: false,
    isAvailableInMvp: false,
    availabilityBadge: 'Bald verfügbar',
    editionBadge: 'AOK Bayern',
    counselingLabel: 'Pflegeberatung nach § 7a SGB XI (AOK Bayern)',
    samplePlaceholderNumber: '[MUSTER-NR-AOK]',
    channelLabels: {
      onlinePortalLabel: '1. „Meine AOK“ (App/Web)',
      onlinePortalSub: 'Geschützter Direkt-Upload im Konto',
      onlineCodeLabel: '2. Online-Antwort mit Code',
      onlineCodeSub: 'Direkt mit Vorgangs-Code einreichen',
      briefpostLabel: '3. Briefpost (lose ohne Klammern)',
      briefpostSub: 'Druckbuchstaben, nur Kopien, nicht tackern',
      emailFaxLabel: '4. Geschäftsstelle / Sonstiges',
      emailFaxSub: 'Wichtig: Vollmachten NICHT per E-Mail!',
    },
    brandPrimaryColor: '#005E3F',
    brandSoftBg: '#EBF4F0',
    brandTextColor: '#005E3F',
    BrandLogo: AokBayernBrandLogo,
  },
  tk: {
    careFundId: 'tk',
    kassenId: 'tk',
    displayName: 'Techniker Krankenkasse (TK)',
    shortName: 'TK',
    insuranceCategory: 'gesetzlich',
    assessorBody: 'Medizinischer Dienst (MD)',
    privateDistinctionHint:
      'Gutachter bei gesetzlichen Pflegekassen ist der Medizinischer Dienst (MD). (MEDICPROOF nur bei PKV.)',
    portalName: 'Meine TK (App / Web)',
    onlineUploadHint: 'Upload über „Meine TK“ im eingeloggten Mitgliederbereich.',
    onlineCodeHint: 'Online-Dokumentenupload mit Vorgangszuordnung.',
    postalPrepRules: ['Unterlagen lose ohne Klammern einlegen.', 'Kopie der Vollmacht beilegen.'],
    powerOfAttorneyEmailWarning:
      'Vollmachten aus Datenschutzgründen nicht per unverschlüsselter E-Mail senden, sondern über das Kassenportal oder per Brief.',
    objectionRulesHint: '1-Monats-Frist nach Bekanntgabe des Bescheids.',
    transparencyPortalHint: 'Leistungsübersicht im digitalen Kassenportal.',
    isDefaultPrimary: false,
    isAvailableInMvp: false,
    availabilityBadge: 'Bald verfügbar',
    editionBadge: 'TK-Edition',
    counselingLabel: 'Pflegeberatung nach § 7a SGB XI (TK)',
    samplePlaceholderNumber: '[MUSTER-NR-TK]',
    channelLabels: {
      onlinePortalLabel: '1. „Meine TK“ (App/Web)',
      onlinePortalSub: 'Geschützter Direkt-Upload im Konto',
      onlineCodeLabel: '2. Online-Antwort mit Code',
      onlineCodeSub: 'Direkt mit Vorgangs-Code einreichen',
      briefpostLabel: '3. Briefpost (lose ohne Klammern)',
      briefpostSub: 'Druckbuchstaben, nur Kopien, nicht tackern',
      emailFaxLabel: '4. Geschäftsstelle / Sonstiges',
      emailFaxSub: 'Wichtig: Vollmachten NICHT per E-Mail!',
    },
    brandPrimaryColor: '#009EE3',
    brandSoftBg: '#EBF7FD',
    brandTextColor: '#004C73',
    BrandLogo: TkBrandLogo,
  },
  dak: {
    careFundId: 'dak',
    kassenId: 'dak',
    displayName: 'DAK-Gesundheit',
    shortName: 'DAK',
    insuranceCategory: 'gesetzlich',
    assessorBody: 'Medizinischer Dienst (MD)',
    privateDistinctionHint:
      'Gutachter bei gesetzlichen Pflegekassen ist der Medizinische Dienst (MD). (MEDICPROOF nur bei PKV.)',
    portalName: 'Meine DAK (App / Web)',
    onlineUploadHint: 'Upload über „Meine DAK“ im eingeloggten Bereich.',
    onlineCodeHint: 'Online-Antwort mit Vorgangsreferenz.',
    postalPrepRules: ['Unterlagen lose ohne Klammern einlegen.', 'Kopie der Vollmacht beilegen.'],
    powerOfAttorneyEmailWarning:
      'Vollmachten aus Datenschutzgründen nicht per unverschlüsselter E-Mail senden, sondern über das Portal oder per Brief.',
    objectionRulesHint: '1-Monats-Frist nach Bekanntgabe des Bescheids.',
    transparencyPortalHint: 'Leistungsübersicht im Kassenportal.',
    isDefaultPrimary: false,
    isAvailableInMvp: false,
    availabilityBadge: 'Bald verfügbar',
    editionBadge: 'DAK-Edition',
    counselingLabel: 'Pflegeberatung nach § 7a SGB XI (DAK)',
    samplePlaceholderNumber: '[MUSTER-NR-DAK]',
    channelLabels: {
      onlinePortalLabel: '1. „Meine DAK“ (App/Web)',
      onlinePortalSub: 'Geschützter Direkt-Upload im Konto',
      onlineCodeLabel: '2. Online-Antwort mit Code',
      onlineCodeSub: 'Direkt mit Vorgangs-Code einreichen',
      briefpostLabel: '3. Briefpost (lose ohne Klammern)',
      briefpostSub: 'Druckbuchstaben, nur Kopien, nicht tackern',
      emailFaxLabel: '4. Geschäftsstelle / Sonstiges',
      emailFaxSub: 'Wichtig: Vollmachten NICHT per E-Mail!',
    },
    brandPrimaryColor: '#007AC2',
    brandSoftBg: '#EBF4FB',
    brandTextColor: '#007AC2',
    BrandLogo: DakBrandLogo,
  },
  privat: PRIVAT_MEDICPROOF_ENTRY,
} as Record<CareFundId, CareFundRegistryEntry>;

// Non-enumerable backward-compatible aliases so Object.values(CARE_FUND_REGISTRY) yields the exact 5 brand entries
Object.defineProperties(CARE_FUND_REGISTRY, {
  pkv_medicproof: {
    value: {
      ...PRIVAT_MEDICPROOF_ENTRY,
      careFundId: 'pkv_medicproof',
      kassenId: 'pkv_medicproof',
    },
    enumerable: false,
    configurable: true,
  },
  bkk_ikk: {
    value: BKK_IKK_FALLBACK_ENTRY,
    enumerable: false,
    configurable: true,
  },
  sonstige: {
    value: SONSTIGE_FALLBACK_ENTRY,
    enumerable: false,
    configurable: true,
  },
});

export const KASSEN_CONFIG: Record<KassenId, KassenConfigEntry> = CARE_FUND_REGISTRY;

export function getCareFundConfig(careFundIdOrProvider?: CareFundId | InsuranceProvider | string): CareFundRegistryEntry {
  if (!careFundIdOrProvider) {
    return CARE_FUND_REGISTRY.barmer;
  }
  const directKey = careFundIdOrProvider as CareFundId;
  if (CARE_FUND_REGISTRY[directKey]) {
    return CARE_FUND_REGISTRY[directKey];
  }
  const normalized = String(careFundIdOrProvider).toLowerCase();
  if (normalized.includes('barmer')) return CARE_FUND_REGISTRY.barmer;
  if (normalized.includes('aok')) return CARE_FUND_REGISTRY.aok_bayern;
  if (normalized.includes('tk') || normalized.includes('techniker')) return CARE_FUND_REGISTRY.tk;
  if (normalized.includes('dak')) return CARE_FUND_REGISTRY.dak;
  if (normalized.includes('bkk') || normalized.includes('ikk')) return CARE_FUND_REGISTRY.bkk_ikk;
  if (normalized.includes('privat') || normalized.includes('pkv') || normalized.includes('medicproof')) {
    return CARE_FUND_REGISTRY.privat;
  }
  return CARE_FUND_REGISTRY.barmer;
}

export function getKassenConfig(kassenIdOrProvider?: KassenId | InsuranceProvider | string): KassenConfigEntry {
  return getCareFundConfig(kassenIdOrProvider);
}

export interface NbaGradeThreshold {
  grade: CareGrade;
  minPoints: number;
  maxPointsExclusive: number | null;
  rangeLabel: string;
  officialDescription: string;
}

export const NBA_GRADE_THRESHOLDS: NbaGradeThreshold[] = [
  {
    grade: 1,
    minPoints: 12.5,
    maxPointsExclusive: 27,
    rangeLabel: '12,5 bis unter 27 Punkte',
    officialDescription: 'Geringe Beeinträchtigungen der Selbstständigkeit oder der Fähigkeiten',
  },
  {
    grade: 2,
    minPoints: 27,
    maxPointsExclusive: 47.5,
    rangeLabel: '27 bis unter 47,5 Punkte',
    officialDescription: 'Erhebliche Beeinträchtigungen der Selbstständigkeit oder der Fähigkeiten',
  },
  {
    grade: 3,
    minPoints: 47.5,
    maxPointsExclusive: 70,
    rangeLabel: '47,5 bis unter 70 Punkte',
    officialDescription: 'Schwere Beeinträchtigungen der Selbstständigkeit oder der Fähigkeiten',
  },
  {
    grade: 4,
    minPoints: 70,
    maxPointsExclusive: 90,
    rangeLabel: '70 bis unter 90 Punkte',
    officialDescription: 'Schwerste Beeinträchtigungen der Selbstständigkeit oder der Fähigkeiten',
  },
  {
    grade: 5,
    minPoints: 90,
    maxPointsExclusive: 100.1,
    rangeLabel: '90 bis 100 Punkte',
    officialDescription: 'Schwerste Beeinträchtigungen mit besonderen Anforderungen an die pflegerische Versorgung',
  },
];

export interface ConsentState {
  mvpAcknowledged: boolean;
  healthDataConsentArt9: boolean;
  caregiverAuthorityConfirmed: boolean;
  consentedAt: string | null;
}

export interface InterviewAnswerMap {
  [questionId: string]: number; // 0 = selbstständig, 1 = überwiegend selbstständig, 2 = überwiegend unselbstständig, 3 = unselbstständig
}

export interface ModuleExampleMap {
  [questionId: string]: string; // Konkrete Alltagsbeispiele & Verschlechterungen für den Gutachter-Spickzettel
}

export type DocumentFolderId =
  | 'fach_1_bescheide_gutachten'
  | 'fach_2_antraege_vollmachten'
  | 'fach_3_medizin_alltagshilfen'
  | 'fach_4_rechnungen_budgets'
  | 'fach_5_telefon_email_notizen';

export interface DocumentFolderMeta {
  id: DocumentFolderId;
  number: number;
  title: string;
  shortTitle: string;
  description: string;
  examples: string;
}

export const DOCUMENT_FOLDERS: DocumentFolderMeta[] = [
  {
    id: 'fach_1_bescheide_gutachten',
    number: 1,
    title: 'Fach 1: Bescheide & Gutachten',
    shortTitle: '1. Bescheide & Gutachten',
    description: 'Pflegegrad-Bescheide der BARMER Pflegekasse sowie Gutachten des Medizinischen Dienstes (MD).',
    examples: 'BARMER-Leistungsbescheid, MD-Pflegegutachten (Modulwerte zum Abgleich), Ablehnungsbescheid',
  },
  {
    id: 'fach_2_antraege_vollmachten',
    number: 2,
    title: 'Fach 2: Anträge & Vollmachten',
    shortTitle: '2. Anträge & Vollmachten',
    description: 'Vorsorgevollmacht, Betreuungsurkunde, Höherstufungs- oder Umbauanträge (Vollmachten nicht per E-Mail senden!).',
    examples: 'Vorsorgevollmacht (Upload über „Meine BARMER“ oder per Brief), Höherstufungsantrag, Widerspruch',
  },
  {
    id: 'fach_3_medizin_alltagshilfen',
    number: 3,
    title: 'Fach 3: Medizin & Alltagshilfen',
    shortTitle: '3. Medizin & Alltagshilfen',
    description: '10–14-Tage-Pflegetagebuch, aktueller Medikamentenplan, Arzt- und Krankenhausberichte, Hilfsmittel.',
    examples: '10–14-Tage-Pflegetagebuch, Bundeseinheitlicher Medikationsplan, Entlassbrief',
  },
  {
    id: 'fach_4_rechnungen_budgets',
    number: 4,
    title: 'Fach 4: Rechnungen, Belege & Budgets',
    shortTitle: '4. Rechnungen & Budgets',
    description: 'Belege für den 131 € Entlastungsbetrag, Kostenvoranschläge Badumbau (bis 4.180 €), Leistungsübersicht aus „Meine BARMER“.',
    examples: 'Quittungen Alltagsbegleitung, Angebot Badumbau, BARMER-Leistungsübersicht',
  },
  {
    id: 'fach_5_telefon_email_notizen',
    number: 5,
    title: 'Fach 5: Telefon- & E-Mail-Notizen',
    shortTitle: '5. Telefon & E-Mail',
    description: 'Alle 30-Sekunden-Gesprächsprotokolle mit der BARMER Pflegekasse, dem Medizinischen Dienst (MD) oder Beratungsstellen.',
    examples: 'BARMER-Rückrufnotiz, Vorgangs-/Antwort-Code, Terminankündigung des MD',
  },
];

export interface DocumentItem {
  id: string;
  folderId: DocumentFolderId;
  title: string;
  status: 'vorhanden' | 'in_arbeit' | 'fehlt';
  updatedAt: string;
  hint: string;
  requiredFor?: ('begutachtung' | 'widerspruch' | 'alltag')[];
  jargonTerm?: string;
  jargonExplanation?: string;
}

export interface CallLogItem {
  id: string;
  date: string;
  contactPartner: string;
  channel: 'Telefonat' | 'E-Mail' | 'Vor-Ort / Brief';
  keyTakeaway: string;
  nextStepDeadline: string;
}

export type CareSupportType =
  | 'Anleitung / Aufsicht'
  | 'Teilweise Übernahme'
  | 'Vollständige Übernahme'
  | 'Unterstützung & Begleitung';

export interface CareNoteItem {
  id: string;
  date: string;
  timeOfDay?: string; // z. B. "07:30 Uhr" oder "02:15 Uhr (nachts)" für das 10-14-Tage-Pflegetagebuch
  area:
    | 'Mobilität'
    | 'Kognition & Verhalten'
    | 'Selbstversorgung'
    | 'Medikamente & Therapie'
    | 'Alltagsleben';
  title: string; // Aktivität
  supportType?: CareSupportType; // Art der Hilfeleistung inkl. Anleitung/Aufsicht
  description: string;
  timeSpentMinutes: number; // Zeitaufwand
  helperPerson?: string; // Helfende Person
}

export interface ApplicationTrackingState {
  submissionChannel: SubmissionChannel;
  submissionDate: string; // YYYY-MM-DD
  responseCode?: string; // Optionaler BARMER Antwort-/Vorgangs-Code
  prepChecklist: {
    medicationPlanReady: boolean;
    medicalReportsCopied: boolean;
    cheatSheetPrinted: boolean;
    companionInformed: boolean;
  };
  outcomeStatus: ApplicationOutcomeStatus;
  decisionDate: string; // YYYY-MM-DD
  approvedGrade: CareGrade;
}

export interface HomePackageConfig {
  useCareAllowance: boolean; // Pflegegeld § 37 SGB XI
  useOutpatientService: boolean; // Pflegesachleistungen § 36 SGB XI
  useReliefBudget: boolean; // 131 € monatlich Entlastungsbetrag § 45b SGB XI
  conversionPercent: 0 | 20 | 40; // Umwandlungsanspruch § 45a Abs. 4 SGB XI (bis zu 40 % ungenutzter Sachleistungen)
  useConsumablesBudget: boolean; // 42 € monatlich Pflegehilfsmittel zum Verbrauch § 40 Abs. 2 SGB XI
  useEmergencyCallSystem: boolean; // 25,50 € monatlich Hausnotruf
  useHomeAdaptation: boolean; // bis 4.180 € Wohnumfeldverbessernde Maßnahmen § 40 Abs. 4 SGB XI
  useBavarianCareAllowance: boolean; // 1.000 € / Jahr Bayerisches Landespflegegeld (ab PG 2)
  useRespiteCare: boolean; // Verhinderungs-/Kurzzeitpflege (bis 3.539 € Gemeinsamer Jahresbetrag)
  estimatedMonthlyCareNeedEur: number; // Geschätzter monatlicher Gesamtbedarf für Hilfe/Pflege zu Hause
  plannedAdaptationNotes: string;
  lastSituationEvent?: 'pflegegrad_erhoeht' | 'sturz_krankenhaus' | 'angehoeriger_faellt_aus' | null;
}

export interface CareCaseChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  createdAtIso: string;
  sources?: Array<{ title: string; uri: string }>;
}

export type LocalHelpCategoryId =
  | 'alltagshilfe'
  | 'pflegedienst'
  | 'tagespflege'
  | 'pflegeberatung';

export type ContactedLocalServiceStatus =
  | 'kapazitaet_frei'
  | 'warteliste_rueckruf'
  | 'keine_kapazitaet';

export interface ContactedLocalServiceEntry {
  id: string;
  serviceName: string;
  category: LocalHelpCategoryId;
  categoryLabel: string;
  budgetLabel: string;
  plz: string;
  address: string;
  phone: string | null;
  mapsUrl: string;
  checkedQuestions: string[];
  status: ContactedLocalServiceStatus;
  notes: string;
  contactedAt: string;
}

/**
 * EBENE 2: CareCase (Vollständig isolierter Pflegefall innerhalb eines Accounts)
 * Hält eigene Rolle, zugewiesene Pflegekasse (careFundId), Pflegegrad, NBA-Ergebnisse,
 * 25-Tage-Timer, eigene 5 Dokumenten-Fächer und eigenen Gemini-Gesprächsverlauf (chatHistory).
 */
export interface CareProfile {
  id: string;
  displayLabel?: string; // Anzeigelabel im Fall-Wechsler, z. B. "Mutter (Beispiel)" oder "Eigener Fall"
  role?: UserRole; // Fall-spezifische Rolle: 'self' (Selbst-Nutzer) vs. 'caregiver' (Angehöriger)
  careFundId?: CareFundId; // Zugewiesene Pflegekasse aus CARE_FUND_REGISTRY (Standard: 'barmer')
  kassenId?: KassenId;
  isDemoCase?: boolean;
  name: string;
  birthDate: string;
  age: number;
  streetAddress: string;
  postalCodeCity: string;
  regionLabel: string;
  relationship: string;
  recipientRelation?: OnboardingRecipientChoice;
  pressingNeed?: OnboardingPressingNeedChoice;
  isOverwhelmedStart?: boolean;
  insuranceCategory: InsuranceCategory;
  insuranceProvider: InsuranceProvider;
  insuranceNumber: string;
  currentCareGrade: CareGrade;
  currentCareGradeStatus: CareGradeInputStatus;
  worseningStatus: WorseningStatus;
  worseningSummary: string;
  targetGoal: string;
  hasPowerOfAttorney: boolean;
  caregiverName: string;
  interviewCursor: number; // 0 = Kassen-Weiche, 1..8 = Alltags-Check, 9 = Antrag & Spickzettel, 10 = Begleitung bis zum Ziel
  interviewAnswers: InterviewAnswerMap;
  moduleExamples: ModuleExampleMap;
  applicationTracking: ApplicationTrackingState;
  documents: DocumentItem[];
  callLogs: CallLogItem[];
  notes: CareNoteItem[];
  homePackage: HomePackageConfig;
  chatHistory?: CareCaseChatMessage[];
  contactedServices?: ContactedLocalServiceEntry[];
}

export interface CareCase extends CareProfile {
  displayLabel: string;
  role: UserRole;
  careFundId: CareFundId;
  kassenId: KassenId;
  chatHistory: CareCaseChatMessage[];
  contactedServices?: ContactedLocalServiceEntry[];
}

/**
 * EBENE 1: AccountState (Vorbereitet für spätere EU-Datenbank & Auth)
 * Hält den aktuellen Nutzer (im MVP lokaler Test-Account mit Platzhalter für Auth-ID/Login),
 * globale Einstellungen (Große Schrift, Auto-Vorlesen) sowie activeCaseId und cases (CareCase[]).
 */
export interface AccountAuthPlaceholder {
  accountId: string;
  authStatus: 'local_mvp_account' | 'authenticated_eu_cloud';
  displayName: string;
  emailPlaceholder: string;
  euRegionHint: string;
}

export interface AccountGlobalSettings {
  highContrastLargeText: boolean;
  autoReadAloud: boolean;
  coCaregiverViewMode: boolean;
}

export interface AccountState {
  account: AccountAuthPlaceholder;
  settings: AccountGlobalSettings;
  consent: ConsentState;
  activeCaseId: string;
  cases: CareCase[];
  /**
   * Speichert, ob die interaktive 3-Punkte-Wert-Tour im Tab „Heute“ bereits abgeschlossen wurde.
   */
  hasCompletedTour: boolean;
  /**
   * REGULATORISCH ISOLIERTER DiGA-THERAPIE-KERN FÜR DEN PFLEGENDEN ANGEHÖRIGEN SELBST:
   * Lebt strikt auf Account-Ebene (außerhalb von CareCase[]) und ist durch die KI-Firewall
   * zu 100 % von Gemini-Chat und Smart-Capture abgeschirmt.
   */
  caregiverTherapy: CaregiverTherapyState;
}

export type NbaModuleId =
  | 'modul_1_mobilitaet'
  | 'modul_2_kognition'
  | 'modul_3_verhalten'
  | 'modul_4_selbstversorgung'
  | 'modul_5_krankheit_therapie'
  | 'modul_6_alltagsleben';

export interface InterviewQuestion {
  id: string;
  moduleId: NbaModuleId;
  moduleNumber: number;
  moduleShortTitle: string;
  moduleWeightLabel: string;
  isHighWeight?: boolean;
  everydayQuestion: string;
  everydaySubtitle: string;
  weeklyAverageHint: string;
  examplePlaceholder: string;
  jargonLabel: string;
  jargonTooltip: string;
  weight: number;
  options: {
    value: number;
    scaleLabel: 'Selbstständig' | 'Überwiegend selbstständig' | 'Überwiegend unselbstständig' | 'Unselbstständig';
    everydayTitle: string;
    description: string;
  }[];
}

export const INSURANCE_PROVIDERS: InsuranceProvider[] = [
  'BARMER Pflegekasse',
  'AOK Bayern',
  'Techniker Krankenkasse (TK)',
  'DAK-Gesundheit',
  'BKK / IKK Bayern',
  'Private Pflegeversicherung (PKV / Beihilfe)',
  'Sonstige Pflegekasse',
];

export const INTERVIEW_QUESTIONS: InterviewQuestion[] = [
  {
    id: 'm1_transfer_walking',
    moduleId: 'modul_1_mobilitaet',
    moduleNumber: 1,
    moduleShortTitle: 'Mobilität & Bewegung',
    moduleWeightLabel: '10 % Anteil am Gesamtergebnis',
    everydayQuestion: 'Wie klappt das Aufstehen aus dem Bett und das Gehen innerhalb der Wohnung?',
    everydaySubtitle:
      'Denken Sie an den gesamten Tag und die Nacht – etwa wenn es im Halbdunkeln zur Toilette geht.',
    weeklyAverageHint:
      'Wichtig: Bewerten Sie den durchschnittlichen Wochenverlauf. Wenn das Aufstehen an 4 von 7 Tagen nur mit Abstützen klappt, zählt dieser Hilfebedarf – nicht der seltene „gute Tag“.',
    examplePlaceholder:
      'Beispiel aus Ihrem Alltag: „Morgens und nachts starker Schwindel; ohne Festhalten am Arm droht Sturz vor dem Bad.“',
    jargonLabel: 'NBA Modul 1: Mobilität (§ 15 SGB XI – 10 % Gewichtung)',
    jargonTooltip:
      'Modul 1 des Neuen Begutachtungsassessments (NBA) prüft Positionswechsel im Bett, Halten einer stabilen Sitzposition, Umsetzen sowie Fortbewegen innerhalb des Wohnbereichs.',
    weight: 5,
    options: [
      {
        value: 0,
        scaleLabel: 'Selbstständig',
        everydayTitle: 'Klappt allein und sicher (auch mit Rollator/Gehstock)',
        description: 'Die Person benötigt beim Aufstehen, Hinsetzen und Gehen in der Wohnung keine andere Person.',
      },
      {
        value: 1,
        scaleLabel: 'Überwiegend selbstständig',
        everydayTitle: 'Kleine Handreichung oder Sicherheitsbegleitung nötig',
        description: 'Jemand muss z. B. den Rollator bereitstellen, die Hand reichen oder zur Sturzvermeidung danebenstehen.',
      },
      {
        value: 2,
        scaleLabel: 'Überwiegend unselbstständig',
        everydayTitle: 'Kräftiges Hochziehen oder Stützen bei fast jedem Weg',
        description: 'Die Person kann nur noch wenig eigene Kraft einsetzen und muss körperlich gestützt oder geführt werden.',
      },
      {
        value: 3,
        scaleLabel: 'Unselbstständig',
        everydayTitle: 'Vollständiges Heben, Umsetzen oder Bettlägerigkeit',
        description: 'Ohne vollständige körperliche Übernahme durch Helfer ist kein Aufstehen oder Fortbewegen möglich.',
      },
    ],
  },
  {
    id: 'm1_stairs',
    moduleId: 'modul_1_mobilitaet',
    moduleNumber: 1,
    moduleShortTitle: 'Mobilität & Treppen',
    moduleWeightLabel: '10 % Anteil am Gesamtergebnis',
    everydayQuestion: 'Wie werden Treppenstufen im Haus oder am Wohnungseingang bewältigt?',
    everydaySubtitle:
      'Bereits wenige Stufen zum Aufzug, in den ersten Stock oder vor der Haustür sind entscheidend.',
    weeklyAverageHint:
      'Tipp für den Gutachtertermin: Führen Sie beim Besuch kein einmaliges „Kraftakt-Treppensteigen“ vor, das im normalen Wochenalltag zu gefährlich wäre.',
    examplePlaceholder:
      'Beispiel aus Ihrem Alltag: „Die 14 Stufen ins Schlafzimmer gelingen abends nur noch mit beidseitigem Festhalten und Absicherung von hinten.“',
    jargonLabel: 'NBA Modul 1.5: Treppensteigen (§ 15 SGB XI)',
    jargonTooltip:
      'Bewertet wird ausschließlich, ob Treppen ohne personelle Hilfe überwunden werden können. Technische Hilfen wie ein Treppenlift, der von Dritten bedient werden muss, gelten als Hilfebedarf.',
    weight: 5,
    options: [
      {
        value: 0,
        scaleLabel: 'Selbstständig',
        everydayTitle: 'Treppensteigen gelingt allein am Geländer',
        description: 'Auch langsames Steigen Stufe für Stufe ohne Begleitperson gilt als selbstständig.',
      },
      {
        value: 1,
        scaleLabel: 'Überwiegend selbstständig',
        everydayTitle: 'Begleitung direkt davor oder dahinter wegen Sturzgefahr',
        description: 'Steigt selbst, braucht aber zwingend eine Person zur Absicherung oder Anleitung.',
      },
      {
        value: 2,
        scaleLabel: 'Überwiegend unselbstständig',
        everydayTitle: 'Aktives Stützen und Festhalten bei jeder Stufe nötig',
        description: 'Ohne kräftiges Unterhaken oder Abstützen an einer Hilfsperson sind Stufen nicht machbar.',
      },
      {
        value: 3,
        scaleLabel: 'Unselbstständig',
        everydayTitle: 'Treppensteigen ist gar nicht mehr möglich',
        description: 'Muss getragen oder im Rollstuhl/Lift durch eine andere Person transportiert werden.',
      },
    ],
  },
  {
    id: 'm2_cognition',
    moduleId: 'modul_2_kognition',
    moduleNumber: 2,
    moduleShortTitle: 'Orientierung & Verstehen',
    moduleWeightLabel: '15 % Anteil (höherer Wert aus Modul 2 oder 3 zählt)',
    everydayQuestion: 'Wie gut gelingen zeitliche Orientierung, Erinnern und das Erkennen von Gefahren im Alltag?',
    everydaySubtitle:
      'Werden Termine, Mahlzeiten oder Namen verwechselt? Werden Risiken wie Herdplatten oder Stolperfallen übersehen?',
    weeklyAverageHint:
      'Gerade bei beginnender Demenz oder Vergesslichkeit schwankt die Tagesform stark. Schildern Sie typische Verwechslungen aus den letzten 4 Wochen.',
    examplePlaceholder:
      'Beispiel aus Ihrem Alltag: „Vergisst oft, ob mittags schon gegessen wurde; lässt Haustür offen stehen und findet Briefe nicht mehr.“',
    jargonLabel: 'NBA Modul 2: Kognitive und kommunikative Fähigkeiten (15 % Gewichtung)',
    jargonTooltip:
      'Modul 2 umfasst Erkennen von Personen, örtliche/zeitliche Orientierung, Erinnern, Steuern von mehrschrittigen Alltagshandlungen, Entscheidungen im Alltag und Verstehen von Aufforderungen.',
    weight: 10,
    options: [
      {
        value: 0,
        scaleLabel: 'Selbstständig',
        everydayTitle: 'Geistig voll orientiert und sicher bei Entscheidungen',
        description: 'Überblickt Tageszeiten, Termine, Gespräche und Gefahren im Haushalt zuverlässig selbst.',
      },
      {
        value: 1,
        scaleLabel: 'Überwiegend selbstständig',
        everydayTitle: 'Im Alltag manchmal vergesslich oder unsicher',
        description: 'Braucht gelegentliche Erinnerung an Termine, Uhrzeiten oder komplexe Abläufe.',
      },
      {
        value: 2,
        scaleLabel: 'Überwiegend unselbstständig',
        everydayTitle: 'Häufig desorientiert – Risiken werden oft nicht erkannt',
        description: 'Verliert mitten im Tun den Faden; braucht tägliche Anleitung und Aufsicht bei Entscheidungen.',
      },
      {
        value: 3,
        scaleLabel: 'Unselbstständig',
        everydayTitle: 'Fast durchgehend auf Orientierungshilfe und Aufsicht angewiesen',
        description: 'Findet sich zeitlich/örtlich kaum zurecht und kann Gefahren im Alltag nicht mehr einschätzen.',
      },
    ],
  },
  {
    id: 'm3_behavior',
    moduleId: 'modul_3_verhalten',
    moduleNumber: 3,
    moduleShortTitle: 'Unruhe, Ängste & Nacht',
    moduleWeightLabel: '15 % Anteil (höherer Wert aus Modul 2 oder 3 zählt)',
    everydayQuestion: 'Treten nächtliche Unruhe, Ängste, Antriebslosigkeit oder Abwehr von Hilfe auf?',
    everydaySubtitle:
      'Zum Beispiel: Häufiges Rufen in der Nacht, Umherwandern, starke Niedergeschlagenheit oder Ablehnung beim Waschen.',
    weeklyAverageHint:
      'Hier zählt im NBA die Häufigkeit im Wochendurchschnitt (selten, 1–3 Mal pro Woche oder fast täglich). Notieren Sie vor allem nächtliche Einsätze!',
    examplePlaceholder:
      'Beispiel aus Ihrem Alltag: „Wacht 3–4 Mal pro Woche nachts gegen 2 Uhr ängstlich auf, ruft nach Angehörigen und findet nicht allein zurück ins Bett.“',
    jargonLabel: 'NBA Modul 3: Verhaltensweisen und psychische Problemlagen (15 % Gewichtung)',
    jargonTooltip:
      'In Modul 3 bewertet der Gutachter, wie oft personelle Unterstützung wegen motorischer Unruhe, nächtlicher Unruhe, Ängsten, Antriebslosigkeit oder Abwehr pflegerischer Maßnahmen nötig ist.',
    weight: 10,
    options: [
      {
        value: 0,
        scaleLabel: 'Selbstständig',
        everydayTitle: 'Ausgeglichen, ruhiger Schlaf ohne besondere Krisen',
        description: 'Keine regelmäßige Beruhigung oder nächtliche Betreuung durch andere Personen nötig.',
      },
      {
        value: 1,
        scaleLabel: 'Überwiegend selbstständig',
        everydayTitle: 'Einzelne unruhige Nächte oder Ängste (ca. 1–2 Mal pro Woche)',
        description: 'Gelegentliches Zureden, Beruhigen oder Begleiten in der Nacht erforderlich.',
      },
      {
        value: 2,
        scaleLabel: 'Überwiegend unselbstständig',
        everydayTitle: 'Mehrmals pro Woche nächtliche Unruhe, Ängste oder Abwehr',
        description: 'Angehörige müssen mehrmals wöchentlich nachts aufstehen, beruhigen oder geduldig zur Pflege motivieren.',
      },
      {
        value: 3,
        scaleLabel: 'Unselbstständig',
        everydayTitle: 'Täglich oder jede Nacht intensiver Betreuungs- und Beruhigungsbedarf',
        description: 'Tägliche starke Unruhe, Panik, Umherirren oder massive Abwehr von notwendiger Körperpflege.',
      },
    ],
  },
  {
    id: 'm4_washing_dressing',
    moduleId: 'modul_4_selbstversorgung',
    moduleNumber: 4,
    moduleShortTitle: 'Körperpflege & Ankleiden',
    moduleWeightLabel: '40 % Anteil – Wichtigster Bereich für den Pflegegrad!',
    isHighWeight: true,
    everydayQuestion: 'Wie viel Hilfe wird beim Duschen, Waschen am Waschbecken und beim An-/Ausziehen benötigt?',
    everydaySubtitle:
      'Besonders wichtig (40 % Gesamtgewicht!): Zählen Sie auch das Bereitlegen von Kleidung, Waschen von Rücken/Füßen und Abtrocknen mit.',
    weeklyAverageHint:
      'Viele Betroffene sagen aus Stolz beim Gutachter „Ich wasche mich noch selbst!“, obwohl Angehörige beim Einstieg in die Dusche, bei Füßen und Rücken helfen.',
    examplePlaceholder:
      'Beispiel aus Ihrem Alltag: „Kann Gesicht und Hände am Waschbecken selbst waschen, braucht aber beim Duschen, Füße/Rücken waschen und Strümpfe anziehen komplette Hilfe.“',
    jargonLabel: 'NBA Modul 4.1–4.7: Selbstversorgung – Körperpflege & Kleidung (40 % Gesamtgewicht)',
    jargonTooltip:
      'Modul 4 (Selbstversorgung) macht allein 40 % der Gesamtpunkte für den Pflegegrad nach SGB XI aus. Schon regelmäßige Teilhilfe beim Waschen des Unterkörpers und Ankleiden bringt entscheidende Punkte.',
    weight: 22,
    options: [
      {
        value: 0,
        scaleLabel: 'Selbstständig',
        everydayTitle: 'Duschen, Waschen und Anziehen klappen komplett allein',
        description: 'Keine Hilfe im Badezimmer oder bei der Kleiderauswahl notwendig.',
      },
      {
        value: 1,
        scaleLabel: 'Überwiegend selbstständig',
        everydayTitle: 'Kleidung bereitlegen, Hilfe beim Rücken, Füßen oder Verschlüssen',
        description: 'Wäscht Oberkörper selbst, braucht aber Hilfe beim Einstieg in die Dusche, bei Füßen, Knöpfen oder Schuhen.',
      },
      {
        value: 2,
        scaleLabel: 'Überwiegend unselbstständig',
        everydayTitle: 'Überwiegende Hilfe beim Waschen, Duschen und Ankleiden',
        description: 'Kann nur noch kleine Teilaufgaben (z. B. Hände/Gesicht waschen) selbst übernehmen.',
      },
      {
        value: 3,
        scaleLabel: 'Unselbstständig',
        everydayTitle: 'Komplette Übernahme von Körperpflege und Ankleiden',
        description: 'Vollständiges Waschen, Duschen, Abtrocknen und An-/Auskleiden durch eine Pflegeperson.',
      },
    ],
  },
  {
    id: 'm4_toilet_nutrition',
    moduleId: 'modul_4_selbstversorgung',
    moduleNumber: 4,
    moduleShortTitle: 'Toilettengang, Essen & Trinken',
    moduleWeightLabel: '40 % Anteil – Wichtigster Bereich für den Pflegegrad!',
    isHighWeight: true,
    everydayQuestion: 'Welche Unterstützung ist beim Toilettengang, bei Inkontinenz oder beim Essen und Trinken nötig?',
    everydaySubtitle:
      'Auch das Richten von Kleidern/Vorlagen nach der Toilette, das Kleinschneiden von Essen und das Erinnern ans Trinken zählen voll.',
    weeklyAverageHint:
      'Achten Sie auf den Wochendurchschnitt: Muss täglich ans ausreichende Trinken erinnert werden oder gehen Vorlagenwechsel nicht mehr allein?',
    examplePlaceholder:
      'Beispiel aus Ihrem Alltag: „Inkontinenzvorlagen müssen 3x täglich gewechselt und Kleidung gerichtet werden; Fleisch muss mundgerecht geschnitten und ans Trinken erinnert werden.“',
    jargonLabel: 'NBA Modul 4.8–4.12: Ernährung, Flüssigkeit & Ausscheidung (Teil der 40 % Gewichtung)',
    jargonTooltip:
      'Im NBA Modul 4 haben Toilettengang und die Bewältigung einer Harn-/Stuhlinkontinenz sowie mundgerechte Nahrungszubereitung eine sehr hohe Einzelpunktzahl.',
    weight: 18,
    options: [
      {
        value: 0,
        scaleLabel: 'Selbstständig',
        everydayTitle: 'Toilettengang, Essen und Trinken ohne fremde Hilfe',
        description: 'Geht allein zur Toilette, versorgt sich hygienisch selbst und isst/trinkt ausreichend.',
      },
      {
        value: 1,
        scaleLabel: 'Überwiegend selbstständig',
        everydayTitle: 'Essen zerkleinern, ans Trinken erinnern oder Vorlagen anreichen',
        description: 'Braucht Vorbereitung beim Essen, Kontrolle der Trinkmenge oder leichte Hilfe bei Inkontinenzeinlagen.',
      },
      {
        value: 2,
        scaleLabel: 'Überwiegend unselbstständig',
        everydayTitle: 'Tägliche Hilfe beim Toilettengang, Intimhygiene & Vorlagenwechsel',
        description: 'Begleitung zur Toilette, Säubern, Wechsel der Inkontinenzartikel und ständige Anleitung beim Essen/Trinken.',
      },
      {
        value: 3,
        scaleLabel: 'Unselbstständig',
        everydayTitle: 'Komplette Inkontinenzversorgung & Anreichen von Mahlzeiten',
        description: 'Vollständige Versorgung bei Ausscheidungen sowie Füttern/Eingeben von Nahrung und Getränken.',
      },
    ],
  },
  {
    id: 'm5_medication_therapy',
    moduleId: 'modul_5_krankheit_therapie',
    moduleNumber: 5,
    moduleShortTitle: 'Medikamente, Therapien & Ärzte',
    moduleWeightLabel: '20 % Anteil am Gesamtergebnis',
    everydayQuestion: 'Wie oft wird Hilfe bei Tabletten, Tropfen, Kompressionsstrümpfen, Messungen oder Arztbesuchen gebraucht?',
    everydaySubtitle:
      'Hier zählt jede einzelne Handlung pro Tag oder Woche: Medikamente richten/geben, Blutdruck/Blutzucker messen, Einreiben, Fahrten zu Ärzten & Physio.',
    weeklyAverageHint:
      'Halten Sie den aktuellen Medikamentenplan bereit! Das An- und Ausziehen medizinischer Kompressionsstrümpfe (Klasse II+) zählt hier ebenfalls mit.',
    examplePlaceholder:
      'Beispiel aus Ihrem Alltag: „3x täglich Medikamente und Augentropfen verabreichen, morgens/abends Kompressionsstrümpfe an-/ausziehen, 1x wöchentlich Begleitung zu Arzt/Physiotherapie.“',
    jargonLabel: 'NBA Modul 5: Krankheits- und therapiebedingte Anforderungen (20 % Gewichtung)',
    jargonTooltip:
      'Modul 5 fließt mit 20 % in das Gesamtergebnis ein. Bewertet wird die exakte Häufigkeit (täglich/wöchentlich) ärztlich verordneter Maßnahmen und Begleitungen zu Arzt-/Therapieterminen.',
    weight: 15,
    options: [
      {
        value: 0,
        scaleLabel: 'Selbstständig',
        everydayTitle: 'Medikamente, Messungen und Arztwege werden selbst erledigt',
        description: 'Nimmt Tabletten zuverlässig selbst ein und organisiert Arztbesuche ohne Begleitperson.',
      },
      {
        value: 1,
        scaleLabel: 'Überwiegend selbstständig',
        everydayTitle: 'Wochendosierer stellen & gelegentliche Begleitung zum Facharzt',
        description: 'Tablettenbox wird 1x wöchentlich gerichtet; Begleitung bei auswärtigen Arztterminen.',
      },
      {
        value: 2,
        scaleLabel: 'Überwiegend unselbstständig',
        everydayTitle: 'Täglich direkte Hilfe bei Medikamenten, Tropfen, Strümpfen oder Messungen',
        description: '1–3 Mal täglich Medikamente/Augentropfen anreichen, Blutdruck messen oder Kompressionsstrümpfe anlegen.',
      },
      {
        value: 3,
        scaleLabel: 'Unselbstständig',
        everydayTitle: 'Mehrmals täglich aufwendige Pflege (Injektionen, Wunden, häufige Therapien)',
        description: 'Mehrmals tägliche medizinische Versorgung, Wundpflege, Katheter/Stoma oder mehrfach wöchentliche Therapiefahrten.',
      },
    ],
  },
  {
    id: 'm6_daily_life',
    moduleId: 'modul_6_alltagsleben',
    moduleNumber: 6,
    moduleShortTitle: 'Tagesablauf & Soziale Kontakte',
    moduleWeightLabel: '15 % Anteil am Gesamtergebnis',
    everydayQuestion: 'Kann der Tagesablauf noch selbst geplant werden (Beschäftigung, Ruhephasen, Telefonate mit Familie)?',
    everydaySubtitle:
      'Würde die Person ohne Anstoß von außen den Tag unstrukturiert verbringen oder vereinsamen?',
    weeklyAverageHint:
      'Beachten Sie den Wochendurchschnitt: Muss täglich jemand anrufen, vorbeikommen, das Fernsehprogramm einstellen oder Beschäftigung anregen?',
    examplePlaceholder:
      'Beispiel aus Ihrem Alltag: „Kann Telefonnummern kaum noch selbst wählen; ohne täglichen Besuch und Strukturierung durch Angehörige zieht sie sich völlig zurück.“',
    jargonLabel: 'NBA Modul 6: Gestaltung des Alltagslebens und sozialer Kontakte (15 % Gewichtung)',
    jargonTooltip:
      'Modul 6 (15 % Gewichtung) bewertet, ob der Tagesablauf gestaltet, Ruhen und Schlafen eingehalten, sich beschäftigt und Kontakt zu Personen außerhalb des direkten Umfelds gepflegt werden kann.',
    weight: 15,
    options: [
      {
        value: 0,
        scaleLabel: 'Selbstständig',
        everydayTitle: 'Gestaltet den Tag, Hobbys und Telefonate noch selbst',
        description: 'Liest, telefoniert selbstständig mit Bekannten und hält einen geregelten Tag-Nacht-Rhythmus ein.',
      },
      {
        value: 1,
        scaleLabel: 'Überwiegend selbstständig',
        everydayTitle: 'Braucht Anregung und Hilfe beim Organisieren von Kontakten',
        description: 'Telefonate, Besuche oder kleine Beschäftigungen müssen von Angehörigen angestoßen oder vorbereitet werden.',
      },
      {
        value: 2,
        scaleLabel: 'Überwiegend unselbstständig',
        everydayTitle: 'Tagesstruktur und Beschäftigung hängen überwiegend von Helfern ab',
        description: 'Ohne regelmäßige Anleitung im Tagesverlauf kaum eigene Aktivität oder Kontaktpflege möglich.',
      },
      {
        value: 3,
        scaleLabel: 'Unselbstständig',
        everydayTitle: 'Tagesablauf, Ruhephasen und Kontakte müssen komplett gestaltet werden',
        description: 'Vollständig auf strukturierende Begleitung durch den Tag und die Nacht angewiesen.',
      },
    ],
  },
];

export interface ModuleScoreBreakdown {
  moduleId: NbaModuleId;
  moduleNumber: number;
  title: string;
  weightPercent: number;
  weightedPoints: number;
  maxWeightedPoints: number;
  countedInTotal: boolean;
}

export interface CareOrientationResult {
  weightedPoints: number;
  estimatedGrade: CareGrade;
  recommendationType:
    | 'hoeherstufung_empfohlen'
    | 'erstantrag_empfohlen'
    | 'vorsicht_keine_verschlechterung'
    | 'gut_abgesichert'
    | 'weitere_fragen_beantworten';
  summaryTitle: string;
  summaryText: string;
  plausibilityWarning: string | null;
  assessorBody: 'Medizinischer Dienst (MD)' | 'MEDICPROOF (Privat / Beihilfe)';
  answeredCount: number;
  totalQuestions: number;
  moduleBreakdowns: ModuleScoreBreakdown[];
  higherOfMod2Mod3Note: string;
  nonScoredModulesNote: string;
}

export function validateConsentGate(
  consent: ConsentState,
  role: UserRole
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!consent.mvpAcknowledged) {
    errors.push('Bitte bestätigen Sie den Hinweis zum MVP-Prototypen (keine Rechts- oder Pflegeberatung).');
  }
  if (!consent.healthDataConsentArt9) {
    errors.push('Bitte willigen Sie ausdrücklich in die Verarbeitung sensibler Gesundheits- und Pflegedaten (Art. 9 DSGVO) ein.');
  }
  if (role === 'caregiver' && !consent.caregiverAuthorityConfirmed) {
    errors.push('Bitte bestätigen Sie die Berechtigung zur Eingabe für Angehörige (Hinweis auf Vollmacht/Betreuung).');
  }
  return {
    valid: errors.length === 0,
    errors,
  };
}

export function calculateCareOrientation(
  answers: InterviewAnswerMap,
  currentCareGrade: CareGrade,
  options?: {
    insuranceCategory?: InsuranceCategory;
    worseningStatus?: WorseningStatus;
    kassenId?: KassenId;
  }
): CareOrientationResult {
  const totalQuestions = INTERVIEW_QUESTIONS.length;
  const answeredCount = INTERVIEW_QUESTIONS.filter((q) => typeof answers[q.id] === 'number').length;
  const kasse = getKassenConfig(options?.kassenId);
  const assessorBody =
    options?.insuranceCategory === 'privat'
      ? 'MEDICPROOF (Privat / Beihilfe)'
      : kasse.assessorBody;

  const getModuleRatio = (modId: NbaModuleId): number => {
    const qs = INTERVIEW_QUESTIONS.filter((q) => q.moduleId === modId);
    let raw = 0;
    let max = 0;
    for (const q of qs) {
      max += q.weight * 3;
      const val = answers[q.id];
      if (typeof val === 'number') {
        raw += val * q.weight;
      }
    }
    return max > 0 ? raw / max : 0;
  };

  const r1 = getModuleRatio('modul_1_mobilitaet');
  const r2 = getModuleRatio('modul_2_kognition');
  const r3 = getModuleRatio('modul_3_verhalten');
  const r4 = getModuleRatio('modul_4_selbstversorgung');
  const r5 = getModuleRatio('modul_5_krankheit_therapie');
  const r6 = getModuleRatio('modul_6_alltagsleben');

  const p1 = Math.round(r1 * 10 * 10) / 10;
  const p2 = Math.round(r2 * 15 * 10) / 10;
  const p3 = Math.round(r3 * 15 * 10) / 10;
  const p4 = Math.round(r4 * 40 * 10) / 10;
  const p5 = Math.round(r5 * 20 * 10) / 10;
  const p6 = Math.round(r6 * 15 * 10) / 10;

  // NBA-Regel: Aus Modul 2 (Kognition) und Modul 3 (Verhalten) fließt jeweils nur das höhere Modul mit 15 % ein
  const mod2HigherOrEqual = p2 >= p3;
  const p23 = Math.max(p2, p3);

  const weightedPoints = Math.round((p1 + p23 + p4 + p5 + p6) * 10) / 10;

  const higherOfMod2Mod3Note = mod2HigherOrEqual
    ? `Aus Modul 2 (${p2} Pkt.) und Modul 3 (${p3} Pkt.) fließt laut NBA-Regel das höhere Modul 2 (Kognitive & kommunikative Fähigkeiten) mit 15 % in die Gesamtpunktzahl ein.`
    : `Aus Modul 2 (${p2} Pkt.) und Modul 3 (${p3} Pkt.) fließt laut NBA-Regel das höhere Modul 3 (Verhaltensweisen & psychische Problemlagen) mit 15 % in die Gesamtpunktzahl ein.`;

  const nonScoredModulesNote =
    'Hinweis zu außerhäuslichen Aktivitäten und Haushaltsführung: Diese beiden Bereiche werden im Gutachtergespräch für die individuelle Versorgungs- und Entlastungsplanung erfasst, fließen jedoch nicht in den NBA-Punktwert für den Pflegegrad ein.';

  const moduleBreakdowns: ModuleScoreBreakdown[] = [
    {
      moduleId: 'modul_1_mobilitaet',
      moduleNumber: 1,
      title: 'Mobilität (10 %)',
      weightPercent: 10,
      weightedPoints: p1,
      maxWeightedPoints: 10,
      countedInTotal: true,
    },
    {
      moduleId: 'modul_2_kognition',
      moduleNumber: 2,
      title: 'Kognitive & kommunikative Fähigkeiten (15 % – höherer Wert aus Modul 2/3)',
      weightPercent: 15,
      weightedPoints: p2,
      maxWeightedPoints: 15,
      countedInTotal: mod2HigherOrEqual,
    },
    {
      moduleId: 'modul_3_verhalten',
      moduleNumber: 3,
      title: 'Verhaltensweisen & psychische Problemlagen (15 % – höherer Wert aus Modul 2/3)',
      weightPercent: 15,
      weightedPoints: p3,
      maxWeightedPoints: 15,
      countedInTotal: !mod2HigherOrEqual,
    },
    {
      moduleId: 'modul_4_selbstversorgung',
      moduleNumber: 4,
      title: 'Selbstversorgung (40 % – höchstes Gewicht)',
      weightPercent: 40,
      weightedPoints: p4,
      maxWeightedPoints: 40,
      countedInTotal: true,
    },
    {
      moduleId: 'modul_5_krankheit_therapie',
      moduleNumber: 5,
      title: 'Umgang mit krankheits-/therapiebedingten Anforderungen (20 %)',
      weightPercent: 20,
      weightedPoints: p5,
      maxWeightedPoints: 20,
      countedInTotal: true,
    },
    {
      moduleId: 'modul_6_alltagsleben',
      moduleNumber: 6,
      title: 'Gestaltung des Alltagslebens & soziale Kontakte (15 %)',
      weightPercent: 15,
      weightedPoints: p6,
      maxWeightedPoints: 15,
      countedInTotal: true,
    },
  ];

  // Offizielle NBA-Punktschwellen:
  // PG 1: 12,5 bis unter 27 | PG 2: 27 bis unter 47,5 | PG 3: 47,5 bis unter 70 | PG 4: 70 bis unter 90 | PG 5: 90 bis 100
  let estimatedGrade: CareGrade = 0;
  if (weightedPoints >= 90) {
    estimatedGrade = 5;
  } else if (weightedPoints >= 70) {
    estimatedGrade = 4;
  } else if (weightedPoints >= 47.5) {
    estimatedGrade = 3;
  } else if (weightedPoints >= 27) {
    estimatedGrade = 2;
  } else if (weightedPoints >= 12.5) {
    estimatedGrade = 1;
  } else {
    estimatedGrade = 0;
  }

  const plausibilityWarning =
    options?.worseningStatus === 'nein_unveraendert'
      ? 'Hinweis zur Höherstufung bei Zunahme der Beeinträchtigungen: Ein Antrag auf Höherstufung ist dann sinnvoll, wenn die Beeinträchtigungen der Selbstständigkeit oder der Fähigkeiten spürbar zugenommen haben. Da Sie „Zustand unverändert“ gewählt haben, prüfen Sie anhand eines 10–14-Tage-Pflegetagebuchs im durchschnittlichen Wochenverlauf genau, ob der Hilfebedarf tatsächlich gestiegen ist.'
      : null;

  if (answeredCount < 3) {
    return {
      weightedPoints,
      estimatedGrade,
      recommendationType: 'weitere_fragen_beantworten',
      summaryTitle: 'Bitte noch weitere Fragen im Interview beantworten',
      summaryText:
        'Beantworten Sie mindestens 3 Alltagsfragen, um eine fundierte Orientierung nach den 6 NBA-Modulen zu erhalten.',
      plausibilityWarning,
      assessorBody,
      answeredCount,
      totalQuestions,
      moduleBreakdowns,
      higherOfMod2Mod3Note,
      nonScoredModulesNote,
    };
  }

  if (options?.worseningStatus === 'nein_unveraendert' && currentCareGrade >= 1) {
    return {
      weightedPoints,
      estimatedGrade,
      recommendationType: 'vorsicht_keine_verschlechterung',
      summaryTitle: `Neubegutachtung genau abwägen (Aktuell Pflegegrad ${currentCareGrade})`,
      summaryText: `Ihre Antworten ergeben rund ${weightedPoints} von 100 NBA-Orientierungspunkten (entspricht rechnerisch Pflegegrad ${estimatedGrade}). Da jedoch keine Zunahme der Beeinträchtigungen im Alltag angegeben wurde, sollte ein Höherstufungsantrag vorab mit einem 10–14-Tage-Pflegetagebuch geprüft werden.`,
      plausibilityWarning,
      assessorBody,
      answeredCount,
      totalQuestions,
      moduleBreakdowns,
      higherOfMod2Mod3Note,
      nonScoredModulesNote,
    };
  }

  if (currentCareGrade === 0 && estimatedGrade >= 1) {
    return {
      weightedPoints,
      estimatedGrade,
      recommendationType: 'erstantrag_empfohlen',
      summaryTitle: `Orientierung deutet auf Pflegegrad ${estimatedGrade} hin (Erstantrag sinnvoll)`,
      summaryText: `Auf Basis Ihrer Angaben (${weightedPoints} von 100 gewichteten NBA-Punkten) spricht vieles für einen Antrag bei der BARMER Pflegekasse (Begutachtung durch ${assessorBody}).`,
      plausibilityWarning,
      assessorBody,
      answeredCount,
      totalQuestions,
      moduleBreakdowns,
      higherOfMod2Mod3Note,
      nonScoredModulesNote,
    };
  }

  if (estimatedGrade > currentCareGrade) {
    return {
      weightedPoints,
      estimatedGrade,
      recommendationType: 'hoeherstufung_empfohlen',
      summaryTitle: `Höherstufung von Pflegegrad ${currentCareGrade} auf Pflegegrad ${estimatedGrade} bei Zunahme der Beeinträchtigungen gut begründbar`,
      summaryText: `Der gewichtete Hilfebedarf im durchschnittlichen Wochenverlauf (${weightedPoints} von 100 NBA-Orientierungspunkten) liegt im Punktbereich von Pflegegrad ${estimatedGrade}. Sie können unten direkt Ihren formlosen Höherstufungsantrag an die ${kasse.displayName} und den Gutachter-Spickzettel für den ${assessorBody} erstellen.`,
      plausibilityWarning,
      assessorBody,
      answeredCount,
      totalQuestions,
      moduleBreakdowns,
      higherOfMod2Mod3Note,
      nonScoredModulesNote,
    };
  }

  return {
    weightedPoints,
    estimatedGrade,
    recommendationType: 'gut_abgesichert',
    summaryTitle: `Aktueller Pflegegrad ${currentCareGrade} deckt den erfassten Bedarf (${weightedPoints} Punkte) ab`,
    summaryText: `Ihre Angaben (${weightedPoints} von 100 NBA-Punkten) liegen im Bereich von Pflegegrad ${estimatedGrade}. Führen Sie über 10–14 Tage ein Pflegetagebuch (inkl. Anleitung und Aufsicht), um zu prüfen, ob in der Selbstversorgung (40 %) oder Therapiebewältigung (20 %) weiterer Bedarf im Wochendurchschnitt anfällt.`,
    plausibilityWarning,
    assessorBody,
    answeredCount,
    totalQuestions,
    moduleBreakdowns,
    higherOfMod2Mod3Note,
    nonScoredModulesNote,
  };
}

export function generateUpgradeLetterText(
  profile: CareProfile,
  orientation: CareOrientationResult,
  role: UserRole
): string {
  const today = new Date().toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const kasse = getKassenConfig(profile.kassenId || profile.insuranceProvider);

  const currentGradeText =
    profile.currentCareGradeStatus === 'unklar'
      ? `derzeitiger Pflegegrad (bitte prüfen / aktuell hinterlegt: Pflegegrad ${profile.currentCareGrade})`
      : profile.currentCareGrade === 0
      ? 'bisher kein Pflegegrad (Erstantrag)'
      : `Pflegegrad ${profile.currentCareGrade}`;

  const subjectLine =
    profile.currentCareGrade === 0
      ? `Antrag auf Leistungen der Pflegeversicherung (Erstantrag auf Einstufung in einen Pflegegrad)`
      : `Antrag auf Höherstufung des Pflegegrades wegen Zunahme der Beeinträchtigungen (aktuell ${currentGradeText})`;

  const highlightModules = orientation.moduleBreakdowns
    .filter((m) => m.weightedPoints >= 3 && m.countedInTotal)
    .map((m) => `- ${m.title}: dauerhaft erhöhter Unterstützungsbedarf (inkl. Anleitung/Aufsicht) im durchschnittlichen Wochenverlauf`)
    .join('\n');

  const customExamples = Object.entries(profile.moduleExamples)
    .filter(([, text]) => text && text.trim().length > 0)
    .map(([, text]) => `- ${text.trim()}`)
    .join('\n');

  const signerBlock =
    role === 'caregiver'
      ? `${profile.caregiverName || '[Name der bevollmächtigten / betreuenden Person]'}\n(Handelnd mit Vorsorgevollmacht / Betreuungsurkunde für ${profile.name})`
      : `${profile.name}\n(Unterschrift der versicherten Person – bei Einreichung über „Meine BARMER“ im eingeloggten Bereich ggf. direkt digital gültig)`;

  return `Absender:
${profile.name}
${profile.streetAddress}
${profile.postalCodeCity}

An die Pflegekasse:
${kasse.displayName}
(${profile.insuranceCategory === 'privat' ? 'Private Pflegeversicherung / Beihilfe' : 'Gesetzliche Pflegekasse'})

Ort, Datum: ${profile.postalCodeCity}, den ${today}

Betreff: ${subjectLine}
Versicherte Person: ${profile.name}, geb. am ${profile.birthDate}
Versichertennummer: ${profile.insuranceNumber || '[BITTE VERSICHERTENNUMMER IN DRUCKBUCHSTABEN EINTRAGEN]'}
${profile.applicationTracking.responseCode ? `Antwort- / Vorgangs-Code: ${profile.applicationTracking.responseCode}\n` : ''}
Sehr geehrte Damen und Herren,

hiermit beantrage ich für ${role === 'caregiver' ? `${profile.name} ` : 'mich '}formlos die ${
    profile.currentCareGrade === 0
      ? 'Begutachtung zur Feststellung eines Pflegegrades'
      : `Überprüfung und Höherstufung des bestehenden Pflegegrades (derzeit ${currentGradeText})`
  } wegen einer spürbaren Zunahme der Beeinträchtigungen der Selbstständigkeit im Alltag.

Begründung (Durchschnittlicher Wochenverlauf):
In den vergangenen Monaten hat sich der Hilfebedarf im täglichen Alltag dauerhaft erhöht. ${
    profile.worseningSummary ? profile.worseningSummary : 'Die Unterstützung durch Pflegepersonen (Übernahme sowie regelmäßige Anleitung und Aufsicht) ist im Wochendurchschnitt deutlich gestiegen.'
  }

Die Zunahme der Beeinträchtigungen betrifft insbesondere folgende NBA-Module:
${highlightModules || '- Selbstversorgung (40 %), Mobilität (10 %) und Umgang mit krankheits-/therapiebedingten Anforderungen (20 %)'}
${customExamples ? `\nKonkrete Beispiele aus dem durchschnittlichen Wochenverlauf:\n${customExamples}` : ''}

Zur Dokumentation des tatsächlichen Hilfebedarfs führen wir ein 10–14-Tage-Pflegetagebuch (mit Datum, Uhrzeit, Aktivität, Art der Hilfeleistung inkl. Anleitung/Aufsicht, Zeitaufwand und helfender Person), das beim Begutachtungstermin vorgelegt wird.

Ich bitte Sie, eine Begutachtung im häuslichen Umfeld (${profile.streetAddress}, ${profile.postalCodeCity}) durch ${
    profile.insuranceCategory === 'privat' ? 'MEDICPROOF' : 'den Medizinischen Dienst (MD)'
  } zu veranlassen. Bitte kündigen Sie den Termin rechtzeitig an, damit ${
    role === 'caregiver'
      ? `ich als Hauptpflegeperson (${profile.caregiverName || '[Bezugsperson]'}) beim Begutachtungstermin anwesend sein kann`
      : 'meine unterstützende Pflegeperson beim Begutachtungstermin anwesend sein kann'
  }.

${
  role === 'caregiver'
    ? `Hinweis zur Vertretung & Vollmacht: ${
        profile.hasPowerOfAttorney
          ? 'Eine Kopie der Vorsorgevollmacht / Betreuungsurkunde wird über „Meine BARMER“ bzw. lose per Briefpost beigefügt (aus Datenschutzgründen erfolgt kein Versand von Vollmachten per unverschlüsselter E-Mail).'
          : 'Dieses Schreiben wird im Einvernehmen mit der versicherten Person eingereicht (Unterschrift bzw. Vollmachts-Kopie über „Meine BARMER“ oder per Briefpost folgt/liegt bei).'
      }\n`
    : ''
}Bitte bestätigen Sie mir den Eingang dieses Antrags.

Mit freundlichen Grüßen


_________________________________________
${signerBlock}`;
}

export function generateAssessorCheatSheetText(
  profile: CareProfile,
  orientation: CareOrientationResult
): string {
  const today = new Date().toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const kasse = getKassenConfig(profile.kassenId || profile.insuranceProvider);

  const questionLines = INTERVIEW_QUESTIONS.map((q) => {
    const val = profile.interviewAnswers[q.id];
    const opt = q.options.find((o) => o.value === val);
    const scaleText = opt ? `${opt.scaleLabel} – ${opt.everydayTitle}` : 'Noch nicht beantwortet';
    return `[Modul ${q.moduleNumber} | ${q.moduleShortTitle} | ${q.moduleWeightLabel}]
Frage: ${q.everydayQuestion}
-> Einschätzung im Wochendurchschnitt: ${scaleText}`;
  }).join('\n\n');

  const exampleLines = Object.entries(profile.moduleExamples)
    .filter(([, text]) => text && text.trim().length > 0)
    .map(([key, text]) => `- (${key}): ${text.trim()}`)
    .join('\n');

  const noteLines = profile.notes
    .slice(0, 6)
    .map(
      (n) =>
        `- [Datum: ${n.date} | Uhrzeit: ${n.timeOfDay || 'Tagsüber'} | Bereich: ${n.area}]
  Aktivität: ${n.title}
  Art der Hilfeleistung: ${n.supportType || 'Anleitung / Aufsicht & Teilübernahme'} | Zeitaufwand: ca. ${n.timeSpentMinutes} Min. | Helfende Person: ${n.helperPerson || profile.caregiverName || '[Pflegeperson]'}
  Details: ${n.description}`
    )
    .join('\n');

  const readyDocs = profile.documents
    .map((d) => `- [${d.status === 'vorhanden' ? 'X' : ' '}] ${d.title} (${d.status === 'vorhanden' ? 'Bereitgelegt' : d.status === 'in_arbeit' ? 'Angefordert' : 'Fehlt noch'})`)
    .join('\n');

  return `====================================================================
1-SEITIGER GUTACHTER-SPICKZETTEL & 10–14-TAGE-PFLEGETAGEBUCH-AUSZUG
Pflegekasse: ${kasse.displayName} | Begutachtung durch: ${orientation.assessorBody}
Stand: ${today} | Ort: ${profile.postalCodeCity}
====================================================================

1. STAMMDATEN & AUSGANGSLAGE
- Versicherte Person: ${profile.name} (geb. ${profile.birthDate}, ${profile.age} Jahre)
- Pflegekasse: ${kasse.displayName} (Vers.-Nr.: ${profile.insuranceNumber || '[bitte eintragen]'})
- Aktueller Pflegegrad: ${profile.currentCareGrade === 0 ? 'Noch kein Pflegegrad (Erstantrag)' : `Pflegegrad ${profile.currentCareGrade}`}
- Vorläufige NBA-Orientierung: ca. ${orientation.weightedPoints} von 100 Punkten (Orientierung: Pflegegrad ${orientation.estimatedGrade})
- NBA-Punktbereiche: PG 1 (12,5–<27) | PG 2 (27–<47,5) | PG 3 (47,5–<70) | PG 4 (70–<90) | PG 5 (90–100)
- ${orientation.higherOfMod2Mod3Note}
- ${orientation.nonScoredModulesNote}

2. WICHTIGSTE PRAXIS-REGELN FÜR DEN TERMIN MIT DEM ${orientation.assessorBody.toUpperCase()}
- DURCHSCHNITTLICHER WOCHENVERLAUF STATT „GUTER TAGE“: Schildern Sie realistisch, wie die Hilfe im Schnitt über die gesamte Woche nötig ist – kein einmaliges Vorführen unter Schmerzen!
- ANLEITUNG & AUFSICHT ZÄHLEN VOLL: Auch wenn eine Handlung körperlich noch teilweise gelingt, aber eine Pflegeperson zur Anleitung, Motivation, Beruhigung oder Sturzaufsicht anwesend sein muss, zählt dies im NBA als Hilfebedarf.
- MODUL 4 (SELBSTVERSORGUNG = 40 %) & MODUL 5 (THERAPIE/MEDIKAMENTE = 20 %): Aktuellen Medikamentenplan, Arztberichte und Ihr 10–14-Tage-Pflegetagebuch griffbereit auf den Tisch legen.

3. ERFASSTE VERÄNDERUNGEN & ALLTAGSBEISPIELE
${exampleLines || '- Siehe strukturierte Pflegetagebuch-Einträge unten'}

4. BEWERTUNG NACH DEN 6 NBA-MODULEN (WOCHENDURCHSCHNITT)
${questionLines}

5. AUSZUG AUS DEM 10–14-TAGE-PFLEGETAGEBUCH (6 PFLICHTANGABEN)
(Datum | Uhrzeit | Aktivität | Art der Hilfeleistung inkl. Anleitung/Aufsicht | Zeitaufwand | Helfende Person)
${noteLines || '- Noch keine Pflegetagebuch-Einträge hinterlegt.'}

6. UNTERLAGEN-CHECKLISTE FÜR DEN WOHNZIMMERTISCH
${readyDocs}
====================================================================`;
}

export interface SubmissionGuideStep {
  stepNumber: number;
  title: string;
  detail: string;
}

export function getSubmissionGuideSteps(
  provider: InsuranceProvider,
  channel: SubmissionChannel,
  role: UserRole,
  hasPowerOfAttorney: boolean,
  kassenId?: KassenId
): {
  channelTitle: string;
  providerHint: string;
  securityWarning: string | null;
  steps: SubmissionGuideStep[];
} {
  const kasse = getKassenConfig(kassenId || provider);

  const poaHint =
    role === 'caregiver'
      ? hasPowerOfAttorney
        ? `Reichen Sie eine Kopie der Vorsorgevollmacht oder Betreuungsurkunde über „${kasse.portalName}“, per Briefpost oder in der Geschäftsstelle ein (Wichtig: Vollmachten aus Datenschutzgründen NICHT per unverschlüsselter E-Mail senden!).`
        : 'Wichtig: Da noch keine Vollmacht hinterlegt ist, lassen Sie den Antrag von der versicherten Person unterschreiben oder fügen Sie eine unterschriebene Vorsorgevollmacht / Betreuungsurkunde (Kopie) über „Meine BARMER“ bzw. per Briefpost bei.'
      : `Im eingeloggten Bereich von „${kasse.portalName}“ ist die Einreichung oft direkt ohne erneute handschriftliche Unterschrift möglich; bei Briefpost bitte eigenhändig unterschreiben.`;

  if (channel === 'online_portal') {
    return {
      channelTitle: `1. Upload über „${kasse.portalName}“ (Empfohlener BARMER-Direktweg)`,
      providerHint: kasse.onlineUploadHint,
      securityWarning:
        role === 'caregiver' ? kasse.powerOfAttorneyEmailWarning : null,
      steps: [
        {
          stepNumber: 1,
          title: `In „${kasse.portalName}“ einloggen & Antrag übermitteln`,
          detail:
            'Im geschützten, eingeloggten Mitgliederbereich von „Meine BARMER“ (App oder Web) können Sie den Antrag direkt einreichen oder als PDF/Foto hochladen – im eingeloggten Konto oft ohne erneute handschriftliche Unterschrift.',
        },
        {
          stepNumber: 2,
          title: 'Vollmacht / Betreuungsurkunde datenschutzkonform hochladen',
          detail: poaHint,
        },
        {
          stepNumber: 3,
          title: 'Sendebestätigung im Postfach sichern & 25-Tage-Timer starten',
          detail: `Speichern Sie die Eingangsbestätigung in „${kasse.portalName}“ (dort sehen Sie auch Ihre transparente Leistungsübersicht) und tragen Sie unten das Absendedatum ein.`,
        },
      ],
    };
  }

  if (channel === 'online_code' || channel === 'email_fax') {
    return {
      channelTitle: `2. Online-Antwort mit BARMER Antwort- / Vorgangs-Code`,
      providerHint: kasse.onlineCodeHint,
      securityWarning: kasse.powerOfAttorneyEmailWarning,
      steps: [
        {
          stepNumber: 1,
          title: 'Antwort-/Vorgangs-Code vom BARMER-Schreiben bereithalten',
          detail:
            'Nutzen Sie den Online-Antwort-Weg der BARMER mit Ihrem Antwort- oder Vorgangs-Code, damit Ihr Höherstufungsantrag oder Ihre Nachweise ohne Zeitverlust direkt Ihrer Akte zugeordnet werden.',
        },
        {
          stepNumber: 2,
          title: 'Vollmachten NICHT per E-Mail senden (Datenschutzregel)',
          detail:
            'Aus Datenschutzgründen sollten Vorsorgevollmachten und Betreuungsurkunden niemals per unverschlüsselter E-Mail gesendet werden – nutzen Sie hierfür ausschließlich „Meine BARMER“, die Briefpost mit Unterschrift oder eine BARMER-Geschäftsstelle.',
        },
        {
          stepNumber: 3,
          title: 'Übermittlungsbestätigung speichern & Eingangsdatum eintragen',
          detail:
            'Notieren Sie sich das Übermittlungsdatum und Ihren Vorgangs-Code unten im Fristen-Tracker – ab Eingang läuft der 25-Arbeitstage-Timer.',
        },
      ],
    };
  }

  return {
    channelTitle: `3. Briefpost an die ${kasse.displayName} (Scan-optimiert ohne Klammern)`,
    providerHint: `Klassischer Postweg oder Abgabe in einer ${kasse.shortName}-Geschäftsstelle. Beachten Sie die wichtigen Scan-Regeln für eine schnelle Bearbeitung:`,
    securityWarning:
      role === 'caregiver' ? kasse.powerOfAttorneyEmailWarning : null,
    steps: [
      {
        stepNumber: 1,
        title: 'Gut lesbar in Druckbuchstaben & eigenhändig unterschreiben',
        detail:
          'Prüfen Sie Versichertennummer und Geburtsdatum, ergänzen Sie handschriftliche Zusätze gut lesbar in Druckbuchstaben und unterschreiben Sie den Ausdruck.',
      },
      {
        stepNumber: 2,
        title: 'Unterlagen LOSE einlegen – NICHT klammern oder tackern!',
        detail:
          'Wichtig für die Post-Scanstraße der BARMER: Legen Sie alle Blätter lose in den Umschlag (keine Büro- oder Heftklammern!) und legen Sie nur Kopien (inkl. Kopie von Vollmacht / Betreuungsurkunde) bei.',
      },
      {
        stepNumber: 3,
        title: 'Absenden / in Geschäftsstelle abgeben & 25-Tage-Timer starten',
        detail:
          'Tragen Sie das Einlieferungsdatum unten in den Fristen-Tracker ein, um die 25-Arbeitstage-Bearbeitungsfrist im Blick zu behalten.',
      },
    ],
  };
}

export interface WorkdayTrackerInfo {
  submissionDateFormatted: string;
  deadlineDateFormatted: string;
  deadlineIso: string;
  elapsedWorkdays: number;
  remainingWorkdays: number;
  totalWorkdaysLimit: number;
  isOverdue: boolean;
  progressPercent: number;
}

export function calculate25WorkdaysTracker(
  submissionDateIso: string,
  referenceDateIso?: string
): WorkdayTrackerInfo {
  const totalWorkdaysLimit = 25;
  const start = submissionDateIso ? new Date(`${submissionDateIso}T09:00:00`) : new Date();
  const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;

  const now = referenceDateIso ? new Date(`${referenceDateIso}T09:00:00`) : new Date();
  const safeNow = Number.isNaN(now.getTime()) ? new Date() : now;

  // Calculate deadline by adding 25 workdays (Mon-Fri)
  const cursor = new Date(safeStart.getTime());
  let addedWorkdays = 0;
  while (addedWorkdays < totalWorkdaysLimit) {
    cursor.setDate(cursor.getDate() + 1);
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) {
      addedWorkdays += 1;
    }
  }

  // Count elapsed workdays between safeStart and safeNow
  let elapsedWorkdays = 0;
  if (safeNow > safeStart) {
    const walk = new Date(safeStart.getTime());
    while (walk < safeNow) {
      walk.setDate(walk.getDate() + 1);
      const day = walk.getDay();
      if (day !== 0 && day !== 6 && walk <= safeNow) {
        elapsedWorkdays += 1;
      }
    }
  }

  const remainingWorkdays = Math.max(0, totalWorkdaysLimit - elapsedWorkdays);
  const isOverdue = elapsedWorkdays > totalWorkdaysLimit;
  const progressPercent = Math.min(100, Math.round((elapsedWorkdays / totalWorkdaysLimit) * 100));

  const formatDe = (d: Date) =>
    d.toLocaleDateString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });

  const deadlineIso = cursor.toISOString().slice(0, 10);

  return {
    submissionDateFormatted: formatDe(safeStart),
    deadlineDateFormatted: formatDe(cursor),
    deadlineIso,
    elapsedWorkdays,
    remainingWorkdays,
    totalWorkdaysLimit,
    isOverdue,
    progressPercent,
  };
}

export function generateObjectionLetterText(
  profile: CareProfile,
  role: UserRole
): string {
  const today = new Date().toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const kasse = getKassenConfig(profile.kassenId || profile.insuranceProvider);

  const decisionDateDe = profile.applicationTracking.decisionDate
    ? new Date(`${profile.applicationTracking.decisionDate}T09:00:00`).toLocaleDateString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : '[DATUM DES BESCHEIDS EINTRAGEN]';

  const signerBlock =
    role === 'caregiver'
      ? `${profile.caregiverName || '[Name der bevollmächtigten Person]'}\n(Handelnd mit Vorsorgevollmacht / Betreuungsurkunde für ${profile.name})`
      : `${profile.name}\n(Unterschrift der versicherten Person)`;

  return `Absender:
${profile.name}
${profile.streetAddress}
${profile.postalCodeCity}

An die Pflegekasse:
${kasse.displayName}

Ort, Datum: ${profile.postalCodeCity}, den ${today}

Betreff: Fristwahrender Widerspruch gegen Ihren Pflegegrad-Bescheid vom ${decisionDateDe} sowie Anforderung des MD-Pflegegutachtens
Versicherte Person: ${profile.name}, geb. am ${profile.birthDate}
Versichertennummer: ${profile.insuranceNumber || '[BITTE VERSICHERTENNUMMER EINTRAGEN]'}

Sehr geehrte Damen und Herren,

gegen Ihren Bescheid vom ${decisionDateDe} bezüglich der Einstufung in den Pflegegrad lege ich hiermit fristgerecht innerhalb der 1-Monats-Frist nach Bekanntgabe

   W I D E R S P R U C H

ein.

Die im Bescheid getroffene Einstufung bildet den tatsächlichen, dauerhaften Hilfebedarf im durchschnittlichen Wochenverlauf nicht zutreffend ab.

Zur Prüfung der einzelnen NBA-Modulwerte (insbesondere Modul 1 Mobilität 10 %, höherer Wert aus Modul 2/3 mit 15 %, Modul 4 Selbstversorgung 40 %, Modul 5 Therapiebewältigung 20 % und Modul 6 Alltagsleben 15 %) und zum detaillierten Abgleich mit unseren ärztlichen Belegen sowie unserem 10–14-Tage-Pflegetagebuch bitte ich um Zusendung des vollständigen Pflegegutachtens (${
    profile.insuranceCategory === 'privat' ? 'MEDICPROOF' : 'Medizinischer Dienst / MD'
  }), sofern dieses noch nicht vollständig vorliegt.

Die ausführliche Begründung meines Widerspruchs reiche ich nach Abgleich der Modulwerte mit unserem Pflegetagebuch zeitnah nach (schriftlich, über das digitale Postfach „${kasse.portalName}“ oder vor Ort in der Geschäftsstelle).

Bitte bestätigen Sie mir den fristgerechten Eingang dieses Widerspruchs.

Mit freundlichen Grüßen


_________________________________________
${signerBlock}`;
}

export interface BavarianMonthlyBenefitSummary {
  careAllowanceFullMonthly: number; // Volles Pflegegeld § 37 SGB XI (347 / 599 / 800 / 990 €)
  careAllowanceAfterConversionMonthly: number; // Ausgezahltes Pflegegeld nach Umwandlung (z.B. bei 40% Umwandlung -> 60% Pflegegeld)
  inKindServiceFullMonthly: number; // Volle Pflegesachleistungen § 36 SGB XI (796 / 1497 / 1859 / 2299 €)
  convertedEverydayHelpMonthly: number; // Umwandlungsbetrag nach § 45a Abs. 4 SGB XI (bis zu 40 % der Sachleistung)
  reliefBudgetMonthly: number; // Entlastungsbetrag § 45b SGB XI (131 € monatlich ab PG 1)
  consumablesMonthly: number; // Pflegehilfsmittel zum Verbrauch § 40 Abs. 2 SGB XI (42 € monatlich ab PG 1)
  emergencyCallMonthly: number; // Hausnotruf-Zuschuss (25,50 € -> 26 € gerundet)
  bavarianCareAllowanceYearly: number; // Bayerisches Landespflegegeld (1.000 €/Jahr ab PG 2)
  oneTimeHomeAdaptationMax: number; // Wohnumfeldverbessernde Maßnahmen § 40 Abs. 4 SGB XI (bis 4.180 €)
  respiteCareYearlyMax: number; // Gemeinsamer Jahresbetrag Verhinderungs-/Kurzzeitpflege (bis 3.539 €/Jahr ab PG 2)
  selectedRecurringMonthlyTotal: number; // Summe aller monatlich gewählten Kassen-Bausteine
  estimatedMonthlyCopay: number; // Geschätzter monatlicher Eigenanteil (Bedarf minus Kassenbudget)
}

export function calculateBavarianBenefits(
  careGrade: CareGrade,
  pkg: HomePackageConfig
): BavarianMonthlyBenefitSummary {
  const careAllowanceTable: Record<CareGrade, number> = {
    0: 0,
    1: 0,
    2: 347,
    3: 599,
    4: 800,
    5: 990,
  };

  const inKindTable: Record<CareGrade, number> = {
    0: 0,
    1: 0,
    2: 796,
    3: 1497,
    4: 1859,
    5: 2299,
  };

  const careAllowanceFullMonthly = careAllowanceTable[careGrade];
  const inKindServiceFullMonthly = inKindTable[careGrade];
  const reliefBudgetMonthly = careGrade >= 1 ? 131 : 0;
  const consumablesMonthly = careGrade >= 1 ? 42 : 0;
  const emergencyCallMonthly = careGrade >= 1 ? 26 : 0; // 25,50 € gerundet
  const bavarianCareAllowanceYearly = careGrade >= 2 ? 1000 : 0;
  const oneTimeHomeAdaptationMax = careGrade >= 1 ? 4180 : 0;
  const respiteCareYearlyMax = careGrade >= 2 ? 3539 : 0;

  // Umwandlungsanspruch (§ 45a Abs. 4 SGB XI): Bis zu 40 % ungenutzter Pflegesachleistungen
  // Wenn z. B. 40 % der Sachleistung in Alltagshilfe umgewandelt werden, reduziert sich das Pflegegeld anteilig um 40 %
  const conversionRatio = careGrade >= 2 ? (pkg.conversionPercent || 0) / 100 : 0;
  const convertedEverydayHelpMonthly =
    careGrade >= 2 ? Math.round(inKindServiceFullMonthly * conversionRatio) : 0;
  const careAllowanceAfterConversionMonthly =
    careGrade >= 2 ? Math.round(careAllowanceFullMonthly * (1 - conversionRatio)) : 0;

  let selectedRecurringMonthlyTotal = 0;

  if (pkg.useOutpatientService && pkg.useCareAllowance && careGrade >= 2) {
    // Kombinationsleistung (50 % Pflegedienst + 50 % Pflegegeld, bzw. abzüglich Umwandlung)
    const remainingRatio = Math.max(0, 0.5 - conversionRatio);
    selectedRecurringMonthlyTotal += Math.round(
      inKindServiceFullMonthly * 0.5 +
        convertedEverydayHelpMonthly +
        careAllowanceFullMonthly * remainingRatio
    );
  } else if (pkg.useOutpatientService && careGrade >= 2) {
    selectedRecurringMonthlyTotal += inKindServiceFullMonthly;
  } else if (pkg.useCareAllowance && careGrade >= 2) {
    selectedRecurringMonthlyTotal += careAllowanceAfterConversionMonthly + convertedEverydayHelpMonthly;
  } else if (convertedEverydayHelpMonthly > 0) {
    selectedRecurringMonthlyTotal += convertedEverydayHelpMonthly;
  }

  if (pkg.useReliefBudget && careGrade >= 1) {
    selectedRecurringMonthlyTotal += reliefBudgetMonthly;
  }

  if (pkg.useConsumablesBudget && careGrade >= 1) {
    selectedRecurringMonthlyTotal += consumablesMonthly;
  }

  if (pkg.useEmergencyCallSystem && careGrade >= 1) {
    selectedRecurringMonthlyTotal += emergencyCallMonthly;
  }

  const estimatedNeed = pkg.estimatedMonthlyCareNeedEur || 0;
  const estimatedMonthlyCopay = Math.max(0, estimatedNeed - selectedRecurringMonthlyTotal);

  return {
    careAllowanceFullMonthly,
    careAllowanceAfterConversionMonthly,
    inKindServiceFullMonthly,
    convertedEverydayHelpMonthly,
    reliefBudgetMonthly,
    consumablesMonthly,
    emergencyCallMonthly,
    bavarianCareAllowanceYearly: pkg.useBavarianCareAllowance ? bavarianCareAllowanceYearly : 0,
    oneTimeHomeAdaptationMax: pkg.useHomeAdaptation ? oneTimeHomeAdaptationMax : 0,
    respiteCareYearlyMax: pkg.useRespiteCare ? respiteCareYearlyMax : 0,
    selectedRecurringMonthlyTotal,
    estimatedMonthlyCopay,
  };
}

export function applySituationChangePreset(
  profile: CareProfile,
  event: 'pflegegrad_erhoeht' | 'sturz_krankenhaus' | 'angehoeriger_faellt_aus'
): CareProfile {
  if (event === 'pflegegrad_erhoeht') {
    const nextGrade = Math.min(5, Math.max(2, profile.currentCareGrade + 1)) as CareGrade;
    return {
      ...profile,
      currentCareGrade: nextGrade,
      currentCareGradeStatus: String(nextGrade) as CareGradeInputStatus,
      homePackage: {
        ...profile.homePackage,
        useCareAllowance: true,
        useReliefBudget: true,
        conversionPercent: 40,
        useConsumablesBudget: true,
        useBavarianCareAllowance: true,
        estimatedMonthlyCareNeedEur: Math.max(profile.homePackage.estimatedMonthlyCareNeedEur, 1150),
        lastSituationEvent: 'pflegegrad_erhoeht',
      },
    };
  }

  if (event === 'sturz_krankenhaus') {
    return {
      ...profile,
      homePackage: {
        ...profile.homePackage,
        useReliefBudget: true,
        useConsumablesBudget: true,
        useEmergencyCallSystem: true,
        useHomeAdaptation: true,
        useRespiteCare: true,
        estimatedMonthlyCareNeedEur: Math.max(profile.homePackage.estimatedMonthlyCareNeedEur, 1300),
        plannedAdaptationNotes:
          'Dringend nach Sturz/Krankenhaus: Bodengleicher Duscheinstieg, Haltegriffe, Schwellenabbau (Zuschuss bis 4.180 €) + Hausnotruf.',
        lastSituationEvent: 'sturz_krankenhaus',
      },
    };
  }

  // angehoeriger_faellt_aus
  return {
    ...profile,
    homePackage: {
      ...profile.homePackage,
      useCareAllowance: true,
      useOutpatientService: true,
      useReliefBudget: true,
      conversionPercent: 40,
      useRespiteCare: true,
      estimatedMonthlyCareNeedEur: Math.max(profile.homePackage.estimatedMonthlyCareNeedEur, 1500),
      lastSituationEvent: 'angehoeriger_faellt_aus',
    },
  };
}

export function generateEmergencyAndAppointmentSummaryText(profile: CareProfile): string {
  const today = new Date().toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const kasse = getKassenConfig(profile.kassenId || profile.insuranceProvider);
  const readyDocs = profile.documents.filter((d) => d.status === 'vorhanden');
  const missingDocs = profile.documents.filter((d) => d.status !== 'vorhanden');

  const callLines = profile.callLogs
    .slice(0, 5)
    .map(
      (c) =>
        `- [${c.date} | ${c.channel}] ${c.contactPartner}: ${c.keyTakeaway} (Nächster Schritt/Frist: ${c.nextStepDeadline})`
    )
    .join('\n');

  const noteLines = profile.notes
    .slice(0, 6)
    .map(
      (n) =>
        `- [${n.date} | ${n.timeOfDay || 'Tagsüber'} | ${n.area} | ${n.supportType || 'Hilfe & Aufsicht'} | ${n.timeSpentMinutes} Min. | Helfer: ${n.helperPerson || profile.caregiverName || '[Pflegeperson]'}]: ${n.title} (${n.description})`
    )
    .join('\n');

  return `====================================================================
KOMPAKTE TERMIN- & NOTFALL-ÜBERSICHT (DOKUMENTE & 10–14-TAGE-TAGEBUCH)
Pflegekasse: ${kasse.displayName} | Erstellt am: ${today}
====================================================================

1. PERSON & PFLEGEKASSE
- Name: ${profile.name} (geb. ${profile.birthDate}, ${profile.age} Jahre)
- Adresse: ${profile.streetAddress}, ${profile.postalCodeCity}
- Pflegekasse: ${kasse.displayName} (Vers.-Nr.: ${profile.insuranceNumber || '[bitte ergänzen]'})
- Aktueller Pflegegrad: ${profile.currentCareGrade === 0 ? 'Kein Pflegegrad' : `Pflegegrad ${profile.currentCareGrade}`}
- Ansprechpartner / Kümmerer: ${profile.caregiverName || 'Selbst-Nutzer'} (Vollmacht vorhanden: ${profile.hasPowerOfAttorney ? 'Ja' : 'Noch offen'})

2. VORHANDENE UNTERLAGEN (${readyDocs.length})
${readyDocs.map((d) => `[X] ${d.title} (${d.updatedAt})`).join('\n') || '- Noch keine Unterlagen als vorhanden markiert.'}

3. WAS FEHLT GERADE NOCH? (${missingDocs.length} OFFEN)
${missingDocs.map((d) => `[ ] ${d.title} – Status: ${d.status === 'in_arbeit' ? 'In Arbeit / Angefordert' : 'Fehlt noch'} (${d.hint})`).join('\n') || '- Alle wichtigen Unterlagen sind vollständig vorhanden!'}

4. LETZTE 30-SEKUNDEN-GESPRÄCHSPROTOKOLLE (TELEFON & E-MAIL)
${callLines || '- Keine Gesprächsprotokolle erfasst.'}

5. AUSZUG AUS DEM 10–14-TAGE-PFLEGETAGEBUCH (INKL. ANLEITUNG & AUFSICHT)
${noteLines || '- Keine Pflegetagebuch-Einträge erfasst.'}
====================================================================`;
}

export function calculateProfileCompletion(profile: CareProfile): {
  interviewPercent: number;
  docsPercent: number;
  packagePercent: number;
  overallPercent: number;
} {
  const answered = INTERVIEW_QUESTIONS.filter((q) => typeof profile.interviewAnswers[q.id] === 'number').length;
  const interviewPercent = Math.min(100, Math.round((answered / INTERVIEW_QUESTIONS.length) * 100));

  const readyDocs = profile.documents.filter((d) => d.status === 'vorhanden').length;
  const docsPercent =
    profile.documents.length > 0 ? Math.round((readyDocs / profile.documents.length) * 100) : 0;

  const activePackageItems = [
    profile.homePackage.useCareAllowance,
    profile.homePackage.useOutpatientService,
    profile.homePackage.useReliefBudget,
    profile.homePackage.conversionPercent > 0,
    profile.homePackage.useConsumablesBudget,
    profile.homePackage.useHomeAdaptation,
    profile.homePackage.useBavarianCareAllowance,
    profile.homePackage.useEmergencyCallSystem,
    profile.homePackage.useRespiteCare,
  ].filter(Boolean).length;

  const packagePercent = Math.min(100, Math.round((activePackageItems / 4) * 100));
  const overallPercent = Math.round((interviewPercent + docsPercent + packagePercent) / 3);

  return {
    interviewPercent,
    docsPercent,
    packagePercent,
    overallPercent,
  };
}

export function normalizeCareCase(raw: CareProfile, fallbackRole: UserRole = 'caregiver'): CareCase {
  const fundCfg = getCareFundConfig(raw.careFundId || raw.kassenId || raw.insuranceProvider);
  const resolvedRole: UserRole = raw.role === 'self' || raw.role === 'caregiver' ? raw.role : fallbackRole;
  const resolvedLabel = (raw.displayLabel || raw.name || 'Pflegefall').trim();

  return {
    ...raw,
    displayLabel: resolvedLabel,
    name: raw.name || resolvedLabel,
    role: resolvedRole,
    careFundId: fundCfg.careFundId,
    kassenId: fundCfg.kassenId,
    insuranceProvider: fundCfg.displayName,
    insuranceCategory: fundCfg.insuranceCategory,
    isDemoCase:
      typeof raw.isDemoCase === 'boolean'
        ? raw.isDemoCase
        : raw.id === 'prof-hannelore' || raw.id === 'prof-franz' || resolvedLabel.toLowerCase().includes('beispiel'),
    chatHistory: Array.isArray(raw.chatHistory) ? raw.chatHistory : [],
    contactedServices: Array.isArray(raw.contactedServices) ? raw.contactedServices : [],
  };
}

/**
 * Neutrale, datenschutzkonforme Beispiel-Pflegefälle (100 % frei von echten Personendaten),
 * standardmäßig auf die BARMER Pflegekasse (careFundId: 'barmer') ausgerichtet.
 */
export function createInitialSampleCases(): CareCase[] {
  return [
    {
      id: 'prof-hannelore',
      displayLabel: 'Mutter (Beispiel · PG 2)',
      role: 'caregiver',
      careFundId: 'barmer',
      kassenId: 'barmer',
      isDemoCase: true,
      name: 'Mutter (Beispiel · PG 2)',
      birthDate: '01.01.1947',
      age: 79,
      streetAddress: '[Musterstraße 12]',
      postalCodeCity: '[80331 Musterort in Bayern]',
      regionLabel: 'Bayern (Demo-Fall)',
      relationship: 'Angehörige Person (lebt im eigenen Haushalt)',
      insuranceCategory: 'gesetzlich',
      insuranceProvider: 'BARMER Pflegekasse',
      insuranceNumber: '[MUSTER-NR-BARMER]',
      currentCareGrade: 2,
      currentCareGradeStatus: '2',
      worseningStatus: 'ja_deutlich',
      worseningSummary:
        'Spürbare Zunahme der Beeinträchtigungen im durchschnittlichen Wochenverlauf: Gangunsicherheit mit Sturzgefahr, nächtliche Unruhe (3–4x pro Woche) sowie tägliche Hilfe inkl. Anleitung und Aufsicht bei der Körperpflege und Medikamenten-/Therapiebewältigung.',
      targetGoal: 'Höherstufung von Pflegegrad 2 auf Pflegegrad 3 bei der BARMER Pflegekasse (Begutachtung durch MD)',
      hasPowerOfAttorney: true,
      caregiverName: '[Beispiel-Bezugsperson / Bevollmächtigte(r)]',
      interviewCursor: 0,
      interviewAnswers: {
        m1_transfer_walking: 2,
        m1_stairs: 2,
        m2_cognition: 1,
        m3_behavior: 2,
        m4_washing_dressing: 2,
        m4_toilet_nutrition: 2,
        m5_medication_therapy: 2,
        m6_daily_life: 1,
      },
      moduleExamples: {
        m1_transfer_walking:
          'Im Wochendurchschnitt morgens und nachts starker Schwindel beim Aufstehen; ohne Abstützen und Aufsicht besteht Sturzgefahr auf dem Weg ins Bad.',
        m3_behavior:
          'Wacht 3–4 Mal pro Woche nachts unruhig und ängstlich auf; braucht Orientierungshilfe und Beruhigung durch die Pflegeperson.',
        m4_washing_dressing:
          'Selbstversorgung (40 % Gewicht): Tägliche Teil- und Vollübernahme beim Duschen, Waschen des Unterkörpers, Abtrocknen und Ankleiden erforderlich.',
        m4_toilet_nutrition:
          'Wechsel von Inkontinenzvorlagen (3x täglich) sowie Anleitung und Kontrolle bei der täglichen Trinkmenge und mundgerechten Zubereitung.',
        m5_medication_therapy:
          'Täglich morgens/abends Kompressionsstrümpfe an-/ausziehen, 3x täglich Medikamente richten/überwachen sowie wöchentliche Begleitung zu Arzt-/Therapieterminen.',
      },
      applicationTracking: {
        submissionChannel: 'online_portal',
        submissionDate: '2026-11-18',
        responseCode: '[MUSTER-CODE-100]',
        prepChecklist: {
          medicationPlanReady: true,
          medicalReportsCopied: true,
          cheatSheetPrinted: true,
          companionInformed: false,
        },
        outcomeStatus: 'offen',
        decisionDate: '2026-12-01',
        approvedGrade: 3,
      },
      documents: [
        {
          id: 'doc-1',
          folderId: 'fach_1_bescheide_gutachten',
          title: 'Bisheriger BARMER-Bescheid & MD-Pflegegutachten (Einstufung PG 2)',
          status: 'vorhanden',
          updatedAt: '19.03.2025',
          hint: 'Wichtig für den Modulwert-Abgleich: Zeigt die bisherigen Einzelpunkte in den 6 NBA-Modulen.',
          requiredFor: ['begutachtung', 'widerspruch'],
          jargonTerm: 'MD-Gutachten & Modulwerte',
          jargonExplanation:
            'Im Gutachten des Medizinischen Dienstes (MD) sehen Sie für jedes der 6 NBA-Module die gewichteten Punkte und können diese mit Ihrem 10–14-Tage-Pflegetagebuch abgleichen.',
        },
        {
          id: 'doc-2',
          folderId: 'fach_2_antraege_vollmachten',
          title: 'Vorsorgevollmacht / Betreuungsurkunde (Kopie für BARMER Pflegekasse)',
          status: 'vorhanden',
          updatedAt: '14.10.2026',
          hint: 'Datenschutzregel: Vollmachten NICHT per E-Mail senden, sondern über „Meine BARMER“, per Brief mit Unterschrift oder in der Geschäftsstelle.',
          requiredFor: ['begutachtung', 'widerspruch', 'alltag'],
          jargonTerm: 'Vertretungsvollmacht bei der BARMER',
          jargonExplanation:
            'Für Vertretung durch Angehörige benötigt die BARMER Pflegekasse eine Kopie der Vorsorgevollmacht oder Betreuungsurkunde (Einreichung über „Meine BARMER“, Briefpost oder Geschäftsstelle – nicht per E-Mail).',
        },
        {
          id: 'doc-3',
          folderId: 'fach_3_medizin_alltagshilfen',
          title: '10–14-Tage-Pflegetagebuch & aktueller Medikamentenplan',
          status: 'vorhanden',
          updatedAt: '02.11.2026',
          hint: 'Dokumentiert den durchschnittlichen Wochenverlauf mit Datum, Uhrzeit, Aktivität, Art der Hilfe (inkl. Anleitung/Aufsicht), Zeitaufwand und helfender Person.',
          requiredFor: ['begutachtung', 'widerspruch'],
          jargonTerm: '10–14-Tage-Pflegetagebuch & Modul 5 (20 %)',
          jargonExplanation:
            'Ein über 10 bis 14 Tage geführtes Pflegetagebuch schützt davor, dass beim Gutachtertermin nur ein einzelner „guter Tag“ betrachtet wird.',
        },
        {
          id: 'doc-4',
          folderId: 'fach_3_medizin_alltagshilfen',
          title: 'Aktuelle Facharzt- & Krankenhausberichte (in loser Kopie)',
          status: 'in_arbeit',
          updatedAt: '28.11.2026',
          hint: 'Für Briefpost an die BARMER: Unterlagen lose ohne Heft-/Büroklammern beilegen.',
          requiredFor: ['begutachtung', 'widerspruch'],
          jargonTerm: 'Ärztliche Befundberichte',
          jargonExplanation:
            'Untermauern die Zunahme der Beeinträchtigungen gegenüber dem Medizinischen Dienst (MD).',
        },
        {
          id: 'doc-5',
          folderId: 'fach_4_rechnungen_budgets',
          title: 'Kostenvoranschlag Wohnumfeldverbesserung / Badumbau (bis 4.180 €)',
          status: 'fehlt',
          updatedAt: 'Noch offen',
          hint: 'Vor Auftragsvergabe über „Meine BARMER“ oder per Briefpost beantragen!',
          requiredFor: ['alltag'],
          jargonTerm: 'Wohnumfeldverbessernde Maßnahme (§ 40 Abs. 4 SGB XI)',
          jargonExplanation:
            'Die BARMER Pflegekasse bezuschusst Maßnahmen zur Verbesserung des individuellen Wohnumfelds mit bis zu 4.180 €.',
        },
        {
          id: 'doc-6',
          folderId: 'fach_4_rechnungen_budgets',
          title: 'Belege für 131 € Entlastungsbetrag & Leistungsübersicht „Meine BARMER“',
          status: 'vorhanden',
          updatedAt: '25.11.2026',
          hint: 'Monatlich 131 € ab Pflegegrad 1; transparente Übersicht über verbrauchte Budgets im Portal „Meine BARMER“.',
          requiredFor: ['alltag'],
          jargonTerm: 'Entlastungsbetrag (§ 45b SGB XI)',
          jargonExplanation:
            '131 €/Monat für anerkannte Angebote zur Unterstützung im Alltag; nicht genutzte Beträge sind bis 30.06. des Folgejahres übertragbar.',
        },
      ],
      callLogs: [
        {
          id: 'call-1',
          date: '19.11.2026',
          contactPartner: 'BARMER Pflegekasse Kundenservice (Neutraler Beispiel-Eintrag)',
          channel: 'Telefonat',
          keyTakeaway:
            'Höherstufungsantrag über „Meine BARMER“ eingegangen. Begutachtungsauftrag an den Medizinischen Dienst (MD) wurde ausgelöst.',
          nextStepDeadline: 'Schriftliche Terminankündigung des MD abwarten & 10–14-Tage-Pflegetagebuch bereitlegen',
        },
        {
          id: 'call-2',
          date: '27.11.2026',
          contactPartner: 'Sanitätshaus / Wohnberatung (Neutraler Beispiel-Eintrag)',
          channel: 'Telefonat',
          keyTakeaway:
            'Kostenvoranschlag für bodengleichen Duscheinstieg und Haltegriffe (Zuschuss bis 4.180 €) wird erstellt.',
          nextStepDeadline: 'Angebot vor Baubeginn über „Meine BARMER“ hochladen',
        },
      ],
      notes: [
        {
          id: 'note-1',
          date: '01.12.2026',
          timeOfDay: '07:45 Uhr (morgens)',
          area: 'Selbstversorgung',
          title: 'Körperpflege im Bad, Vorlagenwechsel & Ankleiden',
          supportType: 'Teilweise Übernahme',
          description:
            'Wegen Schwindel und Sturzgefahr Begleitung ins Bad, Übernahme beim Waschen von Rücken/Füßen, Vorlagenwechsel sowie Hilfe beim Ankleiden (Modul 4 = 40 % Gewicht).',
          timeSpentMinutes: 45,
          helperPerson: '[Beispiel-Bezugsperson]',
        },
        {
          id: 'note-2',
          date: '29.11.2026',
          timeOfDay: '02:30 Uhr (nachts)',
          area: 'Kognition & Verhalten',
          title: 'Nächtliche Unruhe, Orientierungshilfe & Gang zur Toilette',
          supportType: 'Anleitung / Aufsicht',
          description:
            'Nächtliches Erwachen mit Desorientierung; Anleitung und Sturzaufsicht auf dem Weg zur Toilette sowie anschließende Beruhigung (höherer Wert aus Modul 2/3 = 15 % Gewicht).',
          timeSpentMinutes: 30,
          helperPerson: '[Beispiel-Bezugsperson]',
        },
        {
          id: 'note-3',
          date: '26.11.2026',
          timeOfDay: '08:30 Uhr & 14:00 Uhr',
          area: 'Medikamente & Therapie',
          title: 'Medikamentengabe, Kompressionsstrümpfe & Arzt-/Physiobegleitung',
          supportType: 'Vollständige Übernahme',
          description:
            'Medikamente und Tropfen verabreicht, medizinische Kompressionsstrümpfe angelegt sowie Begleitung zur verordneten Physiotherapie (Modul 5 = 20 % Gewicht).',
          timeSpentMinutes: 75,
          helperPerson: '[Beispiel-Bezugsperson]',
        },
      ],
      homePackage: {
        useCareAllowance: true,
        useOutpatientService: false,
        useReliefBudget: true,
        conversionPercent: 20,
        useConsumablesBudget: true,
        useEmergencyCallSystem: true,
        useHomeAdaptation: true,
        useBavarianCareAllowance: true,
        useRespiteCare: true,
        estimatedMonthlyCareNeedEur: 750,
        plannedAdaptationNotes:
          'Bodengleicher Duscheinstieg mit Haltegriffen + Schwellenabbau (Zuschuss bis 4.180 € über BARMER Pflegekasse).',
        lastSituationEvent: null,
      },
      chatHistory: [],
    },
    {
      id: 'prof-franz',
      displayLabel: 'Vater (Beispiel · PG 1)',
      role: 'caregiver',
      careFundId: 'barmer',
      kassenId: 'barmer',
      isDemoCase: true,
      name: 'Vater (Beispiel · PG 1)',
      birthDate: '01.01.1944',
      age: 82,
      streetAddress: '[Beispielweg 5]',
      postalCodeCity: '[86150 Musterstadt in Bayern]',
      regionLabel: 'Bayern (Demo-Fall 2)',
      relationship: 'Angehörige Person (Reihenhaus mit Treppen)',
      insuranceCategory: 'gesetzlich',
      insuranceProvider: 'BARMER Pflegekasse',
      insuranceNumber: '[MUSTER-NR-BARMER-2]',
      currentCareGrade: 1,
      currentCareGradeStatus: '1',
      worseningStatus: 'ja_schleichend',
      worseningSummary:
        'Schleichende Zunahme der Beeinträchtigungen im Wochendurchschnitt: Treppensteigen in den 1. Stock und morgendliche Körperpflege gelingen nicht mehr ohne tägliche Anleitung, Aufsicht und Stützhilfe.',
      targetGoal: 'Höherstufung von Pflegegrad 1 auf Pflegegrad 2 bei der BARMER Pflegekasse + Landespflegegeld Bayern',
      hasPowerOfAttorney: false,
      caregiverName: '[Beispiel-Angehörige(r)]',
      interviewCursor: 0,
      interviewAnswers: {
        m1_transfer_walking: 1,
        m1_stairs: 2,
        m2_cognition: 0,
        m3_behavior: 1,
        m4_washing_dressing: 2,
        m4_toilet_nutrition: 1,
        m5_medication_therapy: 1,
        m6_daily_life: 1,
      },
      moduleExamples: {
        m1_stairs: 'Treppe in den 1. Stock gelingt im Wochendurchschnitt nur noch mit kräftigem Abstützen und Sturzaufsicht.',
        m4_washing_dressing: 'Beim Duschen und Anziehen von Strümpfen/Hose täglich auf Teilübernahme und Anleitung angewiesen.',
      },
      applicationTracking: {
        submissionChannel: 'briefpost',
        submissionDate: '2026-11-24',
        responseCode: '',
        prepChecklist: {
          medicationPlanReady: true,
          medicalReportsCopied: false,
          cheatSheetPrinted: false,
          companionInformed: true,
        },
        outcomeStatus: 'offen',
        decisionDate: '',
        approvedGrade: 2,
      },
      documents: [
        {
          id: 'doc-f1',
          folderId: 'fach_2_antraege_vollmachten',
          title: 'Vorsorgevollmacht für BARMER Pflegekasse (Kopie)',
          status: 'fehlt',
          updatedAt: 'Noch offen',
          hint: 'Wichtig: Vollmacht über „Meine BARMER“, Briefpost mit Unterschrift oder Geschäftsstelle einreichen – nicht per E-Mail!',
          requiredFor: ['begutachtung', 'widerspruch', 'alltag'],
          jargonTerm: 'Vollmacht (§ 13 SGB X)',
          jargonExplanation:
            'Ermöglicht Angehörigen die direkte Korrespondenz mit der BARMER Pflegekasse.',
        },
        {
          id: 'doc-f2',
          folderId: 'fach_3_medizin_alltagshilfen',
          title: '10–14-Tage-Pflegetagebuch & Facharztbefund',
          status: 'vorhanden',
          updatedAt: '18.11.2026',
          hint: 'Dokumentiert den Hilfebedarf im Wochendurchschnitt bei Körperpflege und Treppensteigen.',
          requiredFor: ['begutachtung', 'widerspruch'],
        },
      ],
      callLogs: [
        {
          id: 'call-f1',
          date: '25.11.2026',
          contactPartner: 'Medizinischer Dienst (MD) Terminservice (Neutraler Beispiel-Eintrag)',
          channel: 'Telefonat',
          keyTakeaway: 'Angefragt, ob Begutachtungstermin vormittags stattfinden kann, damit die Hauptpflegeperson vor Ort ist.',
          nextStepDeadline: 'Terminbestätigung abwarten',
        },
      ],
      notes: [
        {
          id: 'note-f1',
          date: '30.11.2026',
          timeOfDay: '08:00 Uhr (morgens)',
          area: 'Mobilität',
          title: 'Treppensteigen ins Obergeschoss & Morgentoilette',
          supportType: 'Anleitung / Aufsicht',
          description: 'Braucht auf halber Treppe eine Pause sowie Stützhilfe und Aufsicht zur Sturzvermeidung.',
          timeSpentMinutes: 25,
          helperPerson: '[Beispiel-Angehörige(r)]',
        },
      ],
      homePackage: {
        useCareAllowance: true,
        useOutpatientService: false,
        useReliefBudget: true,
        conversionPercent: 0,
        useConsumablesBudget: true,
        useEmergencyCallSystem: false,
        useHomeAdaptation: true,
        useBavarianCareAllowance: true,
        useRespiteCare: false,
        estimatedMonthlyCareNeedEur: 350,
        plannedAdaptationNotes: 'Zweites Handlauf-Geländer an der Treppe + Duschhocker im Bad (Zuschuss bis 4.180 €).',
        lastSituationEvent: null,
      },
      chatHistory: [],
    },
  ];
}

export function createInitialSampleProfiles(): CareCase[] {
  return createInitialSampleCases();
}

export interface CreateNewCareCaseParams {
  id?: string;
  displayLabel: string;
  role: UserRole;
  careFundId?: CareFundId;
  currentCareGrade: CareGrade;
  hasPowerOfAttorney?: boolean;
  postalCodeCity?: string;
  birthDate?: string;
  age?: number;
  insuranceNumber?: string;
}

export function createNewCareCase(params: CreateNewCareCaseParams): CareCase {
  // Enforce active MVP fund ('barmer') if an unavailable fund was passed
  const requestedFund = getCareFundConfig(params.careFundId || DEFAULT_CARE_FUND_ID);
  const fundCfg = requestedFund.isAvailableInMvp ? requestedFund : CARE_FUND_REGISTRY.barmer;
  const label = params.displayLabel.trim() || 'Eigener Fall';
  const grade = params.currentCareGrade;
  const hasPoa = params.hasPowerOfAttorney ?? true;
  const nowId = params.id || `case-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const todayStr = new Date().toLocaleDateString('de-DE');

  return {
    id: nowId,
    displayLabel: label,
    name: label,
    role: params.role,
    careFundId: fundCfg.careFundId,
    kassenId: fundCfg.kassenId,
    isDemoCase: false,
    birthDate: params.birthDate?.trim() || '[TT.MM.JJJJ]',
    age: params.age || 78,
    streetAddress: '[Straße & Hausnummer]',
    postalCodeCity: params.postalCodeCity?.trim() || '[80331 Musterort in Bayern]',
    regionLabel: 'Bayern',
    relationship: params.role === 'self' ? 'Selbst-Nutzer (eigener Fall)' : 'Angehörige Person',
    insuranceCategory: fundCfg.insuranceCategory,
    insuranceProvider: fundCfg.displayName,
    insuranceNumber: params.insuranceNumber?.trim() || fundCfg.samplePlaceholderNumber,
    currentCareGrade: grade,
    currentCareGradeStatus: String(grade) as CareGradeInputStatus,
    worseningStatus: 'ja_deutlich',
    worseningSummary:
      'Zunahme der Beeinträchtigungen der Selbstständigkeit im durchschnittlichen Wochenverlauf.',
    targetGoal:
      grade === 0
        ? `Erstantrag auf Pflegegrad bei der ${fundCfg.displayName}`
        : `Höherstufung von Pflegegrad ${grade} auf Pflegegrad ${Math.min(5, grade + 1)} (${fundCfg.displayName})`,
    hasPowerOfAttorney: hasPoa,
    caregiverName: params.role === 'self' ? '[Selbst-Nutzer]' : '[Bezugsperson / Bevollmächtigte(r)]',
    interviewCursor: 0,
    interviewAnswers: {},
    moduleExamples: {},
    applicationTracking: {
      submissionChannel: 'online_portal',
      submissionDate: new Date().toISOString().slice(0, 10),
      responseCode: '',
      prepChecklist: {
        medicationPlanReady: false,
        medicalReportsCopied: false,
        cheatSheetPrinted: false,
        companionInformed: false,
      },
      outcomeStatus: 'offen',
      decisionDate: '',
      approvedGrade: Math.min(5, Math.max(1, grade + 1)) as CareGrade,
    },
    documents: [
      {
        id: `doc-poa-${nowId}`,
        folderId: 'fach_2_antraege_vollmachten',
        title: `Vorsorgevollmacht / Betreuungsurkunde (Kopie für ${fundCfg.displayName})`,
        status: hasPoa ? 'vorhanden' : 'fehlt',
        updatedAt: todayStr,
        hint: fundCfg.powerOfAttorneyEmailWarning,
        requiredFor: ['begutachtung', 'widerspruch', 'alltag'],
      },
      {
        id: `doc-diary-${nowId}`,
        folderId: 'fach_3_medizin_alltagshilfen',
        title: '10–14-Tage-Pflegetagebuch & aktueller Medikamentenplan',
        status: 'in_arbeit',
        updatedAt: todayStr,
        hint: `Für die Begutachtung durch ${fundCfg.assessorBody} bereitlegen.`,
        requiredFor: ['begutachtung', 'widerspruch'],
      },
    ],
    callLogs: [],
    notes: [],
    homePackage: {
      useCareAllowance: true,
      useOutpatientService: false,
      useReliefBudget: true,
      conversionPercent: 0,
      useConsumablesBudget: true,
      useEmergencyCallSystem: false,
      useHomeAdaptation: true,
      useBavarianCareAllowance: grade >= 2,
      useRespiteCare: false,
      estimatedMonthlyCareNeedEur: 600,
      plannedAdaptationNotes: `Bodengleiche Dusche / Haltegriffe prüfen (Zuschuss bis 4.180 € über ${fundCfg.displayName}).`,
      lastSituationEvent: null,
    },
    chatHistory: [],
  };
}

export function createInitialAccountState(options?: { autostart?: boolean }): AccountState {
  const initialCases = createInitialSampleCases();
  const isAuto = Boolean(options?.autostart);

  return {
    account: {
      accountId: 'acc-local-mvp-eu-01',
      authStatus: 'local_mvp_account',
      displayName: 'Lokaler Test-Account (Vorbereitet für EU-Cloud-Auth)',
      emailPlaceholder: 'lokal-im-browser@pflege-lotse-bayern.example',
      euRegionHint: 'EU-Datenhaltung (100 % lokal im Browser · DSGVO Art. 9)',
    },
    settings: {
      highContrastLargeText: false,
      autoReadAloud: false,
      coCaregiverViewMode: false,
    },
    consent: isAuto
      ? {
          mvpAcknowledged: true,
          healthDataConsentArt9: true,
          caregiverAuthorityConfirmed: true,
          consentedAt: 'Autostart-Modus',
        }
      : {
          mvpAcknowledged: false,
          healthDataConsentArt9: false,
          caregiverAuthorityConfirmed: false,
          consentedAt: null,
        },
    activeCaseId: initialCases[0].id,
    cases: initialCases,
    hasCompletedTour: false,
    caregiverTherapy: createInitialCaregiverTherapyState(),
  };
}

export function completeAccountValueTour(
  accountState: AccountState,
  completed = true
): AccountState {
  return {
    ...accountState,
    hasCompletedTour: completed,
  };
}

export type OnboardingRecipientChoice =
  | 'mother'
  | 'father'
  | 'parent'
  | 'partner'
  | 'other_relative'
  | 'self';
export type OnboardingCareGradeChoice = 'none' | '1' | '2' | '3' | '4' | '5' | 'unsure';
export type OnboardingPressingNeedChoice =
  | 'overwhelmed'
  | 'apply_or_upgrade'
  | 'check_decision_objection'
  | 'organize_documents_everyday'
  | 'need_orientation';

export interface OnboardingRecipientResonance {
  recipient: OnboardingRecipientChoice;
  relationshipLabel: string;
  defaultDisplayLabel: string;
  dativePhrase: string;
  step2Heading: string;
  step2Subline: string;
  step2CareGradePrompt: string;
  step3Heading: string;
  step3Subline: string;
}

/**
 * Erzeugt die natürliche, persönliche Ansprache ab Schritt 2 des Onboardings
 * (z. B. „Wie ist die Situation bei deiner Mutter gerade?“).
 */
export function getOnboardingRecipientResonance(
  recipient: OnboardingRecipientChoice,
  customLabel?: string
): OnboardingRecipientResonance {
  const cleanCustom = (customLabel || '').trim();

  switch (recipient) {
    case 'mother':
      return {
        recipient,
        relationshipLabel: 'Meine Mutter',
        defaultDisplayLabel: cleanCustom || 'Meine Mutter',
        dativePhrase: 'bei deiner Mutter',
        step2Heading: 'Wie ist die Situation bei deiner Mutter gerade?',
        step2Subline:
          'Ein ruhiger, wertfreier Überblick. Wenn du etwas gerade nicht genau weißt, lassen wir es für heute einfach offen.',
        step2CareGradePrompt: 'Welcher Pflegegrad liegt bei deiner Mutter aktuell vor?',
        step3Heading: 'Was drückt gerade am meisten?',
        step3Subline:
          'Wähle einfach das, was sich mit Blick auf deine Mutter heute am wichtigsten anfühlt.',
      };
    case 'father':
      return {
        recipient,
        relationshipLabel: 'Mein Vater',
        defaultDisplayLabel: cleanCustom || 'Mein Vater',
        dativePhrase: 'bei deinem Vater',
        step2Heading: 'Wie ist die Situation bei deinem Vater gerade?',
        step2Subline:
          'Ein ruhiger, wertfreier Überblick. Wenn du etwas gerade nicht genau weißt, lassen wir es für heute einfach offen.',
        step2CareGradePrompt: 'Welcher Pflegegrad liegt bei deinem Vater aktuell vor?',
        step3Heading: 'Was drückt gerade am meisten?',
        step3Subline:
          'Wähle einfach das, was sich mit Blick auf deinen Vater heute am wichtigsten anfühlt.',
      };
    case 'parent':
      return {
        recipient,
        relationshipLabel: 'Mutter / Vater',
        defaultDisplayLabel: cleanCustom || 'Mutter / Vater',
        dativePhrase: 'bei deiner Mutter oder deinem Vater',
        step2Heading: 'Wie ist die Situation bei deiner Mutter oder deinem Vater gerade?',
        step2Subline:
          'Ein ruhiger, wertfreier Überblick. Wenn du etwas gerade nicht genau weißt, lassen wir es für heute einfach offen.',
        step2CareGradePrompt: 'Welcher Pflegegrad liegt aktuell vor?',
        step3Heading: 'Was drückt gerade am meisten?',
        step3Subline:
          'Wähle einfach das, wobei du heute am meisten Entlastung brauchst.',
      };
    case 'partner':
      return {
        recipient,
        relationshipLabel: 'Partner/in',
        defaultDisplayLabel: cleanCustom || 'Partner/in',
        dativePhrase: 'bei deinem Partner oder deiner Partnerin',
        step2Heading: 'Wie ist die Situation bei deinem Partner oder deiner Partnerin gerade?',
        step2Subline:
          'Ein ruhiger, wertfreier Überblick. Wenn du etwas gerade nicht genau weißt, lassen wir es für heute einfach offen.',
        step2CareGradePrompt: 'Welcher Pflegegrad liegt aktuell vor?',
        step3Heading: 'Was drückt gerade am meisten?',
        step3Subline:
          'Wähle einfach das, was euch heute am meisten Druck abnimmt.',
      };
    case 'other_relative':
      return {
        recipient,
        relationshipLabel: 'Andere nahestehende Person',
        defaultDisplayLabel: cleanCustom || 'Nahestehende Person',
        dativePhrase: 'bei der nahestehenden Person',
        step2Heading: 'Wie ist die Situation bei der nahestehenden Person gerade?',
        step2Subline:
          'Ein ruhiger, wertfreier Überblick. Wenn du etwas gerade nicht genau weißt, lassen wir es für heute einfach offen.',
        step2CareGradePrompt: 'Welcher Pflegegrad liegt aktuell vor?',
        step3Heading: 'Was drückt gerade am meisten?',
        step3Subline:
          'Wähle einfach das, wobei du heute am meisten Entlastung brauchst.',
      };
    case 'self':
      return {
        recipient,
        relationshipLabel: 'Für mich selbst',
        defaultDisplayLabel: cleanCustom || 'Mein eigener Fall',
        dativePhrase: 'bei dir',
        step2Heading: 'Wie ist deine Situation gerade?',
        step2Subline:
          'Ein ruhiger, wertfreier Überblick. Wenn du etwas gerade nicht genau weißt, lassen wir es für heute einfach offen.',
        step2CareGradePrompt: 'Welcher Pflegegrad liegt bei dir aktuell vor?',
        step3Heading: 'Was drückt gerade am meisten?',
        step3Subline:
          'Wähle einfach das, wobei du heute am meisten Unterstützung möchtest.',
      };
  }
}

export interface OnboardingTriageInput {
  recipient: OnboardingRecipientChoice;
  customLabel?: string;
  careFundId?: CareFundId;
  careGradeChoice: OnboardingCareGradeChoice;
  pressingNeed: OnboardingPressingNeedChoice;
}

export interface OnboardingTriageResult {
  careCase: CareCase;
  isOverwhelmed: boolean;
  transitionHeadline: string;
  transitionSubline: string;
  reliefHeadline: string;
  reliefSubline: string;
  reliefBullets: string[];
  recommendedTab: 'dashboard' | 'interview' | 'documents' | 'home_package';
}

/**
 * Erzeugt aus dem warmen 3-Schritte-Triage-Onboarding einen passend vorkonfigurierten
 * Pflegefall (`CareCase`) sowie die sofortige Entlastungs-Zusammenfassung für den Übergangs-Screen.
 */
export function buildCareCaseFromOnboardingTriage(
  input: OnboardingTriageInput
): OnboardingTriageResult {
  const role: UserRole = input.recipient === 'self' ? 'self' : 'caregiver';
  const resonance = getOnboardingRecipientResonance(input.recipient, input.customLabel);
  const resolvedLabel = resonance.defaultDisplayLabel;
  const isOverwhelmed = input.pressingNeed === 'overwhelmed';

  let numericGrade: CareGrade = 1;
  let gradeStatus: CareGradeInputStatus = '1';
  if (input.careGradeChoice === 'none') {
    numericGrade = 0;
    gradeStatus = '0';
  } else if (input.careGradeChoice === 'unsure') {
    numericGrade = 1;
    gradeStatus = 'unklar';
  } else if (input.careGradeChoice === '5') {
    numericGrade = 5;
    gradeStatus = '4';
  } else {
    numericGrade = Number(input.careGradeChoice) as CareGrade;
    gradeStatus = input.careGradeChoice as CareGradeInputStatus;
  }

  const baseCase = createNewCareCase({
    id: `case-onboarding-${Date.now()}`,
    displayLabel: resolvedLabel,
    role,
    careFundId: input.careFundId || 'barmer',
    currentCareGrade: numericGrade,
    hasPowerOfAttorney: true,
  });

  // Vorkonfiguration je nach drängendstem Anliegen (Schritt 3)
  let targetGoal = baseCase.targetGoal;
  let interviewCursor = 0;
  let outcomeStatus: ApplicationOutcomeStatus = 'offen';
  let submissionDate = '';
  let interviewAnswers: InterviewAnswerMap = {};

  if (input.pressingNeed === 'apply_or_upgrade') {
    targetGoal =
      numericGrade === 0
        ? 'Erstantrag auf Pflegegrad bei der BARMER Pflegekasse vorbereiten'
        : `Höherstufungsantrag von Pflegegrad ${numericGrade} auf Pflegegrad ${Math.min(5, numericGrade + 1)} bei der BARMER vorbereiten`;
    interviewCursor = 1;
  } else if (input.pressingNeed === 'check_decision_objection') {
    targetGoal =
      'BARMER-Pflegegrad-Bescheid & MD-Gutachten prüfen (1-Monats-Widerspruchsfrist sichern)';
    outcomeStatus = 'abgelehnt_zu_niedrig';
    submissionDate = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
    interviewCursor = 10;
    interviewAnswers = {
      m1_transfer_walking: 2,
      m1_stairs: 1,
      m2_cognition: 1,
      m3_behavior: 1,
      m4_washing_dressing: 2,
      m4_toilet_nutrition: 1,
      m5_medication_therapy: 2,
      m6_daily_life: 1,
    };
  } else if (input.pressingNeed === 'organize_documents_everyday') {
    targetGoal =
      '5 Dokumenten-Fächer, 10–14-Tage-Pflegetagebuch & Zuhause-Bleiben-Budgets in Ruhe ordnen';
    interviewCursor = 0;
  } else if (input.pressingNeed === 'overwhelmed') {
    targetGoal =
      'Ruhiger 2-Minuten-Anfang: Einen kurzen Satz zum Alltag festhalten, ohne Formular-Druck';
    interviewCursor = 0;
  } else {
    targetGoal =
      'Schritt-für-Schritt-Orientierung: Aktuellen Hilfebedarf und BARMER-Leistungen in Ruhe klären';
    interviewCursor = 0;
  }

  const configuredCase: CareCase = {
    ...baseCase,
    relationship: resonance.relationshipLabel,
    recipientRelation: input.recipient,
    pressingNeed: input.pressingNeed,
    isOverwhelmedStart: isOverwhelmed,
    currentCareGrade: numericGrade,
    currentCareGradeStatus: gradeStatus,
    targetGoal,
    interviewCursor,
    interviewAnswers,
    applicationTracking: {
      ...baseCase.applicationTracking,
      submissionDate,
      outcomeStatus,
      decisionDate:
        outcomeStatus === 'abgelehnt_zu_niedrig'
          ? new Date().toISOString().slice(0, 10)
          : '',
    },
  };

  const benefits = calculateBavarianBenefits(
    numericGrade === 0 ? 1 : numericGrade,
    configuredCase.homePackage
  );
  const monthlyHighlightEur = Math.max(131, benefits.selectedRecurringMonthlyTotal);

  const transitionHeadline = isOverwhelmed
    ? 'Das ist völlig verständlich. Du musst heute nichts Großes schaffen – wir starten mit einem einzigen, 2-minütigen Schritt.'
    : 'Dein persönlicher Fahrplan steht – wir gehen jetzt Schritt für Schritt vor.';

  const transitionSubline = isOverwhelmed
    ? 'Wir haben im Cockpit „Heute“ alles ausgeblendet, was jetzt warten kann. Ganz oben wartet nur ein kleiner, ruhiger Anfang auf dich: einen einzigen Satz notieren oder kurz einsprechen.'
    : 'Wir haben dein Cockpit „Heute“ ruhig auf deine Situation eingestellt, damit du immer nur die eine Aufgabe siehst, die jetzt wirklich wichtig ist.';

  const reliefHeadline = `Bis zu ${monthlyHighlightEur} €/Monat im Blick · BARMER-Regeln aktiv`;
  const reliefSubline = isOverwhelmed
    ? 'Niedrigschwelliger 2-Minuten-Start aktiviert · Alle BARMER-Fristen und Budgets (ab 131 €/Monat) bleiben im Hintergrund ruhig für dich vorbereitet.'
    : numericGrade >= 2
    ? `Pflegegrad ${numericGrade} vorkonfiguriert · Inkl. 131 €/Monat Entlastungsbetrag, Pflegegeld/Umwandlung & 1.000 €/Jahr Landespflegegeld Bayern.`
    : `Inkl. 131 €/Monat Entlastungsbetrag (§ 45b SGB XI), 42 €/Monat Pflegehilfsmittel & bis zu 4.180 € Bad-/Wohnungsumbau.`;

  const personBulletDetail =
    resolvedLabel === resonance.relationshipLabel
      ? resolvedLabel
      : `${resolvedLabel} (${resonance.relationshipLabel})`;

  const reliefBullets = [
    `Für wen wir Ordnung schaffen: ${personBulletDetail} · BARMER Pflegekasse`,
    isOverwhelmed
      ? 'Dein erster Schritt heute (2 Min.): Ein kurzes Ereignis einsprechen oder 1 Satz im Cockpit notieren'
      : input.pressingNeed === 'check_decision_objection'
      ? 'Fokus gesetzt: Bescheid-Prüfung, MD-Gutachten-Anforderung & 1-Monats-Widerspruch'
      : input.pressingNeed === 'organize_documents_everyday'
      ? 'Fokus gesetzt: 5 Dokumenten-Fächer, 10–14-Tage-Pflegetagebuch & monatliche Budgets'
      : 'Fokus gesetzt: Geführter Alltags-Check (6 NBA-Module) & formloser BARMER-Antrag',
    'Nichts wird ohne dich verschickt – du entscheidest über jeden Schritt in deinem Tempo.',
  ];

  return {
    careCase: configuredCase,
    isOverwhelmed,
    transitionHeadline,
    transitionSubline,
    reliefHeadline,
    reliefSubline,
    reliefBullets,
    recommendedTab: 'dashboard',
  };
}

export type CareJourneyPhaseId =
  | 'pre_application'
  | 'waiting_25_workdays'
  | 'approved_benefits'
  | 'objection_review';

export interface PhaseCompanionSignal {
  phaseId: CareJourneyPhaseId;
  badgeLabel: string;
  message: string;
  subHint: string;
}

/**
 * Erzeugt das sanfte, dynamische Begleit-Signal oben im Tab „Heute“ passend zur aktuellen Phase.
 */
export function getPhaseCompanionSignal(profile: CareProfile): PhaseCompanionSignal {
  const kasse = getCareFundConfig(profile.careFundId || profile.kassenId || profile.insuranceProvider);
  const outcome = profile.applicationTracking?.outcomeStatus || 'offen';
  const hasSubmissionDate = Boolean(profile.applicationTracking?.submissionDate?.trim());
  const answeredCount = INTERVIEW_QUESTIONS.filter(
    (q) => typeof profile.interviewAnswers?.[q.id] === 'number'
  ).length;

  if (outcome === 'bewilligt') {
    return {
      phaseId: 'approved_benefits',
      badgeLabel: 'Phase: Nach Bewilligung',
      message: 'Geschafft – jetzt sichern wir die Leistungen für euren Alltag.',
      subHint: `Pflegegrad ${profile.applicationTracking.approvedGrade || profile.currentCareGrade} bewilligt · 131 € Entlastungsbetrag, 40 % Umwandlung & Bayerisches Landespflegegeld prüfen.`,
    };
  }

  if (outcome === 'abgelehnt_zu_niedrig') {
    return {
      phaseId: 'objection_review',
      badgeLabel: 'Phase: Bescheid & Widerspruch',
      message: 'Wir prüfen den Bescheid in Ruhe gemeinsam und sichern eure 1-Monats-Frist.',
      subHint: `MD-Gutachten bei der ${kasse.shortName} anfordern und Modulwerte mit dem 10–14-Tage-Pflegetagebuch abgleichen.`,
    };
  }

  // Wenn Antrag bereits eingereicht wurde (und Alltags-Check beantwortet ist oder ein Versanddatum aktiv überwacht wird)
  if (hasSubmissionDate && answeredCount >= INTERVIEW_QUESTIONS.length) {
    const tracker = calculate25WorkdaysTracker(profile.applicationTracking.submissionDate);
    return {
      phaseId: 'waiting_25_workdays',
      badgeLabel: 'Phase: 25-Tage-Frist läuft',
      message: `Der Antrag liegt bei der ${kasse.shortName}. Wir behalten die Frist für dich im Blick.`,
      subHint: `Gesetzliche 25-Arbeitstage-Frist (§ 18 SGB XI): Noch ${tracker.remainingWorkdays} Arbeitstage bis ${tracker.deadlineDateFormatted}.`,
    };
  }

  return {
    phaseId: 'pre_application',
    badgeLabel: profile.isOverwhelmedStart ? 'Phase: Ein kleiner Anfang' : 'Phase: Ruhige Vorbereitung',
    message: 'Wir bereiten alles in Ruhe vor – nichts wird ohne dich verschickt.',
    subHint: profile.isOverwhelmedStart
      ? 'Du musst heute nichts Großes schaffen. Ein einziger notierter Satz zum Alltag reicht für heute völlig aus.'
      : `Schritt für Schritt zum ${kasse.shortName}-Antrag und zum 1-seitigen Spickzettel für den ${kasse.assessorBody}.`,
  };
}

export function updateCaregiverTherapyInAccount(
  accountState: AccountState,
  nextTherapy: CaregiverTherapyState
): AccountState {
  return {
    ...accountState,
    caregiverTherapy: normalizeCaregiverTherapyState(nextTherapy),
  };
}

export function completeCaregiverLessonInAccount(
  accountState: AccountState,
  lessonId: string
): AccountState {
  return {
    ...accountState,
    caregiverTherapy: completeKvtLessonInTherapy(accountState.caregiverTherapy, lessonId),
  };
}

export function recordCaregiverCheckInInAccount(
  accountState: AccountState,
  entry: CaregiverCheckInEntry
): AccountState {
  return {
    ...accountState,
    caregiverTherapy: recordCaregiverCheckIn(accountState.caregiverTherapy, entry),
  };
}

export function getActiveCareCase(accountState: AccountState): CareCase {
  const found = accountState.cases.find((c) => c.id === accountState.activeCaseId);
  if (found) return found;
  if (accountState.cases.length > 0) return accountState.cases[0];
  return createInitialSampleCases()[0];
}

export function switchActiveCareCase(
  accountState: AccountState,
  targetCaseId: string
): AccountState {
  const exists = accountState.cases.some((c) => c.id === targetCaseId);
  if (!exists) return accountState;
  return {
    ...accountState,
    activeCaseId: targetCaseId,
  };
}

export function addCareCaseToAccount(
  accountState: AccountState,
  newCase: CareCase
): AccountState {
  const normalized = normalizeCareCase(newCase, newCase.role || 'caregiver');
  return {
    ...accountState,
    activeCaseId: normalized.id,
    cases: [...accountState.cases, normalized],
  };
}

export function updateCareCaseInAccount(
  accountState: AccountState,
  updatedCase: CareProfile
): AccountState {
  const existing = accountState.cases.find((c) => c.id === updatedCase.id);
  const normalized = normalizeCareCase(
    {
      ...existing,
      ...updatedCase,
      displayLabel: updatedCase.displayLabel || updatedCase.name || existing?.displayLabel || 'Pflegefall',
      chatHistory: updatedCase.chatHistory ?? existing?.chatHistory ?? [],
      contactedServices: updatedCase.contactedServices ?? existing?.contactedServices ?? [],
    },
    updatedCase.role || existing?.role || 'caregiver'
  );

  return {
    ...accountState,
    cases: accountState.cases.map((c) => (c.id === normalized.id ? normalized : c)),
  };
}

export function deleteCareCaseFromAccount(
  accountState: AccountState,
  caseIdToDelete: string
): AccountState {
  const remaining = accountState.cases.filter((c) => c.id !== caseIdToDelete);
  if (remaining.length === 0) {
    const freshDemo = createInitialSampleCases()[0];
    return {
      ...accountState,
      activeCaseId: freshDemo.id,
      cases: [freshDemo],
    };
  }
  const nextActiveId =
    accountState.activeCaseId === caseIdToDelete ? remaining[0].id : accountState.activeCaseId;
  return {
    ...accountState,
    activeCaseId: nextActiveId,
    cases: remaining,
  };
}

export function appendCaseChatMessage(
  accountState: AccountState,
  caseId: string,
  message: CareCaseChatMessage
): AccountState {
  return {
    ...accountState,
    cases: accountState.cases.map((c) =>
      c.id === caseId
        ? {
            ...c,
            chatHistory: [...(c.chatHistory || []), message],
          }
        : c
    ),
  };
}

export function clearCaseChatHistory(
  accountState: AccountState,
  caseId: string
): AccountState {
  return {
    ...accountState,
    cases: accountState.cases.map((c) =>
      c.id === caseId
        ? {
            ...c,
            chatHistory: [],
          }
        : c
    ),
  };
}

