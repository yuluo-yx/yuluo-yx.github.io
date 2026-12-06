import type { ReactNode } from 'react';
import { FiExternalLink } from 'react-icons/fi';

interface SmartLinkProps {
  href?: string;
  children?: ReactNode;
}

const getLinkTitle = (href: string): string => {
  try {
    const url = new URL(href);
    const domain = url.hostname.replace(/^www\./, '');
    const lastPart = url.pathname.split('/').filter(Boolean).at(-1);
    if (!lastPart) return domain;

    let decodedPart = lastPart;
    try {
      // 只解码展示文本，保留原始 href，避免改变链接目标。
      decodedPart = decodeURIComponent(lastPart);
    } catch {
      // 编码不完整时保留原始路径片段，确保链接仍可渲染。
    }

    const readableTitle = decodedPart
      .replace(/[-_]/g, ' ')
      .replace(/\.(html|htm|php|asp|aspx)$/, '')
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');

    return `${readableTitle} - ${domain}`;
  } catch {
    return href;
  }
};

export default function SmartLink({ href, children }: SmartLinkProps) {
  const childText = typeof children === 'string' ? children : '';
  const isPlainUrl = childText === href || childText.startsWith('http://') || childText.startsWith('https://');
  // 标题仅由当前属性计算，避免切换链接时短暂显示旧标题。
  const displayText = href && isPlainUrl ? getLinkTitle(href) : children;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary hover:underline [overflow-wrap:anywhere] group"
      title={href}
    >
      {displayText}
      <FiExternalLink className="ml-1 inline-block w-3 h-3 opacity-50 group-hover:opacity-100 transition-opacity" />
    </a>
  );
}
