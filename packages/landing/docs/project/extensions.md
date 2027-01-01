---
title: Editor extensions
order: 7
---

# Editor extensions

`open-md` ships editor integrations alongside the CLI — Markdown preview,
linting, table of contents, and site commands inside VS Code, Zed, and JetBrains
IDEs. All of them are powered by the same Rust crates as the CLI: the VS Code
extension uses the `@open.md/wasm` WebAssembly build of `open-md-markdown`, the
JetBrains plugin shells out to the `open-md` binary, and the Zed extension is a
small Rust/WASM language extension.

Prebuilt artifacts are attached to every
[GitHub release](https://github.com/hieudoanm/open.md/releases/latest) — see
[Downloads](/downloads/).

## VS Code — `@open.md/open-md-vscode`

One extension replaces the usual Markdown stack (docs-markdown,
markdown-all-in-one, markdownlint, wordcount):

- Live Markdown preview rendered by `@open.md/wasm` with the `md.css` theme
- Insertable table of contents from the rendered outline
- Editing toggles (bold, italic, strikethrough, inline code, heading cycle,
  lists)
- Lint diagnostics (`MD###` rules from `open-md-markdown::lint`)
- Status-bar word count
- `open-md build|graph|serve` commands via the workspace `open-md` CLI

Install the `.vsix` from the
[latest release](https://github.com/hieudoanm/open.md/releases/latest) with
`code --install-extension extension-vscode-open-md.vsix`, or build it from
source:

```bash
pnpm --filter @open.md/open-md-vscode package   # → build/extension-vscode-open-md.vsix
```

## Zed — `open-md-zed`

Language recognition and Markdown workflow support for Zed, distributed as a
source tarball (`extension-zed-open-md.tar.gz`). Install via Zed's extension
viewer or `zed: install extension` from the downloaded archive.

```bash
make -C packages/extensions/editors/zed package
# → download/extension-zed-open-md.tar.gz
```

## JetBrains — `open-md-jetbrains`

IntelliJ Platform plugin (`io.github.hieudoanm.openmd.idea`) for IntelliJ IDEA
and the other JetBrains IDEs. Wraps the `open-md` CLI — build/graph/serve
actions, configurable content/output directories and CLI path under **Settings →
Tools → open-md**.

```bash
cd packages/extensions/editors/jetbrains
./gradlew buildPlugin test koverVerify   # → build/distributions/*.zip
```

## Workspace layout

```text
crates/open-md-wasm/                    # #[wasm_bindgen] exports over open-md-markdown
packages/extensions/editors/
├── vscode/    # @open.md/open-md-vscode — TypeScript + @open.md/wasm
├── zed/       # open-md-zed — Rust → wasm32-wasip2
└── jetbrains/ # open-md-jetbrains — Kotlin / IntelliJ Platform
```

Each extension has its own `AGENTS.md` and README with build, packaging, and
convention details. CI builds and tests all three on every push and attaches the
artifacts to the rolling `latest` release.
