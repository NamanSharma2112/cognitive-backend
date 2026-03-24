import { CognitiveDomain } from '../../generated/prisma';
import { prisma } from '../prisma/client';
import { PaginationParams, buildPaginatedResponse } from '../middleware/paginate';

function classifySeverity(total: number): string {
  if (total <= 25) return 'Severe';
  if (total <= 50) return 'Moderate';
  if (total <= 70) return 'Mild';
  return 'Normal';
}

type DomainAnswers = { questionNo: number; answer: number }[];

interface AssessmentPayload {
  attention:                  DomainAnswers;
  short_term_memory:          DomainAnswers;
  long_term_memory:           DomainAnswers;
  processing_speed:           DomainAnswers;
  activities_of_daily_living: DomainAnswers;
}

function domainScore(answers: DomainAnswers): number {
  return answers.reduce((sum, q) => sum + q.answer, 0);
}

export async function submitAssessmentService(userId: string, payload: AssessmentPayload) {
  const attentionScore       = domainScore(payload.attention);
  const shortTermMemScore    = domainScore(payload.short_term_memory);
  const longTermMemScore     = domainScore(payload.long_term_memory);
  const processingSpeedScore = domainScore(payload.processing_speed);
  const adlScore             = domainScore(payload.activities_of_daily_living);
  const totalScore           = attentionScore + shortTermMemScore + longTermMemScore + processingSpeedScore + adlScore;
  const severity             = classifySeverity(totalScore);

  const responseRows = [
    ...payload.attention.map((q)                  => ({ domain: CognitiveDomain.attention,                  ...q })),
    ...payload.short_term_memory.map((q)          => ({ domain: CognitiveDomain.short_term_memory,          ...q })),
    ...payload.long_term_memory.map((q)           => ({ domain: CognitiveDomain.long_term_memory,           ...q })),
    ...payload.processing_speed.map((q)           => ({ domain: CognitiveDomain.processing_speed,           ...q })),
    ...payload.activities_of_daily_living.map((q) => ({ domain: CognitiveDomain.activities_of_daily_living, ...q })),
  ];

  const assessment = await prisma.assessment.create({
    data: {
      userId,
      attentionScore,
      shortTermMemScore,
      longTermMemScore,
      processingSpeedScore,
      adlScore,
      totalScore,
      severity,
      responses: { create: responseRows },
    },
    include: { responses: true },
  });

  return assessment;
}

export async function getAssessmentHistoryService(
  userId: string,
  pagination: PaginationParams
) {
  const where = { userId };

  const [assessments, total] = await prisma.$transaction([
    prisma.assessment.findMany({
      where,
      orderBy: { submittedAt: 'desc' },
      take: pagination.limit,
      skip: pagination.skip,
      select: {
        id: true, submittedAt: true,
        attentionScore: true, shortTermMemScore: true,
        longTermMemScore: true, processingSpeedScore: true,
        adlScore: true, totalScore: true, severity: true,
      },
    }),
    prisma.assessment.count({ where }),
  ]);

  return buildPaginatedResponse(assessments, total, pagination);
}
