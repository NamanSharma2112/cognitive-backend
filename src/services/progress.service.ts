import { prisma } from '../prisma/client';
import { GameId } from '../../generated/prisma';

// Map each game to the cognitive domain it primarily trains
const GAME_DOMAIN_MAP: Record<GameId, string> = {
  market_rush:    'memory',
  speedy_current: 'processingSpeed',
  blink_trail:    'memory',
  emotion_meadow: 'attention',
  sound_forest:   'attention',
  path_finder:    'planning',
  dual_task_flow: 'dualTask',
};

export async function getProgressSummaryService(userId: string) {
  // Last 8 weeks of game sessions
  const since = new Date();
  since.setDate(since.getDate() - 56);

  const sessions = await prisma.gameSession.findMany({
    where: { userId, completedAt: { gte: since } },
    select: { gameId: true, score: true, accuracy: true, completedAt: true },
    orderBy: { completedAt: 'asc' },
  });

  // Group by ISO week
  const weeks: Record<string, Record<string, number[]>> = {};

  for (const s of sessions) {
    const week = getISOWeek(s.completedAt);
    const domain = GAME_DOMAIN_MAP[s.gameId];
    if (!weeks[week]) weeks[week] = {};
    if (!weeks[week][domain]) weeks[week][domain] = [];
    weeks[week][domain].push(s.score);
  }

  // Compute weekly averages
  const trend = Object.entries(weeks).map(([week, domains]) => {
    const avg = (arr: number[]) =>
      arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null;

    return {
      week,
      attention:       avg(domains['attention'] ?? []),
      memory:          avg(domains['memory'] ?? []),
      processingSpeed: avg(domains['processingSpeed'] ?? []),
      planning:        avg(domains['planning'] ?? []),
      dualTask:        avg(domains['dualTask'] ?? []),
    };
  });

  // Latest assessment summary
  const latestAssessment = await prisma.assessment.findFirst({
    where: { userId },
    orderBy: { submittedAt: 'desc' },
    select: {
      severity: true,
      totalScore: true,
      attentionScore: true,
      shortTermMemScore: true,
      longTermMemScore: true,
      processingSpeedScore: true,
      adlScore: true,
      submittedAt: true,
    },
  });

  // All-time stats
  const totalSessions = await prisma.gameSession.count({ where: { userId } });
  const scores = await prisma.score.findMany({
    where: { userId },
    select: { gameId: true, bestScore: true, timesPlayed: true },
  });

  return { trend, latestAssessment, totalSessions, scores };
}

function getISOWeek(date: Date): string {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}
