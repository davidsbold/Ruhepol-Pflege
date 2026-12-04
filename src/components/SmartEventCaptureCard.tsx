import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  FileText,
  FolderKanban,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  CARE_FUND_REGISTRY,
  CareProfile,
  DocumentFolderId,
  getCareFundConfig,
} from '../utils/careLogic';
import {
  SmartCaptureAppliedBatch,
  applySmartCaptureToCase,
  mapFolderNumberToFolderMeta,
  mapModuleNumberToNbaMeta,
  undoSmartCaptureBatch,
} from '../utils/assistantLogic';
import { parseAndSortCareEvent } from '../services/geminiService';
import { ActiveModuleTab } from './DashboardView';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal?: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getBrowserSpeechRecognition(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

interface SmartEventCaptureCardProps {
  profile: CareProfile;
  onUpdateProfile: (profile: CareProfile) => void;
  onNavigate: (tab: ActiveModuleTab, interviewCursor?: number) => void;
  onNavigateToFolder?: (folderId: DocumentFolderId) => void;
}

export const SmartEventCaptureCard: React.FC<SmartEventCaptureCardProps> = ({
  profile,
  onUpdateProfile,
  onNavigate,
  onNavigateToFolder,
}) => {
  const fundId =
    profile.careFundId ||
    getCareFundConfig(profile.kassenId || profile.insuranceProvider).careFundId;
  const kassenCfg = CARE_FUND_REGISTRY[fundId];

  const [eventText, setEventText] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [speechSupported, setSpeechSupported] = useState<boolean>(false);
  const [lastAppliedBatch, setLastAppliedBatch] = useState<SmartCaptureAppliedBatch | null>(null);
  const [undoFeedback, setUndoFeedback] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const activeProfileIdRef = useRef<string>(profile.id);

  useEffect(() => {
    setSpeechSupported(Boolean(getBrowserSpeechRecognition()));
  }, []);

  // Isolate confirmation banner when switching active care case
  useEffect(() => {
    if (activeProfileIdRef.current !== profile.id) {
      activeProfileIdRef.current = profile.id;
      setLastAppliedBatch(null);
      setErrorMessage(null);
      setUndoFeedback(null);
    }
  }, [profile.id]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const handleToggleSpeechInput = () => {
    const RecognitionCtor = getBrowserSpeechRecognition();
    if (!RecognitionCtor) {
      setErrorMessage(
        'Ihr Browser unterstützt leider keine direkte Spracheingabe. Bitte tippen Sie das Ereignis unten ein.'
      );
      return;
    }

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    setErrorMessage(null);
    setUndoFeedback(null);
    try {
      const recognition = new RecognitionCtor();
      recognition.lang = 'de-DE';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          const item = event.results[i];
          if (item && item[0] && item[0].transcript) {
            parts.push(item[0].transcript);
          }
        }
        const transcript = parts.join(' ').trim();
        if (transcript) {
          setEventText((prev) => {
            if (!prev.trim()) return transcript;
            return transcript;
          });
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
        setErrorMessage(
          'Spracheingabe konnte nicht gestartet werden. Bitte prüfen Sie die Mikrofon-Freigabe oder tippen Sie den Text ein.'
        );
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      setErrorMessage('Spracheingabe konnte in diesem Browser-Fenster nicht aktiviert werden.');
    }
  };

  const handleAnalyzeAndSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    const trimmed = eventText.trim();
    if (!trimmed || isAnalyzing) {
      if (!trimmed) {
        setErrorMessage('Bitte beschreiben Sie kurz das neue Ereignis oder nutzen Sie das Mikrofon.');
      }
      return;
    }

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    }

    setIsAnalyzing(true);
    setErrorMessage(null);
    setUndoFeedback(null);

    try {
      const { result } = await parseAndSortCareEvent({
        rawText: trimmed,
        profile,
        role: profile.role || 'caregiver',
        isMedicalDeviceZone: false,
      });

      const { updatedProfile, appliedBatch } = applySmartCaptureToCase(profile, result);
      onUpdateProfile(updatedProfile);
      setLastAppliedBatch(appliedBatch);
      setEventText('');
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unbekannter Fehler bei der automatischen Ereignis-Einsortierung.';
      setErrorMessage(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleUndoLastBatch = () => {
    if (!lastAppliedBatch) return;
    const revertedProfile = undoSmartCaptureBatch(profile, lastAppliedBatch);
    onUpdateProfile(revertedProfile);
    setLastAppliedBatch(null);
    setUndoFeedback('Die zuletzt gespeicherten Einträge wurden vollständig rückgängig gemacht.');
  };

  const handleJumpToFolder = (folderId: DocumentFolderId) => {
    if (onNavigateToFolder) {
      onNavigateToFolder(folderId);
    } else {
      onNavigate('documents');
    }
  };

  const quickExamples = [
    `Gestern Nacht wieder Sturz auf dem Weg zum Bad, ab heute neues Blutdruck-Medikament vom Hausarzt verordnet.`,
    `Anruf der ${kassenCfg.shortName}: Höherstufungsantrag ist eingegangen, ${kassenCfg.assessorBody} meldet sich nächste Woche wegen Hausbesuch.`,
    `Beim morgendlichen Duschen und Anziehen jetzt täglich 35 Minuten vollständige Hilfe und Aufsicht nötig.`,
  ];

  return (
    <section
      aria-label="Neues Ereignis festhalten"
      className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-6 sm:p-7 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-5"
    >
      {/* Kopfbereich */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#1C1917]/[0.06]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#1A3A34]/10 text-[#1A3A34] text-xs font-semibold">
              Intelligente Ereignis-Eingabe
            </span>
            <span className="text-xs font-medium text-[#57534E]">
              5 Fächer · Gutachter-Spickzettel · Pflegetagebuch
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-medium text-[#1C1917] tracking-[-0.02em]">
            Neues Ereignis festhalten
          </h2>
        </div>

        <span className="text-xs text-[#57534E]">
          Freitext oder Sprache · Automatische Zuordnung im Fall{' '}
          <strong className="font-semibold text-[#1C1917]">
            {profile.displayLabel || profile.name}
          </strong>
        </span>
      </div>

      {/* Eingabeformular im Stil eines ruhigen modernen Chat-Eingabefelds */}
      <form onSubmit={handleAnalyzeAndSave} className="space-y-3.5">
        <div className="rounded-2xl bg-[#F3EFE6]/75 border border-[#1C1917]/[0.08] p-3.5 sm:p-4 focus-within:border-[#1A3A34]/40 focus-within:bg-[#F3EFE6] transition-colors space-y-3">
          <label htmlFor="smart-event-capture-input" className="sr-only">
            Neues Ereignis beim zu Pflegenden eingeben oder einsprechen
          </label>
          <textarea
            id="smart-event-capture-input"
            rows={2}
            value={eventText}
            disabled={isAnalyzing}
            onChange={(e) => {
              setEventText(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                void handleAnalyzeAndSave();
              }
            }}
            placeholder="Was ist neu passiert? (z. B. Sturz, neue Medikamente, Anruf der BARMER oder Bescheid erhalten …)"
            className="w-full bg-transparent text-sm sm:text-base text-[#1C1917] placeholder:text-[#57534E]/80 resize-none focus:outline-none leading-relaxed"
          />

          {/* Aktionsleiste im Eingabefeld: Datenschutz-Hinweis links, Mikrofon & Speichern-Button rechts */}
          <div className="pt-2.5 border-t border-[#1C1917]/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-[11px] text-[#57534E]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2A5C45] shrink-0" strokeWidth={1.6} />
              <span>
                Datenschutz-Guardrail: Klarnamen werden nicht übermittelt · Bitte keine Versichertennummern eingeben.
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5 shrink-0">
              {/* Großer, klarer Mikrofon-Button (Web-Speech-API 'de-DE') */}
              <button
                type="button"
                onClick={handleToggleSpeechInput}
                disabled={isAnalyzing}
                aria-pressed={isListening}
                aria-label={
                  isListening
                    ? 'Spracheingabe beenden'
                    : 'Ereignis per Spracheingabe diktieren (Deutsch)'
                }
                title={
                  speechSupported
                    ? 'Ereignis per Spracheingabe einsprechen (de-DE)'
                    : 'Spracheingabe im Browser starten'
                }
                className={`px-4 py-3 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  isListening
                    ? 'bg-[#C2593F] text-[#FCFBF8]'
                    : 'bg-[#FCFBF8] hover:bg-[#EAE4D7] text-[#1A3A34] border border-[#1C1917]/[0.08]'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                    <span>Aufnahme stoppen</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                    <span>Einsprechen</span>
                  </>
                )}
              </button>

              {/* Hauptbutton: „Einsortieren & speichern“ (Tannengrün #1A3A34) */}
              <button
                type="submit"
                disabled={isAnalyzing}
                className="px-5 py-3 rounded-xl bg-[#1A3A34] hover:bg-[#122925] disabled:opacity-60 text-[#FCFBF8] text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" strokeWidth={1.6} />
                    <span>Wird einsortiert …</span>
                  </>
                ) : (
                  <>
                    <span>Einsortieren &amp; speichern</span>
                    <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Schnell-Beispiele zum 1-Klick-Ausprobieren */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[11px] font-medium text-[#57534E] mr-1">
            Beispiel einfügen:
          </span>
          {quickExamples.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isAnalyzing}
              onClick={() => {
                setEventText(sample);
                setErrorMessage(null);
                setUndoFeedback(null);
              }}
              className="px-2.5 py-1 rounded-lg bg-[#F3EFE6]/90 hover:bg-[#EAE4D7] text-[11px] text-[#1C1917] transition-colors cursor-pointer text-left truncate max-w-[260px] sm:max-w-xs"
            >
              „{sample}“
            </button>
          ))}
        </div>
      </form>

      {/* Fehlermeldung */}
      {errorMessage && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-[#FBF3E4] text-xs font-medium text-[#9A5B13] flex items-center gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.6} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Rückgängig-Bestätigung */}
      {undoFeedback && !lastAppliedBatch && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-[#F3EFE6] text-xs font-medium text-[#1C1917] flex items-center justify-between gap-2"
        >
          <span>{undoFeedback}</span>
          <button
            type="button"
            onClick={() => setUndoFeedback(null)}
            className="text-xs font-semibold text-[#1A3A34] hover:underline cursor-pointer"
          >
            Ausblenden
          </button>
        </div>
      )}

      {/* ==================================================================== */}
      {/* GRÜNE BESTÄTIGUNGS-KARTE („Automatisch dokumentiert & einsortiert“) */}
      {/* ==================================================================== */}
      {lastAppliedBatch && (
        <div
          role="region"
          aria-label="Automatisch dokumentiert und einsortiert"
          className="rounded-2xl bg-[#EAF2ED] border border-[#2A5C45]/15 p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#2A5C45]/15">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-xl bg-[#2A5C45] text-[#FCFBF8] inline-flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" strokeWidth={1.8} />
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-[#1C1917]">
                  Automatisch dokumentiert &amp; einsortiert
                </h3>
                <p className="text-xs text-[#2A5C45]">
                  Direkt im aktiven Pflegefall ({profile.displayLabel || profile.name}) gespeichert
                </p>
              </div>
            </div>

            {/* 1-Klick „Rückgängig“-Button */}
            <button
              type="button"
              onClick={handleUndoLastBatch}
              className="self-start sm:self-auto px-3.5 py-2 rounded-xl bg-[#FCFBF8] hover:bg-[#F3EFE6] text-[#1C1917] border border-[#1C1917]/[0.08] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#1A3A34]" strokeWidth={1.6} />
              <span>Rückgängig</span>
            </button>
          </div>

          {/* 1. Eingespeicherte Dokumenten- & Fach-Einträge (5 Fächer) */}
          {lastAppliedBatch.result.documentEntries.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#2A5C45] flex items-center gap-1.5">
                <FolderKanban className="w-3.5 h-3.5" strokeWidth={1.6} />
                <span>Abgelegt in den 5 Dokumenten-Fächern:</span>
              </div>
              <div className="divide-y divide-[#2A5C45]/12 bg-[#FCFBF8]/90 rounded-xl px-4 py-1">
                {lastAppliedBatch.result.documentEntries.map((entry, idx) => {
                  const folderMeta = mapFolderNumberToFolderMeta(entry.folderId);
                  return (
                    <div
                      key={idx}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="px-2 py-0.5 rounded-md bg-[#EAF2ED] text-[#2A5C45] font-semibold">
                            {folderMeta.folderLabel}
                          </span>
                          <span className="font-mono text-[#57534E] tabular-nums">
                            {entry.date}
                          </span>
                        </div>
                        <div className="text-sm font-semibold text-[#1C1917]">
                          {entry.title}
                        </div>
                        <p className="text-xs text-[#57534E]">
                          {entry.summary} ·{' '}
                          <strong className="font-medium text-[#1C1917]">
                            Nächster Schritt:
                          </strong>{' '}
                          {entry.nextStep}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleJumpToFolder(folderMeta.targetFolderKey)}
                        className="self-start sm:self-center shrink-0 px-3 py-1.5 rounded-lg bg-[#F3EFE6] hover:bg-[#EAE4D7] text-xs font-semibold text-[#1A3A34] inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <span>Zu Fach {folderMeta.folderNumber}</span>
                        <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. Eingespeicherte NBA-Alltagsbeispiele (Gutachter-Spickzettel & Pflegetagebuch) */}
          {lastAppliedBatch.result.nbaNotes.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#2A5C45] flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" strokeWidth={1.6} />
                <span>Ergänzt im Gutachter-Spickzettel &amp; 10–14-Tage-Pflegetagebuch:</span>
              </div>
              <div className="divide-y divide-[#2A5C45]/12 bg-[#FCFBF8]/90 rounded-xl px-4 py-1">
                {lastAppliedBatch.result.nbaNotes.map((note, idx) => {
                  const nbaMeta = mapModuleNumberToNbaMeta(note.moduleNumber);
                  return (
                    <div
                      key={idx}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="px-2 py-0.5 rounded-md bg-[#EAF2ED] text-[#2A5C45] font-semibold">
                            {nbaMeta.moduleLabel}
                          </span>
                          <span className="font-mono text-[#57534E] tabular-nums">
                            {note.date}
                          </span>
                          {note.supportType && (
                            <span className="text-[#57534E]">· {note.supportType}</span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-[#1C1917]">
                          {note.example}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0 self-start sm:self-center">
                        <button
                          type="button"
                          onClick={() => onNavigate('interview')}
                          className="px-3 py-1.5 rounded-lg bg-[#F3EFE6] hover:bg-[#EAE4D7] text-xs font-semibold text-[#1A3A34] inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" strokeWidth={1.6} />
                          <span>Zum Spickzettel</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleJumpToFolder('fach_3_medizin_alltagshilfen')}
                          className="px-3 py-1.5 rounded-lg bg-[#F3EFE6] hover:bg-[#EAE4D7] text-xs font-semibold text-[#1A3A34] inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <span>Zum Tagebuch</span>
                          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. Optionaler ruhiger Fall-Hinweis (caseAlert: verschlechterung | bescheid | termin) */}
          {lastAppliedBatch.result.caseAlert && (
            <div className="p-3.5 rounded-xl bg-[#FBF3E4] border border-[#9A5B13]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-[#9A5B13]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.6} />
                <div>
                  <span className="font-semibold block text-[#1C1917]">
                    Hinweis zum Pflegefall (
                    {lastAppliedBatch.result.caseAlert.type === 'verschlechterung'
                      ? 'Veränderter Hilfebedarf'
                      : lastAppliedBatch.result.caseAlert.type === 'bescheid'
                      ? 'Bescheid & Frist prüfen'
                      : 'Termin-Vorbereitung'}
                    ):
                  </span>
                  <span className="text-[#57534E]">
                    {lastAppliedBatch.result.caseAlert.message}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onNavigate(
                    lastAppliedBatch.result.caseAlert?.type === 'verschlechterung'
                      ? 'home_package'
                      : 'interview'
                  )
                }
                className="self-start sm:self-center shrink-0 px-3.5 py-2 rounded-xl bg-[#FCFBF8] hover:bg-[#F3EFE6] text-xs font-semibold text-[#9A5B13] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>
                  {lastAppliedBatch.result.caseAlert.type === 'verschlechterung'
                    ? 'Zuhause-Paket prüfen'
                    : 'Antrag & Fristen prüfen'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
