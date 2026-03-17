/**
 * Tests for Drizzle Kit programmatic migrations.
 *
 * Verifies that initDb() creates all expected tables via migrate()
 * including auth tables, userId columns, and user_settings.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { initDb, closeDb, getRawDb } from '@/lib/db';

describe('Database migrations', () => {
  afterEach(() => {
    closeDb();
  });

  function getTableNames(): string[] {
    const raw = getRawDb();
    if (!raw) throw new Error('No raw DB');
    const rows = raw
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '__drizzle%' ORDER BY name")
      .all() as Array<{ name: string }>;
    return rows.map((r) => r.name);
  }

  function getColumnNames(table: string): string[] {
    const raw = getRawDb();
    if (!raw) throw new Error('No raw DB');
    const rows = raw.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
    return rows.map((r) => r.name);
  }

  it('initializes a fresh :memory: DB without errors via migrate()', () => {
    expect(() => initDb(':memory:')).not.toThrow();
  });

  it('creates all expected tables after migration', () => {
    initDb(':memory:');
    const tables = getTableNames();

    expect(tables).toContain('user');
    expect(tables).toContain('session');
    expect(tables).toContain('account');
    expect(tables).toContain('verification');
    expect(tables).toContain('experience_bank');
    expect(tables).toContain('job_descriptions');
    expect(tables).toContain('user_settings');
  });

  it('experience_bank table has a user_id column', () => {
    initDb(':memory:');
    const columns = getColumnNames('experience_bank');
    expect(columns).toContain('user_id');
  });

  it('job_descriptions table has a user_id column', () => {
    initDb(':memory:');
    const columns = getColumnNames('job_descriptions');
    expect(columns).toContain('user_id');
  });

  it('user_settings table has user_id and encrypted_api_key columns', () => {
    initDb(':memory:');
    const columns = getColumnNames('user_settings');
    expect(columns).toContain('user_id');
    expect(columns).toContain('encrypted_api_key');
  });
});
