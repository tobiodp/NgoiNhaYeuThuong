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

function getDayKey(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function formatDateSeparator(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';

  const now = new Date();
  const todayKey = getDayKey(now.toISOString());
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = getDayKey(yesterday.toISOString());
  const targetKey = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

  if (targetKey === todayKey) return 'Hôm nay';
  if (targetKey === yesterdayKey) return 'Hôm qua';

  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getFullYear()}`;
}

function getAvatarLabel(senderLabel, senderType) {
  if (senderType === 'staff') return 'TC';
  if (senderType === 'student') return 'HS';
  const words = String(senderLabel || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  }
  return (words[0] || 'U').slice(0, 2).toUpperCase();
}

function canGroupMessages(prevItem, nextItem) {
  if (!prevItem || !nextItem) return false;
  if (prevItem.isInternal || nextItem.isInternal) return false;
  if (prevItem.isMine !== nextItem.isMine) return false;
  if (prevItem.senderLabel !== nextItem.senderLabel) return false;
  if (getDayKey(prevItem.createdAt) !== getDayKey(nextItem.createdAt)) return false;

  const t1 = new Date(prevItem.createdAt).getTime();
  const t2 = new Date(nextItem.createdAt).getTime();
  if (Number.isNaN(t1) || Number.isNaN(t2)) return false;
  return Math.abs(t2 - t1) <= 5 * 60 * 1000;
}

function buildDateSeparator(label) {
  const sep = document.createElement('div');
  sep.className = 'msg-date-sep';
  const span = document.createElement('span');
  span.textContent = label;
  sep.appendChild(span);
  return sep;
}

function buildMessageRow(item, { groupPos, showSenderName, showAvatar, showReceipt, viewerRole }) {
  const isStaffViewer = viewerRole === 'staff';
  const row = document.createElement('div');
  if (item.isInternal) {
    row.className = 'msg-row is-internal';
  } else {
    row.className = `msg-row ${item.isMine ? 'is-me' : 'is-other'} is-group-${groupPos}${item.isInitial ? ' is-initial-letter' : ''}`;
  }

  if (item.isInternal) {
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';

    const meta = document.createElement('div');
    meta.className = 'msg-internal-header';
    meta.textContent = `Ghi chú nội bộ · ${item.senderLabel} · ${formatShortTime(item.createdAt)}`;
    bubble.appendChild(meta);

    const bodyEl = document.createElement('div');
    bodyEl.className = 'msg-body';
    bodyEl.textContent = item.body;
    bubble.appendChild(bodyEl);

    row.appendChild(bubble);
    return row;
  }

  if (showSenderName && !item.isMine) {
    const nameEl = document.createElement('div');
    nameEl.className = 'msg-sender-name';
    nameEl.textContent = item.senderLabel;
    row.appendChild(nameEl);
  }

  const line = document.createElement('div');
  line.className = 'msg-line';

  if (!item.isMine) {
    const avatar = document.createElement('div');
    if (showAvatar) {
      const roleClass = item.senderType === 'staff' ? 'is-staff' : 'is-student';
      avatar.className = `msg-avatar ${roleClass}`;
      avatar.textContent = getAvatarLabel(item.senderLabel, item.senderType);
    } else {
      avatar.className = 'msg-avatar is-spacer';
      avatar.setAttribute('aria-hidden', 'true');
    }
    line.appendChild(avatar);
  }

  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';

  if (item.isInitial) {
    const tag = document.createElement('span');
    tag.className = 'msg-initial-tag';
    tag.textContent = 'Thư chia sẻ ban đầu';
    bubble.appendChild(tag);
  }

  const contentWrap = document.createElement('div');
  contentWrap.className = 'msg-content';

  const bodyEl = document.createElement('div');
  bodyEl.className = 'msg-body';
  bodyEl.textContent = item.body;
  contentWrap.appendChild(bodyEl);

  const timeEl = document.createElement('span');
  timeEl.className = 'msg-time';
  timeEl.textContent = formatShortTime(item.createdAt);
  contentWrap.appendChild(timeEl);

  bubble.appendChild(contentWrap);
  line.appendChild(bubble);
  row.appendChild(line);

  if (showReceipt && item.isMine) {
    const receipt = document.createElement('div');
    receipt.className = `msg-receipt ${item.readAt ? 'is-read' : ''}`.trim();
    if (item.readAt) {
      receipt.textContent = isStaffViewer
        ? `✓✓ Học sinh đã xem · ${formatShortTime(item.readAt)}`
        : `✓✓ Thầy/Cô đã xem · ${formatShortTime(item.readAt)}`;
    } else {
      receipt.textContent = '✓ Đã gửi';
    }
    row.appendChild(receipt);
  }

  return row;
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

  const isStaffViewer = viewerRole === 'staff';
  const currentMessages = [...(messages || [])];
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
  }

  const scrollBottomBtn = document.createElement('button');
  scrollBottomBtn.type = 'button';
  scrollBottomBtn.className = 'timeline-scroll-bottom hidden';
  scrollBottomBtn.title = 'Cuộn xuống tin mới nhất';
  scrollBottomBtn.setAttribute('aria-label', 'Cuộn xuống tin mới nhất');
  scrollBottomBtn.textContent = '↓';
  scrollBottomBtn.addEventListener('click', () => {
    container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  });

  function normalizeItems() {
    const list = [];
    if (!hasOlder && initialLetter && initialLetter.body) {
      list.push({
        senderType: 'student',
        senderLabel: initialLetter.senderLabel || (viewerRole === 'student' ? 'Bạn' : 'Học sinh'),
        isMine: !isStaffViewer,
        isInternal: false,
        isInitial: true,
        body: initialLetter.body,
        createdAt: initialLetter.createdAt,
        readAt: initialLetter.readAt || null
      });
    }

    for (const msg of currentMessages) {
      const isMine = isStaffViewer ? msg.senderType === 'staff' : msg.senderType === 'student';
      const defaultLabel = msg.senderType === 'staff' ? 'Thầy/Cô phụ trách' : 'Học sinh';
      list.push({
        senderType: msg.senderType,
        senderLabel: msg.senderLabel || (isMine ? (viewerRole === 'student' ? 'Bạn' : 'Thầy/Cô') : defaultLabel),
        isMine,
        isInternal: Boolean(msg.isInternal),
        isInitial: false,
        body: msg.body,
        createdAt: msg.createdAt,
        readAt: msg.readAt || null
      });
    }
    return list;
  }

  function updateScrollBtnVisibility() {
    const distFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    scrollBottomBtn.classList.toggle('hidden', distFromBottom <= 160);
  }

  function rebuildContent() {
    while (container.lastChild && container.lastChild !== loadBar) {
      container.removeChild(container.lastChild);
    }

    const items = normalizeItems();
    if (!items.length && !hasOlder) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.style.textAlign = 'center';
      empty.style.padding = '28px 0';
      empty.textContent = 'Chưa có tin nhắn trao đổi thêm.';
      container.append(empty);
      return;
    }

    let lastOutgoingIdx = -1;
    for (let i = items.length - 1; i >= 0; i -= 1) {
      if (items[i].isMine && !items[i].isInternal) {
        lastOutgoingIdx = i;
        break;
      }
    }

    const frag = document.createDocumentFragment();
    let lastDayKey = '';

    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      const dayKey = getDayKey(item.createdAt);
      if (dayKey && dayKey !== lastDayKey) {
        const sepLabel = formatDateSeparator(item.createdAt);
        if (sepLabel) {
          frag.append(buildDateSeparator(sepLabel));
        }
        lastDayKey = dayKey;
      }

      const prevSame = i > 0 && canGroupMessages(items[i - 1], item);
      const nextSame = i < items.length - 1 && canGroupMessages(item, items[i + 1]);

      let groupPos = 'single';
      if (prevSame && nextSame) groupPos = 'mid';
      else if (!prevSame && nextSame) groupPos = 'start';
      else if (prevSame && !nextSame) groupPos = 'end';

      frag.append(
        buildMessageRow(item, {
          groupPos,
          showSenderName: !prevSame,
          showAvatar: !nextSame,
          showReceipt: i === lastOutgoingIdx,
          viewerRole
        })
      );
    }

    frag.append(scrollBottomBtn);
    container.append(frag);
  }

  rebuildContent();
  container.scrollTop = container.scrollHeight;
  updateScrollBtnVisibility();

  const loadOlder = async () => {
    if (!hasOlder || isLoading || !cursor) return;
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

      if (olderMessages.length) {
        currentMessages.unshift(...olderMessages);
      }

      if (!hasOlder && loadBar?.parentNode === container) {
        loadBar.remove();
        loadBar = null;
      }

      rebuildContent();

      // Keep the reader anchored cleanly on the message they were viewing.
      container.scrollTop = prevTop + (container.scrollHeight - prevHeight);
      updateScrollBtnVisibility();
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
    updateScrollBtnVisibility();
    if (hasOlder && container.scrollTop <= 48) {
      loadOlder();
    }
  };

  if (loadBtn) {
    loadBtn.addEventListener('click', loadOlder);
  }
  container.addEventListener('scroll', onScroll, { passive: true });
  container._timelineCleanup = () => container.removeEventListener('scroll', onScroll);
}
