import Database from 'better-sqlite3';

import type { Db, SqlParam } from '../migrations';

/** In-memory SQLite for Jest, exposing the same async API as expo-sqlite. */
export function createTestDb(): Db & { close(): void } {
  const sqlite = new Database(':memory:');
  return {
    async execAsync(source) {
      sqlite.exec(source);
    },
    async runAsync(source, ...params: SqlParam[]) {
      const result = sqlite.prepare(source).run(...params);
      return { lastInsertRowId: Number(result.lastInsertRowid), changes: result.changes };
    },
    async getFirstAsync<T>(source: string, ...params: SqlParam[]) {
      const statement = sqlite.prepare(source);
      const row = statement.reader ? statement.get(...params) : undefined;
      return (row ?? null) as T | null;
    },
    async getAllAsync<T>(source: string, ...params: SqlParam[]) {
      return sqlite.prepare(source).all(...params) as T[];
    },
    async withTransactionAsync(task) {
      sqlite.exec('BEGIN');
      try {
        await task();
        sqlite.exec('COMMIT');
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
    close() {
      sqlite.close();
    },
  };
}
