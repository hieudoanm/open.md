# @open.md/landing

Documentation site for [open-md](https://hieudoanm.github.io/open.md/) — the
static site generator. Next.js 16 App Router, static export
(`output: "export"`), Tailwind CSS v4 + DaisyUI 5, deployed to GitHub Pages
under `/open-md/`.

## Commands

```bash
pnpm install
pnpm dev        # dev server on :3000
pnpm build      # static export → out/
pnpm lint
pnpm typecheck
pnpm test       # vitest
```

## Routes

- `/` — product page (hero, features, how-it-works, CTA)
- `/docs/` — guides rendered from Markdown content
- `/downloads/` — CLI release artifacts
- `/sitemap.xml` — generated from `src/app/sitemap.ts`

## Conventions

- Keep `output: "export"` — static HTML only.
- `basePath` is `/open-md` in production.
- Theme `open-md`/`open-md-dark` via `data-theme`.
- CLI binary lives in `crates/open-md-cli`; docs content updates should stay in
  sync with `crates/` behaviour and the repo-root `docs/` spec set.
