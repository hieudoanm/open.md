'use client';

import { useEffect, useState } from 'react';
import { renderMarkdown } from '@/lib/editors/md/markdown';

export interface UseMarkdownRenderReturn {
  html: string;
  isRendering: boolean;
}

export const useMarkdownRender = (content: string): UseMarkdownRenderReturn => {
  const [rendered, setRendered] = useState({ content: '', html: '' });

  useEffect(() => {
    let cancelled = false;

    renderMarkdown(content).then(
      (html) => {
        if (cancelled) return;
        setRendered({ content, html });
      },
      (error: unknown) => {
        if (cancelled) return;
        console.warn('[Markdown] failed to render content', error);
        setRendered({ content, html: '' });
      }
    );

    return () => {
      cancelled = true;
    };
  }, [content]);

  return { html: rendered.html, isRendering: rendered.content !== content };
};
