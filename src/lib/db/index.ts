/**
 * Database connection singleton.
 *
 * Uses better-sqlite3 for SQLite and Drizzle ORM for type-safe queries.
 * Supports a singleton pattern so tests can use an in-memory database
 * by calling initDb(':memory:') before any queries.
 */
import { mkdirSync } from 'fs';
import { dirname } from 'path';
import Database from 'better-sqlite3';
import { drizzle, BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';

let dbInstance: BetterSQLite3Database<typeof schema> | null = null;
let sqliteInstance: Database.Database | null = null;

/**
 * Initialize (or reinitialize) the database connection.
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

  // Enable WAL mode for concurrent reads
  sqliteInstance.pragma('journal_mode = WAL');

  // Auto-create tables if they don't exist
  sqliteInstance.exec(`
    CREATE TABLE IF NOT EXISTS experience_bank (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      organization TEXT,
      location TEXT,
      start_date TEXT,
      end_date TEXT,
      url TEXT,
      description TEXT,
      bullets TEXT,
      skills TEXT,
      relevance_context TEXT,
      source_resume_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      archived INTEGER NOT NULL DEFAULT 0
    )
  `);

  sqliteInstance.exec(`
    CREATE TABLE IF NOT EXISTS job_descriptions (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      content TEXT NOT NULL,
      keywords TEXT,
      analysis TEXT,
      company_name TEXT,
      role_title TEXT,
      url TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      archived INTEGER NOT NULL DEFAULT 0
    )
  `);

  dbInstance = drizzle(sqliteInstance, { schema });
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

/** Default export for convenience */
export const db = {
  get instance() {
    return getDb();
  },
};
