This is an EmDash site -- a CMS built on Astro with a full admin UI.

## Commands

```bash
pnpm dev              # Start the Astro dev server
npx emdash types      # Regenerate TypeScript types from a running site
```

The admin UI is at `http://localhost:4321/_emdash/admin`.

## Key Files

| File                     | Purpose                                                                            |
| ------------------------ | ---------------------------------------------------------------------------------- |
| `astro.config.mjs`       | Astro config with `emdash()` integration, database, and storage                    |
| `src/live.config.ts`     | EmDash loader registration (boilerplate -- don't modify)                           |
| `seed/seed.json`         | Schema definition + demo content (collections, fields, taxonomies, menus, widgets) |
| `emdash-env.d.ts`        | Generated types for collections (auto-regenerated on dev server start)             |
| `src/layouts/Base.astro` | Base layout with EmDash wiring (menus, search, page contributions)                 |
| `src/pages/`             | Astro pages -- all server-rendered                                                 |

## Skills

Agent skills are in `.agents/skills/`. Load them when working on specific tasks:

- **building-emdash-site** -- Querying content, rendering Portable Text, schema design, seed files, site features (menus, widgets, search, SEO, comments, bylines). Start here.
- **creating-plugins** -- Building EmDash plugins with hooks, storage, admin UI, API routes, and Portable Text block types.
- **emdash-cli** -- CLI commands for content management, seeding, type generation, and visual editing flow.

## Documentation

The EmDash docs are available as an MCP server at `https://docs.emdashcms.com/mcp`. When you need to verify an API, hook, config option, field type, or pattern, call `search_docs` against the live documentation rather than relying on training-data recall. The docs reflect current behaviour; assumptions may not.

This template ships with `.mcp.json`, `.cursor/mcp.json`, and `.vscode/mcp.json` so Claude Code, Cursor, and VS Code auto-discover the docs server. Other tools (OpenCode, Windsurf, etc.) need a manual one-time setup -- see [docs.emdashcms.com/docs-mcp](https://docs.emdashcms.com/docs-mcp).

## Rules

- All content pages must be server-rendered (`output: "server"`). No `getStaticPaths()` for CMS content.
- Image fields are objects (`{ src, alt }`), not strings. Use `<Image image={...} />` from `"emdash/ui"`.
- `entry.id` is the slug (for URLs). `entry.data.id` is the database ULID (for API calls like `getEntryTerms`).
- When Astro's cache is enabled, pass content-query hints to `Astro.cache.set(cacheHint)`. Use the `WithCacheHint` variants for site settings, menus, taxonomies, and widget areas rendered by cached routes.
- Taxonomy names in queries must match the seed's `"name"` field exactly (e.g., `"category"` not `"categories"`).

## This Site

sahil.fyi — a public engineering notebook built on EmDash: atomic notes (TILs, labs, links, essays), a working glossary, multi-part series, selected projects, full-text search, and RSS. Aesthetic: **cool-paper technical** — light grey paper, white surfaces, ultramarine blue, highlighter yellow; Barlow Condensed display, Barlow text, Geist Mono data.

## Pages

| Page           | Path                 | What it shows                                                                                                      |
| -------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Home           | `/`                  | Hero ("Notes, articles, and things I build."), latest note card, the corpus map, work, notes, glossary, digest  |
| Notes          | `/notes`             | The log — filterable stream, format tabs (til/lab/link/essay), inline short notes, cursor pagination              |
| Note detail    | `/notes/[slug]`      | Title + excerpt, prose, right rail with the **local graph**, series box and contents; reading progress             |
| Glossary       | `/glossary`          | A–Z list with sticky letter index, category chips, live filter                                                    |
| Glossary term  | `/glossary/[slug]`   | Term, definition lead, body, mentions, prev/next                                                                   |
| Series         | `/series`            | Multi-part builds with part lists                                                                                  |
| Series detail  | `/series/[slug]`     | Ordered parts with numbered steps                                                                                  |
| Search         | `/search`            | Full-text search over notes with highlighted snippets                                                              |
| Tag            | `/tag/[slug]`        | Notes filed under a tag                                                                                            |
| Page           | `/pages/[slug]`      | Static page content (Portable Text)                                                                                |
| 404            | —                    | Oversized condensed 404 with highlighted zero                                                                     |
| Feeds          | `/rss.xml`, `/llms.txt`, `/sitemap.xml` | Generated feeds / alt formats                                                            |

## Schema

- `posts` collection: `title`, `featured_image`, `content` (Portable Text), `excerpt` (text), `series_order` (number).
- `glossary` collection: `term`, `aliases`, `definition`, `category`, `content` (Portable Text).
- `pages` collection: `title`, `content` (Portable Text).
- Taxonomies: `category` (formats: til / lab / link / essay), `tag`, `series`.

Site settings have `title` and `tagline`.

## Visual character

**Cool paper, ultramarine, highlighter.** Light mode: cool grey paper (`#f3f4f6`), white surfaces, near-black ink, ultramarine `--brand` (`#2433f0`) for fills/links, highlighter yellow `--hi` (`#e6ff3d`) reserved for the single marked phrase, selection, and the "lab" format. Dark mode: `#0a0b0e` paper, `#13151a` surfaces, lighter ultramarine ink. Every colour is declared once with `light-dark()` in `src/styles/theme.css`; `:root.light` / `:root.dark` set `color-scheme` from a cookie before first paint. The paper carries a fixed, faint dot grid (`body::before`, `--grid-dot`, 22px spacing), the same grain as the map and graph cards. There is no grain image, no serif, no terracotta.

Type: **Barlow Condensed** (`--display`, weights 500–700) for every heading, wordmark and big number — always tight and bold; **Community Sans** (`--sans`, self-hosted in `public/fonts/community-sans/`, `@font-face` in `theme.css`, OFL 1.1) for body and UI; **Geist Mono** (`--mono`) only for dates, counts, code and paths. Display and mono come from `astro.config.mjs` under `fonts:`.

Shell: a 64px sticky top bar (`--bar-h`) with the `sahil.fyi` wordmark (the dot in ultramarine), four text links (Notes, Glossary, Series, Work), a search button (`⌘K` / `/` opens a `<dialog>` with EmDash LiveSearch — instant, no animation) and a theme toggle. Below 860px the nav collapses into a full-screen `<dialog>` menu with large condensed links. The footer is a dark ink block in both themes.

Signature pieces:

- **Corpus map** (home, canvas): every note (ink dot) and glossary term (ultramarine square) laid out with a Fruchterman–Reingold force layout over real `[[wiki]]` links (`computeCorpusGraph` in `src/utils/wiki.ts`). Nodes are labelled when the notebook is small (≤ 26 nodes, desktop). Hover tooltips, drag to pull, click to open. Static under `prefers-reduced-motion`.
- **Local graph** (`src/components/LocalGraph.astro`): the note's own links, backlinks and terms in the right rail. Keep it on every note; show the isolated fallback when there are no links.
- Motion is deliberately thin: CSS hover/press states (130–180ms), one menu-in animation, and the graphs. No scroll reveals, no custom cursor, no view-transition tricks, no shot mode. Keyboard-opened surfaces (search, menu) are instant.

## Customisation

All design tokens live in `src/styles/theme.css` (palette, type, radii, motion, layout, plus the EmDash `--color-*` / `--emdash-search-*` mappings). `src/styles/tokens.css` is the untouched template default and is not imported. Reading styles are in `src/styles/prose.css`. Code blocks render through `src/components/CodeBlock.astro`: ordinary languages use Astro's `<Code>`; `blood` blocks are highlighted with the compiler's own TextMate grammar (`src/utils/blood.tmLanguage.json`) registered in Shiki with the JavaScript regex engine (`src/utils/blood-highlight.ts`), because Shiki ships no Blood grammar and the Oniguruma WASM engine is unavailable in Workers. Page shells use page-local `<style>` blocks and the shared primitives from `theme.css`: `.wrap`, `.btn` / `.btn--brand`, `.fmt-pill`, `.field`, `.card`, `.kicker`, `.mark`, `.mono`, `.ulink`.

OG cards (`src/og/render.ts`, routes under `src/pages/og/`): 1200x630 PNGs rendered in the worker with `@cf-wasm/og` (Satori + resvg). The backdrop is a faded blackboard: one pre-built 1200x630 SVG of MathJax-typeset TeX formulas and hand-drawn chalk sketches, gzipped in `src/og/blackboard.ts` (regenerate with `scripts/og-blackboard/build.mjs` if you touch the scatter), placed under a left-to-right paper wash. The highlighter-yellow softmax mark and the blue-ringed KV formula sit above the wash as HTML overlays; Barlow / Barlow Condensed base64 fonts live in `src/og/fonts.ts`.

Useful variables: `--paper`, `--surface`, `--surface-2`, `--ink`, `--ink-2`, `--muted`, `--subtle`, `--line`, `--line-strong`, `--brand`, `--brand-hover`, `--brand-text`, `--brand-soft`, `--on-brand`, `--hi`, `--hi-ink`, `--ok`, `--display`, `--sans`, `--mono`, `--maxw`, `--gutter`, `--bar-h`, `--prose-max`, `--r-xs`…`--r-xl`, `--r-pill`, `--ease-out`, `--ease-in-out`, `--dur-fast`, `--dur`, `--dur-slow`, `--shadow`, `--shadow-lg`.

## What not to do

- Don't reintroduce the defaults this design replaced: warm cream paper, serif display type, terracotta accents, hairline-ruled broadsheet layouts, numbered `01 / 02` eyebrows, fake instruments (clocks, tickers, radar dials), custom cursors, scroll-reveal everything, or shot-frame toggles.
- Don't remove the local graph from `/notes/[slug]` — the right rail (graph, series, contents) is the reading-room signature. Collapse it below 960px only.
- Don't add a third accent colour. Ultramarine fills/links and highlighter yellow only; the highlighter marks one phrase per view, not whole blocks.
- Don't use Barlow Condensed for running prose or Geist Mono for anything but data/code.
- Don't put notes or glossary terms on a uniform card grid — the log is a list, the lexicon is a dictionary, series are numbered steps.
- Don't write stock blog copy. No placeholder posts.
- Nav paths are `/`, `/notes`, `/glossary`, `/series`, `/#work`.
- Don't use arrow glyphs anywhere in the UI (`→`, `←`, `↗`, `->`). Use words (Next, Previous, All notes, GitHub) or nothing at all.
- Don't use em dashes (`—`) anywhere: copy, page titles, meta descriptions, JSON-LD, ARIA labels or code comments. Use a colon, comma, middle dot (`·`) or a new sentence.
- Don't build the kicker-label card: no small uppercase label above a title followed by a blurb and links (the "ENCRYPTED PRODUCTIVITY SUITE / prefill.here / description" block). No uppercase transform on decorative labels at all. Work is a plain list: project name, one plain sentence, links.

- Comments are enabled on posts and rendered on the post detail page. Configure moderation before publishing the site, or remove `commentsEnabled` and the comments UI together.

## Content sessions

Content planning and writing (glossary entries, atomic notes, 101 essays, series) follow the local, git-ignored docs:

- `docs/content-workflow.md` -- the working agreement. Pi supplies the content for **one unit per turn** (one glossary entry or one atomic note) **in chat only** -- never written to a file; Sahil rewrites it in his own words; Pi reviews, ticks the plan checkbox, and stops. Never batch, never get ahead.
- `docs/language-tracks.md` -- the playbook: the ladder (glossary -> atomic notes -> 101 essay -> series), the registry of the five tracks (Blood, Rust, Zig, C, Odin), note contract and cross-language clusters.
- `docs/<lang>/notes-plan.md` -- per-track note inventory with checkboxes, series map, 101 spec, glossary wave A.

Before delivering a unit, Pi checks the track's plan for the next ready row and verifies every snippet/claim against the pinned toolchain.
