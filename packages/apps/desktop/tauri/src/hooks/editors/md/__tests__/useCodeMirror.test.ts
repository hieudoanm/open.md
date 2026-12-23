import { act, renderHook } from '@testing-library/react';
import { useCodeMirror } from '@/hooks/editors/md/useCodeMirror';
import { vi } from 'vitest';

type Listener = (update: { state: unknown; docChanged: boolean }) => void;

class FakeDoc {
  constructor(private value: string) {}
  get length(): number {
    return this.value.length;
  }
  toString(): string {
    return this.value;
  }
  set(value: string): void {
    this.value = value;
  }
}

vi.mock('@codemirror/state', () => ({
  EditorState: {
    allowMultipleSelections: { of: () => ({ multiple: true }) },
    create: ({ doc, extensions }: { doc: string; extensions: unknown[] }) => ({
      doc: new FakeDoc(doc),
      extensions,
      selection: { main: { from: 0, to: 0 } },
    }),
  },
}));

vi.mock('@codemirror/view', () => {
  class FakeEditorView {
    static lineWrapping = { lineWrapping: true };
    static updateListener = { of: (listener: Listener) => listener };

    dom: HTMLDivElement;
    scrollDOM: HTMLDivElement;
    state: {
      doc: FakeDoc;
      selection: { main: { from: number; to: number } };
    };
    private listeners: Listener[];

    constructor({
      state,
      parent,
    }: {
      state: {
        doc: FakeDoc;
        extensions: unknown[];
        selection: { main: { from: number; to: number } };
      };
      parent: HTMLDivElement;
    }) {
      this.state = state;
      this.listeners = state.extensions.filter(
        (extension): extension is Listener => typeof extension === 'function'
      );
      this.dom = document.createElement('div');
      this.scrollDOM = this.dom;
      parent.appendChild(this.dom);
    }

    dispatch(spec: {
      changes?: { from: number; to?: number; insert?: string };
      selection?: { anchor: number; head: number };
    }): void {
      let docChanged = false;
      if (spec.changes) {
        const { from, to = from, insert = '' } = spec.changes;
        const current = this.state.doc.toString();
        this.state.doc.set(current.slice(0, from) + insert + current.slice(to));
        docChanged = true;
      }
      if (spec.selection) {
        this.state.selection.main = {
          from: spec.selection.anchor,
          to: spec.selection.head,
        };
      }
      for (const listener of this.listeners) {
        listener({ state: this.state, docChanged });
      }
    }

    focus(): void {}
    destroy(): void {
      this.dom.remove();
    }
  }

  const extension = () => ({});
  return {
    EditorView: FakeEditorView,
    crosshairCursor: extension,
    drawSelection: extension,
    dropCursor: extension,
    highlightActiveLine: extension,
    highlightActiveLineGutter: extension,
    keymap: { of: () => ({}) },
    lineNumbers: extension,
    rectangularSelection: extension,
  };
});

vi.mock('@codemirror/commands', () => ({
  defaultKeymap: [],
  history: () => ({}),
  historyKeymap: [],
}));
vi.mock('@codemirror/lang-markdown', () => ({ markdown: () => ({}) }));
vi.mock('@codemirror/language', () => ({
  bracketMatching: () => ({}),
  foldGutter: () => ({}),
  foldKeymap: [],
  indentOnInput: () => ({}),
}));
vi.mock('@codemirror/search', () => ({
  highlightSelectionMatches: () => ({}),
  searchKeymap: [],
}));
vi.mock('@codemirror/theme-one-dark', () => ({ oneDark: {} }));

const host = (): HTMLDivElement => {
  const element = document.createElement('div');
  document.body.appendChild(element);
  return element;
};

describe('useCodeMirror', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('creates a view, edits the doc and focuses', () => {
    const container = host();
    const onChange = vi.fn();
    const onSelectionChange = vi.fn();

    const { result } = renderHook(() =>
      useCodeMirror({
        container,
        initialDoc: 'hello',
        onChange,
        onSelectionChange,
      })
    );

    expect(result.current.view).not.toBeNull();
    expect(result.current.getDoc()).toBe('hello');

    act(() => {
      result.current.setDoc('world');
    });
    expect(result.current.getDoc()).toBe('world');
    expect(onChange).not.toHaveBeenCalled();

    act(() => {
      result.current.view?.dispatch({
        changes: { from: 0, insert: 'user ' },
      });
    });
    expect(onChange).toHaveBeenCalledWith('user world');

    act(() => {
      result.current.focus();
    });
  });

  it('leaves the doc unchanged when setting identical content', () => {
    const container = host();
    const onChange = vi.fn();
    const { result } = renderHook(() =>
      useCodeMirror({ container, initialDoc: 'same', onChange })
    );

    act(() => {
      result.current.setDoc('same');
    });
    expect(onChange).not.toHaveBeenCalled();
    expect(result.current.getDoc()).toBe('same');
  });

  it('no-ops when there is no container', () => {
    const { result } = renderHook(() => useCodeMirror({ container: null }));

    expect(result.current.view).toBeNull();
    expect(result.current.getDoc()).toBe('');
    act(() => {
      result.current.setDoc('x');
    });
    expect(result.current.getDoc()).toBe('');
  });

  it('reports selection changes without a document change', () => {
    const container = host();
    const onChange = vi.fn();
    const onSelectionChange = vi.fn();

    const { result } = renderHook(() =>
      useCodeMirror({
        container,
        initialDoc: 'hello',
        onChange,
        onSelectionChange,
      })
    );

    act(() => {
      result.current.view?.dispatch({
        selection: { anchor: 0, head: 3 },
      });
    });

    expect(onChange).not.toHaveBeenCalled();
    expect(onSelectionChange).toHaveBeenCalledWith(0, 3);
  });

  it('destroys the view when the container goes away', () => {
    const first = host();
    const { result, rerender } = renderHook(
      ({ container }) => useCodeMirror({ container }),
      { initialProps: { container: first as HTMLDivElement | null } }
    );
    expect(result.current.view).not.toBeNull();

    rerender({ container: null });
    expect(result.current.view).toBeNull();
  });
});
