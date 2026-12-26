import { Router } from 'express';
import type { NoteController } from '../controllers/note-controller.ts';

export function createNoteRoutes(controller: NoteController): Router {
  const router = Router();
  router.post('/', controller.create);
  router.get('/', controller.list);
  router.get('/:id', controller.get);
  return router;
}
