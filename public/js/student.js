import { API_ENDPOINTS, STATUS_LABELS, UI_LABELS } from './constants.js';
import { apiRequest, ensureCsrf, formatShortTime, formatTime, renderTimeline } from './api.js?v=20261128';
import { playNotificationChime, testNotificationChime } from './notif-sound.js?v=20261128';

const dashboard = document.getElementById('studentDashboard');

const studentWho = document.getElementById('studentWho');
const studentNavLink = document.getElementById('studentNavLink');
const refreshBtn = document.getElementById('studentRefreshBtn');
const logoutBtn = document.getElementById('studentLogoutBtn');
const inboxGrid = document.getElementById('studentInboxGrid');
const listBox = document.getElementById('studentLettersList');
const emptyStage = document.getElementById('studentEmptyStage');
const detailPanel = document.getElementById('studentDetailPanel');
const detailTitle = document.getElementById('studentDetailTitle');
const detailMeta = document.getElementById('studentDetailMeta');
const detailBody = document.getElementById('studentDetailBody');
const detailMessages = document.getElementById('studentDetailMessages');
const chatSoundBtn = document.getElementById('studentChatSoundBtn');
const closeDetailBtn = document.getElementById('studentCloseDetailBtn');
const deleteBtn = document.getElementById('studentDeleteBtn');
const replyForm = document.getElementById('studentReplyForm');
const replyInput = document.getElementById('studentReplyInput');
const replyStatus = document.getElementById('studentReplyStatus');

let activeLetterId = null;
let activeInitialLetter = null;
let lastSeenStaffMsgId = null;
let cachedLetters = [];

function getCategoryInitials(category) {
  const words = String(category || 'CS')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return (words[0] || 'CS').slice(0, 2).toUpperCase();
}

function getLatestStaffMessageId(messages) {
  for (let i = (messages || []).length - 1; i >= 0; i -= 1) {
    if (messages[i].senderType === 'staff') {
      return messages[i].id || `${messages[i].createdAt}:${messages[i].body?.slice(0, 12)}`;
    }
  }
  return null;
}

function autoResizeInput(textarea) {
  if (!textarea) return;
  textarea.style.height = 'auto';
  const next = Math.min(120, Math.max(40, textarea.scrollHeight));
  textarea.style.height = `${next}px`;
}

function showStudentDashboard(user) {
  const displayName = user.nickname || user.username;
  dashboard?.classList.remove('hidden');
  studentWho.textContent = `${displayName} (@${user.username})`;
  if (studentNavLink) {
    const labelSpan = studentNavLink.querySelector('span');
    if (labelSpan) {
      labelSpan.textContent = displayName;
    } else {
      studentNavLink.textContent = displayName;
    }
  }
  const bellBtn = document.getElementById('studentHeaderBell');
  if (bellBtn) {
    bellBtn.dataset.isStudent = 'true';
    window.dispatchEvent(new CustomEvent('nyt:student-notif-refresh'));
  }
}

function setThreadVisible(visible) {
  detailPanel?.classList.toggle('hidden', !visible);
  emptyStage?.classList.toggle('hidden', visible);
  inboxGrid?.classList.toggle('has-open-thread', visible);
}

function closeThreadPanel() {
  activeLetterId = null;
  activeInitialLetter = null;
  lastSeenStaffMsgId = null;
  setThreadVisible(false);
  listBox?.querySelectorAll('.conv-item.is-selected').forEach((el) => el.classList.remove('is-selected'));
}

function formatThreadSubtitle(letter) {
  const parts = [STATUS_LABELS[letter.status] || letter.status];
  if (letter.isAnonymous) parts.push('Ẩn danh');
  if (letter.staffReadAt) {
    parts.push(`Thầy/Cô đã xem ${formatShortTime(letter.staffReadAt)}`);
  } else {
    parts.push('Đã gửi tới hộp thư');
  }
  return parts.join(' · ');
}

async function loadLetters({ silent = false } = {}) {
  if (!silent && !listBox.children.length) {
    listBox.innerHTML = `<p class="muted" style="padding:14px">${UI_LABELS.LOADING}</p>`;
  }
  try {
    const data = await apiRequest(API_ENDPOINTS.STUDENT_LETTERS);
    cachedLetters = data.letters || [];
    if (!cachedLetters.length) {
      listBox.innerHTML = '<p class="muted" style="padding:14px">Em chưa gửi bài chia sẻ nào từ tài khoản này.</p>';
      return cachedLetters;
    }

    const frag = document.createDocumentFragment();
    for (const item of cachedLetters) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `conv-item ${item.priority === 'urgent' ? 'is-urgent' : ''} ${item.unreadStaffReplies > 0 ? 'is-unread' : ''}`.trim();
      if (item.id === activeLetterId) {
        btn.classList.add('is-selected');
      }

      const avatar = document.createElement('div');
      avatar.className = `conv-avatar ${item.priority === 'urgent' ? 'is-urgent' : ''}`.trim();
      avatar.textContent = getCategoryInitials(item.category);

      const main = document.createElement('div');
      main.className = 'conv-main';

      const topRow = document.createElement('div');
      topRow.className = 'conv-top';

      const title = document.createElement('strong');
      title.textContent = item.category;

      const timeEl = document.createElement('span');
      timeEl.className = 'conv-time';
      timeEl.textContent = formatShortTime(item.lastStaffReplyAt || item.staffReadAt || item.createdAt);

      topRow.append(title, timeEl);

      const subRow = document.createElement('div');
      subRow.className = 'conv-bottom';

      const preview = document.createElement('span');
      preview.className = 'conv-sub';
      const replyLabel = item.replyCount > 0 ? `${item.replyCount} tin nhắn` : 'Thư mới';
      preview.textContent = `${STATUS_LABELS[item.status] || item.status} · ${replyLabel}`;

      subRow.append(preview);

      if (item.unreadStaffReplies > 0) {
        const unread = document.createElement('span');
        unread.className = 'conv-unread-pill';
        unread.textContent = `+${item.unreadStaffReplies}`;
        subRow.append(unread);
      } else if (item.priority === 'urgent') {
        const urgentPill = document.createElement('span');
        urgentPill.className = 'conv-urgent-pill';
        urgentPill.textContent = 'Ưu tiên';
        subRow.append(urgentPill);
      } else if (item.staffReadAt) {
        const seen = document.createElement('span');
        seen.className = 'conv-seen-tick';
        seen.textContent = '✓✓';
        seen.title = `Thầy/Cô đã đọc lúc ${formatTime(item.staffReadAt)}`;
        subRow.append(seen);
      }

      main.append(topRow, subRow);
      btn.append(avatar, main);
      btn.addEventListener('click', () => openLetter(item.id));
      frag.append(btn);
    }
    listBox.replaceChildren(frag);
    return cachedLetters;
  } catch (err) {
    listBox.innerHTML = `<p class="error" style="padding:14px">${err.message}</p>`;
    return [];
  }
}

async function openLetter(id) {
  activeLetterId = id;
  setThreadVisible(true);
  replyStatus.textContent = '';

  try {
    const data = await apiRequest(`${API_ENDPOINTS.STUDENT_LETTERS}/${id}`);
    const letter = data.letter;
    detailTitle.textContent = letter.category;
    detailMeta.textContent = formatThreadSubtitle(letter);
    detailBody.classList.add('hidden');
    activeInitialLetter = {
      senderLabel: 'Em',
      body: letter.message,
      createdAt: letter.createdAt,
      readAt: letter.staffReadAt || null
    };
    lastSeenStaffMsgId = getLatestStaffMessageId(letter.messages);

    renderTimeline(detailMessages, letter.messages, {
      viewerRole: 'student',
      initialLetter: activeInitialLetter,
      hasMore: Boolean(letter.messagePage?.hasMore),
      nextBeforeId: letter.messagePage?.nextBeforeId || null,
      onLoadMore: (beforeId) =>
        apiRequest(`${API_ENDPOINTS.STUDENT_LETTERS}/${encodeURIComponent(id)}/messages?beforeId=${encodeURIComponent(beforeId)}`)
    });
    await loadLetters({ silent: true });
    window.dispatchEvent(new CustomEvent('nyt:student-notif-refresh'));
  } catch (err) {
    detailBody.classList.remove('hidden');
    detailBody.textContent = err.message;
  }
}

chatSoundBtn?.addEventListener('click', () => {
  testNotificationChime();
});

replyInput?.addEventListener('input', () => autoResizeInput(replyInput));
replyInput?.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
    event.preventDefault();
    if (replyInput.value.trim()) {
      replyForm?.requestSubmit();
    }
  }
});

replyForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!activeLetterId || !replyInput.value.trim()) return;
  replyStatus.className = 'chat-dock-status muted';
  replyStatus.textContent = UI_LABELS.SENDING;

  try {
    const res = await apiRequest(`${API_ENDPOINTS.STUDENT_LETTERS}/${activeLetterId}/replies`, {
      method: 'POST',
      body: JSON.stringify({ message: replyInput.value })
    });
    replyInput.value = '';
    replyInput.style.height = '';
    renderTimeline(detailMessages, res.messages, {
      viewerRole: 'student',
      initialLetter: activeInitialLetter,
      hasMore: Boolean(res.messagePage?.hasMore),
      nextBeforeId: res.messagePage?.nextBeforeId || null,
      onLoadMore: (beforeId) =>
        apiRequest(`${API_ENDPOINTS.STUDENT_LETTERS}/${encodeURIComponent(activeLetterId)}/messages?beforeId=${encodeURIComponent(beforeId)}`)
    });
    replyStatus.textContent = '';
    await loadLetters({ silent: true });
    window.dispatchEvent(new CustomEvent('nyt:student-notif-refresh'));
  } catch (err) {
    replyStatus.className = 'chat-dock-status error';
    replyStatus.textContent = err.message;
  }
});

closeDetailBtn?.addEventListener('click', () => {
  closeThreadPanel();
  loadLetters({ silent: true });
});

deleteBtn?.addEventListener('click', async () => {
  if (!activeLetterId) return;
  if (!window.confirm('Em chắc chắn muốn xóa vĩnh viễn bài chia sẻ này?')) return;
  try {
    await apiRequest(`${API_ENDPOINTS.STUDENT_LETTERS}/${activeLetterId}`, { method: 'DELETE' });
    closeThreadPanel();
    await loadLetters({ silent: true });
    window.dispatchEvent(new CustomEvent('nyt:student-notif-refresh'));
  } catch (err) {
    replyStatus.className = 'chat-dock-status error';
    replyStatus.textContent = err.message;
  }
});

window.addEventListener('nyt:open-student-letter', (event) => {
  if (event.detail?.id) {
    openLetter(event.detail.id);
  }
});

async function refreshOpenStudentThreadInPlace() {
  if (!activeLetterId || !detailPanel || detailPanel.classList.contains('hidden')) return;
  try {
    const data = await apiRequest(`${API_ENDPOINTS.STUDENT_LETTERS}/${encodeURIComponent(activeLetterId)}`);
    const letter = data.letter;
    if (!letter) return;

    const latestStaffId = getLatestStaffMessageId(letter.messages);
    if (latestStaffId && latestStaffId !== lastSeenStaffMsgId) {
      lastSeenStaffMsgId = latestStaffId;
      playNotificationChime();
    }

    detailMeta.textContent = formatThreadSubtitle(letter);

    activeInitialLetter = {
      senderLabel: 'Em',
      body: letter.message,
      createdAt: letter.createdAt,
      readAt: letter.staffReadAt || null
    };
    renderTimeline(detailMessages, letter.messages, {
      viewerRole: 'student',
      initialLetter: activeInitialLetter,
      hasMore: Boolean(letter.messagePage?.hasMore),
      nextBeforeId: letter.messagePage?.nextBeforeId || null,
      onLoadMore: (beforeId) =>
        apiRequest(`${API_ENDPOINTS.STUDENT_LETTERS}/${encodeURIComponent(activeLetterId)}/messages?beforeId=${encodeURIComponent(beforeId)}`)
    });
  } catch {}
}

let studentRealtimeTimer = null;

window.addEventListener('nyt:realtime-update', (event) => {
  const detail = event.detail || {};
  clearTimeout(studentRealtimeTimer);
  studentRealtimeTimer = setTimeout(async () => {
    if (activeLetterId && (!detail.letterId || detail.letterId === activeLetterId)) {
      await refreshOpenStudentThreadInPlace();
    }
    await loadLetters({ silent: true });
  }, 120);
});

refreshBtn?.addEventListener('click', () => loadLetters());
logoutBtn?.addEventListener('click', async () => {
  try {
    await apiRequest(API_ENDPOINTS.AUTH_LOGOUT, { method: 'POST', body: '{}' });
  } catch {}
  window.location.href = '/login';
});

async function bootstrap() {
  await ensureCsrf();
  try {
    const me = await apiRequest(API_ENDPOINTS.AUTH_ME);
    if (!me.user) {
      window.location.href = '/login';
      return;
    }
    if (me.user.role !== 'student') {
      window.location.href = '/admin';
      return;
    }
    showStudentDashboard(me.user);
    const letters = await loadLetters();
    if (window.innerWidth > 860 && !activeLetterId && letters.length > 0) {
      await openLetter(letters[0].id);
    }
  } catch {
    window.location.href = '/login';
  }
}

bootstrap();
