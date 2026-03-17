/**
 * Database connection singleton.
 *
 * Uses better-sqlite3 for SQLite and Drizzle ORM for type-safe queries.
 * Supports a singleton pattern so tests can use an in-memory database
 * by calling initDb(':memory:') before any queries.
 *
 * Uses Drizzle Kit programmatic migrations instead of raw CREATE TABLE.
 */
import { mkdirSync } from 'fs';
import { dirname, resolve } from 'path';
import Database from 'better-sqlite3';
import { drizzle, BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import * as schema from './schema';

let dbInstance: BetterSQLite3Database<typeof schema> | null = null;
let sqliteInstance: Database.Database | null = null;

/**
 * Resolve the migrations folder path.
 * In tests and dev, this is relative to the project root.
 */
function getMigrationsFolder(): string {
  // Resolve relative to the project root (where drizzle/ lives)
  // process.cwd() is typically the project root for both dev and test
  return resolve(process.cwd(), 'drizzle');
}

/**
 * Initialize (or reinitialize) the database connection.
 * Runs pending Drizzle Kit migrations to ensure schema is up-to-date.
 * @param dbPath - Path to the SQLite file, or ':memory:' for in-memory.
 * @returns The Drizzle ORM database instance.
 */
export function initDb(
  dbPath?: string
): BetterSQLite3Database<typeof schema> {
  // Close existing connection if any
  if (sqliteInstance) {
    sqliteInstance.close();
  }

  const path = dbPath ?? process.env.DATABASE_PATH ?? '.data/resumeforge.db';

  // Auto-create directory if it doesn't exist (skip for in-memory DBs)
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true });
  }

  sqliteInstance = new Database(path);

  // Enable WAL mode for concurrent reads (skip for in-memory)
  if (path !== ':memory:') {
    sqliteInstance.pragma('journal_mode = WAL');
  }

  dbInstance = drizzle(sqliteInstance, { schema });

  // Run pending migrations (works for both file-based and :memory: DBs)
  migrate(dbInstance, { migrationsFolder: getMigrationsFolder() });

  return dbInstance;
}

/**
 * Get the current database instance. Initializes with default path if not yet initialized.
 */
export function getDb(): BetterSQLite3Database<typeof schema> {
  if (!dbInstance) {
    return initDb();
  }
  return dbInstance;
}

/**
 * Close the database connection. Used in test cleanup.
 */
export function closeDb(): void {
  if (sqliteInstance) {
    sqliteInstance.close();
    sqliteInstance = null;
    dbInstance = null;
  }
}

/**
 * Get the raw better-sqlite3 instance (for executing raw SQL in tests).
 */
export function getRawDb(): Database.Database | null {
  return sqliteInstance;
}

/**
 * Get the raw better-sqlite3 instance.
 * Better Auth needs the raw better-sqlite3 instance for its adapter.
 */
export function getSqliteInstance(): Database.Database | null {
  return sqliteInstance;
}

/** Default export for convenience */
export const db = {
  get instance() {
    return getDb();
  },
};
