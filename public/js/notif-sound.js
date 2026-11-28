const SOUND_STORAGE_KEY = 'nyt.notifSound';

let audioCtx = null;
let rawWavPromise = null;
let decodedBuffer = null;
let lastChimeAt = 0;
let activeToastTimer = null;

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

function ensureAudioContext() {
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

function fetchRawWav() {
  if (!rawWavPromise && typeof fetch === 'function') {
    rawWavPromise = fetch('/audio/notify.wav?v=20261128')
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .catch(() => null);
  }
  return rawWavPromise;
}

function loadDecodedBuffer(ctx) {
  if (!ctx || decodedBuffer) return Promise.resolve(decodedBuffer);
  return fetchRawWav()
    .then((arr) => {
      if (!arr || !ctx || typeof ctx.decodeAudioData !== 'function') return null;
      return ctx.decodeAudioData(arr.slice(0));
    })
    .then((buf) => {
      if (buf) decodedBuffer = buf;
      return decodedBuffer;
    })
    .catch(() => null);
}

function unlockAudio() {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  loadDecodedBuffer(ctx);
}

document.addEventListener('pointerdown', unlockAudio, { passive: true });
document.addEventListener('keydown', unlockAudio, { passive: true });
document.addEventListener('touchstart', unlockAudio, { passive: true });
document.addEventListener('click', unlockAudio, { passive: true });

function scheduleBellNote(ctx, freq, startOffsetSec, durationSec, peakGain) {
  const start = ctx.currentTime + startOffsetSec;
  const fundamental = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const harmonicGain = ctx.createGain();
  const gain = ctx.createGain();

  fundamental.type = 'sine';
  fundamental.frequency.setValueAtTime(freq, start);

  harmonic.type = 'triangle';
  harmonic.frequency.setValueAtTime(freq * 2, start);
  harmonicGain.gain.setValueAtTime(0.32, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + 0.01);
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

function playSynthChime(ctx, urgent) {
  if (!ctx || ctx.state !== 'running') return false;
  if (urgent) {
    scheduleBellNote(ctx, 880, 0, 0.28, 0.42);
    scheduleBellNote(ctx, 1174.66, 0.1, 0.3, 0.44);
    scheduleBellNote(ctx, 1567.98, 0.2, 0.44, 0.42);
  } else {
    scheduleBellNote(ctx, 880, 0, 0.3, 0.42);
    scheduleBellNote(ctx, 1318.51, 0.11, 0.46, 0.44);
  }
  return true;
}

function playBufferChime(ctx) {
  if (!ctx || ctx.state !== 'running' || !decodedBuffer) return false;
  try {
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = 1.0;
    src.buffer = decodedBuffer;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(0);
    return true;
  } catch {
    return false;
  }
}

function promptAutoplayUnlock() {
  showMessageToast(
    '🔇 Trình duyệt đang chặn âm báo',
    'Bấm vào thông báo này để bật chuông ngay',
    {
      onClick: () => testNotificationChime(),
      durationMs: 8000
    }
  );
}

function playHtmlAudioFallback() {
  if (typeof Audio === 'undefined') {
    promptAutoplayUnlock();
    return;
  }
  try {
    const audio = new Audio('/audio/notify.wav?v=20261128');
    audio.volume = 1.0;
    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => promptAutoplayUnlock());
    }
  } catch {
    promptAutoplayUnlock();
  }
}

export function playNotificationChime({ urgent = false, force = false } = {}) {
  if (!force && !isNotifSoundEnabled()) return false;
  const nowMs = Date.now();
  if (!force && nowMs - lastChimeAt < 500) return false;
  lastChimeAt = nowMs;

  const ctx = ensureAudioContext();
  if (ctx) {
    if (ctx.state === 'running') {
      if (!urgent && playBufferChime(ctx)) return true;
      if (playSynthChime(ctx, urgent)) return true;
    }

    if (ctx.state === 'suspended') {
      ctx.resume()
        .then(() => {
          if (ctx.state === 'running') {
            if (!urgent && playBufferChime(ctx)) return;
            if (playSynthChime(ctx, urgent)) return;
          }
          playHtmlAudioFallback();
        })
        .catch(() => {
          playHtmlAudioFallback();
        });
      return true;
    }
  }

  playHtmlAudioFallback();
  return true;
}

export function testNotificationChime() {
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, 'on');
  } catch {}
  const ctx = ensureAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  if (ctx) {
    loadDecodedBuffer(ctx);
  }
  playNotificationChime({ force: true });
  showMessageToast('🔔 Đã bật âm báo tin nhắn', 'Âm thanh sẽ tự reo khi có tin mới.');
}

export function showMessageToast(title, subtitle = '', { onClick = null, durationMs = 3800 } = {}) {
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
  toast.classList.toggle('is-actionable', typeof onClick === 'function');
  toast.onclick = null;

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

  if (typeof onClick === 'function') {
    toast.onclick = () => {
      clearTimeout(activeToastTimer);
      toast.classList.remove('is-visible', 'is-actionable');
      toast.classList.add('hidden');
      onClick();
    };
  }

  toast.classList.remove('hidden');
  toast.classList.add('is-visible');

  clearTimeout(activeToastTimer);
  activeToastTimer = setTimeout(() => {
    toast.classList.remove('is-visible', 'is-actionable');
    toast.classList.add('hidden');
  }, durationMs);
}
