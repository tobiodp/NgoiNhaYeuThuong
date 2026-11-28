import crypto from 'node:crypto';
import {
  APP_MESSAGES,
  ASSIGNABLE_ROLES,
  AUDIT_ACTIONS,
  AUDIT_SCOPES,
  CRYPTO_CONSTANTS,
  HTTP_STATUS,
  LETTER_CATEGORIES,
  LETTER_PRIORITIES,
  LETTER_PRIORITY_VALUES,
  LETTER_STATUSES,
  LETTER_STATUS_VALUES,
  MANAGER_ROLES,
  MESSAGE_SENDER_TYPES,
  MOOD_VALUES,
  ROLES,
  SUPPORT_NEED_VALUES,
  VALIDATION_LIMITS
} from '../constants/index.js';
import { letterRepository } from '../repositories/letter.repository.js';
import { messageRepository } from '../repositories/message.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { cryptoService } from './crypto.service.js';
import { safetyService } from './safety.service.js';
import { auditService } from './audit.service.js';
import { realtimeService } from './realtime.service.js';
import { AppError } from '../middlewares/error.middleware.js';

function toReference(id) {
  return String(id).slice(0, CRYPTO_CONSTANTS.REFERENCE_LENGTH).toUpperCase();
}

function normalizeSecretCode(rawCode) {
  if (typeof rawCode !== 'string') return '';
  return rawCode.trim().toUpperCase().replace(/\s+/g, '');
}

function validateReplyBody(body) {
  if (typeof body !== 'string') {
    throw new AppError(APP_MESSAGES.REPLY_LENGTH_INVALID, HTTP_STATUS.BAD_REQUEST);
  }
  const trimmed = body.trim();
  if (trimmed.length < VALIDATION_LIMITS.REPLY_MIN || trimmed.length > VALIDATION_LIMITS.REPLY_MAX) {
    throw new AppError(APP_MESSAGES.REPLY_LENGTH_INVALID, HTTP_STATUS.BAD_REQUEST);
  }
  return trimmed;
}

function clampMessageLimit(rawLimit) {
  const num = Number(rawLimit);
  if (!Number.isFinite(num) || num <= 0) {
    return VALIDATION_LIMITS.MESSAGE_PAGE_DEFAULT;
  }
  return Math.min(VALIDATION_LIMITS.MESSAGE_PAGE_MAX, Math.max(VALIDATION_LIMITS.MESSAGE_PAGE_MIN, Math.floor(num)));
}

function mapSerializedMessage(row) {
  return {
    id: row.id,
    senderType: row.sender_type,
    senderLabel: row.sender_type === MESSAGE_SENDER_TYPES.STAFF
      ? (row.is_internal ? `${row.sender_username || 'Nhân sự'} (Ghi chú nội bộ)` : 'Thầy/Cô phụ trách')
      : 'Học sinh',
    isInternal: Boolean(row.is_internal),
    body: cryptoService.decryptText({
      cipher: row.body_cipher,
      iv: row.body_iv,
      tag: row.body_tag
    }),
    readAt: row.read_at || null,
    createdAt: row.created_at
  };
}

async function serializeMessagesPage(letterId, { includeInternal, beforeId = null, limit = VALIDATION_LIMITS.MESSAGE_PAGE_DEFAULT } = {}) {
  const safeLimit = clampMessageLimit(limit);
  const cleanBeforeId = typeof beforeId === 'string' && beforeId.trim() ? beforeId.trim() : null;
  const { rows, hasMore } = await messageRepository.listPageByLetterId(letterId, {
    includeInternal,
    beforeId: cleanBeforeId,
    limit: safeLimit
  });
  const messages = rows.map(mapSerializedMessage);
  return {
    messages,
    hasMore,
    nextBeforeId: hasMore && messages.length ? messages[0].id : null,
    limit: safeLimit
  };
}

function mapLetterSummary(row) {
  const unreadStudentMessages = Number(row.unread_student_msgs || 0);
  const unreadStaffReplies = Number(row.unread_staff_msgs || 0);
  return {
    id: row.id,
    reference: toReference(row.id),
    category: row.category,
    status: row.status,
    priority: row.priority || LETTER_PRIORITIES.NORMAL,
    mood: row.mood || null,
    stressLevel: row.stress_level || null,
    supportNeed: row.support_need || null,
    isAnonymous: Boolean(row.is_anonymous),
    assignedTo: row.assigned_to || null,
    assigneeUsername: row.assignee_username || null,
    replyCount: Number(row.reply_count || 0),
    staffReadAt: row.staff_read_at || null,
    studentReadAt: row.student_read_at || null,
    lastStudentActivityAt: row.last_student_activity_at || row.created_at,
    lastStaffReplyAt: row.last_staff_reply_at || null,
    unreadStudentMessages,
    unreadStaffReplies,
    isUnreadForStaff: !row.staff_read_at || unreadStudentMessages > 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at || null
  };
}

function assertStaffAccess(staffUser, row) {
  if (!row) {
    throw new AppError(APP_MESSAGES.LETTER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
  }
  if (staffUser.role === ROLES.RESPONDER && row.assigned_to !== null && row.assigned_to !== staffUser.id) {
    throw new AppError(APP_MESSAGES.LETTER_NOT_ASSIGNED, HTTP_STATUS.FORBIDDEN);
  }
}

function notifyStudentAndAnon(row, payload) {
  if (row?.student_id) {
    realtimeService.notifyStudent(row.student_id, payload);
  }
  if (row?.secret_code_hash) {
    realtimeService.notifyAnon(row.secret_code_hash, payload);
  }
}

export const letterService = {
  async createLetter({
    category,
    message,
    preferredContact,
    mood,
    stressLevel,
    supportNeed,
    isAnonymous,
    currentUser = null,
    auditAction = AUDIT_ACTIONS.LETTER_CREATED
  }) {
    if (!LETTER_CATEGORIES.includes(category)) {
      throw new AppError(APP_MESSAGES.CATEGORY_INVALID, HTTP_STATUS.BAD_REQUEST);
    }
    if (typeof message !== 'string') {
      throw new AppError(APP_MESSAGES.LETTER_LENGTH_INVALID, HTTP_STATUS.BAD_REQUEST);
    }
    const cleanMessage = message.trim();
    if (cleanMessage.length < VALIDATION_LIMITS.LETTER_MIN || cleanMessage.length > VALIDATION_LIMITS.LETTER_MAX) {
      throw new AppError(APP_MESSAGES.LETTER_LENGTH_INVALID, HTTP_STATUS.BAD_REQUEST);
    }

    const cleanContact = typeof preferredContact === 'string' ? preferredContact.trim() : '';
    if (preferredContact && (typeof preferredContact !== 'string' || cleanContact.length > VALIDATION_LIMITS.CONTACT_MAX)) {
      throw new AppError(APP_MESSAGES.CONTACT_INVALID, HTTP_STATUS.BAD_REQUEST);
    }

    const cleanMood = mood ? String(mood).trim() : null;
    if (cleanMood && !MOOD_VALUES.includes(cleanMood)) {
      throw new AppError(APP_MESSAGES.MOOD_INVALID, HTTP_STATUS.BAD_REQUEST);
    }

    const cleanSupportNeed = supportNeed ? String(supportNeed).trim() : null;
    if (cleanSupportNeed && !SUPPORT_NEED_VALUES.includes(cleanSupportNeed)) {
      throw new AppError(APP_MESSAGES.SUPPORT_NEED_INVALID, HTTP_STATUS.BAD_REQUEST);
    }

    let parsedStress = null;
    if (stressLevel !== undefined && stressLevel !== null && stressLevel !== '') {
      parsedStress = Number(stressLevel);
      if (
        !Number.isInteger(parsedStress) ||
        parsedStress < VALIDATION_LIMITS.STRESS_MIN ||
        parsedStress > VALIDATION_LIMITS.STRESS_MAX
      ) {
        throw new AppError(APP_MESSAGES.STRESS_LEVEL_INVALID, HTTP_STATUS.BAD_REQUEST);
      }
    }

    const isStudentSession = currentUser?.role === ROLES.STUDENT;
    const anonymousFlag = isStudentSession ? Boolean(isAnonymous) : true;
    const studentId = isStudentSession ? currentUser.id : null;

    const secretCode = !isStudentSession || anonymousFlag
      ? cryptoService.generateSecretCode()
      : null;
    const secretCodeHash = secretCode ? cryptoService.hashSecret(secretCode) : null;

    const crisisAnalysis = safetyService.analyzeCrisisRisk(`${cleanMessage}\n${cleanContact}`);
    const priority = crisisAnalysis.isCrisis ? LETTER_PRIORITIES.URGENT : LETTER_PRIORITIES.NORMAL;

    const encryptedBody = cryptoService.encryptText(cleanMessage);
    const encryptedContact = cleanContact ? cryptoService.encryptText(cleanContact) : null;

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await letterRepository.create({
      id,
      category,
      body_cipher: encryptedBody.cipher,
      body_iv: encryptedBody.iv,
      body_tag: encryptedBody.tag,
      contact_cipher: encryptedContact?.cipher || null,
      contact_iv: encryptedContact?.iv || null,
      contact_tag: encryptedContact?.tag || null,
      status: LETTER_STATUSES.NEW,
      priority,
      mood: cleanMood,
      stress_level: parsedStress,
      support_need: cleanSupportNeed,
      student_id: studentId,
      is_anonymous: anonymousFlag ? 1 : 0,
      secret_code_hash: secretCodeHash,
      assigned_to: null,
      created_at: now,
      updated_at: now
    });

    await auditService.log(
      studentId,
      auditAction,
      id,
      isStudentSession ? AUDIT_SCOPES.STUDENT : AUDIT_SCOPES.PUBLIC
    );

    realtimeService.notifyStaff({
      type: 'letter_created',
      letterId: id,
      assignedTo: null,
      priority
    });
    if (studentId) {
      realtimeService.notifyStudent(studentId, {
        type: 'letter_created',
        letterId: id
      });
    }

    return {
      received: true,
      id,
      reference: toReference(id),
      secretCode,
      priority,
      crisisDetected: crisisAnalysis.isCrisis,
      message: crisisAnalysis.isCrisis
        ? APP_MESSAGES.LETTER_CREATED_CRISIS
        : APP_MESSAGES.LETTER_CREATED_SUCCESS
    };
  },

  async getDeviceInbox(secretCodes) {
    if (!Array.isArray(secretCodes)) {
      return { letters: [] };
    }
    const prefix = `${CRYPTO_CONSTANTS.SECRET_CODE_PREFIX}-`;
    const hashToCode = new Map();

    for (const raw of secretCodes.slice(0, VALIDATION_LIMITS.DEVICE_INBOX_MAX_CODES)) {
      const normalized = normalizeSecretCode(raw);
      if (normalized && normalized.length <= VALIDATION_LIMITS.SECRET_CODE_MAX && normalized.startsWith(prefix)) {
        const hash = cryptoService.hashSecret(normalized);
        if (!hashToCode.has(hash)) {
          hashToCode.set(hash, normalized);
        }
      }
    }

    if (!hashToCode.size) {
      return { letters: [] };
    }

    const rows = await letterRepository.findSummariesBySecretHashes([...hashToCode.keys()]);
    const letters = rows.map((row) => ({
      secretCode: hashToCode.get(row.secret_code_hash),
      reference: toReference(row.id),
      category: row.category,
      status: row.status,
      priority: row.priority || LETTER_PRIORITIES.NORMAL,
      mood: row.mood || null,
      replyCount: Number(row.reply_count || 0),
      hasStaffReply: Number(row.staff_reply_count || 0) > 0,
      unreadStaffReplies: Number(row.unread_staff_msgs || 0),
      staffReadAt: row.staff_read_at || null,
      studentReadAt: row.student_read_at || null,
      lastStaffReplyAt: row.last_staff_reply_at || null,
      createdAt: row.created_at,
      updatedAt: row.updated_at || null
    }));

    return { letters };
  },

  async lookupAnonymousLetter(rawSecretCode) {
    const code = normalizeSecretCode(rawSecretCode);
    if (!code || code.length > VALIDATION_LIMITS.SECRET_CODE_MAX || !code.startsWith(`${CRYPTO_CONSTANTS.SECRET_CODE_PREFIX}-`)) {
      throw new AppError(APP_MESSAGES.SECRET_CODE_INVALID, HTTP_STATUS.BAD_REQUEST);
    }

    const row = await letterRepository.findBySecretCodeHash(cryptoService.hashSecret(code));
    if (!row) {
      throw new AppError(APP_MESSAGES.LETTER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    const now = new Date().toISOString();
    await letterRepository.markStudentRead(row.id, now);
    const readRes = await messageRepository.markReadBySenderType(row.id, MESSAGE_SENDER_TYPES.STAFF, now);
    await auditService.log(null, AUDIT_ACTIONS.LETTER_LOOKUP, row.id, AUDIT_SCOPES.PUBLIC);

    if ((readRes.changes || 0) > 0 || (!row.student_read_at && Boolean(row.last_staff_reply_at))) {
      realtimeService.notifyStaff({
        type: 'student_read',
        letterId: row.id,
        assignedTo: row.assigned_to || null
      });
    }

    const page = await serializeMessagesPage(row.id, { includeInternal: false });
    return {
      letter: {
        reference: toReference(row.id),
        category: row.category,
        status: row.status,
        priority: row.priority || LETTER_PRIORITIES.NORMAL,
        mood: row.mood || null,
        stressLevel: row.stress_level || null,
        supportNeed: row.support_need || null,
        staffReadAt: row.staff_read_at || null,
        studentReadAt: now,
        message: cryptoService.decryptText({
          cipher: row.body_cipher,
          iv: row.body_iv,
          tag: row.body_tag
        }),
        createdAt: row.created_at,
        updatedAt: row.updated_at || null,
        messages: page.messages,
        messagePage: {
          hasMore: page.hasMore,
          nextBeforeId: page.nextBeforeId,
          limit: page.limit
        }
      }
    };
  },

  async getAnonymousMessagesPage(rawSecretCode, { beforeId, limit } = {}) {
    const code = normalizeSecretCode(rawSecretCode);
    if (!code || code.length > VALIDATION_LIMITS.SECRET_CODE_MAX || !code.startsWith(`${CRYPTO_CONSTANTS.SECRET_CODE_PREFIX}-`)) {
      throw new AppError(APP_MESSAGES.SECRET_CODE_INVALID, HTTP_STATUS.BAD_REQUEST);
    }
    const row = await letterRepository.findBySecretCodeHash(cryptoService.hashSecret(code));
    if (!row) {
      throw new AppError(APP_MESSAGES.LETTER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }
    return serializeMessagesPage(row.id, { includeInternal: false, beforeId, limit });
  },

  async replyAnonymousLetter(rawSecretCode, body) {
    const code = normalizeSecretCode(rawSecretCode);
    if (!code || code.length > VALIDATION_LIMITS.SECRET_CODE_MAX || !code.startsWith(`${CRYPTO_CONSTANTS.SECRET_CODE_PREFIX}-`)) {
      throw new AppError(APP_MESSAGES.SECRET_CODE_INVALID, HTTP_STATUS.BAD_REQUEST);
    }

    const row = await letterRepository.findBySecretCodeHash(cryptoService.hashSecret(code));
    if (!row) {
      throw new AppError(APP_MESSAGES.LETTER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    const cleanBody = validateReplyBody(body);
    const crisisAnalysis = safetyService.analyzeCrisisRisk(cleanBody);
    const encrypted = cryptoService.encryptText(cleanBody);
    const now = new Date().toISOString();

    await messageRepository.create({
      id: crypto.randomUUID(),
      letter_id: row.id,
      sender_type: MESSAGE_SENDER_TYPES.STUDENT,
      sender_id: row.student_id || null,
      is_internal: 0,
      body_cipher: encrypted.cipher,
      body_iv: encrypted.iv,
      body_tag: encrypted.tag,
      created_at: now
    });

    const nextPriority = crisisAnalysis.isCrisis ? LETTER_PRIORITIES.URGENT : row.priority;
    await letterRepository.touchStudentActivity(row.id, now, {
      status: row.status === LETTER_STATUSES.CLOSED ? LETTER_STATUSES.REVIEWING : row.status,
      priority: nextPriority
    });

    await auditService.log(row.student_id || null, AUDIT_ACTIONS.LETTER_REPLIED, row.id, AUDIT_SCOPES.PUBLIC);

    realtimeService.notifyStaff({
      type: 'student_replied',
      letterId: row.id,
      assignedTo: row.assigned_to || null,
      priority: nextPriority
    });

    const page = await serializeMessagesPage(row.id, { includeInternal: false });
    return {
      ok: true,
      crisisDetected: crisisAnalysis.isCrisis,
      messages: page.messages,
      messagePage: {
        hasMore: page.hasMore,
        nextBeforeId: page.nextBeforeId,
        limit: page.limit
      }
    };
  },

  async listStudentLetters(studentUser) {
    const rows = await letterRepository.listByStudent(studentUser.id, VALIDATION_LIMITS.LETTER_LIST_LIMIT);
    return rows.map(mapLetterSummary);
  },

  async getStudentLetterDetail(studentUser, letterId) {
    const row = await letterRepository.findById(letterId);
    if (!row || row.student_id !== studentUser.id) {
      throw new AppError(APP_MESSAGES.LETTER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    const now = new Date().toISOString();
    await letterRepository.markStudentRead(row.id, now);
    const readRes = await messageRepository.markReadBySenderType(row.id, MESSAGE_SENDER_TYPES.STAFF, now);

    if ((readRes.changes || 0) > 0 || (!row.student_read_at && Boolean(row.last_staff_reply_at))) {
      realtimeService.notifyStaff({
        type: 'student_read',
        letterId: row.id,
        assignedTo: row.assigned_to || null
      });
    }

    const page = await serializeMessagesPage(row.id, { includeInternal: false });
    return {
      letter: {
        ...mapLetterSummary(row),
        studentReadAt: now,
        message: cryptoService.decryptText({
          cipher: row.body_cipher,
          iv: row.body_iv,
          tag: row.body_tag
        }),
        preferredContact: row.contact_cipher
          ? cryptoService.decryptText({
              cipher: row.contact_cipher,
              iv: row.contact_iv,
              tag: row.contact_tag
            })
          : null,
        messages: page.messages,
        messagePage: {
          hasMore: page.hasMore,
          nextBeforeId: page.nextBeforeId,
          limit: page.limit
        }
      }
    };
  },

  async getStudentMessagesPage(studentUser, letterId, { beforeId, limit } = {}) {
    const row = await letterRepository.findById(letterId);
    if (!row || row.student_id !== studentUser.id) {
      throw new AppError(APP_MESSAGES.LETTER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }
    return serializeMessagesPage(row.id, { includeInternal: false, beforeId, limit });
  },

  async replyAsStudent(studentUser, letterId, body) {
    const row = await letterRepository.findById(letterId);
    if (!row || row.student_id !== studentUser.id) {
      throw new AppError(APP_MESSAGES.LETTER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }

    const cleanBody = validateReplyBody(body);
    const crisisAnalysis = safetyService.analyzeCrisisRisk(cleanBody);
    const encrypted = cryptoService.encryptText(cleanBody);
    const now = new Date().toISOString();

    await messageRepository.create({
      id: crypto.randomUUID(),
      letter_id: row.id,
      sender_type: MESSAGE_SENDER_TYPES.STUDENT,
      sender_id: studentUser.id,
      is_internal: 0,
      body_cipher: encrypted.cipher,
      body_iv: encrypted.iv,
      body_tag: encrypted.tag,
      created_at: now
    });

    const nextPriority = crisisAnalysis.isCrisis ? LETTER_PRIORITIES.URGENT : row.priority;
    await letterRepository.touchStudentActivity(row.id, now, {
      status: row.status === LETTER_STATUSES.CLOSED ? LETTER_STATUSES.REVIEWING : row.status,
      priority: nextPriority
    });

    await auditService.log(studentUser.id, AUDIT_ACTIONS.LETTER_REPLIED, row.id, AUDIT_SCOPES.STUDENT);

    realtimeService.notifyStaff({
      type: 'student_replied',
      letterId: row.id,
      assignedTo: row.assigned_to || null,
      priority: nextPriority
    });

    const page = await serializeMessagesPage(row.id, { includeInternal: false });
    return {
      ok: true,
      crisisDetected: crisisAnalysis.isCrisis,
      messages: page.messages,
      messagePage: {
        hasMore: page.hasMore,
        nextBeforeId: page.nextBeforeId,
        limit: page.limit
      }
    };
  },

  async deleteStudentLetter(studentUser, letterId) {
    const row = await letterRepository.findById(letterId);
    if (!row || row.student_id !== studentUser.id) {
      throw new AppError(APP_MESSAGES.LETTER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }
    await letterRepository.deleteById(row.id);
    await auditService.log(studentUser.id, AUDIT_ACTIONS.LETTER_DELETED, row.id, AUDIT_SCOPES.STUDENT);

    realtimeService.notifyStaff({
      type: 'letter_deleted',
      letterId: row.id,
      assignedTo: row.assigned_to || null
    });
    return { ok: true };
  },

  async listAdminLetters(staffUser, { folder, status, priority, category, search } = {}) {
    const rows = MANAGER_ROLES.includes(staffUser.role)
      ? await letterRepository.listAll(VALIDATION_LIMITS.LETTER_LIST_LIMIT)
      : await letterRepository.listForResponder(staffUser.id, VALIDATION_LIMITS.LETTER_LIST_LIMIT);

    const normalizedSearch = typeof search === 'string'
      ? search.trim().slice(0, VALIDATION_LIMITS.SEARCH_MAX).toLowerCase()
      : '';

    return rows
      .map(mapLetterSummary)
      .filter((item) => {
        if (folder === 'unread' && !item.isUnreadForStaff) return false;
        if (folder === 'urgent' && !(item.priority === LETTER_PRIORITIES.URGENT && item.status !== LETTER_STATUSES.CLOSED)) return false;
        if (folder === 'unassigned' && !(!item.assignedTo && item.status !== LETTER_STATUSES.CLOSED)) return false;
        if (folder === 'mine' && item.assignedTo !== staffUser.id) return false;
        if (folder === 'reviewing' && ![LETTER_STATUSES.REVIEWING, LETTER_STATUSES.REFERRED].includes(item.status)) return false;
        if (folder === 'closed' && item.status !== LETTER_STATUSES.CLOSED) return false;
        if (status && item.status !== status) return false;
        if (priority && item.priority !== priority) return false;
        if (category && item.category !== category) return false;
        if (normalizedSearch) {
          const hay = `${item.reference} ${item.category} ${item.assigneeUsername || ''}`.toLowerCase();
          if (!hay.includes(normalizedSearch)) return false;
        }
        return true;
      });
  },

  getInboxSummary(staffUser) {
    return letterRepository.getInboxCounters(staffUser);
  },

  async getAdminLetterDetail(staffUser, letterId) {
    const row = await letterRepository.findById(letterId);
    assertStaffAccess(staffUser, row);

    const now = new Date().toISOString();
    await letterRepository.markStaffRead(row.id, now);
    const readRes = await messageRepository.markReadBySenderType(row.id, MESSAGE_SENDER_TYPES.STUDENT, now);
    await auditService.log(staffUser.id, AUDIT_ACTIONS.LETTER_VIEWED, row.id, AUDIT_SCOPES.ADMIN);

    if (!row.staff_read_at || (readRes.changes || 0) > 0) {
      notifyStudentAndAnon(row, {
        type: 'staff_read',
        letterId: row.id,
        reference: toReference(row.id)
      });
    }

    const hideStudentIdentity = row.is_anonymous === 1 || !row.student_id;
    const page = await serializeMessagesPage(row.id, { includeInternal: true });

    return {
      letter: {
        ...mapLetterSummary(row),
        staffReadAt: row.staff_read_at || now,
        isUnreadForStaff: false,
        unreadStudentMessages: 0,
        studentLabel: hideStudentIdentity
          ? 'Ẩn danh'
          : (row.student_nickname || row.student_username || 'Học sinh đã đăng nhập'),
        message: cryptoService.decryptText({
          cipher: row.body_cipher,
          iv: row.body_iv,
          tag: row.body_tag
        }),
        preferredContact: row.contact_cipher
          ? cryptoService.decryptText({
              cipher: row.contact_cipher,
              iv: row.contact_iv,
              tag: row.contact_tag
            })
          : null,
        messages: page.messages,
        messagePage: {
          hasMore: page.hasMore,
          nextBeforeId: page.nextBeforeId,
          limit: page.limit
        }
      }
    };
  },

  async getAdminMessagesPage(staffUser, letterId, { beforeId, limit } = {}) {
    const row = await letterRepository.findById(letterId);
    assertStaffAccess(staffUser, row);
    return serializeMessagesPage(row.id, { includeInternal: true, beforeId, limit });
  },

  async claimLetter(staffUser, letterId) {
    const row = await letterRepository.findById(letterId);
    if (!row) {
      throw new AppError(APP_MESSAGES.LETTER_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
    }
    if (row.assigned_to === staffUser.id) {
      return { ok: true };
    }
    if (row.assigned_to !== null) {
      throw new AppError(APP_MESSAGES.LETTER_ALREADY_CLAIMED, HTTP_STATUS.CONFLICT);
    }

    const now = new Date().toISOString();
    const res = await letterRepository.claimUnassigned(row.id, staffUser.id, now);
    if (res.changes === 0) {
      throw new AppError(APP_MESSAGES.LETTER_ALREADY_CLAIMED, HTTP_STATUS.CONFLICT);
    }

    await auditService.log(staffUser.id, AUDIT_ACTIONS.LETTER_CLAIMED, row.id, AUDIT_SCOPES.ADMIN);
    realtimeService.notifyStaff({
      type: 'letter_claimed',
      letterId: row.id,
      assignedTo: staffUser.id
    });
    notifyStudentAndAnon(row, {
      type: 'staff_read',
      letterId: row.id,
      reference: toReference(row.id)
    });
    return { ok: true };
  },

  async markLetterUnread(staffUser, letterId) {
    const row = await letterRepository.findById(letterId);
    assertStaffAccess(staffUser, row);
    await letterRepository.markStaffUnread(row.id);
    await auditService.log(staffUser.id, AUDIT_ACTIONS.LETTER_MARKED_UNREAD, row.id, AUDIT_SCOPES.ADMIN);
    realtimeService.notifyStaff({
      type: 'letter_marked_unread',
      letterId: row.id,
      assignedTo: row.assigned_to || null
    });
    return { ok: true };
  },

  async updateAdminLetter(staffUser, letterId, { status, assignedTo, priority }) {
    const row = await letterRepository.findById(letterId);
    assertStaffAccess(staffUser, row);

    if (status !== undefined && !LETTER_STATUS_VALUES.includes(status)) {
      throw new AppError(APP_MESSAGES.STATUS_INVALID, HTTP_STATUS.BAD_REQUEST);
    }
    if (priority !== undefined && !LETTER_PRIORITY_VALUES.includes(priority)) {
      throw new AppError(APP_MESSAGES.PRIORITY_INVALID, HTTP_STATUS.BAD_REQUEST);
    }
    if (assignedTo !== undefined && !MANAGER_ROLES.includes(staffUser.role)) {
      throw new AppError(APP_MESSAGES.ASSIGN_FORBIDDEN, HTTP_STATUS.FORBIDDEN);
    }
    if (assignedTo !== undefined && assignedTo !== null && assignedTo !== '') {
      const target = await userRepository.findById(assignedTo);
      if (!target || target.active !== 1 || !ASSIGNABLE_ROLES.includes(target.role)) {
        throw new AppError(APP_MESSAGES.ASSIGNEE_INVALID, HTTP_STATUS.BAD_REQUEST);
      }
    }

    const nextStatus = status ?? row.status;
    const nextPriority = priority ?? row.priority;
    const nextAssignee = assignedTo === undefined ? row.assigned_to : (assignedTo || null);
    const now = new Date().toISOString();

    await letterRepository.updateMeta(row.id, {
      status: nextStatus,
      assignedTo: nextAssignee,
      priority: nextPriority,
      updatedAt: now
    });

    await auditService.log(
      staffUser.id,
      AUDIT_ACTIONS.LETTER_UPDATED,
      row.id,
      JSON.stringify({ status: nextStatus, priority: nextPriority, assignedTo: nextAssignee })
    );

    realtimeService.notifyStaff({
      type: 'letter_updated',
      letterId: row.id,
      assignedTo: nextAssignee
    });
    notifyStudentAndAnon(row, {
      type: 'letter_updated',
      letterId: row.id,
      reference: toReference(row.id),
      status: nextStatus
    });

    return { ok: true };
  },

  async postStaffMessage(staffUser, letterId, { body, isInternal = false }) {
    const row = await letterRepository.findById(letterId);
    assertStaffAccess(staffUser, row);

    const cleanBody = validateReplyBody(body);
    const encrypted = cryptoService.encryptText(cleanBody);
    const now = new Date().toISOString();
    const internalFlag = Boolean(isInternal);

    await messageRepository.create({
      id: crypto.randomUUID(),
      letter_id: row.id,
      sender_type: MESSAGE_SENDER_TYPES.STAFF,
      sender_id: staffUser.id,
      is_internal: internalFlag ? 1 : 0,
      body_cipher: encrypted.cipher,
      body_iv: encrypted.iv,
      body_tag: encrypted.tag,
      created_at: now
    });

    const nextStatus = !internalFlag && row.status === LETTER_STATUSES.NEW
      ? LETTER_STATUSES.REVIEWING
      : row.status;
    const nextAssignee = !internalFlag && staffUser.role === ROLES.RESPONDER && !row.assigned_to
      ? staffUser.id
      : row.assigned_to;

    if (!internalFlag) {
      await letterRepository.touchStaffReply(row.id, now, {
        status: nextStatus,
        assignedTo: nextAssignee
      });
    } else {
      await letterRepository.markStaffRead(row.id, now);
      await letterRepository.touchUpdatedAt(row.id, now);
    }

    await auditService.log(
      staffUser.id,
      internalFlag ? AUDIT_ACTIONS.LETTER_INTERNAL_NOTE : AUDIT_ACTIONS.LETTER_REPLIED,
      row.id,
      AUDIT_SCOPES.ADMIN
    );

    realtimeService.notifyStaff({
      type: internalFlag ? 'internal_note_added' : 'staff_replied',
      letterId: row.id,
      assignedTo: nextAssignee || null
    });

    if (!internalFlag) {
      notifyStudentAndAnon(row, {
        type: 'staff_replied',
        letterId: row.id,
        reference: toReference(row.id),
        category: row.category
      });
    }

    const page = await serializeMessagesPage(row.id, { includeInternal: true });
    return {
      ok: true,
      messages: page.messages,
      messagePage: {
        hasMore: page.hasMore,
        nextBeforeId: page.nextBeforeId,
        limit: page.limit
      }
    };
  },

  listAssignableStaff() {
    return userRepository.listAssignableStaff();
  },

  getAnonymousStats() {
    return letterRepository.getAnonymousStats();
  }
};
