import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { v4 as uuidv4 } from 'uuid';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../authTokens.js';
import { loadUsers, saveUsers, loadSessions, saveSessions } from '../store.js';
import { createRequireAuth } from '../middleware/requireAuth.js';

const SALT = 10;

function hashRefreshToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function findUserByEmail(state, email) {
  return state.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

function findSessionByRefreshHash(sessionsState, hash) {
  return sessionsState.sessions.find((s) => s.refreshTokenHash === hash);
}

export function createAuthRouter(config) {
  const {
    accessSecret,
    refreshSecret,
    accessTokenMinutes,
    refreshTokenDays,
  } = config;

  const router = express.Router();
  const requireAuth = createRequireAuth(accessSecret);

  function issueTokens(userId, email) {
    const expiresInSeconds = accessTokenMinutes * 60;
    const accessToken = signAccessToken(
      { sub: userId, email },
      accessSecret,
      `${accessTokenMinutes}m`,
    );
    const refreshToken = signRefreshToken(
      { sub: userId, email },
      refreshSecret,
      `${refreshTokenDays}d`,
    );
    return { accessToken, refreshToken, expiresInSeconds };
  }

  function storeRefreshSession(refreshToken, userId) {
    const hash = hashRefreshToken(refreshToken);
    const expiresAt = Date.now() + refreshTokenDays * 86400000;
    return loadSessions().then((sessionsState) => {
      sessionsState.sessions.push({
        id: uuidv4(),
        userId,
        refreshTokenHash: hash,
        expiresAt,
      });
      return saveSessions(sessionsState);
    }).catch((err) => {
      console.error('Error storing refresh session:', err);
    });
  }

  router.post('/register', express.json(), async (req, res) => {
    const { email, password, name } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email e palavra-passe são obrigatórios' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Palavra-passe deve ter pelo menos 6 caracteres' });
    }

    const state = await loadUsers();
    if (findUserByEmail(state, email)) {
      return res.status(409).json({ error: 'Este email já está registado' });
    }

    const id = String(state.nextId++);
    const passwordHash = await bcrypt.hash(password, SALT);
    const trimmedEmail = String(email).trim();
    const userName = (name && String(name).trim()) || 'Utilizador';
    state.users.push({
      id,
      email: trimmedEmail,
      name: userName,
      passwordHash,
      role: 'user',
    });
    await saveUsers(state);

    const tokens = issueTokens(id, trimmedEmail);
    await storeRefreshSession(tokens.refreshToken, id);

    return res.status(201).json({
      user: { id, email: trimmedEmail, name: userName, role: 'user' },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresInSeconds: tokens.expiresInSeconds,
    });
  });

  router.post('/login', express.json(), async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email e palavra-passe são obrigatórios' });
    }

    const state = await loadUsers();
    const user = findUserByEmail(state, email);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const tokens = issueTokens(user.id, user.email);
    await storeRefreshSession(tokens.refreshToken, user.id);

    return res.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role || 'user' },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresInSeconds: tokens.expiresInSeconds,
    });
  });

  router.post('/refresh', express.json(), async (req, res) => {
    const { refreshToken } = req.body || {};
    if (!refreshToken || typeof refreshToken !== 'string') {
      return res.status(400).json({ error: 'refreshToken obrigatório' });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken, refreshSecret);
    } catch {
      return res.status(401).json({ error: 'Sessão inválida' });
    }

    if (decoded.typ !== 'refresh' || !decoded.sub) {
      return res.status(401).json({ error: 'Token inválido' });
    }

    const hash = hashRefreshToken(refreshToken);
    const sessionsState = await loadSessions();
    const sess = findSessionByRefreshHash(sessionsState, hash);
    if (!sess || sess.userId !== decoded.sub) {
      return res.status(401).json({ error: 'Sessão revogada ou inválida' });
    }
    if (Date.now() > sess.expiresAt) {
      sessionsState.sessions = sessionsState.sessions.filter((s) => s.id !== sess.id);
      await saveSessions(sessionsState);
      return res.status(401).json({ error: 'Sessão expirada' });
    }

    const usersState = await loadUsers();
    const user = usersState.users.find((u) => u.id === decoded.sub);
    if (!user) {
      return res.status(401).json({ error: 'Utilizador não encontrado' });
    }

    const tokens = issueTokens(user.id, user.email);
    sessionsState.sessions = sessionsState.sessions.filter((s) => s.id !== sess.id);
    await saveSessions(sessionsState);
    await storeRefreshSession(tokens.refreshToken, user.id);

    return res.json({
      user: { id: user.id, email: user.email, name: user.name },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresInSeconds: tokens.expiresInSeconds,
    });
  });

  router.post('/logout', requireAuth, express.json(), async (req, res) => {
    const { refreshToken } = req.body || {};
    if (refreshToken && typeof refreshToken === 'string') {
      const hash = hashRefreshToken(refreshToken);
      const sessionsState = await loadSessions();
      sessionsState.sessions = sessionsState.sessions.filter((s) => s.refreshTokenHash !== hash);
      await saveSessions(sessionsState);
    }
    return res.json({ ok: true });
  });

  router.get('/me', requireAuth, async (req, res) => {
    const state = await loadUsers();
    const user = state.users.find((u) => u.id === req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'Não encontrado' });
    }
    return res.json({ id: user.id, email: user.email, name: user.name, role: user.role || 'user' });
  });

  return router;
}
