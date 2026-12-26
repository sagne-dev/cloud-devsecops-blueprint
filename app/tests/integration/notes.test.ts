import type { Express } from 'express';
import type { Pool } from 'pg';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.ts';
import { createPool } from '../../src/database/pool.ts';
import { createPostgresNoteRepository } from '../../src/repositories/note-repository.ts';
import { createNoteService } from '../../src/services/note-service.ts';
import { createReadinessService } from '../../src/services/readiness-service.ts';
import { createLogger } from '../../src/utils/logger.ts';
import { testDatabase } from './database.ts';

interface NoteBody {
  id: string;
  title: string;
  body: string;
  createdAt: string;
}
interface ListBody {
  items: NoteBody[];
  hasMore: boolean;
}

const logger = createLogger('silent');

function buildApp(pool: Pool): Express {
  return createApp({
    logger,
    noteService: createNoteService(createPostgresNoteRepository(pool)),
    readinessService: createReadinessService(pool, logger),
  });
}

let pool: Pool;
let app: Express;

beforeAll(() => {
  pool = createPool(testDatabase, logger);
  app = buildApp(pool);
});
beforeEach(async () => {
  await pool.query('TRUNCATE notes');
});
afterAll(async () => {
  await pool.end();
});

async function createNote(title: string): Promise<NoteBody> {
  const response = await request(app).post('/notes').send({ title }).expect(201);
  return response.body as NoteBody;
}

describe('notes API', () => {
  it('creates a note that can be fetched from its Location', async () => {
    const created = await request(app)
      .post('/notes')
      .send({ title: '  First  ', body: 'Hello' })
      .expect(201);
    expect(created.body).toMatchObject({ title: 'First', body: 'Hello' });

    const fetched = await request(app)
      .get(created.headers.location ?? '')
      .expect(200);
    expect(fetched.body).toEqual(created.body);
  });

  it('stores SQL in user input as plain text', async () => {
    const title = "'); DROP TABLE notes; --";
    const { id } = await createNote(title);
    const response = await request(app).get(`/notes/${id}`).expect(200);
    expect((response.body as NoteBody).title).toBe(title);
  });

  it('lists newest first, one page at a time', async () => {
    for (const title of ['one', 'two', 'three']) await createNote(title);

    const first = (await request(app).get('/notes?limit=2').expect(200)).body as ListBody;
    expect(first.items.map((note) => note.title)).toEqual(['three', 'two']);
    expect(first.hasMore).toBe(true);

    const second = (await request(app).get('/notes?limit=2&offset=2').expect(200)).body as ListBody;
    expect(second.items.map((note) => note.title)).toEqual(['one']);
    expect(second.hasMore).toBe(false);
  });

  it('returns 404 for an unknown note', async () => {
    await request(app).get('/notes/00000000-0000-4000-8000-000000000000').expect(404);
  });

  it.each([
    ['no body', undefined],
    ['a missing title', {}],
    ['a blank title', { title: '   ' }],
    ['a long title', { title: 'x'.repeat(201) }],
    ['an unknown field', { title: 'ok', admin: true }],
    ['a NUL character', { title: 'a\0b' }],
  ])('rejects %s', async (_name, payload) => {
    await request(app).post('/notes').send(payload).expect(400);
  });

  it.each(['/notes/not-a-uuid', '/notes?limit=0', '/notes?limit=101', '/notes?offset=-1'])(
    'rejects %s',
    async (path) => {
      await request(app).get(path).expect(400);
    },
  );
});

describe('readiness', () => {
  it('is ready when PostgreSQL responds', async () => {
    await request(app).get('/ready').expect(200);
  });

  it('is not ready, but still healthy, when PostgreSQL is unreachable', async () => {
    const brokenPool = createPool({ ...testDatabase, port: 1 }, logger);
    const brokenApp = buildApp(brokenPool);
    await request(brokenApp).get('/ready').expect(503);
    await request(brokenApp).get('/health').expect(200);
    await brokenPool.end();
  });
});
