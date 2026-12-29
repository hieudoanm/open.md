import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EmojiPicker } from '@/components/editors/md/organisms/EmojiPicker';
import { vi } from 'vitest';

describe('EmojiPicker', () => {
  it('renders unicode emojis and excludes remote-image custom emojis', () => {
    render(<EmojiPicker onSelect={vi.fn()} onClose={vi.fn()} />);

    expect(
      screen.getByRole('dialog', { name: 'Emoji picker' })
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Insert smile emoji')).toHaveTextContent('😄');
    expect(
      screen.queryByLabelText('Insert atom emoji')
    ).not.toBeInTheDocument();
  });

  it('filters emojis by name and selects the unicode value', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<EmojiPicker onSelect={onSelect} onClose={vi.fn()} />);

    await user.type(screen.getByLabelText('Search emojis'), 'rocket');
    expect(screen.getByLabelText('Insert rocket emoji')).toBeInTheDocument();
    expect(
      screen.queryByLabelText('Insert smile emoji')
    ).not.toBeInTheDocument();

    await user.click(screen.getByLabelText('Insert rocket emoji'));
    expect(onSelect).toHaveBeenCalledWith('🚀');
  });

  it('shows an empty state when no emoji matches', async () => {
    const user = userEvent.setup();
    render(<EmojiPicker onSelect={vi.fn()} onClose={vi.fn()} />);

    await user.type(
      screen.getByLabelText('Search emojis'),
      'definitely-not-an-emoji'
    );

    expect(screen.getByText('No emojis found.')).toBeInTheDocument();
  });

  it('closes from the close button and Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<EmojiPicker onSelect={vi.fn()} onClose={onClose} />);

    await user.click(screen.getByLabelText('Close emoji picker'));
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
