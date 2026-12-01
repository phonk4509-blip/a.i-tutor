"use client";

export interface WebSpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string };
    };
  };
}

type SpeechRecognitionCtor = new () => WebSpeechRecognition;

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function createSpeechRecognition(): WebSpeechRecognition | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = "en-US";
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  return rec;
}

export function speakText(
  text: string,
  callbacks: {
    muted?: boolean;
    onStart?: () => void;
    onBoundary?: () => void;
    onEnd?: () => void;
  } = {},
): () => void {
  if (
    callbacks.muted ||
    typeof window === "undefined" ||
    !("speechSynthesis" in window) ||
    !text.trim()
  ) {
    callbacks.onStart?.();
    const fallbackMs = Math.min(4500, Math.max(1400, text.length * 42));
    const timer = window.setTimeout(() => {
      callbacks.onEnd?.();
    }, fallbackMs);
    return () => window.clearTimeout(timer);
  }

  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.02;
    utter.pitch = 1.04;
    utter.volume = 1;

    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(
      v =>
        v.lang.startsWith("en") &&
        (v.name.includes("Natural") ||
          v.name.includes("Google") ||
          v.name.includes("Aria") ||
          v.name.includes("Jenny")),
    );
    if (preferred) utter.voice = preferred;

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      callbacks.onEnd?.();
    };

    utter.onstart = () => callbacks.onStart?.();
    utter.onboundary = () => callbacks.onBoundary?.();
    utter.onend = finish;
    utter.onerror = finish;

    window.speechSynthesis.speak(utter);
    return () => {
      finished = true;
      window.speechSynthesis.cancel();
    };
  } catch {
    callbacks.onEnd?.();
    return () => {};
  }
}

export function stopSpeaking(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}
