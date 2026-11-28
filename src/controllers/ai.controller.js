import { HTTP_STATUS } from '../constants/index.js';
import { aiService } from '../services/ai.service.js';

export const aiController = {
  getStatus(_req, res) {
    res.json(aiService.getStatus());
  },

  async chat(req, res) {
    const { message, history, mood } = req.body || {};
    const result = await aiService.chat({ message, history, mood });
    res.json(result);
  },

  async escalate(req, res) {
    const { history, note, category, preferredContact, mood, isAnonymous } = req.body || {};
    const result = await aiService.escalateChatToMailbox({
      history,
      note,
      category,
      preferredContact,
      mood,
      isAnonymous,
      currentUser: req.session?.user || null
    });
    res.status(HTTP_STATUS.CREATED).json(result);
  }
};
