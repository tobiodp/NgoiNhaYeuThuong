import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nyt-test-'));
process.env.NODE_ENV = 'test';
process.env.DB_CLIENT = 'sqlite';
process.env.SESSION_SECRET = crypto.randomBytes(48).toString('hex');
process.env.DATA_ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');
process.env.DATABASE_FILE = path.join(tempDir, 'test.sqlite');
process.env.SESSION_DB_FILE = ':memory:';
process.env.AI_PROVIDER = 'demo';
process.env.AI_API_KEY = '';

class TestClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookie = '';
    this.csrfToken = '';
  }

  async request(urlPath, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers = { ...(options.headers || {}) };
    if (this.cookie) headers.Cookie = this.cookie;
    if (options.body !== undefined && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    if (method !== 'GET' && !('X-CSRF-Token' in headers) && this.csrfToken) {
      headers['X-CSRF-Token'] = this.csrfToken;
    }

    const res = await fetch(`${this.baseUrl}${urlPath}`, {
      ...options,
      method,
      headers,
      redirect: 'manual'
    });

    const setCookie = res.headers.getSetCookie?.() || [];
    if (setCookie.length) {
      this.cookie = setCookie.map((c) => c.split(';')[0]).join('; ');
    }

    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {}

    return { status: res.status, text, json, headers: res.headers };
  }

  async initCsrf() {
    const res = await this.request('/api/csrf');
    assert.equal(res.status, 200);
    this.csrfToken = res.json.csrfToken;
    return this.csrfToken;
  }
}

let server;
let baseUrl;
let db;
let convertPlaceholders;
let authService;
let aiService;
let letterService;
let realtimeService;

let sharedStuClient;
let sharedAdminClient;

before(async () => {
  const [{ default: app }, dbMod, authMod, aiMod, letterMod, rtMod] = await Promise.all([
    import('../src/app.js'),
    import('../src/config/database.config.js'),
    import('../src/services/auth.service.js'),
    import('../src/services/ai.service.js'),
    import('../src/services/letter.service.js'),
    import('../src/services/realtime.service.js')
  ]);

  db = dbMod.db;
  convertPlaceholders = dbMod.convertPlaceholders;
  await dbMod.initDatabase();
  authService = authMod.authService;
  aiService = aiMod.aiService;
  letterService = letterMod.letterService;
  realtimeService = rtMod.realtimeService;

  await authService.createStaffUser({
    username: 'admin_test',
    password: 'AdminTestPassword@2026',
    role: 'admin'
  });
  await authService.createStaffUser({
    username: 'responder_test',
    password: 'ResponderPassword@2026',
    role: 'responder'
  });

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  realtimeService?.closeAll();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (db) {
    await db.close();
  }
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Ngôi nhà yêu thương N-layer integration tests', () => {
  it('renders separated public SSR pages with 200 OK, protects /student and /admin via /login, and redirects /lookup to /', async () => {
    const publicPages = ['/', '/handbook', '/assessment', '/diary', '/ai-chat', '/login', '/relax'];
    for (const p of publicPages) {
      const res = await fetch(`${baseUrl}${p}`);
      assert.equal(res.status, 200, `Expected 200 for ${p}`);
      const html = await res.text();
      assert.match(html, /Ngôi nhà yêu thương/);
      assert.match(html, /animations\.css/);
      assert.match(html, /mood-theme\.js/);
      assert.match(html, /ambient-bg\.js/);
      assert.match(html, /student-notifications\.js/);
      assert.match(html, /studentHeaderBell/);
      assert.match(html, /studentNotifPopover/);
      assert.match(html, /ambientCanvas/);
      assert.match(html, /bgEffectsToggle/);
      assert.match(html, /data-mood-switch/);
      assert.match(html, /mascotWidget/);
      assert.equal(html.includes('href="/admin"'), false);

      if (p === '/') {
        assert.match(html, /anonInboxSection/);
        assert.match(html, /PHQ-9/);
        assert.match(html, /GAD-7/);
        assert.match(html, /DASS-21/);
        assert.equal(html.includes('Tra cứu mã'), false);
      }
      if (p === '/handbook') {
        assert.match(html, /handbookWorkspace/);
        assert.match(html, /hbTickerViewport/);
        assert.match(html, /hbTickerTrack/);
        assert.match(html, /hbArticleModal/);
        assert.match(html, /hbArticlesData/);
        assert.match(html, /tuoi-day-thi-vong-xoan-tieu-cuc/);
        assert.match(html, /bay-dau-hieu-cha-me-can-luu-y/);
        assert.match(html, /https:\/\/images\.pexels\.com\/photos\/7176026\//);
        assert.doesNotMatch(html, /hbTickerToggle/);
        assert.doesNotMatch(html, /\/images\/handbook\//);
      }
      if (p === '/login') {
        assert.match(html, /unifiedLoginForm/);
        assert.match(html, /studentRegisterForm/);
      }
      if (p === '/assessment') {
        assert.match(html, /assessmentWorkspace/);
        assert.match(html, /assessment\.css/);
      }
      if (p === '/diary') {
        assert.match(html, /diaryWorkspace/);
        assert.match(html, /diary\.css/);
      }
      if (p === '/relax') {
        assert.match(html, /lofiToggleBtn/);
        assert.match(html, /Lo-fi/);
        assert.match(html, /podcastSection/);
        assert.match(html, /podcastGrid/);
        assert.match(html, /Hêu Podcast/);
        assert.match(html, /zDQ4f3gKqyQ/);
        const cspHeader = res.headers.get('content-security-policy') || '';
        assert.equal(cspHeader.includes('https://www.youtube-nocookie.com'), true);
      }
    }

    for (const protectedPath of ['/student', '/admin']) {
      const guestRedirect = await fetch(`${baseUrl}${protectedPath}`, { redirect: 'manual' });
      assert.equal(guestRedirect.status, 302, `Expected 302 redirect to /login for guest ${protectedPath}`);
      assert.equal(guestRedirect.headers.get('location'), '/login');
    }

    const legacyLookup = await fetch(`${baseUrl}/lookup`, { redirect: 'manual' });
    assert.equal(legacyLookup.status, 302);
    assert.equal(legacyLookup.headers.get('location'), '/');
  });

  it('rejects missing or wrong-length CSRF tokens with 403', async () => {
    const client = new TestClient(baseUrl);
    await client.initCsrf();

    const noToken = await client.request('/api/public/letters', {
      method: 'POST',
      headers: { 'X-CSRF-Token': '' },
      body: JSON.stringify({ category: 'Áp lực học tập', message: 'Nội dung kiểm tra CSRF dài hơn 15 ký tự.' })
    });
    assert.equal(noToken.status, 403);

    const shortToken = await client.request('/api/public/letters', {
      method: 'POST',
      headers: { 'X-CSRF-Token': 'short' },
      body: JSON.stringify({ category: 'Áp lực học tập', message: 'Nội dung kiểm tra CSRF dài hơn 15 ký tự.' })
    });
    assert.equal(shortToken.status, 403);
  });

  it('encrypts anonymous letters, flags crisis priority, and supports 2-way secret-code lookup', async () => {
    const anonClient = new TestClient(baseUrl);
    await anonClient.initCsrf();

    const plainText = 'Em đang thấy quá áp lực và đôi lúc muốn tự tử vì không ai hiểu.';
    const createRes = await anonClient.request('/api/public/letters', {
      method: 'POST',
      body: JSON.stringify({
        category: 'Áp lực học tập',
        message: plainText,
        mood: 'overwhelmed',
        stressLevel: 5,
        supportNeed: 'listen'
      })
    });

    assert.equal(createRes.status, 201);
    assert.equal(createRes.json.priority, 'urgent');
    assert.equal(createRes.json.crisisDetected, true);
    assert.match(createRes.json.secretCode, /^NYT-/);

    const rawRow = await db.get('SELECT body_cipher, secret_code_hash FROM letters WHERE id = ?', [createRes.json.id]);
    assert.ok(rawRow);
    assert.equal(rawRow.body_cipher.includes(plainText), false);
    assert.notEqual(rawRow.secret_code_hash, createRes.json.secretCode);

    const badLookup = await anonClient.request('/api/public/letters/lookup', {
      method: 'POST',
      body: JSON.stringify({ secretCode: 'NYT-0000-0000-0000' })
    });
    assert.equal(badLookup.status, 404);

    const goodLookup = await anonClient.request('/api/public/letters/lookup', {
      method: 'POST',
      body: JSON.stringify({ secretCode: createRes.json.secretCode })
    });
    assert.equal(goodLookup.status, 200);
    assert.equal(goodLookup.json.letter.message, plainText);

    const replyRes = await anonClient.request('/api/public/letters/lookup/reply', {
      method: 'POST',
      body: JSON.stringify({
        secretCode: createRes.json.secretCode,
        message: 'Em vừa bình tĩnh lại một chút rồi ạ.'
      })
    });
    assert.equal(replyRes.status, 201);
    assert.equal(replyRes.json.messages.length, 1);

    const deviceInboxRes = await anonClient.request('/api/public/letters/device-inbox', {
      method: 'POST',
      body: JSON.stringify({ secretCodes: [createRes.json.secretCode] })
    });
    assert.equal(deviceInboxRes.status, 200);
    assert.equal(deviceInboxRes.json.letters.length, 1);
    assert.equal(deviceInboxRes.json.letters[0].hasStaffReply, false);
  });

  it('supports student registration, anonymous toggle, admin reply vs internal note isolation, assignment, and deletion', async () => {
    const studentClient = new TestClient(baseUrl);
    await studentClient.initCsrf();

    const regRes = await studentClient.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'student_may',
        nickname: 'Mây Xanh',
        password: 'StudentPass@2026'
      })
    });
    assert.equal(regRes.status, 201);
    studentClient.csrfToken = regRes.json.csrfToken;
    assert.equal(regRes.json.user.role, 'student');

    const letterRes = await studentClient.request('/api/public/letters', {
      method: 'POST',
      body: JSON.stringify({
        category: 'Tình bạn',
        message: 'Em bị bạn thân hiểu lầm cả tuần nay nên rất buồn.',
        mood: 'sad',
        stressLevel: 4,
        supportNeed: 'advice',
        isAnonymous: true
      })
    });
    assert.equal(letterRes.status, 201);
    const letterId = letterRes.json.id;

    const adminClient = new TestClient(baseUrl);
    await adminClient.initCsrf();
    const adminLogin = await adminClient.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: 'admin_test',
        password: 'AdminTestPassword@2026',
        scope: 'admin'
      })
    });
    assert.equal(adminLogin.status, 200);
    adminClient.csrfToken = adminLogin.json.csrfToken;

    const detailForAdmin = await adminClient.request(`/api/admin/letters/${letterId}`);
    assert.equal(detailForAdmin.status, 200);
    assert.equal(detailForAdmin.json.letter.studentLabel, 'Ẩn danh');

    const publicReply = await adminClient.request(`/api/admin/letters/${letterId}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        message: 'Cô đã đọc chia sẻ của em. Khi nào sẵn sàng em kể thêm nhé.',
        isInternal: false
      })
    });
    assert.equal(publicReply.status, 201);

    const internalNote = await adminClient.request(`/api/admin/letters/${letterId}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        message: 'Ghi chú nội bộ: chuyển cô Linh theo dõi thêm tuần này.',
        isInternal: true
      })
    });
    assert.equal(internalNote.status, 201);
    assert.equal(internalNote.json.messages.length, 2);

    const studentDetail = await studentClient.request(`/api/student/letters/${letterId}`);
    assert.equal(studentDetail.status, 200);
    assert.equal(studentDetail.json.letter.messages.length, 1);
    assert.equal(studentDetail.json.letter.messages[0].body.includes('Cô đã đọc'), true);

    const deviceInboxAfterStaff = await adminClient.request('/api/public/letters/device-inbox', {
      method: 'POST',
      body: JSON.stringify({ secretCodes: [letterRes.json.secretCode] })
    });
    assert.equal(deviceInboxAfterStaff.status, 200);
    assert.equal(deviceInboxAfterStaff.json.letters[0].hasStaffReply, true);
    assert.equal(deviceInboxAfterStaff.json.letters[0].replyCount, 1);

    const staffList = await adminClient.request('/api/admin/staff');
    assert.equal(staffList.status, 200);
    const responder = staffList.json.staff.find((s) => s.username === 'responder_test');
    assert.ok(responder);

    const assignRes = await adminClient.request(`/api/admin/letters/${letterId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'referred', assignedTo: responder.id })
    });
    assert.equal(assignRes.status, 200);

    const statsRes = await adminClient.request('/api/admin/stats');
    assert.equal(statsRes.status, 200);
    assert.ok(statsRes.json.stats.totals.total >= 2);

    const delRes = await studentClient.request(`/api/student/letters/${letterId}`, {
      method: 'DELETE'
    });
    assert.equal(delRes.status, 200);
  });

  it('runs AI chat in demo mode, triggers crisis hotlines, and escalates conversation to mailbox', async () => {
    const aiClient = new TestClient(baseUrl);
    await aiClient.initCsrf();

    const normalChat = await aiClient.request('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        message: 'Em đang rất áp lực chuyện thi cử sắp tới',
        history: [],
        mood: 'anxious'
      })
    });
    assert.equal(normalChat.status, 200);
    assert.equal(normalChat.json.isDemoMode, true);
    assert.equal(normalChat.json.crisisDetected, false);
    assert.ok(normalChat.json.reply.length > 20);

    const crisisChat = await aiClient.request('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        message: 'Em mệt mỏi quá không muốn sống nữa',
        history: [{ role: 'user', content: 'Em đang áp lực' }],
        mood: 'overwhelmed'
      })
    });
    assert.equal(crisisChat.status, 200);
    assert.equal(crisisChat.json.crisisDetected, true);
    assert.ok(crisisChat.json.hotlines.some((h) => h.number === '111'));

    const escalateRes = await aiClient.request('/api/ai/escalate', {
      method: 'POST',
      body: JSON.stringify({
        history: [
          { role: 'user', content: 'Em đang rất áp lực thi cử' },
          { role: 'assistant', content: normalChat.json.reply }
        ],
        note: 'Em muốn thầy cô đọc giúp em đoạn này.',
        category: 'Áp lực học tập',
        mood: 'anxious'
      })
    });
    assert.equal(escalateRes.status, 201);
    assert.match(escalateRes.json.secretCode, /^NYT-/);
  });

  it('resolves default Gemini AI Studio endpoint and respects custom baseUrl', () => {
    const defaultUrl = aiService.resolveGeminiEndpoint();
    assert.equal(
      defaultUrl,
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent'
    );

    const customUrl = aiService.resolveGeminiEndpoint({
      model: 'gemini-2.5-flash',
      baseUrl: 'https://aiplatform.googleapis.com/v1/publishers/google'
    });
    assert.equal(
      customUrl,
      'https://aiplatform.googleapis.com/v1/publishers/google/models/gemini-2.5-flash:generateContent'
    );
  });

  it('supports Mail+Messenger inbox counters, read receipts, responder claiming, and admin staff management', async () => {
    const anonClient = new TestClient(baseUrl);
    await anonClient.initCsrf();
    const created = await anonClient.request('/api/public/letters', {
      method: 'POST',
      body: JSON.stringify({
        category: 'Gia đình',
        message: 'Em đang buồn chuyện gia đình nên muốn được thầy cô lắng nghe.',
        mood: 'sad',
        stressLevel: 4,
        supportNeed: 'listen'
      })
    });
    assert.equal(created.status, 201);
    const letterId = created.json.id;
    const secretCode = created.json.secretCode;

    // Login responder_test
    const respClient = new TestClient(baseUrl);
    await respClient.initCsrf();
    const respLogin = await respClient.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: 'responder_test',
        password: 'ResponderPassword@2026',
        scope: 'admin'
      })
    });
    assert.equal(respLogin.status, 200);
    respClient.csrfToken = respLogin.json.csrfToken;

    // Responder sees unassigned letter & inbox summary counters
    const summaryBefore = await respClient.request('/api/admin/inbox-summary');
    assert.equal(summaryBefore.status, 200);
    assert.ok(summaryBefore.json.counters.unassigned >= 1);
    assert.ok(summaryBefore.json.counters.unread >= 1);

    // Responder claims the letter -> marks read and claims ownership
    const claimRes = await respClient.request(`/api/admin/letters/${letterId}/claim`, {
      method: 'POST',
      body: '{}'
    });
    assert.equal(claimRes.status, 200);

    // Responder replies to student
    const staffReply = await respClient.request(`/api/admin/letters/${letterId}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        message: 'Thầy đã nhận được thư của em rồi, em kể thêm nhé.',
        isInternal: false
      })
    });
    assert.equal(staffReply.status, 201);
    assert.equal(staffReply.json.messages[0].readAt, null);

    // Device inbox shows 1 unread staff reply and staffReadAt set
    const inboxBeforeRead = await anonClient.request('/api/public/letters/device-inbox', {
      method: 'POST',
      body: JSON.stringify({ secretCodes: [secretCode] })
    });
    assert.equal(inboxBeforeRead.status, 200);
    assert.equal(inboxBeforeRead.json.letters[0].unreadStaffReplies, 1);
    assert.ok(inboxBeforeRead.json.letters[0].staffReadAt);

    // Student opens the letter -> clears unreadStaffReplies and sets readAt on staff message
    const lookupRes = await anonClient.request('/api/public/letters/lookup', {
      method: 'POST',
      body: JSON.stringify({ secretCode })
    });
    assert.equal(lookupRes.status, 200);
    assert.ok(lookupRes.json.letter.studentReadAt);

    const inboxAfterRead = await anonClient.request('/api/public/letters/device-inbox', {
      method: 'POST',
      body: JSON.stringify({ secretCodes: [secretCode] })
    });
    assert.equal(inboxAfterRead.json.letters[0].unreadStaffReplies, 0);

    // Responder opens detail -> sees studentReadAt and message readAt ("Học sinh đã xem")
    const detailAfter = await respClient.request(`/api/admin/letters/${letterId}`);
    assert.equal(detailAfter.status, 200);
    assert.ok(detailAfter.json.letter.studentReadAt);
    assert.ok(detailAfter.json.letter.messages[0].readAt);

    // Mark unread flips isUnreadForStaff back to true
    const unreadRes = await respClient.request(`/api/admin/letters/${letterId}/unread`, {
      method: 'POST',
      body: '{}'
    });
    assert.equal(unreadRes.status, 200);
    const unreadList = await respClient.request('/api/admin/letters?folder=unread');
    assert.ok(unreadList.json.letters.some((l) => l.id === letterId));

    // Responder cannot access /api/admin/users
    const forbiddenUsers = await respClient.request('/api/admin/users');
    assert.equal(forbiddenUsers.status, 403);

    // Admin creates second responder, checks second responder gets 403 on claimed letter, and disables them
    const adminClient = new TestClient(baseUrl);
    await adminClient.initCsrf();
    const adminLogin = await adminClient.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: 'admin_test',
        password: 'AdminTestPassword@2026',
        scope: 'admin'
      })
    });
    adminClient.csrfToken = adminLogin.json.csrfToken;

    const createStaff = await adminClient.request('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify({
        username: 'responder_two',
        password: 'ResponderTwo@2026',
        role: 'responder'
      })
    });
    assert.equal(createStaff.status, 201);
    const secondId = createStaff.json.user.id;

    const resp2 = new TestClient(baseUrl);
    await resp2.initCsrf();
    const resp2Login = await resp2.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: 'responder_two',
        password: 'ResponderTwo@2026',
        scope: 'admin'
      })
    });
    assert.equal(resp2Login.status, 200);
    const blockedDetail = await resp2.request(`/api/admin/letters/${letterId}`);
    assert.equal(blockedDetail.status, 403);

    const disableRes = await adminClient.request(`/api/admin/users/${secondId}/active`, {
      method: 'PATCH',
      body: JSON.stringify({ active: false })
    });
    assert.equal(disableRes.status, 200);
    assert.equal(disableRes.json.user.active, 0);
  });

  it('encrypts private student diary entries, enforces strict isolation, and allows voluntary sharing', async () => {
    const studentClient = new TestClient(baseUrl);
    await studentClient.initCsrf();
    const reg = await studentClient.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'student_diary_01',
        nickname: 'Nắng Nhỏ',
        password: 'DiaryPass@2026'
      })
    });
    assert.equal(reg.status, 201);
    studentClient.csrfToken = reg.json.csrfToken;

    const plainBody = 'Hôm nay em học toán xong và tự thưởng một ly trà ấm rất dễ chịu.';
    const createRes = await studentClient.request('/api/student/diary', {
      method: 'POST',
      body: JSON.stringify({
        entryDate: '2026-11-27',
        title: 'Ngày dịu nhẹ',
        body: plainBody,
        gratitude: 'Cơn gió mát buổi chiều',
        mood: 'calm',
        paperTheme: 'botanical',
        stickers: ['🌱', '🍵']
      })
    });
    assert.equal(createRes.status, 201);
    const entryId = createRes.json.entry.id;
    assert.equal(createRes.json.entry.body, plainBody);
    assert.deepEqual(createRes.json.entry.stickers, ['🌱', '🍵']);

    const rawDiaryRow = await db.get('SELECT body_cipher FROM diary_entries WHERE id = ?', [entryId]);
    assert.ok(rawDiaryRow);
    assert.equal(rawDiaryRow.body_cipher.includes(plainBody), false);

    // Admin/staff cannot read student private diary
    const adminClient = new TestClient(baseUrl);
    await adminClient.initCsrf();
    const adminLogin = await adminClient.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username: 'admin_test', password: 'AdminTestPassword@2026', scope: 'admin' })
    });
    assert.equal(adminLogin.status, 200);
    const blockedAdmin = await adminClient.request('/api/student/diary');
    assert.equal(blockedAdmin.status, 403);

    // Share voluntarily to mailbox
    const shareRes = await studentClient.request(`/api/student/diary/${entryId}/share`, {
      method: 'POST',
      body: JSON.stringify({ category: 'Cảm xúc cá nhân', isAnonymous: true })
    });
    assert.equal(shareRes.status, 201);
    assert.match(shareRes.json.secretCode, /^NYT-/);

    const delRes = await studentClient.request(`/api/student/diary/${entryId}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);

    // Blank title defaults to formatted entryDate
    const untitledRes = await studentClient.request('/api/student/diary', {
      method: 'POST',
      body: JSON.stringify({
        entryDate: '2026-11-27',
        title: '   ',
        body: 'Trang nhật ký không cần đặt tiêu đề vẫn lưu bình thường.',
        mood: 'tired'
      })
    });
    assert.equal(untitledRes.status, 201);
    assert.equal(untitledRes.json.entry.title, 'Nhật ký ngày 27/11/2026');
  });

  it('scores PHQ-9 (with item 9 safety trigger), GAD-7, DASS-21 subscales (x2), and non-repetitive AI coaching', async () => {
    const client = new TestClient(baseUrl);
    await client.initCsrf();

    const catalogRes = await client.request('/api/assessments/catalog');
    assert.equal(catalogRes.status, 200);
    assert.ok(catalogRes.json.tools.phq9);
    assert.ok(catalogRes.json.tools.gad7);
    assert.ok(catalogRes.json.tools.dass21);

    // PHQ-9 with only item 9 = 1 -> totalScore = 1, crisisFlag MUST be true
    const phqRes = await client.request('/api/assessments/submit', {
      method: 'POST',
      body: JSON.stringify({
        testId: 'phq9',
        answers: [0, 0, 0, 0, 0, 0, 0, 0, 1]
      })
    });
    assert.equal(phqRes.status, 201);
    assert.equal(phqRes.json.totalScore, 1);
    assert.equal(phqRes.json.crisisFlag, true);
    assert.ok(phqRes.json.hotlines.some((h) => h.number === '111'));

    // GAD-7: 7 items * 2 = 14 (moderate)
    const gadRes = await client.request('/api/assessments/submit', {
      method: 'POST',
      body: JSON.stringify({
        testId: 'gad7',
        answers: [2, 2, 2, 2, 2, 2, 2]
      })
    });
    assert.equal(gadRes.status, 201);
    assert.equal(gadRes.json.totalScore, 14);
    assert.equal(gadRes.json.overallLevel, 'moderate');

    // DASS-21: each subscale sum * 2. All 2 -> 7*2*2 = 28 per subscale (all high/severe)
    const dassAnswers = Array(21).fill(2);
    const dassRes = await client.request('/api/assessments/submit', {
      method: 'POST',
      body: JSON.stringify({ testId: 'dass21', answers: dassAnswers })
    });
    assert.equal(dassRes.status, 201);
    assert.equal(dassRes.json.subscales.length, 3);
    assert.equal(dassRes.json.subscales[0].score, 28);
    assert.equal(dassRes.json.subscales[1].score, 28);
    assert.equal(dassRes.json.subscales[2].score, 28);

    // Share GAD-7 result to mailbox
    const shareRes = await client.request('/api/assessments/share', {
      method: 'POST',
      body: JSON.stringify({
        testId: 'gad7',
        answers: [2, 2, 2, 2, 2, 2, 2],
        note: 'Em lo âu trước kỳ thi nên muốn xin lời khuyên.'
      })
    });
    assert.equal(shareRes.status, 201);
    assert.match(shareRes.json.secretCode, /^NYT-/);

    // Multi-turn AI responses must vary and provide actionable bullets
    const turn1 = await client.request('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        message: 'Em rất áp lực chuyện ôn thi cuối kỳ',
        history: [],
        mood: 'anxious'
      })
    });
    assert.equal(turn1.status, 200);
    assert.match(turn1.json.reply, /•/);

    const turn2 = await client.request('/api/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        message: 'Em vẫn thấy áp lực ôn thi môn toán quá',
        history: [
          { role: 'user', content: 'Em rất áp lực chuyện ôn thi cuối kỳ' },
          { role: 'assistant', content: turn1.json.reply }
        ],
        mood: 'anxious'
      })
    });
    assert.equal(turn2.status, 200);
    assert.notEqual(turn2.json.reply, turn1.json.reply);
    assert.match(turn2.json.reply, /•/);
  });

  it('paginates long message histories (25 newest first, scroll up loads older batches)', async () => {
    const stuClient = new TestClient(baseUrl);
    await stuClient.initCsrf();
    const reg = await stuClient.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        username: 'student_scroll_01',
        nickname: 'Sóng Nhỏ',
        password: 'ScrollPass@2026'
      })
    });
    assert.equal(reg.status, 201);
    stuClient.csrfToken = reg.json.csrfToken;

    const createRes = await stuClient.request('/api/public/letters', {
      method: 'POST',
      body: JSON.stringify({
        category: 'Áp lực học tập',
        message: 'Thư kiểm tra phân trang lịch sử trò chuyện dài.',
        mood: 'tired',
        isAnonymous: true
      })
    });
    assert.equal(createRes.status, 201);
    const letterId = createRes.json.id;
    const secretCode = createRes.json.secretCode;

    const adminClient = new TestClient(baseUrl);
    await adminClient.initCsrf();
    const adminLogin = await adminClient.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: 'admin_test',
        password: 'AdminTestPassword@2026',
        scope: 'admin'
      })
    });
    assert.equal(adminLogin.status, 200);
    adminClient.csrfToken = adminLogin.json.csrfToken;

    // Insert 35 chronological messages directly so we verify exact cursor ordering across 25 + 10 split.
    const { cryptoService } = await import('../src/services/crypto.service.js');
    for (let i = 1; i <= 35; i += 1) {
      const enc = cryptoService.encryptText(`Tin nhắn số ${String(i).padStart(2, '0')}`);
      const ts = new Date(Date.UTC(2026, 10, 27, 10, 0, i)).toISOString();
      await db.run(
        `
          INSERT INTO letter_messages (id, letter_id, sender_type, sender_id, is_internal, body_cipher, body_iv, body_tag, created_at)
          VALUES (?, ?, ?, NULL, 0, ?, ?, ?, ?)
        `,
        [
          crypto.randomUUID(),
          letterId,
          i % 2 === 0 ? 'staff' : 'student',
          enc.cipher,
          enc.iv,
          enc.tag,
          ts
        ]
      );
    }

    // 1. Admin opens detail -> gets latest 25 (11..35) + hasMore: true
    const adminDetail = await adminClient.request(`/api/admin/letters/${letterId}`);
    assert.equal(adminDetail.status, 200);
    assert.equal(adminDetail.json.letter.messages.length, 25);
    assert.equal(adminDetail.json.letter.messages[0].body, 'Tin nhắn số 11');
    assert.equal(adminDetail.json.letter.messages[24].body, 'Tin nhắn số 35');
    assert.equal(adminDetail.json.letter.messagePage.hasMore, true);

    const adminOlder = await adminClient.request(
      `/api/admin/letters/${letterId}/messages?beforeId=${encodeURIComponent(adminDetail.json.letter.messagePage.nextBeforeId)}`
    );
    assert.equal(adminOlder.status, 200);
    assert.equal(adminOlder.json.messages.length, 10);
    assert.equal(adminOlder.json.messages[0].body, 'Tin nhắn số 01');
    assert.equal(adminOlder.json.messages[9].body, 'Tin nhắn số 10');
    assert.equal(adminOlder.json.hasMore, false);

    // 2. Student detail + older page
    const stuDetail = await stuClient.request(`/api/student/letters/${letterId}`);
    assert.equal(stuDetail.status, 200);
    assert.equal(stuDetail.json.letter.messages.length, 25);
    assert.equal(stuDetail.json.letter.messagePage.hasMore, true);
    const stuOlder = await stuClient.request(
      `/api/student/letters/${letterId}/messages?beforeId=${encodeURIComponent(stuDetail.json.letter.messagePage.nextBeforeId)}`
    );
    assert.equal(stuOlder.status, 200);
    assert.equal(stuOlder.json.messages.length, 10);
    assert.equal(stuOlder.json.hasMore, false);

    // 3. Anonymous secret-code lookup + older page
    const anonClient = new TestClient(baseUrl);
    await anonClient.initCsrf();
    const anonDetail = await anonClient.request('/api/public/letters/lookup', {
      method: 'POST',
      body: JSON.stringify({ secretCode })
    });
    assert.equal(anonDetail.status, 200);
    assert.equal(anonDetail.json.letter.messages.length, 25);
    assert.equal(anonDetail.json.letter.messagePage.hasMore, true);
    const anonOlder = await anonClient.request('/api/public/letters/lookup/messages', {
      method: 'POST',
      body: JSON.stringify({
        secretCode,
        beforeId: anonDetail.json.letter.messagePage.nextBeforeId
      })
    });
    assert.equal(anonOlder.status, 200);
    assert.equal(anonOlder.json.messages.length, 10);
    assert.equal(anonOlder.json.hasMore, false);
  });

  it('supports unified /login page with automatic role-based routing for students, responders, and admins', async () => {
    // 1. Student logs in without scope -> redirectTo /student
    const stuClient = new TestClient(baseUrl);
    await stuClient.initCsrf();
    const stuLogin = await stuClient.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: 'student_may',
        password: 'StudentPass@2026'
      })
    });
    assert.equal(stuLogin.status, 200);
    assert.equal(stuLogin.json.user.role, 'student');
    assert.equal(stuLogin.json.redirectTo, '/student');
    stuClient.csrfToken = stuLogin.json.csrfToken;
    sharedStuClient = stuClient;

    const stuPage = await stuClient.request('/student');
    assert.equal(stuPage.status, 200);
    assert.match(stuPage.text, /studentDashboard/);
    assert.equal(stuPage.text.includes('studentAuthPanel'), false);

    const stuAdminAttempt = await stuClient.request('/admin');
    assert.equal(stuAdminAttempt.status, 302);
    assert.equal(stuAdminAttempt.headers.get('location'), '/student');

    const stuLoginAttempt = await stuClient.request('/login');
    assert.equal(stuLoginAttempt.status, 302);
    assert.equal(stuLoginAttempt.headers.get('location'), '/student');

    // 2. Admin logs in without scope -> redirectTo /admin
    const adminClient = new TestClient(baseUrl);
    await adminClient.initCsrf();
    const adminLogin = await adminClient.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: 'admin_test',
        password: 'AdminTestPassword@2026'
      })
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.json.user.role, 'admin');
    assert.equal(adminLogin.json.redirectTo, '/admin');
    adminClient.csrfToken = adminLogin.json.csrfToken;
    sharedAdminClient = adminClient;

    const adminPage = await adminClient.request('/admin');
    assert.equal(adminPage.status, 200);
    assert.match(adminPage.text, /admin\.css/);
    assert.match(adminPage.text, /adminHeaderBell/);
    assert.match(adminPage.text, /folderNav/);
    assert.equal(adminPage.text.includes('loginPanel'), false);

    const adminStudentAttempt = await adminClient.request('/student');
    assert.equal(adminStudentAttempt.status, 302);
    assert.equal(adminStudentAttempt.headers.get('location'), '/admin');

    const adminLoginAttempt = await adminClient.request('/login');
    assert.equal(adminLoginAttempt.status, 302);
    assert.equal(adminLoginAttempt.headers.get('location'), '/admin');

    const homeAsAdmin = await adminClient.request('/');
    assert.equal(homeAsAdmin.status, 200);
    assert.equal(homeAsAdmin.text.includes('href="/admin"'), true);

    // 3. Responder logs in without scope -> redirectTo /admin & still gets 403 on /api/admin/users
    const respClient = new TestClient(baseUrl);
    await respClient.initCsrf();
    const respLogin = await respClient.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: 'responder_test',
        password: 'ResponderPassword@2026'
      })
    });
    assert.equal(respLogin.status, 200);
    assert.equal(respLogin.json.user.role, 'responder');
    assert.equal(respLogin.json.redirectTo, '/admin');

    const respAdminPage = await respClient.request('/admin');
    assert.equal(respAdminPage.status, 200);

    const forbiddenUsers = await respClient.request('/api/admin/users');
    assert.equal(forbiddenUsers.status, 403);
  });

  it('converts SQL placeholders cleanly for Postgres and delivers real-time SSE notifications without leaking internal notes', async () => {
    const converted = convertPlaceholders("SELECT * FROM users WHERE username = ? AND note = 'why?' AND active = ?");
    assert.equal(converted, "SELECT * FROM users WHERE username = $1 AND note = 'why?' AND active = $2");

    async function openSseStream(urlPath, cookie = '') {
      const controller = new AbortController();
      const res = await fetch(`${baseUrl}${urlPath}`, {
        headers: cookie ? { Cookie: cookie } : {},
        signal: controller.signal
      });
      assert.equal(res.status, 200);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      const events = [];

      const pump = (async () => {
        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            let idx;
            while ((idx = buffer.indexOf('\n\n')) !== -1) {
              const block = buffer.slice(0, idx);
              buffer = buffer.slice(idx + 2);
              const eventMatch = block.match(/^event:\s*(.+)$/m);
              const dataMatch = block.match(/^data:\s*(.+)$/m);
              if (eventMatch && dataMatch) {
                events.push({ event: eventMatch[1].trim(), data: JSON.parse(dataMatch[1]) });
              }
            }
          }
        } catch {}
      })();

      async function waitForEvent(predicate, timeoutMs = 2500) {
        const deadline = Date.now() + timeoutMs;
        while (Date.now() < deadline) {
          const found = events.find(predicate);
          if (found) return found;
          await new Promise((r) => setTimeout(r, 25));
        }
        throw new Error(`Timed out waiting for SSE event. Received: ${JSON.stringify(events)}`);
      }

      return {
        events,
        waitForEvent,
        close: () => {
          controller.abort();
          return pump;
        }
      };
    }

    const stuClient = sharedStuClient;
    assert.ok(stuClient);
    const stuMe = await stuClient.request('/api/auth/me');
    assert.equal(stuMe.status, 200);

    const stuLetterCreated = await letterService.createLetter({
      category: 'Áp lực học tập',
      message: 'Thư kiểm tra thông báo thời gian thực qua SSE.',
      isAnonymous: false,
      currentUser: stuMe.json.user
    });
    const letterId = stuLetterCreated.id;

    const anonLetterCreated = await letterService.createLetter({
      category: 'Tình bạn',
      message: 'Thư ẩn danh kiểm tra thông báo SSE thời gian thực.'
    });
    const anonLetterId = anonLetterCreated.id;
    const anonCode = anonLetterCreated.secretCode;
    const anonReference = anonLetterCreated.reference;

    const adminClient = sharedAdminClient;
    assert.ok(adminClient);

    const adminStream = await openSseStream('/api/admin/events', adminClient.cookie);
    const studentStream = await openSseStream('/api/student/events', stuClient.cookie);
    const anonStream = await openSseStream(`/api/public/events?codes=${encodeURIComponent(anonCode)}`);

    await adminStream.waitForEvent((e) => e.event === 'connected');
    await studentStream.waitForEvent((e) => e.event === 'connected');
    await anonStream.waitForEvent((e) => e.event === 'connected');

    // Student replies -> admin receives student_replied immediately
    const stuReply = await stuClient.request(`/api/student/letters/${letterId}/replies`, {
      method: 'POST',
      body: JSON.stringify({ message: 'Em nhắn thêm tin nhắn mới để kiểm tra realtime ạ.' })
    });
    assert.equal(stuReply.status, 201);
    await adminStream.waitForEvent((e) => e.event === 'update' && e.data.type === 'student_replied' && e.data.letterId === letterId);

    // Internal note -> student stream must NOT receive update
    const beforeNoteCount = studentStream.events.filter((e) => e.event === 'update').length;
    const noteRes = await adminClient.request(`/api/admin/letters/${letterId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message: 'Ghi chú nội bộ giữ kín giữa thầy cô.', isInternal: true })
    });
    assert.equal(noteRes.status, 201);
    await new Promise((r) => setTimeout(r, 80));
    assert.equal(studentStream.events.filter((e) => e.event === 'update').length, beforeNoteCount);

    // Public staff reply -> student receives staff_replied immediately
    const staffReply = await adminClient.request(`/api/admin/letters/${letterId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message: 'Cô đã nhận được tin nhắn của em rồi nhé!', isInternal: false })
    });
    assert.equal(staffReply.status, 201);
    await studentStream.waitForEvent((e) => e.event === 'update' && e.data.type === 'staff_replied' && e.data.letterId === letterId);

    // Public staff reply to anonymous letter -> anonymous device stream receives staff_replied immediately
    const anonStaffReply = await adminClient.request(`/api/admin/letters/${anonLetterId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ message: 'Thầy/Cô phản hồi thư ẩn danh qua SSE realtime.', isInternal: false })
    });
    assert.equal(anonStaffReply.status, 201);
    await anonStream.waitForEvent((e) => e.event === 'update' && e.data.type === 'staff_replied' && e.data.reference === anonReference);

    // First open marks student reply read; second open (already read) must NOT re-emit staff_read ping-pong events
    const firstOpenRes = await adminClient.request(`/api/admin/letters/${letterId}`);
    assert.equal(firstOpenRes.status, 200);
    await new Promise((r) => setTimeout(r, 80));

    const beforeReopenCount = studentStream.events.filter((e) => e.event === 'update' && e.data.type === 'staff_read').length;
    const reopenRes = await adminClient.request(`/api/admin/letters/${letterId}`);
    assert.equal(reopenRes.status, 200);
    await new Promise((r) => setTimeout(r, 80));
    const afterReopenCount = studentStream.events.filter((e) => e.event === 'update' && e.data.type === 'staff_read').length;
    assert.equal(afterReopenCount, beforeReopenCount);

    await Promise.all([adminStream.close(), studentStream.close(), anonStream.close()]);
  });

  it('rejects case-insensitive duplicate usernames and concurrent duplicate registrations with 409', async () => {
    const first = await authService.registerStudent({
      username: 'dup_user_case',
      nickname: 'Bạn Trùng',
      password: 'StudentPassword@2026'
    });
    assert.equal(first.username, 'dup_user_case');

    // Different casing must collide with existing student username
    await assert.rejects(
      () => authService.registerStudent({
        username: 'Dup_User_Case',
        nickname: 'Khác',
        password: 'StudentPassword@2026'
      }),
      (err) => err.statusCode === 409 && /Tên đăng nhập đã tồn tại/.test(err.message)
    );

    // Different casing must also collide with existing staff username
    await assert.rejects(
      () => authService.registerStudent({
        username: 'ADMIN_TEST',
        password: 'StudentPassword@2026'
      }),
      (err) => err.statusCode === 409
    );

    // End-to-end HTTP admin staff creation also rejects case-insensitive duplicate with 409
    const adminRes = await sharedAdminClient.request('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify({
        username: 'Admin_Test',
        password: 'AnotherPassword@2026',
        role: 'responder'
      })
    });
    assert.equal(adminRes.status, 409);
    assert.match(adminRes.json.error, /Tên đăng nhập đã tồn tại/);

    // Case-insensitive login works cleanly
    const caseLogin = await authService.authenticate({
      username: 'DUP_USER_CASE',
      password: 'StudentPassword@2026'
    });
    assert.equal(caseLogin.username, 'dup_user_case');

    // Concurrent double registration yields one success and one 409 Conflict (never 500)
    const outcomes = await Promise.allSettled([
      authService.registerStudent({ username: 'race_user_01', password: 'StudentPassword@2026' }),
      authService.registerStudent({ username: 'RACE_USER_01', password: 'StudentPassword@2026' })
    ]);
    const fulfilled = outcomes.filter((o) => o.status === 'fulfilled');
    const rejected = outcomes.filter((o) => o.status === 'rejected');
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);
    assert.equal(rejected[0].reason.statusCode, 409);
  });
});
