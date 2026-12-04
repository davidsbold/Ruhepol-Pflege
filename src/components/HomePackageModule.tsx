import React, { useEffect, useRef, useState } from 'react';
import {
  RefreshCw,
  Check,
  Euro,
  Info,
  X,
  MapPin,
  Phone,
  ExternalLink,
  Copy,
  ArrowLeft,
  ArrowRight,
  Plus,
  ShieldCheck,
  FolderCheck,
  Search,
  Map,
} from 'lucide-react';
import {
  CARE_FUND_REGISTRY,
  CareGrade,
  CareGradeInputStatus,
  CareProfile,
  ContactedLocalServiceStatus,
  DocumentFolderId,
  LocalHelpCategoryId,
  applySituationChangePreset,
  calculateBavarianBenefits,
  getCareFundConfig,
} from '../utils/careLogic';
import {
  LOCAL_HELP_CATEGORIES,
  LocalHelpSearchResult,
  LocalServiceHit,
  buildGoogleMapsDirectSearchUrl,
  buildGoogleMapsEmbedUrl,
  buildLocalServiceEmailTemplate,
  createManualLocalServiceHit,
  extractPlzFromProfile,
  findLocalServicesByPlz,
  getContactStatusLabel,
  saveContactedServiceToCase,
} from '../services/localHelpService';
import { JargonInfo } from './JargonInfo';

interface HomePackageModuleProps {
  profile: CareProfile;
  coCaregiverViewMode: boolean;
  onUpdateProfile: (updated: CareProfile) => void;
  onBackToDashboard: () => void;
  onNavigateToFolder?: (folderId: DocumentFolderId) => void;
}

export const HomePackageModule: React.FC<HomePackageModuleProps> = ({
  profile,
  coCaregiverViewMode,
  onUpdateProfile,
  onNavigateToFolder,
}) => {
  const [situationModalOpen, setSituationModalOpen] = useState(false);
  const [eventBanner, setEventBanner] = useState<string | null>(null);

  // ==========================================================================
  // 4-SCHRITTE-PLZ-HILFESUCHE (Google Maps Grounding + 2-Klick-Karte + Fach 5)
  // ==========================================================================
  const plzFinderRef = useRef<HTMLElement | null>(null);
  const [plzStep, setPlzStep] = useState<1 | 2 | 3 | 4>(1);
  const [plzInput, setPlzInput] = useState<string>(() =>
    extractPlzFromProfile(profile.postalCodeCity)
  );
  const [plzError, setPlzError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] =
    useState<LocalHelpCategoryId>('alltagshilfe');

  const [isSearchingMaps, setIsSearchingMaps] = useState(false);
  const [searchResult, setSearchResult] = useState<LocalHelpSearchResult | null>(
    null
  );
  const [showTwoClickMap, setShowTwoClickMap] = useState(false);
  const [showManualEntryForm, setShowManualEntryForm] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualAddress, setManualAddress] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualFormError, setManualFormError] = useState<string | null>(null);

  // Schritt 4: Ausgewählter Dienst, 4-Punkte-Checkliste, E-Mail & Ergebnis
  const [selectedService, setSelectedService] = useState<LocalServiceHit | null>(
    null
  );
  const [checkedQuestions, setCheckedQuestions] = useState<string[]>([]);
  const [contactStatus, setContactStatus] =
    useState<ContactedLocalServiceStatus>('kapazitaet_frei');
  const [contactNotes, setContactNotes] = useState('');
  const [showEmailTemplate, setShowEmailTemplate] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
  const [savedConfirmationMsg, setSavedConfirmationMsg] = useState<string | null>(
    null
  );

  // Synchronisiere PLZ bei Fallwechsel
  useEffect(() => {
    setPlzInput(extractPlzFromProfile(profile.postalCodeCity));
    setPlzStep(1);
    setSearchResult(null);
    setShowTwoClickMap(false);
    setSelectedService(null);
    setSavedConfirmationMsg(null);
  }, [profile.id, profile.postalCodeCity]);

  const pkg = profile.homePackage;
  const summary = calculateBavarianBenefits(profile.currentCareGrade, pkg);
  const fundId =
    profile.careFundId ||
    getCareFundConfig(profile.kassenId || profile.insuranceProvider).careFundId;
  const kassenCfg = CARE_FUND_REGISTRY[fundId];

  const activeCategoryMeta = LOCAL_HELP_CATEGORIES[selectedCategory];
  const cleanPlzForUrls = /^\d{5}$/.test(plzInput.trim())
    ? plzInput.trim()
    : extractPlzFromProfile(profile.postalCodeCity);
  const currentEmbedMapUrl =
    searchResult?.embedMapUrl ||
    buildGoogleMapsEmbedUrl(cleanPlzForUrls, activeCategoryMeta.searchTerm);
  const currentDirectMapsUrl =
    searchResult?.directMapsSearchUrl ||
    buildGoogleMapsDirectSearchUrl(cleanPlzForUrls, activeCategoryMeta.searchTerm);

  const handleToggleKey = (key: keyof typeof pkg) => {
    if (coCaregiverViewMode) return;
    onUpdateProfile({
      ...profile,
      homePackage: {
        ...pkg,
        [key]: !pkg[key],
      },
    });
  };

  const handleSituationPreset = (
    event: 'pflegegrad_erhoeht' | 'sturz_krankenhaus' | 'angehoeriger_faellt_aus',
    message: string
  ) => {
    if (coCaregiverViewMode) return;
    const updated = applySituationChangePreset(profile, event);
    onUpdateProfile(updated);
    setEventBanner(message);
    setSituationModalOpen(false);
  };

  const handleProceedFromStep1 = () => {
    const clean = plzInput.trim();
    if (!/^\d{5}$/.test(clean)) {
      setPlzError('Bitte gib eine gültige 5-stellige Postleitzahl ein (z. B. 80331).');
      return;
    }
    setPlzError(null);
    setPlzStep(2);
  };

  const handleRunMapsSearch = async (categoryToSearch: LocalHelpCategoryId) => {
    const clean = plzInput.trim();
    if (!/^\d{5}$/.test(clean)) {
      setPlzError('Bitte gib zuerst eine gültige 5-stellige Postleitzahl ein.');
      setPlzStep(1);
      return;
    }
    setPlzError(null);
    setSelectedCategory(categoryToSearch);
    setPlzStep(3);
    setShowTwoClickMap(false);
    setShowManualEntryForm(false);
    setManualFormError(null);
    setSavedConfirmationMsg(null);
    setIsSearchingMaps(true);

    const res = await findLocalServicesByPlz(clean, categoryToSearch);
    setSearchResult(res);
    setIsSearchingMaps(false);
    if (res.isFallbackMode) {
      setShowManualEntryForm(true);
    }
  };

  const handleQuickJumpToPlzCategory = (category: LocalHelpCategoryId) => {
    setSelectedCategory(category);
    plzFinderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const clean = plzInput.trim();
    if (/^\d{5}$/.test(clean)) {
      void handleRunMapsSearch(category);
    } else {
      setPlzStep(1);
    }
  };

  const handlePrepareContactStep4 = (service: LocalServiceHit) => {
    const catMeta = LOCAL_HELP_CATEGORIES[service.category] || activeCategoryMeta;
    setSelectedService(service);
    setCheckedQuestions([catMeta.checklistQuestions[0]]);
    setContactStatus('kapazitaet_frei');
    setContactNotes('');
    setShowEmailTemplate(false);
    setEmailCopied(false);
    setSavedConfirmationMsg(null);
    setPlzStep(4);
  };

  const handleTransferManualService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualName.trim()) {
      setManualFormError('Bitte trag den Namen des Anbieters ein.');
      return;
    }
    setManualFormError(null);
    const manualHit = createManualLocalServiceHit({
      name: manualName,
      address: manualAddress,
      phone: manualPhone,
      plz: cleanPlzForUrls,
      category: selectedCategory,
    });
    setManualName('');
    setManualAddress('');
    setManualPhone('');
    handlePrepareContactStep4(manualHit);
  };

  const handleToggleChecklistQuestion = (question: string) => {
    setCheckedQuestions((prev) =>
      prev.includes(question)
        ? prev.filter((q) => q !== question)
        : [...prev, question]
    );
  };

  const handleCopyEmailTemplate = async () => {
    if (!selectedService) return;
    const tpl = buildLocalServiceEmailTemplate({
      serviceName: selectedService.name,
      category: selectedService.category,
      plz: selectedService.plz,
      careGrade: profile.currentCareGrade,
      kassenShortName: kassenCfg.shortName,
      selectedQuestions: checkedQuestions,
    });
    const fullText = `Betreff: ${tpl.subject}\n\n${tpl.body}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 2500);
    } catch {
      setEmailCopied(true);
    }
  };

  const handleSaveContactResult = () => {
    if (!selectedService || coCaregiverViewMode) return;
    const updatedProfile = saveContactedServiceToCase(profile, {
      service: selectedService,
      checkedQuestions,
      status: contactStatus,
      notes: contactNotes,
    });
    onUpdateProfile(updatedProfile);
    setSavedConfirmationMsg(
      `Gespeichert: „${selectedService.name}“ wurde in deiner Kontaktliste und in Fach 5 (Telefon- & E-Mail-Notizen) abgelegt.`
    );
  };

  const contactedList = Array.isArray(profile.contactedServices)
    ? profile.contactedServices
    : [];

  return (
    <div className="space-y-7">
      {/* 1. Luftiger Header + Live Budget Strip (ohne Box-in-Box) */}
      <section className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-medium text-[#57534E] block">
              Leistungs-Bilanz · SGB XI &amp; Bayern-Bonus
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917] tracking-[-0.02em] flex items-center gap-2.5">
              <Euro className="w-5 h-5 text-[#1A3A34]" strokeWidth={1.6} />
              <span>Zuhause-Bleiben-Paket Bayern ({kassenCfg.displayName})</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#57534E]">
              Kombinieren Sie Ihre Leistungsbausteine in einfacher Sprache für {profile.name}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <label htmlFor="package-grade-sim" className="text-xs font-medium text-[#57534E]">
                Pflegegrad:
              </label>
              <select
                id="package-grade-sim"
                disabled={coCaregiverViewMode}
                value={profile.currentCareGrade}
                onChange={(e) => {
                  const g = Number(e.target.value) as CareGrade;
                  onUpdateProfile({
                    ...profile,
                    currentCareGrade: g,
                    currentCareGradeStatus: String(g) as CareGradeInputStatus,
                  });
                }}
                className="px-4 py-2.5 text-xs font-medium bg-[#F3EFE6] border border-[#1C1917]/[0.07] rounded-xl text-[#1C1917]"
              >
                <option value={1}>Pflegegrad 1</option>
                <option value={2}>Pflegegrad 2</option>
                <option value={3}>Pflegegrad 3</option>
                <option value={4}>Pflegegrad 4</option>
                <option value={5}>Pflegegrad 5</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setSituationModalOpen(true)}
              className="px-4 py-2.5 text-xs sm:text-sm font-medium text-[#1A3A34] bg-[#F3EFE6] rounded-xl hover:bg-[#EAE4D7] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-4 h-4" strokeWidth={1.6} />
              <span>Situation hat sich geändert</span>
            </button>
          </div>
        </div>

        {/* Clean 4-Column Live Budget Strip with Hairline Dividers (No Nested Boxes) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-5 border-t border-[#1C1917]/[0.06]">
          <div className="space-y-1.5">
            <label htmlFor="input-monthly-need" className="block text-xs font-medium text-[#57534E]">
              Bedarf / Monat (€)
            </label>
            <input
              id="input-monthly-need"
              type="number"
              min={0}
              max={5000}
              step={50}
              disabled={coCaregiverViewMode}
              value={pkg.estimatedMonthlyCareNeedEur}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  homePackage: {
                    ...pkg,
                    estimatedMonthlyCareNeedEur: Number(e.target.value) || 0,
                  },
                })
              }
              className="w-full px-3.5 py-2 text-sm font-mono font-medium bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917] tabular-nums"
            />
          </div>

          <div className="space-y-1 lg:pl-6 lg:border-l lg:border-[#1C1917]/[0.06] flex flex-col justify-center">
            <div className="text-xs font-medium text-[#2A5C45]">
              Kassen-Budgets
            </div>
            <div className="font-mono text-2xl font-medium text-[#2A5C45] tabular-nums">
              {summary.selectedRecurringMonthlyTotal} € <span className="text-xs font-sans font-normal text-[#57534E]">/ Mon.</span>
            </div>
          </div>

          <div className="space-y-1 lg:pl-6 lg:border-l lg:border-[#1C1917]/[0.06] flex flex-col justify-center">
            <div className="text-xs font-medium text-[#57534E]">
              Eigenanteil (ca.)
            </div>
            <div className="font-mono text-2xl font-medium text-[#1C1917] tabular-nums">
              {summary.estimatedMonthlyCopay} € <span className="text-xs font-sans font-normal text-[#57534E]">/ Mon.</span>
            </div>
          </div>

          <div className="space-y-1 lg:pl-6 lg:border-l lg:border-[#1C1917]/[0.06] flex flex-col justify-center">
            <div className="text-xs font-medium text-[#1A3A34]">
              Umbau &amp; Bayern-Bonus
            </div>
            <div className="font-mono text-sm font-medium text-[#1C1917] tabular-nums">
              {summary.oneTimeHomeAdaptationMax} € Umbau · {summary.bavarianCareAllowanceYearly} €/J.
            </div>
          </div>
        </div>

        {eventBanner && (
          <div
            role="status"
            className="p-4 rounded-xl bg-[#EAF2ED] text-xs sm:text-sm text-[#2A5C45] flex items-center justify-between gap-3"
          >
            <span className="flex items-center gap-2 font-medium">
              <Check className="w-4 h-4 text-[#2A5C45] shrink-0" strokeWidth={1.6} />
              <span>{eventBanner}</span>
            </span>
            <button
              type="button"
              onClick={() => setEventBanner(null)}
              className="px-3 py-1 text-xs font-semibold underline cursor-pointer"
            >
              OK
            </button>
          </div>
        )}
      </section>

      {/* ==================================================================== */}
      {/* 2. GEFÜHRTE 4-SCHRITTE-PLZ-HILFESUCHE (Google Maps Grounding + 2-Klick-Karte) */}
      {/* ==================================================================== */}
      <section
        ref={plzFinderRef}
        aria-label="Lokale Hilfsdienste per Postleitzahl finden"
        className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6"
      >
        {/* Ruhiger Fokus-Header mit Schritt-Anzeige 1 / 4 bis 4 / 4 */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#1C1917]/[0.06]">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[#C2593F]">
                Lokale Hilfe vor Ort · Schritt {plzStep} / 4
              </span>
              <span className="text-xs text-[#57534E]">·</span>
              <span className="text-xs text-[#57534E] inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1A3A34]" strokeWidth={1.6} />
                <span>Nur PLZ &amp; Kategorie (Art. 9 DSGVO)</span>
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-medium text-[#1C1917] tracking-[-0.02em] flex items-center gap-2">
              <MapPin className="w-5 h-5 text-[#1A3A34] shrink-0" strokeWidth={1.6} />
              <span>Anlaufstellen &amp; Pflegedienste in deiner Nähe finden</span>
            </h2>
          </div>

          {/* Fortschrittsbalken 1/4 bis 4/4 (horizontal, ohne 44px Button-Min-Height) */}
          <div
            className="flex items-center gap-2"
            aria-label={`Fortschritt Schritt ${plzStep} von 4`}
          >
            <span className="text-xs font-mono font-medium text-[#57534E] mr-1">
              {plzStep} / 4
            </span>
            {([1, 2, 3, 4] as const).map((s) => (
              <span
                key={s}
                className={`block h-2 rounded-full transition-all ${
                  plzStep === s
                    ? 'w-8 bg-[#1A3A34]'
                    : plzStep > s
                      ? 'w-5 bg-[#2A5C45]'
                      : 'w-5 bg-[#EAE4D7]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* SCHRITT 1: 5-stellige Postleitzahl eingeben */}
        {/* ------------------------------------------------------------------ */}
        {plzStep === 1 && (
          <div className="max-w-xl space-y-5">
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-medium text-[#1C1917]">
                1. In welcher Postleitzahl wird Unterstützung gebraucht?
              </h3>
              <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                Wir suchen passende Anlaufstellen direkt im Wohnort. Es werden niemals persönliche Daten oder Gesundheitsangaben an Google Maps übertragen.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 max-w-xs">
                <label htmlFor="plz-search-input" className="sr-only">
                  5-stellige Postleitzahl
                </label>
                <input
                  id="plz-search-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={5}
                  value={plzInput}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').slice(0, 5);
                    setPlzInput(digits);
                    if (plzError) setPlzError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleProceedFromStep1();
                    }
                  }}
                  placeholder="z. B. 80331"
                  className="w-full px-4 py-3 text-base font-mono font-medium bg-[#F3EFE6] border border-[#1C1917]/[0.1] rounded-xl text-[#1C1917] focus:outline-none focus:border-[#1A3A34]"
                />
              </div>

              <button
                type="button"
                onClick={handleProceedFromStep1}
                className="px-5 py-3 text-xs sm:text-sm font-medium text-[#FCFBF8] bg-[#1A3A34] hover:bg-[#122925] rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Weiter zur Auswahl</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.6} />
              </button>
            </div>

            {plzError && (
              <p role="alert" className="text-xs font-medium text-[#C2593F]">
                {plzError}
              </p>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* SCHRITT 2: Hilfekategorie + passender SGB-XI-Budgettopf */}
        {/* ------------------------------------------------------------------ */}
        {plzStep === 2 && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-1">
                <h3 className="font-display text-lg font-medium text-[#1C1917]">
                  2. Welche Entlastung suchst du für PLZ <span className="font-mono">{plzInput}</span>?
                </h3>
                <p className="text-xs sm:text-sm text-[#57534E]">
                  Wähle einen Bereich – wir zeigen dir direkt, aus welchem Budgettopf der {kassenCfg.shortName} das bezahlt wird.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPlzStep(1)}
                className="self-start px-3 py-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] bg-[#F3EFE6] rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
                <span>PLZ ändern ({plzInput})</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(Object.values(LOCAL_HELP_CATEGORIES) as Array<
                (typeof LOCAL_HELP_CATEGORIES)[LocalHelpCategoryId]
              >).map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => void handleRunMapsSearch(cat.id)}
                    className={`p-5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-[#F3EFE6]/90 border-[#1A3A34]/40 shadow-[0_2px_12px_rgba(26,58,52,0.06)]'
                        : 'bg-[#FCFBF8] border-[#1C1917]/[0.08] hover:bg-[#F3EFE6]/60'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#1A3A34] bg-[#EAF2ED] px-2.5 py-1 rounded-lg">
                          {cat.budgetBadge}
                        </span>
                        <Search className="w-4 h-4 text-[#1A3A34] shrink-0" strokeWidth={1.6} />
                      </div>
                      <div className="font-display text-base sm:text-lg font-medium text-[#1C1917]">
                        {cat.title}
                      </div>
                      <p className="text-xs text-[#57534E] leading-relaxed">
                        {cat.budgetExplanation}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#1C1917]/[0.06] flex items-center justify-between text-xs font-medium text-[#1A3A34]">
                      <span>Anlaufstellen in PLZ {plzInput} suchen</span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* SCHRITT 3: Ruhige Ergebnis-Darstellung + DSGVO 2-Klick-Karte + Fallback */}
        {/* ------------------------------------------------------------------ */}
        {plzStep === 3 && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="text-xs font-medium text-[#2A5C45]">
                  {activeCategoryMeta.title} · {activeCategoryMeta.budgetBadge}
                </span>
                <h3 className="font-display text-lg sm:text-xl font-medium text-[#1C1917]">
                  Anlaufstellen für PLZ <span className="font-mono">{cleanPlzForUrls}</span>
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlzStep(2)}
                  className="px-3 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917] bg-[#F3EFE6] rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
                  <span>Andere Kategorie</span>
                </button>

                {/* DSGVO-konforme 2-Klick-Kartenansicht Toggle */}
                <button
                  type="button"
                  onClick={() => setShowTwoClickMap((prev) => !prev)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-xl inline-flex items-center gap-1.5 cursor-pointer ${
                    showTwoClickMap
                      ? 'bg-[#1A3A34] text-[#FCFBF8] hover:bg-[#122925]'
                      : 'bg-[#F3EFE6] text-[#1A3A34] hover:bg-[#EAE4D7]'
                  }`}
                >
                  <Map className="w-3.5 h-3.5" strokeWidth={1.6} />
                  <span>
                    {showTwoClickMap
                      ? 'Google Maps Karte ausblenden'
                      : 'Auf Google Maps Karte zeigen'}
                  </span>
                </button>
              </div>
            </div>

            {/* DSGVO 2-Klick-Karte (lädt erst nach aktivem Klick) */}
            {showTwoClickMap && (
              <div className="space-y-2 p-4 rounded-2xl bg-[#F3EFE6]/70 border border-[#1C1917]/[0.08]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#57534E]">
                  <span className="font-medium text-[#1C1917]">
                    Externe Google-Maps-Ansicht · Es werden nur PLZ und Kategorie übertragen
                  </span>
                  <a
                    href={currentDirectMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1A3A34] font-medium underline inline-flex items-center gap-1"
                  >
                    <span>Im großen Google-Maps-Fenster öffnen</span>
                    <ExternalLink className="w-3 h-3" strokeWidth={1.6} />
                  </a>
                </div>
                <iframe
                  title={`Google Maps Suche für ${activeCategoryMeta.searchTerm} in PLZ ${cleanPlzForUrls}`}
                  src={currentEmbedMapUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full h-[260px] rounded-2xl border border-[#1C1917]/[0.08] bg-[#FCFBF8]"
                />
              </div>
            )}

            {/* Ruhiger Ladezustand während der Google-Maps-Suche */}
            {isSearchingMaps && (
              <div
                role="status"
                className="p-6 rounded-2xl bg-[#F3EFE6]/70 border border-[#1C1917]/[0.07] flex flex-col sm:flex-row items-center gap-4"
              >
                <div className="w-9 h-9 rounded-xl bg-[#1A3A34]/10 flex items-center justify-center shrink-0">
                  <RefreshCw className="w-4 h-4 text-[#1A3A34] animate-spin" strokeWidth={1.6} />
                </div>
                <div className="space-y-1 text-center sm:text-left">
                  <div className="text-sm font-medium text-[#1C1917]">
                    Suche passende Anlaufstellen in Google Maps für PLZ {cleanPlzForUrls} …
                  </div>
                  <p className="text-xs text-[#57534E]">
                    Wir wählen maximal 3 übersichtliche Anlaufstellen vor, damit du nicht von langen Listen erschlagen wirst.
                  </p>
                </div>
              </div>
            )}

            {/* Ausfallsicherer Demo-Fallback bei 429 / Netzwerkfehler / 0 Treffern */}
            {!isSearchingMaps && searchResult?.isFallbackMode && (
              <div className="p-5 sm:p-6 rounded-2xl bg-[#F3EFE6]/80 border border-[#1C1917]/[0.08] space-y-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-[#C2593F]">
                    Direkte Karten-Auswahl verfügbar
                  </div>
                  <p className="text-sm font-medium text-[#1C1917] leading-relaxed">
                    {searchResult.fallbackMessage ||
                      'Die automatische Vorauswahl macht gerade eine kurze Pause – du kannst Anbieter direkt auf der Karte ansehen und hier übernehmen.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {!showTwoClickMap && (
                    <button
                      type="button"
                      onClick={() => setShowTwoClickMap(true)}
                      className="px-4 py-2.5 text-xs font-medium text-[#FCFBF8] bg-[#1A3A34] hover:bg-[#122925] rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Map className="w-3.5 h-3.5" strokeWidth={1.6} />
                      <span>Google Maps Karte laden</span>
                    </button>
                  )}

                  <a
                    href={currentDirectMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 text-xs font-medium text-[#1A3A34] bg-[#FCFBF8] border border-[#1C1917]/[0.1] hover:bg-[#EAE4D7] rounded-xl inline-flex items-center gap-1.5 transition-colors"
                  >
                    <span>Google-Maps-Suche in neuem Tab öffnen</span>
                    <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.6} />
                  </a>
                </div>
              </div>
            )}

            {/* Maximal 3 übersichtliche Treffer-Karten */}
            {!isSearchingMaps &&
              searchResult &&
              searchResult.services.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {searchResult.services.slice(0, 3).map((service) => (
                    <div
                      key={service.id}
                      className="p-5 rounded-2xl bg-[#FCFBF8] border border-[#1C1917]/[0.08] shadow-[0_2px_12px_rgba(28,25,23,0.03)] flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-display text-base font-medium text-[#1C1917] leading-snug">
                            {service.name}
                          </h4>
                          {service.rating && (
                            <span className="px-2 py-0.5 rounded-lg bg-[#F3EFE6] text-[11px] font-mono font-medium text-[#1A3A34] shrink-0">
                              ★ {service.rating}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-[#57534E] leading-relaxed">
                          {service.address}
                        </p>

                        {service.focusSummary && (
                          <p className="text-xs text-[#1A3A34] font-medium">
                            {service.focusSummary}
                          </p>
                        )}

                        {/* Telefonnummer (niemals erfunden!) oder Direktlink zu Google Maps */}
                        <div className="pt-1">
                          {service.phone ? (
                            <a
                              href={`tel:${service.phone.replace(/\s+/g, '')}`}
                              className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-[#1A3A34] hover:underline"
                            >
                              <Phone className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
                              <span>{service.phone}</span>
                            </a>
                          ) : (
                            <a
                              href={service.mapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#1A3A34] underline"
                            >
                              <Phone className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
                              <span>Telefonnummer in Google Maps prüfen</span>
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#1C1917]/[0.06] space-y-2.5">
                        <a
                          href={service.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-[#57534E] hover:text-[#1A3A34] inline-flex items-center gap-1"
                        >
                          <span>In Google Maps öffnen</span>
                          <ExternalLink className="w-3 h-3" strokeWidth={1.6} />
                        </a>

                        <button
                          type="button"
                          onClick={() => handlePrepareContactStep4(service)}
                          className="w-full px-4 py-2.5 text-xs font-medium text-[#FCFBF8] bg-[#1A3A34] hover:bg-[#122925] rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <span>Kontakt vorbereiten</span>
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

            {/* Option unter den Karten: "+ Anderen Dienst aus der Karte eintragen" */}
            {!isSearchingMaps && (
              <div className="pt-2">
                {!showManualEntryForm && !searchResult?.isFallbackMode ? (
                  <button
                    type="button"
                    onClick={() => setShowManualEntryForm(true)}
                    className="px-4 py-2.5 text-xs font-medium text-[#1A3A34] bg-[#F3EFE6] hover:bg-[#EAE4D7] rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" strokeWidth={1.6} />
                    <span>+ Anderen Dienst aus der Karte eintragen</span>
                  </button>
                ) : (
                  <form
                    onSubmit={handleTransferManualService}
                    className="p-5 rounded-2xl bg-[#F3EFE6]/75 border border-[#1C1917]/[0.08] space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="font-display text-base font-medium text-[#1C1917]">
                          Dienst für Checkliste übernehmen
                        </h4>
                        <p className="text-xs text-[#57534E]">
                          Trag einen Anbieter ein, den du auf der Google-Maps-Karte entdeckt hast – wir bereiten sofort die 4-Punkte-Checkliste vor.
                        </p>
                      </div>
                      {!searchResult?.isFallbackMode && (
                        <button
                          type="button"
                          onClick={() => setShowManualEntryForm(false)}
                          className="p-1.5 text-xs text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                        >
                          Schließen
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label
                          htmlFor="manual-service-name"
                          className="block text-xs font-medium text-[#1C1917] mb-1"
                        >
                          Name des Dienstes *
                        </label>
                        <input
                          id="manual-service-name"
                          type="text"
                          value={manualName}
                          onChange={(e) => {
                            setManualName(e.target.value);
                            if (manualFormError) setManualFormError(null);
                          }}
                          placeholder="z. B. Caritas Sozialstation"
                          className="w-full px-3.5 py-2 text-xs bg-[#FCFBF8] border border-[#1C1917]/[0.1] rounded-xl text-[#1C1917]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="manual-service-phone"
                          className="block text-xs font-medium text-[#1C1917] mb-1"
                        >
                          Telefonnummer (optional)
                        </label>
                        <input
                          id="manual-service-phone"
                          type="text"
                          value={manualPhone}
                          onChange={(e) => setManualPhone(e.target.value)}
                          placeholder="z. B. 089 123456"
                          className="w-full px-3.5 py-2 text-xs bg-[#FCFBF8] border border-[#1C1917]/[0.1] rounded-xl text-[#1C1917]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="manual-service-address"
                          className="block text-xs font-medium text-[#1C1917] mb-1"
                        >
                          Adresse / Ort (optional)
                        </label>
                        <input
                          id="manual-service-address"
                          type="text"
                          value={manualAddress}
                          onChange={(e) => setManualAddress(e.target.value)}
                          placeholder={`z. B. PLZ ${cleanPlzForUrls}`}
                          className="w-full px-3.5 py-2 text-xs bg-[#FCFBF8] border border-[#1C1917]/[0.1] rounded-xl text-[#1C1917]"
                        />
                      </div>
                    </div>

                    {manualFormError && (
                      <p role="alert" className="text-xs font-medium text-[#C2593F]">
                        {manualFormError}
                      </p>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="px-4 py-2.5 text-xs font-medium text-[#FCFBF8] bg-[#1A3A34] hover:bg-[#122925] rounded-xl inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <span>Dienst für Checkliste übernehmen</span>
                        <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* SCHRITT 4: Kontakt-Checkliste, E-Mail-Vorlage & Speichern in Fach 5 */}
        {/* ------------------------------------------------------------------ */}
        {plzStep === 4 && selectedService && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="text-xs font-medium text-[#2A5C45]">
                  {LOCAL_HELP_CATEGORIES[selectedService.category].title} ·{' '}
                  {LOCAL_HELP_CATEGORIES[selectedService.category].budgetBadge}
                </span>
                <h3 className="font-display text-xl font-medium text-[#1C1917]">
                  4. Gesprächs-Checkliste für {selectedService.name}
                </h3>
                <p className="text-xs text-[#57534E]">
                  {selectedService.address} · PLZ {selectedService.plz}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlzStep(3)}
                  className="px-3.5 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917] bg-[#F3EFE6] rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
                  <span>Zurück zur Auswahl</span>
                </button>

                {selectedService.phone ? (
                  <a
                    href={`tel:${selectedService.phone.replace(/\s+/g, '')}`}
                    className="px-4 py-2 text-xs font-mono font-medium text-[#FCFBF8] bg-[#1A3A34] hover:bg-[#122925] rounded-xl inline-flex items-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5" strokeWidth={1.6} />
                    <span>Jetzt anrufen: {selectedService.phone}</span>
                  </a>
                ) : (
                  <a
                    href={selectedService.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 text-xs font-medium text-[#1A3A34] bg-[#F3EFE6] hover:bg-[#EAE4D7] rounded-xl inline-flex items-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5" strokeWidth={1.6} />
                    <span>Telefonnummer in Google Maps prüfen</span>
                    <ExternalLink className="w-3 h-3" strokeWidth={1.6} />
                  </a>
                )}

                <a
                  href={selectedService.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 text-xs font-medium text-[#1A3A34] bg-[#F3EFE6] hover:bg-[#EAE4D7] rounded-xl inline-flex items-center gap-1.5"
                >
                  <span>In Google Maps öffnen</span>
                  <ExternalLink className="w-3 h-3" strokeWidth={1.6} />
                </a>
              </div>
            </div>

            {/* 4-Punkte-Telefon-Checkliste */}
            <div className="p-5 rounded-2xl bg-[#F3EFE6]/70 border border-[#1C1917]/[0.07] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#1C1917]">
                  4-Punkte-Checkliste für dein Telefonat oder deine E-Mail
                </div>
                <span className="text-[11px] text-[#57534E]">
                  Abgehakte Fragen werden in Fach 5 mitprotokolliert
                </span>
              </div>

              <div className="space-y-2">
                {LOCAL_HELP_CATEGORIES[selectedService.category].checklistQuestions.map(
                  (question, idx) => {
                    const isChecked = checkedQuestions.includes(question);
                    return (
                      <label
                        key={idx}
                        className={`flex items-start gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                          isChecked
                            ? 'bg-[#FCFBF8] border-[#1A3A34]/30'
                            : 'bg-[#FCFBF8]/60 border-[#1C1917]/[0.06]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleChecklistQuestion(question)}
                          className="mt-0.5 w-4 h-4 rounded border-[#1C1917]/25 text-[#1A3A34]"
                        />
                        <span className="text-xs sm:text-sm text-[#1C1917] leading-relaxed">
                          {question}
                        </span>
                      </label>
                    );
                  }
                )}
              </div>

              {/* Fertige E-Mail-Vorlage zum Aufklappen & Kopieren */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowEmailTemplate((prev) => !prev)}
                  className="text-xs font-medium text-[#1A3A34] underline cursor-pointer"
                >
                  {showEmailTemplate
                    ? 'Fertige E-Mail-Vorlage ausblenden'
                    : 'Lieber schriftlich anfragen? Fertige E-Mail-Vorlage anzeigen'}
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyEmailTemplate()}
                  className="px-3.5 py-1.5 text-xs font-medium text-[#1A3A34] bg-[#FCFBF8] border border-[#1C1917]/[0.1] hover:bg-[#EAE4D7] rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {emailCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#2A5C45]" strokeWidth={1.6} />
                      <span>E-Mail-Vorlage kopiert</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" strokeWidth={1.6} />
                      <span>E-Mail-Text kopieren</span>
                    </>
                  )}
                </button>
              </div>

              {showEmailTemplate && (
                <div className="p-4 rounded-xl bg-[#FCFBF8] border border-[#1C1917]/[0.08] space-y-2">
                  {(() => {
                    const tpl = buildLocalServiceEmailTemplate({
                      serviceName: selectedService.name,
                      category: selectedService.category,
                      plz: selectedService.plz,
                      careGrade: profile.currentCareGrade,
                      kassenShortName: kassenCfg.shortName,
                      selectedQuestions: checkedQuestions,
                    });
                    return (
                      <>
                        <div className="text-xs font-semibold text-[#1C1917]">
                          Betreff: {tpl.subject}
                        </div>
                        <pre className="text-xs text-[#57534E] whitespace-pre-wrap font-sans leading-relaxed">
                          {tpl.body}
                        </pre>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* Ergebnis & Notiz -> Speichern in contactedServices + Fach 5 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="contact-result-status"
                  className="block text-xs font-medium text-[#1C1917]"
                >
                  Ergebnis des Kontakts
                </label>
                <select
                  id="contact-result-status"
                  disabled={coCaregiverViewMode}
                  value={contactStatus}
                  onChange={(e) =>
                    setContactStatus(e.target.value as ContactedLocalServiceStatus)
                  }
                  className="w-full px-3.5 py-2.5 text-xs font-medium bg-[#F3EFE6] border border-[#1C1917]/[0.1] rounded-xl text-[#1C1917]"
                >
                  <option value="kapazitaet_frei">
                    Kapazität frei / Erstgespräch vereinbart
                  </option>
                  <option value="warteliste_rueckruf">
                    Rückruf offen / Warteliste
                  </option>
                  <option value="keine_kapazitaet">
                    Aktuell keine Kapazität
                  </option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-result-notes"
                  className="block text-xs font-medium text-[#1C1917]"
                >
                  Kurze Gesprächsnotiz für Fach 5 (optional)
                </label>
                <input
                  id="contact-result-notes"
                  type="text"
                  disabled={coCaregiverViewMode}
                  value={contactNotes}
                  onChange={(e) => setContactNotes(e.target.value)}
                  placeholder="z. B. Frau Weber ruft am Donnerstag wegen Schnuppertag zurück"
                  className="w-full px-3.5 py-2.5 text-xs bg-[#F3EFE6] border border-[#1C1917]/[0.1] rounded-xl text-[#1C1917]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-xs text-[#57534E]">
                Wird beim Speichern automatisch in{' '}
                <strong className="text-[#1C1917]">
                  Fach 5 (Telefon- &amp; E-Mail-Notizen)
                </strong>{' '}
                dokumentiert.
              </span>

              <button
                type="button"
                disabled={coCaregiverViewMode}
                onClick={handleSaveContactResult}
                className="px-5 py-3 text-xs sm:text-sm font-medium text-[#FCFBF8] bg-[#1A3A34] hover:bg-[#122925] rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Check className="w-4 h-4" strokeWidth={1.6} />
                <span>Ergebnis speichern</span>
              </button>
            </div>

            {savedConfirmationMsg && (
              <div
                role="status"
                className="p-4 rounded-xl bg-[#EAF2ED] border border-[#2A5C45]/20 text-xs sm:text-sm text-[#2A5C45] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <span className="flex items-center gap-2 font-medium">
                  <FolderCheck className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                  <span>{savedConfirmationMsg}</span>
                </span>
                {onNavigateToFolder && (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateToFolder('fach_5_telefon_email_notizen')
                    }
                    className="px-3.5 py-1.5 rounded-lg bg-[#2A5C45] text-[#FCFBF8] text-xs font-medium cursor-pointer shrink-0"
                  >
                    In Fach 5 ansehen
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Bereits kontaktierte Dienste dieses Pflegefalls (Übersicht unten im Modul) */}
        {contactedList.length > 0 && (
          <div className="pt-5 border-t border-[#1C1917]/[0.06] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#1C1917]">
                Bereits kontaktierte Anlaufstellen ({contactedList.length}) · Synchronisiert mit Fach 5
              </span>
              {onNavigateToFolder && (
                <button
                  type="button"
                  onClick={() => onNavigateToFolder('fach_5_telefon_email_notizen')}
                  className="text-xs font-medium text-[#1A3A34] underline cursor-pointer"
                >
                  Alle Protokolle in Fach 5 öffnen
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {contactedList.slice(0, 4).map((entry) => (
                <div
                  key={entry.id}
                  className="p-3.5 rounded-xl bg-[#F3EFE6]/70 border border-[#1C1917]/[0.07] flex flex-col justify-between gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-[#1C1917]">
                        {entry.serviceName}
                      </div>
                      <div className="text-[11px] text-[#57534E]">
                        {entry.categoryLabel} · PLZ {entry.plz} · {entry.contactedAt}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-medium shrink-0 ${
                        entry.status === 'kapazitaet_frei'
                          ? 'bg-[#EAF2ED] text-[#2A5C45]'
                          : entry.status === 'warteliste_rueckruf'
                            ? 'bg-[#FBF3E4] text-[#9A5B13]'
                            : 'bg-[#EAE4D7] text-[#57534E]'
                      }`}
                    >
                      {getContactStatusLabel(entry.status)}
                    </span>
                  </div>
                  {entry.notes && (
                    <p className="text-xs text-[#1C1917] italic">„{entry.notes}“</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 3. Übersichtlich gruppierte Leistungskarten (2x2 + 2 Grid) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Karte 1: Entlastungsbetrag 131 € */}
        <div
          className={`p-6 rounded-2xl border transition-all flex flex-col justify-between gap-4 bg-[#FCFBF8] shadow-[0_2px_14px_rgba(28,25,23,0.04)] ${
            pkg.useReliefBudget ? 'border-[#1A3A34]/35' : 'border-[#1C1917]/[0.07]'
          }`}
        >
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-[#1A3A34]">
                  1. Ab Pflegegrad 1 · Alltagshilfe
                </span>
                <h2 className="font-display text-lg font-medium text-[#1C1917] tracking-[-0.02em]">
                  Entlastungsbetrag (131 € / Monat)
                </h2>
              </div>
              <span className="font-mono text-base font-medium text-[#1A3A34] tabular-nums">131 €</span>
            </div>
            <p className="text-xs text-[#57534E] leading-relaxed">
              Für anerkannte Haushaltshilfe, Einkaufshilfe oder Alltagsbegleitung in Bayern (
              <span className="font-mono tabular-nums">1.572 €</span>/Jahr).
            </p>
            <div className="p-3 rounded-xl bg-[#FBF3E4]/70 text-xs text-[#1C1917] flex items-start gap-2">
              <Info className="w-4 h-4 text-[#9A5B13] shrink-0 mt-0.5" strokeWidth={1.6} />
              <span>
                <strong className="text-[#9A5B13]">Übertragbarkeit:</strong> Nicht genutzte Beträge sind bis zum{' '}
                <strong className="font-mono">30.06.</strong> des Folgejahres übertragbar.
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#1C1917]/[0.06]">
            <div className="flex items-center gap-2">
              <JargonInfo
                term="§ 45b SGB XI"
                explanation="131 € monatlich ab Pflegegrad 1 für nach Landesrecht anerkannte Alltagsbegleiter und Nachbarschaftshelfer."
                compact={true}
              />
              <button
                type="button"
                onClick={() => handleQuickJumpToPlzCategory('alltagshilfe')}
                className="text-xs font-medium text-[#1A3A34] underline cursor-pointer"
              >
                Alltagshilfe per PLZ finden
              </button>
            </div>
            <button
              type="button"
              disabled={coCaregiverViewMode}
              onClick={() => handleToggleKey('useReliefBudget')}
              className={`px-4 py-2 text-xs font-medium rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                pkg.useReliefBudget
                  ? 'bg-[#2A5C45] text-[#FCFBF8]'
                  : 'bg-[#F3EFE6] text-[#1C1917] hover:bg-[#EAE4D7]'
              }`}
            >
              {pkg.useReliefBudget && <Check className="w-3.5 h-3.5" strokeWidth={1.6} />}
              <span>{pkg.useReliefBudget ? 'Aktiv (131 €)' : 'Aktivieren'}</span>
            </button>
          </div>
        </div>

        {/* Karte 2: Umwandlungsanspruch bis 40 % ab Pflegegrad 2 */}
        <div
          className={`p-6 rounded-2xl border transition-all flex flex-col justify-between gap-4 bg-[#FCFBF8] shadow-[0_2px_14px_rgba(28,25,23,0.04)] ${
            pkg.conversionPercent > 0 ? 'border-[#1A3A34]/35' : 'border-[#1C1917]/[0.07]'
          }`}
        >
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-[#1A3A34]">
                  2. Ab Pflegegrad 2 · Mehr Alltagshilfe
                </span>
                <h2 className="font-display text-lg font-medium text-[#1C1917] tracking-[-0.02em]">
                  Umwandlungsanspruch (bis zu 40 %)
                </h2>
              </div>
              <span className="font-mono text-base font-medium text-[#1A3A34] tabular-nums">
                + {summary.convertedEverydayHelpMonthly} €
              </span>
            </div>
            <p className="text-xs text-[#57534E] leading-relaxed">
              Bis zu <strong className="text-[#1C1917]">40 % ungenutzter Pflegesachleistungen</strong> in Alltagshilfe
              umwandeln. Bei <span className="font-mono tabular-nums">{pkg.conversionPercent} %</span> Umwandlung beträgt das Pflegegeld{' '}
              <strong className="font-mono text-[#1C1917] tabular-nums">{summary.careAllowanceAfterConversionMonthly} €</strong>{' '}
              (Gesamtbudget steigt auf{' '}
              <strong className="font-mono text-[#2A5C45] tabular-nums">
                {summary.careAllowanceAfterConversionMonthly + summary.convertedEverydayHelpMonthly} €/Mon.
              </strong>
              ).
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#1C1917]/[0.06]">
            <div className="flex items-center gap-2">
              <JargonInfo
                term="§ 45a Abs. 4 SGB XI"
                explanation="Ungenutzte Sachleistungen (§ 36) können bis zu 40 % für Alltagshilfe genutzt werden; das Pflegegeld reduziert sich nur anteilig."
                compact={true}
              />
              <button
                type="button"
                onClick={() => handleQuickJumpToPlzCategory('pflegedienst')}
                className="text-xs font-medium text-[#1A3A34] underline cursor-pointer"
              >
                Pflegedienst per PLZ finden
              </button>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F3EFE6] rounded-xl">
              {([0, 20, 40] as (0 | 20 | 40)[]).map((pct) => (
                <button
                  key={pct}
                  type="button"
                  disabled={coCaregiverViewMode || profile.currentCareGrade < 2}
                  onClick={() =>
                    onUpdateProfile({
                      ...profile,
                      homePackage: {
                        ...pkg,
                        conversionPercent: pct,
                      },
                    })
                  }
                  className={`px-3 py-1.5 font-mono text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    pkg.conversionPercent === pct ? 'bg-[#1A3A34] text-[#FCFBF8]' : 'text-[#57534E]'
                  }`}
                >
                  {pct} %
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Karte 3: Pflegehilfsmittel zum Verbrauch (bis 42 €) & Hausnotruf (25,50 €) */}
        <div
          className={`p-6 rounded-2xl border transition-all flex flex-col justify-between gap-4 bg-[#FCFBF8] shadow-[0_2px_14px_rgba(28,25,23,0.04)] ${
            pkg.useConsumablesBudget || pkg.useEmergencyCallSystem ? 'border-[#1A3A34]/35' : 'border-[#1C1917]/[0.07]'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-[#1A3A34]">
                  3. Ab Pflegegrad 1 · Hygiene &amp; Sicherheit
                </span>
                <h2 className="font-display text-lg font-medium text-[#1C1917] tracking-[-0.02em]">
                  Pflegehilfsmittel (bis 42 €) &amp; Hausnotruf (25,50 €)
                </h2>
              </div>
              <span className="font-mono text-base font-medium text-[#1A3A34] tabular-nums">bis 68 €</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <label className="flex items-center gap-2 p-3 rounded-xl bg-[#F3EFE6]/75 text-xs font-medium text-[#1C1917] cursor-pointer">
                <input
                  type="checkbox"
                  disabled={coCaregiverViewMode}
                  checked={pkg.useConsumablesBudget}
                  onChange={() => handleToggleKey('useConsumablesBudget')}
                  className="w-4 h-4 rounded border-[#1C1917]/20 text-[#1A3A34]"
                />
                <span>
                  <span className="font-mono tabular-nums">42 €</span> Pflegehilfsmittel
                </span>
              </label>

              <label className="flex items-center gap-2 p-3 rounded-xl bg-[#F3EFE6]/75 text-xs font-medium text-[#1C1917] cursor-pointer">
                <input
                  type="checkbox"
                  disabled={coCaregiverViewMode}
                  checked={pkg.useEmergencyCallSystem}
                  onChange={() => handleToggleKey('useEmergencyCallSystem')}
                  className="w-4 h-4 rounded border-[#1C1917]/20 text-[#1A3A34]"
                />
                <span>
                  <span className="font-mono tabular-nums">25,50 €</span> Hausnotruf
                </span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[#1C1917]/[0.06]">
            <JargonInfo
              term="§ 40 Abs. 1 & 2 SGB XI"
              explanation="Pflegehilfsmittel zum Verbrauch (bis 42 €/Monat) und technischer Hausnotruf werden ohne Rezept von der Pflegekasse übernommen."
              compact={true}
            />
            <span className="text-xs font-medium text-[#2A5C45]">
              Aktiv: <span className="font-mono tabular-nums">{(pkg.useConsumablesBudget ? 42 : 0) + (pkg.useEmergencyCallSystem ? 26 : 0)} €</span> / Mon.
            </span>
          </div>
        </div>

        {/* Karte 4: Wohnumfeldverbessernde Maßnahmen (bis 4.180 €) */}
        <div
          className={`p-6 rounded-2xl border transition-all flex flex-col justify-between gap-4 bg-[#FCFBF8] shadow-[0_2px_14px_rgba(28,25,23,0.04)] ${
            pkg.useHomeAdaptation ? 'border-[#1A3A34]/35' : 'border-[#1C1917]/[0.07]'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-[#1A3A34]">
                  4. Ab Pflegegrad 1 · Barrierefreier Umbau
                </span>
                <h2 className="font-display text-lg font-medium text-[#1C1917] tracking-[-0.02em]">
                  Wohnumfeldverbesserung (Zuschuss bis 4.180 €)
                </h2>
              </div>
              <span className="font-mono text-base font-medium text-[#1A3A34] tabular-nums">4.180 €</span>
            </div>
            <input
              type="text"
              disabled={coCaregiverViewMode}
              value={pkg.plannedAdaptationNotes}
              onChange={(e) =>
                onUpdateProfile({
                  ...profile,
                  homePackage: {
                    ...pkg,
                    plannedAdaptationNotes: e.target.value,
                  },
                })
              }
              aria-label="Geplante Umbaumaßnahme"
              className="w-full px-4 py-2.5 text-xs bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[#1C1917]/[0.06]">
            <JargonInfo
              term="§ 40 Abs. 4 SGB XI"
              explanation={`Bis zu 4.180 € Zuschuss je Maßnahme (z. B. bodengleiche Dusche, Treppenlift). Antrag vor Beauftragung bei der ${kassenCfg.shortName} stellen.`}
              compact={true}
            />
            <button
              type="button"
              disabled={coCaregiverViewMode}
              onClick={() => handleToggleKey('useHomeAdaptation')}
              className={`px-4 py-2 text-xs font-medium rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                pkg.useHomeAdaptation
                  ? 'bg-[#2A5C45] text-[#FCFBF8]'
                  : 'bg-[#F3EFE6] text-[#1C1917] hover:bg-[#EAE4D7]'
              }`}
            >
              {pkg.useHomeAdaptation && <Check className="w-3.5 h-3.5" strokeWidth={1.6} />}
              <span>{pkg.useHomeAdaptation ? 'Aktiv (4.180 €)' : 'Aktivieren'}</span>
            </button>
          </div>
        </div>

        {/* Karte 5: Pflegegeld & Bayerisches Landespflegegeld (1.000 €/Jahr) */}
        <div
          className={`p-6 rounded-2xl border transition-all flex flex-col justify-between gap-4 bg-[#FCFBF8] shadow-[0_2px_14px_rgba(28,25,23,0.04)] ${
            pkg.useCareAllowance || pkg.useBavarianCareAllowance ? 'border-[#1A3A34]/35' : 'border-[#1C1917]/[0.07]'
          }`}
        >
          <div className="space-y-3">
            <span className="text-xs font-medium text-[#1A3A34]">
              5. Ab Pflegegrad 2 · Freie Verfügung &amp; Bayern-Bonus
            </span>
            <h2 className="font-display text-lg font-medium text-[#1C1917] tracking-[-0.02em]">
              Pflegegeld ({summary.careAllowanceFullMonthly} €/Mon.) &amp; Landespflegegeld (1.000 €/J.)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <label className="flex items-center gap-2 p-3 rounded-xl bg-[#F3EFE6]/75 text-xs font-medium text-[#1C1917] cursor-pointer">
                <input
                  type="checkbox"
                  disabled={coCaregiverViewMode}
                  checked={pkg.useCareAllowance}
                  onChange={() => handleToggleKey('useCareAllowance')}
                  className="w-4 h-4 rounded border-[#1C1917]/20 text-[#1A3A34]"
                />
                <span>
                  Pflegegeld (<span className="font-mono tabular-nums">{summary.careAllowanceAfterConversionMonthly} €</span>)
                </span>
              </label>
              <label className="flex items-center gap-2 p-3 rounded-xl bg-[#F3EFE6]/75 text-xs font-medium text-[#1C1917] cursor-pointer">
                <input
                  type="checkbox"
                  disabled={coCaregiverViewMode}
                  checked={pkg.useBavarianCareAllowance}
                  onChange={() => handleToggleKey('useBavarianCareAllowance')}
                  className="w-4 h-4 rounded border-[#1C1917]/20 text-[#1A3A34]"
                />
                <span>
                  <span className="font-mono tabular-nums">1.000 €</span>/J. Bayern-Bonus
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Karte 6: Verhinderungs- & Kurzzeitpflege (bis 3.539 €/Jahr) */}
        <div
          className={`p-6 rounded-2xl border transition-all flex flex-col justify-between gap-4 bg-[#FCFBF8] shadow-[0_2px_14px_rgba(28,25,23,0.04)] ${
            pkg.useRespiteCare ? 'border-[#1A3A34]/35' : 'border-[#1C1917]/[0.07]'
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-[#1A3A34]">
                  6. Ab Pflegegrad 2 · Auszeit für Angehörige
                </span>
                <h2 className="font-display text-lg font-medium text-[#1C1917] tracking-[-0.02em]">
                  Verhinderungs- &amp; Kurzzeitpflege (bis 3.539 €/Jahr)
                </h2>
              </div>
              <button
                type="button"
                disabled={coCaregiverViewMode}
                onClick={() => handleToggleKey('useRespiteCare')}
                className={`px-4 py-2 text-xs font-medium rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  pkg.useRespiteCare
                    ? 'bg-[#2A5C45] text-[#FCFBF8]'
                    : 'bg-[#F3EFE6] text-[#1C1917] hover:bg-[#EAE4D7]'
                }`}
              >
                {pkg.useRespiteCare && <Check className="w-3.5 h-3.5" strokeWidth={1.6} />}
                <span>{pkg.useRespiteCare ? 'Vorgemerkt' : 'Vormerken'}</span>
              </button>
            </div>
            <p className="text-xs text-[#57534E] leading-relaxed">
              Gemeinsamer Jahresbetrag (bis <span className="font-mono tabular-nums">3.539 €</span>), wenn pflegende Angehörige Urlaub, Pause oder Vertretung brauchen.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => handleQuickJumpToPlzCategory('tagespflege')}
                className="text-xs font-medium text-[#1A3A34] underline cursor-pointer"
              >
                Tagespflege &amp; Entlastung per PLZ finden
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* MODAL: "SITUATION HAT SICH GEÄNDERT" */}
      {situationModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="situation-modal-title"
          className="fixed inset-0 z-50 bg-[#1C1917]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-5">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#1C1917]/[0.06]">
              <div>
                <span className="text-xs font-medium text-[#1A3A34]">
                  1-Klick Paket-Anpassung
                </span>
                <h2 id="situation-modal-title" className="font-display text-xl font-medium text-[#1C1917]">
                  Was hat sich in Ihrer Pflegesituation geändert?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSituationModalOpen(false)}
                aria-label="Modal schließen"
                className="p-2 rounded-xl text-[#57534E] hover:text-[#1C1917] hover:bg-[#EAE4D7]/60 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.6} />
              </button>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() =>
                  handleSituationPreset(
                    'pflegegrad_erhoeht',
                    'Paket aktualisiert: Pflegegrad +1, 40 % Umwandlungsanspruch und 1.000 €/Jahr Bayerisches Landespflegegeld aktiviert.'
                  )
                }
                className="w-full p-4 rounded-xl bg-[#F3EFE6]/75 hover:bg-[#EAE4D7] text-left transition-colors cursor-pointer"
              >
                <div className="font-semibold text-sm text-[#1A3A34]">
                  1. „Pflegegrad wurde erhöht“
                </div>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Stuft den Pflegegrad +1 hoch, aktiviert 40 % Umwandlungsanspruch, 131 € Entlastung &amp; 1.000 € Bayern-Bonus.
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleSituationPreset(
                    'sturz_krankenhaus',
                    'Paket auf „Sturz / Krankenhaus“ angepasst: 4.180 € Umbau-Zuschuss, Hausnotruf, 42 € Hilfsmittel und Ersatzpflege aktiviert.'
                  )
                }
                className="w-full p-4 rounded-xl bg-[#F3EFE6]/75 hover:bg-[#EAE4D7] text-left transition-colors cursor-pointer"
              >
                <div className="font-semibold text-sm text-[#1A3A34]">
                  2. „Sturz / Krankenhaus-Entlassung“
                </div>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Aktiviert Bad-/Schwellen-Umbau (bis 4.180 €), Hausnotruf (25,50 €), 42 € Verbrauchs-Hilfsmittel &amp; Entlastung.
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleSituationPreset(
                    'angehoeriger_faellt_aus',
                    'Paket auf „Angehöriger fällt aus“ angepasst: Verhinderungspflege (bis 3.539 €/Jahr) und 40 % Alltagshilfe-Umwandlung aktiviert.'
                  )
                }
                className="w-full p-4 rounded-xl bg-[#F3EFE6]/75 hover:bg-[#EAE4D7] text-left transition-colors cursor-pointer"
              >
                <div className="font-semibold text-sm text-[#1A3A34]">
                  3. „Angehöriger fällt aus / braucht Pause“
                </div>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Aktiviert Verhinderungspflege (bis 3.539 €/Jahr), Kombinationsleistung und volle Alltagshilfe-Budgets.
                </p>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
