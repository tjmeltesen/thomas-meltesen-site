# Thomas Meltesen — personal site

A static engineering portfolio built with **Astro 7 + TypeScript**, plain CSS and a small
vanilla motion module. No UI framework, no backend, no runtime network calls.

## Run it

```bash
npm install && npm run dev        # http://localhost:4321
```

Production build:

```bash
npm run build && npm run preview  # http://localhost:4321
```

Use Node 24 for the full local build and test toolchain.

## Edit content

Edit the JSON files directly in your editor. Zod validates them during build, including dates,
unrecognized fields, and duplicate project slugs.

| File | What |
| --- | --- |
| `profile.json` | Name, headline, location, bio, photo, monogram |
| `education.json`, `experience.json` | Resume entries (experience is sorted newest-first in code) |
| `projects.json` | Cards and case studies in display order. Each entry also gets a page at `/projects/<slug>/`. |
| `skills.json`, `hobbies.json` | Skill groups and hobbies |
| `contact.json` | Email parts, LinkedIn, GitHub. There is intentionally no phone field. |

**Add your photo:** drop a square image (800×800 or larger) at `src/assets/thomas.jpg` and set
`"photo": "thomas.jpg"` in `profile.json`. It's converted to responsive AVIF automatically. Leave it `null`
to keep the TM monogram.

**Add a project.** Copy an entry in `src/data/projects.json` and choose a unique lowercase, hyphenated
`slug`. Keep existing slugs when editing published projects. Each optional `diagram` contains three
stages with a `label` and `description`. Describe the concept with the same facts as the case study.

**Use your own media.** Put short, silent MP4 or WebM clips in `public/media/` and optional still
posters alongside them. Set `"heroMedia": { "video": "/media/hero.mp4", "poster": "/media/hero.webp" }`
in `profile.json`, or the same object under `"preview"` on a project. The poster may be AVIF, WebP,
PNG, or JPEG. Convert animated GIFs to MP4 or WebM so visitors can pause them. Without custom media,
the hero uses a built-in graph animation and projects can show their concept diagrams.

**Add a standalone page.** Create `src/pages/notes.md` to publish at `/notes/`.

```md
---
layout: ../layouts/MarkdownPage.astro
title: Engineering notes
description: Notes on engineering projects and experiments.
---

Write your page here.
```

Run `npm run dev` to review edits and `npm run build` to validate them.

## How it works

- **Routes:** `/`, `/projects/[slug]/`, custom `404`. Each has a title, description, Open Graph tags and favicon.
- **Motion:** hero copy stays stationary. The decorative loop has a pause control and stays still offscreen,
  in hidden tabs, under reduced motion, or without JavaScript. Project diagrams expand on request,
  and the Projects heading has a short reveal. Both honor reduced motion. Project links use native
  navigation with a return anchor for each card.
- **Security:** strict CSP (`script-src 'self'`, `style-src 'self'`), no inline scripts or styles (checked after
  every build by `scripts/check-dist.mjs`), and everything is self-hosted (system font stack).
- **Email:** the address is never written into HTML. The "Show email address" button decodes it in the browser.
  Without JS, a note points to LinkedIn and GitHub.

## Tests

```bash
npm run test:unit        # Vitest: schemas, sorting, email encoding, motion strategy
npm run test:e2e         # Playwright (Chromium, Firefox, WebKit) + axe; builds must exist (npm run build)
npm run lighthouse       # median of 3, mobile + desktop, needs `npm run preview` running
npm run screenshots      # light/dark desktop + mobile screenshots into screenshots/
```

Every test is named with its SRS ID. Unfinished requirements are **strict expected failures**
(`test.fail()`): CI stays green, and the build breaks if one starts passing before it's built for real.
The frame-timing test (SRS-019) uses CDP 4x CPU throttling, so it runs in Chromium only.

## Traceability

| URS | SRS | Test |
| --- | --- | --- |
| 001 | 003 | e2e `SRS-003`, unit `SRS-003` |
| 002 | 002, 004 | unit `SRS-002`, e2e `SRS-004` |
| 003 | 005 | unit + e2e `SRS-005` |
| 004 | 006 | unit + e2e `SRS-006` |
| 005 | 007 | unit + e2e `SRS-007` |
| 006 | 008 | unit + e2e `SRS-008` |
| 007 | 009 | unit + e2e `SRS-009` |
| 008 | 001 | unit `SRS-001` |
| 009 | — | Thomas's design review (taste, single sign-off) |
| 010 | 014, 019 | unit `SRS-014`, e2e `SRS-014`, `SRS-019` (Chromium) |
| 011 | 015, 023 | e2e `SRS-015 SRS-023` |
| 012 | 016, 024 | unit + e2e `SRS-016`, e2e `SRS-024` (no-JS), visual-snapshot placeholder (strict xfail) |
| 013 | — | e2e `URS-013` |
| 014 | 020, 021 | e2e `SRS-020` reading `lighthouse/summary.json` |
| 015 | 011, 022 | e2e `SRS-011`, `SRS-022` |
| 016 | 017 (merged with 026) | e2e `SRS-017` |
| 017 | 018 | e2e `SRS-018` |
| 018, 021 | 012 | e2e `SRS-012` |
| 019 | 013 | e2e `SRS-013` |
| 020 | 010 | unit + e2e `SRS-010`, `scripts/check-dist.mjs` |
| derived | 025 | e2e `SRS-025`, `check-dist.mjs`, `npm audit` in CI |
| 022 | 031 | unit `SRS-031` (`tests/unit/live-wait.test.ts`, `tests/unit/seo-policy.test.ts`), `scripts/live-check.mjs` post-deploy |

## License

The code is MIT-licensed (see [LICENSE](LICENSE)). The site's written content and photos are © 2026 Thomas Meltesen, all rights reserved.
