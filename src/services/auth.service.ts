import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { prisma } from '../prisma/client';
import { AppError } from '../middleware/errorHandler';

const SALT_ROUNDS = 12;
const ACCESS_TOKEN_TTL  = process.env.JWT_EXPIRES_IN  ?? '15m';
const REFRESH_TOKEN_TTL_DAYS = 30;
const RESET_TOKEN_TTL_MINUTES = 60;

// ─── Signup ───────────────────────────────────────────────────────────────────

export async function signupService(name: string, email: string, password: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError('Email already registered', 409);

  const hashed = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await prisma.user.create({
    data: { name, email, password: hashed },
    select: { id: true, name: true, email: true, createdAt: true },
  });

  const { accessToken, refreshToken } = await generateTokenPair(user.id);
  return { user, accessToken, refreshToken };
}

// ─── Login ────────────────────────────────────────────────────────────────────

export async function loginService(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new AppError('Invalid email or password', 401);

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) throw new AppError('Invalid email or password', 401);

  const { accessToken, refreshToken } = await generateTokenPair(user.id);
  return {
    user: { id: user.id, name: user.name, email: user.email },
    accessToken,
    refreshToken,
  };
}

// ─── Refresh ──────────────────────────────────────────────────────────────────

export async function refreshTokenService(token: string) {
  const stored = await prisma.refreshToken.findUnique({ where: { token } });

  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw new AppError('Refresh token invalid or expired', 401);
  }

  // Rotate — revoke old, issue new pair
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date() },
  });

  const { accessToken, refreshToken } = await generateTokenPair(stored.userId);
  return { accessToken, refreshToken };
}

// ─── Logout ───────────────────────────────────────────────────────────────────

export async function logoutService(token: string) {
  await prisma.refreshToken.updateMany({
    where: { token, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

// ─── Password Reset — Request ─────────────────────────────────────────────────

export async function requestPasswordResetService(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });

  // Always return success — avoid user enumeration
  if (!user) return { message: 'If that email exists, a reset link has been sent.' };

  // Invalidate any existing unused tokens
  await prisma.passwordResetToken.updateMany({
    where: { userId: user.id, usedAt: null },
    data: { usedAt: new Date() },
  });

  const rawToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);

  await prisma.passwordResetToken.create({
    data: { userId: user.id, token: rawToken, expiresAt },
  });

  // In production: send email with reset link containing rawToken
  // e.g. https://yourapp.com/reset-password?token=rawToken
  console.log(`[DEV] Password reset token for ${email}: ${rawToken}`);

  return { message: 'If that email exists, a reset link has been sent.' };
}

// ─── Password Reset — Confirm ─────────────────────────────────────────────────

export async function confirmPasswordResetService(token: string, newPassword: string) {
  const record = await prisma.passwordResetToken.findUnique({ where: { token } });

  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new AppError('Reset token is invalid or has expired', 400);
  }

  const hashed = await bcrypt.hash(newPassword, SALT_ROUNDS);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { password: hashed },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    // Revoke all active refresh tokens — forces re-login everywhere
    prisma.refreshToken.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  return { message: 'Password updated successfully.' };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function generateTokenPair(userId: string) {
  const accessToken = jwt.sign({ userId }, process.env.JWT_SECRET!, {
    expiresIn: ACCESS_TOKEN_TTL,
  } as jwt.SignOptions);

  const rawRefresh = crypto.randomBytes(40).toString('hex');
  const expiresAt  = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_TTL_DAYS);

  await prisma.refreshToken.create({
    data: { userId, token: rawRefresh, expiresAt },
  });

  return { accessToken, refreshToken: rawRefresh };
}
