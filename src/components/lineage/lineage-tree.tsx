'use client';

/**
 * Lineage tree visualization using React Flow + dagre layout.
 *
 * Converts TreeNode[] hierarchy to React Flow nodes and edges,
 * applies dagre left-to-right layout, and renders with custom node
 * components, hover tooltips, and click-to-navigate behavior.
 */

import { useMemo, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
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

const NODE_WIDTH = 200;
const NODE_HEIGHT = 52;

function applyDagreLayout(
  nodes: Node<TreeNodeData>[],
  edges: Edge[]
): Node<TreeNodeData>[] {
  const g = new Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'LR', nodesep: 50, ranksep: 120 });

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

  function walk(node: TreeNode) {
    nodes.push({
      id: node.id,
      type: 'resume',
      position: { x: 0, y: 0 }, // will be set by dagre
      data: {
        name: node.name,
        atsScore: node.atsScore,
        isArchived: !!node.archivedAt,
        childCount: node.childCount,
      },
    });

    for (const child of node.children) {
      edges.push({
        id: `${node.id}->${child.id}`,
        source: node.id,
        target: child.id,
        type: 'smoothstep',
        style: {
          strokeWidth: 2,
        },
        className: 'stroke-border',
      });
      walk(child);
    }
  }

  for (const root of roots) {
    walk(root);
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

  // Build a lookup for createdAt / archivedAt from flat resume list
  const resumeMap = useMemo(() => {
    const map = new Map<
      string,
      { createdAt: string; archivedAt: string | null }
    >();
    for (const r of resumes) {
      map.set(r.id, { createdAt: r.createdAt, archivedAt: r.archivedAt });
    }
    return map;
  }, [resumes]);

  // Compute laid-out nodes and edges
  const { layoutNodes, edges } = useMemo(() => {
    const { nodes, edges } = treeToFlowData(treeNodes);
    const layoutNodes = applyDagreLayout(nodes, edges);
    return { layoutNodes, edges };
  }, [treeNodes]);

  // Click: navigate to editor
  const handleNodeClick = useCallback(
    (_event: React.MouseEvent, node: TreeFlowNode) => {
      router.push(`/editor/${node.id}`);
    },
    [router]
  );

  // Hover: show tooltip
  const handleNodeMouseEnter: NodeMouseHandler<TreeFlowNode> = useCallback(
    (event, node) => {
      const resumeData = resumeMap.get(node.id);
      setTooltip({
        nodeId: node.id,
        name: node.data.name,
        atsScore: node.data.atsScore,
        isArchived: node.data.isArchived,
        createdAt: resumeData?.createdAt ?? '',
        position: {
          x: (event as MouseEvent).clientX ?? 0,
          y: (event as MouseEvent).clientY ?? 0,
        },
      });
    },
    [resumeMap]
  );

  const handleNodeMouseLeave = useCallback(() => {
    // Small delay to allow mouse to enter tooltip
    setTimeout(() => setTooltip(null), 200);
  }, []);

  return (
    <div className="relative h-full w-full [&_.react-flow]:bg-background [&_.react-flow__edge-path]:stroke-border [&_.react-flow__controls]:border-border [&_.react-flow__controls]:bg-card [&_.react-flow__controls-button]:border-border [&_.react-flow__controls-button]:bg-card [&_.react-flow__controls-button]:fill-foreground [&_.react-flow__controls-button:hover]:bg-muted [&_.react-flow__minimap]:border-border [&_.react-flow__minimap]:bg-card">
      <ReactFlow
        nodes={layoutNodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodeClick={handleNodeClick}
        onNodeMouseEnter={handleNodeMouseEnter}
        onNodeMouseLeave={handleNodeMouseLeave}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.3}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        nodesDraggable={false}
        nodesConnectable={false}
        edgesFocusable={false}
      >
        <Background gap={20} size={1} className="!bg-background" />
        <Controls showInteractive={false} />
        <MiniMap
          nodeColor={(node) => {
            const data = node.data as TreeNodeData;
            if (data.isArchived) return 'hsl(var(--muted-foreground))';
            return 'hsl(var(--primary))';
          }}
          maskColor="hsl(var(--background) / 0.7)"
          className="!rounded-lg"
        />
      </ReactFlow>

      {/* Tooltip overlay */}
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
