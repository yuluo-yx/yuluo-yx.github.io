import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { build, createServer } from 'vite';
import { buildKnowledgeGraph, extractBodyLinks, knowledgeGraphPlugin, readKnowledgeSources } from './knowledge-graph';
import type { MarkdownSource } from './knowledge-graph';
import type { KnowledgeGraph } from '../src/types/knowledgeGraph';

const source = (file: string, slug: string, body = '', tags = '[Shared]'): MarkdownSource => ({
  path: `/src/content/${file}`,
  content: `---\nslug: ${slug}\ntitle: ${slug}\ntags: ${tags}\n---\n${body}`,
});

test('AST extracts body links and references while excluding images, code and comments', () => {
  const markdown = [
    '[Inline](/blogs/a)', '[Reference][target]', '[target]: /blogs/b',
    '<a href="/blogs/c?x=1&amp;y=2">HTML</a>',
    'https://yuluo-yx.github.io/blog/d',
    '![Image](/blogs/image)', '![Reference image][image]', '[image]: /blogs/image-reference',
    '`[Inline code](/blogs/code)`', '```md', '[Fenced](/blogs/fenced)', '```',
    '    [Indented](/blogs/indented)', '<!-- <a href="/blogs/comment">comment</a> -->',
    '<pre><a href="/blogs/pre">Pre</a></pre>', '<code><a href="/blogs/html-code">Code</a></code>',
  ].join('\n\n');
  assert.deepEqual(extractBodyLinks(markdown), ['/blogs/a', '/blogs/b', '/blogs/c?x=1&y=2', 'https://yuluo-yx.github.io/blog/d']);
});

test('resolves canonical and historic URLs, encoded source filenames and slug mappings', () => {
  const sources = [
    source('blogs/java-and-go/a.md', 'a', [
      '[Relative](./different%20file.md?mode=1#section)', '[Canonical](/blogs/target%20slug?x=1#y)',
      '[Historic](https://yuluo-yx.github.io/blog/target%20slug/)',
      '[Protocol relative](//yuluo-yx.github.io/blog/target%20slug)',
      '[External](https://elsewhere.test/blogs/external)', '[Unknown](/blogs/missing)',
      '[Self](/blogs/a)', '[Fragment](#target)', '[Malformed](/blogs/%ZZ)',
      '[Email](mailto:someone@example.test)', '[Code target](javascript:alert)',
    ].join('\n\n')),
    source('blogs/java-and-go/different file.md', 'target slug'),
    source('blogs/java-and-go/external.md', 'external'),
  ];
  const { graph, backlinks } = buildKnowledgeGraph(sources);
  assert.deepEqual(graph.edges.filter(edge => edge.type === 'link'), [{ source: 'post:a', target: 'post:target slug', type: 'link' }]);
  assert.deepEqual(backlinks['post:target slug'], [{ title: 'a', url: '/blogs/a' }]);
  assert.deepEqual(backlinks['post:a'], []);
  assert.deepEqual(backlinks['post:external'], []);
  assert.equal(graph.nodes.find(node => node.id === 'post:target slug')?.url, '/blogs/target%20slug');
});

test('includes nested and hidden topics with segment encoding and cross-document references', () => {
  const sources = [
    source('blogs/essay/start.md', 'start', '[Topic](../../topics/AI/sub%20dir/guide.md)\n\n[Route](/topics/AI/sub%20dir/guide#part)'),
    source('topics/AI/sub dir/guide.md', 'ignored', '[Blog](../../../blogs/essay/start.md)\n\n[Hidden](/topics/privacy_computing/intro)'),
    source('topics/privacy_computing/intro.md', 'ignored-too'),
  ];
  const { graph, backlinks } = buildKnowledgeGraph(sources);
  assert.equal(graph.nodes.find(node => node.id === 'topic-post:AI/sub dir/guide')?.url, '/topics/AI/sub%20dir/guide');
  assert.equal(graph.nodes.find(node => node.id === 'topic:AI')?.type, 'topic');
  assert.ok(graph.nodes.some(node => node.id === 'topic:privacy_computing'));
  assert.equal(graph.nodes.filter(node => node.id === 'tag:Shared').length, 1);
  assert.deepEqual(backlinks['post:start'], [{ title: 'ignored', url: '/topics/AI/sub%20dir/guide' }]);
  assert.deepEqual(backlinks['topic-post:AI/sub dir/guide'], [{ title: 'start', url: '/blogs/start' }]);
  assert.equal(graph.edges.filter(edge => edge.type === 'link').length, 3);
});

test('metadata follows loader rules with keyword fallback, category mapping and no invented tags', () => {
  const blog = source('blogs/cloud-native/FILE.md', '', 'Body', '[]');
  blog.content = blog.content.replace('tags: []', 'keywords: [Cloud, Cloud]');
  const topic = source('topics/AI/file.md', 'unused', '', '[]');
  topic.content = topic.content.replace('tags: []', 'keywords: [Ignored]');
  const { graph } = buildKnowledgeGraph([blog, topic, { path: '/src/content/blogs/essay/skip.md', content: 'No metadata' }]);
  assert.ok(graph.nodes.some(node => node.id === 'post:file'));
  assert.ok(graph.nodes.some(node => node.id === 'category:云原生'));
  assert.equal(graph.edges.filter(edge => edge.type === 'tag').length, 1);
  assert.ok(!graph.nodes.some(node => node.id === 'tag:Ignored' || node.id === 'post:skip'));
});

test('isolated articles have no backlinks and all edges have valid endpoints', () => {
  const { graph, backlinks } = buildKnowledgeGraph([source('blogs/essay/solo.md', 'solo', '', '[]')]);
  assert.deepEqual(backlinks, { 'post:solo': [] });
  assert.deepEqual(graph.edges.map(edge => edge.type), ['category']);
  const ids = new Set(graph.nodes.map(node => node.id));
  assert.ok(graph.edges.every(edge => ids.has(edge.source) && ids.has(edge.target)));
  assert.deepEqual(buildKnowledgeGraph([]).graph.nodes, []);
});

test('coordinates and hashes are deterministic, content-sensitive, and independent of input order', () => {
  const sources = [source('blogs/essay/a.md', 'a', '[B](/blogs/b)'), source('blogs/essay/b.md', 'b')];
  const first = buildKnowledgeGraph(sources);
  assert.deepEqual(first, buildKnowledgeGraph(sources));
  assert.deepEqual(first, buildKnowledgeGraph([...sources].reverse()));
  assert.ok(first.graph.nodes.every(node => Number.isFinite(node.x) && Number.isFinite(node.y)));
  assert.match(first.graph.version, /^[a-f0-9]{64}$/);
  assert.notEqual(first.graph.version, buildKnowledgeGraph([{ ...sources[0], content: `${sources[0].content}\nChanged body` }, sources[1]]).graph.version);
  assert.equal(buildKnowledgeGraph([sources[0], { ...sources[0], path: '/src/content/blogs/essay/duplicate.md' }]).graph.nodes.filter(node => node.id === 'post:a').length, 1);
});

test('duplicate slugs use the newest article and map both source paths to one node', () => {
  const older = source('blogs/essay/old.md', 'duplicate', '[Target](/blogs/target)');
  older.content = older.content.replace('title: duplicate', 'title: Older\ndate: 2020-01-01');
  const newer = source('blogs/essay/new.md', 'duplicate');
  newer.content = newer.content.replace('title: duplicate', 'title: Newer\ndate: 2026-01-01');
  const referring = source('blogs/essay/referring.md', 'referring', '[Old](./old.md)\n\n[New](./new.md)');
  const { graph, backlinks } = buildKnowledgeGraph([older, newer, referring, source('blogs/essay/target.md', 'target')]);
  assert.equal(graph.nodes.find(node => node.id === 'post:duplicate')?.label, 'Newer');
  assert.deepEqual(backlinks['post:duplicate'], [{ title: 'referring', url: '/blogs/referring' }]);
  assert.deepEqual(backlinks['post:target'], []);
});

test('repository sources include real historic and filename-to-slug references without dangling edges', () => {
  const data = buildKnowledgeGraph(readKnowledgeSources(process.cwd()));
  const ids = new Set(data.graph.nodes.map(node => node.id));
  assert.ok(data.graph.edges.every(edge => ids.has(edge.source) && ids.has(edge.target)));
  assert.ok(data.graph.edges.some(edge => edge.type === 'link' && edge.target === 'post:go-context'));
  assert.ok(data.graph.edges.some(edge => edge.type === 'link' && edge.target === 'post:vllm-sr-mom'));
  assert.ok(data.graph.nodes.some(node => node.id.startsWith('topic-post:')));
});

test('Vite serves matching dev/build JSON and invalidates cache for change/add/unlink', async () => {
  await mkdir('.cache/knowledge-graph-reference', { recursive: true });
  const root = await mkdtemp(path.resolve('.cache/knowledge-graph-reference/test-'));
  const articleDirectory = path.join(root, 'src/content/blogs/essay');
  await mkdir(articleDirectory, { recursive: true });
  const first = source('blogs/essay/a.md', 'a', '[B](/blogs/b)');
  const second = source('blogs/essay/b.md', 'b');
  const firstPath = path.join(articleDirectory, 'a.md');
  await writeFile(firstPath, first.content);
  await writeFile(path.join(articleDirectory, 'b.md'), second.content);
  await writeFile(path.join(root, 'entry.js'), 'export const fixture = true;');
  const server = await createServer({ root, configFile: false, plugins: [knowledgeGraphPlugin()], server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' });
  try {
    await server.listen();
    const address = server.httpServer!.address();
    assert.ok(address && typeof address !== 'string');
    const base = `http://127.0.0.1:${address.port}`;
    const response = await fetch(`${base}/knowledge-graph/graph.json?test=1`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type')!, /application\/json/);
    const graph = await response.json() as KnowledgeGraph;
    const backlinks = await (await fetch(`${base}/knowledge-graph/backlinks.json`)).json();
    // 最小入口仅验证插件 emit，不运行应用的全量构建。
    const output = await build({ root, configFile: false, plugins: [knowledgeGraphPlugin()], logLevel: 'silent', build: { write: false, rollupOptions: { input: path.join(root, 'entry.js') } } });
    assert.ok(!Array.isArray(output) && 'output' in output);
    for (const [name, expected] of Object.entries({ graph, backlinks })) {
      const asset: (typeof output.output)[number] | undefined = output.output.find(item => item.type === 'asset' && item.fileName === `knowledge-graph/${name}.json`);
      assert.ok(asset?.type === 'asset');
      assert.deepEqual(JSON.parse(String(asset.source)), expected);
    }
    assert.equal((await fetch(`${base}/knowledge-graph/graph.json`, { method: 'HEAD' })).status, 200);
    assert.equal((await fetch(`${base}/knowledge-graph/graph.json`, { method: 'POST' })).status, 405);
    // 异步子进程避免阻塞开发服务器，并实际验证 curl 状态码与响应。
    const { execFile } = await import('node:child_process');
    const curl = await new Promise<string>((resolve, reject) => execFile('curl', ['--silent', '--show-error', '--write-out', '\n%{http_code}', `${base}/knowledge-graph/backlinks.json`], (error, stdout) => error ? reject(error) : resolve(stdout)));
    assert.ok(curl.endsWith('\n200'));
    assert.deepEqual(JSON.parse(curl.slice(0, -4)), backlinks);
    await writeFile(firstPath, `${first.content}\nChanged`);
    server.watcher.emit('change', firstPath);
    const changed = await (await fetch(`${base}/knowledge-graph/graph.json`)).json() as KnowledgeGraph;
    assert.notEqual(changed.version, graph.version);
    const addedPath = path.join(articleDirectory, 'new.md');
    await writeFile(addedPath, source('blogs/essay/new.md', 'new').content);
    server.watcher.emit('add', addedPath);
    assert.ok(((await (await fetch(`${base}/knowledge-graph/graph.json`)).json()) as KnowledgeGraph).nodes.some(node => node.id === 'post:new'));
    await rm(addedPath);
    server.watcher.emit('unlink', addedPath);
    assert.ok(!((await (await fetch(`${base}/knowledge-graph/graph.json`)).json()) as KnowledgeGraph).nodes.some(node => node.id === 'post:new'));
  } finally {
    await server.close();
    await rm(root, { recursive: true, force: true });
  }
});
