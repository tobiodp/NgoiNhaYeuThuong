import { API_ENDPOINTS, PRIORITY_LABELS, STATUS_LABELS, UI_LABELS } from './constants.js';
import { apiRequest, ensureCsrf, formatTime, renderTimeline } from './api.js?v=20261128';
import { clearSavedAnonCodes, getSavedAnonCodes, saveAnonCode } from './anon-inbox.js';

const form = document.getElementById('letterForm');
const stressSlider = document.getElementById('stressLevel');
const stressValue = document.getElementById('stressValue');
const messageInput = document.getElementById('message');
const msgCharCount = document.getElementById('msgCharCount');
const resultEl = document.getElementById('result');

const anonInboxSection = document.getElementById('anonInboxSection');
const anonRefreshBtn = document.getElementById('anonRefreshBtn');
const anonClearBtn = document.getElementById('anonClearBtn');
const anonInboxStatus = document.getElementById('anonInboxStatus');
const anonLettersList = document.getElementById('anonLettersList');
const anonThreadPanel = document.getElementById('anonThreadPanel');
const anonThreadTitle = document.getElementById('anonThreadTitle');
const anonThreadMeta = document.getElementById('anonThreadMeta');
const anonThreadBadge = document.getElementById('anonThreadBadge');
const anonThreadBody = document.getElementById('anonThreadBody');
const anonThreadMessages = document.getElementById('anonThreadMessages');
const anonReplyForm = document.getElementById('anonReplyForm');
const anonReplyInput = document.getElementById('anonReplyInput');
const anonReplyStatus = document.getElementById('anonReplyStatus');

let activeSecretCode = '';
let activeAnonRef = '';
let activeInitialLetter = null;

if (stressSlider && stressValue) {
  stressSlider.addEventListener('input', () => {
    stressValue.textContent = stressSlider.value;
  });
}

if (messageInput && msgCharCount) {
  const maxLen = Number(messageInput.getAttribute('maxlength') || 4000).toLocaleString('vi-VN');
  messageInput.addEventListener('input', () => {
    msgCharCount.textContent = `${messageInput.value.length.toLocaleString('vi-VN')} / ${maxLen}`;
  });
}

async function openAnonThread(secretCode) {
  if (!secretCode || !anonThreadPanel) return;
  activeSecretCode = secretCode;
  anonThreadPanel.classList.remove('hidden');
  anonReplyStatus.textContent = '';

  try {
    const data = await apiRequest(API_ENDPOINTS.PUBLIC_LOOKUP, {
      method: 'POST',
      body: JSON.stringify({ secretCode })
    });
    const letter = data.letter;
    activeAnonRef = letter.reference || '';
    anonThreadTitle.textContent = letter.category;
    const receiptStatus = letter.staffReadAt
      ? `👁️ Thầy/Cô đã tiếp nhận & đọc lúc ${formatTime(letter.staffReadAt)}`
      : '✓ Đã gửi tới hộp thư (chờ thầy/cô mở đọc)';
    anonThreadMeta.textContent = `Gửi lúc ${formatTime(letter.createdAt)} · ${receiptStatus}`;
    anonThreadBadge.className = `badge ${letter.priority === 'urgent' ? 'badge-urgent' : ''}`;
    anonThreadBadge.textContent = `${STATUS_LABELS[letter.status] || letter.status} · ${PRIORITY_LABELS[letter.priority] || letter.priority}`;
    anonThreadBody.classList.add('hidden');
    activeInitialLetter = {
      senderLabel: 'Em',
      body: letter.message,
      createdAt: letter.createdAt,
      readAt: letter.staffReadAt || null
    };
    renderTimeline(anonThreadMessages, letter.messages, {
      viewerRole: 'student',
      initialLetter: activeInitialLetter,
      hasMore: Boolean(letter.messagePage?.hasMore),
      nextBeforeId: letter.messagePage?.nextBeforeId || null,
      onLoadMore: (beforeId) =>
        apiRequest(API_ENDPOINTS.PUBLIC_LOOKUP_MESSAGES, {
          method: 'POST',
          body: JSON.stringify({ secretCode: activeSecretCode, beforeId })
        })
    });
    await loadDeviceInbox();
    window.dispatchEvent(new CustomEvent('nyt:student-notif-refresh'));
  } catch (err) {
    anonThreadBody.classList.remove('hidden');
    anonThreadBody.textContent = err.message;
  }
}

async function loadDeviceInbox({ silent = false } = {}) {
  const codes = getSavedAnonCodes();
  if (!codes.length || !anonInboxSection) {
    anonInboxSection?.classList.add('hidden');
    return;
  }

  anonInboxSection.classList.remove('hidden');
  if (!silent && !anonLettersList.children.length) {
    anonInboxStatus.textContent = UI_LABELS.LOADING;
  }

  try {
    const data = await apiRequest(API_ENDPOINTS.PUBLIC_DEVICE_INBOX, {
      method: 'POST',
      body: JSON.stringify({ secretCodes: codes })
    });
    const letters = data.letters || [];
    anonInboxStatus.textContent = '';

    if (!letters.length) {
      anonLettersList.innerHTML = '';
      anonInboxSection.classList.add('hidden');
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of letters) {
      const row = document.createElement('div');
      row.className = `letter-item ${item.priority === 'urgent' ? 'is-urgent' : ''} ${item.unreadStaffReplies > 0 ? 'is-unread' : ''}`.trim();

      const info = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = item.category;

      if (item.unreadStaffReplies > 0) {
        const unreadBadge = document.createElement('span');
        unreadBadge.className = 'badge badge-urgent';
        unreadBadge.textContent = `🔔 ${item.unreadStaffReplies} phản hồi mới`;
        unreadBadge.style.marginLeft = '8px';
        title.append(unreadBadge);
      } else if (item.hasStaffReply) {
        const replyBadge = document.createElement('span');
        replyBadge.className = 'badge badge-success';
        replyBadge.textContent = '💬 Thầy/Cô đã phản hồi';
        replyBadge.style.marginLeft = '8px';
        title.append(replyBadge);
      } else if (item.staffReadAt) {
        const readBadge = document.createElement('span');
        readBadge.className = 'badge badge-neutral';
        readBadge.textContent = '👁️ Thầy/Cô đã đọc';
        readBadge.style.marginLeft = '8px';
        title.append(readBadge);
      } else {
        const sentBadge = document.createElement('span');
        sentBadge.className = 'badge badge-neutral';
        sentBadge.textContent = '✓ Đã gửi';
        sentBadge.style.marginLeft = '8px';
        title.append(sentBadge);
      }

      const meta = document.createElement('small');
      meta.textContent = `${formatTime(item.createdAt)} · ${STATUS_LABELS[item.status] || item.status} · ${item.replyCount} trao đổi`;
      info.append(title, meta);

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.textContent = 'Xem & nhắn tiếp';
      openBtn.addEventListener('click', () => openAnonThread(item.secretCode));

      row.append(info, openBtn);
      frag.append(row);
    }
    anonLettersList.replaceChildren(frag);
  } catch (err) {
    anonInboxStatus.className = 'error';
    anonInboxStatus.textContent = err.message;
  }
}

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  const isStudentMode = Boolean(document.getElementById('isAnonymous'));
  const payload = {
    category: formData.get('category'),
    message: formData.get('message'),
    preferredContact: formData.get('preferredContact'),
    mood: formData.get('mood') || null,
    stressLevel: formData.get('stressLevel'),
    supportNeed: formData.get('supportNeed') || null,
    isAnonymous: Boolean(document.getElementById('isAnonymous')?.checked)
  };

  resultEl.className = 'muted';
  resultEl.textContent = UI_LABELS.SENDING;

  try {
    const res = await apiRequest(API_ENDPOINTS.PUBLIC_LETTERS, {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    resultEl.className = res.crisisDetected ? 'error' : 'success';
    if (!isStudentMode && res.secretCode) {
      saveAnonCode(res.secretCode);
      window.dispatchEvent(new CustomEvent('nyt:anon-codes-changed'));
      resultEl.textContent = `${res.message} Thư của em đã được tự động lưu ngay bên dưới trên thiết bị này để đọc phản hồi từ thầy cô.`;
      await loadDeviceInbox();
      await openAnonThread(res.secretCode);
    } else {
      resultEl.textContent = `${res.message} Em có thể theo dõi phản hồi trong Góc học sinh.`;
    }

    form.reset();
    if (msgCharCount && messageInput) {
      const maxLen = Number(messageInput.getAttribute('maxlength') || 4000).toLocaleString('vi-VN');
      msgCharCount.textContent = `0 / ${maxLen}`;
    }
    if (stressValue && stressSlider) {
      stressValue.textContent = stressSlider.value;
    }
  } catch (err) {
    resultEl.className = 'error';
    resultEl.textContent = err.message;
  }
});

anonReplyForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!activeSecretCode) return;

  anonReplyStatus.className = 'muted';
  anonReplyStatus.textContent = UI_LABELS.SENDING;

  try {
    const res = await apiRequest(API_ENDPOINTS.PUBLIC_LOOKUP_REPLY, {
      method: 'POST',
      body: JSON.stringify({
        secretCode: activeSecretCode,
        message: anonReplyInput.value
      })
    });
    anonReplyInput.value = '';
    renderTimeline(anonThreadMessages, res.messages, {
      viewerRole: 'student',
      initialLetter: activeInitialLetter,
      hasMore: Boolean(res.messagePage?.hasMore),
      nextBeforeId: res.messagePage?.nextBeforeId || null,
      onLoadMore: (beforeId) =>
        apiRequest(API_ENDPOINTS.PUBLIC_LOOKUP_MESSAGES, {
          method: 'POST',
          body: JSON.stringify({ secretCode: activeSecretCode, beforeId })
        })
    });
    anonReplyStatus.className = 'success';
    anonReplyStatus.textContent = 'Đã gửi lời nhắn cho thầy cô.';
    await loadDeviceInbox();
    window.dispatchEvent(new CustomEvent('nyt:student-notif-refresh'));
  } catch (err) {
    anonReplyStatus.className = 'error';
    anonReplyStatus.textContent = err.message;
  }
});

anonRefreshBtn?.addEventListener('click', loadDeviceInbox);

anonClearBtn?.addEventListener('click', () => {
  if (!window.confirm('Xóa toàn bộ danh sách thư ẩn danh đã lưu trên trình duyệt này?')) return;
  clearSavedAnonCodes();
  window.dispatchEvent(new CustomEvent('nyt:anon-codes-changed'));
  activeSecretCode = '';
  activeAnonRef = '';
  activeInitialLetter = null;
  anonThreadPanel?.classList.add('hidden');
  anonLettersList.innerHTML = '';
  anonInboxSection?.classList.add('hidden');
  window.dispatchEvent(new CustomEvent('nyt:student-notif-refresh'));
});

window.addEventListener('nyt:open-anon-letter', (event) => {
  if (event.detail?.secretCode) {
    openAnonThread(event.detail.secretCode);
  }
});

async function refreshOpenAnonThreadInPlace() {
  if (!activeSecretCode || !anonThreadPanel || anonThreadPanel.classList.contains('hidden')) return;
  try {
    const data = await apiRequest(API_ENDPOINTS.PUBLIC_LOOKUP, {
      method: 'POST',
      body: JSON.stringify({ secretCode: activeSecretCode })
    });
    const letter = data.letter;
    if (!letter) return;
    activeAnonRef = letter.reference || activeAnonRef;

    const receiptStatus = letter.staffReadAt
      ? `👁️ Thầy/Cô đã tiếp nhận & đọc lúc ${formatTime(letter.staffReadAt)}`
      : '✓ Đã gửi tới hộp thư (chờ thầy/cô mở đọc)';
    anonThreadMeta.textContent = `Gửi lúc ${formatTime(letter.createdAt)} · ${receiptStatus}`;
    anonThreadBadge.className = `badge ${letter.priority === 'urgent' ? 'badge-urgent' : ''}`;
    anonThreadBadge.textContent = `${STATUS_LABELS[letter.status] || letter.status} · ${PRIORITY_LABELS[letter.priority] || letter.priority}`;

    activeInitialLetter = {
      senderLabel: 'Em',
      body: letter.message,
      createdAt: letter.createdAt,
      readAt: letter.staffReadAt || null
    };
    renderTimeline(anonThreadMessages, letter.messages, {
      viewerRole: 'student',
      initialLetter: activeInitialLetter,
      hasMore: Boolean(letter.messagePage?.hasMore),
      nextBeforeId: letter.messagePage?.nextBeforeId || null,
      onLoadMore: (beforeId) =>
        apiRequest(API_ENDPOINTS.PUBLIC_LOOKUP_MESSAGES, {
          method: 'POST',
          body: JSON.stringify({ secretCode: activeSecretCode, beforeId })
        })
    });
  } catch {}
}

let anonRealtimeTimer = null;

window.addEventListener('nyt:realtime-update', (event) => {
  const detail = event.detail || {};
  clearTimeout(anonRealtimeTimer);
  anonRealtimeTimer = setTimeout(async () => {
    if (activeSecretCode && (!detail.reference || !activeAnonRef || detail.reference === activeAnonRef)) {
      await refreshOpenAnonThreadInPlace();
    }
    await loadDeviceInbox({ silent: true });
  }, 120);
});

ensureCsrf().then(loadDeviceInbox);
