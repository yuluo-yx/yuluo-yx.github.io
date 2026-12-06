import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { forceCenter, forceCollide, forceLink, forceManyBody, forceSimulation } from 'd3-force';
import type { SimulationNodeDatum } from 'd3-force';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import type { Plugin } from 'vite';
import { siteBrand } from '../src/config/brand';
import { getBlogSlug, getBlogTags, getCategoryFromPath, parseBlogFrontmatter, stripBlogFrontmatter } from '../src/utils/blogMetadata';
import { TOPIC_CONFIGS } from '../src/utils/topicMetadata';
import type { BacklinkIndex, KnowledgeEdge, KnowledgeGraph, KnowledgeNode } from '../src/types/knowledgeGraph';

export interface MarkdownSource {
  path: string;
  content: string;
}

export interface KnowledgeGraphData {
  graph: KnowledgeGraph;
  backlinks: BacklinkIndex;
}

interface Article {
  id: string;
  slug: string;
  title: string;
  date: string;
  url: string;
  path: string;
  body: string;
  tags: string[];
  category: string;
  topic: boolean;
}

interface HtmlNode {
  type: string;
  tagName?: string;
  properties?: { href?: unknown };
  children?: HtmlNode[];
}

const processor = unified().use(remarkParse).use(remarkGfm)
  .use(remarkRehype, { allowDangerousHtml: true }).use(rehypeRaw);
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const encodePath = (value: string) => value.split('/').map(encodeURIComponent).join('/');
const normalizePath = (value: string) => path.posix.normalize(value.replaceAll('\\', '/'));

// 使用完整解析链处理引用式链接与 HTML；代码、图片和注释不会被当成正文引用。
export function extractBodyLinks(markdown: string): string[] {
  const tree = processor.runSync(processor.parse(markdown)) as HtmlNode;
  const links: string[] = [];
  function walk(node: HtmlNode) {
    if (node.tagName && ['pre', 'code', 'script', 'style', 'textarea'].includes(node.tagName)) return;
    if (node.tagName === 'a' && typeof node.properties?.href === 'string') {
      links.push(node.properties.href);
    }
    node.children?.forEach(walk);
  }
  walk(tree);
  return links;
}

function parseArticle(source: MarkdownSource): Article | null {
  const filePath = normalizePath(source.path);
  const frontmatter = parseBlogFrontmatter(source.content);
  if (!frontmatter) return null;
  const topicOffset = filePath.indexOf('/topics/');
  const topic = topicOffset !== -1;
  const slug = topic
    ? filePath.slice(topicOffset + '/topics/'.length).replace(/\.md$/, '')
    : getBlogSlug(frontmatter, filePath);
  return {
    id: `${topic ? 'topic-post' : 'post'}:${slug}`,
    slug,
    title: String(frontmatter.title || (topic ? '' : 'Untitled')),
    date: typeof frontmatter.date === 'string' ? frontmatter.date : '',
    url: topic ? `/topics/${encodePath(slug)}` : `/blogs/${encodeURIComponent(slug)}`,
    path: filePath,
    body: stripBlogFrontmatter(source.content),
    // 专栏加载器只读取 tags，博客沿用 tags/keywords 回退规则。
    tags: topic ? (Array.isArray(frontmatter.tags) ? frontmatter.tags.map(String) : []) : getBlogTags(frontmatter),
    category: topic ? slug.split('/')[0] : getCategoryFromPath(filePath),
    topic,
  };
}

function resolveReference(href: string, article: Article, byId: Map<string, Article>, byPath: Map<string, Article>): Article | undefined {
  const value = href.trim();
  if (!value || value.startsWith('#') || value.startsWith('?')) return;
  const isAbsolute = /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(value);
  let pathname: string;
  try {
    if (isAbsolute) {
      const target = new URL(value, siteBrand.url);
      if (target.origin !== new URL(siteBrand.url).origin) return;
      pathname = target.pathname;
    } else {
      pathname = value.split(/[?#]/, 1)[0];
    }
    pathname = decodeURIComponent(pathname);
  } catch {
    return;
  }

  const route = pathname.match(/^\/(blogs?|topics)\/(.+?)\/?$/);
  if (route) {
    return byId.get(`${route[1] === 'topics' ? 'topic-post' : 'post'}:${route[2]}`);
  }
  // 相对 Markdown 路径按源文件位置解析，绝不把文件名猜测为 frontmatter slug。
  if (!isAbsolute && /\.md$/i.test(pathname)) {
    const sourcePath = pathname.startsWith('/')
      ? normalizePath(pathname)
      : path.posix.resolve(path.posix.dirname(article.path), pathname);
    return byPath.get(sourcePath);
  }
}

export function buildKnowledgeGraph(sources: MarkdownSource[]): KnowledgeGraphData {
  const sortedSources = sources.map(source => ({ ...source, path: normalizePath(source.path) }))
    .sort((a, b) => compare(a.path, b.path));
  const parsed = sortedSources.map(parseArticle).filter((article): article is Article => article !== null);
  const byId = new Map<string, Article>();
  const byPath = new Map<string, Article>();
  // 重复博客 slug 与详情页保持一致，优先保留日期最新的文章；同日按稳定路径排序。
  for (const article of parsed) {
    const existing = byId.get(article.id);
    if (!existing || Date.parse(article.date) > Date.parse(existing.date)) byId.set(article.id, article);
  }
  for (const article of parsed) byPath.set(article.path, byId.get(article.id)!);
  const articles = [...byId.values()];
  const nodes = new Map<string, KnowledgeNode>();
  const edges = new Map<string, KnowledgeEdge>();
  const backlinks: BacklinkIndex = Object.fromEntries(articles.map(article => [article.id, []]));
  const addNode = (node: Omit<KnowledgeNode, 'x' | 'y'>) => nodes.set(node.id, { ...node, x: 0, y: 0 });
  const addEdge = (edge: KnowledgeEdge) => edges.set(JSON.stringify([edge.type, edge.source, edge.target]), edge);

  for (const article of articles) {
    addNode({ id: article.id, label: article.title, type: 'post', url: article.url });
    const categoryType = article.topic ? 'topic' : 'category';
    const categoryId = `${categoryType}:${article.category}`;
    addNode({
      id: categoryId,
      label: article.topic ? TOPIC_CONFIGS[article.category]?.name || article.category : article.category,
      type: categoryType,
      ...(article.topic ? { url: `/topics/${encodePath(article.category)}` } : {}),
    });
    addEdge({ source: article.id, target: categoryId, type: categoryType });
    for (const tag of new Set(article.tags.filter(Boolean))) {
      addNode({ id: `tag:${tag}`, label: tag, type: 'tag' });
      addEdge({ source: article.id, target: `tag:${tag}`, type: 'tag' });
    }
    for (const href of extractBodyLinks(article.body)) {
      const target = resolveReference(href, article, byId, byPath);
      if (target && target.id !== article.id) addEdge({ source: article.id, target: target.id, type: 'link' });
    }
  }
  const graphNodes = [...nodes.values()].sort((a, b) => compare(a.id, b.id));
  const graphEdges = [...edges.values()].sort((a, b) => compare(JSON.stringify(a), JSON.stringify(b)));
  for (const edge of graphEdges) {
    if (edge.type !== 'link') continue;
    const source = byId.get(edge.source)!;
    backlinks[edge.target].push({ title: source.title, url: source.url });
  }
  for (const entries of Object.values(backlinks)) {
    entries.sort((a, b) => compare(a.url, b.url));
  }

  // 固定输入排序、伪随机序列和迭代次数，避免运行时计时影响坐标；模拟只在 Node 中执行。
  const layoutNodes: (SimulationNodeDatum & { id: string })[] = graphNodes.map(({ id }) => ({ id }));
  let seed = 1;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const simulation = forceSimulation(layoutNodes).stop().randomSource(random)
    .force('link', forceLink(graphEdges.map(edge => ({ source: edge.source, target: edge.target })))
      .id(node => (node as SimulationNodeDatum & { id: string }).id).distance(65).strength(0.35))
    .force('charge', forceManyBody().strength(-90))
    .force('collision', forceCollide(12))
    .force('center', forceCenter(0, 0));
  simulation.tick(300);
  layoutNodes.forEach((node, index) => {
    graphNodes[index].x = Number(node.x!.toFixed(3));
    graphNodes[index].y = Number(node.y!.toFixed(3));
  });
  // 正文变化即使未改变关系，也必须更新内容版本；虚拟源路径保证不同机器输出相同。
  const version = createHash('sha256').update(JSON.stringify([sortedSources, graphNodes, graphEdges])).digest('hex');
  return { graph: { version, nodes: graphNodes, edges: graphEdges }, backlinks };
}

export function readKnowledgeSources(root: string): MarkdownSource[] {
  const sources: MarkdownSource[] = [];
  function walk(directory: string) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const filePath = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(filePath);
      else if (entry.isFile() && entry.name.endsWith('.md')) {
        sources.push({ path: `/${normalizePath(path.relative(root, filePath))}`, content: readFileSync(filePath, 'utf8') });
      }
    }
  }
  for (const name of ['blogs', 'topics']) {
    const directory = path.join(root, 'src/content', name);
    try { walk(directory); } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
  return sources;
}

export function knowledgeGraphPlugin(): Plugin {
  let root = process.cwd();
  let cache: KnowledgeGraphData | undefined;
  const getData = () => cache ??= buildKnowledgeGraph(readKnowledgeSources(root));
  return {
    name: 'knowledge-graph',
    configResolved(config) { root = config.root; },
    buildStart() { cache = undefined; },
    configureServer(server) {
      const directories = ['blogs', 'topics'].map(name => path.join(root, 'src/content', name));
      server.watcher.add(directories);
      const invalidate = (file: string) => {
        if (!file.endsWith('.md') || !directories.some(directory => {
          const relative = path.relative(directory, file);
          return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
        })) return;
        cache = undefined;
        server.ws.send({ type: 'full-reload', path: '*' });
      };
      server.watcher.on('add', invalidate).on('change', invalidate).on('unlink', invalidate);
      server.httpServer?.once('close', () => {
        server.watcher.off('add', invalidate).off('change', invalidate).off('unlink', invalidate);
      });
      server.middlewares.use((request, response, next) => {
        const pathname = request.url?.split('?', 1)[0];
        if (pathname !== '/knowledge-graph/graph.json' && pathname !== '/knowledge-graph/backlinks.json') return next();
        if (request.method !== 'GET' && request.method !== 'HEAD') {
          response.statusCode = 405;
          response.setHeader('Allow', 'GET, HEAD');
          response.end('Method not allowed');
          return;
        }
        try {
          const data = getData();
          response.setHeader('Content-Type', 'application/json; charset=utf-8');
          response.setHeader('Cache-Control', 'no-cache');
          response.end(request.method === 'HEAD' ? undefined : JSON.stringify(pathname.endsWith('/graph.json') ? data.graph : data.backlinks));
        } catch (error) { next(error); }
      });
    },
    generateBundle() {
      const data = getData();
      for (const [name, value] of Object.entries(data)) {
        this.emitFile({ type: 'asset', fileName: `knowledge-graph/${name}.json`, source: JSON.stringify(value) });
      }
    },
  };
}
