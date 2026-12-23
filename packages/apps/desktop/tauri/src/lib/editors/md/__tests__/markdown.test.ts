import {
  computeStats,
  extractToc,
  renderMarkdown,
} from '@/lib/editors/md/markdown';

describe('renderMarkdown', () => {
  it('renders sanitized markdown with stable heading ids', async () => {
    const html = await renderMarkdown(
      '# Hello World\n\nSome **bold** text.\n\n## Hello World'
    );
    expect(html).toContain('<h1 id="hello-world">Hello World</h1>');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('id="hello-world-2"');
  });

  it('converts wiki links and strips unsafe html', async () => {
    const html = await renderMarkdown(
      '<script>alert(1)</script>\n\nSee [[System Design|design notes]].'
    );
    expect(html).not.toContain('<script');
    expect(html).toContain('href="#note/System%20Design"');
    expect(html).toContain('design notes');
  });
});

describe('extractToc', () => {
  it('collects headings in order and dedupes ids', () => {
    expect(extractToc('# One\n\n## Two\n\n# One\ntext')).toEqual([
      { id: 'one', text: 'One', level: 1 },
      { id: 'two', text: 'Two', level: 2 },
      { id: 'one-2', text: 'One', level: 1 },
    ]);
    expect(extractToc('plain text')).toEqual([]);
  });
});

describe('computeStats', () => {
  it('counts characters, words, paragraphs and headings', () => {
    expect(computeStats('# Title\n\nTwo words here.\n\nMore.')).toEqual({
      characters: 24,
      words: 6,
      paragraphs: 3,
      headings: 1,
    });
  });

  it('returns zeros for empty content', () => {
    expect(computeStats('')).toEqual({
      characters: 0,
      words: 0,
      paragraphs: 0,
      headings: 0,
    });
  });
});
