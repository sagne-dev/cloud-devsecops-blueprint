import { describe, expect, it, vi } from 'vitest';
import type { Note, NoteRepository } from '../../src/repositories/note-repository.ts';
import { createNoteService } from '../../src/services/note-service.ts';
import { NotFoundError } from '../../src/utils/errors.ts';

const note = (id: string): Note => ({ id, title: 'Title', body: '', createdAt: new Date(0) });

function fakeRepository(overrides: Partial<NoteRepository> = {}): NoteRepository {
  return {
    create: () => Promise.resolve(note('new')),
    findById: () => Promise.resolve(undefined),
    list: () => Promise.resolve([]),
    ...overrides,
  };
}

describe('note service', () => {
  it('throws NotFoundError when a note does not exist', async () => {
    await expect(createNoteService(fakeRepository()).get('missing')).rejects.toThrow(NotFoundError);
  });

  it('requests one extra row, and hides it from the caller', async () => {
    const list = vi.fn(() => Promise.resolve([note('1'), note('2'), note('3')]));
    const result = await createNoteService(fakeRepository({ list })).list({ limit: 2, offset: 4 });

    expect(list).toHaveBeenCalledWith({ limit: 3, offset: 4 });
    expect(result.items.map((item) => item.id)).toEqual(['1', '2']);
    expect(result.hasMore).toBe(true);
  });

  it('reports no further page when the last one is exactly full', async () => {
    const list = () => Promise.resolve([note('1'), note('2')]);
    const result = await createNoteService(fakeRepository({ list })).list({ limit: 2, offset: 0 });
    expect(result).toMatchObject({ hasMore: false });
    expect(result.items).toHaveLength(2);
  });
});
