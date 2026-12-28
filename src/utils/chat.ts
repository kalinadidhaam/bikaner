import type { ChatSettings } from '../types';

export const DEFAULT_CHAT_SETTINGS: ChatSettings = {
  enabled: true,
  isOnline: true,
  welcomeMessageHi:
    'नमस्कार! 🙏\nश्री काली नदी धाम बीकानेर में आपका स्वागत है।\nहम आपकी किस प्रकार सहायता कर सकते हैं?',
  welcomeMessageEn:
    'Namaskar! 🙏\nWelcome to Kali Nadi Dhaam Bikaner.\nHow may we assist you today?',
  offlineMessageHi:
    'अभी हमारी सहायता टीम ऑफलाइन है। आप अपना संदेश भेज सकते हैं। हमारी टीम ऑनलाइन आने पर आपको जवाब देगी।',
  offlineMessageEn:
    'Our support team is currently offline. Please leave your message and we will reply as soon as we are online.',
  soundEnabled: true,
};

const VISITOR_CHAT_STORAGE_KEY = 'knd_live_chat_session_v1';

export interface StoredChatSession {
  docId: string;
  chatId: string;
  visitorName: string;
  visitorMobile: string;
  subject?: string;
}

export function generateChatCredentials(): { chatId: string; docId: string } {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let shortCode = '';
  const randomBytes = new Uint8Array(16);
  crypto.getRandomValues(randomBytes);
  for (let i = 0; i < 6; i++) {
    shortCode += chars[randomBytes[i] % chars.length];
  }
  const hexBytes = new Uint8Array(16);
  crypto.getRandomValues(hexBytes);
  const token = Array.from(hexBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const chatId = `CHAT-${year}-${shortCode}`;
  return {
    chatId,
    docId: `${chatId}_${token}`,
  };
}

export function loadStoredChatSession(): StoredChatSession | null {
  try {
    const raw = localStorage.getItem(VISITOR_CHAT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredChatSession;
    if (
      parsed &&
      typeof parsed.docId === 'string' &&
      /^CHAT-\d{4}-[A-Z0-9]{6}_[a-f0-9]{24,40}$/.test(parsed.docId)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStoredChatSession(session: StoredChatSession): void {
  try {
    localStorage.setItem(VISITOR_CHAT_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
}

export function clearStoredChatSession(): void {
  try {
    localStorage.removeItem(VISITOR_CHAT_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function formatChatTime(ts: unknown): string {
  if (!ts) return '';
  let date: Date | null = null;
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toDate' in ts &&
    typeof (ts as { toDate: () => Date }).toDate === 'function'
  ) {
    date = (ts as { toDate: () => Date }).toDate();
  } else if (ts instanceof Date) {
    date = ts;
  } else if (typeof ts === 'string' || typeof ts === 'number') {
    const d = new Date(ts);
    if (!Number.isNaN(d.getTime())) date = d;
  }
  if (!date) return '';
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatChatListTime(ts: unknown): string {
  if (!ts) return '';
  let date: Date | null = null;
  if (
    typeof ts === 'object' &&
    ts !== null &&
    'toDate' in ts &&
    typeof (ts as { toDate: () => Date }).toDate === 'function'
  ) {
    date = (ts as { toDate: () => Date }).toDate();
  } else if (ts instanceof Date) {
    date = ts;
  }
  if (!date) return '';
  const now = new Date();
  const sameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
  if (sameDay) {
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  }
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

let audioCtx: AudioContext | null = null;

/**
 * Plays a soft, pleasant notification chime via Web Audio API.
 * Zero external audio assets or paid services required.
 */
export function playNotificationChime(): void {
  try {
    const AudioContextCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return;
    if (!audioCtx) {
      audioCtx = new AudioContextCtor();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.36);
  } catch {
    // Ignore audio autoplay restrictions gracefully
  }
}
