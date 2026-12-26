import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiArrowLeft, FiCalendar, FiClock, FiTag, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import MarkdownRenderer from '../components/blog/MarkdownRenderer';
import TableOfContents from '../components/blog/TableOfContents';
import ReadingProgress from '../components/blog/ReadingProgress';
import KnowledgeGraphEntry from '../components/blog/KnowledgeGraphEntry';
import Backlinks from '../components/blog/Backlinks';
import Comments from '../components/common/Comments';
import ShareButton from '../components/common/ShareButton';
import { loadAllBlogs } from '../utils/blogLoader';
import type { BlogPost } from '../types';

const BlogDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [allBlogPosts, setAllBlogPosts] = useState<BlogPost[]>([]);

  // Load all blog posts
  useEffect(() => {
    loadAllBlogs().then(posts => {
      setAllBlogPosts(posts);
    });
  }, []);

  useEffect(() => {
    if (allBlogPosts.length === 0) return;
    
    // 查找当前文章
    const foundPost = allBlogPosts.find((p) => p.slug === slug);
    if (foundPost) {
      setPost(foundPost);
      const index = allBlogPosts.findIndex((p) => p.slug === slug);
      setCurrentIndex(index);
      // 滚动到页面顶部
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      // 文章不存在，跳转回博客列表
      navigate('/blogs');
    }
  }, [slug, allBlogPosts, navigate]);

  if (!post) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">文章加载中...</h1>
        </div>
      </div>
    );
  }

  const prevPost = currentIndex > 0 ? allBlogPosts[currentIndex - 1] : null;
  const nextPost = currentIndex < allBlogPosts.length - 1 ? allBlogPosts[currentIndex + 1] : null;

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen"
    >
      {/* 阅读进度条 */}
      <ReadingProgress />
      <KnowledgeGraphEntry key={post.slug} currentId={`post:${post.slug}`} />

      <header className="relative isolate">
        {post.coverImage && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
            style={{ maskImage: 'radial-gradient(ellipse 78% 82% at 65% 18%, black 35%, transparent)' }}
          >
            {/* 深色模式下反转明暗并校正色相，避免白底图形成大块灰色。 */}
            <img
              key={post.coverImage}
              src={post.coverImage}
              alt=""
              decoding="async"
              className="h-full w-full scale-110 object-cover object-[center_60%] opacity-45 blur-[10px] saturate-200 sm:origin-left sm:scale-125 sm:opacity-65 dark:hue-rotate-180 dark:invert-[.9] dark:sm:opacity-60"
              onError={(event) => {
                event.currentTarget.hidden = true;
              }}
            />
          </div>
        )}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12">
          <Link
            to="/blogs"
            className="inline-flex items-center gap-2 text-light-secondary dark:text-dark-secondary hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            <FiArrowLeft />
            <span>返回博客列表</span>
          </Link>

          <h1 className="text-4xl md:text-5xl font-bold mt-12 mb-6 leading-tight">
            {post.title}
          </h1>

          {/* 元信息 */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-light-secondary dark:text-dark-secondary mb-6">
            <div className="flex items-center gap-2">
              <FiCalendar className="w-4 h-4" />
              <time>{new Date(post.date).toLocaleDateString('zh-CN')}</time>
            </div>

            {post.readingTime && (
              <div className="flex items-center gap-2">
                <FiClock className="w-4 h-4" />
                <span>{post.readingTime} 分钟阅读</span>
              </div>
            )}

            <div className="flex items-center gap-2">
              <FiTag className="w-4 h-4" />
              <span>{post.category}</span>
            </div>
          </div>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            {/* 标签 */}
            <div className="flex flex-wrap gap-2">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 text-xs bg-light-card dark:bg-dark-card rounded-full border border-gray-200 dark:border-gray-700"
                >
                  #{tag}
                </span>
              ))}
            </div>

            <ShareButton className="self-start sm:ml-auto dark:bg-dark-bg-secondary/80" />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        {/* 文章内容区域 */}
        <div className="lg:grid lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-12">
          {/* 侧边栏 - 目录（桌面端，左侧） */}
          <aside className="hidden min-w-0 lg:block order-first">
            <div className="sticky top-24">
              <TableOfContents content={post.content} />
            </div>
          </aside>

          {/* 主要内容 */}
          <div className="min-w-0 overflow-hidden">
            <MarkdownRenderer content={post.content} />
          </div>
        </div>

        <Backlinks currentId={`post:${post.slug}`} />

        {/* 文章底部 */}
        <footer className="mt-16 pt-8 border-t border-gray-200 dark:border-gray-800">
          {/* 上一篇/下一篇导航 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            {prevPost ? (
              <Link
                to={`/blogs/${prevPost.slug}`}
                className="group p-6 bg-light-card dark:bg-dark-card rounded-lg border border-gray-200 dark:border-gray-800 hover:border-blue-500 dark:hover:border-blue-500 transition-all"
              >
                <div className="flex items-center gap-2 text-sm text-light-secondary dark:text-dark-secondary mb-2">
                  <FiChevronLeft />
                  <span>上一篇</span>
                </div>
                <h3 className="font-semibold group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
                  {prevPost.title}
                </h3>
              </Link>
            ) : (
              <div />
            )}

            {nextPost && (
              <Link
                to={`/blogs/${nextPost.slug}`}
                className="group p-6 bg-light-card dark:bg-dark-card rounded-lg border border-gray-200 dark:border-gray-800 hover:border-blue-500 dark:hover:border-blue-500 transition-all text-right"
              >
                <div className="flex items-center justify-end gap-2 text-sm text-light-secondary dark:text-dark-secondary mb-2">
                  <span>下一篇</span>
                  <FiChevronRight />
                </div>
                <h3 className="font-semibold group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-2">
                  {nextPost.title}
                </h3>
              </Link>
            )}
          </div>
        </footer>

        {/* 评论区 */}
        <div className="max-w-4xl mx-auto px-6 pb-16">
          <Comments />
        </div>
      </div>
    </motion.article>
  );
};

export default BlogDetail;
