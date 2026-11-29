import { MOOD_STORAGE_KEY, MOOD_THEMES } from './constants.js';

const root = document.documentElement;
const switchButtons = document.querySelectorAll('[data-mood-switch]');
const mascotStickerBtn = document.getElementById('mascotStickerBtn');
const mascotBubble = document.getElementById('mascotBubble');
const mascotBubbleText = document.getElementById('mascotBubbleText');
const mascotCloseBtn = document.getElementById('mascotCloseBtn');
const mascotMouth = document.getElementById('mascotMouth');

let currentMood = 'calm';
let quoteIndex = 0;

function syncMoodInputs(mood) {
  document.querySelectorAll('input[name="mood"], input[name="aiMood"]').forEach((input) => {
    input.checked = input.value === mood;
  });
  switchButtons.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.moodSwitch === mood);
  });
}

function updateMascot(mood, { pop = false, nextQuote = false, showBubble = false } = {}) {
  const theme = MOOD_THEMES[mood] || MOOD_THEMES.calm;
  if (nextQuote) {
    quoteIndex = (quoteIndex + 1) % theme.quotes.length;
  } else {
    quoteIndex = 0;
  }

  if (mascotBubbleText) {
    mascotBubbleText.textContent = theme.quotes[quoteIndex];
  } else if (mascotBubble) {
    mascotBubble.textContent = theme.quotes[quoteIndex];
  }
  if (showBubble && mascotBubble) {
    mascotBubble.classList.remove('hidden', 'is-entering');
    void mascotBubble.offsetWidth;
    mascotBubble.classList.add('is-entering');
  }
  if (mascotMouth && theme.mouthPath) {
    mascotMouth.setAttribute('d', theme.mouthPath);
  }
  if (pop && mascotStickerBtn) {
    mascotStickerBtn.classList.remove('is-pop');
    void mascotStickerBtn.offsetWidth;
    mascotStickerBtn.classList.add('is-pop');
  }
}

export function applyMoodTheme(mood, { persist = true, notify = true } = {}) {
  const validMood = MOOD_THEMES[mood] ? mood : 'calm';
  currentMood = validMood;
  root.dataset.mood = validMood;

  if (persist) {
    try {
      localStorage.setItem(MOOD_STORAGE_KEY, validMood);
    } catch {}
  }

  syncMoodInputs(validMood);
  updateMascot(validMood, { pop: notify, showBubble: false });

  if (notify) {
    window.dispatchEvent(new CustomEvent('nyt:moodchange', { detail: { mood: validMood } }));
  }
}

switchButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    applyMoodTheme(btn.dataset.moodSwitch || 'calm');
  });
});

document.addEventListener('change', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  if (target.name === 'mood' || target.name === 'aiMood') {
    applyMoodTheme(target.value);
  }
});

mascotCloseBtn?.addEventListener('click', (event) => {
  event.stopPropagation();
  mascotBubble?.classList.add('hidden');
});

mascotStickerBtn?.addEventListener('click', () => {
  updateMascot(currentMood, { pop: true, nextQuote: true, showBubble: true });
});

let savedMood = 'calm';
try {
  savedMood = localStorage.getItem(MOOD_STORAGE_KEY) || 'calm';
} catch {}
applyMoodTheme(savedMood, { persist: false, notify: false });
