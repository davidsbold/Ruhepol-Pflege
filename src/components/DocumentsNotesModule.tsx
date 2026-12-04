import React, { useEffect, useState } from 'react';
import {
  FolderKanban,
  PhoneCall,
  Plus,
  Trash2,
  Check,
  AlertTriangle,
  Printer,
  Copy,
  FileCheck,
  BookOpen,
  X,
} from 'lucide-react';
import {
  CARE_FUND_REGISTRY,
  CallLogItem,
  CareNoteItem,
  CareProfile,
  CareSupportType,
  DOCUMENT_FOLDERS,
  DocumentFolderId,
  DocumentItem,
  generateEmergencyAndAppointmentSummaryText,
  getCareFundConfig,
} from '../utils/careLogic';
import { JargonInfo } from './JargonInfo';
import { RuhepolLogo } from './RuhepolLogo';

interface DocumentsNotesModuleProps {
  profile: CareProfile;
  coCaregiverViewMode: boolean;
  initialFolderId?: DocumentFolderId;
  onUpdateProfile: (updated: CareProfile) => void;
  onBackToDashboard: () => void;
  onNextToHomePackage: () => void;
}

type ActiveDocModal = 'add_doc' | 'add_call' | 'add_diary' | 'missing_check' | 'print_summary' | null;

export const DocumentsNotesModule: React.FC<DocumentsNotesModuleProps> = ({
  profile,
  coCaregiverViewMode,
  initialFolderId,
  onUpdateProfile,
}) => {
  const fundId = profile.careFundId || getCareFundConfig(profile.kassenId || profile.insuranceProvider).careFundId;
  const fundCfg = CARE_FUND_REGISTRY[fundId];
  const [selectedFolder, setSelectedFolder] = useState<DocumentFolderId>(
    initialFolderId || 'fach_1_bescheide_gutachten'
  );
  const [activeModal, setActiveModal] = useState<ActiveDocModal>(null);
  const [missingCheckFocus, setMissingCheckFocus] = useState<'begutachtung' | 'widerspruch' | 'alltag'>('begutachtung');
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    if (initialFolderId) {
      setSelectedFolder(initialFolderId);
    }
  }, [initialFolderId]);

  // 30-Sekunden-Gesprächsprotokoll state
  const [callDate, setCallDate] = useState(new Date().toLocaleDateString('de-DE'));
  const [callPartner, setCallPartner] = useState('');
  const [callChannel, setCallChannel] = useState<'Telefonat' | 'E-Mail' | 'Vor-Ort / Brief'>('Telefonat');
  const [callTakeaway, setCallTakeaway] = useState('');
  const [callNextStep, setCallNextStep] = useState('');
  const [callError, setCallError] = useState<string | null>(null);

  // Neues Dokument in eines der 5 Fächer legen
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocFolder, setNewDocFolder] = useState<DocumentFolderId>('fach_1_bescheide_gutachten');
  const [newDocStatus, setNewDocStatus] = useState<'vorhanden' | 'in_arbeit' | 'fehlt'>('vorhanden');
  const [newDocHint, setNewDocHint] = useState('');
  const [docError, setDocError] = useState<string | null>(null);

  // 10–14-Tage-Pflegetagebuch Eintrag (6 Pflichtfelder)
  const [diaryDate, setDiaryDate] = useState(new Date().toLocaleDateString('de-DE'));
  const [diaryTime, setDiaryTime] = useState('07:30 Uhr');
  const [diaryArea, setDiaryArea] = useState<CareNoteItem['area']>('Selbstversorgung');
  const [diarySupportType, setDiarySupportType] = useState<CareSupportType>('Anleitung / Aufsicht');
  const [diaryMinutes, setDiaryMinutes] = useState<number>(25);
  const [diaryHelper, setDiaryHelper] = useState(profile.caregiverName || '[Bezugsperson / Angehörige(r)]');
  const [diaryTitle, setDiaryTitle] = useState('');
  const [diaryDescription, setDiaryDescription] = useState('');
  const [diaryError, setDiaryError] = useState<string | null>(null);

  const handleOpenAddDocModal = () => {
    setNewDocFolder(selectedFolder);
    setDocError(null);
    setActiveModal('add_doc');
  };

  const handleSave30SecCallLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (coCaregiverViewMode) return;
    if (!callPartner.trim() || !callTakeaway.trim()) {
      setCallError('Bitte geben Sie Gesprächspartner/Stelle und die Kernaussage ein.');
      return;
    }
    setCallError(null);
    const newCall: CallLogItem = {
      id: `call-${Date.now()}`,
      date: callDate.trim() || new Date().toLocaleDateString('de-DE'),
      contactPartner: callPartner.trim(),
      channel: callChannel,
      keyTakeaway: callTakeaway.trim(),
      nextStepDeadline: callNextStep.trim() || 'Keine feste Frist notiert',
    };
    onUpdateProfile({
      ...profile,
      callLogs: [newCall, ...profile.callLogs],
    });
    setCallPartner('');
    setCallTakeaway('');
    setCallNextStep('');
    setSelectedFolder('fach_5_telefon_email_notizen');
    setActiveModal(null);
  };

  const handleDeleteCallLog = (id: string) => {
    if (coCaregiverViewMode) return;
    onUpdateProfile({
      ...profile,
      callLogs: profile.callLogs.filter((c) => c.id !== id),
    });
  };

  const handleAddDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (coCaregiverViewMode) return;
    if (!newDocTitle.trim()) {
      setDocError('Bitte geben Sie einen Titel für das Dokument oder den Beleg ein.');
      return;
    }
    setDocError(null);
    const newDoc: DocumentItem = {
      id: `doc-${Date.now()}`,
      folderId: newDocFolder,
      title: newDocTitle.trim(),
      status: newDocStatus,
      updatedAt: new Date().toLocaleDateString('de-DE'),
      hint: newDocHint.trim() || 'Im 5-Fächer-Schnelleingang hinterlegt.',
      requiredFor: ['begutachtung', 'alltag'],
    };
    onUpdateProfile({
      ...profile,
      documents: [newDoc, ...profile.documents],
    });
    setNewDocTitle('');
    setNewDocHint('');
    setSelectedFolder(newDocFolder);
    setActiveModal(null);
  };

  const handleChangeDocStatus = (docId: string, nextStatus: 'vorhanden' | 'in_arbeit' | 'fehlt') => {
    if (coCaregiverViewMode) return;
    onUpdateProfile({
      ...profile,
      documents: profile.documents.map((d) =>
        d.id === docId
          ? {
              ...d,
              status: nextStatus,
              updatedAt: new Date().toLocaleDateString('de-DE'),
            }
          : d
      ),
    });
  };

  const handleDeleteDocument = (docId: string) => {
    if (coCaregiverViewMode) return;
    onUpdateProfile({
      ...profile,
      documents: profile.documents.filter((d) => d.id !== docId),
    });
  };

  const handleAddCareDiaryEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (coCaregiverViewMode) return;
    if (!diaryTitle.trim() && !diaryDescription.trim()) {
      setDiaryError('Bitte beschreiben Sie kurz die Aktivität oder Hilfeleistung im Alltag.');
      return;
    }
    setDiaryError(null);
    const newNote: CareNoteItem = {
      id: `note-${Date.now()}`,
      date: diaryDate.trim() || new Date().toLocaleDateString('de-DE'),
      timeOfDay: diaryTime.trim() || '08:00 Uhr',
      area: diaryArea,
      supportType: diarySupportType,
      helperPerson: diaryHelper.trim() || '[Helfende Person]',
      title: diaryTitle.trim() || `${diaryArea} (${diaryTime.trim()})`,
      description:
        diaryDescription.trim() ||
        `${diarySupportType} durch ${diaryHelper.trim() || '[Helfende Person]'} im durchschnittlichen Wochenverlauf.`,
      timeSpentMinutes: Number(diaryMinutes) || 15,
    };
    onUpdateProfile({
      ...profile,
      notes: [newNote, ...profile.notes],
    });
    setDiaryTitle('');
    setDiaryDescription('');
    setSelectedFolder('fach_3_medizin_alltagshilfen');
    setActiveModal(null);
  };

  const handleDeleteCareNote = (noteId: string) => {
    if (coCaregiverViewMode) return;
    onUpdateProfile({
      ...profile,
      notes: profile.notes.filter((n) => n.id !== noteId),
    });
  };

  const summaryText = generateEmergencyAndAppointmentSummaryText(profile);

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText);
    } catch {
      // ignore in sandboxed iframe
    }
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);
  };

  const activeFolderMeta = DOCUMENT_FOLDERS.find((f) => f.id === selectedFolder) || DOCUMENT_FOLDERS[0];
  const folderDocs = profile.documents.filter((d) => d.folderId === selectedFolder);

  const focusRelevantDocs = profile.documents.filter(
    (d) => !d.requiredFor || d.requiredFor.includes(missingCheckFocus)
  );
  const focusReady = focusRelevantDocs.filter((d) => d.status === 'vorhanden');
  const focusMissing = focusRelevantDocs.filter((d) => d.status !== 'vorhanden');

  return (
    <div className="space-y-7">
      {/* 1. Luftiger Seitenkopf & Schnell-Aktionen */}
      <header className="pb-5 border-b border-[#1C1917]/[0.06] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-[#57534E] block">
            Geordnete Unterlagen &amp; Pflegetagebuch
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917] tracking-[-0.02em] flex items-center gap-2.5">
            <FolderKanban className="w-5 h-5 text-[#1A3A34]" strokeWidth={1.6} />
            <span>5 Dokumenten-Fächer &amp; 10–14-Tage-Tagebuch</span>
          </h1>
          <p className="text-sm text-[#57534E]">
            Wählen Sie ein Fach in der schlanken Tab-Leiste – es werden immer nur die Einträge des gewählten Fachs angezeigt.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleOpenAddDocModal}
            className="px-4 py-2.5 text-xs font-medium text-[#FCFBF8] bg-[#1A3A34] rounded-xl hover:bg-[#122925] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" strokeWidth={1.6} />
            <span>Dokument hinzufügen</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCallError(null);
              setActiveModal('add_call');
            }}
            className="px-4 py-2.5 text-xs font-medium text-[#1A3A34] bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-xl hover:bg-[#EAE4D7]/60 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>30-Sek.-Gesprächsnotiz</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setDiaryError(null);
              setActiveModal('add_diary');
            }}
            className="px-4 py-2.5 text-xs font-medium text-[#2A5C45] bg-[#EAF2ED] rounded-xl hover:bg-[#dcebe1] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>+ Tagebuch-Eintrag</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('missing_check')}
            className="px-4 py-2.5 text-xs font-medium text-[#9A5B13] bg-[#FBF3E4] rounded-xl hover:bg-[#f5e7cb] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <FileCheck className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>Was fehlt mir?</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('print_summary')}
            className="px-4 py-2.5 text-xs font-medium text-[#1C1917] bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-xl hover:bg-[#EAE4D7]/60 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-[#1A3A34]" strokeWidth={1.6} />
            <span>Termin-/Notfall-Übersicht</span>
          </button>
        </div>
      </header>

      {/* 2. SCHLANKE, ELEGANTE TAB-LEISTE FÜR DIE 5 FÄCHER + LEICHTE HAUPTKARTE */}
      <div className="space-y-4">
        <div
          role="tablist"
          aria-label="5 Dokumenten-Fächer"
          className="p-1.5 rounded-2xl bg-[#EAE4D7]/65 border border-[#1C1917]/[0.06] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-1.5"
        >
          {DOCUMENT_FOLDERS.map((folder) => {
            const count =
              folder.id === 'fach_5_telefon_email_notizen'
                ? profile.callLogs.length +
                  profile.documents.filter((d) => d.folderId === 'fach_5_telefon_email_notizen').length
                : folder.id === 'fach_3_medizin_alltagshilfen'
                ? profile.notes.length +
                  profile.documents.filter((d) => d.folderId === 'fach_3_medizin_alltagshilfen').length
                : profile.documents.filter((d) => d.folderId === folder.id).length;

            const isSelected = selectedFolder === folder.id;

            return (
              <button
                key={folder.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedFolder(folder.id)}
                className={`px-4 py-3 rounded-xl text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-[#FCFBF8] text-[#1C1917] shadow-[0_2px_10px_rgba(28,25,23,0.05)] font-semibold'
                    : 'bg-transparent hover:bg-[#FCFBF8]/55 text-[#57534E] hover:text-[#1C1917] font-medium'
                }`}
              >
                <div className="min-w-0">
                  <span
                    className={`text-[11px] block ${
                      isSelected ? 'text-[#C2593F] font-semibold' : 'text-[#57534E]'
                    }`}
                  >
                    Fach <span className="font-mono tabular-nums">{folder.number}</span>
                  </span>
                  <div className="text-xs sm:text-sm text-[#1C1917] truncate">
                    {folder.title.replace(/^Fach \d:\s*/, '')}
                  </div>
                </div>
                <span
                  className={`font-mono text-xs tabular-nums px-2.5 py-0.5 rounded-full shrink-0 ${
                    isSelected
                      ? 'bg-[#C2593F]/12 text-[#C2593F] font-medium'
                      : 'bg-[#FCFBF8]/80 text-[#57534E]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Hauptkarte für das gewählte Fach (ohne Box-in-Box-Verschachtelung) */}
        <section
          aria-label={`Inhalt von ${activeFolderMeta.title}`}
          className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#1C1917]/[0.06]">
            <div className="space-y-1">
              <span className="text-xs font-medium text-[#C2593F] block">
                Fach <span className="font-mono tabular-nums">{activeFolderMeta.number}</span> von{' '}
                <span className="font-mono tabular-nums">5</span>
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-medium text-[#1C1917] tracking-[-0.02em]">
                {activeFolderMeta.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#57534E]">{activeFolderMeta.description}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {selectedFolder === 'fach_3_medizin_alltagshilfen' && (
                <button
                  type="button"
                  onClick={() => setActiveModal('add_diary')}
                  className="px-4 py-2.5 text-xs font-medium text-[#2A5C45] bg-[#EAF2ED] rounded-xl hover:bg-[#dcebe1] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.6} />
                  <span>Pflegetagebuch-Eintrag</span>
                </button>
              )}
              {selectedFolder === 'fach_5_telefon_email_notizen' ? (
                <button
                  type="button"
                  onClick={() => setActiveModal('add_call')}
                  className="px-4 py-2.5 text-xs font-medium text-[#FCFBF8] bg-[#1A3A34] rounded-xl hover:bg-[#122925] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.6} />
                  <span>Neue 30-Sek.-Gesprächsnotiz</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenAddDocModal}
                  className="px-4 py-2.5 text-xs font-medium text-[#1A3A34] bg-[#F3EFE6] rounded-xl hover:bg-[#EAE4D7] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.6} />
                  <span>In Fach {activeFolderMeta.number} ablegen</span>
                </button>
              )}
            </div>
          </div>

          {/* Documents in the selected folder: Clean unboxed list rows separated by subtle hairlines */}
          {folderDocs.length > 0 && (
            <div className="divide-y divide-[#1C1917]/[0.06]">
              {folderDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                      <span className="font-medium text-[#1A3A34]">
                        {activeFolderMeta.shortTitle}
                      </span>
                      <span>·</span>
                      <span>
                        Stand: <span className="font-mono tabular-nums">{doc.updatedAt}</span>
                      </span>
                      {doc.jargonTerm && doc.jargonExplanation && (
                        <>
                          <span>·</span>
                          <JargonInfo term={doc.jargonTerm} explanation={doc.jargonExplanation} compact={true} />
                        </>
                      )}
                    </div>
                    <div className="font-semibold text-base text-[#1C1917]">
                      {doc.title}
                    </div>
                    <p className="text-xs text-[#57534E]">{doc.hint}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <div className="flex items-center gap-1 p-1 bg-[#F3EFE6] rounded-xl">
                      {(
                        [
                          { st: 'vorhanden', label: 'Vorhanden' },
                          { st: 'in_arbeit', label: 'In Arbeit' },
                          { st: 'fehlt', label: 'Fehlt' },
                        ] as { st: DocumentItem['status']; label: string }[]
                      ).map((btn) => {
                        const active = doc.status === btn.st;
                        return (
                          <button
                            key={btn.st}
                            type="button"
                            disabled={coCaregiverViewMode}
                            onClick={() => handleChangeDocStatus(doc.id, btn.st)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1 ${
                              active
                                ? btn.st === 'vorhanden'
                                  ? 'bg-[#2A5C45] text-[#FCFBF8]'
                                  : 'bg-[#9A5B13] text-[#FCFBF8]'
                                : 'text-[#57534E] hover:text-[#1C1917]'
                            }`}
                          >
                            {active && btn.st === 'vorhanden' && <Check className="w-3.5 h-3.5" strokeWidth={1.6} />}
                            <span>{btn.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={coCaregiverViewMode}
                      onClick={() => handleDeleteDocument(doc.id)}
                      aria-label={`Eintrag ${doc.title} löschen`}
                      className="p-2.5 text-[#57534E] hover:text-[#9A5B13] rounded-xl hover:bg-[#FBF3E4] transition-colors cursor-pointer inline-flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Fach 3 Bonus: 10–14-Tage-Pflegetagebuch Entries */}
          {selectedFolder === 'fach_3_medizin_alltagshilfen' && (
            <div className="space-y-4 pt-4 border-t border-[#1C1917]/[0.06]">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#1C1917] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#1A3A34]" strokeWidth={1.6} />
                  <span>
                    10–14-Tage-Pflegetagebuch im Wochendurchschnitt (
                    <span className="font-mono tabular-nums">{profile.notes.length}</span> Einträge)
                  </span>
                </h3>
                <JargonInfo
                  term="Anleitung & Aufsicht"
                  explanation="Im NBA zählt auch, wenn eine Person zur Anleitung oder Aufsicht anwesend sein muss."
                  compact={true}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {profile.notes.map((n) => (
                  <div
                    key={n.id}
                    className="p-5 rounded-xl bg-[#F3EFE6]/65 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-[#57534E] tabular-nums">
                          {n.date} · {n.timeOfDay}
                        </span>
                        <span className="font-mono text-[#1A3A34] bg-[#FCFBF8] px-2.5 py-0.5 rounded-full tabular-nums">
                          {n.timeSpentMinutes} Min.
                        </span>
                      </div>
                      <div className="text-xs font-medium text-[#1A3A34]">
                        {n.area}
                      </div>
                      <div className="font-semibold text-sm text-[#1C1917]">
                        {n.title}
                      </div>
                      {n.supportType && (
                        <div className="text-xs font-medium text-[#2A5C45] bg-[#EAF2ED] px-2.5 py-0.5 rounded-full inline-block">
                          {n.supportType}
                        </div>
                      )}
                      <p className="text-xs text-[#57534E] leading-relaxed">{n.description}</p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#1C1917]/[0.06] text-xs text-[#57534E]">
                      <span>Helfer: {n.helperPerson}</span>
                      <button
                        type="button"
                        disabled={coCaregiverViewMode}
                        onClick={() => handleDeleteCareNote(n.id)}
                        aria-label={`Tagebuch-Eintrag ${n.title} löschen`}
                        className="px-2 py-1 font-medium text-[#9A5B13] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                        <span>Löschen</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Fach 5 Bonus: 30-Sekunden-Gesprächsprotokolle */}
          {selectedFolder === 'fach_5_telefon_email_notizen' && (
            <div className="divide-y divide-[#1C1917]/[0.06]">
              {profile.callLogs.map((log) => (
                <div
                  key={log.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E]">
                      <span className="font-mono text-[#1C1917] tabular-nums">{log.date}</span>
                      <span>·</span>
                      <span className="font-medium text-[#1A3A34]">{log.channel}</span>
                      <span>·</span>
                      <span className="font-semibold text-[#1C1917]">{log.contactPartner}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#1C1917]">
                      <strong>Kernaussage:</strong> {log.keyTakeaway}
                    </p>
                    <p className="text-xs text-[#57534E]">
                      <strong>Nächster Schritt / Frist:</strong> {log.nextStepDeadline}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={coCaregiverViewMode}
                    onClick={() => handleDeleteCallLog(log.id)}
                    aria-label={`Gesprächsprotokoll mit ${log.contactPartner} löschen`}
                    className="p-2.5 text-[#57534E] hover:text-[#9A5B13] rounded-xl hover:bg-[#FBF3E4] transition-colors shrink-0 cursor-pointer inline-flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.6} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {folderDocs.length === 0 &&
            !(selectedFolder === 'fach_5_telefon_email_notizen' && profile.callLogs.length > 0) &&
            !(selectedFolder === 'fach_3_medizin_alltagshilfen' && profile.notes.length > 0) && (
              <div className="py-8 text-center space-y-2">
                <p className="font-display text-lg font-medium text-[#1C1917]">
                  Noch keine Einträge in diesem Fach
                </p>
                <p className="text-xs text-[#57534E]">
                  Legen Sie über den Button oben rechts ein neues Dokument oder eine Gesprächsnotiz an.
                </p>
              </div>
            )}
        </section>
      </div>

      {/* ==================================================================== */}
      {/* MODAL 1: DOKUMENT HINZUFÜGEN */}
      {/* ==================================================================== */}
      {activeModal === 'add_doc' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-add-doc-title"
          className="fixed inset-0 z-50 bg-[#1C1917]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleAddDocument}
            className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-5"
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#1C1917]/[0.06]">
              <div>
                <span className="text-xs font-medium text-[#1A3A34]">
                  5-Fächer-Schnelleingang
                </span>
                <h2 id="modal-add-doc-title" className="font-display text-xl font-medium text-[#1C1917]">
                  Dokument oder Nachweis hinzufügen
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Modal schließen"
                className="p-2 rounded-xl text-[#57534E] hover:text-[#1C1917] hover:bg-[#EAE4D7]/60 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.6} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="new-doc-title" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  Bezeichnung des Dokuments *
                </label>
                <input
                  id="new-doc-title"
                  type="text"
                  disabled={coCaregiverViewMode}
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  placeholder="z. B. Facharztbericht oder Quittung Alltagsbegleitung"
                  className="w-full px-4 py-3 text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="new-doc-folder" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                    Ziel-Fach (1–5)
                  </label>
                  <select
                    id="new-doc-folder"
                    disabled={coCaregiverViewMode}
                    value={newDocFolder}
                    onChange={(e) => setNewDocFolder(e.target.value as DocumentFolderId)}
                    className="w-full px-4 py-3 text-xs sm:text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                  >
                    {DOCUMENT_FOLDERS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.shortTitle}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="new-doc-status" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                    Status
                  </label>
                  <select
                    id="new-doc-status"
                    disabled={coCaregiverViewMode}
                    value={newDocStatus}
                    onChange={(e) => setNewDocStatus(e.target.value as DocumentItem['status'])}
                    className="w-full px-4 py-3 text-xs sm:text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                  >
                    <option value="vorhanden">Vorhanden</option>
                    <option value="in_arbeit">In Arbeit / Angefordert</option>
                    <option value="fehlt">Fehlt noch</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="new-doc-hint" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  Kurzer Ablagehinweis (optional)
                </label>
                <input
                  id="new-doc-hint"
                  type="text"
                  disabled={coCaregiverViewMode}
                  value={newDocHint}
                  onChange={(e) => setNewDocHint(e.target.value)}
                  placeholder="z. B. Im Ordner auf dem Wohnzimmertisch"
                  className="w-full px-4 py-3 text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                />
              </div>
            </div>

            {docError && (
              <p
                role="alert"
                className="p-3.5 rounded-xl bg-[#FBF3E4] text-xs font-medium text-[#9A5B13] flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                <span>{docError}</span>
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#1C1917]/[0.06]">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-5 py-3 text-xs font-medium text-[#1C1917] bg-[#F3EFE6] rounded-xl cursor-pointer"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className="px-5 py-3 text-xs font-medium text-[#FCFBF8] bg-[#1A3A34] rounded-xl hover:bg-[#122925] cursor-pointer"
              >
                In Fach ablegen
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 2: 30-SEKUNDEN-GESPRÄCHSPROTOKOLL */}
      {/* ==================================================================== */}
      {activeModal === 'add_call' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-add-call-title"
          className="fixed inset-0 z-50 bg-[#1C1917]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleSave30SecCallLog}
            className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-5"
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#1C1917]/[0.06]">
              <div>
                <span className="text-xs font-medium text-[#1A3A34]">
                  Fach 5 · Telefon- &amp; E-Mail-Notizen
                </span>
                <h2 id="modal-add-call-title" className="font-display text-xl font-medium text-[#1C1917]">
                  30-Sekunden-Gesprächsprotokoll
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Modal schließen"
                className="p-2 rounded-xl text-[#57534E] hover:text-[#1C1917] hover:bg-[#EAE4D7]/60 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.6} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="call-date" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                    1. Datum
                  </label>
                  <input
                    id="call-date"
                    type="text"
                    value={callDate}
                    onChange={(e) => setCallDate(e.target.value)}
                    className="w-full px-4 py-3 text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl font-mono text-[#1C1917]"
                  />
                </div>
                <div>
                  <label htmlFor="call-channel" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                    Kontaktweg
                  </label>
                  <select
                    id="call-channel"
                    value={callChannel}
                    onChange={(e) => setCallChannel(e.target.value as CallLogItem['channel'])}
                    className="w-full px-4 py-3 text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                  >
                    <option value="Telefonat">Telefonat</option>
                    <option value="E-Mail">{fundCfg.portalName} / E-Mail</option>
                    <option value="Vor-Ort / Brief">Geschäftsstelle / Brief</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="call-partner" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  2. Gesprächspartner / Stelle *
                </label>
                <input
                  id="call-partner"
                  type="text"
                  value={callPartner}
                  onChange={(e) => setCallPartner(e.target.value)}
                  placeholder={`z. B. ${fundCfg.displayName} oder ${fundCfg.assessorBody}`}
                  className="w-full px-4 py-3 text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                />
              </div>

              <div>
                <label htmlFor="call-takeaway" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  3. Kernaussage *
                </label>
                <input
                  id="call-takeaway"
                  type="text"
                  value={callTakeaway}
                  onChange={(e) => setCallTakeaway(e.target.value)}
                  placeholder="z. B. Antrag eingegangen, Gutachter meldet sich zur Terminvereinbarung"
                  className="w-full px-4 py-3 text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                />
              </div>

              <div>
                <label htmlFor="call-next-step" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  4. Nächster Schritt / Frist
                </label>
                <input
                  id="call-next-step"
                  type="text"
                  value={callNextStep}
                  onChange={(e) => setCallNextStep(e.target.value)}
                  placeholder="z. B. Bis 10.12. Pflegetagebuch bereitlegen"
                  className="w-full px-4 py-3 text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                />
              </div>
            </div>

            {callError && (
              <p
                role="alert"
                className="p-3.5 rounded-xl bg-[#FBF3E4] text-xs font-medium text-[#9A5B13] flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                <span>{callError}</span>
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#1C1917]/[0.06]">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-5 py-3 text-xs font-medium text-[#1C1917] bg-[#F3EFE6] rounded-xl cursor-pointer"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className="px-5 py-3 text-xs font-medium text-[#FCFBF8] bg-[#1A3A34] rounded-xl hover:bg-[#122925] cursor-pointer"
              >
                Protokoll speichern
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 3: 10–14-TAGE-PFLEGETAGEBUCH EINTRAG */}
      {/* ==================================================================== */}
      {activeModal === 'add_diary' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-add-diary-title"
          className="fixed inset-0 z-50 bg-[#1C1917]/40 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleAddCareDiaryEntry}
            className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-5 my-8"
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#1C1917]/[0.06]">
              <div>
                <span className="text-xs font-medium text-[#2A5C45]">
                  {fundCfg.shortName}-Empfehlung · Durchschnittlicher Wochenverlauf
                </span>
                <h2 id="modal-add-diary-title" className="font-display text-xl font-medium text-[#1C1917]">
                  Eintrag ins 10–14-Tage-Pflegetagebuch
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Modal schließen"
                className="p-2 rounded-xl text-[#57534E] hover:text-[#1C1917] hover:bg-[#EAE4D7]/60 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.6} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label htmlFor="diary-date" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  1. Datum
                </label>
                <input
                  id="diary-date"
                  type="text"
                  value={diaryDate}
                  onChange={(e) => setDiaryDate(e.target.value)}
                  className="w-full px-4 py-3 text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl font-mono text-[#1C1917]"
                />
              </div>
              <div>
                <label htmlFor="diary-time" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  2. Uhrzeit
                </label>
                <input
                  id="diary-time"
                  type="text"
                  value={diaryTime}
                  onChange={(e) => setDiaryTime(e.target.value)}
                  className="w-full px-4 py-3 text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl font-mono text-[#1C1917]"
                />
              </div>
              <div>
                <label htmlFor="diary-minutes" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  5. Zeitaufwand (Min.)
                </label>
                <input
                  id="diary-minutes"
                  type="number"
                  min={1}
                  max={300}
                  value={diaryMinutes}
                  onChange={(e) => setDiaryMinutes(Number(e.target.value) || 10)}
                  className="w-full px-4 py-3 text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl font-mono text-[#1C1917]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="diary-area" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  3. NBA-Modul / Bereich
                </label>
                <select
                  id="diary-area"
                  value={diaryArea}
                  onChange={(e) => setDiaryArea(e.target.value as CareNoteItem['area'])}
                  className="w-full px-4 py-3 text-xs sm:text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                >
                  <option value="Selbstversorgung">Selbstversorgung (Modul 4)</option>
                  <option value="Mobilität">Mobilität (Modul 1)</option>
                  <option value="Kognition & Verhalten">Kognition &amp; Verhalten (Modul 2/3)</option>
                  <option value="Medikamente & Therapie">Krankheit &amp; Therapie (Modul 5)</option>
                  <option value="Alltagsleben">Alltagsleben &amp; Kontakte (Modul 6)</option>
                </select>
              </div>
              <div>
                <label htmlFor="diary-support-type" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  4. Art der Hilfeleistung
                </label>
                <select
                  id="diary-support-type"
                  value={diarySupportType}
                  onChange={(e) => setDiarySupportType(e.target.value as CareSupportType)}
                  className="w-full px-4 py-3 text-xs sm:text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                >
                  <option value="Anleitung / Aufsicht">Anleitung / Aufsicht (Sicherheit)</option>
                  <option value="Teilweise Übernahme">Teilweise Übernahme</option>
                  <option value="Vollständige Übernahme">Vollständige Übernahme</option>
                  <option value="Unterstützung & Begleitung">Unterstützung &amp; Begleitung</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="diary-helper" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  6. Helfende Person
                </label>
                <input
                  id="diary-helper"
                  type="text"
                  value={diaryHelper}
                  onChange={(e) => setDiaryHelper(e.target.value)}
                  className="w-full px-4 py-3 text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                />
              </div>
              <div>
                <label htmlFor="diary-title" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                  Konkrete Tätigkeit *
                </label>
                <input
                  id="diary-title"
                  type="text"
                  value={diaryTitle}
                  onChange={(e) => setDiaryTitle(e.target.value)}
                  placeholder="z. B. Duschen & Sturz-Aufsicht"
                  className="w-full px-4 py-3 text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="diary-desc" className="block text-xs font-medium text-[#1C1917] mb-1.5">
                Details im Wochendurchschnitt
              </label>
              <input
                id="diary-desc"
                type="text"
                value={diaryDescription}
                onChange={(e) => setDiaryDescription(e.target.value)}
                placeholder="z. B. Ständige Aufsicht & Hilfestellung beim Einstieg"
                className="w-full px-4 py-3 text-sm bg-[#F3EFE6] border border-[#1C1917]/[0.08] rounded-xl text-[#1C1917]"
              />
            </div>

            {diaryError && (
              <p
                role="alert"
                className="p-3.5 rounded-xl bg-[#FBF3E4] text-xs font-medium text-[#9A5B13] flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                <span>{diaryError}</span>
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-[#1C1917]/[0.06]">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-5 py-3 text-xs font-medium text-[#1C1917] bg-[#F3EFE6] rounded-xl cursor-pointer"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                className="px-5 py-3 text-xs font-medium text-[#FCFBF8] bg-[#1A3A34] rounded-xl hover:bg-[#122925] cursor-pointer"
              >
                Tagebuch-Eintrag speichern
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 4: "WAS FEHLT MIR GERADE?"-CHECK */}
      {/* ==================================================================== */}
      {activeModal === 'missing_check' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-missing-title"
          className="fixed inset-0 z-50 bg-[#1C1917]/40 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl max-w-3xl w-full p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#1C1917]/[0.06]">
              <div>
                <h2 id="modal-missing-title" className="font-display text-xl font-medium text-[#1C1917]">
                  „Was fehlt mir gerade?“-Check
                </h2>
                <p className="text-xs text-[#57534E]">
                  Übersicht über vorhandene und noch offene Unterlagen für Ihren nächsten Schritt.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Modal schließen"
                className="p-2 rounded-xl text-[#57534E] hover:text-[#1C1917] hover:bg-[#EAE4D7]/60 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.6} />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F3EFE6] rounded-xl">
              {(
                [
                  { id: 'begutachtung', label: 'Für MD-Begutachtung' },
                  { id: 'widerspruch', label: 'Für 1-Monats-Widerspruch' },
                  { id: 'alltag', label: 'Für Zuhause-Budgets' },
                ] as { id: 'begutachtung' | 'widerspruch' | 'alltag'; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMissingCheckFocus(tab.id)}
                  className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    missingCheckFocus === tab.id ? 'bg-[#1A3A34] text-[#FCFBF8]' : 'text-[#57534E]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-5 rounded-xl bg-[#EAF2ED]/70 space-y-3">
                <h3 className="text-sm font-semibold text-[#2A5C45] flex items-center gap-1.5">
                  <Check className="w-4 h-4" strokeWidth={1.6} />
                  <span>
                    Bereits vorhanden (<span className="font-mono tabular-nums">{focusReady.length}</span>)
                  </span>
                </h3>
                <ul className="divide-y divide-[#1C1917]/[0.06] text-xs text-[#1C1917]">
                  {focusReady.map((doc) => (
                    <li
                      key={doc.id}
                      className="py-2.5 first:pt-0 last:pb-0 font-medium"
                    >
                      {doc.title}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-5 rounded-xl bg-[#FBF3E4]/70 space-y-3">
                <h3 className="text-sm font-semibold text-[#9A5B13] flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" strokeWidth={1.6} />
                  <span>
                    Noch offen / In Arbeit (<span className="font-mono tabular-nums">{focusMissing.length}</span>)
                  </span>
                </h3>
                <ul className="divide-y divide-[#1C1917]/[0.06] text-xs text-[#1C1917]">
                  {focusMissing.map((doc) => (
                    <li
                      key={doc.id}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                    >
                      <span className="font-medium">{doc.title}</span>
                      <button
                        type="button"
                        onClick={() => handleChangeDocStatus(doc.id, 'vorhanden')}
                        className="px-3 py-1.5 text-xs font-medium text-[#2A5C45] bg-[#EAF2ED] rounded-lg cursor-pointer shrink-0"
                      >
                        Abhaken
                      </button>
                    </li>
                  ))}
                  {focusMissing.length === 0 && (
                    <li className="text-[#2A5C45] font-medium">Alle Pflichtunterlagen vorhanden!</li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL 5: KOMPAKTE TERMIN-/NOTFALL-ÜBERSICHT ANZEIGEN/DRUCKEN */}
      {/* ==================================================================== */}
      {activeModal === 'print_summary' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-print-summary-title"
          className="fixed inset-0 z-50 bg-[#1C1917]/40 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl max-w-3xl w-full p-6 sm:p-8 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-5 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#1C1917]/[0.06]">
              <div>
                <h2 id="modal-print-summary-title" className="font-display text-xl font-medium text-[#1C1917]">
                  Kompakte Termin- &amp; Notfall-Übersicht ({profile.name})
                </h2>
                <p className="text-xs text-[#57534E]">
                  Enthält alle 5 Fächer, 10–14-Tage-Pflegetagebuch und 30-Sekunden-Gesprächsnotizen.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Modal schließen"
                className="p-2 rounded-xl text-[#57534E] hover:text-[#1C1917] hover:bg-[#EAE4D7]/60 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.6} />
              </button>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleCopySummary}
                className="px-4 py-2.5 text-xs font-medium text-[#1C1917] bg-[#F3EFE6] rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedSummary ? (
                  <Check className="w-4 h-4 text-[#2A5C45]" strokeWidth={1.6} />
                ) : (
                  <Copy className="w-4 h-4" strokeWidth={1.6} />
                )}
                <span>{copiedSummary ? 'Kopiert!' : 'Text kopieren'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.print();
                  } catch {
                    // ignore
                  }
                }}
                className="px-5 py-2.5 text-xs font-medium text-[#FCFBF8] bg-[#1A3A34] rounded-xl hover:bg-[#122925] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" strokeWidth={1.6} />
                <span>Jetzt drucken</span>
              </button>
            </div>

            <div className="p-5 rounded-xl bg-[#F3EFE6] space-y-4 max-h-[400px] overflow-y-auto">
              <RuhepolLogo variant="print" />
              <pre className="text-xs font-mono text-[#1C1917] whitespace-pre-wrap leading-relaxed">
                {summaryText}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
