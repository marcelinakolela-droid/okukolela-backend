import express from 'express';
import { createRequireAuth } from '../middleware/requireAuth.js';
import { loadUsers, loadProgressStore, saveProgressStore } from '../store.js';

export function createSocialRouter(accessSecret) {
  const router = express.Router();
  const requireAuth = createRequireAuth(accessSecret);

  // Get leaderboard (top 50 by XP)
  router.get('/leaderboard', requireAuth, async (req, res) => {
    try {
      const usersState = await loadUsers();
      const progressStore = await loadProgressStore();
      const items = progressStore.items || [];

      const entries = usersState.users.map((u) => {
        const userProgress = items.find((p) => p.userId === u.id);
        return {
          userId: u.id,
          name: u.name || u.email,
          xp: userProgress?.xp ?? 0,
          streak: userProgress?.streak ?? 0,
          completedLessons: userProgress?.completedLessonIds?.length ?? 0,
        };
      });

      entries.sort((a, b) => b.xp - a.xp);
      return res.json({ leaderboard: entries.slice(0, 50) });
    } catch (error) {
      console.error('Erro ao carregar leaderboard:', error);
      return res.status(500).json({ error: 'Erro ao carregar leaderboard' });
    }
  });

  // Send friend request
  router.post('/friends/request', requireAuth, express.json(), async (req, res) => {
    try {
      const { friendId } = req.body;
      if (!friendId) {
        return res.status(400).json({ error: 'friendId obrigatório' });
      }
      if (friendId === req.user.id) {
        return res.status(400).json({ error: 'Não podes adicionar-te a ti mesmo' });
      }

      const usersState = await loadUsers();
      const friend = usersState.users.find((u) => u.id === friendId);
      if (!friend) {
        return res.status(404).json({ error: 'Utilizador não encontrado' });
      }

      const progressStore = await loadProgressStore();
      const friendships = progressStore.friendships || [];

      const existing = friendships.find(
        (f) =>
          (f.fromId === req.user.id && f.toId === friendId) ||
          (f.fromId === friendId && f.toId === req.user.id),
      );
      if (existing) {
        return res.status(409).json({
          error: existing.status === 'accepted' ? 'Já são amigos' : 'Pedido já enviado',
        });
      }

      friendships.push({
        id: `${req.user.id}_${friendId}_${Date.now()}`,
        fromId: req.user.id,
        toId: friendId,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });

      await saveProgressStore({ ...progressStore, friendships });
      return res.status(201).json({ ok: true });
    } catch (error) {
      console.error('Erro ao enviar pedido de amizade:', error);
      return res.status(500).json({ error: 'Erro ao enviar pedido de amizade' });
    }
  });

  // Accept/reject friend request
  router.put('/friends/request/:id', requireAuth, express.json(), async (req, res) => {
    try {
      const { status } = req.body;
      if (!status || !['accepted', 'rejected'].includes(status)) {
        return res.status(400).json({ error: 'Status inválido' });
      }

      const progressStore = await loadProgressStore();
      const friendships = progressStore.friendships || [];
      const request = friendships.find((f) => f.id === req.params.id);

      if (!request) {
        return res.status(404).json({ error: 'Pedido não encontrado' });
      }
      if (request.toId !== req.user.id) {
        return res.status(403).json({ error: 'Este pedido não é para ti' });
      }

      request.status = status;
      await saveProgressStore({ ...progressStore, friendships });
      return res.json({ ok: true });
    } catch (error) {
      console.error('Erro ao responder pedido:', error);
      return res.status(500).json({ error: 'Erro ao responder pedido' });
    }
  });

  // List friends and pending requests
  router.get('/friends', requireAuth, async (req, res) => {
    try {
      const progressStore = await loadProgressStore();
      const friendships = progressStore.friendships || [];
      const usersState = await loadUsers();

      const myFriendships = friendships.filter(
        (f) => f.fromId === req.user.id || f.toId === req.user.id,
      );

      const enriched = myFriendships.map((f) => {
        const friendId = f.fromId === req.user.id ? f.toId : f.fromId;
        const friend = usersState.users.find((u) => u.id === friendId);
        return {
          id: f.id,
          friendId,
          friendName: friend?.name || friend?.email || 'Desconhecido',
          status: f.status,
          createdAt: f.createdAt,
          isIncoming: f.toId === req.user.id,
        };
      });

      return res.json({ friends: enriched });
    } catch (error) {
      console.error('Erro ao listar amigos:', error);
      return res.status(500).json({ error: 'Erro ao listar amigos' });
    }
  });

  // Remove friend
  router.delete('/friends/:id', requireAuth, async (req, res) => {
    try {
      const progressStore = await loadProgressStore();
      const friendships = (progressStore.friendships || []).filter(
        (f) => f.id !== req.params.id,
      );
      await saveProgressStore({ ...progressStore, friendships });
      return res.json({ ok: true });
    } catch (error) {
      console.error('Erro ao remover amigo:', error);
      return res.status(500).json({ error: 'Erro ao remover amigo' });
    }
  });

  return router;
}
