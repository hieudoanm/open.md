import {
  STORAGE_KEY,
  deleteVaultNote,
  loadVault,
  saveVaultNote,
} from '@/lib/editors/md/storage';
import { seedNotes } from '@/data/editors/md/seed';
import type { Note } from '@/lib/editors/md/types';
import { vi } from 'vitest';

const customNote: Note = {
  id: 'custom',
  title: 'Custom',
  content: '# Custom\n\nSeeded from the test.',
  createdAt: 42,
  updatedAt: 43,
};

describe('browser vault storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete window.__TAURI__;
  });

  it('returns seed notes when nothing is stored', async () => {
    const snapshot = await loadVault();
    expect(snapshot.path).toBeNull();
    expect(snapshot.notes).toEqual(seedNotes());
  });

  it('round-trips saved notes through localStorage', async () => {
    await saveVaultNote(customNote);
    const snapshot = await loadVault();
    expect(snapshot.notes[0]).toEqual(customNote);
    expect(snapshot.notes.length).toBe(seedNotes().length + 1);
  });

  it('updates an existing note and deletes notes', async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([customNote]));
    const updated = { ...customNote, content: 'updated' };
    await saveVaultNote(updated);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY)!)).toEqual([
      updated,
    ]);

    await deleteVaultNote(customNote.id);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBe('[]');
  });

  it.each(['not-json{', '[]', JSON.stringify([{ nope: true }])])(
    'falls back to the seed vault for invalid payload %s',
    async (payload) => {
      window.localStorage.setItem(STORAGE_KEY, payload);
      expect((await loadVault()).notes).toEqual(seedNotes());
    }
  );

  it('filters invalid entries out of valid stored payloads', async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([{ nope: true }, customNote])
    );
    expect((await loadVault()).notes).toEqual([customNote]);
  });

  it('warns when saving fails without throwing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('quota');
      });
    await saveVaultNote(customNote);
    expect(warn).toHaveBeenCalledWith(
      '[Vault] failed to save notes',
      expect.any(Error)
    );
    setItem.mockRestore();
    warn.mockRestore();
  });
});

describe('Tauri vault storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete window.__TAURI__;
  });

  it('loads, saves, and deletes through invoke when available', async () => {
    const invoke = vi.fn().mockResolvedValue({
      notes: [customNote],
      path: '/vault',
    });
    window.__TAURI__ = { core: { invoke } };

    expect(await loadVault()).toEqual({ notes: [customNote], path: '/vault' });
    expect(invoke).toHaveBeenCalledWith('load_vault', undefined);

    await saveVaultNote(customNote);
    expect(invoke).toHaveBeenCalledWith('save_vault_note', {
      id: customNote.id,
      content: customNote.content,
    });

    await deleteVaultNote(customNote.id);
    expect(invoke).toHaveBeenCalledWith('delete_vault_note', {
      id: customNote.id,
    });
  });

  it('falls back to browser storage when the Tauri load fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    window.__TAURI__ = {
      core: { invoke: vi.fn().mockRejectedValue(new Error('backend down')) },
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([customNote]));

    expect((await loadVault()).notes).toEqual([customNote]);
    expect(warn).toHaveBeenCalledWith(
      '[Vault] falling back to browser storage',
      expect.any(Error)
    );
    warn.mockRestore();
  });
});
