import { useEffect, useRef } from 'react';
import { FiGithub, FiTwitter, FiMail, FiRss } from 'react-icons/fi';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const footerRef = useRef<HTMLElement>(null);

  // Keep floating controls above the visible portion of the footer.
  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;

    const updateFooterOffset = () => {
      const rect = footer.getBoundingClientRect();
      const visibleHeight = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
      document.documentElement.style.setProperty('--footer-visible-height', `${visibleHeight}px`);
      document.documentElement.toggleAttribute(
        'data-mobile-footer-visible',
        window.innerWidth < 768 && visibleHeight > 0,
      );
    };

    const resizeObserver = new ResizeObserver(updateFooterOffset);
    resizeObserver.observe(document.body);
    resizeObserver.observe(footer);
    updateFooterOffset();
    window.addEventListener('scroll', updateFooterOffset, { passive: true });
    window.addEventListener('resize', updateFooterOffset);
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('scroll', updateFooterOffset);
      window.removeEventListener('resize', updateFooterOffset);
      document.documentElement.style.removeProperty('--footer-visible-height');
      document.documentElement.removeAttribute('data-mobile-footer-visible');
    };
  }, []);

  return (
    <footer ref={footerRef} className="bg-light-bg-secondary dark:bg-dark-bg-secondary border-t border-gray-200 dark:border-gray-800 mt-auto">
      <div className="container mx-auto px-6 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Copyright */}
          <p className="text-light-text-secondary dark:text-dark-text-secondary text-sm">
            © {currentYear} Yuluo. All rights reserved.
          </p>

          {/* Social Links */}
          <div className="flex items-center gap-6">
            <a
              href="/rss.xml"
              className="text-light-text-secondary dark:text-dark-text-secondary hover:text-primary transition-colors"
              aria-label="RSS"
            >
              <FiRss className="w-5 h-5" />
            </a>
            <a
              href="https://github.com/yuluo-yx"
              target="_blank"
              rel="noopener noreferrer"
              className="text-light-text-secondary dark:text-dark-text-secondary hover:text-primary transition-colors"
              aria-label="GitHub"
            >
              <FiGithub className="w-5 h-5" />
            </a>
            <a
              href="https://x.com/yuluo_yx"
              target="_blank"
              rel="noopener noreferrer"
              className="text-light-text-secondary dark:text-dark-text-secondary hover:text-primary transition-colors"
              aria-label="Twitter"
            >
              <FiTwitter className="w-5 h-5" />
            </a>
            <a
              href="mailto:yuluo@example.com"
              className="text-light-text-secondary dark:text-dark-text-secondary hover:text-primary transition-colors"
              aria-label="Email"
            >
              <FiMail className="w-5 h-5" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
