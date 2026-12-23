import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { MarkdownPreviewer } from '@/components/editors/md/organisms/MarkdownPreviewer';
import { vi } from 'vitest';

const renderPreviewer = (overrides = {}) => {
  const props = {
    html: '<p>rendered html</p>',
    isRendering: false,
    previewRef: createRef<HTMLDivElement | null>(),
    visible: true,
    onOpenLink: vi.fn(),
    ...overrides,
  };
  render(<MarkdownPreviewer {...props} />);
  return props;
};

describe('MarkdownPreviewer', () => {
  it('renders html and attaches the preview ref', () => {
    const previewRef = createRef<HTMLDivElement | null>();
    renderPreviewer({ previewRef });
    expect(screen.getByTestId('markdown-preview').innerHTML).toBe(
      '<p>rendered html</p>'
    );
    expect(previewRef.current).toHaveAttribute(
      'aria-label',
      'Markdown preview'
    );
  });

  it('shows the rendering spinner while busy', () => {
    renderPreviewer({ isRendering: true });
    expect(screen.getByText('Rendering…')).toBeInTheDocument();
    expect(screen.queryByTestId('markdown-preview')).not.toBeInTheDocument();
  });

  it('hides the panel when not visible', () => {
    renderPreviewer({ visible: false });
    expect(screen.getByLabelText('Markdown preview')).toHaveClass('hidden');
  });

  it('opens internal wiki links and prevents navigation', () => {
    const onOpenLink = vi.fn();
    renderPreviewer({
      html: '<p><a href="#note/System%20Design">design</a></p>',
      onOpenLink,
    });

    fireEvent.click(screen.getByRole('link', { name: 'design' }));
    expect(onOpenLink).toHaveBeenCalledWith('System Design');
  });

  it('ignores external links and non-link clicks', () => {
    const onOpenLink = vi.fn();
    renderPreviewer({
      html: '<p><a href="https://example.test">external</a></p>',
      onOpenLink,
    });

    fireEvent.click(screen.getByRole('link', { name: 'external' }));
    fireEvent.click(screen.getByText('external'));
    expect(onOpenLink).not.toHaveBeenCalled();
  });
});
