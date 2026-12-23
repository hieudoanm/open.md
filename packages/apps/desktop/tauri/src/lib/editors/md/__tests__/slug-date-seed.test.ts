import { seedNotes } from '@/data/editors/md/seed';
import { formatRelativeTime } from '@/lib/editors/md/date';
import { createSlugger } from '@/lib/editors/md/slug';

describe('createSlugger', () => {
  it('slugifies, dedupes, and falls back to section', () => {
    const slugger = createSlugger();
    expect(slugger.slug('Hello World')).toBe('hello-world');
    expect(slugger.slug('Hello World')).toBe('hello-world-2');
    expect(slugger.slug('!!!')).toBe('section');
  });
});

describe('formatRelativeTime', () => {
  const now = Date.now();

  it('formats recent and older timestamps', () => {
    expect(formatRelativeTime(now - 10_000)).toBe('just now');
    expect(formatRelativeTime(now - 120_000)).toBe('2 min ago');
    expect(formatRelativeTime(now - 3_600_000)).toBe('1 hour ago');
    expect(formatRelativeTime(now - 2 * 3_600_000)).toBe('2 hours ago');
    expect(formatRelativeTime(now - 24 * 3_600_000)).toBe('1 day ago');
    expect(formatRelativeTime(now - 48 * 3_600_000)).toBe('2 days ago');
  });

  it('formats old timestamps as dates', () => {
    const timestamp = now - 40 * 24 * 3_600_000;
    expect(formatRelativeTime(timestamp)).toBe(
      new Date(timestamp).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    );
  });
});

describe('seedNotes', () => {
  it('loads the bundled markdown vault in index-first order', () => {
    const notes = seedNotes();
    expect(notes).toHaveLength(12);
    expect(notes[0]).toMatchObject({ id: 'index', title: 'Index' });
    expect(notes[0].content).toContain('[[Ai Unslop Design]]');
    expect(notes.map((note) => note.id)).toContain('system-design');
    expect(notes.every((note) => note.createdAt === 0)).toBe(true);
  });
});
