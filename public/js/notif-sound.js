const SOUND_STORAGE_KEY = 'nyt.notifSound';

let audioCtx = null;
let lastChimeAt = 0;

export function isNotifSoundEnabled() {
  try {
    return localStorage.getItem(SOUND_STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function toggleNotifSound() {
  const next = !isNotifSoundEnabled();
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, next ? 'on' : 'off');
  } catch {}
  if (next) {
    unlockAudioContext();
  }
  return next;
}

function getAudioContext() {
  if (audioCtx) return audioCtx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try {
    audioCtx = new Ctx();
  } catch {
    return null;
  }
  return audioCtx;
}

function unlockAudioContext() {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

document.addEventListener('pointerdown', unlockAudioContext, { passive: true });
document.addEventListener('keydown', unlockAudioContext, { passive: true });

function scheduleTone(ctx, freq, startOffsetSec, durationSec, peakGain) {
  const start = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

export function playNotificationChime({ urgent = false } = {}) {
  if (!isNotifSoundEnabled()) return;
  const nowMs = Date.now();
  if (nowMs - lastChimeAt < 500) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const run = () => {
    if (ctx.state !== 'running') return;
    lastChimeAt = Date.now();
    if (urgent) {
      scheduleTone(ctx, 659.25, 0, 0.16, 0.12);
      scheduleTone(ctx, 880, 0.11, 0.18, 0.13);
      scheduleTone(ctx, 1046.5, 0.23, 0.24, 0.11);
    } else {
      scheduleTone(ctx, 587.33, 0, 0.15, 0.1);
      scheduleTone(ctx, 880, 0.11, 0.22, 0.11);
    }
  };

  if (ctx.state === 'suspended') {
    ctx.resume().then(run).catch(() => {});
  } else {
    run();
  }
}
