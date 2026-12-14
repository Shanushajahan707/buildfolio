"use client";

import { useEffect, useRef, useState } from "react";
import { GUIDE_NAME } from "./guide-data";
import type { GuideSuggestion } from "./guide-data";

export interface GuideMessage {
  role: "ultron" | "user";
  text: string;
}

function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function getVoices(): SpeechSynthesisVoice[] {
  if (!canSpeak()) return [];
  return window.speechSynthesis.getVoices();
}

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = getVoices();
  return (
    voices.find((v) => v.lang === "en-US" && v.localService) ??
    voices.find((v) => v.lang.startsWith("en")) ??
    voices[0] ??
    null
  );
}

interface SpeechRecognitionAlternative {
  transcript: string;
}
interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: SpeechRecognitionAlternative;
      length: number;
    };
  };
}
interface SpeechRecognitionErrorEventLike {
  error?: string;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onspeechstart: (() => void) | null;
  onsoundstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onnomatch: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function hasRecognition() {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition);
}

function getRecognition(): SpeechRecognitionLike | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

export function GuidePanel({
  messages,
  suggestions,
  onSend,
  onPickSuggestion,
}: {
  messages: GuideMessage[];
  suggestions: GuideSuggestion[];
  onSend: (text: string) => void;
  onPickSuggestion: (suggestion: GuideSuggestion) => void;
}) {
  const [input, setInput] = useState("");
  const [voiceOn, setVoiceOn] = useState(true);
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [liveText, setLiveText] = useState("");
  const [heardYou, setHeardYou] = useState(false);
  const heardSpeech = useRef(false);
  const stoppedByUser = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const lastSpoken = useRef(0);

  const canSpeakVoice = canSpeak();
  const canListen = hasRecognition();

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, suggestions]);

  // Load voices once (Chrome populates getVoices() asynchronously)
  useEffect(() => {
    if (!canSpeakVoice) return;
    window.speechSynthesis?.getVoices();
    const onVoices = () => window.speechSynthesis?.getVoices();
    window.speechSynthesis?.addEventListener?.("voiceschanged", onVoices);
    return () =>
      window.speechSynthesis?.removeEventListener?.("voiceschanged", onVoices);
  }, [canSpeakVoice]);

  const speak = (text: string) => {
    if (!canSpeakVoice) return;
    window.speechSynthesis.cancel();
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 1.02;
    utterance.pitch = 1.05;
    const voice = pickVoice();
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
  };

  // Speak the latest ULTRON reply (only once per message, only when voice is on)
  useEffect(() => {
    if (!voiceOn) return;
    const last = messages[messages.length - 1];
    if (!last || last.role !== "ultron" || messages.length === lastSpoken.current) return;
    lastSpoken.current = messages.length;
    speak(last.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, voiceOn]);

  const submit = (text?: string) => {
    const value = (text ?? input).trim();
    if (!value) return;
    setInput("");
    onSend(value);
  };

  const stopListening = () => {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    stoppedByUser.current = true;
    setListening(false);
    try {
      recognition?.stop();
    } catch {
      /* already stopped */
    }
  };

  const toggleMic = () => {
    if (listening) {
      stopListening();
      return;
    }
    const recognition = getRecognition();
    if (!recognition) {
      setMicError("Voice input isn't supported in this browser — type instead.");
      return;
    }
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    heardSpeech.current = false;
    stoppedByUser.current = false;
    setLiveText("");
    setHeardYou(false);
    recognition.onstart = () => {
      setListening(true);
      setMicError(null);
    };
    recognition.onsoundstart = () => {
      setMicError(null);
    };
    recognition.onspeechstart = () => {
      heardSpeech.current = true;
      setHeardYou(true);
      setMicError(null);
    };
    recognition.onnomatch = () => {
      setMicError("Heard you but couldn't make out the words — try again or type.");
    };
    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let finalText = "";
      let interim = "";
      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result?.[0]?.transcript ?? "";
        if (!transcript) continue;
        heardSpeech.current = true;
        if (result.isFinal) finalText += transcript;
        else interim += transcript;
      }
      if (finalText.trim()) {
        setLiveText("");
        submit(finalText);
      } else {
        setLiveText(interim);
      }
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      setLiveText("");
      setHeardYou(false);
      if (!stoppedByUser.current && !heardSpeech.current) {
        setMicError("Didn't hear anything — move closer to the mic or type instead.");
      }
      stoppedByUser.current = false;
    };
    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      setListening(false);
      setLiveText("");
      recognitionRef.current = null;
      const code = event?.error ?? "";
      console.warn("[ultron-voice] recognition error:", code, event);
      if (code === "not-allowed" || code === "service-not-allowed") {
        setMicError("Microphone blocked — allow mic access for this site and try again.");
      } else if (code === "network") {
        setMicError("Voice recognition needs a network connection — type instead.");
      } else if (code === "no-speech") {
        setMicError("Didn't hear anything — try again or type.");
      } else if (code !== "aborted") {
        setMicError("Voice input failed — type instead.");
      }
    };
    recognitionRef.current = recognition;
    setMicError(null);
    setListening(true);
    setLiveText("");
    try {
      recognition.start();
    } catch {
      setListening(false);
      setMicError("Voice input failed to start — type instead.");
    }
  };

  return (
    <div className="mt-3 flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        className="max-h-56 space-y-2.5 overflow-y-auto pr-1"
        aria-live="polite"
      >
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-5 ${
                message.role === "user"
                  ? "bg-accent/20 text-foreground"
                  : "border border-primary/30 bg-primary/10 text-foreground"
              }`}
            >
              {message.role === "ultron" ? (
                <span className="mr-1.5 font-mono text-[10px] uppercase tracking-widest text-primary">
                  {GUIDE_NAME}
                </span>
              ) : null}
              {message.text}
            </div>
          </div>
        ))}
      </div>

      {suggestions.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {suggestions.map((suggestion) => (
            <li key={suggestion.id}>
              <button
                type="button"
                onClick={() => onPickSuggestion(suggestion)}
                className="rounded-full border border-border bg-background/70 px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-accent hover:text-accent"
              >
                {suggestion.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <form
        className="mt-3 flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        {canSpeakVoice ? (
          <button
            type="button"
            onClick={() => {
              const next = !voiceOn;
              setVoiceOn(next);
              if (next) {
                speak("Voice guide on. How can I help you explore?");
              } else if (typeof window !== "undefined") {
                window.speechSynthesis?.cancel();
              }
            }}
            className={`rounded-full border px-2.5 py-1.5 text-[11px] transition-colors ${
              voiceOn
                ? "border-primary/50 text-primary"
                : "border-border text-muted hover:text-foreground"
            }`}
            aria-label={voiceOn ? "Mute guide voice" : "Unmute guide voice"}
            title={voiceOn ? "Guide voice on" : "Guide voice off"}
          >
            {voiceOn ? "◉" : "○"}
          </button>
        ) : null}
        {canListen ? (
          <button
            type="button"
            onClick={toggleMic}
            className={`rounded-full border px-2.5 py-1.5 text-[11px] transition-colors ${
              listening
                ? "border-red-400/60 text-red-300"
                : "border-border text-muted hover:text-foreground"
            }`}
            aria-label={listening ? "Stop listening" : "Speak to the guide"}
            title={listening ? "Listening…" : "Speak to the guide"}
          >
            {listening ? "◉" : "🎙"}
          </button>
        ) : null}
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={listening ? "Listening…" : `Ask ${GUIDE_NAME} anything…`}
          className="min-w-0 flex-1 rounded-full border border-border bg-background px-3.5 py-2 text-xs text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className="rounded-full bg-accent px-3.5 py-2 text-[11px] font-semibold text-background transition-opacity disabled:opacity-40"
        >
          Send
        </button>
      </form>
      {listening ? (
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-red-300">
          <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-red-400" />
          Listening
          {liveText
            ? ` — “${liveText}”`
            : heardYou
              ? " — I hear you, keep talking…"
              : " — speak now"}
          …
        </p>
      ) : null}
      {micError ? (
        <p className="mt-2 text-[11px] text-amber-300/90">{micError}</p>
      ) : null}
    </div>
  );
}
