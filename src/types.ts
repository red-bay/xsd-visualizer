import { Node, Edge } from '@xyflow/react';

export type XsdNodeType = 'element' | 'complexType' | 'group' | 'sequence' | 'choice' | 'attribute' | 'unknown' | string;

export interface XsdNodeData extends Record<string, unknown> {
  label: string;
  type: XsdNodeType;
  details?: Record<string, string>;
  hasChildren?: boolean;
  isCollapsed?: boolean;
  isHighlighted?: boolean;
  onToggle?: (id: string) => void;
}

export type AppNode = Node<XsdNodeData>;
