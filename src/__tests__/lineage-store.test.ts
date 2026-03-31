/**
 * Lineage Store Tests - buildTree function
 *
 * Tests the client-side tree assembly from flat resume rows.
 * Covers: empty input, single root, parent with children,
 * multi-level hierarchy, childCount accuracy.
 */
import { describe, it, expect } from 'vitest';
import { buildTree } from '@/types/lineage';
import type { ResumeRow } from '@/lib/db/resume-repository';

function makeRow(overrides: Partial<ResumeRow> & { id: string }): ResumeRow {
  return {
    userId: 'user-1',
    name: 'Resume',
    documentJson: '{}',
    atsScore: null,
    templateId: null,
    parentResumeId: null,
    sourceJdId: null,
    archivedAt: null,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('buildTree', () => {
  it('returns empty array for empty input', () => {
    const result = buildTree([]);
    expect(result).toEqual([]);
  });

  it('returns one TreeNode with empty children for a single root resume', () => {
    const rows = [makeRow({ id: 'root-1', name: 'Base Resume' })];
    const result = buildTree(rows);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('root-1');
    expect(result[0].children).toEqual([]);
    expect(result[0].childCount).toBe(0);
  });

  it('attaches children to parent correctly', () => {
    const rows = [
      makeRow({ id: 'root', name: 'Base' }),
      makeRow({ id: 'child-1', name: 'Child 1', parentResumeId: 'root' }),
      makeRow({ id: 'child-2', name: 'Child 2', parentResumeId: 'root' }),
    ];

    const result = buildTree(rows);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('root');
    expect(result[0].children).toHaveLength(2);
    expect(result[0].childCount).toBe(2);
    expect(result[0].children.map((c) => c.id)).toContain('child-1');
    expect(result[0].children.map((c) => c.id)).toContain('child-2');
  });

  it('assembles multi-level tree (grandchildren) correctly', () => {
    const rows = [
      makeRow({ id: 'root', name: 'Base' }),
      makeRow({ id: 'child', name: 'Child', parentResumeId: 'root' }),
      makeRow({ id: 'grandchild', name: 'Grandchild', parentResumeId: 'child' }),
    ];

    const result = buildTree(rows);

    expect(result).toHaveLength(1);
    expect(result[0].children).toHaveLength(1);
    expect(result[0].children[0].id).toBe('child');
    expect(result[0].children[0].children).toHaveLength(1);
    expect(result[0].children[0].children[0].id).toBe('grandchild');
    expect(result[0].children[0].children[0].children).toEqual([]);
  });

  it('sets childCount correctly on each node', () => {
    const rows = [
      makeRow({ id: 'root', name: 'Base' }),
      makeRow({ id: 'c1', name: 'Child 1', parentResumeId: 'root' }),
      makeRow({ id: 'c2', name: 'Child 2', parentResumeId: 'root' }),
      makeRow({ id: 'gc1', name: 'Grandchild 1', parentResumeId: 'c1' }),
    ];

    const result = buildTree(rows);

    expect(result[0].childCount).toBe(2); // root has 2 direct children
    const c1 = result[0].children.find((c) => c.id === 'c1')!;
    expect(c1.childCount).toBe(1); // c1 has 1 child
    const c2 = result[0].children.find((c) => c.id === 'c2')!;
    expect(c2.childCount).toBe(0); // c2 is a leaf
    expect(c1.children[0].childCount).toBe(0); // grandchild is a leaf
  });

  it('handles multiple root resumes', () => {
    const rows = [
      makeRow({ id: 'root-1', name: 'Base 1' }),
      makeRow({ id: 'root-2', name: 'Base 2' }),
      makeRow({ id: 'child', name: 'Child', parentResumeId: 'root-1' }),
    ];

    const result = buildTree(rows);

    expect(result).toHaveLength(2);
    const r1 = result.find((r) => r.id === 'root-1')!;
    const r2 = result.find((r) => r.id === 'root-2')!;
    expect(r1.childCount).toBe(1);
    expect(r2.childCount).toBe(0);
  });
});
