import type { KnowledgeGraph, KnowledgeNode } from '../types/knowledgeGraph';

let graphPromise: Promise<KnowledgeGraph> | undefined;

export function loadKnowledgeGraph(): Promise<KnowledgeGraph> {
  graphPromise ??= fetch('/knowledge-graph/graph.json')
    .then(async response => {
      if (!response.ok) throw new Error('Unable to load knowledge graph');
      const graph = await response.json() as KnowledgeGraph;
      if (!Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
        throw new Error('Invalid knowledge graph');
      }
      return graph;
    })
    .catch(error => {
      graphPromise = undefined;
      throw error;
    });
  return graphPromise;
}

export function getNodeRelations(graph: KnowledgeGraph, id: string) {
  const neighbors = new Set<string>();
  const outgoing = new Set<string>();
  const incoming = new Set<string>();
  for (const edge of graph.edges) {
    if (edge.source === id) {
      neighbors.add(edge.target);
      if (edge.type === 'link') outgoing.add(edge.target);
    }
    if (edge.target === id) {
      neighbors.add(edge.source);
      if (edge.type === 'link') incoming.add(edge.source);
    }
  }
  const memberships = new Set(graph.edges
    .filter(edge => edge.source === id && edge.type !== 'link')
    .map(edge => edge.target));
  const related = new Set(graph.edges
    .filter(edge => memberships.has(edge.target) && edge.source !== id && edge.type !== 'link')
    .map(edge => edge.source));
  const select = (ids: Set<string>): KnowledgeNode[] => graph.nodes.filter(node => ids.has(node.id));
  return {
    neighbors,
    memberships: select(memberships),
    outgoing: select(outgoing),
    incoming: select(incoming),
    related: select(related),
    members: select(neighbors).filter(node => node.type === 'post'),
  };
}

export const nodeTypeLabels = {
  post: 'Article',
  tag: 'Tag',
  category: 'Category',
  topic: 'Topic',
} as const;
