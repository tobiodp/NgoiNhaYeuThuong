import { HTTP_STATUS } from '../constants/index.js';
import { diaryService } from '../services/diary.service.js';

export const diaryController = {
  async listEntries(req, res) {
    res.json(await diaryService.listEntries(req.session.user));
  },

  async createEntry(req, res) {
    const entry = await diaryService.createEntry(req.session.user, req.body);
    res.status(HTTP_STATUS.CREATED).json({ entry });
  },

  async updateEntry(req, res) {
    const entry = await diaryService.updateEntry(req.session.user, req.params.id, req.body);
    res.json({ entry });
  },

  async deleteEntry(req, res) {
    res.json(await diaryService.deleteEntry(req.session.user, req.params.id));
  },

  async shareEntry(req, res) {
    const { category, isAnonymous } = req.body || {};
    const result = await diaryService.shareToMailbox(req.session.user, req.params.id, { category, isAnonymous });
    res.status(HTTP_STATUS.CREATED).json(result);
  }
};
