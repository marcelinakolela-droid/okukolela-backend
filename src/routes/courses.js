import express from 'express';
import { getAllCourses, getCourse } from '../store.js';

export function createCoursesRouter() {
  const router = express.Router();

  // GET /api/cursos - Listar todos os cursos
  router.get('/', async (req, res) => {
    try {
      const cursos = await getAllCourses();
      res.json(cursos);
    } catch (error) {
      console.error('Erro ao buscar cursos:', error);
      res.status(500).json({ error: 'Erro interno do servidor' });
    }
  });

  // GET /api/cursos/:id - Buscar curso específico
  router.get('/:id', async (req, res) => {
    try {
      const curso = await getCourse(req.params.id);
      if (curso) {
        res.json(curso);
      } else {
        res.status(404).json({ error: 'Curso não encontrado' });
      }
    } catch (error) {
      console.error('Erro ao buscar curso:', error);
      res.status(500).json({ error: 'Erro interno do servidor' });
    }
  });

  return router;
}