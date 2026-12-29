'use client';

import type { FC, MouseEvent, RefObject } from 'react';
import 'github-markdown-css/github-markdown-light.css';
import { TbLoader2 } from 'react-icons/tb';
import { wikiTargetFromHref } from '@/lib/editors/md/wikilinks';

interface MarkdownPreviewerProps {
  html: string;
  isRendering: boolean;
  previewRef: RefObject<HTMLDivElement | null>;
  visible: boolean;
  onOpenLink: (target: string) => void;
}

export const MarkdownPreviewer: FC<MarkdownPreviewerProps> = ({
  html,
  isRendering,
  previewRef,
  visible,
  onOpenLink,
}) => {
  const handleClick = (event: MouseEvent<HTMLDivElement>): void => {
    const anchor = (event.target as HTMLElement).closest('a');
    if (!(anchor instanceof HTMLAnchorElement)) return;

    const target = wikiTargetFromHref(anchor.getAttribute('href') ?? '');
    if (!target) return;

    event.preventDefault();
    onOpenLink(target);
  };

  return (
    <div
      ref={previewRef}
      className={`markdown-body h-full min-h-0 overflow-y-auto bg-transparent ${
        visible ? '' : 'hidden'
      }`}
      aria-label="Markdown preview"
      onClick={handleClick}>
      {isRendering ? (
        <div className="text-base-content/40 flex h-full items-center justify-center gap-2">
          <TbLoader2 className="animate-spin" size={20} />
          <span className="text-sm">Rendering…</span>
        </div>
      ) : (
        <div
          className="p-6"
          dangerouslySetInnerHTML={{ __html: html }}
          data-testid="markdown-preview"
        />
      )}
    </div>
  );
};
