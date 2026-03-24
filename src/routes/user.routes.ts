import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authGuard, AuthRequest } from '../middleware/authGuard';
import { getProfileService, upsertProfileService } from '../services/user.service';

const router = Router();

const profileSchema = z.object({
  age: z.number().int().min(1).max(120).optional(),
  sex: z.string().optional(),
  medicalConditions: z.string().optional(),
  lifestyle: z.string().optional(),
});

// GET /users/profile
router.get('/profile', authGuard, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const profile = await getProfileService(req.userId!);
    res.json(profile);
  } catch (err) {
    next(err);
  }
});

// PUT /users/profile  (also handles first-time onboarding)
router.put('/profile', authGuard, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = profileSchema.parse(req.body);
    const profile = await upsertProfileService(req.userId!, data);
    res.json(profile);
  } catch (err) {
    next(err);
  }
});

export default router;
