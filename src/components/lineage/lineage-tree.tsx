'use client';

/**
 * Lineage tree visualization using React Flow + dagre layout.
 *
 * Premium design:
 * - Clean background (no dots/grid)
 * - Bezier edges with brand accent
 * - No minimap (cluttered at small scale)
 * - Subtle controls matching card style
 * - Generous spacing between nodes
 */

import { useMemo, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  ReactFlow,
  Controls,
  Position,
  type Node,
  type Edge,
  type NodeMouseHandler,
} from '@xyflow/react';
import { Graph, layout } from '@dagrejs/dagre';
import '@xyflow/react/dist/style.css';

import { ResumeTreeNode, type TreeNodeData, type TreeFlowNode } from './tree-node';
import { TreeTooltip } from './tree-tooltip';
import type { TreeNode } from '@/types/lineage';

/* ---------- Node type registration ---------- */

const nodeTypes = {
  resume: ResumeTreeNode,
};

/* ---------- Dagre layout ---------- */

const NODE_WIDTH = 240;
const NODE_HEIGHT = 64;

function applyDagreLayout(
  nodes: Node<TreeNodeData>[],
  edges: Edge[]
): Node<TreeNodeData>[] {
  const g = new Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'LR', nodesep: 60, ranksep: 160 });

  for (const node of nodes) {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }
  for (const edge of edges) {
    g.setEdge(edge.source, edge.target);
  }

  layout(g);

  return nodes.map((node) => {
    const pos = g.node(node.id);
    return {
      ...node,
      position: {
        x: (pos.x ?? 0) - NODE_WIDTH / 2,
        y: (pos.y ?? 0) - NODE_HEIGHT / 2,
      },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
    };
  });
}

/* ---------- Convert tree to React Flow data ---------- */

function treeToFlowData(roots: TreeNode[]): {
  nodes: Node<TreeNodeData>[];
  edges: Edge[];
} {
  const nodes: Node<TreeNodeData>[] = [];
  const edges: Edge[] = [];

  function walk(node: TreeNode, isRoot: boolean) {
    nodes.push({
      id: node.id,
      type: 'resume',
      position: { x: 0, y: 0 },
      data: {
        name: node.name,
        atsScore: node.atsScore,
        isArchived: !!node.archivedAt,
        childCount: node.childCount,
        isRoot,
        updatedAt: node.updatedAt,
      },
    });

    for (const child of node.children) {
      edges.push({
        id: `${node.id}->${child.id}`,
        source: node.id,
        target: child.id,
        type: 'default',
        animated: false,
        style: {
          strokeWidth: 1.5,
          stroke: 'var(--color-border)',
        },
      });
      walk(child, false);
    }
  }

  for (const root of roots) {
    walk(root, true);
  }

  return { nodes, edges };
}

/* ---------- Tooltip state ---------- */

interface TooltipState {
  nodeId: string;
  name: string;
  atsScore: number | null;
  isArchived: boolean;
  createdAt: string;
  position: { x: number; y: number };
}

/* ---------- LineageTree component ---------- */

interface LineageTreeProps {
  treeNodes: TreeNode[];
  resumes: { id: string; createdAt: string; archivedAt: string | null }[];
  onArchiveToggle?: (id: string, archive: boolean) => void;
}

export function LineageTree({
  treeNodes,
  resumes,
  onArchiveToggle,
}: LineageTreeProps) {
  const router = useRouter();
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const resumeMap = useMemo(() => {
    const map = new Map<string, { createdAt: string; archivedAt: string | null }>();
    for (const r of resumes) {
      map.set(r.id, { createdAt: r.createdAt, archivedAt: r.archivedAt });
    }
    return map;
  }, [resumes]);

  const { layoutNodes, edges } = useMemo(() => {
    const { nodes, edges } = treeToFlowData(treeNodes);
    const layoutNodes = applyDagreLayout(nodes, edges) as TreeFlowNode[];
    return { layoutNodes, edges };
  }, [treeNodes]);

  const handleNodeClick = useCallback(
    (_event: React.MouseEvent, node: TreeFlowNode) => {
      router.push(`/editor/${node.id}`);
    },
    [router]
  );

  const handleNodeMouseEnter: NodeMouseHandler<TreeFlowNode> = useCallback(
    (event, node) => {
      const resumeData = resumeMap.get(node.id);
      const mouseEvent = event as unknown as { clientX: number; clientY: number };
      setTooltip({
        nodeId: node.id,
        name: node.data.name,
        atsScore: node.data.atsScore,
        isArchived: node.data.isArchived,
        createdAt: resumeData?.createdAt ?? '',
        position: {
          x: mouseEvent.clientX ?? 0,
          y: mouseEvent.clientY ?? 0,
        },
      });
    },
    [resumeMap]
  );

  const handleNodeMouseLeave = useCallback(() => {
    setTimeout(() => setTooltip(null), 200);
  }, []);

  return (
    <div className="relative h-full w-full">
      <ReactFlow
        nodes={layoutNodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={handleNodeClick}
        onNodeMouseEnter={handleNodeMouseEnter}
        onNodeMouseLeave={handleNodeMouseLeave}
        fitView
        fitViewOptions={{ padding: 0.3, maxZoom: 1.2 }}
        minZoom={0.2}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        nodesDraggable={false}
        nodesConnectable={false}
        edgesFocusable={false}
        className="!bg-background"
      >
        <Controls
          showInteractive={false}
          className="!rounded-lg !border-border !bg-card !shadow-sm [&>button]:!border-border [&>button]:!bg-card [&>button]:!fill-muted-foreground [&>button:hover]:!bg-muted [&>button:hover]:!fill-foreground"
        />
      </ReactFlow>

      {tooltip && (
        <TreeTooltip
          nodeId={tooltip.nodeId}
          name={tooltip.name}
          atsScore={tooltip.atsScore}
          isArchived={tooltip.isArchived}
          createdAt={tooltip.createdAt}
          position={tooltip.position}
          onArchiveToggle={onArchiveToggle}
          onClose={() => setTooltip(null)}
        />
      )}
    </div>
  );
}
