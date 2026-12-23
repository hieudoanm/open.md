import type { Note } from '@/lib/editors/md/types';
import { seedNotes } from '@/data/editors/md/seed';

export const STORAGE_KEY = 'open-md.desktop.vault.v1';

export interface VaultSnapshot {
  notes: Note[];
  path: string | null;
}

declare global {
  interface Window {
    __TAURI__?: {
      core?: {
        invoke: (command: string, args?: unknown) => Promise<unknown>;
      };
    };
  }
}

const isBrowser = (): boolean => typeof window !== 'undefined';

const tauriInvoke = <T>(command: string, args?: unknown): Promise<T> =>
  window.__TAURI__!.core!.invoke(command, args) as Promise<T>;

const hasTauriVault = (): boolean =>
  isBrowser() && Boolean(window.__TAURI__?.core?.invoke);

const isNote = (item: unknown): item is Note => {
  if (typeof item !== 'object' || item === null) return false;
  const note = item as Note;
  return (
    typeof note.id === 'string' &&
    typeof note.title === 'string' &&
    typeof note.content === 'string' &&
    typeof note.createdAt === 'number' &&
    typeof note.updatedAt === 'number'
  );
};

const readBrowserNotes = (): Note[] => {
  if (!isBrowser()) return seedNotes();

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedNotes();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return seedNotes();
    const notes = parsed.filter(isNote);
    return notes.length > 0 ? notes : seedNotes();
  } catch (error) {
    console.warn('[Vault] failed to load notes, using seed vault', error);
    return seedNotes();
  }
};

const writeBrowserNotes = (notes: Note[]): void => {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  } catch (error) {
    console.warn('[Vault] failed to save notes', error);
  }
};

export const loadVault = async (): Promise<VaultSnapshot> => {
  if (hasTauriVault()) {
    try {
      return await tauriInvoke<VaultSnapshot>('load_vault');
    } catch (error) {
      console.warn('[Vault] falling back to browser storage', error);
    }
  }

  return { notes: readBrowserNotes(), path: null };
};

export const saveVaultNote = async (note: Note): Promise<void> => {
  if (hasTauriVault()) {
    await tauriInvoke('save_vault_note', {
      id: note.id,
      content: note.content,
    });
    return;
  }

  const notes = readBrowserNotes();
  const index = notes.findIndex((item) => item.id === note.id);
  if (index === -1) notes.unshift(note);
  else notes[index] = note;
  writeBrowserNotes(notes);
};

export const deleteVaultNote = async (id: string): Promise<void> => {
  if (hasTauriVault()) {
    await tauriInvoke('delete_vault_note', { id });
    return;
  }

  writeBrowserNotes(readBrowserNotes().filter((note) => note.id !== id));
};
