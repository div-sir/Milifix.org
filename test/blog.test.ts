import { describe, expect, it } from 'vitest';
import { blogExcerpt, readingMinutes, renderBlogArticle } from '../src/lib/blog';
import { blogTopic } from '../src/data/blog-categories';
import type { LexicalNode } from '../src/lib/lexical';

const text = (value: string): LexicalNode => ({ type: 'text', text: value });
const paragraph = (value: string): LexicalNode => ({ type: 'paragraph', children: [text(value)] });
const heading = (tag: string, value: string): LexicalNode => ({ type: 'heading', tag, children: [text(value)] });
const doc = (...children: LexicalNode[]) => ({ root: { children } });

describe('blog archive', () => {
  it('handles missing topics and preserves the CMS bucket grouping', () => {
    expect(blogTopic(null)).toBe('misc');
    expect(blogTopic('航空·哩程 · 計畫與手冊')).toBe('air');
    expect(blogTopic('future-category')).toBe('misc');
  });

  it('uses the first real paragraph when the summary is only a tag or link', () => {
    const intro = '想在東京找到一個不容錯過的景點？';
    const content = doc(heading('h1', '東京'), paragraph('Tags: 日本'), paragraph(intro));
    for (const label of ['Tags: Japan', 'タグ：日本', '[link](https://example.org/)', '']) {
      expect(blogExcerpt(label, content)).toBe(intro);
    }
    expect(blogExcerpt('**機械翻牌牆**', content)).toBe('機械翻牌牆');
  });

  it('counts CJK characters and words, ignoring link destinations', () => {
    expect(readingMinutes(null)).toBe(1);
    expect(readingMinutes(doc(paragraph('駅'.repeat(401))))).toBe(2);
    expect(readingMinutes(doc(paragraph('rail '.repeat(221))))).toBe(2);
    expect(readingMinutes(doc(paragraph('[rail](https://example.com/' + '駅'.repeat(401) + ')')))).toBe(1);
  });
});

describe('blog article', () => {
  it('keeps existing heading links and turns imported train names into real headings', () => {
    const content = doc(
      heading('h1', 'JR PASS'), heading('h2', '**總覽**'),
      paragraph('<h3 id="越乃-ShuKura號">越乃 Shu*Kura 號</h3>'), heading('h2', 'JR 西日本'),
    );
    const original = structuredClone(content);
    const { html, headings } = renderBlogArticle(content, 'JR Pass');
    expect(headings).toEqual([
      { id: 'blog-heading-1', label: '總覽', level: 2 },
      { id: '越乃-ShuKura號', label: '越乃 Shu*Kura 號', level: 3 },
      { id: 'blog-heading-2', label: 'JR 西日本', level: 2 },
    ]);
    expect(html).not.toContain('JR PASS');
    expect(html).toContain('<strong>總覽</strong>');
    expect(html).toContain('<h3 id="越乃-ShuKura號"');
    expect(content).toEqual(original);
  });

  it('keeps sibling headings at the same depth when the original starts at h3', () => {
    const { headings, duplicateTitle } = renderBlogArticle(doc(
      heading('h1', 'Tokyo'), heading('h3', 'A'), heading('h3', 'B'), heading('h4', 'C'),
    ), 'Tokyo');
    expect(duplicateTitle).toBe(true);
    expect(headings.map(h => h.level)).toEqual([2, 2, 3]);
  });

  it('preserves a distinct leading heading, regular formatting and tables', () => {
    const { html } = renderBlogArticle(doc(
      heading('h1', 'Rail'), paragraph('> See [fares](https://example.org/fares) >'),
      paragraph('---'), paragraph('| Route | Price | | --- | --- | | A & B | 250 |'),
      { type: 'paragraph', children: [{ type: 'text', format: 1, text: 'Hello' }, text(' world')] },
    ), 'Trip');
    expect(html).toContain('id="blog-heading-0" tabindex="-1">Rail</h2>');
    expect(html).toContain('<blockquote>See <a href="https://example.org/fares"');
    expect(html).toContain('<hr>');
    expect(html).toContain('aria-labelledby="blog-heading-0" tabindex="0"><table>');
    expect(html).toContain('<td>A &amp; B</td>');
    expect(html).toContain('<p><strong>Hello</strong> world</p>');
  });

  it('escapes HTML-like notes and never enables active content in Markdown links', () => {
    const { html } = renderBlogArticle(doc(
      paragraph('<h3 id="x" onclick="test">Heading</h3>'),
      paragraph('[link](javascript:bad) **<img src=x>**'),
      paragraph('Visit https://example.org/a?b=1&c=2'),
    ), 'Title');
    expect(html).not.toMatch(/<h3|<img|href="javascript:/);
    expect(html).toContain('&lt;h3');
    expect(html).toContain('<strong>&lt;img src=x&gt;</strong>');
    expect(html).toContain('href="https://example.org/a?b=1&amp;c=2"');
  });
});
