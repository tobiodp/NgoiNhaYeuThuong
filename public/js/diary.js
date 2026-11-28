import {
  API_ENDPOINTS,
  GUEST_DIARY_STORAGE_KEY,
  MOOD_LABELS,
  MOOD_THEMES
} from './constants.js';
import { apiRequest, ensureCsrf } from './api.js';
import { saveAnonCode } from './anon-inbox.js';

const workspace = document.getElementById('diaryWorkspace');
const isStudent = workspace?.dataset.isStudent === 'true';

const notebookCard = document.getElementById('notebookCard');
const diaryForm = document.getElementById('diaryForm');
const diaryFormHeading = document.getElementById('diaryFormHeading');
const diaryDateInput = document.getElementById('diaryDate');
const diaryTitleInput = document.getElementById('diaryTitle');
const diaryBodyInput = document.getElementById('diaryBody');
const diaryGratitudeInput = document.getElementById('diaryGratitude');
const diaryCharCount = document.getElementById('diaryCharCount');
const diaryStatus = document.getElementById('diaryStatus');
const diarySaveBtn = document.getElementById('diarySaveBtn');
const diaryResetBtn = document.getElementById('diaryResetBtn');
const diaryInspireBtn = document.getElementById('diaryInspireBtn');
const diaryPromptSpan = document.getElementById('diaryPromptSpan');
const stickerShelf = document.getElementById('stickerShelf');
const diarySparkles = document.getElementById('diarySparkles');
const diaryMamReply = document.getElementById('diaryMamReply');
const diaryMamText = document.getElementById('diaryMamText');

const diaryTotalCount = document.getElementById('diaryTotalCount');
const diaryStreakCount = document.getElementById('diaryStreakCount');
const diaryMonthLabel = document.getElementById('diaryMonthLabel');
const diaryCalendarGrid = document.getElementById('diaryCalendarGrid');
const diaryEntryList = document.getElementById('diaryEntryList');
const diarySearchInput = document.getElementById('diarySearchInput');
const diaryMoodFilter = document.getElementById('diaryMoodFilter');
const guestDiaryClearBtn = document.getElementById('guestDiaryClearBtn');

const shareModal = document.getElementById('diaryShareModal');
const shareForm = document.getElementById('diaryShareForm');
const closeShareModalBtn = document.getElementById('closeShareModalBtn');
const cancelShareModalBtn = document.getElementById('cancelShareModalBtn');
const diaryShareStatus = document.getElementById('diaryShareStatus');

let entries = [];
let editingId = null;
let selectedStickers = [];
let shareTargetEntryId = null;
let promptIndex = 0;

function todayDateStr() {
  return new Date().toISOString().slice(0, 10);
}

function readGuestEntries() {
  try {
    const raw = window.localStorage.getItem(GUEST_DIARY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGuestEntries(list) {
  try {
    window.localStorage.setItem(GUEST_DIARY_STORAGE_KEY, JSON.stringify(list));
  } catch { }
}

function computeStreak(list) {
  if (!list.length) return 0;
  const dateSet = new Set(list.map((e) => e.entryDate));
  const cursor = new Date(`${todayDateStr()}T00:00:00Z`);
  if (!dateSet.has(todayDateStr())) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  let streak = 0;
  while (dateSet.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

function updateCharCounter() {
  if (!diaryCharCount || !diaryBodyInput) return;
  const max = Number(diaryBodyInput.getAttribute('maxlength') || 5000);
  diaryCharCount.textContent = `${diaryBodyInput.value.length} / ${max.toLocaleString('vi-VN')}`;
}

function renderStickerSelection() {
  if (!stickerShelf) return;
  stickerShelf.querySelectorAll('.sticker-btn').forEach((btn) => {
    const active = selectedStickers.includes(btn.dataset.sticker);
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function triggerSparkleBurst() {
  if (!diarySparkles) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const symbols = selectedStickers.length ? selectedStickers : ['✨', '🌱', '💚', '🌸'];
  for (let i = 0; i < 12; i += 1) {
    const span = document.createElement('span');
    span.className = 'diary-particle';
    span.textContent = symbols[i % symbols.length];
    span.style.left = `${8 + Math.random() * 82}%`;
    span.style.animationDelay = `${(Math.random() * 0.35).toFixed(2)}s`;
    diarySparkles.append(span);
    window.setTimeout(() => span.remove(), 1700);
  }
}

function showMamWhisper(mood) {
  if (!diaryMamReply || !diaryMamText) return;
  const theme = MOOD_THEMES[mood] || MOOD_THEMES.calm;
  const quotes = theme.quotes || [];
  const chosen = quotes[Math.floor(Math.random() * quotes.length)] || 'Bé Mầm cảm ơn em đã dành thời gian lắng nghe chính mình hôm nay 🌱';
  diaryMamText.textContent = `Bé Mầm nhắn em: "${chosen}"`;
  diaryMamReply.classList.remove('hidden');
}

function renderCalendar() {
  if (!diaryCalendarGrid || !diaryMonthLabel) return;
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  diaryMonthLabel.textContent = `Tháng ${month + 1}/${year}`;

  const entryByDate = new Map();
  for (const item of entries) {
    if (!entryByDate.has(item.entryDate)) {
      entryByDate.set(item.entryDate, item);
    }
  }

  diaryCalendarGrid.innerHTML = '';
  const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  for (const wd of weekdays) {
    const label = document.createElement('div');
    label.className = 'cal-day-header';
    label.textContent = wd;
    diaryCalendarGrid.append(label);
  }

  const firstDay = new Date(year, month, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  for (let i = 0; i < offset; i += 1) {
    const empty = document.createElement('div');
    empty.className = 'cal-cell is-empty';
    diaryCalendarGrid.append(empty);
  }

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = todayDateStr();

  for (let day = 1; day <= daysInMonth; day += 1) {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const iso = `${year}-${mm}-${dd}`;
    const entry = entryByDate.get(iso);

    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'cal-cell';
    if (iso === todayStr) cell.classList.add('is-today');

    if (entry) {
      cell.classList.add('has-entry');
      const icon = (MOOD_THEMES[entry.mood] && MOOD_THEMES[entry.mood].icon) || '📝';
      cell.textContent = icon;
      cell.title = `${iso}: ${entry.title}`;
      cell.addEventListener('click', () => loadEntryIntoEditor(entry));
    } else {
      cell.textContent = String(day);
      cell.disabled = true;
    }
    diaryCalendarGrid.append(cell);
  }
}

function formatEntryDateVi(isoDate) {
  const [y, m, d] = String(isoDate || '').split('-');
  return y && m && d ? `${d}/${m}/${y}` : String(isoDate || '');
}

function createCardIconBtn(iconId, text, className) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = className;

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'ic ic-xs');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#${iconId}`);
  svg.append(use);

  const label = document.createElement('span');
  label.textContent = text;
  btn.append(svg, label);
  return btn;
}

function renderEntries() {
  if (!diaryEntryList) return;
  const query = (diarySearchInput?.value || '').trim().toLowerCase();
  const moodFilter = diaryMoodFilter?.value || 'all';

  const filtered = entries.filter((entry) => {
    if (moodFilter !== 'all' && entry.mood !== moodFilter) return false;
    if (!query) return true;
    return (
      entry.title.toLowerCase().includes(query) ||
      entry.body.toLowerCase().includes(query) ||
      (entry.gratitude || '').toLowerCase().includes(query)
    );
  });

  if (diaryTotalCount) diaryTotalCount.textContent = String(entries.length);
  if (diaryStreakCount) diaryStreakCount.textContent = String(computeStreak(entries));
  renderCalendar();

  diaryEntryList.innerHTML = '';
  if (!filtered.length) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = entries.length
      ? 'Không có trang nhật ký nào khớp bộ lọc.'
      : 'Cuốn sổ chưa có trang nào. Em hãy viết những dòng đầu tiên cho mình nhé 🌱';
    diaryEntryList.append(empty);
    return;
  }

  for (const entry of filtered) {
    const card = document.createElement('article');
    card.className = 'diary-entry-card';

    const metaRow = document.createElement('div');
    metaRow.className = 'diary-entry-meta';

    const dateLine = document.createElement('span');
    dateLine.className = 'diary-entry-date';
    dateLine.textContent = formatEntryDateVi(entry.entryDate);

    const moodBadge = document.createElement('span');
    moodBadge.className = 'badge diary-mood-badge';
    moodBadge.textContent = MOOD_LABELS[entry.mood] || entry.mood;

    metaRow.append(dateLine, moodBadge);

    const titleRow = document.createElement('div');
    titleRow.className = 'diary-entry-title-row';

    const titleEl = document.createElement('strong');
    titleEl.className = 'diary-entry-title';
    titleEl.textContent = entry.title;
    titleRow.append(titleEl);

    if (Array.isArray(entry.stickers) && entry.stickers.length) {
      const stickerSpan = document.createElement('span');
      stickerSpan.className = 'diary-entry-stickers';
      stickerSpan.textContent = entry.stickers.join(' ');
      titleRow.append(stickerSpan);
    }

    const excerpt = document.createElement('p');
    excerpt.className = 'diary-entry-excerpt';
    excerpt.textContent = entry.body;

    const actions = document.createElement('div');
    actions.className = 'diary-entry-actions';

    const editBtn = createCardIconBtn('ic-feather', 'Đọc / Sửa', 'btn-secondary btn-xs');
    editBtn.addEventListener('click', () => loadEntryIntoEditor(entry));

    const shareBtn = createCardIconBtn('ic-mail', 'Gửi', 'btn-secondary btn-xs');
    shareBtn.title = 'Chia sẻ trang này cho Thầy/Cô';
    shareBtn.addEventListener('click', () => openShareModal(entry));

    const delBtn = createCardIconBtn('ic-trash', 'Xóa', 'btn-danger btn-xs');
    delBtn.addEventListener('click', () => removeEntry(entry.id));

    actions.append(editBtn, shareBtn, delBtn);
    card.append(metaRow, titleRow, excerpt, actions);
    diaryEntryList.append(card);
  }
}

function loadEntryIntoEditor(entry) {
  editingId = entry.id;
  if (diaryFormHeading) diaryFormHeading.textContent = `📖 Đang xem/sửa trang ngày ${entry.entryDate}`;
  if (diarySaveBtn) diarySaveBtn.textContent = '💾 Cập nhật trang này';
  diaryResetBtn?.classList.remove('hidden');

  if (diaryDateInput) diaryDateInput.value = entry.entryDate;
  if (diaryTitleInput) diaryTitleInput.value = entry.title;
  if (diaryBodyInput) diaryBodyInput.value = entry.body;
  if (diaryGratitudeInput) diaryGratitudeInput.value = entry.gratitude || '';

  const paperInput = diaryForm.querySelector(`input[name="paperTheme"][value="${entry.paperTheme || 'cream'}"]`);
  if (paperInput) {
    paperInput.checked = true;
    notebookCard?.setAttribute('data-paper', paperInput.value);
  }

  const moodInput = diaryForm.querySelector(`input[name="mood"][value="${entry.mood || 'calm'}"]`);
  if (moodInput) moodInput.checked = true;

  selectedStickers = Array.isArray(entry.stickers) ? [...entry.stickers] : [];
  renderStickerSelection();
  updateCharCounter();
  notebookCard?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetEditor() {
  editingId = null;
  if (diaryFormHeading) diaryFormHeading.textContent = '✍️ Viết trang mới';
  if (diarySaveBtn) diarySaveBtn.textContent = '💾 Lưu trang nhật ký';
  diaryResetBtn?.classList.add('hidden');
  diaryForm?.reset();
  if (diaryDateInput) diaryDateInput.value = todayDateStr();
  notebookCard?.setAttribute('data-paper', 'cream');
  selectedStickers = [];
  renderStickerSelection();
  updateCharCounter();
}

async function fetchEntries() {
  if (isStudent) {
    try {
      const data = await apiRequest(API_ENDPOINTS.STUDENT_DIARY);
      entries = data.entries || [];
    } catch (err) {
      diaryStatus.className = 'error';
      diaryStatus.textContent = err.message;
      entries = [];
    }
  } else {
    entries = readGuestEntries();
  }
  renderEntries();
}

async function removeEntry(id) {
  if (!window.confirm('Em chắc chắn muốn xóa trang nhật ký này?')) return;
  if (isStudent) {
    await apiRequest(`${API_ENDPOINTS.STUDENT_DIARY}/${encodeURIComponent(id)}`, { method: 'DELETE' });
    entries = entries.filter((e) => e.id !== id);
  } else {
    entries = entries.filter((e) => e.id !== id);
    writeGuestEntries(entries);
  }
  if (editingId === id) resetEditor();
  renderEntries();
}

function openShareModal(entry) {
  shareTargetEntryId = entry.id;
  if (diaryShareStatus) {
    diaryShareStatus.textContent = '';
    diaryShareStatus.className = '';
  }
  shareModal?.classList.remove('hidden');
}

function closeShareModal() {
  shareTargetEntryId = null;
  shareModal?.classList.add('hidden');
}

if (diaryDateInput) {
  diaryDateInput.value = todayDateStr();
}

diaryForm?.addEventListener('change', (event) => {
  if (event.target.name === 'paperTheme' && notebookCard) {
    notebookCard.setAttribute('data-paper', event.target.value);
  }
});

stickerShelf?.addEventListener('click', (event) => {
  const btn = event.target.closest('.sticker-btn');
  if (!btn) return;
  const sticker = btn.dataset.sticker;
  if (selectedStickers.includes(sticker)) {
    selectedStickers = selectedStickers.filter((s) => s !== sticker);
  } else if (selectedStickers.length < 5) {
    selectedStickers.push(sticker);
  }
  renderStickerSelection();
});

diaryInspireBtn?.addEventListener('click', () => {
  try {
    const prompts = JSON.parse(diaryInspireBtn.dataset.prompts || '[]');
    if (prompts.length && diaryPromptSpan) {
      promptIndex = (promptIndex + 1) % prompts.length;
      diaryPromptSpan.textContent = prompts[promptIndex];
    }
  } catch { }
});

diaryBodyInput?.addEventListener('input', updateCharCounter);
diaryResetBtn?.addEventListener('click', resetEditor);
diarySearchInput?.addEventListener('input', renderEntries);
diaryMoodFilter?.addEventListener('change', renderEntries);

guestDiaryClearBtn?.addEventListener('click', () => {
  if (!window.confirm('Xóa toàn bộ nhật ký lưu tạm trên trình duyệt máy này?')) return;
  window.localStorage.removeItem(GUEST_DIARY_STORAGE_KEY);
  entries = [];
  resetEditor();
  renderEntries();
});

diaryForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const fd = new FormData(diaryForm);
  const entryDate = String(fd.get('entryDate') || todayDateStr());
  const rawTitle = String(fd.get('title') || '').trim();
  const [y, m, d] = entryDate.split('-');
  const resolvedTitle = rawTitle || (y && m && d ? `Nhật ký ngày ${d}/${m}/${y}` : `Nhật ký ngày ${entryDate}`);

  const payload = {
    entryDate,
    paperTheme: fd.get('paperTheme') || 'cream',
    mood: fd.get('mood') || 'calm',
    stickers: selectedStickers,
    title: resolvedTitle,
    body: fd.get('body'),
    gratitude: fd.get('gratitude') || ''
  };

  diaryStatus.className = 'muted';
  diaryStatus.textContent = 'Đang cất giữ trang nhật ký...';

  try {
    if (isStudent) {
      const url = editingId
        ? `${API_ENDPOINTS.STUDENT_DIARY}/${encodeURIComponent(editingId)}`
        : API_ENDPOINTS.STUDENT_DIARY;
      const res = await apiRequest(url, {
        method: editingId ? 'PATCH' : 'POST',
        body: JSON.stringify(payload)
      });
      const saved = res.entry;
      entries = editingId
        ? entries.map((e) => (e.id === saved.id ? saved : e))
        : [saved, ...entries];
    } else {
      const saved = {
        ...payload,
        id: editingId || `local-${Date.now()}`,
        createdAt: new Date().toISOString()
      };
      entries = editingId
        ? entries.map((e) => (e.id === saved.id ? saved : e))
        : [saved, ...entries];
      writeGuestEntries(entries);
    }

    diaryStatus.className = 'success';
    diaryStatus.textContent = isStudent
      ? 'Đã mã hóa và lưu trang nhật ký an toàn!'
      : 'Đã lưu trang nhật ký trên thiết bị này!';
    triggerSparkleBurst();
    showMamWhisper(payload.mood);
    resetEditor();
    renderEntries();
  } catch (err) {
    diaryStatus.className = 'error';
    diaryStatus.textContent = err.message;
  }
});

closeShareModalBtn?.addEventListener('click', closeShareModal);
cancelShareModalBtn?.addEventListener('click', closeShareModal);

shareForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const target = entries.find((e) => e.id === shareTargetEntryId);
  if (!target) return;

  const fd = new FormData(shareForm);
  const category = fd.get('category') || 'Cảm xúc cá nhân';
  const isAnonymous = Boolean(fd.get('isAnonymous'));

  diaryShareStatus.className = 'muted';
  diaryShareStatus.textContent = 'Đang gửi chia sẻ...';

  try {
    let res;
    if (isStudent && !String(target.id).startsWith('local-')) {
      res = await apiRequest(`${API_ENDPOINTS.STUDENT_DIARY}/${encodeURIComponent(target.id)}/share`, {
        method: 'POST',
        body: JSON.stringify({ category, isAnonymous })
      });
    } else {
      const combined = [
        `[Chia sẻ từ Nhật ký ngày ${target.entryDate}]`,
        `Tiêu đề: ${target.title}`,
        '',
        target.body,
        target.gratitude ? `\nĐiều nhỏ làm em biết ơn: ${target.gratitude}` : ''
      ].join('\n');
      res = await apiRequest(API_ENDPOINTS.PUBLIC_LETTERS, {
        method: 'POST',
        body: JSON.stringify({
          category,
          message: combined,
          mood: target.mood,
          supportNeed: 'advice',
          isAnonymous: true
        })
      });
    }

    if (res.secretCode) saveAnonCode(res.secretCode);
    diaryShareStatus.className = 'success';
    diaryShareStatus.textContent = 'Đã gửi trích đoạn tới Thầy/Cô. Em có thể xem phản hồi ở Hộp thư!';
  } catch (err) {
    diaryShareStatus.className = 'error';
    diaryShareStatus.textContent = err.message;
  }
});

ensureCsrf();
updateCharCounter();
fetchEntries();
