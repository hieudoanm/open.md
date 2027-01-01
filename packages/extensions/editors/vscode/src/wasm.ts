// Thin typed wrappers over the @open.md/wasm build — the single place that
// knows the JSON shapes returned by open-md-wasm.

import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  format_markdown,
  initSync,
  lint_markdown,
  render_markdown,
} from '@open.md/wasm';

export interface OutlineEntry {
  level: number;
  id: string;
  text: string;
}

export interface RenderResult {
  html: string;
  outline: OutlineEntry[];
  title: string | null;
  fm_title: string | null;
  edges: [string, string][];
}

export interface LintIssue {
  line: number;
  column: number;
  rule: string;
  message: string;
  severity: string;
}

const wasmPath = path.join(__dirname, 'open_md_wasm_bg.wasm');
let ready = false;

export const ensureWasm = (): void => {
  if (!ready) {
    initSync(fs.readFileSync(wasmPath));
    ready = true;
  }
};

/** Renders a Markdown document (frontmatter included) to HTML + outline. */
export const render = (source: string, text: string): RenderResult => {
  ensureWasm();
  return JSON.parse(render_markdown(source, text)) as RenderResult;
};

/** Lints a Markdown document; returns issues sorted by position. */
export const lint = (text: string): LintIssue[] => {
  ensureWasm();
  return JSON.parse(lint_markdown(text)) as LintIssue[];
};

/** Formats a Markdown document (frontmatter preserved). */
export const formatMarkdown = (text: string): string => {
  ensureWasm();
  return format_markdown(text);
};
