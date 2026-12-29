import type {
  GraphData,
  GraphLink,
  GraphNode,
  Note,
} from '@/lib/editors/md/types';

const WIKILINK_RE = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

export interface WikiLink {
  target: string;
  label: string;
}

export const extractWikilinks = (content: string): string[] =>
  Array.from(content.matchAll(WIKILINK_RE), (match) => match[1].trim());

export const extractWikiLinkParts = (content: string): WikiLink[] =>
  Array.from(content.matchAll(WIKILINK_RE), (match) => ({
    target: match[1].trim(),
    label: (match[2] ?? match[1]).trim(),
  }));

export const wikiNoteTarget = (target: string): string =>
  target.split('#')[0].trim();

export const titleToId = (title: string): string =>
  title
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');

const stripInlineMarkdown = (text: string): string =>
  text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]+/g, '')
    .trim();

export const resolveNoteTitle = (content: string): string => {
  const heading = content.match(/^\s*#\s+(.+)$/m);
  if (heading) return stripInlineMarkdown(heading[1]) || 'Untitled';

  const firstLine = content
    .split('\n')
    .map((line) => stripInlineMarkdown(line))
    .find((line) => line.length > 0);
  return firstLine ? firstLine.slice(0, 48) : 'Untitled';
};

export const wikilinksToMarkdown = (content: string): string =>
  content.replace(WIKILINK_RE, (_match, target: string, label?: string) => {
    const text = (label ?? target).trim();
    const encodedTarget = encodeURIComponent(target.trim());
    return `[${text}](#note/${encodedTarget})`;
  });

export const wikiTargetFromHref = (href: string): string | null => {
  if (!href.startsWith('#note/')) return null;
  try {
    return decodeURIComponent(href.slice('#note/'.length));
  } catch {
    return null;
  }
};

const buildNode = (note: Note): GraphNode => ({
  id: note.id,
  label: note.title,
  missing: false,
  size: 7,
});

export const uniqueNoteId = (title: string, notes: Note[]): string => {
  const base = titleToId(title) || 'untitled';
  const ids = new Set(notes.map((note) => note.id));
  if (!ids.has(base)) return base;

  let index = 2;
  while (ids.has(`${base}-${index}`)) index += 1;
  return `${base}-${index}`;
};

export const findNoteByTarget = (
  notes: Note[],
  target: string
): Note | undefined => {
  const id = titleToId(wikiNoteTarget(target));
  return notes.find((note) => note.id === id);
};

export const buildGraph = (notes: Note[]): GraphData => {
  const byId = new Map(notes.map((note) => [note.id, note]));
  const missing = new Map<string, string>();
  const links: GraphLink[] = [];

  for (const note of notes) {
    for (const rawTarget of extractWikilinks(note.content)) {
      const target = wikiNoteTarget(rawTarget);
      const targetId = titleToId(target);
      if (!targetId || targetId === note.id) continue;

      if (byId.has(targetId)) {
        links.push({ source: note.id, target: targetId });
      } else {
        missing.set(targetId, target);
        links.push({ source: note.id, target: targetId });
      }
    }
  }

  const missingNodes: GraphNode[] = Array.from(missing, ([id, label]) => ({
    id,
    label,
    missing: true,
    size: 5,
  }));

  return {
    nodes: [...notes.map(buildNode), ...missingNodes],
    links,
    dangling: missing.size,
  };
};

export const findBacklinks = (notes: Note[], noteId: string): Note[] =>
  notes.filter(
    (note) =>
      note.id !== noteId &&
      extractWikilinks(note.content).some(
        (target) => titleToId(wikiNoteTarget(target)) === noteId
      )
  );
