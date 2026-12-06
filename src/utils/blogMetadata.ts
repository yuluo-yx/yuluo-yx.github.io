// 数据构建与浏览器加载共用元数据规则，避免分类、标签和 slug 漂移。
export function parseBlogFrontmatter(content: string): Record<string, unknown> | null {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return null;

  const frontmatter: Record<string, string | string[]> = {};
  for (const line of match[1].split('\n')) {
    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) continue;
    const key = line.substring(0, colonIndex).trim();
    let value: string | string[] = line.substring(colonIndex + 1).trim();
    if (value.startsWith('[') && value.endsWith(']')) {
      value = value.slice(1, -1).split(',').map(v => v.trim().replace(/['"]/g, ''));
    } else {
      value = value.replace(/^["']|["']$/g, '');
    }
    frontmatter[key] = value;
  }
  return frontmatter;
}

export function getCategoryFromPath(path: string): string {
  const parts = path.split('/');
  const blogsIndex = parts.findIndex(p => p === 'blogs');
  if (blogsIndex !== -1 && blogsIndex < parts.length - 1) {
    const category = parts[blogsIndex + 1];
    // 保留现有目录名称到显示名称的映射。
    const categoryMap: Record<string, string> = {
      'AI-large-models': 'AI大模型',
      'Bug-summary': 'Bug总结',
      'cloud-native': '云原生',
      'essay': '随笔',
      'everythings': '杂谈',
      'frontend': '前端',
      'java-and-go': 'Java&Go',
      'open-source': '开源',
      'otel': 'OpenTelemetry',
      'privacy-computing': '隐私计算',
      'shenyu': 'ShenYu',
      'wehchat-app': '微信小程序',
      'year-end-summary': '年终总结',
    };
    return categoryMap[category] || category;
  }
  return 'Other';
}

export function getBlogTags(frontmatter: Record<string, unknown>): string[] {
  return Array.isArray(frontmatter.tags)
    ? frontmatter.tags.map(String)
    : (Array.isArray(frontmatter.keywords) ? frontmatter.keywords.map(String) : []);
}

export function getBlogSlug(frontmatter: Record<string, unknown>, path: string): string {
  return String(frontmatter.slug || path.split('/').pop()?.replace('.md', '').toLowerCase() || '');
}

export function stripBlogFrontmatter(content: string): string {
  return content.replace(/^---\n[\s\S]*?\n---\n*/, '');
}
