import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MarkdownSidebar } from '@/components/editors/md/organisms/MarkdownSidebar';
import type { Note } from '@/lib/editors/md/types';
import { vi } from 'vitest';

const notes: Note[] = [
  {
    id: 'index',
    title: 'Index',
    content: 'Links to design',
    createdAt: 0,
    updatedAt: 0,
  },
  {
    id: 'system-design',
    title: 'System Design',
    content: 'Distributed systems',
    createdAt: 0,
    updatedAt: new Date('2026-01-02').getTime(),
  },
];

const renderSidebar = (overrides = {}) => {
  const props = {
    notes,
    activeId: 'index',
    search: '',
    onSearchChange: vi.fn(),
    onSelect: vi.fn(),
    onNew: vi.fn(),
    mobile: false,
    ...overrides,
  };
  render(<MarkdownSidebar {...props} />);
  return props;
};

describe('MarkdownSidebar', () => {
  it('lists notes and marks the active note', () => {
    renderSidebar();
    expect(
      screen.getByRole('navigation', { name: 'Notes' })
    ).toBeInTheDocument();
    expect(screen.getByText('Index')).toBeInTheDocument();
    expect(screen.getByText('System Design')).toBeInTheDocument();
    expect(screen.getByText('vault note')).toBeInTheDocument();
    expect(screen.getByText(/2 notes · local vault/)).toBeInTheDocument();
  });

  it('filters notes by title and content', () => {
    renderSidebar({ search: 'distributed' });
    expect(screen.getByText('System Design')).toBeInTheDocument();
    expect(screen.queryByText('Index')).not.toBeInTheDocument();
  });

  it('shows an empty state when nothing matches', () => {
    renderSidebar({ search: 'zzz' });
    expect(screen.getByText('No notes found.')).toBeInTheDocument();
  });

  it('reports search, select, and new-note actions', async () => {
    const user = userEvent.setup();
    const props = renderSidebar();

    await user.type(screen.getByLabelText('Search notes'), 'abc');
    expect(props.onSearchChange).toHaveBeenCalledWith('a');

    await user.click(screen.getByText('System Design'));
    expect(props.onSelect).toHaveBeenCalledWith('system-design');

    await user.click(screen.getByLabelText('New note'));
    expect(props.onNew).toHaveBeenCalled();
  });

  it('shows and closes the mobile sidebar', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderSidebar({ mobile: true, onClose });

    await user.click(screen.getByLabelText('Close sidebar'));
    expect(onClose).toHaveBeenCalled();
  });
});
