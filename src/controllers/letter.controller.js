import { CRYPTO_CONSTANTS, HTTP_STATUS, VALIDATION_LIMITS } from '../constants/index.js';
import { cryptoService } from '../services/crypto.service.js';
import { letterService } from '../services/letter.service.js';
import { realtimeService } from '../services/realtime.service.js';

export const letterController = {
  async createPublicLetter(req, res) {
    const {
      category,
      message,
      preferredContact,
      mood,
      stressLevel,
      supportNeed,
      isAnonymous
    } = req.body || {};

    const result = await letterService.createLetter({
      category,
      message,
      preferredContact,
      mood,
      stressLevel,
      supportNeed,
      isAnonymous,
      currentUser: req.session?.user || null
    });

    res.status(HTTP_STATUS.CREATED).json(result);
  },

  async lookupBySecretCode(req, res) {
    const { secretCode } = req.body || {};
    const result = await letterService.lookupAnonymousLetter(secretCode);
    res.json(result);
  },

  async getDeviceInbox(req, res) {
    const { secretCodes } = req.body || {};
    const result = await letterService.getDeviceInbox(secretCodes);
    res.json(result);
  },

  async getAnonymousMessages(req, res) {
    const { secretCode, beforeId, limit } = req.body || {};
    const result = await letterService.getAnonymousMessagesPage(secretCode, { beforeId, limit });
    res.json(result);
  },

  async replyBySecretCode(req, res) {
    const { secretCode, message } = req.body || {};
    const result = await letterService.replyAnonymousLetter(secretCode, message);
    res.status(HTTP_STATUS.CREATED).json(result);
  },

  streamPublicEvents(req, res) {
    const raw = req.query?.codes;
    const rawList = Array.isArray(raw)
      ? raw.flatMap((v) => String(v).split(','))
      : String(raw || '').split(',');
    const prefix = `${CRYPTO_CONSTANTS.SECRET_CODE_PREFIX}-`;
    const hashes = [];

    for (const item of rawList.slice(0, VALIDATION_LIMITS.DEVICE_INBOX_MAX_CODES)) {
      const normalized = item.trim().toUpperCase().replace(/\s+/g, '');
      if (normalized && normalized.length <= VALIDATION_LIMITS.SECRET_CODE_MAX && normalized.startsWith(prefix)) {
        hashes.push(cryptoService.hashSecret(normalized));
      }
    }

    realtimeService.subscribeAnon(req, res, hashes);
  },

  async listStudentLetters(req, res) {
    const letters = await letterService.listStudentLetters(req.session.user);
    res.json({ letters });
  },

  async getStudentLetterDetail(req, res) {
    const detail = await letterService.getStudentLetterDetail(req.session.user, req.params.id);
    res.json(detail);
  },

  async getStudentMessages(req, res) {
    const { beforeId, limit } = req.query || {};
    const result = await letterService.getStudentMessagesPage(req.session.user, req.params.id, { beforeId, limit });
    res.json(result);
  },

  async replyAsStudent(req, res) {
    const { message } = req.body || {};
    const result = await letterService.replyAsStudent(req.session.user, req.params.id, message);
    res.status(HTTP_STATUS.CREATED).json(result);
  },

  async deleteStudentLetter(req, res) {
    const result = await letterService.deleteStudentLetter(req.session.user, req.params.id);
    res.json(result);
  },

  streamStudentEvents(req, res) {
    realtimeService.subscribeStudent(req, res, req.session.user);
  }
};
