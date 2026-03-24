import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

import authRoutes       from './routes/auth.routes';
import userRoutes       from './routes/user.routes';
import gameRoutes       from './routes/game.routes';
import assessmentRoutes from './routes/assessment.routes';
import progressRoutes   from './routes/progress.routes';
import { errorHandler } from './middleware/errorHandler';

const app = express();
const PORT = process.env.PORT ?? 3000;

// ─── Global Middleware ────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// Rate limiting — 100 req/15 min per IP
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later.' },
  })
);

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/auth',       authRoutes);
app.use('/users',      userRoutes);
app.use('/games',      gameRoutes);
app.use('/assessment', assessmentRoutes);
app.use('/progress',   progressRoutes);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Error Handler (must be last) ─────────────────────────────────────────────
app.use(errorHandler);

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🧠 Cognitive backend running on http://localhost:${PORT}`);
  console.log(`   ENV: ${process.env.NODE_ENV ?? 'development'}`);
});
