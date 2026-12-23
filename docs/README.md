# OpenMD — Product Specification

Product strategy · Functional requirements · Architecture · Data model ·
Delivery roadmap

> This document is the product-strategy source. The normative implementation set
> is [`00`–`12`](#normative-documents). Where this document and the numbered
> documents disagree on implementation detail, the numbered documents govern.
> Per-topic engineering docs live in `packages/landing/docs/`.

## Normative documents

| #   | Document                                                 | Governs                                           |
| --- | -------------------------------------------------------- | ------------------------------------------------- |
| 00  | [`00-overview.md`](00-overview.md)                       | Product vision and scope                          |
| 01  | [`01-requirements.md`](01-requirements.md)               | Functional/non-functional requirements            |
| 02  | [`02-features.md`](02-features.md)                       | User-visible behaviour                            |
| 03  | [`03-user-stories.md`](03-user-stories.md)               | User goals and acceptance scenarios               |
| 04  | [`04-architecture.md`](04-architecture.md)               | Crate boundaries, build pipeline, graph           |
| 05  | [`05-data-model.md`](05-data-model.md)                   | Frontmatter, URL mapping, graph JSON, site output |
| 06  | [`06-api-specification.md`](06-api-specification.md)     | CLI commands, MCP tools, site routes              |
| 07  | [`07-ui-ux-design.md`](07-ui-ux-design.md)               | Generated site UX, themes, graph page             |
| 08  | [`08-tech-stack.md`](08-tech-stack.md)                   | Allowed technologies and dependency policy        |
| 09  | [`09-testing-strategy.md`](09-testing-strategy.md)       | Test layers, fixtures, acceptance criteria        |
| 10  | [`10-implementation-plan.md`](10-implementation-plan.md) | Phased delivery plan                              |
| 11  | [`11-deployment.md`](11-deployment.md)                   | CI, releases, GitHub Pages                        |
| 12  | [`12-operations.md`](12-operations.md)                   | Operations: monitoring, security, rollback        |

---

## 1. Product vision

A static site generator for documentation, inspired by docsify: point it
at a folder of Markdown and get a complete static site — clean URLs,
file-tree navigation, light/dark themes, and a generated graph page —
from a single Rust binary with no runtime dependencies.

## 2. Target users

| Persona    | Primary need                      | Desired outcome        |
| ---------- | --------------------------------- | ---------------------- |
| Developer  | Publish Markdown docs as a site   | `open-md build ./docs` |
| Doc author | See how pages link                | Generated graph page   |
| AI agent   | Query/build docs programmatically | `open-md-mcp` tools    |

## 3. Scope and priorities

- **P0** — `open-md build` (Markdown→HTML site), `open-md graph`,
  themes, CLI, MCP server.
- **P1** — `open-md-wiki` (Wikipedia→Markdown), `open-md-grobid`
  (academic PDF→TEI/Markdown), desktop app, landing site.

## 4. Functional requirements

See [`01-requirements.md`](01-requirements.md).

## 5. User journeys

### Journey A — Build a docs site

1. `open-md build ./docs` → static site with nav, themes, graph page.

### Journey B — Inspect the link graph

1. `open-md graph docs` → `graph.html`/`.json`/`.dot`.

## 6. Application surface

| Surface                       | Purpose                                                                          |
| ----------------------------- | -------------------------------------------------------------------------------- |
| `crates/open-md-cli`          | Thin `open-md` binary (clap)                                                     |
| `crates/open-md-*`            | Library crates (build, markdown, site, theme, graph, wiki, grobid, mcp, landing) |
| `packages/landing`            | Next.js marketing/docs site → GitHub Pages                                       |
| `packages/apps/desktop/tauri` | Markdown notes app (wiki links + D3 graph)                                       |
| `packages/libs/md.scss`       | `md.css` source embedded in theme                                                |
| `packages/landing/docs/`      | Per-topic engineering docs                                                       |

## 7. Technical architecture

See [`04-architecture.md`](04-architecture.md) .

## 8. Current implementation status

Full crate suite implemented: CLI, build pipeline, markdown engine,
site foundation, theme, graph, wiki/grobid pipelines, MCP server,
landing asset generation; landing + desktop packages present.

## 9. Non-functional requirements

See [`01-requirements.md`](01-requirements.md).

## 10. Design and UX

See [`07-ui-ux-design.md`](07-ui-ux-design.md).

## 11. Testing strategy

See [`09-testing-strategy.md`](09-testing-strategy.md).

## 12. Deployment

See [`11-deployment.md`](11-deployment.md) and [`12-operations.md`](12-operations.md).

## 13. Contributing

See [`CONTRIBUTING.md`](../CONTRIBUTING.md) and [`AGENTS.md`](../AGENTS.md).

## 14. License

See [LICENSE](../LICENSE) (MIT).
