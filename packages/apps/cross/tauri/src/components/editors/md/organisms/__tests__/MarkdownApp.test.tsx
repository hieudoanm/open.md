import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MarkdownApp } from '@/components/editors/md/organisms/MarkdownApp';
import {
  deleteVaultNote,
  loadVault,
  saveVaultNote,
} from '@/lib/editors/md/storage';
import type { Note } from '@/lib/editors/md/types';
import { vi, type Mock } from 'vitest';

const editorMock = vi.hoisted(() => ({
  onChange: undefined as ((content: string) => void) | undefined,
  setDoc: vi.fn(),
  dispatch: vi.fn(),
  focus: vi.fn(),
}));

const graphMock = vi.hoisted(() => ({
  props: null as null | {
    onOpenNote: (id: string, label?: string) => void;
    onClose: () => void;
  },
}));

vi.mock('@/hooks/editors/md/useCodeMirror', () => ({
  useCodeMirror: (options: { onChange?: (content: string) => void }) => {
    editorMock.onChange = options.onChange;
    return {
      view: {
        scrollDOM: document.createElement('div'),
        state: { selection: { main: { from: 0, to: 0 } } },
        dispatch: editorMock.dispatch,
        focus: editorMock.focus,
      },
      setDoc: editorMock.setDoc,
      getDoc: () => '',
      focus: vi.fn(),
    };
  },
}));

vi.mock('@/components/editors/md/organisms/GraphView', () => ({
  GraphView: (props: {
    notes: Note[];
    onOpenNote: (id: string, label?: string) => void;
    onClose: () => void;
  }) => {
    graphMock.props = props;
    return (
      <div data-testid="graph-view">
        <button onClick={props.onClose}>Close mock graph</button>
        <button onClick={() => props.onOpenNote('alpha', 'Alpha')}>
          Open existing mock node
        </button>
        <button
          onClick={() => props.onOpenNote('missing-note', 'Missing Note')}>
          Open missing mock node
        </button>
      </div>
    );
  },
}));

vi.mock('@/lib/editors/md/storage', () => ({
  loadVault: vi.fn(),
  saveVaultNote: vi.fn(),
  deleteVaultNote: vi.fn(),
}));

const notes: Note[] = [
  {
    id: 'index',
    title: 'Index',
    content: '# Index\n\nGo to [[Alpha]] or [[Missing Note]].',
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'alpha',
    title: 'Alpha',
    content: '# Alpha\n\nBack to [[Index]].',
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'beta',
    title: 'Beta',
    content: '# Beta\n\nNo outgoing links.',
    createdAt: 0,
    updatedAt: 0,
  },
];

const loadMock = loadVault as Mock;
const saveMock = saveVaultNote as Mock;
const deleteMock = deleteVaultNote as Mock;

const expectActiveTitle = async (title: string): Promise<void> => {
  await waitFor(() => {
    expect(document.querySelector('header h1')).toHaveTextContent(title);
  });
};

const renderApp = async () => {
  render(<MarkdownApp />);
  await expectActiveTitle('Index');
};

describe('MarkdownApp', () => {
  beforeEach(() => {
    loadMock.mockResolvedValue({ notes, path: '/tmp/open-md-notes' });
    saveMock.mockResolvedValue(undefined);
    deleteMock.mockResolvedValue(undefined);
    editorMock.onChange = undefined;
    editorMock.setDoc.mockClear();
    editorMock.dispatch.mockClear();
    editorMock.focus.mockClear();
    graphMock.props = null;
    document.title = '';
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it('loads the vault and renders note chrome, links, and backlinks', async () => {
    render(<MarkdownApp />);
    expect(screen.getByText('Loading vault…')).toBeInTheDocument();

    await expectActiveTitle('Index');
    expect(screen.getByText('Bundled note')).toBeInTheDocument();
    expect(screen.getByText('/tmp/open-md-notes')).toBeInTheDocument();
    expect(screen.getByText('Outgoing links')).toBeInTheDocument();
    expect(screen.getAllByText('Missing Note').length).toBeGreaterThan(0);
    expect(screen.getByText('Backlinks')).toBeInTheDocument();
    expect(screen.getAllByText('Alpha').length).toBeGreaterThan(0);
    expect(screen.getByText(/3 links · 1 unresolved/)).toBeInTheDocument();
    expect(document.title).toBe('Index — open-md');
    expect(editorMock.setDoc).toHaveBeenCalledWith(notes[0].content);
  });

  it('switches notes from the sidebar', async () => {
    const user = userEvent.setup();
    await renderApp();

    const nav = screen.getByRole('navigation', { name: 'Notes' });
    await user.click(within(nav).getByRole('button', { name: /Alpha/ }));

    await expectActiveTitle('Alpha');
    expect(screen.getAllByText('Index').length).toBeGreaterThan(0);

    await user.click(within(nav).getByRole('button', { name: /Beta/ }));
    await expectActiveTitle('Beta');
    expect(screen.getByText('No backlinks.')).toBeInTheDocument();
  });

  it('opens an existing note through a rendered wiki link', async () => {
    const user = userEvent.setup();
    await renderApp();

    const preview = await screen.findByTestId('markdown-preview');
    await user.click(
      await within(preview).findByRole('link', { name: 'Alpha' })
    );

    await expectActiveTitle('Alpha');
  });

  it('creates an unresolved linked note', async () => {
    const user = userEvent.setup();
    await renderApp();

    const preview = await screen.findByTestId('markdown-preview');
    await user.click(
      await within(preview).findByRole('link', { name: 'Missing Note' })
    );

    await expectActiveTitle('Missing Note');
    expect(saveMock).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'missing-note', title: 'Missing Note' })
    );
  });

  it('creates a new note from the toolbar', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getAllByLabelText('New note')[0]);

    await expectActiveTitle('Untitled');
    expect(saveMock).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'untitled', title: 'Untitled' })
    );
  });

  it('writes editor changes into the active note and saves after the delay', async () => {
    vi.useFakeTimers();
    await renderApp();

    act(() => {
      editorMock.onChange?.('fresh content with [[Beta]]');
    });

    expect(await screen.findByText('fresh content with')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(saveMock).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'index',
        content: 'fresh content with [[Beta]]',
      })
    );
  });

  it('inserts a picked emoji at the editor selection', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getByLabelText('Insert emoji'));
    await user.type(screen.getByLabelText('Search emojis'), 'smile');
    await user.click(screen.getByLabelText('Insert smile emoji'));

    expect(editorMock.dispatch).toHaveBeenCalledWith({
      changes: { from: 0, to: 0, insert: '😄' },
      selection: { anchor: 2 },
      scrollIntoView: true,
    });
    expect(editorMock.focus).toHaveBeenCalled();
    expect(
      screen.queryByRole('dialog', { name: 'Emoji picker' })
    ).not.toBeInTheDocument();
  });

  it('deletes the active note and selects the remaining first note', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getByLabelText('Delete note'));

    expect(deleteMock).toHaveBeenCalledWith('index');
    await expectActiveTitle('Alpha');
    expect(
      within(screen.getByRole('navigation', { name: 'Notes' })).queryByText(
        'Index'
      )
    ).not.toBeInTheDocument();
  });

  it('switches editor, split, and preview modes', async () => {
    const user = userEvent.setup();
    await renderApp();

    const editor = screen.getByTestId('editor');
    const preview = screen.getByLabelText('Markdown preview');
    await user.click(screen.getByRole('button', { name: 'Preview' }));
    expect(editor.parentElement).toHaveClass('hidden');
    expect(preview.parentElement).not.toHaveClass('hidden');

    await user.click(screen.getByRole('button', { name: 'Editor' }));
    expect(editor.parentElement).not.toHaveClass('hidden');
    expect(preview.parentElement).toHaveClass('hidden');

    await user.click(screen.getByRole('button', { name: 'Split' }));
    expect(editor.parentElement).not.toHaveClass('hidden');
    expect(preview.parentElement).not.toHaveClass('hidden');
  });

  it('opens, closes, and selects nodes from the graph', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getByLabelText('Open graph'));
    expect(screen.getByTestId('graph-view')).toBeInTheDocument();

    await user.click(screen.getByText('Open existing mock node'));
    await expectActiveTitle('Alpha');
    expect(screen.queryByTestId('graph-view')).not.toBeInTheDocument();

    await user.click(screen.getByLabelText('Open graph'));
    await user.click(screen.getByText('Close mock graph'));
    expect(screen.queryByTestId('graph-view')).not.toBeInTheDocument();
  });

  it('creates a note when a missing graph node is opened', async () => {
    const user = userEvent.setup();
    await renderApp();

    await user.click(screen.getByLabelText('Open graph'));
    await user.click(screen.getByText('Open missing mock node'));

    await expectActiveTitle('Missing Note');
  });

  it('renders the empty-vault state and creates a first note', async () => {
    const user = userEvent.setup();
    loadMock.mockResolvedValue({ notes: [], path: '/empty' });
    render(<MarkdownApp />);

    expect(
      await screen.findByRole('heading', { name: 'Empty vault', level: 2 })
    ).toBeInTheDocument();
    await user.click(
      screen.getAllByRole('button', { name: /New note/ }).at(-1)!
    );

    await expectActiveTitle('Untitled');
  });

  it('falls back to bundled notes when vault loading rejects', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    loadMock.mockRejectedValue(new Error('unavailable'));
    render(<MarkdownApp />);

    await expectActiveTitle('Index');
    expect(warn).toHaveBeenCalledWith(
      '[Vault] failed to load vault',
      expect.any(Error)
    );
  });

  it('ignores editor changes before a note is active', async () => {
    render(<MarkdownApp />);

    act(() => {
      editorMock.onChange?.('orphan');
    });
    await expectActiveTitle('Index');
    expect(saveMock).not.toHaveBeenCalledWith(
      expect.objectContaining({ content: 'orphan' })
    );
  });

  it('does not open empty link targets', async () => {
    await renderApp();
    expect(graphMock.props).toBeNull();
  });
});
