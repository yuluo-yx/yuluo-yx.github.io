import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getNodeRelations, loadKnowledgeGraph, nodeTypeLabels } from '../src/utils/knowledgeGraph';
import type { KnowledgeGraph } from '../src/types/knowledgeGraph';

const graph: KnowledgeGraph = {
  version: 'test',
  nodes: [
    { id: 'post:a', label: 'Article A', type: 'post', x: 0, y: 0 },
    { id: 'topic-post:b', label: 'Article B', type: 'post', x: 1, y: 0 },
    { id: 'post:c', label: 'Article C', type: 'post', x: 2, y: 0 },
    { id: 'tag:Go', label: 'Go', type: 'tag', x: 0, y: 1 },
  ],
  edges: [
    { source: 'post:a', target: 'tag:Go', type: 'tag' },
    { source: 'topic-post:b', target: 'tag:Go', type: 'tag' },
    { source: 'post:a', target: 'topic-post:b', type: 'link' },
    { source: 'post:c', target: 'post:a', type: 'link' },
  ],
};

test('relations distinguish shared tags from directed citations across blogs and topics', () => {
  const relations = getNodeRelations(graph, 'post:a');
  assert.deepEqual(relations.memberships.map(node => node.id), ['tag:Go']);
  assert.deepEqual(relations.outgoing.map(node => node.id), ['topic-post:b']);
  assert.deepEqual(relations.incoming.map(node => node.id), ['post:c']);
  assert.deepEqual(relations.related.map(node => node.id), ['topic-post:b']);
  assert.equal(relations.neighbors.size, 3);
  assert.deepEqual(getNodeRelations(graph, 'tag:Go').members.map(node => node.id), ['post:a', 'topic-post:b']);
  assert.equal(getNodeRelations(graph, 'missing').neighbors.size, 0);
  assert.deepEqual(Object.keys(nodeTypeLabels), ['post', 'tag', 'category', 'topic']);
});

test('graph fetch retries HTTP and invalid data failures, then shares a successful request', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    if (calls === 1) return new Response('Unavailable', { status: 503 });
    if (calls === 2) return Response.json({ nodes: [] });
    if (calls === 3) return Response.json({ edges: [] });
    return Response.json(graph);
  };
  try {
    await assert.rejects(loadKnowledgeGraph(), /Unable to load/);
    await assert.rejects(loadKnowledgeGraph(), /Invalid knowledge graph/);
    await assert.rejects(loadKnowledgeGraph(), /Invalid knowledge graph/);
    const first = loadKnowledgeGraph();
    assert.equal(first, loadKnowledgeGraph());
    assert.deepEqual(await first, graph);
    assert.deepEqual(await loadKnowledgeGraph(), graph);
    assert.equal(calls, 4);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
