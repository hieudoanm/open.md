# open-md — editor extensions

Editor integrations for [open-md](https://github.com/hieudoanm/open.md) —
Markdown editing and static-site preview powered by the `open-md` toolchain.

| Editor    | Directory    | Stack           | How it works                                                          |
| --------- | ------------ | --------------- | --------------------------------------------------------------------- |
| VS Code   | `vscode/`    | TypeScript+wasm | Markdown support + `open-md-wasm` preview (`@open.md/open-md-vscode`) |
| Zed       | `zed/`       | Rust → wasm     | Language recognition for Markdown/open-md workflows (`open-md-zed`)   |
| JetBrains | `jetbrains/` | —               | Placeholder — not implemented yet                                     |

## Build

```bash
# VS Code — first build compiles crates/open-md-wasm via wasm-pack
pnpm --filter @open.md/open-md-vscode build
pnpm --filter @open.md/open-md-vscode package        # → build/extension-vscode-open-md.vsix

# Zed
make -C packages/extensions/editors/zed package
```

Per-extension READMEs and `AGENTS.md` files document commands, packaging, and
conventions in detail.
