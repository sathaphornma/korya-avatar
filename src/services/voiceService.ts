import type { CharacterProfile } from '../types/avatar';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionErrorEventLike {
  error: string;
}
export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function createSpeechRecognition(lang: string): SpeechRecognitionLike | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = lang;
  rec.continuous = false;
  rec.interimResults = true;
  return rec;
}

function pickVoice(lang: string, gender: CharacterProfile['voiceGender']): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const langPrefix = lang.toLowerCase().slice(0, 2);
  const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
  const pool = matching.length ? matching : voices;

  // Prefer natural Google / Neural voices when available
  const preferredKeywords =
    gender === 'male'
      ? ['pattara', 'niwat', 'male', 'google', 'natural']
      : ['premwadee', 'achara', 'kanya', 'female', 'google', 'natural'];

  for (const kw of preferredKeywords) {
    const found = pool.find((v) => v.name.toLowerCase().includes(kw));
    if (found) return found;
  }
  return pool[0] || null;
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakText(options: {
  text: string;
  character: CharacterProfile;
  lang: string;
  rateMultiplier: number;
  onStart?: () => void;
  onEnd?: () => void;
  onEnergy?: (level: number) => void;
}): () => void {
  const { text, character, lang, rateMultiplier, onStart, onEnd, onEnergy } = options;

  let cancelled = false;
  let pulseTimer: number | null = null;
  let fallbackTimer: number | null = null;

  const startEnergyPulse = () => {
    if (!onEnergy) return;
    let tick = 0;
    pulseTimer = window.setInterval(() => {
      if (cancelled) return;
      tick += 1;
      const energy =
        0.38 +
        0.32 * Math.abs(Math.sin(tick * 0.55)) +
        0.24 * Math.abs(Math.sin(tick * 1.13 + 0.7));
      onEnergy(Math.min(1, energy));
    }, 85);
  };

  const cleanup = () => {
    if (pulseTimer !== null) {
      window.clearInterval(pulseTimer);
      pulseTimer = null;
    }
    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    onEnergy?.(0);
  };

  const finish = () => {
    if (cancelled) return;
    cancelled = true;
    cleanup();
    onEnd?.();
  };

  // Detect Thai characters to pick the right speech language automatically
  const hasThai = /[\u0E00-\u0E7F]/.test(text);
  const resolvedLang = hasThai ? 'th-TH' : lang;

  const estimatedDurationMs = Math.max(2400, Math.min(14000, text.length * 78));

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onStart?.();
    startEnergyPulse();
    fallbackTimer = globalThis.setTimeout(finish, estimatedDurationMs) as unknown as number;
    return () => {
      cancelled = true;
      cleanup();
    };
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = resolvedLang;
  utterance.pitch = character.voicePitch;
  utterance.rate = Math.max(0.7, Math.min(1.5, character.voiceRate * rateMultiplier));

  const voice = pickVoice(resolvedLang, character.voiceGender);
  if (voice) utterance.voice = voice;

  let started = false;
  utterance.onstart = () => {
    if (cancelled) return;
    started = true;
    onStart?.();
    startEnergyPulse();
  };
  utterance.onend = () => finish();
  utterance.onerror = () => finish();

  window.speechSynthesis.speak(utterance);

  // Safety guard: in headless/silent browsers where speechSynthesis never fires onstart/onend
  fallbackTimer = window.setTimeout(() => {
    if (!started && !cancelled) {
      onStart?.();
      startEnergyPulse();
      fallbackTimer = window.setTimeout(finish, estimatedDurationMs);
    }
  }, 450);

  return () => {
    cancelled = true;
    cleanup();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };
}
