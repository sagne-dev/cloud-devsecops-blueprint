import type { RequestHandler } from 'express';
import { z } from 'zod';
import type { NoteService } from '../services/note-service.ts';
import { parseOrThrow } from '../utils/validation.ts';

// PostgreSQL text columns cannot store NUL characters.
const text = z.string().refine((value) => !value.includes('\0'), 'Must not contain NUL characters');

const createNoteSchema = z.strictObject({
  title: text.trim().min(1).max(200),
  body: text.max(10_000).default(''),
});

const noteParamsSchema = z.object({ id: z.guid() });

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
});

export interface NoteController {
  readonly create: RequestHandler;
  readonly get: RequestHandler;
  readonly list: RequestHandler;
}

export function createNoteController(service: NoteService): NoteController {
  return {
    create: async (req, res) => {
      const note = await service.create(parseOrThrow(createNoteSchema, req.body));
      res.status(201).location(`/notes/${note.id}`).json(note);
    },
    get: async (req, res) => {
      const { id } = parseOrThrow(noteParamsSchema, req.params);
      res.json(await service.get(id));
    },
    list: async (req, res) => {
      res.json(await service.list(parseOrThrow(listQuerySchema, req.query)));
    },
  };
}
