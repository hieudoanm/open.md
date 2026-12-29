'use client';

import type { FC } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  TbHierarchy2,
  TbMenu2,
  TbMoodSmile,
  TbPlus,
  TbTrash,
} from 'react-icons/tb';
import { EmojiPicker } from '@/components/editors/md/organisms/EmojiPicker';
import { GraphView } from '@/components/editors/md/organisms/GraphView';
import { MarkdownPreviewer } from '@/components/editors/md/organisms/MarkdownPreviewer';
import { MarkdownSidebar } from '@/components/editors/md/organisms/MarkdownSidebar';
import { seedNotes } from '@/data/editors/md/seed';
import { useCodeMirror } from '@/hooks/editors/md/useCodeMirror';
import { useMarkdownRender } from '@/hooks/editors/md/useMarkdownRender';
import { useScrollSync } from '@/hooks/editors/md/useScrollSync';
import { formatRelativeTime } from '@/lib/editors/md/date';
import { computeStats } from '@/lib/editors/md/markdown';
import {
  deleteVaultNote,
  loadVault,
  saveVaultNote,
} from '@/lib/editors/md/storage';
import type { Note, ViewMode } from '@/lib/editors/md/types';
import {
  buildGraph,
  extractWikilinks,
  findBacklinks,
  findNoteByTarget,
  uniqueNoteId,
  wikiNoteTarget,
} from '@/lib/editors/md/wikilinks';

const SAVE_DELAY = 350;

const viewModes: Array<{ value: ViewMode; label: string }> = [
  { value: 'editor', label: 'Editor' },
  { value: 'split', label: 'Split' },
  { value: 'preview', label: 'Preview' },
];

export const MarkdownApp: FC = () => {
  const [vaultReady, setVaultReady] = useState(false);
  const [vaultPath, setVaultPath] = useState<string | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [search, setSearch] = useState('');
  const [showSidebar, setShowSidebar] = useState(false);
  const [showGraph, setShowGraph] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const [editorContainer, setEditorContainer] = useState<HTMLDivElement | null>(
    null
  );
  const editorRef = useCallback((node: HTMLDivElement | null): void => {
    setEditorContainer(node);
  }, []);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const activeIdRef = useRef(activeId);
  const notesRef = useRef(notes);
  const lastSyncedIdRef = useRef<string | null>(null);
  const saveTimerRef = useRef<number | undefined>(undefined);

  const activeNote = useMemo(
    () => notes.find((note) => note.id === activeId) ?? null,
    [notes, activeId]
  );
  const graph = useMemo(() => buildGraph(notes), [notes]);
  const stats = useMemo(
    () => computeStats(activeNote?.content ?? ''),
    [activeNote]
  );
  const outgoingLinks = useMemo(
    () =>
      activeNote
        ? Array.from(new Set(extractWikilinks(activeNote.content)))
        : [],
    [activeNote]
  );
  const backlinks = useMemo(
    () => (activeNote ? findBacklinks(notes, activeNote.id) : []),
    [notes, activeNote]
  );

  const handleDocChange = useCallback((content: string): void => {
    const id = activeIdRef.current;
    if (!id) return;
    setNotes((previous) =>
      previous.map((note) =>
        note.id === id ? { ...note, content, updatedAt: Date.now() } : note
      )
    );

    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      const note = notesRef.current.find((item) => item.id === id);
      if (!note) return;
      void saveVaultNote(note).catch((error) => {
        console.warn('[Vault] failed to save note', error);
      });
    }, SAVE_DELAY);
  }, []);

  const { view, setDoc } = useCodeMirror({
    container: editorContainer,
    initialDoc: '',
    onChange: handleDocChange,
  });

  const insertEmoji = useCallback(
    (emoji: string): void => {
      if (!view) return;
      const { from, to } = view.state.selection.main;
      view.dispatch({
        changes: { from, to, insert: emoji },
        selection: { anchor: from + emoji.length },
        scrollIntoView: true,
      });
      view.focus();
    },
    [view]
  );

  const selectEmoji = useCallback(
    (emoji: string): void => {
      insertEmoji(emoji);
      setShowEmojiPicker(false);
    },
    [insertEmoji]
  );

  useEffect(() => {
    let cancelled = false;

    loadVault()
      .then((snapshot) => {
        if (cancelled) return;
        setNotes(snapshot.notes);
        setActiveId(snapshot.notes[0]?.id ?? null);
        setVaultPath(snapshot.path);
        setVaultReady(true);
      })
      .catch((error) => {
        console.warn('[Vault] failed to load vault', error);
        if (cancelled) return;
        const seeded = seedNotes();
        setNotes(seeded);
        setActiveId(seeded[0]?.id ?? null);
        setVaultReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () => () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    },
    []
  );

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  useEffect(() => {
    document.title = activeNote
      ? `${activeNote.title} — open-md`
      : 'open-md notes';
  }, [activeNote]);

  useEffect(() => {
    if (!activeNote || !view) return;
    if (lastSyncedIdRef.current === activeNote.id) return;
    lastSyncedIdRef.current = activeNote.id;
    setDoc(activeNote.content);
  }, [activeNote, setDoc, view]);

  const editorScrollElement = view?.scrollDOM ?? null;
  useScrollSync(editorScrollElement, previewRef, viewMode === 'split');

  const selectNote = useCallback((id: string): void => {
    lastSyncedIdRef.current = null;
    setActiveId(id);
    setShowSidebar(false);
    setShowGraph(false);
  }, []);

  const createNote = useCallback((): void => {
    const now = Date.now();
    const id = uniqueNoteId('Untitled', notesRef.current);
    const suffix = id.match(/-(\d+)$/)?.[1];
    const title = suffix ? `Untitled ${suffix}` : 'Untitled';
    const note: Note = {
      id,
      title,
      content: `# ${title}\n\n`,
      createdAt: now,
      updatedAt: now,
    };
    setNotes((previous) => [note, ...previous]);
    void saveVaultNote(note).catch((error) => {
      console.warn('[Vault] failed to save note', error);
    });
    selectNote(note.id);
  }, [selectNote]);

  const openOrCreateLink = useCallback(
    (target: string): void => {
      const title = wikiNoteTarget(target);
      if (!title) return;

      const existing = findNoteByTarget(notesRef.current, title);
      if (existing) {
        selectNote(existing.id);
        return;
      }

      const now = Date.now();
      const note: Note = {
        id: uniqueNoteId(title, notesRef.current),
        title,
        content: `# ${title}\n\n`,
        createdAt: now,
        updatedAt: now,
      };
      setNotes((previous) => [note, ...previous]);
      void saveVaultNote(note).catch((error) => {
        console.warn('[Vault] failed to save note', error);
      });
      selectNote(note.id);
    },
    [selectNote]
  );

  const openGraphNode = useCallback(
    (id: string, label?: string): void => {
      const existing = notesRef.current.find((note) => note.id === id);
      if (existing) {
        selectNote(existing.id);
      } else if (label) {
        openOrCreateLink(label);
      }
    },
    [openOrCreateLink, selectNote]
  );

  const deleteNote = useCallback((): void => {
    if (!activeNote || !window.confirm(`Delete "${activeNote.title}"?`)) return;
    const remaining = notesRef.current.filter(
      (note) => note.id !== activeNote.id
    );
    setNotes(remaining);
    void deleteVaultNote(activeNote.id).catch((error) => {
      console.warn('[Vault] failed to delete note', error);
    });
    setActiveId(remaining[0]?.id ?? null);
    lastSyncedIdRef.current = null;
  }, [activeNote]);

  const { html, isRendering } = useMarkdownRender(activeNote?.content ?? '');
  const editorVisible = viewMode !== 'preview';
  const previewVisible = viewMode !== 'editor';

  if (!vaultReady) {
    return (
      <div className="bg-base-200 text-base-content/50 flex h-dvh items-center justify-center text-sm">
        Loading vault…
      </div>
    );
  }

  return (
    <div className="bg-base-100 text-base-content relative flex h-dvh min-h-0 overflow-hidden">
      <div className="hidden h-full min-h-0 lg:block">
        <MarkdownSidebar
          notes={notes}
          activeId={activeId}
          search={search}
          onSearchChange={setSearch}
          onSelect={selectNote}
          onNew={createNote}
          mobile={false}
        />
      </div>

      {showSidebar && (
        <>
          <div
            className="absolute inset-0 z-10 bg-black/50 lg:hidden"
            onClick={() => setShowSidebar(false)}
          />
          <div className="absolute inset-y-0 left-0 z-20 lg:hidden">
            <MarkdownSidebar
              notes={notes}
              activeId={activeId}
              search={search}
              onSearchChange={setSearch}
              onSelect={selectNote}
              onNew={createNote}
              onClose={() => setShowSidebar(false)}
              mobile
            />
          </div>
        </>
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="border-base-content/10 flex items-center gap-2 border-b px-3 py-2">
          <button
            className="btn btn-ghost btn-sm lg:hidden"
            onClick={() => setShowSidebar(true)}
            aria-label="Open sidebar">
            <TbMenu2 size={18} />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-semibold">
              {activeNote?.title ?? 'Empty vault'}
            </h1>
            {activeNote && (
              <p className="text-base-content/40 text-xs">
                {activeNote.updatedAt === 0
                  ? 'Bundled note'
                  : `Last edited ${formatRelativeTime(activeNote.updatedAt)}`}
              </p>
            )}
          </div>

          <div className="join hidden sm:inline-flex" aria-label="View mode">
            {viewModes.map((mode) => (
              <button
                key={mode.value}
                className={`btn btn-xs join-item ${
                  viewMode === mode.value ? 'btn-primary' : 'btn-ghost'
                }`}
                onClick={() => setViewMode(mode.value)}>
                {mode.label}
              </button>
            ))}
          </div>

          <button
            className="btn btn-ghost btn-sm tooltip tooltip-bottom"
            data-tip="Insert emoji"
            onClick={() => setShowEmojiPicker(true)}
            disabled={!activeNote}
            aria-label="Insert emoji">
            <TbMoodSmile size={17} />
          </button>
          <button
            className="btn btn-ghost btn-sm tooltip tooltip-bottom"
            data-tip="New note"
            onClick={createNote}
            aria-label="New note">
            <TbPlus size={17} />
          </button>
          <button
            className="btn btn-ghost btn-sm tooltip tooltip-bottom"
            data-tip="Delete note"
            onClick={deleteNote}
            disabled={!activeNote}
            aria-label="Delete note">
            <TbTrash size={17} />
          </button>
          <button
            className="btn btn-ghost btn-sm gap-1.5"
            onClick={() => setShowGraph(true)}
            aria-label="Open graph">
            <TbHierarchy2 size={17} />
            <span className="hidden md:inline">Graph</span>
          </button>
        </header>

        {activeNote ? (
          <div className="flex min-h-0 flex-1">
            <section className="flex min-w-0 flex-1 flex-col">
              <div className="flex min-h-0 flex-1">
                <div
                  className={`border-base-content/10 min-w-0 flex-1 border-r ${
                    editorVisible ? '' : 'hidden'
                  }`}>
                  <div
                    ref={editorRef}
                    className="h-full overflow-hidden"
                    data-testid="editor"
                  />
                </div>

                <div
                  className={`min-w-0 flex-1 ${previewVisible ? '' : 'hidden'}`}>
                  <MarkdownPreviewer
                    html={html}
                    isRendering={isRendering}
                    previewRef={previewRef}
                    visible
                    onOpenLink={openOrCreateLink}
                  />
                </div>
              </div>

              <footer className="border-base-content/10 text-base-content/50 flex items-center justify-between border-t px-3 py-1.5 text-xs">
                <span>
                  {stats.words} words · {stats.characters} characters
                </span>
                <span>
                  {graph.links.length} links · {graph.dangling} unresolved
                </span>
              </footer>
            </section>

            <aside className="border-base-content/10 hidden w-64 shrink-0 overflow-y-auto border-l p-3 xl:block">
              <section>
                <h2 className="text-base-content/40 mb-2 text-xs font-semibold tracking-wide uppercase">
                  Outgoing links
                </h2>
                {outgoingLinks.length === 0 ? (
                  <p className="text-base-content/40 text-sm">No links yet.</p>
                ) : (
                  <ul className="space-y-1">
                    {outgoingLinks.map((target) => {
                      const linked = findNoteByTarget(notes, target);
                      return (
                        <li key={target}>
                          <button
                            className={`hover:bg-base-content/10 w-full truncate rounded-md px-2 py-1 text-left text-sm ${
                              linked ? 'text-primary' : 'text-base-content/45'
                            }`}
                            onClick={() => openOrCreateLink(target)}>
                            {target}
                            {!linked && (
                              <span className="ml-1 text-xs">(create)</span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <section className="mt-6">
                <h2 className="text-base-content/40 mb-2 text-xs font-semibold tracking-wide uppercase">
                  Backlinks
                </h2>
                {backlinks.length === 0 ? (
                  <p className="text-base-content/40 text-sm">No backlinks.</p>
                ) : (
                  <ul className="space-y-1">
                    {backlinks.map((note) => (
                      <li key={note.id}>
                        <button
                          className="text-primary hover:bg-base-content/10 w-full truncate rounded-md px-2 py-1 text-left text-sm"
                          onClick={() => selectNote(note.id)}>
                          {note.title}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {vaultPath && (
                <p className="text-base-content/35 mt-8 text-xs break-all">
                  {vaultPath}
                </p>
              )}
            </aside>
          </div>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4">
            <h2 className="text-xl">Empty vault</h2>
            <p className="text-base-content/60 max-w-sm text-center text-sm">
              Create a note, then connect notes with wiki-style links such as{' '}
              <code>[[System Design]]</code>.
            </p>
            <button className="btn btn-primary btn-sm" onClick={createNote}>
              <TbPlus size={16} />
              New note
            </button>
          </div>
        )}
      </main>

      {showEmojiPicker && (
        <EmojiPicker
          onSelect={selectEmoji}
          onClose={() => setShowEmojiPicker(false)}
        />
      )}

      {showGraph && (
        <GraphView
          notes={notes}
          onOpenNote={openGraphNode}
          onClose={() => setShowGraph(false)}
        />
      )}
    </div>
  );
};
