import React, { useState } from 'react';
import {
  RefreshCw,
  Check,
  Euro,
  Info,
  X,
} from 'lucide-react';
import {
  CARE_FUND_REGISTRY,
  CareGrade,
  CareGradeInputStatus,
  CareProfile,
  applySituationChangePreset,
  calculateBavarianBenefits,
  getCareFundConfig,
} from '../utils/careLogic';
import { JargonInfo } from './JargonInfo';

interface HomePackageModuleProps {
  profile: CareProfile;
  coCaregiverViewMode: boolean;
  onUpdateProfile: (updated: CareProfile) => void;
  onBackToDashboard: () => void;
}

export const HomePackageModule: React.FC<HomePackageModuleProps> = ({
  profile,
  coCaregiverViewMode,
  onUpdateProfile,
}) => {
  const [situationModalOpen, setSituationModalOpen] = useState(false);
  const [eventBanner, setEventBanner] = useState<string | null>(null);

  const pkg = profile.homePackage;
  const summary = calculateBavarianBenefits(profile.currentCareGrade, pkg);
  const fundId = profile.careFundId || getCareFundConfig(profile.kassenId || profile.insuranceProvider).careFundId;
  const kassenCfg = CARE_FUND_REGISTRY[fundId];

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

      {/* 2. Übersichtlich gruppierte Leistungskarten (2x2 + 2 Grid) */}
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

          <div className="flex items-center justify-between pt-3 border-t border-[#1C1917]/[0.06]">
            <JargonInfo
              term="§ 45b SGB XI"
              explanation="131 € monatlich ab Pflegegrad 1 für nach Landesrecht anerkannte Alltagsbegleiter und Nachbarschaftshelfer."
              compact={true}
            />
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

          <div className="flex items-center justify-between pt-3 border-t border-[#1C1917]/[0.06]">
            <JargonInfo
              term="§ 45a Abs. 4 SGB XI"
              explanation="Ungenutzte Sachleistungen (§ 36) können bis zu 40 % für Alltagshilfe genutzt werden; das Pflegegeld reduziert sich nur anteilig."
              compact={true}
            />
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
