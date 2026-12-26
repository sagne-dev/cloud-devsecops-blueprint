import type { NewNote, Note, NoteRepository, Page } from '../repositories/note-repository.ts';
import { NotFoundError } from '../utils/errors.ts';

export interface NoteList {
  readonly items: Note[];
  readonly hasMore: boolean;
}

export interface NoteService {
  create(note: NewNote): Promise<Note>;
  get(id: string): Promise<Note>;
  list(page: Page): Promise<NoteList>;
}

export function createNoteService(repository: NoteRepository): NoteService {
  return {
    create: (note) => repository.create(note),

    async get(id) {
      const note = await repository.findById(id);
      if (!note) throw new NotFoundError('Note not found');
      return note;
    },

    async list({ limit, offset }) {
      // Fetching one extra row shows whether another page exists, without a COUNT query.
      const notes = await repository.list({ limit: limit + 1, offset });
      return { items: notes.slice(0, limit), hasMore: notes.length > limit };
    },
  };
}
