import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import SmartLink from '../src/components/blog/SmartLink';

const renderLink = (href?: string, children?: Parameters<typeof SmartLink>[0]['children']) =>
  renderToStaticMarkup(createElement(SmartLink, { href, children }));

const titleCases = [
  { name: 'repository URL', href: 'https://github.com/rime/librime', title: 'Librime - github.com' },
  { name: 'domain without path', href: 'https://www.example.com/', title: 'example.com' },
  { name: 'HTTP URL', href: 'http://example.com/read_me.html', title: 'Read Me - example.com' },
  { name: 'encoded path', href: 'https://example.com/%E8%BE%93%E5%85%A5%E6%B3%95', title: '输入法 - example.com' },
  { name: 'encoded punctuation', href: 'https://example.com/hello%20world%21', title: 'Hello World! - example.com' },
  { name: 'invalid percent encoding', href: 'https://example.com/%E8%BE', title: '%E8%BE - example.com' },
  { name: 'invalid URL', href: 'https://[invalid', title: 'https://[invalid' },
];

for (const { name, href, title } of titleCases) {
  test(`smart link: ${name}`, () => {
    const html = renderLink(href, href);
    assert.ok(html.includes(`>${title}<svg`), html);
    assert.ok(html.includes(`href="${href}"`), html);
  });
}

test('smart link preserves an explicit label', () => {
  const html = renderLink('https://github.com/iDvel/rime-ice', 'rime-ice');
  assert.ok(html.includes('>rime-ice<svg'), html);
  assert.ok(!html.includes('Rime Ice - github.com'), html);
});

test('smart link preserves inline formatting', () => {
  const html = renderLink('https://example.com', createElement('code', null, 'config.yaml'));
  assert.ok(html.includes('<code>config.yaml</code>'), html);
});

test('smart link preserves decoded autolink text and relative links', () => {
  assert.ok(renderLink('https://example.com/%E8%BE%93%E5%85%A5%E6%B3%95', 'https://example.com/输入法').includes('>输入法 - example.com<svg'));
  assert.ok(renderLink('/blogs/input', 'Input guide').includes('>Input guide<svg'));
});

test('smart link accepts missing destinations and text', () => {
  assert.ok(renderLink(undefined, 'Reference').includes('>Reference<svg'));
  assert.ok(!renderLink('https://example.com').includes('example.com -'));
});

test('Rime dictionary links exclude adjacent Chinese descriptions', () => {
  const markdown = readFileSync(new URL('../src/content/blogs/everythings/mac-input-config.md', import.meta.url), 'utf8');
  const section = markdown.split('### Rime 词库介绍')[1].split('### Rime 插件')[0];
  const html = renderToStaticMarkup(createElement(ReactMarkdown, {
    remarkPlugins: [remarkGfm],
    components: { a: SmartLink },
    children: section,
  }));

  for (const [href, label, description] of [
    ['https://github.com/iDvel/rime-ice', 'rime-ice', '，作者精心调教'],
    ['https://github.com/gaboolic/rime-frost', 'rime-frost', '，基于雾凇词库'],
    ['https://github.com/Mintimate/oh-my-rime', 'oh-my-rime', '，全家桶集成模板'],
  ]) {
    const anchor = html.match(new RegExp(`<a href="${href}"[^>]*>(.*?)</a>`))?.[0];
    assert.ok(anchor, `Missing link: ${href}`);
    assert.ok(anchor.includes(`>${label}<svg`), anchor);
    assert.ok(!anchor.includes(description), anchor);
    assert.ok(html.includes(`</a>${description}`), html);
  }
  assert.ok(!html.includes('%EF%BC%8C'), html);
});
