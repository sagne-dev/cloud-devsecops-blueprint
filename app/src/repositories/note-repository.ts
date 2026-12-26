import type { Pool } from 'pg';

export interface Note {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly createdAt: Date;
}

export interface NewNote {
  readonly title: string;
  readonly body: string;
}

export interface Page {
  readonly limit: number;
  readonly offset: number;
}

export interface NoteRepository {
  create(note: NewNote): Promise<Note>;
  findById(id: string): Promise<Note | undefined>;
  list(page: Page): Promise<Note[]>;
}

const columns = 'id, title, body, created_at AS "createdAt"';

/** Values are always passed as parameters, never concatenated into the SQL. */
export function createPostgresNoteRepository(pool: Pool): NoteRepository {
  return {
    async create({ title, body }) {
      const result = await pool.query<Note>(
        `INSERT INTO notes (title, body) VALUES ($1, $2) RETURNING ${columns}`,
        [title, body],
      );
      const [note] = result.rows;
      if (!note) throw new Error('INSERT returned no row');
      return note;
    },

    async findById(id) {
      const result = await pool.query<Note>(`SELECT ${columns} FROM notes WHERE id = $1`, [id]);
      return result.rows[0];
    },

    async list({ limit, offset }) {
      const result = await pool.query<Note>(
        `SELECT ${columns} FROM notes ORDER BY created_at DESC, id DESC LIMIT $1 OFFSET $2`,
        [limit, offset],
      );
      return result.rows;
    },
  };
}
