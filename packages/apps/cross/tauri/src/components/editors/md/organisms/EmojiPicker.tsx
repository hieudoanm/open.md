'use client';

import type { FC } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { TbSearch, TbX } from 'react-icons/tb';
import { emojis } from '@/data/editors/md/emojis';

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
  onClose: () => void;
}

interface EmojiEntry {
  name: string;
  value: string;
}

const unicodeEmojis: EmojiEntry[] = Object.entries(emojis)
  .filter(([, value]) => !value.startsWith('http'))
  .map(([name, value]) => ({ name, value }));

export const EmojiPicker: FC<EmojiPickerProps> = ({ onSelect, onClose }) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return unicodeEmojis;
    return unicodeEmojis.filter(({ name }) =>
      name.toLowerCase().includes(normalized)
    );
  }, [query]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}>
      <div
        className="card bg-base-100 flex h-[82vh] w-full max-w-3xl flex-col shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Emoji picker"
        onClick={(event) => event.stopPropagation()}>
        <div className="border-base-content/10 flex items-center justify-between border-b p-3">
          <div>
            <h2 className="text-lg">Emoji picker</h2>
            <p className="text-base-content/50 text-xs">
              {filtered.length} of {unicodeEmojis.length} emojis
            </p>
          </div>
          <button
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close emoji picker">
            <TbX size={16} />
          </button>
        </div>

        <div className="border-base-content/10 border-b p-3">
          <label className="input input-bordered flex items-center gap-2">
            <TbSearch size={16} className="text-base-content/40" />
            <input
              type="search"
              className="grow"
              placeholder="Search emoji…"
              aria-label="Search emojis"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              autoFocus
            />
          </label>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {filtered.length === 0 ? (
            <p className="text-base-content/40 py-12 text-center text-sm">
              No emojis found.
            </p>
          ) : (
            <div
              className="grid gap-1"
              style={{
                gridTemplateColumns: 'repeat(auto-fill, minmax(52px, 1fr))',
              }}>
              {filtered.map(({ name, value }) => (
                <button
                  key={name}
                  type="button"
                  title={`:${name}:`}
                  aria-label={`Insert ${name} emoji`}
                  className="hover:bg-base-content/10 focus:bg-base-content/10 rounded-lg p-2 text-2xl leading-none transition-colors"
                  onClick={() => onSelect(value)}>
                  {value}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
