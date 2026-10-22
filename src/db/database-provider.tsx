import { SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import type { PropsWithChildren } from 'react';

import { migrate, type Db } from './migrations';

export const DATABASE_NAME = 'roomventory.db';

async function initialize(db: SQLiteDatabase) {
  await migrate(db);
}

export function DatabaseProvider({ children }: PropsWithChildren) {
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={initialize}>
      {children}
    </SQLiteProvider>
  );
}

/** The app database, typed as the narrow `Db` interface used by repositories. */
export function useDb(): Db {
  return useSQLiteContext();
}
