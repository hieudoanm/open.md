import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphView } from '@/components/editors/md/organisms/GraphView';
import type { Note } from '@/lib/editors/md/types';
import { vi } from 'vitest';

const notes: Note[] = [
  {
    id: 'index',
    title: 'Index',
    content: '[[Alpha]] [[Missing Note]]',
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'alpha',
    title: 'Alpha',
    content: '[[Index]]',
    createdAt: 0,
    updatedAt: 0,
  },
];

const rect = {
  width: 800,
  height: 600,
  left: 0,
  top: 0,
  right: 800,
  bottom: 600,
  x: 0,
  y: 0,
  toJSON: () => ({}),
} as DOMRect;

const renderGraph = () => {
  const onOpenNote = vi.fn();
  const onClose = vi.fn();
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(rect);
  render(<GraphView notes={notes} onOpenNote={onOpenNote} onClose={onClose} />);
  return { onOpenNote, onClose };
};

describe('GraphView', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders a force graph with resolved and unresolved notes', async () => {
    renderGraph();

    expect(
      screen.getByRole('heading', { name: 'Graph view' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('2 notes · 3 links · 1 unresolved')
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(document.querySelectorAll('svg .graph-node')).toHaveLength(3);
    });
    expect(document.querySelectorAll('svg line')).toHaveLength(3);
    expect(document.querySelectorAll('svg text')).toHaveLength(3);
    expect(
      document.querySelector('circle[stroke-dasharray="3 3"]')
    ).toBeInTheDocument();
  });

  it('opens a note when its graph node is clicked', async () => {
    const { onOpenNote } = renderGraph();
    await waitFor(() => {
      expect(document.querySelectorAll('svg .graph-node')).toHaveLength(3);
    });

    fireEvent.click(document.querySelector('svg .graph-node')!);
    expect(onOpenNote).toHaveBeenCalledWith('index', 'Index');
  });

  it('closes through the close button', () => {
    const { onClose } = renderGraph();
    fireEvent.click(screen.getByLabelText('Close graph'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
