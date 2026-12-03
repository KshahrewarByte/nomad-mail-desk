# Nomad Mail Desk

Fact-checked comparisons of virtual mailbox and mail forwarding services. Every fact has a source URL and a last-checked date; anything unverified is marked Unknown.

Live site: https://kshahrewarbyte.github.io/nomad-mail-desk/

This is a static site. There are no runtime dependencies. We have not joined any affiliate programs; outbound links go to the provider's own site. A public contact address is coming soon.

## Build locally

Requires Node 18+.

```bash
node build.mjs
node scripts/check.mjs
node scripts/serve.mjs 4173   # http://127.0.0.1:4173  (local preview ignores the GitHub Pages base path in the browser unless you open via a matching path)
```

For a local preview that matches production URLs (links under `/nomad-mail-desk/`), serve the parent of `public/` and open `/nomad-mail-desk/`. See notes below, or just open `public/index.html` after a build and follow links from there only after a production-style serve.

Generated files go in `public/` (not committed; GitHub Actions builds and deploys them).

## Layout

- `site.json` — name, `base_url`, `base_path`, `affiliate_active`, contact email
- `data/providers.json` — provider facts
- `content/guides/` — one `.json` + `.html` pair per guide
- `static/` — CSS and favicon, copied into `public/`
- `content-queue.md` — future page ideas

## Deploy

Pushes to `main` run `.github/workflows/pages.yml`, which builds with `node build.mjs` and deploys `public/` to GitHub Pages. The site is a project site, so `base_path` is `/nomad-mail-desk`.
