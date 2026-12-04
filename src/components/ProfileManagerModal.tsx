import React, { useEffect, useState } from 'react';
import {
  X,
  UserPlus,
  Users,
  UserCheck,
  Eye,
  Trash2,
  Check,
  ShieldCheck,
  RotateCcw,
  Lock,
} from 'lucide-react';
import {
  AccountState,
  CARE_FUND_REGISTRY,
  CareCase,
  CareFundId,
  CareGrade,
  UserRole,
  createNewCareCase,
} from '../utils/careLogic';

interface ProfileManagerModalProps {
  isOpen: boolean;
  initialOpenNewCaseForm?: boolean;
  onClose: () => void;
  account: AccountState['account'];
  profiles: CareCase[];
  activeProfileId: string;
  role: UserRole;
  coCaregiverViewMode: boolean;
  onSelectProfile: (id: string) => void;
  onAddProfile: (newProfile: CareCase) => void;
  onDeleteProfile: (id: string) => void;
  onChangeRole: (role: UserRole) => void;
  onToggleCoCaregiverMode: (enabled: boolean) => void;
  onResetSampleData: () => void;
  onFullResetToGate: () => void;
}

export const ProfileManagerModal: React.FC<ProfileManagerModalProps> = ({
  isOpen,
  initialOpenNewCaseForm = false,
  onClose,
  account,
  profiles,
  activeProfileId,
  role,
  coCaregiverViewMode,
  onSelectProfile,
  onAddProfile,
  onDeleteProfile,
  onChangeRole,
  onToggleCoCaregiverMode,
  onResetSampleData,
  onFullResetToGate,
}) => {
  const [showNewForm, setShowNewForm] = useState(initialOpenNewCaseForm);
  const [displayLabel, setDisplayLabel] = useState('');
  const [name, setName] = useState('');
  const [caseRole, setCaseRole] = useState<UserRole>(role);
  const [selectedFundId, setSelectedFundId] = useState<CareFundId>('barmer');
  const [birthDate, setBirthDate] = useState('[TT.MM.JJJJ]');
  const [age, setAge] = useState(78);
  const [postalCodeCity, setPostalCodeCity] = useState('[PLZ & Ort in Bayern]');
  const [insuranceNumber, setInsuranceNumber] = useState('[MUSTER-NR-BARMER]');
  const [careGrade, setCareGrade] = useState<CareGrade>(2);
  const [hasPoa, setHasPoa] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setShowNewForm(initialOpenNewCaseForm);
      setCaseRole(role);
    }
  }, [isOpen, initialOpenNewCaseForm, role]);

  if (!isOpen) return null;

  const handleCreateCase = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = displayLabel.trim() || name.trim();
    if (!cleanLabel) {
      setFormError('Bitte geben Sie ein kurzes Anzeigelabel oder neutrales Pseudonym ein (z. B. „Vater (Eigenes Profil)“).');
      return;
    }
    setFormError(null);

    const newCase = createNewCareCase({
      displayLabel: cleanLabel,
      role: caseRole,
      careFundId: selectedFundId,
      currentCareGrade: careGrade,
      age: Number(age) || 78,
      birthDate: birthDate.trim() || '[TT.MM.JJJJ]',
      postalCodeCity: postalCodeCity.trim() || '[PLZ & Ort in Bayern]',
      insuranceNumber: insuranceNumber.trim() || '[MUSTER-NR-BARMER]',
      hasPowerOfAttorney: hasPoa,
    });

    onAddProfile(newCase);
    setDisplayLabel('');
    setName('');
    setShowNewForm(false);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 bg-[#1C1917]/40 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl max-w-3xl w-full p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] my-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#1C1917]/[0.06]">
          <div>
            <span className="text-xs font-medium text-[#1A3A34]">
              3-Schichten-Architektur · Mandanten &amp; Kassen
            </span>
            <h2 id="profile-modal-title" className="font-display text-xl sm:text-2xl font-medium text-[#1C1917] tracking-[-0.02em]">
              Fall-Wechsler, Kassen-Auswahl &amp; Account-Verwaltung
            </h2>
            <p className="text-sm text-[#57534E] mt-0.5">
              Verwalten Sie mehrere isolierte Pflegefälle pro Account, wählen Sie die Pflegekasse oder löschen Sie Fälle einzeln per 1-Klick.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fall- und Accountverwaltung schließen"
            className="p-2 text-[#57534E] hover:text-[#1C1917] rounded-xl hover:bg-[#EAE4D7]/60 cursor-pointer inline-flex items-center justify-center"
          >
            <X className="w-5 h-5" strokeWidth={1.6} />
          </button>
        </div>

        <div className="py-6 space-y-6">
          {/* EBENE 1: ACCOUNT-STATUS */}
          <section className="p-4 rounded-xl bg-[#F3EFE6]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#EAE4D7] flex items-center justify-center text-[#1A3A34] shrink-0">
                <Lock className="w-5 h-5" strokeWidth={1.6} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[#1C1917]">
                    Ebene 1 · Account: {account.displayName}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#EAF2ED] text-[11px] font-medium text-[#2A5C45]">
                    Lokal im Browser · EU-Cloud vorbereitet
                  </span>
                </div>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Account-ID: <code className="font-mono text-[#1C1917]">{account.accountId}</code> · Auth-Platzhalter:{' '}
                  <span className="font-mono text-[#1A3A34]">{account.emailPlaceholder}</span> (
                  <span className="font-mono tabular-nums">{profiles.length}</span> isolierte Pflegefälle gespeichert)
                </p>
              </div>
            </div>
          </section>

          {/* EBENE 2: PFLEGEFÄLLE (CareCase[]) & "+ NEUEN FALL ANLEGEN" */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-[#1C1917]">
                1. Isolierte Pflegefälle in diesem Account (<span className="font-mono tabular-nums">{profiles.length}</span>)
              </h3>
              <button
                type="button"
                onClick={() => setShowNewForm((prev) => !prev)}
                className="px-4 py-2.5 text-xs sm:text-sm font-medium text-[#FCFBF8] bg-[#1A3A34] rounded-xl hover:bg-[#122925] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" strokeWidth={1.6} />
                <span>{showNewForm ? 'Formular schließen' : '+ Neuen Fall anlegen'}</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {profiles.map((careCase) => {
                const isActive = careCase.id === activeProfileId;
                const fundEntry =
                  CARE_FUND_REGISTRY[careCase.careFundId || careCase.kassenId || 'barmer'] ||
                  CARE_FUND_REGISTRY.barmer;
                const FundLogo = fundEntry.BrandLogo;
                const chatCount = Array.isArray(careCase.chatHistory) ? careCase.chatHistory.length : 0;

                return (
                  <div
                    key={careCase.id}
                    className={`p-3.5 rounded-xl border border-[#1C1917]/[0.07] transition-colors flex items-stretch justify-between gap-3 ${
                      isActive ? 'bg-[#EAE4D7]/65' : 'bg-[#FCFBF8] hover:bg-[#F3EFE6]/60'
                    }`}
                  >
                    <div className="flex items-stretch gap-3 min-w-0">
                      <span
                        aria-hidden="true"
                        className="w-1 rounded-full shrink-0 my-0.5"
                        style={{ backgroundColor: fundEntry.brandPrimaryColor }}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-semibold text-sm sm:text-base text-[#1C1917]">
                            {careCase.displayLabel || careCase.name}
                          </span>
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium"
                            style={{
                              backgroundColor: fundEntry.brandSoftBg,
                              color: fundEntry.brandTextColor,
                            }}
                          >
                            <FundLogo compact={true} className="h-3.5 w-3.5" />
                            <span>{fundEntry.displayName}</span>
                          </span>
                          <span className="text-xs text-[#57534E]">
                            · {careCase.role === 'self' ? 'Selbst-Nutzer' : 'Angehöriger'}
                          </span>
                        </div>
                        <div className="text-xs text-[#57534E] mt-1">
                          <span>{careCase.name}</span>
                          <span aria-hidden="true"> · </span>
                          <span>
                            {careCase.currentCareGrade === 0 ? (
                              'Kein Pflegegrad (Erstantrag)'
                            ) : (
                              <>
                                Pflegegrad <span className="font-mono tabular-nums">{careCase.currentCareGrade}</span>
                              </>
                            )}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>
                            <span className="font-mono tabular-nums">{careCase.documents.length}</span> Dokumente
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>
                            <span className="font-mono tabular-nums">{chatCount}</span> Chat-Nachrichten
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-center">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectProfile(careCase.id);
                          onClose();
                        }}
                        className={`px-4 py-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-[#1A3A34] text-[#FCFBF8]'
                            : 'bg-[#F3EFE6] text-[#1C1917] hover:bg-[#EAE4D7]'
                        }`}
                      >
                        {isActive ? 'Aktiver Fall' : 'Fall auswählen'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteProfile(careCase.id)}
                        aria-label={`Fall ${careCase.displayLabel || careCase.name} löschen`}
                        title="Diesen Pflegefall einzeln löschen (DSGVO)"
                        className="px-3.5 py-2 text-xs font-medium text-[#9A5B13] bg-[#FBF3E4] hover:bg-[#f5e7cb] rounded-xl transition-colors cursor-pointer inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.6} />
                        <span className="hidden sm:inline">Löschen</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* EBENE 3: KASSEN-AUSWAHLKARTEN MIT INLINE-SVG BRANDLOGO & FEINEM AKZENTSTREIFEN LINKS */}
            <div className="p-5 rounded-2xl bg-[#F3EFE6]/75 space-y-4 mt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm sm:text-base font-semibold text-[#1C1917]">
                    Pflegekasse für Fall-Profile
                  </h4>
                  <p className="text-xs text-[#57534E]">
                    BARMER ist mit allen Formularen, Versandwegen und Fristen aktiv freigeschaltet. Weitere Pflegekassen sind modular vorbereitet.
                  </p>
                </div>
                {!showNewForm && (
                  <button
                    type="button"
                    onClick={() => setShowNewForm(true)}
                    className="text-xs font-semibold text-[#1A3A34] hover:underline cursor-pointer"
                  >
                    Fall-Eingabefelder öffnen →
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Object.values(CARE_FUND_REGISTRY).map((fund) => {
                  const isSelected = selectedFundId === fund.kassenId;
                  const isAvailable = fund.isAvailableInMvp;
                  const FundLogo = fund.BrandLogo;

                  return (
                    <button
                      key={fund.kassenId}
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => {
                        if (isAvailable) {
                          setSelectedFundId(fund.kassenId);
                          setShowNewForm(true);
                        }
                      }}
                      className={`p-3.5 rounded-xl border text-left transition-all flex items-stretch gap-3 ${
                        !isAvailable
                          ? 'bg-[#FCFBF8]/80 border-[#1C1917]/[0.06] text-[#57534E] cursor-not-allowed'
                          : isSelected
                          ? 'bg-[#FCFBF8] border-[#1A3A34]/40 text-[#1C1917] shadow-[0_2px_12px_rgba(28,25,23,0.05)] cursor-pointer'
                          : 'bg-[#FCFBF8] border-[#1C1917]/[0.07] text-[#1C1917] hover:bg-[#FCFBF8]/95 cursor-pointer'
                      }`}
                    >
                      {/* Feiner farbiger Akzentstreifen links in brandPrimaryColor */}
                      <span
                        aria-hidden="true"
                        className="w-1 rounded-full shrink-0 my-0.5"
                        style={{ backgroundColor: fund.brandPrimaryColor }}
                      />

                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <div
                            className="px-2.5 py-1.5 rounded-lg inline-flex items-center"
                            style={{ backgroundColor: fund.brandSoftBg }}
                          >
                            <FundLogo className="h-7 w-auto" />
                          </div>

                          {isAvailable ? (
                            <span
                              className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
                              style={{
                                backgroundColor: fund.brandSoftBg,
                                color: fund.brandTextColor,
                              }}
                            >
                              <Check className="w-3 h-3" strokeWidth={1.8} />
                              <span>{fund.availabilityBadge}</span>
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#F3EFE6] text-[11px] font-medium text-[#57534E] shrink-0">
                              {fund.availabilityBadge}
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] text-[#57534E] leading-snug">
                          Gutachter: <strong className="font-medium text-[#1C1917]">{fund.assessorBody}</strong> ·{' '}
                          {isAvailable
                            ? '100 % freigeschaltet mit allen Formularen & Versandregeln'
                            : 'Modulare Kassen-Konfiguration vorbereitet'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* FORMULAR: "+ NEUEN FALL ANLEGEN" */}
            {showNewForm && (
              <form
                onSubmit={handleCreateCase}
                className="p-6 rounded-2xl bg-[#F3EFE6]/80 space-y-5 mt-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-semibold text-[#1C1917]">
                    Neuen isolierten Pflegefall anlegen ({CARE_FUND_REGISTRY[selectedFundId]?.displayName})
                  </h4>
                  <span className="text-xs font-medium text-[#2A5C45]">
                    Eigene 5 Fächer &amp; eigener Chat
                  </span>
                </div>

                {/* ANZEIGELABEL & ROLLE FÜR DIESEN FALL */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="sm:col-span-2">
                    <label htmlFor="new-case-label" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                      2. Kurzes Anzeigelabel im Fall-Wechsler *
                    </label>
                    <input
                      id="new-case-label"
                      type="text"
                      value={displayLabel}
                      onChange={(e) => {
                        setDisplayLabel(e.target.value);
                        if (!name) setName(e.target.value);
                      }}
                      placeholder="z. B. Mutter (Eigenes Profil) oder Vater (PG 3)"
                      className="w-full px-4 py-2.5 text-sm bg-[#FCFBF8] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                      3. Rolle für diesen Fall
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#FCFBF8] rounded-xl">
                      <button
                        type="button"
                        onClick={() => setCaseRole('caregiver')}
                        className={`px-2.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                          caseRole === 'caregiver' ? 'bg-[#1A3A34] text-[#FCFBF8]' : 'text-[#57534E]'
                        }`}
                      >
                        Angehöriger
                      </button>
                      <button
                        type="button"
                        onClick={() => setCaseRole('self')}
                        className={`px-2.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                          caseRole === 'self' ? 'bg-[#1A3A34] text-[#FCFBF8]' : 'text-[#57534E]'
                        }`}
                      >
                        Selbst-Nutzer
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label htmlFor="new-case-grade" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                      Aktueller Pflegegrad
                    </label>
                    <select
                      id="new-case-grade"
                      value={careGrade}
                      onChange={(e) => setCareGrade(Number(e.target.value) as CareGrade)}
                      className="w-full px-4 py-2.5 text-sm bg-[#FCFBF8] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                    >
                      <option value={0}>Noch kein Pflegegrad (Erstantrag)</option>
                      <option value={1}>Pflegegrad 1</option>
                      <option value={2}>Pflegegrad 2</option>
                      <option value={3}>Pflegegrad 3</option>
                      <option value={4}>Pflegegrad 4</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                      Geburtsdatum &amp; Alter
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        placeholder="[TT.MM.JJJJ]"
                        className="w-2/3 px-3 py-2.5 text-sm bg-[#FCFBF8] border border-[#1C1917]/[0.08] rounded-xl font-mono text-[#1C1917]"
                      />
                      <input
                        type="number"
                        value={age}
                        onChange={(e) => setAge(Number(e.target.value))}
                        aria-label="Alter in Jahren"
                        className="w-1/3 px-2.5 py-2.5 text-sm bg-[#FCFBF8] border border-[#1C1917]/[0.08] rounded-xl font-mono tabular-nums text-[#1C1917]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                      Versichertennummer (Platzhalter)
                    </label>
                    <input
                      type="text"
                      value={insuranceNumber}
                      onChange={(e) => setInsuranceNumber(e.target.value)}
                      placeholder="[MUSTER-NR-BARMER]"
                      className="w-full px-4 py-2.5 text-sm bg-[#FCFBF8] border border-[#1C1917]/[0.08] rounded-xl font-mono text-[#1C1917]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-center">
                  <div>
                    <label className="block text-xs font-medium text-[#1C1917] mb-1.5">
                      PLZ &amp; Wohnort in Bayern
                    </label>
                    <input
                      type="text"
                      value={postalCodeCity}
                      onChange={(e) => setPostalCodeCity(e.target.value)}
                      className="w-full px-4 py-2.5 text-sm bg-[#FCFBF8] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-medium text-[#1C1917] mt-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasPoa}
                      onChange={(e) => setHasPoa(e.target.checked)}
                      className="w-4 h-4 rounded border-[#1C1917]/20 text-[#1A3A34]"
                    />
                    <span>Vorsorgevollmacht / Betreuungsurkunde liegt bereits vor</span>
                  </label>
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-[#9A5B13]">
                    {formError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowNewForm(false)}
                    className="px-5 py-3 text-xs font-medium text-[#1C1917] bg-[#FCFBF8] rounded-xl cursor-pointer"
                  >
                    Abbrechen
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-3 text-xs font-medium text-[#FCFBF8] bg-[#1A3A34] rounded-xl hover:bg-[#122925] cursor-pointer"
                  >
                    Fall speichern &amp; aktivieren
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* 2. Rollenwahl für den aktuell aktiven Fall & Co-Kümmerer-Modus */}
          <section className="space-y-4 pt-5 border-t border-[#1C1917]/[0.06]">
            <h3 className="text-base font-semibold text-[#1C1917]">
              2. Rolle im aktiven Fall &amp; Co-Kümmerer-Ansicht
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => onChangeRole('caregiver')}
                className={`p-4 rounded-xl text-left transition-colors cursor-pointer ${
                  role === 'caregiver'
                    ? 'bg-[#EAE4D7] text-[#1C1917] ring-1 ring-[#1A3A34]'
                    : 'bg-[#F3EFE6]/70 text-[#57534E] hover:bg-[#F3EFE6]'
                }`}
              >
                <div className="font-semibold text-sm flex items-center justify-between text-[#1C1917]">
                  <span className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#1A3A34]" strokeWidth={1.6} />
                    <span>Angehöriger / Bevollmächtigter</span>
                  </span>
                  {role === 'caregiver' && <Check className="w-4 h-4 text-[#2A5C45]" strokeWidth={1.6} />}
                </div>
                <p className="text-xs text-[#57534E] mt-1">
                  Anträge, Vollmacht-Hinweise und Checklisten für unterstützende Familienmitglieder.
                </p>
              </button>

              <button
                type="button"
                onClick={() => onChangeRole('self')}
                className={`p-4 rounded-xl text-left transition-colors cursor-pointer ${
                  role === 'self'
                    ? 'bg-[#EAE4D7] text-[#1C1917] ring-1 ring-[#1A3A34]'
                    : 'bg-[#F3EFE6]/70 text-[#57534E] hover:bg-[#F3EFE6]'
                }`}
              >
                <div className="font-semibold text-sm flex items-center justify-between text-[#1C1917]">
                  <span className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-[#1A3A34]" strokeWidth={1.6} />
                    <span>Selbst-Nutzer</span>
                  </span>
                  {role === 'self' && <Check className="w-4 h-4 text-[#2A5C45]" strokeWidth={1.6} />}
                </div>
                <p className="text-xs text-[#57534E] mt-1">
                  Direkte Ich-Perspektive für den eigenen Pflegegrad und das eigene Zuhause.
                </p>
              </button>
            </div>

            <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#57534E]">
                <Eye className="w-5 h-5 text-[#1A3A34] shrink-0 mt-0.5" strokeWidth={1.6} />
                <div>
                  <strong className="font-semibold text-[#1C1917] block">
                    Co-Kümmerer-Ansichtsmodus (Familien-Lesemodus)
                  </strong>
                  <span>
                    Ideal, wenn Geschwister oder weitere Angehörige den aktuellen Stand, Spickzettel und Dokumente mitlesen.
                  </span>
                </div>
              </div>
              <label className="inline-flex items-center gap-2.5 px-3 text-xs sm:text-sm font-medium text-[#1C1917] cursor-pointer whitespace-nowrap shrink-0">
                <input
                  type="checkbox"
                  checked={coCaregiverViewMode}
                  onChange={(e) => onToggleCoCaregiverMode(e.target.checked)}
                  className="w-4 h-4 rounded border-[#1C1917]/20 text-[#1A3A34]"
                />
                <span>Co-Kümmerer-Modus aktiv</span>
              </label>
            </div>
          </section>

          {/* 3. Datenschutz & 1-Klick-Löschung */}
          <section className="pt-5 border-t border-[#1C1917]/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#57534E]">
              <ShieldCheck className="w-5 h-5 text-[#2A5C45] shrink-0 mt-0.5" strokeWidth={1.6} />
              <div>
                <strong className="font-semibold text-[#1C1917] block">
                  Datenschutz, Anonymität &amp; 1-Klick-Löschung (Art. 9 DSGVO)
                </strong>
                <span>
                  Jeder Fall ist lokal isoliert gespeichert. Sie können einzelne Fälle oben löschen oder hier den gesamten Account zurücksetzen.
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onResetSampleData}
                className="px-4 py-2.5 text-xs font-medium text-[#1C1917] bg-[#F3EFE6] rounded-xl hover:bg-[#EAE4D7] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={1.6} />
                <span>Standard-Fälle wiederherstellen</span>
              </button>
              <button
                type="button"
                onClick={onFullResetToGate}
                className="px-4 py-2.5 text-xs font-medium text-[#9A5B13] bg-[#FBF3E4] rounded-xl hover:bg-[#f5e7cb] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.6} />
                <span>Alle Account-Daten löschen</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
