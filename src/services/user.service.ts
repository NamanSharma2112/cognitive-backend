import { prisma } from '../prisma/client';
import { AppError } from '../middleware/errorHandler';

export async function getProfileService(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      profile: true,
    },
  });
  if (!user) throw new AppError('User not found', 404);
  return user;
}

export async function upsertProfileService(
  userId: string,
  data: {
    age?: number;
    sex?: string;
    medicalConditions?: string;
    lifestyle?: string;
  }
) {
  const profile = await prisma.profile.upsert({
    where: { userId },
    update: data,
    create: { userId, ...data },
  });
  return profile;
}
