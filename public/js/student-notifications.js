import { API_ENDPOINTS, STATUS_LABELS } from './constants.js';
import { apiRequest, formatTime } from './api.js?v=20261128';
import { getSavedAnonCodes } from './anon-inbox.js';
import { isNotifSoundEnabled, playNotificationChime, showMessageToast, testNotificationChime, toggleNotifSound } from './notif-sound.js?v=20261128';

const bellBtn = document.getElementById('studentHeaderBell');
const bellCount = document.getElementById('studentBellCount');
const popover = document.getElementById('studentNotifPopover');
const notifList = document.getElementById('studentNotifList');
const soundTestBtn = document.getElementById('studentSoundTestBtn');
const soundToggleBtn = document.getElementById('studentSoundToggleBtn');

const baseTitle = document.title;
let notifEventSource = null;
let currentStreamKey = '';
let lastUnreadCount = null;

function closeRealtimeStream() {
  if (notifEventSource) {
    notifEventSource.close();
    notifEventSource = null;
  }
  currentStreamKey = '';
}

function connectRealtimeStream() {
  if (!bellBtn || typeof EventSource === 'undefined') return;
  const isStudent = bellBtn.dataset.isStudent === 'true';

  let nextUrl = '';
  if (isStudent) {
    nextUrl = API_ENDPOINTS.STUDENT_EVENTS;
  } else {
    const codes = getSavedAnonCodes();
    if (codes.length > 0) {
      nextUrl = `${API_ENDPOINTS.PUBLIC_EVENTS}?codes=${encodeURIComponent(codes.join(','))}`;
    }
  }

  if (!nextUrl) {
    closeRealtimeStream();
    return;
  }
  if (nextUrl === currentStreamKey && notifEventSource) {
    return;
  }

  closeRealtimeStream();
  currentStreamKey = nextUrl;
  notifEventSource = new EventSource(nextUrl);

  notifEventSource.addEventListener('update', (event) => {
    let payload = null;
    try {
      payload = JSON.parse(event.data || '{}');
    } catch {}
    if (payload?.type === 'staff_replied') {
      playNotificationChime();
      showMessageToast('Thầy/Cô vừa phản hồi tin nhắn mới', payload.category || '');
    }
    fetchNotifications();
    window.dispatchEvent(new CustomEvent('nyt:realtime-update', { detail: payload }));
  });
}

function renderSoundButton() {
  if (!soundToggleBtn) return;
  const enabled = isNotifSoundEnabled();
  soundToggleBtn.textContent = enabled ? '🔔 Âm báo: Bật' : '🔕 Âm báo: Tắt';
  soundToggleBtn.classList.toggle('is-muted', !enabled);
}

soundTestBtn?.addEventListener('click', (event) => {
  event.stopPropagation();
  testNotificationChime();
  renderSoundButton();
});

soundToggleBtn?.addEventListener('click', (event) => {
  event.stopPropagation();
  const enabled = toggleNotifSound();
  renderSoundButton();
  if (enabled) {
    playNotificationChime({ force: true });
  }
});

renderSoundButton();

async function fetchNotifications() {
  if (!bellBtn || !notifList) return;
  const isStudent = bellBtn.dataset.isStudent === 'true';
  const homeRoute = bellBtn.dataset.homeRoute || '/';
  const studentRoute = bellBtn.dataset.studentRoute || '/student';

  let items = [];
  let targetUrl = homeRoute;

  try {
    if (isStudent) {
      const data = await apiRequest(API_ENDPOINTS.STUDENT_LETTERS);
      items = data.letters || [];
      targetUrl = studentRoute;
    } else {
      const codes = getSavedAnonCodes();
      if (codes.length) {
        const data = await apiRequest(API_ENDPOINTS.PUBLIC_DEVICE_INBOX, {
          method: 'POST',
          body: JSON.stringify({ secretCodes: codes })
        });
        items = data.letters || [];
        targetUrl = `${homeRoute}#anonInboxSection`;
      }
    }
  } catch {
    return;
  }

  const totalUnread = items.reduce((sum, item) => sum + (item.unreadStaffReplies || 0), 0);
  if (lastUnreadCount !== null && totalUnread > lastUnreadCount) {
    playNotificationChime();
  }
  lastUnreadCount = totalUnread;

  if (bellCount) {
    bellCount.textContent = totalUnread > 99 ? '99+' : String(totalUnread);
    bellCount.classList.toggle('hidden', totalUnread <= 0);
  }
  bellBtn.classList.toggle('has-unread', totalUnread > 0);
  document.title = totalUnread > 0 ? `(${totalUnread}) ${baseTitle}` : baseTitle;

  notifList.innerHTML = '';
  if (!items.length) {
    const empty = document.createElement('p');
    empty.className = 'muted';
    empty.textContent = 'Chưa có thông báo mới. Em có thể gửi chia sẻ ở mục Hộp thư 🌿';
    notifList.append(empty);
    return;
  }

  const sorted = [...items].sort((a, b) => (b.unreadStaffReplies || 0) - (a.unreadStaffReplies || 0));
  for (const item of sorted.slice(0, 6)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `notif-item ${item.unreadStaffReplies > 0 ? 'is-unread' : ''}`;

    const title = document.createElement('span');
    if (item.unreadStaffReplies > 0) {
      title.textContent = `Thầy/Cô vừa phản hồi: ${item.category} (+${item.unreadStaffReplies})`;
    } else if (item.staffReadAt) {
      title.textContent = `Thầy/Cô đã tiếp nhận: ${item.category}`;
    } else {
      title.textContent = `Đã gửi: ${item.category} (${STATUS_LABELS[item.status] || item.status})`;
    }

    const sub = document.createElement('small');
    sub.textContent = formatTime(item.lastStaffReplyAt || item.staffReadAt || item.createdAt);
    btn.append(title, sub);

    btn.addEventListener('click', () => {
      popover?.classList.add('hidden');
      if (!isStudent && item.secretCode && window.location.pathname === homeRoute) {
        window.dispatchEvent(new CustomEvent('nyt:open-anon-letter', { detail: { secretCode: item.secretCode } }));
        document.getElementById('anonInboxSection')?.scrollIntoView({ behavior: 'smooth' });
        return;
      }
      if (isStudent && item.id && window.location.pathname === studentRoute) {
        window.dispatchEvent(new CustomEvent('nyt:open-student-letter', { detail: { id: item.id } }));
        return;
      }
      window.location.href = targetUrl;
    });

    notifList.append(btn);
  }
}

bellBtn?.addEventListener('click', (event) => {
  event.stopPropagation();
  popover?.classList.toggle('hidden');
  if (!popover?.classList.contains('hidden')) {
    fetchNotifications();
  }
});

document.addEventListener('click', (event) => {
  if (!popover || popover.classList.contains('hidden')) return;
  if (!popover.contains(event.target) && !bellBtn?.contains(event.target)) {
    popover.classList.add('hidden');
  }
});

window.addEventListener('nyt:student-notif-refresh', () => {
  fetchNotifications();
  connectRealtimeStream();
});
window.addEventListener('nyt:anon-codes-changed', connectRealtimeStream);
window.addEventListener('beforeunload', closeRealtimeStream);

fetchNotifications();
connectRealtimeStream();
setInterval(() => {
  if (!document.hidden) {
    fetchNotifications();
  }
}, 60000);
