import React, { useState, useEffect, useRef } from 'react';
import {
  Compass,
  X,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Square,
  ShieldCheck,
  HelpCircle,
  AlertCircle,
  Loader2,
  RotateCcw,
  ExternalLink,
  MessageCircleReply,
} from 'lucide-react';
import {
  CARE_FUND_REGISTRY,
  CareFundId,
  CareProfile,
  UserRole,
} from '../utils/careLogic';
import { buildMilestonePath } from './MilestonePathBar';
import {
  AssistantMessage,
  buildSanitizedAssistantContext,
  formatAnswerForSpeech,
  getFollowUpSuggestedQuestions,
  getMilestoneSuggestedQuestions,
} from '../utils/assistantLogic';
import {
  ClassifiedGeminiUiError,
  classifyGeminiUiError,
  sendCareChatMessage,
} from '../services/geminiService';

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
      isFinal?: boolean;
    };
    length: number;
  };
}

interface SpeechRecognitionErrorEventLike {
  error?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

interface CareAssistantDrawerProps {
  profile: CareProfile;
  role: UserRole;
  isMedicalDeviceZone?: boolean;
  messages?: AssistantMessage[];
  onAppendMessage?: (message: AssistantMessage) => void;
  onClearHistory?: () => void;
  autoReadAloud?: boolean;
  onToggleAutoReadAloud?: (enabled: boolean) => void;
}

export const CareAssistantDrawer: React.FC<CareAssistantDrawerProps> = ({
  profile,
  role,
  isMedicalDeviceZone = false,
  messages: externalMessages,
  onAppendMessage,
  onClearHistory,
  autoReadAloud: externalAutoReadAloud,
  onToggleAutoReadAloud,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [questionInput, setQuestionInput] = useState('');
  const [fallbackMessages, setFallbackMessages] = useState<AssistantMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState<ClassifiedGeminiUiError | null>(null);
  const [lastFailedQuestion, setLastFailedQuestion] = useState<string | null>(null);

  // Web Speech API (Spracheingabe 'de-DE')
  const [speechSupported, setSpeechSupported] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // window.speechSynthesis (Vorlesen & Freihand-Modus 'de-DE')
  const [localAutoReadAloud, setLocalAutoReadAloud] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const messages = externalMessages ?? profile.chatHistory ?? fallbackMessages;
  const autoReadAloud = externalAutoReadAloud ?? localAutoReadAloud;

  const activeFundId: CareFundId = profile.careFundId || profile.kassenId || 'barmer';
  const kassenCfg = CARE_FUND_REGISTRY[activeFundId] || CARE_FUND_REGISTRY.barmer;

  const { steps: allMilestones, currentStep } = buildMilestonePath(profile);
  const sanitizedContext = buildSanitizedAssistantContext(
    profile,
    role,
    currentStep.id,
    currentStep.title,
    allMilestones.map((m) => ({
      id: m.id,
      title: m.title,
      status: m.status,
    }))
  );
  const suggestedQuestions = getMilestoneSuggestedQuestions(currentStep.id, activeFundId);
  const followUpQuestions = getFollowUpSuggestedQuestions();

  useEffect(() => {
    const RecognitionCtor = getSpeechRecognitionConstructor();
    setSpeechSupported(Boolean(RecognitionCtor));
  }, []);

  // STRIKTE KI-FIREWALL: Sobald der Nutzer die Medical-Device-Zone ("Selbstfürsorge") betritt,
  // wird der Gemini-Drawer geschlossen und jede laufende Sprachausgabe gestoppt.
  useEffect(() => {
    if (isMedicalDeviceZone) {
      setIsOpen(false);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setSpeakingMessageId(null);
    }
  }, [isMedicalDeviceZone]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
    setErrorState(null);
    setLastFailedQuestion(null);
  }, [profile.id]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, isLoading, isOpen, errorState]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  if (isMedicalDeviceZone) {
    return null;
  }

  const stopReadingAloud = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
  };

  const speakMessage = (message: AssistantMessage) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechNotice('Dein Browser unterstützt die Vorlese-Funktion (SpeechSynthesis) leider nicht.');
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(formatAnswerForSpeech(message.text));
    utterance.lang = 'de-DE';
    utterance.rate = 0.96;

    utterance.onend = () => {
      setSpeakingMessageId(null);
    };
    utterance.onerror = () => {
      setSpeakingMessageId(null);
    };

    setSpeakingMessageId(message.id);
    window.speechSynthesis.speak(utterance);
  };

  const handleReadAloudToggle = (message: AssistantMessage) => {
    if (speakingMessageId === message.id) {
      stopReadingAloud();
      return;
    }
    speakMessage(message);
  };

  const appendMessageToCase = (msg: AssistantMessage) => {
    if (onAppendMessage) {
      onAppendMessage(msg);
    } else {
      setFallbackMessages((prev) => [...prev, msg]);
    }
  };

  const handleStartNewConversation = () => {
    stopReadingAloud();
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    }
    if (onClearHistory) {
      onClearHistory();
    } else {
      setFallbackMessages([]);
    }
    setQuestionInput('');
    setErrorState(null);
    setLastFailedQuestion(null);
    setSpeechNotice(null);
  };

  const handleToggleSpeechInput = () => {
    setSpeechNotice(null);
    setErrorState(null);

    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setSpeechSupported(false);
      setSpeechNotice(
        'Hinweis: Ihr aktueller Browser unterstützt keine direkte Spracheingabe (Web Speech API). Bitte tippen Sie Ihre Frage unten in das Textfeld ein oder wählen Sie eine der Beispielfragen.'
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

    stopReadingAloud();

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = 'de-DE';
      recognition.interimResults = true;
      recognition.continuous = false;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let transcript = '';
        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i];
          if (item && item[0]) {
            transcript += item[0].transcript;
          }
        }
        if (transcript.trim()) {
          setQuestionInput(transcript.trim());
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setSpeechNotice(
            'Mikrofon-Zugriff wurde blockiert. Bitte erlauben Sie den Mikrofon-Zugriff im Browser oder nutzen Sie die Texteingabe.'
          );
        } else if (event.error !== 'aborted') {
          setSpeechNotice(
            'Spracheingabe konnte nicht abgeschlossen werden. Bitte versuchen Sie es erneut oder tippen Sie Ihre Frage ein.'
          );
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setSpeechNotice(
        'Spracheingabe konnte in diesem Browser-Kontext nicht gestartet werden. Bitte nutzen Sie die Texteingabe.'
      );
    }
  };

  const submitQuestion = async (
    rawQuestion: string,
    options?: { isRetry?: boolean }
  ) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed || isLoading) return;

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
    }

    stopReadingAloud();
    setErrorState(null);
    setSpeechNotice(null);

    const lastMsg = messages.length > 0 ? messages[messages.length - 1] : null;
    const isAlreadyLastUserBubble =
      Boolean(options?.isRetry) &&
      lastMsg?.sender === 'user' &&
      lastMsg.text.trim() === trimmed;

    if (!isAlreadyLastUserBubble) {
      const userMsg: AssistantMessage = {
        id: `user_${Date.now()}`,
        sender: 'user',
        text: trimmed,
        createdAtIso: new Date().toISOString(),
      };
      appendMessageToCase(userMsg);
    }

    setQuestionInput('');
    setIsLoading(true);

    try {
      const data = await sendCareChatMessage({
        question: trimmed,
        profile,
        role,
        isMedicalDeviceZone,
        history: messages.slice(-6),
        currentMilestoneId: currentStep.id,
        currentMilestoneTitle: currentStep.title,
        allMilestones: allMilestones.map((m) => ({
          id: m.id,
          title: m.title,
          status: m.status,
        })),
        contextOverride: sanitizedContext,
      });

      const assistantMsg: AssistantMessage = {
        id: `assistant_${Date.now()}`,
        sender: 'assistant',
        text: data.answer,
        createdAtIso: new Date().toISOString(),
        sources: Array.isArray(data.sources) ? data.sources : [],
      };

      setLastFailedQuestion(null);
      appendMessageToCase(assistantMsg);

      if (autoReadAloud) {
        speakMessage(assistantMsg);
      }
    } catch (err: unknown) {
      setLastFailedQuestion(trimmed);
      setErrorState(classifyGeminiUiError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const renderFormattedAnswer = (text: string) => {
    const lines = text.split('\n');
    return (
      <div className="space-y-3 text-sm sm:text-base text-[#1C1917] leading-relaxed">
        {lines.map((line, index) => {
          const trimmed = line.trim();
          if (!trimmed) return null;

          const isSectionHeading =
            trimmed.startsWith('**Direkte Antwort') ||
            trimmed.startsWith('**Bezogen auf deinen aktuellen Stand') ||
            trimmed.startsWith('**Konkreter nächster Schritt') ||
            trimmed.startsWith('1) **Direkte Antwort') ||
            trimmed.startsWith('2) **Bezogen auf deinen aktuellen Stand') ||
            trimmed.startsWith('3) **Konkreter nächster Schritt') ||
            trimmed.startsWith('**Kurzantwort') ||
            trimmed.startsWith('**Für deine Situation') ||
            trimmed.startsWith('**Nächster Schritt & Grundlage');

          const cleanedLine = trimmed.replace(/\*\*(.*?)\*\*/g, '$1');

          if (isSectionHeading) {
            const colonIdx = cleanedLine.indexOf(':');
            if (colonIdx !== -1) {
              const headingPart = cleanedLine.slice(0, colonIdx + 1);
              const bodyPart = cleanedLine.slice(colonIdx + 1).trim();
              return (
                <div
                  key={index}
                  className="pt-3 first:pt-0 border-t first:border-t-0 border-[#1C1917]/[0.06]"
                >
                  <div className="font-semibold text-[#1A3A34] text-sm sm:text-base">
                    {headingPart}
                  </div>
                  {bodyPart && <p className="mt-1 text-[#1C1917]">{bodyPart}</p>}
                </div>
              );
            }
            return (
              <div
                key={index}
                className="pt-3 first:pt-0 border-t first:border-t-0 border-[#1C1917]/[0.06] font-semibold text-[#1A3A34] text-sm sm:text-base"
              >
                {cleanedLine}
              </div>
            );
          }

          return <p key={index}>{cleanedLine}</p>;
        })}
      </div>
    );
  };

  const lastMessageIsAssistant =
    messages.length > 0 && messages[messages.length - 1].sender === 'assistant';

  return (
    <>
      {/* HARMONISCH ABGERUNDETER SCHWEBENDER BUTTON (rounded-full, weicher Schatten) IN TANNENGRÜN (#1A3A34) */}
      <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40 print:hidden">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Persönliche Rückfrage öffnen"
          className="inline-flex items-center gap-2.5 px-5 py-3 rounded-full bg-[#1A3A34] hover:bg-[#122925] text-[#FCFBF8] font-medium text-sm sm:text-base shadow-[0_4px_18px_rgba(26,58,52,0.18)] transition-all cursor-pointer"
        >
          <Compass className="w-4 h-4 shrink-0" strokeWidth={1.6} />
          <span>Persönliche Rückfrage</span>
        </button>
      </div>

      {/* SLIDE-OVER-DRAWER (DESKTOP RECHTS) / BOTTOM-SHEET (MOBILE UNTEN) */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1C1917]/35 backdrop-blur-[2px] flex justify-end items-end md:items-stretch print:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="care-assistant-title"
        >
          <div
            className="fixed inset-0"
            onClick={() => {
              stopReadingAloud();
              setIsOpen(false);
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full md:w-[540px] md:max-w-full max-h-[92vh] md:max-h-none md:h-full bg-[#F3EFE6] border-t md:border-t-0 md:border-l border-[#1C1917]/[0.07] rounded-t-2xl md:rounded-none flex flex-col overflow-hidden shadow-[0_2px_24px_rgba(28,25,23,0.08)]">
            {/* 1. KOPFZEILE (Vollständig lesbarer Titel ohne Truncation + kompakte Aktions-Buttons) */}
            <header className="bg-[#EAE4D7]/85 border-b border-[#1C1917]/[0.07] px-4 sm:px-5 py-4 space-y-3 shrink-0">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#FCFBF8] border border-[#1C1917]/[0.07] flex items-center justify-center text-[#1A3A34] shrink-0 mt-0.5">
                    <Compass className="w-4 h-4" strokeWidth={1.6} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2
                      id="care-assistant-title"
                      className="font-display text-base sm:text-lg font-medium text-[#1C1917] tracking-[-0.02em] leading-snug"
                    >
                      Persönliche Rückfrage
                    </h2>
                    <p className="text-xs text-[#57534E] leading-snug break-words mt-0.5">
                      Fall: {profile.displayLabel || profile.name} · SGB XI · {kassenCfg.assessorBody}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleStartNewConversation}
                    title="Gesprächsverlauf für diesen Fall zurücksetzen"
                    aria-label="Neues Gespräch starten"
                    className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#FCFBF8] hover:bg-[#FCFBF8]/80 border border-[#1C1917]/[0.07] text-xs font-medium text-[#1C1917] cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#1A3A34] shrink-0" strokeWidth={1.6} />
                    <span>Neu</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      stopReadingAloud();
                      setIsOpen(false);
                    }}
                    aria-label="Schließen"
                    title="Schließen"
                    className="p-2 rounded-xl bg-[#FCFBF8] hover:bg-[#FCFBF8]/80 border border-[#1C1917]/[0.07] text-[#1C1917] inline-flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <X className="w-4 h-4" strokeWidth={1.8} />
                  </button>
                </div>
              </div>

              {/* KOMPAKTES KASSEN-BADGE MIT KLEINEM LOGO-ICON */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold"
                  style={{
                    backgroundColor: kassenCfg.brandSoftBg,
                    color: kassenCfg.brandTextColor,
                  }}
                >
                  <kassenCfg.BrandLogo compact={true} className="h-4 w-4" />
                  <span>Antworten zugeschnitten auf: {kassenCfg.shortName}</span>
                </div>
                <span className="text-[11px] text-[#57534E]">
                  Gutachter: {kassenCfg.assessorBody}
                </span>
              </div>

              {/* FREIHAND-UMSCHALTER: "ANTWORTEN AUTOMATISCH VORLESEN" + STOPP-BUTTON */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#1C1917]/[0.06]">
                <button
                  type="button"
                  onClick={() => {
                    const next = !autoReadAloud;
                    if (onToggleAutoReadAloud) {
                      onToggleAutoReadAloud(next);
                    } else {
                      setLocalAutoReadAloud(next);
                    }
                    if (!next) {
                      stopReadingAloud();
                    }
                  }}
                  aria-pressed={autoReadAloud}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    autoReadAloud
                      ? 'bg-[#EAF2ED] text-[#2A5C45]'
                      : 'bg-[#FCFBF8] hover:bg-[#FCFBF8]/80 border border-[#1C1917]/[0.07] text-[#1C1917]'
                  }`}
                >
                  {autoReadAloud ? (
                    <Volume2 className="w-4 h-4 text-[#2A5C45] shrink-0" strokeWidth={1.6} />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#57534E] shrink-0" strokeWidth={1.6} />
                  )}
                  <span>
                    Antworten automatisch vorlesen: <strong>{autoReadAloud ? 'An' : 'Aus'}</strong>
                  </span>
                </button>

                {speakingMessageId && (
                  <button
                    type="button"
                    onClick={stopReadingAloud}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FBF3E4] text-xs font-medium text-[#9A5B13] cursor-pointer"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" strokeWidth={1.6} />
                    <span>Stopp</span>
                  </button>
                )}
              </div>
            </header>

            {/* 2. TRANSPARENTER DATENSCHUTZ- & KONTEXT-HINWEIS */}
            <div className="bg-[#EAF2ED]/80 border-b border-[#1C1917]/[0.06] px-5 py-3 space-y-1 text-xs text-[#1C1917] shrink-0">
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#2A5C45] shrink-0 mt-0.5" strokeWidth={1.6} />
                <p className="font-medium text-[#1C1917]">
                  Deine Angaben aus der App werden ohne Namen genutzt, um dir genau passende Antworten zu geben.
                </p>
              </div>
              <p className="text-[11px] text-[#57534E] pl-6">
                Aktiver Fall ({kassenCfg.shortName}): {sanitizedContext.roleLabel} · {sanitizedContext.currentCareGradeLabel} (Check:{' '}
                <span className="font-mono tabular-nums">{sanitizedContext.weightedNbaPoints}</span> Pkt.) · {sanitizedContext.currentMilestoneTitle}
              </p>
            </div>

            {/* 3. SCROLLBARER CHAT-VERLAUF & BEISPIELFRAGEN */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* 3 KLICKBARE, ZUM AKTUELLEN MEILENSTEIN PASSENDE BEISPIEL-FRAGEN */}
              <section
                aria-label="Passende Beispielfragen zum aktuellen Meilenstein"
                className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-4 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-3"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1A3A34]">
                  <HelpCircle className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                  <span>Beispielfragen zu {sanitizedContext.currentMilestoneTitle}</span>
                </div>
                <div className="flex flex-col gap-2">
                  {suggestedQuestions.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={isLoading}
                      onClick={() => submitQuestion(q)}
                      className="w-full text-left px-4 py-2.5 rounded-xl bg-[#F3EFE6]/80 hover:bg-[#EAE4D7] text-xs sm:text-sm font-medium text-[#1C1917] transition-colors flex items-center justify-between gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <span>„{q}“</span>
                      <span className="text-xs font-medium text-[#1A3A34] shrink-0">Fragen →</span>
                    </button>
                  ))}
                </div>
              </section>

              {messages.length === 0 && !isLoading && (
                <div className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-5 text-xs sm:text-sm text-[#57534E] leading-relaxed">
                  Stellen Sie Ihre Frage schriftlich oder per Knopfdruck auf{' '}
                  <strong className="text-[#1C1917]">„Sprechen“</strong>. Sie können jederzeit
                  natürliche Rückfragen stellen (z. B.{' '}
                  <strong className="text-[#1C1917]">„Erklär das einfacher“</strong> oder{' '}
                  <strong className="text-[#1C1917]">„Was muss ich jetzt als Erstes tun?“</strong>).
                </div>
              )}

              {messages.map((msg) => {
                if (msg.sender === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[88%] bg-[#1A3A34] text-[#FCFBF8] rounded-2xl px-4 py-3 text-sm sm:text-base font-medium">
                        {msg.text}
                      </div>
                    </div>
                  );
                }

                const isSpeakingThis = speakingMessageId === msg.id;
                const hasSources = Array.isArray(msg.sources) && msg.sources.length > 0;

                return (
                  <article
                    key={msg.id}
                    aria-label="Antwort des Pflege-Assistenten"
                    className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-5 space-y-4 shadow-[0_2px_14px_rgba(28,25,23,0.04)]"
                  >
                    {renderFormattedAnswer(msg.text)}

                    {/* OFFIZIELLE QUELLEN (GOOGLE SEARCH GROUNDING CHIPS) */}
                    {hasSources && (
                      <div className="pt-3 border-t border-[#1C1917]/[0.06] space-y-2">
                        <div className="text-xs font-medium text-[#57534E]">
                          Offizielle Quellen:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.sources!.map((src) => (
                            <a
                              key={src.uri}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3EFE6] hover:bg-[#EAE4D7] text-xs font-medium text-[#1A3A34] transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
                              <span className="truncate max-w-[230px]">{src.title}</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* VORLESEN-BUTTON & § 7a SGB XI HINWEIS */}
                    <div className="pt-3 border-t border-[#1C1917]/[0.06] flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleReadAloudToggle(msg)}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                          isSpeakingThis
                            ? 'bg-[#FBF3E4] text-[#9A5B13]'
                            : 'bg-[#F3EFE6] hover:bg-[#EAE4D7] text-[#1A3A34]'
                        }`}
                      >
                        {isSpeakingThis ? (
                          <>
                            <Square className="w-3.5 h-3.5 fill-current" strokeWidth={1.6} />
                            <span>Vorlesen stoppen</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-4 h-4" strokeWidth={1.6} />
                            <span>Antwort vorlesen</span>
                          </>
                        )}
                      </button>

                      <span className="text-[11px] text-[#57534E]">
                        Orientierung · {kassenCfg.counselingLabel}
                      </span>
                    </div>
                  </article>
                );
              })}

              {/* MULTI-TURN RÜCKFRAGEN-VORSCHLÄGE NACH EINER ANTWORT */}
              {lastMessageIsAssistant && !isLoading && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#57534E]">
                    <MessageCircleReply className="w-3.5 h-3.5 text-[#1A3A34]" strokeWidth={1.6} />
                    <span>Direkt nachfragen im selben Gespräch:</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {followUpQuestions.map((fq) => (
                      <button
                        key={fq}
                        type="button"
                        onClick={() => submitQuestion(fq)}
                        className="px-4 py-2 rounded-full bg-[#FCFBF8] hover:bg-[#EAE4D7] border border-[#1C1917]/[0.07] text-xs font-medium text-[#1A3A34] transition-colors cursor-pointer"
                      >
                        „{fq}“
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {isLoading && (
                <div
                  role="status"
                  className="bg-[#FCFBF8] border border-[#1C1917]/[0.07] rounded-2xl p-4 flex items-center gap-3 text-sm font-medium text-[#1A3A34]"
                >
                  <Loader2 className="w-5 h-5 animate-spin shrink-0" strokeWidth={1.6} />
                  <span>
                    Offizielle Regelungen werden geprüft &amp; auf deinen aktuellen Stand ({sanitizedContext.currentCareGradeLabel}) abgestimmt…
                  </span>
                </div>
              )}

              {errorState && (
                <div
                  role="alert"
                  data-testid="assistant-error-card"
                  className="bg-[#FCFBF8] border border-[#C2593F]/35 rounded-2xl p-5 shadow-[0_2px_14px_rgba(28,25,23,0.04)] space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-xl bg-[#FBF3E4] text-[#C2593F] flex items-center justify-center shrink-0 mt-0.5">
                      <AlertCircle className="w-4 h-4" strokeWidth={1.7} />
                    </div>
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <h3 className="font-display text-base sm:text-lg font-medium text-[#1C1917] tracking-[-0.01em]">
                        {errorState.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                        {errorState.message}
                      </p>
                    </div>
                  </div>

                  {lastFailedQuestion && (
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => submitQuestion(lastFailedQuestion, { isRetry: true })}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C2593F] hover:bg-[#A84A32] disabled:opacity-50 text-[#FCFBF8] text-xs sm:text-sm font-medium cursor-pointer transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.7} />
                        <span>Frage erneut senden</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* 4. EINGABEBEREICH UNTEN (SPRACHEINGABE + TEXTFELD + SENDEN) */}
            <footer className="bg-[#EAE4D7]/85 border-t border-[#1C1917]/[0.07] p-4 space-y-3 shrink-0">
              {isListening && (
                <div
                  role="status"
                  aria-live="polite"
                  className="bg-[#EAF2ED] rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-medium text-[#2A5C45]"
                >
                  <span className="inline-flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2A5C45] animate-pulse" />
                    <span>Ich höre zu – sprich einfach los…</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleToggleSpeechInput}
                    className="px-3.5 py-1.5 rounded-xl bg-[#FCFBF8] text-xs font-medium text-[#2A5C45] cursor-pointer"
                  >
                    Fertig
                  </button>
                </div>
              )}

              {(!speechSupported || speechNotice) && (
                <div
                  role="status"
                  className="bg-[#FBF3E4] rounded-xl px-4 py-2.5 flex items-start gap-2 text-xs text-[#9A5B13]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.6} />
                  <span>
                    {speechNotice ||
                      'Ihr Browser unterstützt leider keine direkte Spracheingabe (Web Speech API). Bitte nutzen Sie die schriftliche Eingabe.'}
                  </span>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitQuestion(questionInput);
                }}
                className="space-y-2.5"
              >
                <label htmlFor="care-assistant-input" className="sr-only">
                  Ihre Frage oder Rückfrage an den Pflege-Assistenten
                </label>
                <textarea
                  id="care-assistant-input"
                  rows={2}
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      submitQuestion(questionInput);
                    }
                  }}
                  placeholder="Frage oder Rückfrage eingeben (z. B. „Erklär das einfacher“)…"
                  className="w-full rounded-xl border border-[#1C1917]/[0.08] bg-[#FCFBF8] px-4 py-3 text-sm sm:text-base text-[#1C1917] focus:border-[#1A3A34] focus:outline-none resize-none"
                />

                <div className="flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={handleToggleSpeechInput}
                    aria-pressed={isListening}
                    className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-medium text-sm border transition-colors cursor-pointer ${
                      isListening
                        ? 'bg-[#EAF2ED] border-[#2A5C45]/30 text-[#2A5C45]'
                        : 'bg-[#FCFBF8] hover:bg-[#FCFBF8]/80 border-[#1C1917]/[0.07] text-[#1C1917]'
                    }`}
                  >
                    {isListening ? (
                      <>
                        <MicOff className="w-4 h-4 text-[#2A5C45]" strokeWidth={1.6} />
                        <span>Aufnahme stoppen</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-4 h-4 text-[#1A3A34]" strokeWidth={1.6} />
                        <span>Sprechen</span>
                      </>
                    )}
                  </button>

                  <button
                    type="submit"
                    disabled={!questionInput.trim() || isLoading}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#1A3A34] hover:bg-[#122925] disabled:opacity-50 text-[#FCFBF8] font-medium text-sm sm:text-base transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4" strokeWidth={1.6} />
                    <span>Senden</span>
                  </button>
                </div>
              </form>
            </footer>
          </div>
        </div>
      )}
    </>
  );
};
