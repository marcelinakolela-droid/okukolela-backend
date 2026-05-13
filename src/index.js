import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { initializeFirebase, isFirestoreAvailable } from './firebase.js';
import { createAuthRouter } from './routes/auth.js';
import { createProgressRouter } from './routes/progress.js';
import { createCoursesRouter } from './routes/courses.js';
import { createAdminRouter } from './routes/admin.js';
import { createSocialRouter } from './routes/social.js';

// Inicializar Firebase (se credenciais estiverem disponíveis)
initializeFirebase();

const PORT = Number(process.env.PORT || 3000);
const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'dev-access-secret-change-me';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-me';
const ACCESS_TOKEN_MINUTES = Number(process.env.ACCESS_TOKEN_MINUTES || 15);
const REFRESH_TOKEN_DAYS = Number(process.env.REFRESH_TOKEN_DAYS || 30);
const RAILWAY_ENV = process.env.NODE_ENV || 'development';
const FIREBASE_ACTIVE = isFirestoreAvailable();

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);
app.options('*', cors({ origin: true, credentials: true }));

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'okukolela-api',
    environment: RAILWAY_ENV,
    port: PORT,
    firebase: FIREBASE_ACTIVE ? 'connected' : 'local',
  });
});

app.get('/', (_req, res) => {
  res.json({
    message: 'Okukolela API is running. Use /health for status.',
    environment: RAILWAY_ENV,
    firebase: FIREBASE_ACTIVE ? 'connected' : 'local',
  });
});

app.use(
  '/api/auth',
  createAuthRouter({
    accessSecret: JWT_ACCESS_SECRET,
    refreshSecret: JWT_REFRESH_SECRET,
    accessTokenMinutes: ACCESS_TOKEN_MINUTES,
    refreshTokenDays: REFRESH_TOKEN_DAYS,
  }),
);

app.use('/api/progress', createProgressRouter(JWT_ACCESS_SECRET));
app.use('/api/cursos', createCoursesRouter());
app.use('/api/admin', createAdminRouter(JWT_ACCESS_SECRET));
app.use('/api/social', createSocialRouter(JWT_ACCESS_SECRET));

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`\n🚀 Okukolela API em http://localhost:${PORT}`);
  console.log(`✅ Backend pronto para receber requisições\n`);
});

// Tratamento de erros não capturados
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  process.exit(1);
});
