import { act, renderHook } from '@testing-library/react';
import { renderMarkdown } from '@/lib/editors/md/markdown';
import { useMarkdownRender } from '@/hooks/editors/md/useMarkdownRender';
import { vi, type Mock } from 'vitest';

vi.mock('@/lib/editors/md/markdown', () => ({
  renderMarkdown: vi.fn(),
}));

const mockRender = renderMarkdown as Mock;

describe('useMarkdownRender', () => {
  beforeEach(() => {
    mockRender.mockReset();
  });

  it('renders content and reports the busy state', async () => {
    let resolve!: (value: string) => void;
    mockRender.mockImplementationOnce(
      () => new Promise<string>((res) => (resolve = res))
    );

    const { result } = renderHook(() => useMarkdownRender('# hi'));
    expect(result.current.isRendering).toBe(true);

    await act(async () => {
      resolve('<h1>hi</h1>');
    });
    expect(result.current.html).toBe('<h1>hi</h1>');
    expect(result.current.isRendering).toBe(false);
  });

  it('ignores stale renders after the content changes', async () => {
    let resolve!: (value: string) => void;
    mockRender
      .mockImplementationOnce(
        () => new Promise<string>((res) => (resolve = res))
      )
      .mockImplementationOnce(() => Promise.resolve('<b>two</b>'));

    const { result, rerender } = renderHook(
      ({ content }) => useMarkdownRender(content),
      { initialProps: { content: 'one' } }
    );

    rerender({ content: 'two' });
    expect(result.current.html).toBe('');

    await act(async () => {
      resolve('<b>one</b>');
    });
    expect(result.current.html).toBe('<b>two</b>');
    expect(result.current.isRendering).toBe(false);
  });

  it('clears the preview and busy state when rendering fails', async () => {
    const error = new Error('render failed');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mockRender.mockRejectedValueOnce(error);

    const { result } = renderHook(() => useMarkdownRender('# broken'));

    await act(async () => Promise.resolve());
    expect(result.current.html).toBe('');
    expect(result.current.isRendering).toBe(false);
    expect(warn).toHaveBeenCalledWith(
      '[Markdown] failed to render content',
      error
    );
  });
});
