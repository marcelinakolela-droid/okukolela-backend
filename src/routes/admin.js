import express from 'express';
import { createRequireAuth } from '../middleware/requireAuth.js';
import { loadUsers, saveUsers, loadProgressStore } from '../store.js';

export function createAdminRouter(accessSecret) {
  const router = express.Router();
  const requireAuth = createRequireAuth(accessSecret);

  // Middleware to check admin role
  const requireAdmin = async (req, res, next) => {
    const state = await loadUsers();
    const user = state.users.find((u) => u.id === req.user.id);
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Acesso restrito a administradores' });
    }
    next();
  };

  // List all users
  router.get('/users', requireAuth, requireAdmin, async (req, res) => {
    try {
      const state = await loadUsers();
      const safeUsers = state.users.map(({ passwordHash, ...u }) => u);
      return res.json({ users: safeUsers });
    } catch (error) {
      console.error('Erro ao listar users:', error);
      return res.status(500).json({ error: 'Erro ao listar utilizadores' });
    }
  });

  // Update user role
  router.put('/users/:id/role', requireAuth, requireAdmin, express.json(), async (req, res) => {
    try {
      const { role } = req.body;
      if (!role || !['user', 'admin'].includes(role)) {
        return res.status(400).json({ error: 'Role inválida' });
      }
      const state = await loadUsers();
      const user = state.users.find((u) => u.id === req.params.id);
      if (!user) {
        return res.status(404).json({ error: 'Utilizador não encontrado' });
      }
      user.role = role;
      await saveUsers(state);
      return res.json({ ok: true, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    } catch (error) {
      console.error('Erro ao atualizar role:', error);
      return res.status(500).json({ error: 'Erro ao atualizar role' });
    }
  });

  // Get all user progress (aggregated)
  router.get('/progress', requireAuth, requireAdmin, async (req, res) => {
    try {
      const store = await loadProgressStore();
      return res.json({ progress: store.items || [] });
    } catch (error) {
      console.error('Erro ao carregar progresso:', error);
      return res.status(500).json({ error: 'Erro ao carregar progresso' });
    }
  });

  return router;
}
