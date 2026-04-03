/**
 * Smoke tests for the lineage tree visualization components.
 *
 * Mocks @xyflow/react since React Flow requires a browser environment
 * with DOM measurements that jsdom cannot provide.
 *
 * Covers LIN-10: Tree visualization renders nodes and edges.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { TreeNode } from '@/types/lineage';

// ---------- Mock @xyflow/react ----------
vi.mock('@xyflow/react', () => {
  const Position = { Left: 'left', Right: 'right', Top: 'top', Bottom: 'bottom' };

  return {
    ReactFlow: ({ nodes, children }: { nodes: unknown[]; children?: React.ReactNode }) => (
      <div data-testid="react-flow" data-node-count={nodes?.length ?? 0}>
        {children}
      </div>
    ),
    Background: () => <div data-testid="rf-background" />,
    Controls: () => <div data-testid="rf-controls" />,
    MiniMap: () => <div data-testid="rf-minimap" />,
    Handle: ({ type, position }: { type: string; position: string }) => (
      <div data-testid={`handle-${type}`} data-position={position} />
    ),
    Position,
    useReactFlow: () => ({ fitView: vi.fn() }),
  };
});

// ---------- Mock @dagrejs/dagre ----------
vi.mock('@dagrejs/dagre', () => {
  const nodePositions = new Map<string, { x: number; y: number; width: number; height: number }>();

  class MockGraph {
    setDefaultEdgeLabel = vi.fn();
    setGraph = vi.fn();
    setNode = vi.fn((id: string, label: { width: number; height: number }) => {
      nodePositions.set(id, { x: 0, y: 0, width: label.width, height: label.height });
    });
    setEdge = vi.fn();
    node = vi.fn((id: string) => nodePositions.get(id) ?? { x: 0, y: 0, width: 200, height: 52 });
  }

  return {
    Graph: MockGraph,
    layout: vi.fn(),
  };
});

// ---------- Mock next/navigation ----------
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => '/lineage',
}));

// ---------- Import after mocks ----------
import { ResumeTreeNode } from '@/components/lineage/tree-node';
import { LineageTree } from '@/components/lineage/lineage-tree';

// ---------- Test data ----------

function makeTreeNode(overrides: Partial<TreeNode> = {}): TreeNode {
  return {
    id: 'test-1',
    userId: 'user-1',
    name: 'Base Resume',
    documentJson: '{}',
    atsScore: 85,
    templateId: null,
    parentResumeId: null,
    sourceJdId: null,
    archivedAt: null,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    children: [],
    childCount: 0,
    ...overrides,
  };
}

// ---------- Tests ----------

describe('ResumeTreeNode', () => {
  it('renders node with name and ATS score', () => {
    render(
      <ResumeTreeNode
        id="test-1"
        type="resume"
        data={{
          name: 'My Resume',
          atsScore: 85,
          isArchived: false,
          childCount: 2, isRoot: false,
        }}
        dragging={false}
        zIndex={0}
        isConnectable={false}
        positionAbsoluteX={0}
        positionAbsoluteY={0}
        draggable={false}
        selected={false}
        selectable={false}
        deletable={false}
      />
    );

    expect(screen.getByText('My Resume')).toBeDefined();
    expect(screen.getByText('85%')).toBeDefined();
  });

  it('applies opacity-40 class when archived', () => {
    const { container } = render(
      <ResumeTreeNode
        id="test-1"
        type="resume"
        data={{
          name: 'Archived Resume',
          atsScore: null,
          isArchived: true,
          childCount: 0, isRoot: false,
        }}
        dragging={false}
        zIndex={0}
        isConnectable={false}
        positionAbsoluteX={0}
        positionAbsoluteY={0}
        draggable={false}
        selected={false}
        selectable={false}
        deletable={false}
      />
    );

    const nodeDiv = container.querySelector('.opacity-40');
    expect(nodeDiv).not.toBeNull();
  });

  it('does not show ATS score when null', () => {
    render(
      <ResumeTreeNode
        id="test-1"
        type="resume"
        data={{
          name: 'No Score',
          atsScore: null,
          isArchived: false,
          childCount: 0, isRoot: false,
        }}
        dragging={false}
        zIndex={0}
        isConnectable={false}
        positionAbsoluteX={0}
        positionAbsoluteY={0}
        draggable={false}
        selected={false}
        selectable={false}
        deletable={false}
      />
    );

    expect(screen.getByText('No Score')).toBeDefined();
    // No ATS score badge rendered
    expect(screen.queryByText('ATS')).toBeNull();
  });
});

describe('LineageTree', () => {
  it('renders empty when no tree nodes provided', () => {
    render(
      <LineageTree
        treeNodes={[]}
        resumes={[]}
      />
    );

    const flowEl = screen.getByTestId('react-flow');
    expect(flowEl.getAttribute('data-node-count')).toBe('0');
  });

  it('renders correct number of React Flow nodes', () => {
    const child = makeTreeNode({
      id: 'child-1',
      name: 'Tailored Resume',
      parentResumeId: 'test-1',
      atsScore: 92,
    });
    const root = makeTreeNode({
      children: [child],
      childCount: 1,
    });

    render(
      <LineageTree
        treeNodes={[root]}
        resumes={[
          { id: 'test-1', createdAt: '2026-01-01T00:00:00Z', archivedAt: null },
          { id: 'child-1', createdAt: '2026-01-02T00:00:00Z', archivedAt: null },
        ]}
      />
    );

    const flowEl = screen.getByTestId('react-flow');
    expect(flowEl.getAttribute('data-node-count')).toBe('2');
  });

  it('renders controls, background, and minimap', () => {
    render(
      <LineageTree
        treeNodes={[makeTreeNode()]}
        resumes={[{ id: 'test-1', createdAt: '2026-01-01T00:00:00Z', archivedAt: null }]}
      />
    );

    expect(screen.getByTestId('rf-background')).toBeDefined();
    expect(screen.getByTestId('rf-controls')).toBeDefined();
    expect(screen.getByTestId('rf-minimap')).toBeDefined();
  });
});
