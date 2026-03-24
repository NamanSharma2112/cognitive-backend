import { Router, Response, NextFunction } from 'express';
import { authGuard, AuthRequest } from '../middleware/authGuard';
import { getProgressSummaryService } from '../services/progress.service';

const router = Router();

// GET /progress/summary
router.get('/summary', authGuard, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const summary = await getProgressSummaryService(req.userId!);
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

export default router;
