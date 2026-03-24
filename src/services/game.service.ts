import { GameId } from '../../generated/prisma';
import { prisma } from '../prisma/client';
import { PaginationParams, buildPaginatedResponse } from '../middleware/paginate';

export async function saveGameSessionService(
  userId: string,
  data: {
    gameId: GameId;
    level: string;
    score: number;
    accuracy?: number;
    durationMs?: number;
    metadata?: Record<string, unknown>;
  }
) {
  const { gameId, level, score, accuracy, durationMs, metadata } = data;

  const session = await prisma.gameSession.create({
    data: { userId, gameId, level, score, accuracy, durationMs, metadata },
  });

  const existing = await prisma.score.findUnique({
    where: { userId_gameId: { userId, gameId } },
  });

  if (existing) {
    await prisma.score.update({
      where: { userId_gameId: { userId, gameId } },
      data: {
        lastScore: score,
        bestScore: Math.max(existing.bestScore, score),
        timesPlayed: { increment: 1 },
        sessionId: session.id,
      },
    });
  } else {
    await prisma.score.create({
      data: { userId, gameId, sessionId: session.id, bestScore: score, lastScore: score, timesPlayed: 1 },
    });
  }

  return session;
}

export async function getScoresService(userId: string) {
  return prisma.score.findMany({
    where: { userId },
    select: {
      gameId: true,
      bestScore: true,
      lastScore: true,
      timesPlayed: true,
      updatedAt: true,
    },
    orderBy: { updatedAt: 'desc' },
  });
}

export async function getRecentSessionsService(
  userId: string,
  pagination: PaginationParams,
  gameId?: GameId
) {
  const where = { userId, ...(gameId ? { gameId } : {}) };

  const [sessions, total] = await prisma.$transaction([
    prisma.gameSession.findMany({
      where,
      orderBy: { completedAt: 'desc' },
      take:  pagination.limit,
      skip:  pagination.skip,
      select: {
        id: true, gameId: true, level: true,
        score: true, accuracy: true, durationMs: true, completedAt: true,
      },
    }),
    prisma.gameSession.count({ where }),
  ]);

  return buildPaginatedResponse(sessions, total, pagination);
}
