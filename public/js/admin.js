import {
  API_ENDPOINTS,
  MOOD_LABELS,
  PRIORITY_LABELS,
  ROLE_LABELS,
  STAFF_QUICK_REPLIES,
  STATUS_LABELS,
  UI_LABELS
} from './constants.js';
import { apiRequest, ensureCsrf, formatShortTime, formatTime, renderTimeline } from './api.js';
import { isNotifSoundEnabled, playNotificationChime, showMessageToast, toggleNotifSound } from './notif-sound.js';

const dashboard = document.getElementById('dashboard');
const whoEl = document.getElementById('who');

const headerBell = document.getElementById('adminHeaderBell');
const bellCount = document.getElementById('adminBellCount');
const adminSoundToggleBtn = document.getElementById('adminSoundToggleBtn');

const tabInboxBtn = document.getElementById('tabInboxBtn');
const tabStatsBtn = document.getElementById('tabStatsBtn');
const tabStaffBtn = document.getElementById('tabStaffBtn');
const viewInbox = document.getElementById('viewInbox');
const viewStats = document.getElementById('viewStats');
const viewStaff = document.getElementById('viewStaff');

const folderNav = document.getElementById('folderNav');
const searchInput = document.getElementById('searchInput');
const filterCategory = document.getElementById('filterCategory');
const refreshBtn = document.getElementById('refreshBtn');
const logoutBtn = document.getElementById('logoutBtn');
const lettersBox = document.getElementById('letters');
const detailBox = document.getElementById('detail');

const statsGrid = document.getElementById('statsGrid');
const statsCharts = document.getElementById('statsCharts');
const staffTableBody = document.getElementById('staffTableBody');
const createStaffForm = document.getElementById('createStaffForm');
const createStaffStatus = document.getElementById('createStaffStatus');

let currentUser = null;
let staffList = [];
let activeFolder = 'all';
let selectedLetterId = null;
let pollTimerId = null;
let searchDebounceId = null;
let adminEventSource = null;
let realtimeRefreshTimer = null;
let activeThreadState = null;
let lastUnreadTotal = null;

const BASE_TITLE = 'Quản trị | Ngôi nhà yêu thương';

function canManage() {
  return currentUser && (currentUser.role === 'admin' || currentUser.role === 'coordinator');
}

function isAdmin() {
  return currentUser && currentUser.role === 'admin';
}

function renderAdminSoundButton() {
  if (!adminSoundToggleBtn) return;
  const enabled = isNotifSoundEnabled();
  adminSoundToggleBtn.textContent = enabled ? '🔔 Âm báo: Bật' : '🔕 Âm báo: Tắt';
  adminSoundToggleBtn.classList.toggle('is-muted', !enabled);
}

adminSoundToggleBtn?.addEventListener('click', () => {
  const enabled = toggleNotifSound();
  renderAdminSoundButton();
  if (enabled) {
    playNotificationChime({ force: true });
  }
});

function showDashboard() {
  dashboard?.classList.remove('hidden');
  headerBell?.classList.remove('hidden');
  adminSoundToggleBtn?.classList.remove('hidden');
  renderAdminSoundButton();
  whoEl.textContent = `${currentUser.username} · ${ROLE_LABELS[currentUser.role] || currentUser.role}`;

  tabStatsBtn?.classList.toggle('hidden', !canManage());
  tabStaffBtn?.classList.toggle('hidden', !isAdmin());
}

function switchWorkspaceTab(tabName) {
  [tabInboxBtn, tabStatsBtn, tabStaffBtn].forEach((btn) => {
    btn?.classList.toggle('is-active', btn.dataset.workspaceTab === tabName);
  });
  viewInbox?.classList.toggle('hidden', tabName !== 'inbox');
  viewStats?.classList.toggle('hidden', tabName !== 'stats');
  viewStaff?.classList.toggle('hidden', tabName !== 'staff');

  if (tabName === 'stats') loadStats();
  if (tabName === 'staff') loadStaffUsers();
}

async function loadInboxSummary() {
  try {
    const { counters } = await apiRequest(API_ENDPOINTS.ADMIN_INBOX_SUMMARY);
    if (!counters) return;

    document.querySelectorAll('[data-folder-count]').forEach((el) => {
      const key = el.dataset.folderCount;
      const count = counters[key] ?? 0;
      el.textContent = String(count);
      el.classList.toggle('has-alert', (key === 'unread' || key === 'urgent') && count > 0);
    });

    const unreadTotal = counters.unread || 0;
    if (lastUnreadTotal !== null && unreadTotal > lastUnreadTotal) {
      playNotificationChime({ urgent: (counters.urgent || 0) > 0 });
    }
    lastUnreadTotal = unreadTotal;
    if (bellCount) {
      bellCount.textContent = unreadTotal > 99 ? '99+' : String(unreadTotal);
    }
    headerBell?.classList.toggle('has-unread', unreadTotal > 0);
    document.title = unreadTotal > 0 ? `(${unreadTotal}) ${BASE_TITLE}` : BASE_TITLE;
  } catch {}
}

async function loadAssignableStaff() {
  if (!canManage()) return;
  try {
    const data = await apiRequest(API_ENDPOINTS.ADMIN_STAFF);
    staffList = data.staff || [];
  } catch {}
}

async function loadLetters() {
  if (!lettersBox) return;
  try {
    const params = new URLSearchParams();
    if (activeFolder && activeFolder !== 'all') params.set('folder', activeFolder);
    if (filterCategory?.value) params.set('category', filterCategory.value);
    if (searchInput?.value.trim()) params.set('search', searchInput.value.trim());

    const query = params.toString() ? `?${params.toString()}` : '';
    const data = await apiRequest(`${API_ENDPOINTS.ADMIN_LETTERS}${query}`);

    if (!data.letters.length) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = UI_LABELS.EMPTY_LETTERS;
      lettersBox.replaceChildren(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of data.letters) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'thread-card';
      if (item.isUnreadForStaff) card.classList.add('is-unread');
      if (item.priority === 'urgent') card.classList.add('is-urgent');
      if (item.id === selectedLetterId) card.classList.add('is-selected');

      const top = document.createElement('div');
      top.className = 'thread-card-top';

      const title = document.createElement('span');
      title.className = 'thread-card-title';
      if (item.isUnreadForStaff) {
        const dot = document.createElement('span');
        dot.className = 'unread-dot';
        title.append(dot);
      }
      const titleText = document.createElement('span');
      titleText.textContent = item.category;
      title.append(titleText);

      const right = document.createElement('span');
      right.className = 'thread-card-right';
      if (item.unreadStudentMessages > 0) {
        const b = document.createElement('span');
        b.className = 'badge-new-sm';
        b.textContent = `+${item.unreadStudentMessages}`;
        right.append(b);
      } else if (item.priority === 'urgent') {
        const b = document.createElement('span');
        b.className = 'badge-urgent-sm';
        b.textContent = 'Khẩn';
        right.append(b);
      }
      const timeSpan = document.createElement('span');
      timeSpan.textContent = formatShortTime(item.lastStudentActivityAt || item.createdAt);
      right.append(timeSpan);

      top.append(title, right);

      const meta = document.createElement('div');
      meta.className = 'thread-card-meta';
      const leftMeta = document.createElement('span');
      leftMeta.textContent = item.assigneeUsername
        ? `#${item.reference} · ${item.assigneeUsername}`
        : `#${item.reference} · Chưa nhận`;

      const statusPill = document.createElement('span');
      statusPill.className = `status-pill pill-${item.status || 'new'}`;
      statusPill.textContent = STATUS_LABELS[item.status] || item.status;
      meta.append(leftMeta, statusPill);

      card.append(top, meta);
      card.addEventListener('click', () => openLetter(item.id));
      frag.append(card);
    }
    lettersBox.replaceChildren(frag);
  } catch (err) {
    lettersBox.textContent = err.message;
  }
}

async function openLetter(id) {
  selectedLetterId = id;
  activeThreadState = null;
  detailBox.innerHTML = `<p class="muted">${UI_LABELS.LOADING}</p>`;

  try {
    const data = await apiRequest(`${API_ENDPOINTS.ADMIN_LETTERS}/${id}`);
    const letter = data.letter;
    detailBox.innerHTML = '';

    const head = document.createElement('div');
    head.className = 'chat-pane-head';

    const titleBlock = document.createElement('div');
    const heading = document.createElement('h3');
    heading.textContent = `${letter.category} · #${letter.reference}`;
    const subMeta = document.createElement('p');
    subMeta.className = 'chat-pane-sub';
    const metaParts = [letter.studentLabel || 'Ẩn danh', formatTime(letter.createdAt)];
    if (letter.stressLevel && letter.stressLevel >= 4) {
      metaParts.push(`Mức căng thẳng ${letter.stressLevel}/5`);
    }
    subMeta.textContent = metaParts.join(' · ');
    titleBlock.append(heading, subMeta);

    const headActions = document.createElement('div');
    headActions.className = 'row-actions';

    if (!letter.assignedTo) {
      const claimBtn = document.createElement('button');
      claimBtn.type = 'button';
      claimBtn.className = 'btn-sm';
      claimBtn.textContent = 'Nhận xử lý';
      claimBtn.addEventListener('click', async () => {
        try {
          await apiRequest(`${API_ENDPOINTS.ADMIN_LETTERS}/${id}/claim`, { method: 'POST', body: '{}' });
          await Promise.all([loadInboxSummary(), loadLetters(), openLetter(id)]);
        } catch (err) {
          alert(err.message);
        }
      });
      headActions.append(claimBtn);
    }

    const unreadBtn = document.createElement('button');
    unreadBtn.type = 'button';
    unreadBtn.className = 'btn-secondary btn-sm';
    unreadBtn.textContent = 'Đánh dấu chưa đọc';
    unreadBtn.addEventListener('click', async () => {
      try {
        await apiRequest(`${API_ENDPOINTS.ADMIN_LETTERS}/${id}/unread`, { method: 'POST', body: '{}' });
        await Promise.all([loadInboxSummary(), loadLetters()]);
      } catch (err) {
        alert(err.message);
      }
    });
    headActions.append(unreadBtn);
    head.append(titleBlock, headActions);
    detailBox.append(head);

    if (letter.preferredContact) {
      const contact = document.createElement('p');
      contact.className = 'notice-info';
      contact.textContent = `Liên hệ học sinh cung cấp: ${letter.preferredContact}`;
      detailBox.append(contact);
    }

    // Compact 1-row inline bar for case controls
    const inlineBar = document.createElement('div');
    inlineBar.className = 'case-inline-bar';

    const statusGroup = document.createElement('div');
    statusGroup.className = 'case-inline-field';
    const statusLabel = document.createElement('label');
    statusLabel.textContent = 'Trạng thái';
    const statusSelect = document.createElement('select');
    Object.entries(STATUS_LABELS).forEach(([val, text]) => {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = text;
      statusSelect.append(opt);
    });
    statusSelect.value = letter.status;
    statusGroup.append(statusLabel, statusSelect);

    const priorityGroup = document.createElement('div');
    priorityGroup.className = 'case-inline-field';
    const priorityLabel = document.createElement('label');
    priorityLabel.textContent = 'Ưu tiên';
    const prioritySelect = document.createElement('select');
    Object.entries(PRIORITY_LABELS).forEach(([val, text]) => {
      const opt = document.createElement('option');
      opt.value = val;
      opt.textContent = text;
      prioritySelect.append(opt);
    });
    prioritySelect.value = letter.priority;
    priorityGroup.append(priorityLabel, prioritySelect);
    inlineBar.append(statusGroup, priorityGroup);

    let assignSelect = null;
    if (canManage()) {
      const assignGroup = document.createElement('div');
      assignGroup.className = 'case-inline-field';
      const assignLabel = document.createElement('label');
      assignLabel.textContent = 'Phụ trách';
      assignSelect = document.createElement('select');
      const emptyOpt = document.createElement('option');
      emptyOpt.value = '';
      emptyOpt.textContent = '-- Chưa giao --';
      assignSelect.append(emptyOpt);
      for (const staff of staffList) {
        const opt = document.createElement('option');
        opt.value = staff.id;
        opt.textContent = staff.username;
        assignSelect.append(opt);
      }
      assignSelect.value = letter.assignedTo || '';
      assignGroup.append(assignLabel, assignSelect);
      inlineBar.append(assignGroup);
    }

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'btn-secondary btn-sm';
    saveBtn.textContent = 'Lưu';
    const saveMsg = document.createElement('span');
    saveMsg.className = 'muted';

    saveBtn.addEventListener('click', async () => {
      try {
        const payload = {
          status: statusSelect.value,
          priority: prioritySelect.value
        };
        if (assignSelect) payload.assignedTo = assignSelect.value || null;
        await apiRequest(`${API_ENDPOINTS.ADMIN_LETTERS}/${id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });
        saveMsg.className = 'success';
        saveMsg.textContent = 'Đã lưu';
        await Promise.all([loadInboxSummary(), loadLetters()]);
      } catch (err) {
        saveMsg.className = 'error';
        saveMsg.textContent = err.message;
      }
    });

    inlineBar.append(saveBtn, saveMsg);

    const initialLetter = {
      senderLabel: letter.studentLabel || 'Học sinh',
      body: letter.message,
      createdAt: letter.createdAt
    };
    const fetchOlderMessages = (beforeId) =>
      apiRequest(`${API_ENDPOINTS.ADMIN_LETTERS}/${id}/messages?beforeId=${encodeURIComponent(beforeId)}`);

    const timeline = document.createElement('div');
    renderTimeline(timeline, letter.messages, {
      viewerRole: 'staff',
      initialLetter,
      hasMore: Boolean(letter.messagePage?.hasMore),
      nextBeforeId: letter.messagePage?.nextBeforeId || null,
      onLoadMore: fetchOlderMessages
    });

    const receiptFoot = document.createElement('div');
    receiptFoot.className = 'receipt-footnote';
    receiptFoot.textContent = letter.studentReadAt
      ? `Học sinh đã xem lúc ${formatTime(letter.studentReadAt)}`
      : 'Học sinh chưa mở xem phản hồi mới';

    // Dual-tab Composer
    let isInternalMode = false;
    const composerBox = document.createElement('div');
    composerBox.className = 'composer-box';

    const composerTabs = document.createElement('div');
    composerTabs.className = 'composer-tabs';

    const publicTabBtn = document.createElement('button');
    publicTabBtn.type = 'button';
    publicTabBtn.className = 'tab-btn composer-tab-public is-active';
    publicTabBtn.textContent = 'Trả lời học sinh';

    const internalTabBtn = document.createElement('button');
    internalTabBtn.type = 'button';
    internalTabBtn.className = 'tab-btn composer-tab-internal';
    internalTabBtn.textContent = 'Ghi chú nội bộ';

    composerTabs.append(publicTabBtn, internalTabBtn);

    const quickRow = document.createElement('div');
    quickRow.className = 'quick-reply-row';
    for (const tpl of STAFF_QUICK_REPLIES) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip-btn';
      chip.textContent = tpl.title;
      chip.addEventListener('click', () => {
        msgInput.value = tpl.text;
        msgInput.focus();
      });
      quickRow.append(chip);
    }

    const msgForm = document.createElement('form');
    const msgInput = document.createElement('textarea');
    msgInput.rows = 3;
    msgInput.required = true;
    msgInput.placeholder = 'Nhập phản hồi gửi học sinh...';

    const footerRow = document.createElement('div');
    footerRow.className = 'composer-footer-row';

    const sendStatus = document.createElement('span');
    sendStatus.className = 'muted';

    const sendBtn = document.createElement('button');
    sendBtn.type = 'submit';
    sendBtn.textContent = 'Gửi phản hồi';

    footerRow.append(sendStatus, sendBtn);

    const updateComposerMode = (internal) => {
      isInternalMode = internal;
      publicTabBtn.classList.toggle('is-active', !internal);
      internalTabBtn.classList.toggle('is-active', internal);
      composerBox.classList.toggle('is-internal-mode', internal);
      quickRow.classList.toggle('hidden', internal);
      msgInput.placeholder = internal
        ? 'Ghi chú trao đổi nội bộ giữa thầy cô (học sinh không thấy)...'
        : 'Nhập phản hồi gửi học sinh...';
      sendBtn.textContent = internal ? 'Lưu ghi chú' : 'Gửi phản hồi';
    };

    publicTabBtn.addEventListener('click', () => updateComposerMode(false));
    internalTabBtn.addEventListener('click', () => updateComposerMode(true));

    msgForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      sendStatus.className = 'muted';
      sendStatus.textContent = UI_LABELS.SENDING;

      try {
        const res = await apiRequest(`${API_ENDPOINTS.ADMIN_LETTERS}/${id}/messages`, {
          method: 'POST',
          body: JSON.stringify({
            message: msgInput.value,
            isInternal: isInternalMode
          })
        });
        msgInput.value = '';
        renderTimeline(timeline, res.messages, {
          viewerRole: 'staff',
          initialLetter,
          hasMore: Boolean(res.messagePage?.hasMore),
          nextBeforeId: res.messagePage?.nextBeforeId || null,
          onLoadMore: fetchOlderMessages
        });
        sendStatus.className = 'muted';
        sendStatus.textContent = isInternalMode ? 'Đã lưu ghi chú.' : 'Đã gửi phản hồi.';
        await Promise.all([loadInboxSummary(), loadLetters()]);
      } catch (err) {
        sendStatus.className = 'error';
        sendStatus.textContent = err.message;
      }
    });

    msgForm.append(msgInput, footerRow);
    composerBox.append(composerTabs, quickRow, msgForm);

    detailBox.append(inlineBar, timeline, receiptFoot, composerBox);
    activeThreadState = {
      letterId: id,
      timeline,
      receiptFoot,
      initialLetter,
      fetchOlderMessages
    };
    await Promise.all([loadInboxSummary(), loadLetters()]);
  } catch (err) {
    detailBox.innerHTML = `<p class="error">${err.message}</p>`;
  }
}

async function refreshOpenThreadInPlace(letterId) {
  if (!activeThreadState || activeThreadState.letterId !== letterId) return;
  try {
    const data = await apiRequest(`${API_ENDPOINTS.ADMIN_LETTERS}/${encodeURIComponent(letterId)}`);
    const letter = data.letter;
    if (!letter || !activeThreadState || activeThreadState.letterId !== letterId) return;

    const updatedInitial = {
      senderLabel: letter.studentLabel || 'Học sinh',
      body: letter.message,
      createdAt: letter.createdAt
    };
    activeThreadState.initialLetter = updatedInitial;

    renderTimeline(activeThreadState.timeline, letter.messages, {
      viewerRole: 'staff',
      initialLetter: updatedInitial,
      hasMore: Boolean(letter.messagePage?.hasMore),
      nextBeforeId: letter.messagePage?.nextBeforeId || null,
      onLoadMore: activeThreadState.fetchOlderMessages
    });

    activeThreadState.receiptFoot.textContent = letter.studentReadAt
      ? `Học sinh đã xem lúc ${formatTime(letter.studentReadAt)}`
      : 'Học sinh chưa mở xem phản hồi mới';
  } catch {}
}

function renderBarChart(title, rows, labelFormatter) {
  const card = document.createElement('div');
  card.className = 'chart-card';
  const h = document.createElement('h3');
  h.textContent = title;
  card.append(h);

  const list = document.createElement('div');
  list.className = 'chart-list';
  const max = Math.max(1, ...rows.map((r) => r.count));

  if (!rows.length) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'Chưa có dữ liệu thống kê.';
    list.append(p);
  } else {
    for (const r of rows) {
      const row = document.createElement('div');
      row.className = 'chart-bar-row';
      const head = document.createElement('div');
      head.className = 'chart-bar-head';
      const lbl = document.createElement('span');
      lbl.textContent = labelFormatter(r);
      const val = document.createElement('strong');
      val.textContent = String(r.count);
      head.append(lbl, val);

      const track = document.createElement('div');
      track.className = 'chart-bar-track';
      const fill = document.createElement('div');
      fill.className = 'chart-bar-fill';
      fill.style.width = `${Math.round((r.count / max) * 100)}%`;
      track.append(fill);

      row.append(head, track);
      list.append(row);
    }
  }

  card.append(list);
  return card;
}

async function loadStats() {
  if (!canManage() || !statsGrid || !statsCharts) return;
  try {
    const { stats } = await apiRequest(API_ENDPOINTS.ADMIN_STATS);
    const totals = stats?.totals;
    statsGrid.innerHTML = '';
    statsCharts.innerHTML = '';
    if (!totals) return;

    const kpis = [
      ['Tổng số thư', totals.total],
      ['Khẩn cấp', totals.openUrgent],
      ['Thư mới', totals.new],
      ['Đang xử lý', totals.reviewing],
      ['Đã chuyển hỗ trợ', totals.referred],
      ['Đã đóng', totals.closed]
    ];
    for (const [label, value] of kpis) {
      const box = document.createElement('div');
      box.className = 'stat-box';
      const strong = document.createElement('strong');
      strong.textContent = String(value);
      const span = document.createElement('span');
      span.textContent = label;
      box.append(strong, span);
      statsGrid.append(box);
    }

    statsCharts.append(
      renderBarChart('Theo chủ đề', stats.byCategory || [], (r) => r.category),
      renderBarChart('Theo cảm xúc', stats.byMood || [], (r) => MOOD_LABELS[r.mood] || r.mood)
    );
  } catch {}
}

async function loadStaffUsers() {
  if (!isAdmin() || !staffTableBody) return;
  try {
    const { users } = await apiRequest(API_ENDPOINTS.ADMIN_USERS);
    staffTableBody.innerHTML = '';
    for (const u of users) {
      const tr = document.createElement('tr');
      const tdUser = document.createElement('td');
      tdUser.textContent = u.username;
      const tdRole = document.createElement('td');
      tdRole.textContent = ROLE_LABELS[u.role] || u.role;

      const tdStatus = document.createElement('td');
      const statusSpan = document.createElement('span');
      statusSpan.className = `status-dot-label ${u.active ? '' : 'is-inactive'}`;
      statusSpan.textContent = u.active ? 'Hoạt động' : 'Đã khóa';
      tdStatus.append(statusSpan);

      const tdAction = document.createElement('td');
      if (u.id === currentUser.id) {
        tdAction.textContent = 'Đang đăng nhập';
        tdAction.className = 'muted';
      } else {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = u.active ? 'btn-danger btn-sm' : 'btn-secondary btn-sm';
        btn.textContent = u.active ? 'Khóa' : 'Mở lại';
        btn.addEventListener('click', async () => {
          try {
            await apiRequest(`${API_ENDPOINTS.ADMIN_USERS}/${u.id}/active`, {
              method: 'PATCH',
              body: JSON.stringify({ active: !u.active })
            });
            await Promise.all([loadStaffUsers(), loadAssignableStaff()]);
          } catch (err) {
            alert(err.message);
          }
        });
        tdAction.append(btn);
      }

      tr.append(tdUser, tdRole, tdStatus, tdAction);
      staffTableBody.append(tr);
    }
  } catch {}
}

createStaffForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(createStaffForm).entries());
  createStaffStatus.className = 'muted';
  createStaffStatus.textContent = UI_LABELS.SENDING;

  try {
    const res = await apiRequest(API_ENDPOINTS.ADMIN_USERS, {
      method: 'POST',
      body: JSON.stringify(data)
    });
    createStaffForm.reset();
    createStaffStatus.className = 'muted';
    createStaffStatus.textContent = `${res.message} (${res.user.username})`;
    await Promise.all([loadStaffUsers(), loadAssignableStaff()]);
  } catch (err) {
    createStaffStatus.className = 'error';
    createStaffStatus.textContent = err.message;
  }
});

folderNav?.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-folder]');
  if (!btn) return;
  activeFolder = btn.dataset.folder || 'all';
  folderNav.querySelectorAll('.folder-btn').forEach((b) => b.classList.remove('is-active'));
  btn.classList.add('is-active');
  loadLetters();
});

[tabInboxBtn, tabStatsBtn, tabStaffBtn].forEach((btn) => {
  btn?.addEventListener('click', () => {
    switchWorkspaceTab(btn.dataset.workspaceTab || 'inbox');
  });
});

filterCategory?.addEventListener('change', loadLetters);
refreshBtn?.addEventListener('click', () => Promise.all([loadInboxSummary(), loadLetters()]));
searchInput?.addEventListener('input', () => {
  clearTimeout(searchDebounceId);
  searchDebounceId = setTimeout(loadLetters, 220);
});

function disconnectAdminRealtime() {
  clearTimeout(realtimeRefreshTimer);
  if (adminEventSource) {
    adminEventSource.close();
    adminEventSource = null;
  }
}

function connectAdminRealtime() {
  if (typeof EventSource === 'undefined' || !currentUser) return;
  disconnectAdminRealtime();

  adminEventSource = new EventSource(API_ENDPOINTS.ADMIN_EVENTS);
  adminEventSource.addEventListener('update', (event) => {
    let payload = null;
    try {
      payload = JSON.parse(event.data || '{}');
    } catch {}

    if (payload?.type === 'letter_created' || payload?.type === 'student_replied') {
      playNotificationChime({ urgent: payload?.priority === 'urgent' });
      showMessageToast(
        payload.type === 'letter_created' ? 'Có lá thư chia sẻ mới' : 'Học sinh vừa nhắn phản hồi mới',
        payload.priority === 'urgent' ? 'Mức độ: Khẩn cấp' : ''
      );
    }

    clearTimeout(realtimeRefreshTimer);
    realtimeRefreshTimer = setTimeout(async () => {
      if (
        payload?.letterId &&
        payload.letterId === selectedLetterId &&
        ['student_replied', 'student_read', 'staff_replied', 'internal_note_added', 'letter_updated', 'letter_claimed'].includes(payload.type)
      ) {
        await refreshOpenThreadInPlace(payload.letterId);
      }
      await Promise.all([loadInboxSummary(), loadLetters()]);
    }, 120);
  });
}

logoutBtn?.addEventListener('click', async () => {
  clearInterval(pollTimerId);
  disconnectAdminRealtime();
  try {
    await apiRequest(API_ENDPOINTS.AUTH_LOGOUT, { method: 'POST', body: '{}' });
  } catch {}
  window.location.href = '/login';
});

window.addEventListener('beforeunload', () => {
  clearInterval(pollTimerId);
  disconnectAdminRealtime();
});

function startPolling() {
  clearInterval(pollTimerId);
  pollTimerId = setInterval(() => {
    if (!document.hidden && currentUser) {
      loadInboxSummary();
      loadLetters();
    }
  }, 60000);
}

async function bootstrap() {
  await ensureCsrf();
  try {
    const me = await apiRequest(API_ENDPOINTS.AUTH_ME);
    if (!me.user) {
      window.location.href = '/login';
      return;
    }
    if (me.user.role === 'student') {
      window.location.href = '/student';
      return;
    }
    currentUser = me.user;
    showDashboard();
    connectAdminRealtime();
    await Promise.all([loadAssignableStaff(), loadInboxSummary(), loadLetters()]);
    startPolling();
  } catch {
    window.location.href = '/login';
  }
}

bootstrap();
