import {
  buildGraph,
  extractWikiLinkParts,
  extractWikilinks,
  findBacklinks,
  findNoteByTarget,
  resolveNoteTitle,
  titleToId,
  uniqueNoteId,
  wikiNoteTarget,
  wikiTargetFromHref,
  wikilinksToMarkdown,
} from '@/lib/editors/md/wikilinks';
import type { Note } from '@/lib/editors/md/types';

const note = (id: string, content = '', title = id): Note => ({
  id,
  title,
  content,
  createdAt: 1,
  updatedAt: 2,
});

describe('wikilink extraction', () => {
  it('extracts targets and aliases', () => {
    const content = 'See [[About]] and [[System Design|design notes]].';
    expect(extractWikilinks(content)).toEqual(['About', 'System Design']);
    expect(extractWikiLinkParts(content)).toEqual([
      { target: 'About', label: 'About' },
      { target: 'System Design', label: 'design notes' },
    ]);
  });

  it('trims targets and ignores plain markdown links', () => {
    expect(extractWikilinks('[[  Spaced  ]] [plain](https://x.test)')).toEqual([
      'Spaced',
    ]);
    expect(extractWikilinks('plain text')).toEqual([]);
  });

  it('strips heading fragments from targets', () => {
    expect(wikiNoteTarget('System Design#CAP theorem')).toBe('System Design');
    expect(wikiNoteTarget('  ')).toBe('');
  });
});

describe('ids and titles', () => {
  it('slugifies unicode titles', () => {
    expect(titleToId('System Design!')).toBe('system-design');
    expect(titleToId('Café Über')).toBe('cafe-uber');
    expect(titleToId('')).toBe('');
  });

  it('creates unique ids with numeric suffixes', () => {
    const notes = [note('untitled'), note('untitled-2')];
    expect(uniqueNoteId('Untitled', notes)).toBe('untitled-3');
    expect(uniqueNoteId('Fresh Note', notes)).toBe('fresh-note');
    expect(uniqueNoteId('!!!', [])).toBe('untitled');
  });

  it('resolves titles from headings, markup, first lines, and empty content', () => {
    expect(resolveNoteTitle('intro\n\n# **My** `Title`\nbody')).toBe(
      'My Title'
    );
    expect(resolveNoteTitle('')).toBe('Untitled');
    expect(resolveNoteTitle('\n\nfirst *line*\nsecond')).toBe('first line');
    expect(resolveNoteTitle('#')).toBe('#');
  });
});

describe('markdown conversion', () => {
  it('converts wiki links into hash links with optional aliases', () => {
    expect(wikilinksToMarkdown('See [[System Design|design]]')).toBe(
      'See [design](#note/System%20Design)'
    );
    expect(wikilinksToMarkdown('See [[Index]]')).toBe(
      'See [Index](#note/Index)'
    );
  });

  it('parses valid hash hrefs and rejects invalid ones', () => {
    expect(wikiTargetFromHref('#note/System%20Design')).toBe('System Design');
    expect(wikiTargetFromHref('https://example.test')).toBeNull();
    expect(wikiTargetFromHref('#note/%E0%A4%A')).toBeNull();
  });
});

describe('note lookup and graph construction', () => {
  const notes = [
    note('index', 'Home links [[Alpha]] and [[Missing Note]]', 'Index'),
    note('alpha', 'Back to [[Index]] and itself [[Alpha]]', 'Alpha'),
    note('beta', 'Plain text', 'Beta'),
  ];

  it('finds notes case-insensitively through normalized targets', () => {
    expect(findNoteByTarget(notes, 'alpha')?.id).toBe('alpha');
    expect(findNoteByTarget(notes, 'Index#top')?.id).toBe('index');
    expect(findNoteByTarget(notes, 'missing')).toBeUndefined();
  });

  it('builds resolved and unresolved graph nodes and links', () => {
    const graph = buildGraph(notes);
    expect(graph.nodes.map((item) => item.id)).toEqual([
      'index',
      'alpha',
      'beta',
      'missing-note',
    ]);
    expect(graph.links).toEqual([
      { source: 'index', target: 'alpha' },
      { source: 'index', target: 'missing-note' },
      { source: 'alpha', target: 'index' },
    ]);
    expect(graph.dangling).toBe(1);
    expect(graph.nodes.at(-1)).toMatchObject({
      missing: true,
      label: 'Missing Note',
    });
  });

  it('omits empty and self links', () => {
    const graph = buildGraph([note('self', '[[self]] [[]]')]);
    expect(graph.links).toEqual([]);
    expect(graph.dangling).toBe(0);
  });

  it('finds backlinks without including the active note itself', () => {
    expect(findBacklinks(notes, 'index').map((item) => item.id)).toEqual([
      'alpha',
    ]);
    expect(findBacklinks(notes, 'beta')).toEqual([]);
  });
});
