import React, { useState } from 'react';
import {
  ShieldCheck,
  Trash2,
  Check,
  AlertTriangle,
  Users,
  UserCheck,
  Eye,
  FileCheck2,
  CalendarClock,
  FolderKanban,
  ArrowRight,
  ArrowLeft,
  Clock,
  X,
  FlaskConical,
  HeartHandshake,
  Sparkles,
} from 'lucide-react';
import {
  CARE_FUND_REGISTRY,
  CareCase,
  CareProfile,
  ConsentState,
  OnboardingCareGradeChoice,
  OnboardingPressingNeedChoice,
  OnboardingRecipientChoice,
  OnboardingTriageResult,
  UserRole,
  buildCareCaseFromOnboardingTriage,
  getOnboardingRecipientResonance,
  validateConsentGate,
} from '../utils/careLogic';
import { JargonInfo } from './JargonInfo';
import { RuhepolLogo } from './RuhepolLogo';

interface ConsentGateViewProps {
  consent: ConsentState;
  role: UserRole;
  coCaregiverViewMode: boolean;
  sampleProfile: CareProfile;
  highContrastLargeText: boolean;
  onToggleHighContrastLargeText: () => void;
  onUpdateConsent: (next: ConsentState) => void;
  onChangeRole: (role: UserRole) => void;
  onToggleCoCaregiverMode: (enabled: boolean) => void;
  onResetAllData: () => void;
  onEnterApp: () => void;
  onEnterDemoCase: () => void;
  onCompleteOnboardingTriage?: (configuredCase: CareCase) => void;
}

const RECIPIENT_CARDS: {
  id: OnboardingRecipientChoice;
  title: string;
  subtitle: string;
  defaultLabelPlaceholder: string;
}[] = [
  {
    id: 'mother',
    title: 'Meine Mutter',
    subtitle: 'Ich begleite meine Mutter bei Pflegegrad, Anträgen oder im Alltag zu Hause.',
    defaultLabelPlaceholder: 'z. B. Mutter Hannelore',
  },
  {
    id: 'father',
    title: 'Mein Vater',
    subtitle: 'Ich unterstütze meinen Vater bei Pflegegrad, Anträgen oder Alltagshilfen.',
    defaultLabelPlaceholder: 'z. B. Vater Franz',
  },
  {
    id: 'partner',
    title: 'Partner/in',
    subtitle: 'Ich sorge für meinen Ehe- oder Lebenspartner zu Hause.',
    defaultLabelPlaceholder: 'z. B. Mein Partner / Meine Partnerin',
  },
  {
    id: 'other_relative',
    title: 'Andere nahestehende Person',
    subtitle: 'Ich helfe Großeltern, Geschwistern oder einem vertrauten Menschen.',
    defaultLabelPlaceholder: 'z. B. Oma Maria oder Onkel Karl',
  },
  {
    id: 'self',
    title: 'Für mich selbst',
    subtitle: 'Ich möchte meinen eigenen Pflegegrad und meine BARMER-Leistungen in Ruhe ordnen.',
    defaultLabelPlaceholder: 'z. B. Mein eigener Pflegefall',
  },
];

const CARE_GRADE_CARDS: {
  id: OnboardingCareGradeChoice;
  label: string;
  sub: string;
  fullWidth?: boolean;
}[] = [
  { id: 'none', label: 'Noch keiner', sub: 'Erstantrag in Ruhe vorbereiten' },
  { id: '1', label: 'Pflegegrad 1', sub: '131 € Entlastung / Umbau' },
  { id: '2', label: 'Pflegegrad 2', sub: 'Pflegegeld / Sachleistung' },
  { id: '3', label: 'Pflegegrad 3', sub: 'Erhöhter Hilfebedarf' },
  { id: '4', label: 'Pflegegrad 4', sub: 'Schwerste Beeinträchtigung' },
  { id: '5', label: 'Pflegegrad 5', sub: 'Besondere Anforderungen' },
  {
    id: 'unsure',
    label: 'Ich weiß es gerade nicht genau – das klären wir später',
    sub: 'Völlig in Ordnung. Wir starten ohne diese Angabe und tragen sie später nach.',
    fullWidth: true,
  },
];

const PRESSING_NEED_CARDS: {
  id: OnboardingPressingNeedChoice;
  title: string;
  description: string;
  badge: string;
  isGentleOverwhelmOption?: boolean;
}[] = [
  {
    id: 'overwhelmed',
    title: 'Mir wächst gerade alles über den Kopf',
    description: 'Ich brauche erst einmal Ruhe und einen ganz kleinen Anfang.',
    badge: '2-Minuten-Anfang',
    isGentleOverwhelmOption: true,
  },
  {
    id: 'apply_or_upgrade',
    title: 'Pflegegrad beantragen / erhöhen',
    description:
      'Der Hilfebedarf im Alltag ist gestiegen – wir bereiten den Antrag und den 1-seitigen MD-Spickzettel ruhig vor.',
    badge: 'Antrag & MD-Spickzettel',
  },
  {
    id: 'check_decision_objection',
    title: 'Bescheid prüfen / Widerspruch',
    description:
      'Der Pflegegrad-Bescheid ist zu niedrig oder wurde abgelehnt – wir sichern die 1-Monats-Frist und prüfen das Gutachten.',
    badge: '1-Monats-Widerspruch',
  },
  {
    id: 'organize_documents_everyday',
    title: 'Unterlagen & Alltag ordnen',
    description:
      'Schluss mit dem Zettel-Chaos: 5 feste Dokumenten-Fächer, 10–14-Tage-Pflegetagebuch und monatliche Budgets.',
    badge: '5 Fächer & Budgets',
  },
  {
    id: 'need_orientation',
    title: 'Ich weiß noch gar nicht, wo anfangen',
    description:
      'Wir verschaffen uns gemeinsam einen ersten ruhigen Überblick – ohne Formular-Druck.',
    badge: 'Ruhige Orientierung',
  },
];

export const ConsentGateView: React.FC<ConsentGateViewProps> = ({
  consent,
  role,
  coCaregiverViewMode,
  highContrastLargeText,
  onToggleHighContrastLargeText,
  onUpdateConsent,
  onChangeRole,
  onToggleCoCaregiverMode,
  onResetAllData,
  onEnterApp,
  onEnterDemoCase,
  onCompleteOnboardingTriage,
}) => {
  const [consentModalOpen, setConsentModalOpen] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);

  // Warm 3-Step Triage Onboarding in Duolingo Focus Mode
  const [triageOpen, setTriageOpen] = useState<boolean>(false);
  const [triageStep, setTriageStep] = useState<1 | 2 | 3 | 4>(1); // 1..3 = Fragen, 4 = Beruhigender Übergangs-Screen
  const [recipientChoice, setRecipientChoice] = useState<OnboardingRecipientChoice>('mother');
  const [customCaseLabel, setCustomCaseLabel] = useState<string>('');
  const [careGradeChoice, setCareGradeChoice] = useState<OnboardingCareGradeChoice>('2');
  const [pressingNeedChoice, setPressingNeedChoice] =
    useState<OnboardingPressingNeedChoice>('apply_or_upgrade');
  const [triageResult, setTriageResult] = useState<OnboardingTriageResult | null>(null);

  const barmerFund = CARE_FUND_REGISTRY.barmer;

  const handleOpenTriageOnboarding = () => {
    setTriageStep(1);
    setTriageResult(null);
    setTriageOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFinishStep3ToTransition = () => {
    const built = buildCareCaseFromOnboardingTriage({
      recipient: recipientChoice,
      customLabel: customCaseLabel,
      careFundId: 'barmer',
      careGradeChoice,
      pressingNeed: pressingNeedChoice,
    });
    setTriageResult(built);
    setTriageStep(4);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmTransitionAndOpenCockpit = () => {
    const finalResult =
      triageResult ||
      buildCareCaseFromOnboardingTriage({
        recipient: recipientChoice,
        customLabel: customCaseLabel,
        careFundId: 'barmer',
        careGradeChoice,
        pressingNeed: pressingNeedChoice,
      });

    onUpdateConsent({
      mvpAcknowledged: true,
      healthDataConsentArt9: true,
      caregiverAuthorityConfirmed: true,
      consentedAt: `Geführtes 60-Sek.-Onboarding · ${new Date().toLocaleString('de-DE')}`,
    });

    if (onCompleteOnboardingTriage) {
      onCompleteOnboardingTriage(finalResult.careCase);
    } else {
      onChangeRole(finalResult.careCase.role);
      onEnterApp();
    }
  };

  const handleConfirmStart = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateConsentGate(consent, role);
    if (!check.valid) {
      setValidationErrors(check.errors);
      return;
    }
    setValidationErrors([]);
    onUpdateConsent({
      ...consent,
      consentedAt: new Date().toLocaleString('de-DE'),
    });
    setConsentModalOpen(false);
    onEnterApp();
  };

  const handleResetClick = () => {
    onResetAllData();
    setValidationErrors([]);
    setResetFeedback(
      'Alle Test- und Profildaten wurden auf die neutralen BARMER-Musterdaten zurückgesetzt.'
    );
  };

  // ============================================================================
  // WARMES 3-SCHRITTE-TRIAGE-ONBOARDING IM DUOLINGO-FOKUS-MODUS (OHNE SEITENLEISTE)
  // ============================================================================
  if (triageOpen) {
    const activeStepNum = triageStep <= 3 ? triageStep : 3;
    const progressPercent = triageStep === 4 ? 100 : Math.round((activeStepNum / 3) * 100);
    const activeRecipientMeta =
      RECIPIENT_CARDS.find((c) => c.id === recipientChoice) || RECIPIENT_CARDS[0];
    const resonance = getOnboardingRecipientResonance(recipientChoice, customCaseLabel);

    return (
      <div className="min-h-screen bg-[#F3EFE6] text-[#1C1917] flex flex-col justify-between p-4 sm:p-8">
        {/* Top Focus Bar: Ruhepol Hero Brand + Fortschrittsbalken 1 / 3 bis 3 / 3 */}
        <header className="max-w-xl w-full mx-auto space-y-4 pt-1">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#1C1917]/[0.06]">
            <RuhepolLogo variant="hero" />

            <button
              type="button"
              onClick={() => setTriageOpen(false)}
              aria-label="Onboarding schließen und zurück zur Startseite"
              className="px-3.5 py-2 rounded-xl bg-[#FCFBF8] hover:bg-[#EAE4D7] border border-[#1C1917]/[0.07] text-xs font-medium text-[#1C1917] inline-flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
            >
              <X className="w-4 h-4" strokeWidth={1.6} />
              <span>Zurück</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="px-3 py-1 rounded-full bg-[#C2593F]/12 text-[#C2593F] text-xs font-semibold whitespace-nowrap">
                {triageStep <= 3 ? (
                  <>
                    Schritt <span className="font-mono tabular-nums">{triageStep}</span> /{' '}
                    <span className="font-mono tabular-nums">3</span>
                  </>
                ) : (
                  'Dein persönlicher Fahrplan'
                )}
              </span>
              <span className="text-xs font-medium text-[#57534E]">
                Ruhiger Einstieg · BARMER-Begleitung
              </span>
            </div>
          </div>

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

        {/* Center Focus Card */}
        <main className="max-w-xl w-full mx-auto my-6 sm:my-10">
          {/* SCHRITT 1 / 3: FÜR WEN SORGST DU GERADE? */}
          {triageStep === 1 && (
            <article
              aria-label="Onboarding Schritt 1 von 3"
              className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6"
            >
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[#1A3A34]">
                  Schritt 1 von 3 · Persönliche Zuordnung
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917] tracking-[-0.02em] leading-snug">
                  Für wen sorgst du gerade?
                </h1>
                <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                  Wir stimmen alle Fragen, Vollmachts-Hinweise und Checklisten sofort ruhig auf eure Beziehung ab.
                </p>
              </div>

              <div
                className="grid grid-cols-1 gap-2.5"
                role="radiogroup"
                aria-label="Für wen sorgst du gerade?"
              >
                {RECIPIENT_CARDS.map((card) => {
                  const isSelected = recipientChoice === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setRecipientChoice(card.id)}
                      className={`w-full text-left p-4 rounded-2xl border transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                        isSelected
                          ? 'bg-[#1A3A34] text-[#FCFBF8] border-[#1A3A34]'
                          : 'bg-[#F3EFE6]/70 hover:bg-[#EAE4D7] text-[#1C1917] border-[#1C1917]/[0.07]'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="text-base font-semibold">{card.title}</div>
                        <p
                          className={`text-xs leading-relaxed ${
                            isSelected ? 'text-[#FCFBF8]/85' : 'text-[#57534E]'
                          }`}
                        >
                          {card.subtitle}
                        </p>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-[#FCFBF8] text-[#1A3A34]'
                            : 'bg-[#FCFBF8] border border-[#1C1917]/20'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" strokeWidth={2.2} />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Optionales Rufnamen-Label */}
              <div className="pt-3 border-t border-[#1C1917]/[0.06] space-y-1.5">
                <label
                  htmlFor="onboarding-custom-label"
                  className="text-xs font-semibold text-[#1C1917] block"
                >
                  Optionales Rufnamen-Label für deinen Fall-Ordner (bleibt lokal in deinem Browser):
                </label>
                <input
                  id="onboarding-custom-label"
                  type="text"
                  value={customCaseLabel}
                  onChange={(e) => setCustomCaseLabel(e.target.value)}
                  placeholder={activeRecipientMeta.defaultLabelPlaceholder}
                  className="w-full rounded-xl bg-[#F3EFE6]/80 border border-[#1C1917]/[0.08] px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#57534E]/75 focus:border-[#1A3A34] focus:outline-none"
                />
              </div>
            </article>
          )}

          {/* SCHRITT 2 / 3: SITUATION & KASSE (MIT PERSÖNLICHER RESONANZ) */}
          {triageStep === 2 && (
            <article
              aria-label="Onboarding Schritt 2 von 3"
              className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6"
            >
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[#1A3A34]">
                  Schritt 2 von 3 · Situation &amp; Pflegekasse ({resonance.relationshipLabel})
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917] tracking-[-0.02em] leading-snug">
                  {resonance.step2Heading}
                </h1>
                <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                  {resonance.step2Subline}
                </p>
              </div>

              {/* Pflegekasse: BARMER vorausgewählt */}
              <div className="p-4 rounded-2xl bg-[#F3EFE6]/85 border border-[#1C1917]/[0.07] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="inline-flex items-center px-3 py-1.5 rounded-xl shrink-0"
                    style={{ backgroundColor: barmerFund.brandSoftBg }}
                  >
                    <barmerFund.BrandLogo className="h-6 w-auto" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#1C1917]">
                      {barmerFund.displayName}
                    </div>
                    <div className="text-xs text-[#57534E]">
                      Vorausgewählt · Begutachtung durch {barmerFund.assessorBody}
                    </div>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#EAF2ED] text-[#2A5C45] text-xs font-semibold shrink-0">
                  Aktiv
                </span>
              </div>

              {/* Pflegegrad Auswahlkarten */}
              <div className="space-y-2.5">
                <div className="text-xs font-semibold text-[#1C1917]">
                  {resonance.step2CareGradePrompt}
                </div>
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                  role="radiogroup"
                  aria-label="Aktueller Pflegegrad"
                >
                  {CARE_GRADE_CARDS.map((card) => {
                    const isSelected = careGradeChoice === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setCareGradeChoice(card.id)}
                        className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                          card.fullWidth ? 'sm:col-span-2' : ''
                        } ${
                          isSelected
                            ? 'bg-[#1A3A34] text-[#FCFBF8] border-[#1A3A34]'
                            : 'bg-[#F3EFE6]/70 hover:bg-[#EAE4D7] text-[#1C1917] border-[#1C1917]/[0.07]'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="text-sm font-semibold">{card.label}</div>
                          <div
                            className={`text-xs ${
                              isSelected ? 'text-[#FCFBF8]/80' : 'text-[#57534E]'
                            }`}
                          >
                            {card.sub}
                          </div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 shrink-0" strokeWidth={2} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </article>
          )}

          {/* SCHRITT 3 / 3: WAS DRÜCKT GERADE AM MEISTEN? */}
          {triageStep === 3 && (
            <article
              aria-label="Onboarding Schritt 3 von 3"
              className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6"
            >
              <div className="space-y-2">
                <span className="text-xs font-semibold text-[#1A3A34]">
                  Schritt 3 von 3 · Dein wichtigster Fokus ({resonance.relationshipLabel})
                </span>
                <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917] tracking-[-0.02em] leading-snug">
                  {resonance.step3Heading}
                </h1>
                <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                  {resonance.step3Subline}
                </p>
              </div>

              <div
                className="grid grid-cols-1 gap-3"
                role="radiogroup"
                aria-label="Was drückt gerade am meisten?"
              >
                {PRESSING_NEED_CARDS.map((card) => {
                  const isSelected = pressingNeedChoice === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setPressingNeedChoice(card.id)}
                      className={`w-full text-left p-4 rounded-2xl border transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                        isSelected
                          ? 'bg-[#1A3A34] text-[#FCFBF8] border-[#1A3A34]'
                          : card.isGentleOverwhelmOption
                          ? 'bg-[#F3EFE6] hover:bg-[#EAE4D7] text-[#1C1917] border-[#C2593F]/35'
                          : 'bg-[#F3EFE6]/70 hover:bg-[#EAE4D7] text-[#1C1917] border-[#1C1917]/[0.07]'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-semibold">{card.title}</span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                              isSelected
                                ? 'bg-[#FCFBF8]/15 text-[#FCFBF8]'
                                : card.isGentleOverwhelmOption
                                ? 'bg-[#C2593F]/12 text-[#C2593F]'
                                : 'bg-[#FCFBF8] text-[#1A3A34]'
                            }`}
                          >
                            {card.badge}
                          </span>
                        </div>
                        <p
                          className={`text-xs leading-relaxed ${
                            isSelected ? 'text-[#FCFBF8]/85' : 'text-[#57534E]'
                          }`}
                        >
                          {card.description}
                        </p>
                      </div>

                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-[#FCFBF8] text-[#1A3A34]'
                            : 'bg-[#FCFBF8] border border-[#1C1917]/20'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" strokeWidth={2.2} />}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="p-3.5 rounded-xl bg-[#EAF2ED] text-xs text-[#2A5C45] flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.6} />
                <span>
                  Datenschutz-Garantie (Art. 9 DSGVO): Alle Angaben bleiben lokal in deinem Browser gespeichert und können jederzeit mit einem Klick gelöscht werden.
                </span>
              </div>
            </article>
          )}

          {/* ÜBERGANGS-SCREEN NACH SCHRITT 3: BERUHIGENDE ZUSAMMENFASSUNG & ERLEICHTERUNG */}
          {triageStep === 4 && triageResult && (
            <article
              aria-label="Dein persönlicher Fahrplan steht"
              className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EAF2ED] text-[#2A5C45] text-xs font-semibold">
                <Sparkles className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                <span>Bis zu 131 €/Monat im Blick · BARMER-Regeln aktiv</span>
              </div>

              <div className="space-y-3">
                <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917] tracking-[-0.02em] leading-snug">
                  {triageResult.transitionHeadline}
                </h1>
                <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                  {triageResult.transitionSubline}
                </p>
              </div>

              {/* Individuelle Erleichterungs-Box */}
              <div className="p-5 rounded-2xl bg-[#F3EFE6] border border-[#1C1917]/[0.07] space-y-3">
                <div className="text-sm font-semibold text-[#1A3A34]">
                  {triageResult.reliefHeadline}
                </div>
                <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                  {triageResult.reliefSubline}
                </p>

                <ul className="space-y-2 pt-2 border-t border-[#1C1917]/[0.06] text-xs sm:text-sm text-[#1C1917]">
                  {triageResult.reliefBullets.map((bullet, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#2A5C45] shrink-0 mt-0.5" strokeWidth={2} />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleConfirmTransitionAndOpenCockpit}
                  className="w-full px-6 py-3.5 rounded-xl bg-[#C2593F] hover:bg-[#A84A32] text-[#FCFBF8] text-base font-medium inline-flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
                >
                  <span>
                    {triageResult.isOverwhelmed
                      ? 'Zum ruhigen 2-Minuten-Anfang im Cockpit „Heute“'
                      : 'Cockpit „Heute“ jetzt öffnen'}
                  </span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.8} />
                </button>
              </div>
            </article>
          )}
        </main>

        {/* Bottom Navigation Bar */}
        <footer className="max-w-xl w-full mx-auto pt-2 pb-4">
          {triageStep <= 3 ? (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  if (triageStep === 1) {
                    setTriageOpen(false);
                  } else {
                    setTriageStep((prev) => (prev - 1) as 1 | 2 | 3);
                  }
                }}
                className="px-5 py-3 rounded-xl bg-[#FCFBF8] hover:bg-[#EAE4D7] border border-[#1C1917]/[0.07] text-sm font-medium text-[#1C1917] inline-flex items-center gap-2 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.6} />
                <span>Zurück</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (triageStep < 3) {
                    setTriageStep((prev) => (prev + 1) as 1 | 2 | 3);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  } else {
                    handleFinishStep3ToTransition();
                  }
                }}
                className="flex-1 sm:flex-none px-6 py-3 rounded-xl bg-[#C2593F] hover:bg-[#A84A32] text-[#FCFBF8] text-sm sm:text-base font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <span>{triageStep < 3 ? 'Weiter' : 'Persönlichen Fahrplan erstellen'}</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3 text-xs text-[#57534E]">
              <button
                type="button"
                onClick={() => setTriageStep(3)}
                className="hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
                <span>Angaben nochmal ändern</span>
              </button>
              <span>Inkl. kurzer 3-Punkte-Einführung im Cockpit</span>
            </div>
          )}
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3EFE6] text-[#1C1917] flex flex-col justify-between p-4 sm:p-8">
      {/* Slim Top Utility Strip */}
      <header className="max-w-4xl w-full mx-auto flex items-center justify-between gap-4 pb-4 border-b border-[#1C1917]/[0.06]">
        <RuhepolLogo variant="header" />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleHighContrastLargeText}
            aria-pressed={highContrastLargeText}
            aria-label="Große Schrift / Hoher Kontrast umschalten"
            title="Große Schrift / Hoher Kontrast"
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-xl border transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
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
            onClick={() => setConsentModalOpen(true)}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-[#57534E] bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-xl hover:text-[#1C1917] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#2A5C45]" strokeWidth={1.6} />
            <span>Rolle &amp; Datenschutz</span>
          </button>
        </div>
      </header>

      {/* Centered Single-Screen Editorial Welcome Card (Grounded Empathy, No Cold Product Pitch) */}
      <main className="flex-1 flex items-center justify-center py-8">
        <section className="max-w-3xl w-full bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-7 sm:p-10 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#1C1917]/[0.06]">
            <RuhepolLogo variant="hero" />

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#F3EFE6] text-[#1A3A34] text-xs font-medium">
                <span>Ausgabe Bayern · BARMER-Begleitung</span>
              </span>
              <span className="text-xs font-medium text-[#57534E]">
                100 % lokal im Browser
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#1C1917] tracking-[-0.02em] leading-tight text-balance">
              Du musst das nicht allein tragen.
            </h1>
            <p className="text-base sm:text-lg text-[#57534E] leading-relaxed">
              Wenn Mutter, Vater oder ein nahestehender Mensch plötzlich mehr Hilfe braucht, fühlen sich Ohnmacht und Bürokratie schnell überwältigend an. Wir nehmen dich Schritt für Schritt an die Hand – in deinem Tempo.
            </p>
          </div>

          {/* 3 kurze, menschliche Vertrauensanker (ohne Icons-Überladung) */}
          <div
            aria-label="Drei Vertrauensanker"
            className="grid grid-cols-1 sm:grid-cols-3 gap-5 py-5 border-y border-[#1C1917]/[0.06]"
          >
            <div className="space-y-1">
              <div className="text-sm font-semibold text-[#1A3A34]">
                Kein Amtsdeutsch
              </div>
              <p className="text-xs text-[#57534E] leading-relaxed">
                Wir übersetzen Paragrafen, BARMER-Regeln und Gutachter-Fragen in ruhige Alltagssprache.
              </p>
            </div>

            <div className="space-y-1 sm:pl-5 sm:border-l sm:border-[#1C1917]/[0.06]">
              <div className="text-sm font-semibold text-[#1A3A34]">
                Immer nur ein Schritt
              </div>
              <p className="text-xs text-[#57534E] leading-relaxed">
                Statt langer Formulare siehst du heute immer nur die eine kleine Aufgabe, die jetzt dran ist.
              </p>
            </div>

            <div className="space-y-1 sm:pl-5 sm:border-l sm:border-[#1C1917]/[0.06]">
              <div className="text-sm font-semibold text-[#1A3A34]">
                Nichts wird ohne dich verschickt
              </div>
              <p className="text-xs text-[#57534E] leading-relaxed">
                Wir bereiten Anträge und den 1-seitigen Spickzettel lokal für dich vor – du behältst jederzeit die Kontrolle.
              </p>
            </div>
          </div>

          {resetFeedback && (
            <div
              role="status"
              className="p-4 bg-[#EAF2ED] rounded-xl flex items-center justify-between gap-3 text-xs sm:text-sm text-[#2A5C45]"
            >
              <span className="flex items-center gap-2 font-medium">
                <Check className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                <span>{resetFeedback}</span>
              </span>
              <button
                type="button"
                onClick={() => setResetFeedback(null)}
                className="px-3 py-1 text-xs font-semibold underline cursor-pointer"
              >
                OK
              </button>
            </div>
          )}

          {/* Primary & Demo Action Buttons */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <button
                type="button"
                onClick={handleOpenTriageOnboarding}
                className="flex-1 px-5 py-3.5 text-base font-medium text-[#FCFBF8] bg-[#C2593F] rounded-xl hover:bg-[#A84A32] transition-colors inline-flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <span>In 60 Sekunden starten</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
              </button>

              <button
                type="button"
                onClick={onEnterDemoCase}
                className="px-5 py-3.5 text-sm sm:text-base font-medium text-[#1A3A34] bg-[#F3EFE6] rounded-xl hover:bg-[#EAE4D7] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <FlaskConical className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                <span>Beispiel-Fall (Demo) ansehen</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
              <span>
                Alle Angaben bleiben geschützt in deinem Browser und lassen sich jederzeit löschen.
              </span>

              <button
                type="button"
                onClick={() => setPreviewModalOpen(true)}
                className="px-2 font-medium text-[#1A3A34] hover:underline cursor-pointer inline-flex items-center"
              >
                Erst kurz ansehen, was wir gemeinsam ordnen →
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet 1-line Legal Framing Footer */}
      <footer className="max-w-4xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#1C1917]/[0.06] text-xs text-[#57534E]">
        <span>
          MVP-Prototyp (BARMER · Bayern) · Keine Rechts-/Pflegeberatung (§ 7a SGB XI) · Art. 9 DSGVO lokal
        </span>
        <button
          type="button"
          onClick={handleResetClick}
          className="px-2 font-medium text-[#9A5B13] hover:underline cursor-pointer inline-flex items-center gap-1"
        >
          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.6} />
          <span>Test-/Profildaten löschen</span>
        </button>
      </footer>

      {/* Modal 1: Was ich konkret bekomme */}
      {previewModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-preview-title"
          className="fixed inset-0 z-50 bg-[#1C1917]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#1C1917]/[0.06]">
              <div>
                <span className="text-xs font-medium text-[#1A3A34]">
                  3 konkrete Ergebnisse + Selbstfürsorge
                </span>
                <h2 id="welcome-preview-title" className="font-display text-xl font-medium text-[#1C1917] mt-0.5">
                  Was du im Pflege-Guide Schritt für Schritt erhältst
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalOpen(false)}
                aria-label="Vorschau schließen"
                className="p-2 rounded-xl text-[#57534E] hover:text-[#1C1917] hover:bg-[#EAE4D7]/60 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.6} />
              </button>
            </div>

            <div className="divide-y divide-[#1C1917]/[0.06] text-sm">
              <div className="py-3.5 first:pt-0">
                <div className="font-semibold text-[#1C1917]">
                  1. Formloser BARMER-Höherstufungsantrag &amp; MD-Spickzettel
                </div>
                <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                  Wir prüfen die 6 NBA-Module im Wochendurchschnitt (inkl. Höchstwert Modul 2/3 &amp; 40 %
                  Selbstversorgung) und erstellen dein druckfertiges Anschreiben samt 1-Seiten-Spickzettel.
                </p>
              </div>
              <div className="py-3.5">
                <div className="font-semibold text-[#1C1917]">
                  2. BARMER-Versandwege, 25-Tage-Timer &amp; Widerspruch
                </div>
                <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                  Checkliste für „Meine BARMER“, Vorgangs-Code oder Briefpost (lose ohne Klammern), 25-Arbeitstage-Timer
                  und 1-Monats-Widerspruchsvorlage.
                </p>
              </div>
              <div className="py-3.5">
                <div className="font-semibold text-[#1C1917]">
                  3. 5 Dokumenten-Fächer, 10–14-Tage-Pflegetagebuch &amp; Budgets
                </div>
                <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                  Kein Zettel-Chaos: 5 feste Fächer, 30-Sek.-Telefonnotiz, 10–14-Tage-Pflegetagebuch und
                  Zuhause-Bleiben-Paket Bayern (131 € Entlastung, 40 % Umwandlung, 4.180 € Umbau).
                </p>
              </div>
              <div className="py-3.5 last:pb-0">
                <div className="font-semibold text-[#1C1917] flex items-center gap-1.5">
                  <HeartHandshake className="w-4 h-4 text-[#1A3A34]" strokeWidth={1.6} />
                  <span>4. Selbstfürsorge für dich (12-Wochen-KVT-Programm)</span>
                </div>
                <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                  36 kurze 5-Minuten-Einheiten speziell für pflegende Angehörige gegen Überlastung, Schuldgefühle und
                  Schlafprobleme – 100 % deterministisch und geschützt.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#1C1917]/[0.06]">
              <button
                type="button"
                onClick={() => {
                  setPreviewModalOpen(false);
                  onEnterDemoCase();
                }}
                className="px-5 py-3 text-xs sm:text-sm font-medium text-[#1A3A34] bg-[#F3EFE6] rounded-xl hover:bg-[#EAE4D7] cursor-pointer"
              >
                Beispiel-Fall (Demo) öffnen
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewModalOpen(false);
                  handleOpenTriageOnboarding();
                }}
                className="px-5 py-3 text-xs sm:text-sm font-medium text-[#FCFBF8] bg-[#C2593F] rounded-xl hover:bg-[#A84A32] cursor-pointer"
              >
                In 60 Sekunden starten
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Rollenwahl & Datenschutz-Freigabe (Art. 9 DSGVO) */}
      {consentModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="consent-modal-title"
          className="fixed inset-0 z-50 bg-[#1C1917]/40 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleConfirmStart}
            className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6 my-8 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#1C1917]/[0.06]">
              <div>
                <span className="text-xs font-medium text-[#1A3A34]">
                  Kurze Freigabe vor dem Start
                </span>
                <h2 id="consent-modal-title" className="font-display text-xl font-medium text-[#1C1917] mt-0.5">
                  Rolle wählen &amp; lokale Datenverarbeitung bestätigen
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setConsentModalOpen(false)}
                aria-label="Freigabe-Dialog schließen"
                className="p-2 rounded-xl text-[#57534E] hover:text-[#1C1917] hover:bg-[#EAE4D7]/60 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.6} />
              </button>
            </div>

            {/* Rollenwahl */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => onChangeRole('caregiver')}
                aria-pressed={role === 'caregiver'}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  role === 'caregiver'
                    ? 'border-[#1A3A34] bg-[#EAE4D7]/70 text-[#1C1917]'
                    : 'border-[#1C1917]/[0.07] bg-[#F3EFE6]/60 text-[#57534E] hover:bg-[#F3EFE6]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-[#1C1917] flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#1A3A34]" strokeWidth={1.6} />
                    <span>Angehöriger / Bevollmächtigter</span>
                  </span>
                  {role === 'caregiver' && <Check className="w-4 h-4 text-[#2A5C45]" strokeWidth={1.6} />}
                </div>
                <p className="text-xs text-[#57534E] mt-1">
                  Ich unterstütze eine pflegebedürftige Person.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onChangeRole('self')}
                aria-pressed={role === 'self'}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  role === 'self'
                    ? 'border-[#1A3A34] bg-[#EAE4D7]/70 text-[#1C1917]'
                    : 'border-[#1C1917]/[0.07] bg-[#F3EFE6]/60 text-[#57534E] hover:bg-[#F3EFE6]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-[#1C1917] flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-[#1A3A34]" strokeWidth={1.6} />
                    <span>Selbst-Nutzer</span>
                  </span>
                  {role === 'self' && <Check className="w-4 h-4 text-[#2A5C45]" strokeWidth={1.6} />}
                </div>
                <p className="text-xs text-[#57534E] mt-1">
                  Ich prüfe meinen eigenen Pflegegrad bei der BARMER.
                </p>
              </button>
            </div>

            <div className="py-3 border-y border-[#1C1917]/[0.06] flex items-center justify-between gap-3">
              <span className="text-xs text-[#57534E] flex items-center gap-2">
                <Eye className="w-4 h-4 text-[#1A3A34] shrink-0" strokeWidth={1.6} />
                <span>Optionaler Co-Kümmerer-Lesemodus (für Geschwister)</span>
              </span>
              <label className="inline-flex items-center gap-2 px-2 text-xs font-medium text-[#1C1917] cursor-pointer">
                <input
                  type="checkbox"
                  checked={coCaregiverViewMode}
                  onChange={(e) => onToggleCoCaregiverMode(e.target.checked)}
                  className="w-4 h-4 rounded border-[#1C1917]/20 text-[#1A3A34]"
                />
                <span>Aktivieren</span>
              </label>
            </div>

            {/* 3 Clean Consent Checkboxes */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1C1917]">
                  Datenschutz &amp; MVP-Einordnung
                </span>
                <JargonInfo
                  term="Art. 9 DSGVO & § 7a SGB XI"
                  explanation="Alle Eingaben bleiben lokal im Browser (LocalStorage) und können jederzeit mit 1 Klick gelöscht werden. Der Lotse ersetzt keine Rechts- oder Pflegeberatung."
                />
              </div>

              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F3EFE6]/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent.mvpAcknowledged}
                  onChange={(e) =>
                    onUpdateConsent({
                      ...consent,
                      mvpAcknowledged: e.target.checked,
                    })
                  }
                  className="mt-0.5 w-4 h-4 rounded border-[#1C1917]/20 text-[#1A3A34] shrink-0"
                />
                <span className="text-xs text-[#57534E] leading-relaxed">
                  <strong className="font-semibold text-[#1C1917] block">
                    MVP-Prototyp (Keine Rechts-/Pflegeberatung, keine Pflegegrad-Garantie)
                  </strong>
                  Über den Pflegegrad entscheidet die Pflegekasse (z. B. BARMER) nach Begutachtung durch den MD.
                </span>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F3EFE6]/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent.healthDataConsentArt9}
                  onChange={(e) =>
                    onUpdateConsent({
                      ...consent,
                      healthDataConsentArt9: e.target.checked,
                    })
                  }
                  className="mt-0.5 w-4 h-4 rounded border-[#1C1917]/20 text-[#1A3A34] shrink-0"
                />
                <span className="text-xs text-[#57534E] leading-relaxed">
                  <strong className="font-semibold text-[#1C1917] block">
                    Lokale Verarbeitung sensibler Gesundheits- &amp; Pflegedaten (Art. 9 DSGVO)
                  </strong>
                  Ich willige ein, dass meine Angaben lokal im Browser zur Erstellung von Antrag &amp; Spickzettel
                  verarbeitet werden.
                </span>
              </label>

              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F3EFE6]/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent.caregiverAuthorityConfirmed}
                  onChange={(e) =>
                    onUpdateConsent({
                      ...consent,
                      caregiverAuthorityConfirmed: e.target.checked,
                    })
                  }
                  className="mt-0.5 w-4 h-4 rounded border-[#1C1917]/20 text-[#1A3A34] shrink-0"
                />
                <span className="text-xs text-[#57534E] leading-relaxed">
                  <strong className="font-semibold text-[#1C1917] block">
                    Befugnis bei Angehörigen &amp; Vollmachts-Hinweis (keine unverschlüsselte E-Mail)
                  </strong>
                  Eingabe erfolgt im Einvernehmen; Vollmachten werden nur über „Meine BARMER“, Post oder Geschäftsstelle
                  eingereicht.
                </span>
              </label>
            </div>

            {validationErrors.length > 0 && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-[#FBF3E4] text-[#9A5B13] text-xs space-y-1"
              >
                <div className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                  <span>Bitte kurz bestätigen:</span>
                </div>
                <ul className="list-disc list-inside text-[#1C1917] space-y-0.5">
                  {validationErrors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#1C1917]/[0.06]">
              <button
                type="button"
                onClick={onEnterDemoCase}
                className="px-5 py-3 text-xs font-medium text-[#1A3A34] bg-[#F3EFE6] rounded-xl hover:bg-[#EAE4D7] cursor-pointer"
              >
                Direkt Beispiel-Fall (Demo) starten
              </button>
              <button
                type="submit"
                className="px-5 py-3 text-sm font-medium text-[#FCFBF8] bg-[#C2593F] rounded-xl hover:bg-[#A84A32] inline-flex items-center gap-2 cursor-pointer"
              >
                <span>Jetzt starten</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
