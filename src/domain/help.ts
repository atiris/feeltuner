/**
 * The help center: markdown pages in the locale files (`help.<topic>`), rendered by a
 * restricted parser - a `# ` title, `##`/`###` headings, paragraphs, `- ` and `1. ` lists,
 * `**bold**`, `*italic*` and links to `#/...` or `https://...`. Nothing else is read as
 * markup, and no HTML is ever produced from it.
 */

export const HELP_TOPICS = [
  'how',
  'system',
  'mixed',
  'city',
  'what_now',
  'body',
  'questions',
  'kids',
  'profiles',
  'sharing',
  'data',
  'storage',
  'install',
  'language',
] as const;
export type HelpTopic = (typeof HELP_TOPICS)[number];

export const isHelpTopic = (s: string): s is HelpTopic => (HELP_TOPICS as readonly string[]).includes(s);

export type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'bold' | 'italic'; text: string }
  | { kind: 'link'; text: string; href: string }
  /** `[[article:code]]`; an empty `text` means the article's own title. */
  | { kind: 'article'; code: string; text: string };

export type Block =
  | { kind: 'h1' | 'h2' | 'h3' | 'p'; inline: Inline[] }
  | { kind: 'ul' | 'ol'; items: Inline[][] };

const INLINE = /\[\[article:([a-z0-9-]+)(?:\|([^\]]+))?\]\]|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
const SAFE_HREF = /^(#\/[a-z0-9_/]*|https:\/\/[^\s]+)$/;

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let from = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index > from) out.push({ kind: 'text', text: text.slice(from, m.index) });
    if (m[1] !== undefined) out.push({ kind: 'article', code: m[1], text: m[2] ?? '' });
    else if (m[3] !== undefined) out.push({ kind: 'bold', text: m[3] });
    else if (m[4] !== undefined) out.push({ kind: 'italic', text: m[4] });
    else if (SAFE_HREF.test(m[6]!)) out.push({ kind: 'link', text: m[5]!, href: m[6]! });
    else out.push({ kind: 'text', text: m[5]! });
    from = m.index + m[0].length;
  }
  if (from < text.length) out.push({ kind: 'text', text: text.slice(from) });
  return out;
}

export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: { kind: 'ul' | 'ol'; items: Inline[][] } | null = null;
  const flush = (): void => {
    if (para.length) blocks.push({ kind: 'p', inline: parseInline(para.join(' ')) });
    para = [];
    list = null;
  };
  for (const line of source.split('\n')) {
    const heading = /^(#{1,3}) (.+)$/.exec(line);
    const item = /^(- |\d+\. )(.+)$/.exec(line);
    if (!line.trim()) flush();
    else if (heading) {
      flush();
      blocks.push({ kind: `h${heading[1]!.length}` as 'h1' | 'h2' | 'h3', inline: parseInline(heading[2]!) });
    } else if (item) {
      const kind = item[1] === '- ' ? 'ul' : 'ol';
      if (para.length) flush();
      if (!list || list.kind !== kind) {
        list = { kind, items: [] };
        blocks.push(list);
      }
      list.items.push(parseInline(item[2]!));
    } else {
      list = null;
      para.push(line);
    }
  }
  flush();
  return blocks;
}

export const plain = (inline: readonly Inline[]): string => inline.map((i) => i.text).join('');

/** The title of a page: its first line without the `# `. */
export const titleOf = (source: string): string => (source.split('\n')[0] ?? '').replace(/^# /, '');

export interface HelpHit {
  topic: HelpTopic;
  /** The `##` heading of the matching section, empty for the page's intro. */
  heading: string;
  snippet: string;
}

const fold = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Sections of all pages that contain every word of the query, in topic order. */
export function searchHelp(query: string, pages: Record<HelpTopic, string>): HelpHit[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const hits: HelpHit[] = [];
  for (const topic of HELP_TOPICS) {
    let heading = '';
    let body: string[] = [];
    const close = (): void => {
      const text = body.join(' ').replace(/\*+/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim();
      const hay = fold(`${titleOf(pages[topic])} ${heading} ${text}`);
      if (words.every((w) => hay.includes(w))) {
        const at = Math.max(0, fold(text).indexOf(words[0]!) - 30);
        hits.push({ topic, heading, snippet: (at > 0 ? '…' : '') + text.slice(at, at + 110) });
      }
    };
    for (const line of pages[topic].split('\n').slice(1)) {
      const h = /^#{2,3} (.+)$/.exec(line);
      if (h && line.startsWith('## ')) {
        close();
        heading = h[1]!;
        body = [];
      } else if (line.trim()) body.push(line.replace(/^(#{3} |- |\d+\. )/, ''));
    }
    close();
  }
  return hits;
}
