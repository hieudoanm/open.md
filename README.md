# OpenMD

[![CI](https://github.com/hieudoanm/open.md/actions/workflows/ci.yaml/badge.svg?branch=master)](https://github.com/hieudoanm/open.md/actions/workflows/ci.yaml?branch=master)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Topics: `static-site-generator`, `markdown`, `rust`, `documentation`, `cli`

> Write Markdown. Run one command. Get a website — and a map of how it links
> together.

`open-md` is a static site generator for documentation, inspired by
[docsify](https://docsify.js.org) and the Go `pagify` tool it replaces. Point it
at a folder of Markdown and it produces a complete static site: clean URLs,
file-tree navigation, search-free reading, light/dark themes, and a generated
**graph page** showing how every page links to every other.

```bash
open-md build ./docs
```

No configuration, no Node.js, no runtime dependencies — one Rust binary.

![OpenMD — write Markdown, get a website](assets/branding/png/og.png)

**Live demo:** <https://hieudoanm.github.io/open.md/>

![OpenMD demo](assets/demo/gif/demo.gif)

## Table of Contents

- [OpenMD](#openmd)
  - [Table of Contents](#table-of-contents)
  - [Features](#features)
  - [OpenMD vs docsify](#openmd-vs-docsify)
  - [Get Started](#get-started)
  - [Commands](#commands)
  - [Zero configuration](#zero-configuration)
  - [Frontmatter](#frontmatter)
  - [Markdown features](#markdown-features)
  - [The graph page](#the-graph-page)
  - [Documentation](#documentation)
  - [Theming](#theming)
  - [Output](#output)
  - [Development](#development)
  - [Layout](#layout)
    - [MCP server](#mcp-server)
  - [License](#license)

## Features

- **Zero configuration** — the directory layout is the config; `index.md` files
  become landing pages, folders become nav groups.
- **Clean URLs** — every page publishes at `/section/page/` (`index.html`
  inside), so `dist/` works on any static host with no rewrite rules.
- **File-tree navigation** — sidebar generated from the content tree;
  frontmatter `order`/`label`/`draft` control sorting and visibility.
- **GitHub-flavoured Markdown** — tables, task lists, footnotes, strikethrough,
  `{#heading-ids}`, GitHub alerts, and internal `.md` links rewritten to clean
  URLs at build time.
- **Eight built-in themes** — light/dark plus six palettes, all embedded in the
  binary; a toggle persists in `localStorage` and respects
  `prefers-color-scheme`.
- **Graph page** — every build writes an interactive `graph.html` mapping how
  pages link to each other; `open-md graph` exports HTML/JSON/DOT.
- **`basePath` support** — deploy under any sub-path (e.g. GitHub Pages project
  sites) with one frontmatter field.
- **Wikipedia import** — `open-md wiki convert`/`info` turn articles into
  Markdown; `scripts/examples.sh` crawls whole link graphs.
- **PDF → Markdown** — `open-md grobid` converts PDF articles via GROBID into
  Markdown with citation metadata, indexes them into a searchable corpus, and
  serves the corpus to AI agents over MCP. The Tauri app
  (`packages/apps/cross/tauri`) is a focused Markdown notes vault with
  wiki-style links and a D3 graph.
- **MCP server** — `open-md-mcp` exposes build/inspect tools to AI agents.

See the full list in [features](packages/landing/docs/guide/features.md).

## OpenMD vs docsify

`open-md` is inspired by [docsify](https://docsify.js.org) but takes the
opposite approach: docsify renders Markdown **in the browser at runtime** (one
`index.html` + JS), while `open-md` compiles to **static HTML ahead of time** —
faster pages, works without JavaScript, cacheable, and deployable to literally
any static host.

|                 | docsify           | OpenMD                  |
| --------------- | ----------------- | ----------------------- |
| Output          | runtime JS render | static HTML files       |
| Requires JS     | yes               | no (progressive)        |
| Build step      | none              | `open-md build`         |
| Config          | `window.$docsify` | directory + frontmatter |
| Search          | plugin            | —                       |
| Page-link graph | —                 | built-in `graph.html`   |
| Language        | JavaScript        | Rust (one binary)       |

## Get Started

```bash
cargo install --path .
# or
cargo build --release && cp target/release/open-md ~/.local/bin/
```

## Commands

| Command                      | What it does                                                  |
| ---------------------------- | ------------------------------------------------------------- |
| `open-md init [dir]`         | Scaffold `dir/docs` with example pages                        |
| `open-md build [content]`    | Build the site into `./dist`                                  |
| `open-md serve [content]`    | Build, then serve on localhost                                |
| `open-md graph [content]`    | Write the link graph standalone (`graph.html`/`.json`/`.dot`) |
| `open-md format <file>`      | Format a Markdown file (`-` = stdin → stdout)                 |
| `open-md wiki convert <url>` | Convert a Wikipedia article to Markdown                       |
| `open-md wiki info <url>`    | Show article metadata                                         |
| `open-md landing …`          | Build a single-file landing page from `landing.yaml`          |
| `open-md grobid …`           | PDF → Markdown via GROBID + corpus search/stats/graph/MCP     |

```bash
open-md init my-site
open-md build my-site/docs --output my-site/dist
open-md serve my-site/docs --port 8080
open-md graph my-site/docs            # graph.html + graph.json + graph.dot

# Wikipedia → Markdown
open-md wiki convert "https://en.wikipedia.org/wiki/Rust_(programming_language)"
open-md wiki convert "https://fr.wikipedia.org/wiki/Caf%C3%A9" -o cafe.md
open-md wiki convert "https://en.wikipedia.org/wiki/Rust_(programming_language)" --format json
open-md wiki convert "https://en.wikipedia.org/wiki/Rust_(programming_language)" --include-references
open-md wiki info "https://en.wikipedia.org/wiki/Rust_(programming_language)"

# PDFs → Markdown (needs a GROBID backend: Docker or grobid-service)
open-md grobid                      # convert ./pdf → ./tei + ./md + corpus
open-md grobid search "stroke"      # search the corpus index
open-md grobid stats                # corpus statistics
open-md grobid graph                # citation-graph dashboard (.grobid/index.html)
```

## Zero configuration

The directory layout is the whole configuration:

```text
docs/
├── index.md              → /
├── getting-started.md    → /getting-started/
└── guide/
    ├── index.md          → /guide/
    └── installation.md   → /guide/installation/
```

`index.md`/`README.md` become directory landing pages, every other `.md`/
`.markdown` file a page, and all non-Markdown files are copied through as
assets. A content directory with no `index.md` still gets a generated landing
page listing the navigation.

## Frontmatter

All fields optional; the title falls back to the first `#` heading, then the
file name.

```yaml
---
title: Getting Started
description: Learn the basics.
order: 1
label: Start here
draft: false
---
```

The index page additionally accepts site-wide fields: `language`, `basePath`,
`theme` (`light` or `dark`), `footer`. The same fields can live in
`open-md.yaml` instead.

## Markdown features

GitHub-flavoured Markdown via `pulldown-cmark`: tables, task lists,
strikethrough, footnotes, raw HTML, automatic heading ids, `{#custom-id}`
heading attributes, and GitHub alerts:

```markdown
> [!NOTE] Rendered as a styled callout.
```

Links between Markdown files (`[x](../other.md)`, `[x](dir/)`,
`[x](/abs/path.md)`) are rewritten to the clean trailing-slash URLs the site
publishes at. Broken links are left untouched so they stay visible.

## The graph page

Every build writes `graph.html` at the site root (linked from the header): an
interactive force-directed map of page-to-page links, with node details and
dark/light theming. `open-md graph` writes the same data standalone in HTML,
JSON or Graphviz DOT.

## Documentation

The full docs live in [`packages/landing/docs/`](packages/landing/docs/) and are
deployed to GitHub Pages:

- [Features](packages/landing/docs/guide/features.md) ·
  [Getting started](packages/landing/docs/guide/getting-started.md) ·
  [Commands](packages/landing/docs/guide/commands.md) ·
  [Configuration](packages/landing/docs/guide/configuration.md)
- [Markdown](packages/landing/docs/content/markdown.md) ·
  [Theming](packages/landing/docs/content/theming.md) ·
  [Graph](packages/landing/docs/content/graph.md) ·
  [Wikipedia](packages/landing/docs/content/wiki.md)
- [Editor extensions](packages/landing/docs/project/extensions.md) ·
  [MCP server](packages/landing/docs/project/mcp.md) ·
  [Scripts](packages/landing/docs/project/scripts.md) ·
  [Deploy](packages/landing/docs/project/deploy.md) ·
  [Architecture](packages/landing/docs/project/architecture.md)

## Theming

Markdown typography and its palettes come from
[`md.css`](https://github.com/hieudoanm/open.md/tree/main/packages/libs/md.scss)
— the Sass module migrated into this repo at `packages/libs/md.scss` (light
default, `md-dark`, plus six colour themes), with the compiled stylesheet
embedded in the binary. The site chrome has its own light/dark tokens. The theme
toggle persists in `localStorage` and respects `prefers-color-scheme`.

## Output

```text
dist/
├── index.html
├── guide/installation/index.html
├── graph.html
├── robots.txt        # generated site metadata (content file wins)
├── sitemap.xml       # generated; absolute URLs when `url` is set
├── humans.txt        # generated
├── favicon.ico       # generated from the embedded PNG mark
├── site.webmanifest  # PWA/install metadata
├── llms.txt / ai.txt # LLM-friendly index + crawler policy
└── .well-known/      # security.txt, assetlinks, apple-app-site-assoc
└── assets/           # md.css, styles.css, script.js, favicon.svg
```

Deploy `dist/` to any static host — GitHub Pages, Cloudflare Pages, Netlify,
Vercel, or a plain web server.

## Development

```bash
cargo build            # debug binary
cargo test             # unit tests
cargo clippy           # lints
cargo fmt              # formatting
```

## Layout

A Cargo workspace: two binaries plus nine library crates.

```text
crates/
├── open-md-cli/        # open-md binary: CLI, build, serve, init, wiki
├── open-md-mcp/        # open-md-mcp binary: MCP server over stdio
├── open-md-build/      # build pipeline: discover → render → write → graph
├── open-md-site/       # discovery, page model, URLs, nav, link resolution,
│                      #   frontmatter, open-md.yaml config (no deps)
├── open-md-markdown/   # Markdown → HTML: outlines, alerts, link rewriting
├── open-md-theme/      # embedded md.css + site chrome + page template
├── open-md-graph/      # page-link graph extraction and rendering
├── open-md-wiki/       # Wikipedia → Markdown: REST client, extractor,
│                      #   converter, normalizer
├── open-md-grobid/     # academic PDF corpus → TEI/Markdown pipeline
├── open-md-landing/    # OG image / landing asset generation
└── open-md-wasm/       # WebAssembly bindings (@open-md/wasm) for the editor extensions
```

Editor extensions live under `packages/extensions/editors/` — VS Code
(`open-md-vscode`, powered by `@open-md/wasm`), Zed (`open-md-zed`) and a
JetBrains plugin (`open-md-jetbrains`, wraps the `open-md` CLI). Prebuilt
artifacts ship with every release; see
[Editor extensions](packages/landing/docs/project/extensions.md).

The root `Cargo.toml` is a virtual workspace; `open-md-cli` ships the `open-md`
binary and `open-md-mcp` the `open-md-mcp` binary, both via `[[bin]]`.

Dependency direction: `open-md-cli`/`open-md-mcp` → `open-md-build`/
`open-md-theme`/`open-md-graph` → `open-md-markdown` → `open-md-site`.

### MCP server

`open-md-mcp` speaks the Model Context Protocol on stdio. Point an MCP client at
the binary to let it build sites and inspect content:

```json
{
  "mcpServers": {
    "open-md": {
      "command": "open-md-mcp"
    }
  }
}
```

Tools: `open_md_build` (build a site), `open_md_list_pages`,
`open_md_render_markdown`, `open_md_site_graph`, `open_md_site_config`.

`open-md-mcp --http 127.0.0.1:8080` also accepts `--http <addr>` (and
`--token <token>`, or the `MCP_AUTH_TOKEN` environment variable) to serve the
same MCP surface over streamable HTTP at `http://<addr>/mcp` — the transport
used by ChatGPT connectors and remote Claude clients. When a token is
configured, every request must carry `Authorization: Bearer <token>`.

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for the contribution workflow and
conventions.

## License

This project is licensed under the [MIT License](LICENSE).
