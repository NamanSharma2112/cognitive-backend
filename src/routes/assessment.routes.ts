import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authGuard, AuthRequest } from '../middleware/authGuard';
import { submitAssessmentService, getAssessmentHistoryService } from '../services/assessment.service';
import { parsePagination } from '../middleware/paginate';

const router = Router();

const answerSchema = z.object({
  questionNo: z.number().int().min(1).max(6),
  answer:     z.number().int().min(0).max(4),
});

const assessmentSchema = z.object({
  attention:                  z.array(answerSchema).length(5),
  short_term_memory:          z.array(answerSchema).length(5),
  long_term_memory:           z.array(answerSchema).length(5),
  processing_speed:           z.array(answerSchema).length(5),
  activities_of_daily_living: z.array(answerSchema).min(5).max(6),
});

// POST /assessment/submit
router.post('/submit', authGuard, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const payload = assessmentSchema.parse(req.body);
    const result = await submitAssessmentService(req.userId!, payload);
    res.status(201).json(result);
  } catch (err) { next(err); }
});

// GET /assessment/history?page=1&limit=10
router.get('/history', authGuard, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const pagination = parsePagination(req, 10);
    const result = await getAssessmentHistoryService(req.userId!, pagination);
    res.json(result);
  } catch (err) { next(err); }
});

export default router;
