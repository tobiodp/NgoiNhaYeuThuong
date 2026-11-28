import { HTTP_STATUS } from '../constants/index.js';
import { assessmentService } from '../services/assessment.service.js';

export const assessmentController = {
  getCatalog(_req, res) {
    res.json(assessmentService.getCatalog());
  },

  async submit(req, res) {
    const { testId, answers } = req.body || {};
    const result = await assessmentService.submitAssessment({
      testId,
      answers,
      currentUser: req.session?.user || null
    });
    res.status(HTTP_STATUS.CREATED).json(result);
  },

  async listHistory(req, res) {
    res.json(await assessmentService.listStudentHistory(req.session.user));
  },

  async share(req, res) {
    const { testId, answers, savedId, note, preferredContact, isAnonymous } = req.body || {};
    const result = await assessmentService.shareToMailbox({
      testId,
      answers,
      savedId,
      note,
      preferredContact,
      isAnonymous,
      currentUser: req.session?.user || null
    });
    res.status(HTTP_STATUS.CREATED).json(result);
  }
};
