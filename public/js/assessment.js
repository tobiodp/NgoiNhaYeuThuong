import { API_ENDPOINTS, GUEST_ASSESSMENT_STORAGE_KEY } from './constants.js';
import { apiRequest, ensureCsrf } from './api.js';
import { saveAnonCode } from './anon-inbox.js';

const workspace = document.getElementById('assessmentWorkspace');
const isStudent = workspace?.dataset.isStudent === 'true';
let activeTestId = workspace?.dataset.initialTest || 'phq9';

const tabsWrap = document.getElementById('testSelectorTabs');
const testActiveTitle = document.getElementById('testActiveTitle');
const testTimeframeText = document.getElementById('testTimeframeText');
const testProgressText = document.getElementById('testProgressText');
const testProgressFill = document.getElementById('testProgressFill');
const assessmentForm = document.getElementById('assessmentForm');

const resultCard = document.getElementById('assessmentResultCard');
const resultTotalScore = document.getElementById('resultTotalScore');
const resultMaxScore = document.getElementById('resultMaxScore');
const resultLevelBadge = document.getElementById('resultLevelBadge');
const resultHeading = document.getElementById('resultHeading');
const resultSummaryText = document.getElementById('resultSummaryText');
const dassBreakdownBox = document.getElementById('dassBreakdownBox');
const resultCrisisAlert = document.getElementById('resultCrisisAlert');
const resultAdviceList = document.getElementById('resultAdviceList');
const toggleShareResultBtn = document.getElementById('toggleShareResultBtn');
const retakeTestBtn = document.getElementById('retakeTestBtn');
const shareResultPanel = document.getElementById('shareResultPanel');
const shareResultForm = document.getElementById('shareResultForm');
const shareResultStatus = document.getElementById('shareResultStatus');
const historyListEl = document.getElementById('assessmentHistoryList');
const clearGuestHistoryBtn = document.getElementById('clearGuestHistoryBtn');

let catalog = null;
let lastSubmission = null;
let lastAnswers = [];

function readGuestHistory() {
  try {
    const raw = window.localStorage.getItem(GUEST_ASSESSMENT_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveGuestHistoryItem(item) {
  const list = readGuestHistory();
  list.unshift({
    testId: item.testId,
    code: item.code,
    title: item.title,
    totalScore: item.totalScore,
    maxScore: item.maxScore,
    levelLabel: item.levelLabel,
    color: item.color,
    createdAt: item.createdAt
  });
  try {
    window.localStorage.setItem(GUEST_ASSESSMENT_STORAGE_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {}
}

function updateProgress() {
  if (!catalog || !assessmentForm) return;
  const tool = catalog.tools[activeTestId];
  if (!tool) return;
  const answered = assessmentForm.querySelectorAll('input[type="radio"]:checked').length;
  const pct = Math.round((answered / tool.questionCount) * 100);
  if (testProgressText) testProgressText.textContent = `${answered} / ${tool.questionCount} câu`;
  if (testProgressFill) testProgressFill.style.width = `${pct}%`;
}

function renderActiveTest() {
  if (!catalog || !assessmentForm) return;
  const tool = catalog.tools[activeTestId];
  if (!tool) return;

  tabsWrap?.querySelectorAll('.test-tab-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.testId === activeTestId);
  });

  if (testActiveTitle) testActiveTitle.textContent = tool.title;
  if (testTimeframeText) testTimeframeText.textContent = tool.timeframe;

  assessmentForm.innerHTML = '';
  resultCard?.classList.add('hidden');
  shareResultPanel?.classList.add('hidden');

  tool.questions.forEach((questionText, qIdx) => {
    const card = document.createElement('div');
    card.className = 'question-card';
    if (tool.selfHarmItemIndex === qIdx) {
      card.classList.add('is-crisis-item');
    }

    const qTitle = document.createElement('div');
    qTitle.className = 'question-title';
    qTitle.textContent = `Câu ${qIdx + 1}: ${questionText}`;

    const grid = document.createElement('div');
    grid.className = 'gform-options';

    tool.options.forEach((opt) => {
      const label = document.createElement('label');
      label.className = 'gform-option';

      const input = document.createElement('input');
      input.type = 'radio';
      input.name = `q_${qIdx}`;
      input.value = String(opt.value);
      input.required = true;
      input.addEventListener('change', () => {
        card.classList.add('is-answered');
        updateProgress();
      });

      const dot = document.createElement('span');
      dot.className = 'gform-radio';
      dot.setAttribute('aria-hidden', 'true');

      const textSpan = document.createElement('span');
      textSpan.className = 'gform-label';
      textSpan.textContent = opt.label;

      label.append(input, dot, textSpan);
      grid.append(label);
    });

    card.append(qTitle, grid);
    assessmentForm.append(card);
  });

  const bar = document.createElement('div');
  bar.className = 'assessment-submit-bar';

  const hint = document.createElement('span');
  hint.className = 'muted';
  hint.id = 'assessmentFormHint';
  hint.textContent = 'Hãy chọn đủ tất cả câu hỏi để xem phân tích chi tiết.';

  const submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.textContent = `📊 Xem kết quả ${tool.code}`;

  bar.append(hint, submitBtn);
  assessmentForm.append(bar);
  updateProgress();
}

function animateScoreCounter(targetVal) {
  if (!resultTotalScore) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    resultTotalScore.textContent = String(targetVal);
    return;
  }
  const start = performance.now();
  const duration = 500;
  function tick(now) {
    const progress = Math.min(1, (now - start) / duration);
    resultTotalScore.textContent = String(Math.round(targetVal * progress));
    if (progress < 1) window.requestAnimationFrame(tick);
  }
  window.requestAnimationFrame(tick);
}

function renderResult(result) {
  if (!resultCard) return;
  animateScoreCounter(result.totalScore);
  if (resultMaxScore) resultMaxScore.textContent = `/ ${result.maxScore}`;

  if (resultLevelBadge) {
    resultLevelBadge.textContent = result.levelLabel;
    resultLevelBadge.className = `level-pill is-${result.color || 'green'}`;
  }
  if (resultHeading) resultHeading.textContent = `Kết quả tham khảo — ${result.code}`;
  if (resultSummaryText) resultSummaryText.textContent = result.summary;

  if (dassBreakdownBox) {
    if (Array.isArray(result.subscales) && result.subscales.length) {
      dassBreakdownBox.innerHTML = '';
      for (const sub of result.subscales) {
        const box = document.createElement('div');
        box.className = 'dass-sub-card';

        const top = document.createElement('div');
        top.className = 'field-head';
        const title = document.createElement('strong');
        title.textContent = sub.label;
        const scoreBadge = document.createElement('span');
        scoreBadge.className = `level-pill is-${sub.color}`;
        scoreBadge.textContent = `${sub.score}/${sub.maxScore} · ${sub.levelLabel}`;
        top.append(title, scoreBadge);

        const track = document.createElement('div');
        track.className = 'dass-bar-track';
        const fill = document.createElement('div');
        fill.className = `dass-bar-fill is-${sub.color}`;
        fill.style.width = `${Math.min(100, Math.round((sub.score / sub.maxScore) * 100))}%`;
        track.append(fill);

        box.append(top, track);
        dassBreakdownBox.append(box);
      }
      dassBreakdownBox.classList.remove('hidden');
    } else {
      dassBreakdownBox.classList.add('hidden');
    }
  }

  resultCrisisAlert?.classList.toggle('hidden', !result.needsSupportBanner);

  if (resultAdviceList) {
    resultAdviceList.innerHTML = '';
    for (const tip of result.advice || []) {
      const li = document.createElement('li');
      li.textContent = tip;
      resultAdviceList.append(li);
    }
  }

  resultCard.classList.remove('hidden');
  resultCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function loadHistory() {
  if (!historyListEl) return;
  let items = [];
  if (isStudent) {
    try {
      const res = await apiRequest(API_ENDPOINTS.STUDENT_ASSESSMENTS);
      items = res.results || [];
    } catch {
      items = [];
    }
  } else {
    items = readGuestHistory();
  }

  historyListEl.innerHTML = '';
  if (!items.length) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'Chưa có lịch sử làm bài tự kiểm tra nào.';
    historyListEl.append(empty);
    return;
  }

  for (const item of items) {
    const row = document.createElement('div');
    row.className = 'letter-item';

    const left = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = `${item.code}: ${item.totalScore}/${item.maxScore} điểm`;
    const meta = document.createElement('small');
    meta.textContent = new Date(item.createdAt).toLocaleString('vi-VN');
    left.append(title, meta);

    const badge = document.createElement('span');
    badge.className = `level-pill is-${item.color || 'green'}`;
    badge.textContent = item.levelLabel;

    row.append(left, badge);
    historyListEl.append(row);
  }
}

tabsWrap?.addEventListener('click', (event) => {
  const btn = event.target.closest('.test-tab-btn');
  if (!btn) return;
  activeTestId = btn.dataset.testId;
  renderActiveTest();
});

assessmentForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!catalog) return;
  const tool = catalog.tools[activeTestId];
  const answers = [];
  for (let i = 0; i < tool.questionCount; i += 1) {
    const checked = assessmentForm.querySelector(`input[name="q_${i}"]:checked`);
    if (!checked) {
      const hint = document.getElementById('assessmentFormHint');
      if (hint) {
        hint.className = 'error';
        hint.textContent = `Em còn câu ${i + 1} chưa chọn đáp án nhé!`;
      }
      return;
    }
    answers.push(Number(checked.value));
  }

  try {
    const res = await apiRequest(API_ENDPOINTS.ASSESSMENT_SUBMIT, {
      method: 'POST',
      body: JSON.stringify({ testId: activeTestId, answers })
    });
    lastSubmission = res;
    lastAnswers = answers;
    if (!isStudent) saveGuestHistoryItem(res);
    renderResult(res);
    await loadHistory();
  } catch (err) {
    const hint = document.getElementById('assessmentFormHint');
    if (hint) {
      hint.className = 'error';
      hint.textContent = err.message;
    }
  }
});

retakeTestBtn?.addEventListener('click', () => {
  renderActiveTest();
  workspace?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

toggleShareResultBtn?.addEventListener('click', () => {
  shareResultPanel?.classList.toggle('hidden');
});

shareResultForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!lastSubmission) return;

  const fd = new FormData(shareResultForm);
  shareResultStatus.className = 'muted';
  shareResultStatus.textContent = 'Đang gửi ẩn danh tới Thầy/Cô...';

  try {
    const res = await apiRequest(API_ENDPOINTS.ASSESSMENT_SHARE, {
      method: 'POST',
      body: JSON.stringify({
        testId: lastSubmission.testId,
        answers: lastAnswers,
        savedId: lastSubmission.savedId || null,
        note: fd.get('note') || '',
        preferredContact: fd.get('preferredContact') || '',
        isAnonymous: true
      })
    });
    if (res.secretCode) saveAnonCode(res.secretCode);
    shareResultStatus.className = 'success';
    shareResultStatus.textContent = 'Đã gửi thành công! Em có thể theo dõi phản hồi của Thầy/Cô ở mục Hộp thư.';
    shareResultForm.reset();
  } catch (err) {
    shareResultStatus.className = 'error';
    shareResultStatus.textContent = err.message;
  }
});

clearGuestHistoryBtn?.addEventListener('click', () => {
  window.localStorage.removeItem(GUEST_ASSESSMENT_STORAGE_KEY);
  loadHistory();
});

async function init() {
  await ensureCsrf();
  catalog = await apiRequest(API_ENDPOINTS.ASSESSMENT_CATALOG);
  renderActiveTest();
  await loadHistory();
}

init();
