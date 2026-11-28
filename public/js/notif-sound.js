const SOUND_STORAGE_KEY = 'nyt.notifSound';

let audioCtx = null;
let audioUnlocked = false;
let lastChimeAt = 0;
let activeToastTimer = null;

const chimeAudio = typeof Audio !== 'undefined' ? new Audio('/audio/notify.wav') : null;
if (chimeAudio) {
  chimeAudio.preload = 'auto';
}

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
    unlockAudio();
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

function unlockAudio() {
  if (chimeAudio && !audioUnlocked) {
    try {
      chimeAudio.muted = true;
      const p = chimeAudio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          chimeAudio.pause();
          chimeAudio.currentTime = 0;
          chimeAudio.muted = false;
          audioUnlocked = true;
        }).catch(() => {
          chimeAudio.muted = false;
        });
      }
    } catch {
      chimeAudio.muted = false;
    }
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  const prime = () => {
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

document.addEventListener('pointerdown', unlockAudio, { passive: true });
document.addEventListener('keydown', unlockAudio, { passive: true });
document.addEventListener('touchstart', unlockAudio, { passive: true });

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

function playWebAudioFallback(urgent) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const run = () => {
    if (ctx.state !== 'running') return;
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
    ctx.resume().then(run).catch(() => {});
  } else {
    run();
  }
}

export function playNotificationChime({ urgent = false, force = false } = {}) {
  if (!force && !isNotifSoundEnabled()) return;
  const nowMs = Date.now();
  if (!force && nowMs - lastChimeAt < 600) return;
  lastChimeAt = nowMs;

  if (chimeAudio) {
    try {
      chimeAudio.muted = false;
      chimeAudio.volume = urgent ? 1.0 : 0.85;
      chimeAudio.currentTime = 0;
      const playPromise = chimeAudio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => playWebAudioFallback(urgent));
      }
      return;
    } catch {}
  }

  playWebAudioFallback(urgent);
}

export function showMessageToast(title, subtitle = '') {
  if (!document.body || !title) return;
  let toast = document.getElementById('nytLiveToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'nytLiveToast';
    toast.className = 'nyt-toast hidden';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.append(toast);
  }

  toast.innerHTML = '';
  const icon = document.createElement('span');
  icon.className = 'nyt-toast-dot';
  icon.setAttribute('aria-hidden', 'true');

  const body = document.createElement('div');
  body.className = 'nyt-toast-body';
  const strong = document.createElement('strong');
  strong.textContent = title;
  body.append(strong);
  if (subtitle) {
    const small = document.createElement('small');
    small.textContent = subtitle;
    body.append(small);
  }

  toast.append(icon, body);
  toast.classList.remove('hidden');
  toast.classList.add('is-visible');

  clearTimeout(activeToastTimer);
  activeToastTimer = setTimeout(() => {
    toast.classList.remove('is-visible');
    toast.classList.add('hidden');
  }, 3500);
}
