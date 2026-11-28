import { APP_MESSAGES, AUDIT_ACTIONS, HTTP_STATUS } from '../constants/index.js';
import { authService } from '../services/auth.service.js';
import { auditService } from '../services/audit.service.js';
import { letterService } from '../services/letter.service.js';
import { realtimeService } from '../services/realtime.service.js';

export const adminController = {
  streamEvents(req, res) {
    realtimeService.subscribeStaff(req, res, req.session.user);
  },

  async listLetters(req, res) {
    const { folder, status, priority, category, search } = req.query || {};
    const letters = await letterService.listAdminLetters(req.session.user, {
      folder,
      status,
      priority,
      category,
      search
    });
    res.json({ letters });
  },

  async getInboxSummary(req, res) {
    const counters = await letterService.getInboxSummary(req.session.user);
    res.json({ counters });
  },

  async getLetterDetail(req, res) {
    const detail = await letterService.getAdminLetterDetail(req.session.user, req.params.id);
    res.json(detail);
  },

  async getMessages(req, res) {
    const { beforeId, limit } = req.query || {};
    const result = await letterService.getAdminMessagesPage(req.session.user, req.params.id, { beforeId, limit });
    res.json(result);
  },

  async updateLetter(req, res) {
    const { status, assignedTo, priority } = req.body || {};
    const result = await letterService.updateAdminLetter(req.session.user, req.params.id, {
      status,
      assignedTo,
      priority
    });
    res.json(result);
  },

  async claimLetter(req, res) {
    const result = await letterService.claimLetter(req.session.user, req.params.id);
    res.json(result);
  },

  async markUnread(req, res) {
    const result = await letterService.markLetterUnread(req.session.user, req.params.id);
    res.json(result);
  },

  async postMessage(req, res) {
    const { message, isInternal } = req.body || {};
    const result = await letterService.postStaffMessage(req.session.user, req.params.id, {
      body: message,
      isInternal
    });
    res.status(HTTP_STATUS.CREATED).json(result);
  },

  async listStaff(_req, res) {
    const staff = await letterService.listAssignableStaff();
    res.json({ staff });
  },

  async getStats(_req, res) {
    const stats = await letterService.getAnonymousStats();
    res.json({ stats });
  },

  async listUsers(_req, res) {
    const users = await authService.listAllStaff();
    res.json({ users });
  },

  async createUser(req, res) {
    const { username, password, role } = req.body || {};
    const user = await authService.createStaffUser({ username, password, role });
    await auditService.log(req.session.user.id, AUDIT_ACTIONS.STAFF_CREATED, user.id, role);
    res.status(HTTP_STATUS.CREATED).json({ user, message: APP_MESSAGES.STAFF_CREATED_SUCCESS });
  },

  async toggleUserActive(req, res) {
    const { active } = req.body || {};
    const result = await authService.toggleStaffActive(req.session.user, req.params.id, active);
    res.json(result);
  }
};
