import { renderInlineMarkdown, renderNode, type LexicalNode, type LexicalRoot } from './lexical';

function blocks(content: unknown): LexicalNode[] {
  const children = (content as LexicalRoot | null)?.root?.children;
  return Array.isArray(children) ? children : [];
}

function plainText(node: LexicalNode): string {
  if (node.type === 'text') return node.text;
  return 'children' in node ? node.children.map(plainText).join('') : '';
}

function stripMarkup(text: string): string {
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<\/?(?:h[1-6]|aside)\b[^>]*>|https?:\/\/\S+|\*\*|\*(?=…)|^[>\s]+|[>\s]+$/g, '')
    .replace(/\s+/g, ' ').trim();
}

export function blogExcerpt(description: string, content: unknown): string {
  // Some imported summaries contain only a tag or a single external link.
  const usable = (s: string) => s && !/^(?:tags?|タグ|標籤)\s*[:：]|^\[[^\]]+\]\([^)]+\)$|^https?:\/\/|^\|/i.test(s);
  const summary = description?.trim();
  if (usable(summary)) return stripMarkup(summary);
  for (const node of blocks(content)) {
    if (node.type !== 'paragraph') continue;
    const text = plainText(node).trim();
    if (!usable(text)) continue;
    const excerpt = stripMarkup(text);
    if (excerpt.length > 12) return excerpt.length > 160 ? excerpt.slice(0, 160).trimEnd() + '…' : excerpt;
  }
  return '';
}

export function readingMinutes(content: unknown): number {
  const text = blocks(content).map(node => stripMarkup(plainText(node))).join(' ');
  const cjk = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu;
  const chars = text.match(cjk)?.length ?? 0;
  const words = text.replace(cjk, ' ').match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
  return Math.max(1, Math.ceil(chars / 400 + words / 220));
}

export type BlogHeading = { id: string; label: string; level: number };

/** The imported notes mix Lexical blocks with plain-text Markdown and train anchors. */
export function renderBlogArticle(content: unknown, title: string) {
  const nodes = blocks(content);
  const headings: BlogHeading[] = [];
  const usedIds = new Set(['main-content', 'post-title', 'blog-post-toc']);
  const outline: number[] = [];
  const first = nodes[0];
  const duplicateTitle = first?.type === 'heading' && first.tag === 'h1'
    && plainText(first).trim().toLowerCase() === title.trim().toLowerCase();
  // Keep the original #blog-heading-N links, including the leading duplicate title.
  let index = duplicateTitle ? 1 : 0;
  const html = nodes.slice(index).map(node => {
    const child = node.type === 'paragraph' && node.children.length === 1 ? node.children[0] : null;
    const text = child?.type === 'text' && !child.format ? child.text.trim() : '';
    // Never pass imported HTML through. Only reuse a restricted id and escape the label.
    const anchor = text.match(/^<h3 id="([\p{L}\p{N}_-]+)">([^<>]+)<\/h3>$/u);
    if (node.type === 'heading' || anchor) {
      const tag = node.type === 'heading' ? node.tag : 'h3';
      const label = (anchor?.[2] ?? plainText(node)).replace(/\*\*/g, '').trim();
      const slug = anchor?.[1];
      const id = slug && !slug.startsWith('blog-heading-') && !usedIds.has(slug)
        ? slug : `blog-heading-${index++}`;
      if (!label) return '';
      usedIds.add(id);
      // Notes can start at h3 or skip levels. Keep siblings at the same depth.
      const raw = /^h[1-6]$/.test(tag) ? Number(tag[1]) : 2;
      while (outline.length && outline[outline.length - 1] >= raw) outline.pop();
      outline.push(raw);
      const level = Math.min(6, outline.length + 1);
      headings.push({ id, label, level });
      const inner = node.type === 'heading'
        ? node.children.map(n => n.type === 'text' && !n.format ? renderInlineMarkdown(n.text) : renderNode(n)).join('')
        : renderInlineMarkdown(label);
      return `<h${level} id="${id}" tabindex="-1">${inner}</h${level}>`;
    }
    if (text === '---') return '<hr>';
    if (text && !/^(?:[-*+]|\d+[.)])\s|^\|/.test(text)) {
      const line = text.replace(/^<aside>\s*|\s*<\/aside>$/g, '');
      if (/^>\s/.test(line)) return `<blockquote>${renderInlineMarkdown(line.replace(/^>\s+|\s+>$/g, ''))}</blockquote>`;
      if (/^\*[^*]+\*$/.test(line)) return `<p><em>${renderInlineMarkdown(line.slice(1, -1))}</em></p>`;
      return line ? `<p>${renderInlineMarkdown(line)}</p>` : '';
    }
    const block = renderNode(node);
    if (!block.startsWith('<table>')) return block;
    const heading = headings.at(-1);
    const labelId = heading ? heading.id : 'post-title';
    return `<div class="post-table" role="region" aria-labelledby="${labelId}" tabindex="0">${block}</div>`;
  }).join('');
  return { html, headings, duplicateTitle };
}
