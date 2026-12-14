"use client";

import { useEffect, useRef, useState } from "react";
import { GUIDE_NAME } from "./guide-data";
import type { GuideSuggestion } from "./guide-data";

export interface GuideMessage {
  role: "nova" | "user";
  text: string;
}

function speechSupported() {
  return (
    typeof window !== "undefined" &&
    ("speechSynthesis" in window ||
      "SpeechRecognition" in window ||
      "webkitSpeechRecognition" in window)
  );
}

interface SpeechRecognitionAlternative {
  transcript: string;
}
interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative;
}
interface SpeechRecognitionEventLike {
  results: { 0: SpeechRecognitionResult; length: number };
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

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
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const lastSpoken = useRef(0);

  const canSpeak = speechSupported();

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, suggestions]);

  // Speak the latest NOVA reply (only once per message, only when voice is on)
  useEffect(() => {
    if (!voiceOn || !canSpeak || !window.speechSynthesis) return;
    const last = messages[messages.length - 1];
    if (!last || last.role !== "nova" || messages.length === lastSpoken.current) return;
    lastSpoken.current = messages.length;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(last.text);
    utterance.rate = 1.02;
    utterance.pitch = 1.05;
    window.speechSynthesis.speak(utterance);
    return () => window.speechSynthesis?.cancel();
  }, [messages, voiceOn, canSpeak]);

  const submit = (text?: string) => {
    const value = (text ?? input).trim();
    if (!value) return;
    setInput("");
    onSend(value);
  };

  const toggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const recognition = getRecognition();
    if (!recognition) return;
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      if (transcript) submit(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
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
              {message.role === "nova" ? (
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
        {canSpeak ? (
          <button
            type="button"
            onClick={() => {
              const next = !voiceOn;
              setVoiceOn(next);
              if (!next && typeof window !== "undefined") {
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
        {getRecognition() ? (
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
    </div>
  );
}
