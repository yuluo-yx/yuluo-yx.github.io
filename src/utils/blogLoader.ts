import type { BlogPost } from '../types';
import { parseBlogFrontmatter, getCategoryFromPath, getBlogTags, getBlogSlug, stripBlogFrontmatter } from './blogMetadata';

// 导入所有博客文件（移除 eager 以支持热更新）
const blogModules = import.meta.glob('/src/content/blogs/**/*.md', { 
  query: '?raw',
  import: 'default'
});


let cachedPosts: BlogPost[] | null = null;
let loadingPromise: Promise<BlogPost[]> | null = null;

export function clearBlogCache(): void {
  cachedPosts = null;
  loadingPromise = null;
}

// 估算阅读时间（基于字数）
function estimateReadingTime(content: string): number {
  // 移除 frontmatter
  const contentWithoutFrontmatter = content.replace(/^---\n[\s\S]*?\n---\n/, '');
  // 中文字符数 + 英文单词数
  const chineseChars = (contentWithoutFrontmatter.match(/[\u4e00-\u9fa5]/g) || []).length;
  const englishWords = (contentWithoutFrontmatter.match(/[a-zA-Z]+/g) || []).length;
  
  // 假设每分钟阅读 300 个中文字符或 200 个英文单词
  const minutes = Math.ceil((chineseChars / 300) + (englishWords / 200));
  return Math.max(1, minutes);
}

// 加载所有博客文章
export async function loadAllBlogs(): Promise<BlogPost[]> {
  if (cachedPosts) {
    return cachedPosts;
  }
  if (loadingPromise) {
    return loadingPromise;
  }

  loadingPromise = (async () => {
  const posts: BlogPost[] = [];
  
  // 动态导入所有模块
  const moduleEntries = Object.entries(blogModules);
  const loadedModules = await Promise.all(
    moduleEntries.map(async ([path, loader]) => ({
      path,
      content: await loader() as string
    }))
  );
  
  for (const { path, content } of loadedModules) {
    if (typeof content !== 'string') continue;
    
    const frontmatter = parseBlogFrontmatter(content);
    if (!frontmatter) continue;
    
    const category = getCategoryFromPath(path);
    
    // 移除 frontmatter，获取纯内容
    let cleanContent = stripBlogFrontmatter(content);
    
    // 移除 <!-- truncate --> 标记
    cleanContent = cleanContent.replace(/<!--\s*truncate\s*-->\n*/g, '');
    
    const readingTime = estimateReadingTime(cleanContent);
    
    // 从路径生成 slug（如果 frontmatter 中没有）
    const slugValue = getBlogSlug(frontmatter, path);
    
    // 处理封面图路径
    const imageValue = frontmatter.image;
    let coverImage: string | undefined;
    if (typeof imageValue === 'string') {
      coverImage = imageValue;
    }
    
    const titleValue = String(frontmatter.title || 'Untitled');
    const dateValue = typeof frontmatter.date === 'string' 
      ? new Date(frontmatter.date).toISOString().split('T')[0] 
      : new Date().toISOString().split('T')[0];
    const authorValue = Array.isArray(frontmatter.authors) 
      ? String(frontmatter.authors[0]) 
      : String(frontmatter.authors || frontmatter.author || 'Yuluo');
    const tagsValue = getBlogTags(frontmatter);
    
    posts.push({
      slug: String(slugValue),
      title: titleValue,
      description: String(frontmatter.description || titleValue),
      date: dateValue,
      author: authorValue,
      tags: tagsValue,
      category,
      content: cleanContent,
      readingTime,
      coverImage,
    });
  }
  
  // 按日期降序排序
    const sorted = posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    cachedPosts = sorted;
    return sorted;
  })();

  return loadingPromise;
}
