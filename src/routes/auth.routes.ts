import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  signupService,
  loginService,
  refreshTokenService,
  logoutService,
  requestPasswordResetService,
  confirmPasswordResetService,
} from '../services/auth.service';

const router = Router();

const signupSchema = z.object({
  name:     z.string().min(2),
  email:    z.string().email(),
  password: z.string().min(8),
});

const loginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const resetRequestSchema = z.object({
  email: z.string().email(),
});

const resetConfirmSchema = z.object({
  token:       z.string().min(1),
  newPassword: z.string().min(8),
});

// POST /auth/signup
router.post('/signup', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, password } = signupSchema.parse(req.body);
    const result = await signupService(name, email, password);
    res.status(201).json(result);
  } catch (err) { next(err); }
});

// POST /auth/login
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const result = await loginService(email, password);
    res.json(result);
  } catch (err) { next(err); }
});

// POST /auth/refresh  — swap refresh token for new token pair
router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = refreshSchema.parse(req.body);
    const result = await refreshTokenService(refreshToken);
    res.json(result);
  } catch (err) { next(err); }
});

// POST /auth/logout  — revoke refresh token
router.post('/logout', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = refreshSchema.parse(req.body);
    await logoutService(refreshToken);
    res.json({ message: 'Logged out successfully.' });
  } catch (err) { next(err); }
});

// POST /auth/password-reset/request
router.post('/password-reset/request', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email } = resetRequestSchema.parse(req.body);
    const result = await requestPasswordResetService(email);
    res.json(result);
  } catch (err) { next(err); }
});

// POST /auth/password-reset/confirm
router.post('/password-reset/confirm', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token, newPassword } = resetConfirmSchema.parse(req.body);
    const result = await confirmPasswordResetService(token, newPassword);
    res.json(result);
  } catch (err) { next(err); }
});

export default router;
