import { API_ENDPOINTS, UI_LABELS } from './constants.js';

let csrfToken = '';

export async function ensureCsrf() {
  if (csrfToken) return csrfToken;
  const res = await fetch(API_ENDPOINTS.CSRF);
  const data = await res.json();
  csrfToken = data.csrfToken || '';
  return csrfToken;
}

export function setCsrfToken(token) {
  csrfToken = token || '';
}

export async function apiRequest(url, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { ...(options.headers || {}) };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (method !== 'GET' && method !== 'HEAD') {
    await ensureCsrf();
    headers['X-CSRF-Token'] = csrfToken;
  }

  const res = await fetch(url, { ...options, method, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || UI_LABELS.GENERIC_ERROR);
  }
  return data;
}

export function formatTime(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toLocaleString('vi-VN');
}

export function formatShortTime(isoString) {
  if (!isoString) return '';
  return new Date(isoString).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function buildMessageRow({
  senderLabel,
  bodyText,
  createdAt,
  isMine,
  isInternal = false,
  isInitial = false,
  readAt = null,
  viewerRole = 'student'
}) {
  const isStaffViewer = viewerRole === 'staff';
  const row = document.createElement('div');
  row.className = 'msg-row';
  if (isInternal) {
    row.classList.add('is-internal');
  } else {
    row.classList.add(isMine ? 'is-me' : 'is-other');
  }

  const meta = document.createElement('div');
  meta.className = 'bubble-meta';
  meta.textContent = `${senderLabel} · ${formatTime(createdAt)}`;

  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';

  if (isInitial) {
    const tag = document.createElement('div');
    tag.className = 'msg-initial-tag';
    tag.textContent = '📩 Chia sẻ ban đầu';
    bubble.append(tag);
  }

  const textNode = document.createElement('div');
  textNode.textContent = bodyText;
  bubble.append(textNode);

  row.append(meta, bubble);

  if (!isInternal && isMine) {
    const receipt = document.createElement('div');
    receipt.className = 'msg-receipt';
    if (readAt) {
      receipt.textContent = isStaffViewer
        ? `👁️ Học sinh đã xem · ${formatShortTime(readAt)}`
        : `👁️ Thầy/Cô đã tiếp nhận & xem · ${formatShortTime(readAt)}`;
    } else {
      receipt.textContent = '✓ Đã gửi';
    }
    row.append(receipt);
  }

  return row;
}

function buildInitialRow(initialLetter, viewerRole) {
  const isStaffViewer = viewerRole === 'staff';
  return buildMessageRow({
    senderLabel: initialLetter.senderLabel || 'Học sinh',
    bodyText: initialLetter.body,
    createdAt: initialLetter.createdAt,
    isMine: !isStaffViewer,
    isInitial: true,
    readAt: initialLetter.readAt || null,
    viewerRole
  });
}

function buildMessagesFragment(messages, viewerRole) {
  const isStaffViewer = viewerRole === 'staff';
  const frag = document.createDocumentFragment();
  for (const msg of messages || []) {
    const isMine = isStaffViewer ? msg.senderType === 'staff' : msg.senderType === 'student';
    frag.append(
      buildMessageRow({
        senderLabel: msg.senderLabel,
        bodyText: msg.body,
        createdAt: msg.createdAt,
        isMine,
        isInternal: Boolean(msg.isInternal),
        readAt: msg.readAt || null,
        viewerRole
      })
    );
  }
  return frag;
}

export function renderTimeline(
  container,
  messages,
  {
    viewerRole = 'student',
    initialLetter = null,
    hasMore = false,
    nextBeforeId = null,
    onLoadMore = null
  } = {}
) {
  if (typeof container._timelineCleanup === 'function') {
    container._timelineCleanup();
    container._timelineCleanup = null;
  }

  container.innerHTML = '';
  container.classList.add('messenger-timeline');

  let cursor = hasMore ? nextBeforeId : null;
  let hasOlder = Boolean(hasMore && cursor && typeof onLoadMore === 'function');
  let isLoading = false;
  let loadBar = null;
  let loadBtn = null;

  if (hasOlder) {
    loadBar = document.createElement('div');
    loadBar.className = 'timeline-load-more';
    loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'timeline-load-btn';
    loadBtn.textContent = '↑ Tải tin nhắn cũ hơn';
    loadBar.append(loadBtn);
    container.append(loadBar);
  } else if (initialLetter && initialLetter.body) {
    container.append(buildInitialRow(initialLetter, viewerRole));
  }

  if (!messages || !messages.length) {
    if (!initialLetter && !hasOlder) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = 'Chưa có tin nhắn trao đổi thêm.';
      container.append(empty);
    }
    return;
  }

  container.append(buildMessagesFragment(messages, viewerRole));
  container.scrollTop = container.scrollHeight;

  if (!hasOlder) return;

  const detachScroll = () => {
    if (typeof container._timelineCleanup === 'function') {
      container._timelineCleanup();
      container._timelineCleanup = null;
    }
  };

  const loadOlder = async () => {
    if (isLoading || !hasOlder || !cursor) return;
    isLoading = true;
    loadBtn.disabled = true;
    loadBtn.textContent = 'Đang tải tin nhắn cũ...';

    try {
      const page = await onLoadMore(cursor);
      if (!container.isConnected) return;

      const prevHeight = container.scrollHeight;
      const prevTop = container.scrollTop;

      const olderMessages = Array.isArray(page?.messages) ? page.messages : [];
      const moreRemaining = Boolean(page?.hasMore && page?.nextBeforeId);
      cursor = moreRemaining ? page.nextBeforeId : null;
      hasOlder = moreRemaining;

      const insertFrag = document.createDocumentFragment();
      if (!hasOlder && initialLetter && initialLetter.body) {
        insertFrag.append(buildInitialRow(initialLetter, viewerRole));
      }
      if (olderMessages.length) {
        insertFrag.append(buildMessagesFragment(olderMessages, viewerRole));
      }

      if (loadBar?.parentNode === container) {
        loadBar.after(insertFrag);
        if (!hasOlder) {
          loadBar.remove();
          detachScroll();
        }
      }

      // Keep the reader anchored cleanly on the message they were viewing.
      container.scrollTop = prevTop + (container.scrollHeight - prevHeight);
    } catch {
      if (loadBtn) loadBtn.textContent = 'Thử tải lại tin cũ';
    } finally {
      isLoading = false;
      if (loadBtn && hasOlder) {
        loadBtn.disabled = false;
        loadBtn.textContent = '↑ Tải tin nhắn cũ hơn';
      }
    }
  };

  const onScroll = () => {
    if (container.scrollTop <= 48) {
      loadOlder();
    }
  };

  loadBtn.addEventListener('click', loadOlder);
  container.addEventListener('scroll', onScroll, { passive: true });
  container._timelineCleanup = () => container.removeEventListener('scroll', onScroll);
}
