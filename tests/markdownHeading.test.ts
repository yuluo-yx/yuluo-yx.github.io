import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generateHeadingSlug, getMarkdownHeadingText } from '../src/utils/markdownHeading';

const headingCases = [
  { name: 'plain text', markdown: '  输入法配置  ', expected: '输入法配置' },
  {
    name: 'inline filename',
    markdown: '2. `rime_frost_double_pinyin_flypy.custom.yaml`：输入行为',
    expected: '2. rime_frost_double_pinyin_flypy.custom.yaml：输入行为',
  },
  { name: 'multiple code spans', markdown: '`first` and `second`', expected: 'first and second' },
  { name: 'embedded backtick', markdown: '``a`b``', expected: 'a`b' },
  { name: 'padded code span', markdown: '`` `value` ``', expected: '`value`' },
  { name: 'blank code span', markdown: '`   `', expected: '' },
  { name: 'multiline code span', markdown: '`first\r\nsecond\nthird`', expected: 'first second third' },
  { name: 'unclosed code span', markdown: '配置 `filename', expected: '配置 `filename' },
  { name: 'mismatched delimiters', markdown: '``filename`', expected: '``filename`' },
  { name: 'longer delimiter before closing', markdown: '`a``b`', expected: 'a``b' },
  {
    name: 'link syntax inside code',
    markdown: '`[label](https://example.com)`',
    expected: '[label](https://example.com)',
  },
  {
    name: 'code inside link label',
    markdown: '[`default.custom.yaml`](https://example.com/config)',
    expected: 'default.custom.yaml',
  },
  { name: 'link label', markdown: '[Rime](https://example.com)', expected: 'Rime' },
  { name: 'image label', markdown: '![Rime](https://example.com/image.png)', expected: 'Rime' },
  { name: 'nested URL parentheses', markdown: '[Rime](https://example.com/a_(b))', expected: 'Rime' },
  { name: 'escaped URL parentheses', markdown: '[Rime](https://example.com/a\\)b)', expected: 'Rime' },
  { name: 'escaped label bracket', markdown: '[a\\]b](https://example.com)', expected: 'a\\]b' },
  { name: 'missing label bracket', markdown: '[Rime', expected: '[Rime' },
  { name: 'missing destination', markdown: '[Rime]', expected: '[Rime]' },
  { name: 'unclosed destination', markdown: '[Rime](https://example.com', expected: '[Rime](https://example.com' },
];

for (const { name, markdown, expected } of headingCases) {
  test(`heading text: ${name}`, () => {
    assert.equal(getMarkdownHeadingText(markdown), expected);
  });
}

test('inline code headings use the same slug as rendered heading text', () => {
  const heading = '2. `rime_frost_double_pinyin_flypy.custom.yaml`：输入行为';
  const renderedText = '2. rime_frost_double_pinyin_flypy.custom.yaml：输入行为';
  assert.equal(generateHeadingSlug(getMarkdownHeadingText(heading)), generateHeadingSlug(renderedText));
});

test('slugs normalize case, punctuation, whitespace and hyphens', () => {
  assert.equal(generateHeadingSlug('  Rime -- 输入法 配置!  '), 'rime___输入法_配置');
});
