import { API_ENDPOINTS, PRIORITY_LABELS, STATUS_LABELS, UI_LABELS } from './constants.js';
import { apiRequest, ensureCsrf, formatTime, renderTimeline } from './api.js';

const dashboard = document.getElementById('studentDashboard');

const studentWho = document.getElementById('studentWho');
const studentNavLink = document.getElementById('studentNavLink');
const refreshBtn = document.getElementById('studentRefreshBtn');
const logoutBtn = document.getElementById('studentLogoutBtn');
const inboxGrid = document.getElementById('studentInboxGrid');
const listBox = document.getElementById('studentLettersList');
const detailPanel = document.getElementById('studentDetailPanel');
const detailTitle = document.getElementById('studentDetailTitle');
const detailMeta = document.getElementById('studentDetailMeta');
const detailBody = document.getElementById('studentDetailBody');
const detailMessages = document.getElementById('studentDetailMessages');
const closeDetailBtn = document.getElementById('studentCloseDetailBtn');
const deleteBtn = document.getElementById('studentDeleteBtn');
const replyForm = document.getElementById('studentReplyForm');
const replyInput = document.getElementById('studentReplyInput');
const replyStatus = document.getElementById('studentReplyStatus');

let activeLetterId = null;
let activeInitialLetter = null;

function showStudentDashboard(user) {
  const displayName = user.nickname || user.username;
  dashboard?.classList.remove('hidden');
  studentWho.textContent = `Xin chào ${displayName} (@${user.username})`;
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

function closeThreadPanel() {
  activeLetterId = null;
  activeInitialLetter = null;
  detailPanel?.classList.add('hidden');
  inboxGrid?.classList.remove('has-open-thread');
  listBox?.querySelectorAll('.letter-item.is-selected').forEach((el) => el.classList.remove('is-selected'));
}

async function loadLetters({ silent = false } = {}) {
  if (!silent && !listBox.children.length) {
    listBox.textContent = UI_LABELS.LOADING;
  }
  try {
    const data = await apiRequest(API_ENDPOINTS.STUDENT_LETTERS);
    if (!data.letters.length) {
      listBox.textContent = 'Em chưa gửi bài chia sẻ nào từ tài khoản này.';
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of data.letters) {
      const row = document.createElement('div');
      row.className = `letter-item ${item.priority === 'urgent' ? 'is-urgent' : ''} ${item.unreadStaffReplies > 0 ? 'is-unread' : ''}`.trim();
      if (item.id === activeLetterId) {
        row.classList.add('is-selected');
      }

      const info = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = item.category;
      if (item.unreadStaffReplies > 0) {
        const badge = document.createElement('span');
        badge.className = 'badge badge-urgent';
        badge.textContent = `🔔 ${item.unreadStaffReplies} phản hồi mới`;
        badge.style.marginLeft = '8px';
        title.append(badge);
      } else if (item.staffReadAt) {
        const badge = document.createElement('span');
        badge.className = 'badge badge-success';
        badge.textContent = '👁️ Thầy/Cô đã đọc';
        badge.style.marginLeft = '8px';
        title.append(badge);
      } else {
        const badge = document.createElement('span');
        badge.className = 'badge badge-neutral';
        badge.textContent = '✓ Đã gửi';
        badge.style.marginLeft = '8px';
        title.append(badge);
      }
      const meta = document.createElement('small');
      meta.textContent = `${formatTime(item.createdAt)} · ${STATUS_LABELS[item.status] || item.status} · ${item.replyCount} phản hồi`;
      info.append(title, meta);

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.textContent = item.id === activeLetterId ? 'Đang mở' : 'Xem trao đổi';
      openBtn.addEventListener('click', () => {
        if (item.id === activeLetterId) {
          closeThreadPanel();
          openBtn.textContent = 'Xem trao đổi';
        } else {
          openLetter(item.id);
        }
      });

      row.append(info, openBtn);
      frag.append(row);
    }
    listBox.replaceChildren(frag);
  } catch (err) {
    listBox.textContent = err.message;
  }
}

async function openLetter(id) {
  activeLetterId = id;
  inboxGrid?.classList.add('has-open-thread');
  detailPanel.classList.remove('hidden');
  replyStatus.textContent = '';

  try {
    const data = await apiRequest(`${API_ENDPOINTS.STUDENT_LETTERS}/${id}`);
    const letter = data.letter;
    detailTitle.textContent = letter.category;
    const receiptText = letter.staffReadAt
      ? `👁️ Thầy/Cô đã tiếp nhận & đọc (${formatTime(letter.staffReadAt)})`
      : '✓ Đã gửi tới hộp thư';
    detailMeta.textContent = `${formatTime(letter.createdAt)} · ${STATUS_LABELS[letter.status] || letter.status} · ${PRIORITY_LABELS[letter.priority] || letter.priority} · ${letter.isAnonymous ? 'Ẩn danh biệt danh' : 'Hiện biệt danh'} · ${receiptText}`;
    detailBody.classList.add('hidden');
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
        apiRequest(`${API_ENDPOINTS.STUDENT_LETTERS}/${encodeURIComponent(id)}/messages?beforeId=${encodeURIComponent(beforeId)}`)
    });
    await loadLetters({ silent: true });
    window.dispatchEvent(new CustomEvent('nyt:student-notif-refresh'));
  } catch (err) {
    detailBody.classList.remove('hidden');
    detailBody.textContent = err.message;
  }
}

replyForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!activeLetterId) return;
  replyStatus.className = 'muted';
  replyStatus.textContent = UI_LABELS.SENDING;

  try {
    const res = await apiRequest(`${API_ENDPOINTS.STUDENT_LETTERS}/${activeLetterId}/replies`, {
      method: 'POST',
      body: JSON.stringify({ message: replyInput.value })
    });
    replyInput.value = '';
    renderTimeline(detailMessages, res.messages, {
      viewerRole: 'student',
      initialLetter: activeInitialLetter,
      hasMore: Boolean(res.messagePage?.hasMore),
      nextBeforeId: res.messagePage?.nextBeforeId || null,
      onLoadMore: (beforeId) =>
        apiRequest(`${API_ENDPOINTS.STUDENT_LETTERS}/${encodeURIComponent(activeLetterId)}/messages?beforeId=${encodeURIComponent(beforeId)}`)
    });
    replyStatus.className = 'success';
    replyStatus.textContent = 'Đã gửi phản hồi.';
    await loadLetters({ silent: true });
    window.dispatchEvent(new CustomEvent('nyt:student-notif-refresh'));
  } catch (err) {
    replyStatus.className = 'error';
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
    replyStatus.className = 'error';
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

    const receiptText = letter.staffReadAt
      ? `👁️ Thầy/Cô đã tiếp nhận & đọc (${formatTime(letter.staffReadAt)})`
      : '✓ Đã gửi tới hộp thư';
    detailMeta.textContent = `${formatTime(letter.createdAt)} · ${STATUS_LABELS[letter.status] || letter.status} · ${PRIORITY_LABELS[letter.priority] || letter.priority} · ${letter.isAnonymous ? 'Ẩn danh biệt danh' : 'Hiện biệt danh'} · ${receiptText}`;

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

refreshBtn?.addEventListener('click', loadLetters);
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
    await loadLetters();
  } catch {
    window.location.href = '/login';
  }
}

bootstrap();
