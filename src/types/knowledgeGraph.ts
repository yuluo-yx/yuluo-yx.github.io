export type KnowledgeNodeType = 'post' | 'tag' | 'category' | 'topic';

export interface KnowledgeNode {
  id: string;
  label: string;
  type: KnowledgeNodeType;
  url?: string;
  x: number;
  y: number;
}

export interface KnowledgeEdge {
  source: string;
  target: string;
  type: 'tag' | 'category' | 'topic' | 'link';
}

export interface KnowledgeGraph {
  version: string;
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
}

export type BacklinkIndex = Record<string, { title: string; url: string }[]>;
