import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.ts';
import type { NoteService } from '../../src/services/note-service.ts';
import { createCapturingLogger } from '../helpers/log-capture.ts';

interface ErrorBody {
  error: { code: string; message: string; requestId: string };
}

function setup({ ready = true } = {}) {
  const failure = () => Promise.reject(new Error('internal-detail'));
  const noteService: NoteService = { create: failure, get: failure, list: failure };
  const { logger, output } = createCapturingLogger();
  const app = createApp({
    logger,
    noteService,
    readinessService: { isReady: () => Promise.resolve(ready) },
  });
  return { app, output };
}

describe('health endpoints', () => {
  it('reports ready when dependencies are available', async () => {
    await request(setup().app).get('/ready').expect(200, { status: 'ready' });
  });

  it('stays healthy but not ready when the database is down', async () => {
    const { app } = setup({ ready: false });
    await request(app).get('/health').expect(200, { status: 'ok' });
    await request(app).get('/ready').expect(503, { status: 'unavailable' });
  });
});

describe('error handling', () => {
  it('hides internal errors from the client but logs them', async () => {
    const { app, output } = setup();
    const response = await request(app).get('/notes').expect(500);
    expect((response.body as ErrorBody).error.code).toBe('INTERNAL_ERROR');
    expect(response.text).not.toContain('internal-detail');
    expect(output()).toContain('internal-detail');
  });

  it('returns JSON for unknown routes', async () => {
    const response = await request(setup().app).get('/missing').expect(404);
    expect((response.body as ErrorBody).error.message).toBe('Route not found');
  });

  it('returns 400 for malformed JSON', async () => {
    const response = await request(setup().app)
      .post('/notes')
      .type('json')
      .send('{"title":')
      .expect(400);
    expect((response.body as ErrorBody).error.code).toBe('BAD_REQUEST');
  });

  it('returns 413 for oversized bodies', async () => {
    await request(setup().app)
      .post('/notes')
      .send({ title: 'x', body: 'x'.repeat(70_000) })
      .expect(413);
  });
});

describe('request IDs', () => {
  it('reuses a valid caller-supplied ID in the header and error body', async () => {
    const response = await request(setup().app).get('/missing').set('x-request-id', 'trace-123');
    expect(response.headers['x-request-id']).toBe('trace-123');
    expect((response.body as ErrorBody).error.requestId).toBe('trace-123');
  });

  it.each(['has spaces', 'x'.repeat(65), '{"a":1}'])('replaces the unsafe ID %j', async (id) => {
    const response = await request(setup().app).get('/health').set('x-request-id', id);
    expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe('security defaults', () => {
  it('sets security headers and allows no cross-origin reads', async () => {
    const { headers } = await request(setup().app)
      .get('/health')
      .set('origin', 'https://other.example');
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['content-security-policy']).toBeDefined();
    expect(headers['x-powered-by']).toBeUndefined();
    expect(headers['access-control-allow-origin']).toBeUndefined();
  });

  it('does not log headers or query strings', async () => {
    const { app, output } = setup();
    await request(app).get('/health?key=query-secret').set('authorization', 'Bearer header-secret');
    expect(output()).toContain('"path":"/health"');
    expect(output()).not.toMatch(/query-secret|header-secret/);
  });
});
