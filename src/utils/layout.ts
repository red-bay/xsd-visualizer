import dagre from 'dagre';
import { Node, Edge, Position } from '@xyflow/react';

const defaultWidth = 260;
const defaultHeight = 80;
const compactWidth = 220;
const compactHeight = 40;

export const getLayoutedElements = (
  nodes: Node[], 
  edges: Edge[], 
  direction = 'LR', 
  isCompact = false, 
  hSpacing: number = 150,
  vSpacing: number = 80
) => {
  const dagreGraph = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));

  dagreGraph.setGraph({ 
    rankdir: direction, 
    ranksep: direction === 'LR' ? hSpacing : vSpacing, 
    nodesep: direction === 'LR' ? vSpacing : hSpacing 
  });

  const nodeWidth = isCompact ? compactWidth : defaultWidth;
  const nodeHeight = isCompact ? compactHeight : defaultHeight;

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  const newNodes = nodes.map((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    const newNode = { ...node };

    newNode.position = {
      x: nodeWithPosition.x - nodeWidth / 2,
      y: nodeWithPosition.y - nodeHeight / 2,
    };

    newNode.targetPosition = direction === 'LR' ? Position.Left : Position.Top;
    newNode.sourcePosition = direction === 'LR' ? Position.Right : Position.Bottom;

    return newNode;
  });

  return { nodes: newNodes, edges };
};
