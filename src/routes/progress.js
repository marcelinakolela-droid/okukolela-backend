import express from 'express';
import { createRequireAuth } from '../middleware/requireAuth.js';
import { loadProgress, saveProgress } from '../store.js';

export function createProgressRouter(accessSecret) {
  const router = express.Router();
  const requireAuth = createRequireAuth(accessSecret);

  router.get('/', requireAuth, async (req, res) => {
    try {
      const progressData = await loadProgress(req.user.id);
      if (!progressData) {
        return res.json({ progress: null });
      }
      return res.json({ 
        progress: progressData,
        updatedAt: progressData.updatedAt || new Date().toISOString(),
      });
    } catch (error) {
      console.error('Erro ao carregar progress:', error);
      return res.status(500).json({ error: 'Erro ao carregar progresso' });
    }
  });

  router.put('/', requireAuth, express.json({ limit: '2mb' }), async (req, res) => {
    try {
      const payload = req.body;
      if (!payload || typeof payload !== 'object') {
        return res.status(400).json({ error: 'Corpo JSON inválido' });
      }

      const now = new Date().toISOString();
      await saveProgress(req.user.id, {
        ...payload,
        updatedAt: now,
      });
      
      return res.json({ ok: true, updatedAt: now });
    } catch (error) {
      console.error('Erro ao salvar progress:', error);
      return res.status(500).json({ error: 'Erro ao salvar progresso' });
    }
  });

  return router;
}
