import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

// Real SQLite constraints and atomic batches; Cloudflare runtime verification is separate.
export class SqliteD1 {
  constructor() {
    this.sqlite = new DatabaseSync(':memory:');
    this.sqlite.exec('PRAGMA foreign_keys = ON');
    this.sqlite.exec(readFileSync(new URL('../../src/database/schema.sql', import.meta.url), 'utf8'));
  }
  prepare(sql) {
    const statement = this.sqlite.prepare(sql);
    const wrap = (args = []) => ({
      bind: (...values) => wrap(values),
      first: async (column) => { const row = statement.get(...args) ?? null; return column && row ? row[column] : row; },
      all: async () => ({ success: true, results: statement.all(...args) }),
      run: async () => {
        if (statement.columns().length) return { success: true, results: statement.all(...args), meta: { changes: 0 } };
        const result = statement.run(...args);
        return { success: true, results: [], meta: { changes: Number(result.changes) } };
      },
    });
    return wrap();
  }
  async batch(statements) {
    this.sqlite.exec('BEGIN');
    try {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      this.sqlite.exec('COMMIT');
      return results;
    } catch (error) { this.sqlite.exec('ROLLBACK'); throw error; }
  }
  close() { this.sqlite.close(); }
}
