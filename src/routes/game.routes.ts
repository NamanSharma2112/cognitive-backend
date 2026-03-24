import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authGuard, AuthRequest } from '../middleware/authGuard';
import { saveGameSessionService, getScoresService, getRecentSessionsService } from '../services/game.service';
import { parsePagination } from '../middleware/paginate';
import { GameId } from '../../generated/prisma';

const router = Router();

const gameIds = Object.values(GameId) as [string, ...string[]];

const sessionSchema = z.object({
  gameId:     z.enum(gameIds),
  level:      z.enum(['Easy', 'Medium', 'Hard', 'Expert']),
  score:      z.number().int().min(0),
  accuracy:   z.number().min(0).max(1).optional(),
  durationMs: z.number().int().min(0).optional(),
  metadata:   z.record(z.unknown()).optional(),
});

// POST /games/session
router.post('/session', authGuard, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = sessionSchema.parse(req.body);
    const session = await saveGameSessionService(req.userId!, data as any);
    res.status(201).json(session);
  } catch (err) { next(err); }
});

// GET /games/scores
router.get('/scores', authGuard, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const scores = await getScoresService(req.userId!);
    res.json(scores);
  } catch (err) { next(err); }
});

// GET /games/sessions?page=1&limit=20&gameId=path_finder
router.get('/sessions', authGuard, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const pagination = parsePagination(req, 20);
    const gameId = req.query.gameId as GameId | undefined;
    const result = await getRecentSessionsService(req.userId!, pagination, gameId);
    res.json(result);
  } catch (err) { next(err); }
});

export default router;
