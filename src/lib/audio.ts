import audioManifest from "../../public/audio/manifest.json";
import { withBasePath } from "./basePath";
import {
  isNativeApp,
  speakNativeTts,
  stopNativeTts,
  triggerHapticCelebration,
  triggerHapticSuccess,
  triggerHapticTap,
  triggerHapticWarning,
} from "./native";

const AVAILABLE_AUDIO_HASHES = new Set<string>(audioManifest.hashes || []);

let currentHtmlAudio: HTMLAudioElement | null = null;
let sharedAudioCtx: AudioContext | null = null;

export function stopAllAudio(): void {
  if (currentHtmlAudio) {
    currentHtmlAudio.pause();
    currentHtmlAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speechSynthesis cancel errors
    }
  }
  void stopNativeTts();
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!sharedAudioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx) {
      sharedAudioCtx = new Ctx();
    }
  }
  if (sharedAudioCtx && sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

async function sha256Hex(text: string): Promise<string> {
  const normalized = text.trim().toLowerCase();
  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const bytes = new TextEncoder().encode(normalized);
    const digest = await window.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return "";
}

function speakWithBrowserTts(text: string, slow: boolean): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();

    const preferredVoice =
      voices.find(
        (v) =>
          v.lang === "en-US" &&
          /natural|google|samantha|aria|jenny|guy/i.test(v.name)
      ) ||
      voices.find((v) => v.lang === "en-US") ||
      voices.find(
        (v) =>
          v.lang === "en-GB" && /natural|google|daniel|serena/i.test(v.name)
      ) ||
      voices.find((v) => v.lang.toLowerCase().startsWith("en"));

    if (preferredVoice) {
      utterance.voice = preferredVoice;
      utterance.lang = preferredVoice.lang;
    } else {
      utterance.lang = "en-US";
    }

    utterance.rate = slow ? 0.72 : 0.96;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speechSynthesis errors in headless or restricted browsers
  }
}

/**
 * Plays English phrase audio at normal (1.0x) or slow turtle (0.72x, pitch-preserved) speed.
 * Resolution order:
 * 1. Pre-generated static /public/audio/<sha256>.mp3 (when present in manifest)
 * 2. Native Android/iOS TextToSpeech engine when running inside Capacitor
 * 3. Browser Web Speech API (speechSynthesis) fallback at $0 cost
 */
export async function playEnglishAudio(
  text: string,
  options: { slow?: boolean } = {}
): Promise<void> {
  if (typeof window === "undefined" || !text.trim()) return;
  const slow = Boolean(options.slow);

  stopAllAudio();

  const hash = await sha256Hex(text);
  if (hash && AVAILABLE_AUDIO_HASHES.has(hash)) {
    try {
      const audio = new Audio(withBasePath(`/audio/${hash}.mp3`));
      audio.playbackRate = slow ? 0.72 : 1.0;
      if ("preservesPitch" in audio) {
        audio.preservesPitch = true;
      }
      currentHtmlAudio = audio;
      await audio.play();
      return;
    } catch {
      // Fall through to native TTS / browser speechSynthesis
    }
  }

  if (isNativeApp()) {
    const spokeNatively = await speakNativeTts(text, slow);
    if (spokeNatively) return;
  }

  speakWithBrowserTts(text, slow);
}

/**
 * Synthesized Web Audio API sound effects (zero external binary bloat).
 */
function playTone(
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playTapSfx(enabled = true): void {
  triggerHapticTap();
  if (!enabled) return;
  playTone(520, 0, 0.055, "sine", 0.06);
}

export function playCorrectSfx(enabled = true): void {
  triggerHapticSuccess();
  if (!enabled) return;
  // Bright ascending major chime: E5 -> B5
  playTone(659.25, 0, 0.14, "triangle", 0.14);
  playTone(987.77, 0.09, 0.24, "triangle", 0.16);
}

export function playMistakeSfx(enabled = true): void {
  triggerHapticWarning();
  if (!enabled) return;
  // Soft warm wooden thud: G3 -> E3 (non-harsh)
  playTone(196.0, 0, 0.14, "sine", 0.14);
  playTone(164.81, 0.09, 0.2, "sine", 0.12);
}

export function playFanfareSfx(enabled = true): void {
  triggerHapticCelebration();
  if (!enabled) return;
  // Nightingale celebratory arpeggio: C5 -> E5 -> G5 -> C6
  playTone(523.25, 0, 0.14, "triangle", 0.14);
  playTone(659.25, 0.1, 0.14, "triangle", 0.14);
  playTone(783.99, 0.2, 0.16, "triangle", 0.15);
  playTone(1046.5, 0.31, 0.42, "triangle", 0.18);
}
