import { API_ENDPOINTS, UI_LABELS } from './constants.js';
import { apiRequest, ensureCsrf } from './api.js';
import { saveAnonCode } from './anon-inbox.js';

const chatMessages = document.getElementById('chatMessages');
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');
const chatSendBtn = document.getElementById('chatSendBtn');
const chatStatus = document.getElementById('chatStatus');
const typingIndicator = document.getElementById('aiTypingIndicator');
const clearChatBtn = document.getElementById('clearChatBtn');
const crisisBox = document.getElementById('aiCrisisBox');
const hotlineList = document.getElementById('aiHotlineList');
const starterChips = document.getElementById('starterChips');

const openEscalateBtn = document.getElementById('openEscalateBtn');
const cancelEscalateBtn = document.getElementById('cancelEscalateBtn');
const escalatePanel = document.getElementById('escalatePanel');
const escalateForm = document.getElementById('escalateForm');
const escalateResult = document.getElementById('escalateResult');

let history = [];

function appendBubble(role, text) {
  const bubble = document.createElement('div');
  bubble.className = `chat-bubble ${role === 'user' ? 'is-user' : 'is-assistant'}`;

  const meta = document.createElement('div');
  meta.className = 'bubble-meta';
  meta.textContent = role === 'user' ? 'Em' : 'Bạn Lắng Nghe AI';

  const body = document.createElement('p');
  body.textContent = text;

  bubble.append(meta, body);
  chatMessages.append(bubble);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function getSelectedMood() {
  const checked = document.querySelector('input[name="aiMood"]:checked');
  return checked ? checked.value : null;
}

function showHotlines(hotlines) {
  if (!crisisBox || !hotlineList || !hotlines || !hotlines.length) return;
  hotlineList.innerHTML = '';
  for (const h of hotlines) {
    const li = document.createElement('li');
    li.textContent = `${h.number} — ${h.name}`;
    hotlineList.append(li);
  }
  crisisBox.classList.remove('hidden');
}

async function sendChatMessage(rawText) {
  const message = rawText.trim();
  if (!message) return;

  appendBubble('user', message);
  chatInput.value = '';
  chatSendBtn.disabled = true;
  typingIndicator?.classList.remove('hidden');
  chatStatus.className = 'muted';
  chatStatus.textContent = 'Bạn Lắng Nghe đang lắng nghe và suy nghĩ...';

  try {
    const res = await apiRequest(API_ENDPOINTS.AI_CHAT, {
      method: 'POST',
      body: JSON.stringify({
        message,
        history,
        mood: getSelectedMood()
      })
    });

    history.push({ role: 'user', content: message });
    history.push({ role: 'assistant', content: res.reply });
    appendBubble('assistant', res.reply);
    chatStatus.textContent = '';

    if (res.crisisDetected) {
      showHotlines(res.hotlines);
    }
  } catch (err) {
    chatStatus.className = 'error';
    chatStatus.textContent = err.message;
  } finally {
    typingIndicator?.classList.add('hidden');
    chatSendBtn.disabled = false;
    chatInput.focus();
  }
}

if (starterChips) {
  starterChips.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-prompt]');
    if (!btn) return;
    sendChatMessage(btn.dataset.prompt || '');
  });
}

if (chatForm) {
  chatForm.addEventListener('submit', (event) => {
    event.preventDefault();
    sendChatMessage(chatInput.value);
  });
}

if (clearChatBtn) {
  clearChatBtn.addEventListener('click', () => {
    history = [];
    chatMessages.innerHTML = '';
    appendBubble(
      'assistant',
      'Cuộc trò chuyện trước đã được làm mới. Bất cứ lúc nào sẵn sàng, em cứ nhắn điều đang ở trong lòng mình nhé.'
    );
    crisisBox?.classList.add('hidden');
    chatStatus.textContent = '';
  });
}

if (openEscalateBtn && escalatePanel) {
  openEscalateBtn.addEventListener('click', () => {
    escalatePanel.classList.toggle('hidden');
  });
}

if (cancelEscalateBtn && escalatePanel) {
  cancelEscalateBtn.addEventListener('click', () => {
    escalatePanel.classList.add('hidden');
  });
}

if (escalateForm) {
  escalateForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(escalateForm);
    escalateResult.className = 'muted';
    escalateResult.textContent = UI_LABELS.SENDING;

    try {
      const res = await apiRequest(API_ENDPOINTS.AI_ESCALATE, {
        method: 'POST',
        body: JSON.stringify({
          history,
          category: formData.get('category'),
          note: formData.get('note'),
          preferredContact: formData.get('preferredContact'),
          mood: getSelectedMood(),
          isAnonymous: true
        })
      });

      if (res.secretCode) {
        saveAnonCode(res.secretCode);
      }
      escalateResult.className = 'success';
      escalateResult.textContent = res.secretCode
        ? 'Đã chuyển tâm sự cho thầy cô! Em có thể xem phản hồi của thầy cô trực tiếp tại mục Hộp thư trên thiết bị này.'
        : 'Đã chuyển tâm sự cho thầy cô! Em có thể theo dõi phản hồi trong Tài khoản học sinh.';
      escalateForm.reset();
    } catch (err) {
      escalateResult.className = 'error';
      escalateResult.textContent = err.message;
    }
  });
}

ensureCsrf();
