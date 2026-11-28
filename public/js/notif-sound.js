const SOUND_STORAGE_KEY = 'nyt.notifSound';

let audioCtx = null;
let audioUnlocked = false;
let lastChimeAt = 0;
let fallbackAudioUrl = '';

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

function getFallbackChimeUrl() {
  if (fallbackAudioUrl) return fallbackAudioUrl;
  try {
    const sampleRate = 22050;
    const durationSec = 0.42;
    const numSamples = Math.floor(sampleRate * durationSec);
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i += 1) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    for (let i = 0; i < numSamples; i += 1) {
      const t = i / sampleRate;
      let sample = 0;
      if (t < 0.2) {
        const env = Math.exp(-t * 14) * Math.min(1, t / 0.01);
        sample += (0.65 * Math.sin(2 * Math.PI * 587.33 * t) + 0.35 * Math.sin(2 * Math.PI * 1174.66 * t)) * env;
      }
      if (t >= 0.1) {
        const t2 = t - 0.1;
        const env2 = Math.exp(-t2 * 9.5) * Math.min(1, t2 / 0.01);
        sample += (0.65 * Math.sin(2 * Math.PI * 880 * t2) + 0.35 * Math.sin(2 * Math.PI * 1760 * t2)) * env2;
      }
      const clamped = Math.max(-1, Math.min(1, sample * 0.45));
      view.setInt16(44 + i * 2, clamped * 32767, true);
    }

    fallbackAudioUrl = URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
    return fallbackAudioUrl;
  } catch {
    return '';
  }
}

function playWavFallback() {
  const url = getFallbackChimeUrl();
  if (!url) return;
  try {
    const audio = new Audio(url);
    audio.volume = 0.7;
    audio.play().catch(() => {});
  } catch {}
}

function unlockAudioContext() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const prime = () => {
    if (audioUnlocked) return;
    audioUnlocked = true;
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {}
  };

  if (ctx.state === 'suspended') {
    ctx.resume().then(prime).catch(() => {});
  } else if (ctx.state === 'running') {
    prime();
  }
}

document.addEventListener('pointerdown', unlockAudioContext, { passive: true });
document.addEventListener('keydown', unlockAudioContext, { passive: true });
document.addEventListener('touchstart', unlockAudioContext, { passive: true });

function scheduleChimeNote(ctx, freq, startOffsetSec, durationSec, peakGain) {
  const start = ctx.currentTime + startOffsetSec;
  const fundamental = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();

  fundamental.type = 'triangle';
  fundamental.frequency.setValueAtTime(freq, start);

  harmonic.type = 'sine';
  harmonic.frequency.setValueAtTime(freq * 2, start);

  const harmonicGain = ctx.createGain();
  harmonicGain.gain.setValueAtTime(0.32, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  fundamental.connect(gain);
  harmonic.connect(harmonicGain);
  harmonicGain.connect(gain);
  gain.connect(ctx.destination);

  fundamental.start(start);
  harmonic.start(start);
  fundamental.stop(start + durationSec + 0.02);
  harmonic.stop(start + durationSec + 0.02);
}

export function playNotificationChime({ urgent = false } = {}) {
  if (!isNotifSoundEnabled()) return;
  const nowMs = Date.now();
  if (nowMs - lastChimeAt < 700) return;

  const ctx = getAudioContext();
  if (!ctx) {
    lastChimeAt = nowMs;
    playWavFallback();
    return;
  }

  const runWebAudio = () => {
    if (ctx.state !== 'running') {
      lastChimeAt = Date.now();
      playWavFallback();
      return;
    }
    lastChimeAt = Date.now();
    if (urgent) {
      scheduleChimeNote(ctx, 659.25, 0, 0.24, 0.28);
      scheduleChimeNote(ctx, 880, 0.11, 0.28, 0.32);
      scheduleChimeNote(ctx, 1046.5, 0.22, 0.38, 0.28);
    } else {
      scheduleChimeNote(ctx, 587.33, 0, 0.24, 0.28);
      scheduleChimeNote(ctx, 880, 0.11, 0.38, 0.32);
    }
  };

  if (ctx.state === 'suspended') {
    ctx.resume().then(runWebAudio).catch(() => {
      lastChimeAt = Date.now();
      playWavFallback();
    });
  } else {
    runWebAudio();
  }
}
