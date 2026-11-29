# mangacn

**shadcn/ui, inked like a manga.** An open source [shadcn registry](https://ui.shadcn.com/docs/registry) that
redraws your shadcn/ui components in ink and screentone: black and white, sharp lines, tones instead of grey,
speed lines, and one accent colour you choose.

[![CI](https://github.com/Romcharted/mangacn/actions/workflows/ci.yml/badge.svg)](https://github.com/Romcharted/mangacn/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Romcharted/mangacn?label=release)](https://github.com/Romcharted/mangacn/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-black)](LICENSE)

**Site: [mangacn.romain-sonnet.fr](https://mangacn.romain-sonnet.fr/)** ·
[Docs](https://mangacn.romain-sonnet.fr/docs) ·
[Components](https://mangacn.romain-sonnet.fr/docs/components) ·
[Examples](https://mangacn.romain-sonnet.fr/examples) ·
[llms.txt](https://mangacn.romain-sonnet.fr/llms.txt)

<a href="https://mangacn.romain-sonnet.fr/">
  <img src="docs/hero.png" alt="The mangacn site: “shadcn/ui, inked like a manga.” next to a manga page of a girl in goggles, a sleeping cat and a “Hit me!” burst" />
</a>

mangacn does not fork shadcn. Each restyled component is a thin file that imports **your** shadcn component,
adds classes and `data-*` attributes, and re-exports it with the same props. So it works whether your project is
built on Radix or on Base UI, and your own fixes to a shadcn component carry over.

![The mangacn trailer: “shadcn/ui” stamped “Inked like a manga”, a strip of manga pieces (magazine covers, character cards, a ranking list) read panel by panel, speech bubbles over a manga panel, then the logo](docs/demo.gif)

## Quick start

In a React project already set up with shadcn (`npx shadcn@latest init`):

```bash
npx shadcn@latest add Romcharted/mangacn/button
```

```tsx
import { Button } from "@/components/ui/manga/button"

export function Cta() {
  return <Button variant="shout">Read chapter 1</Button>
}
```

That one command brings the manga Button and only what it needs: `base` (tokens, screentone utilities, stepped
animations), `gestures` (impact and flash primitives) and three fonts under the SIL Open Font License, installed
from npm: Atkinson Hyperlegible Next (reading), Patrick Hand SC (lettering) and Dela Gothic One (sound effects,
katakana included).

## Install

**One item, or several at once:**

```bash
npx shadcn@latest add Romcharted/mangacn/dialog Romcharted/mangacn/tabs Romcharted/mangacn/speech-bubble
```

**From the site, with a namespace.** Add the registry to `components.json`, then use `@mangacn/<item>`:

```json
{
  "registries": {
    "@mangacn": "https://mangacn.romain-sonnet.fr/r/{name}.json"
  }
}
```

```bash
npx shadcn@latest add @mangacn/button
npx shadcn@latest search @mangacn --query bubble
```

A direct address works too: `npx shadcn@latest add https://mangacn.romain-sonnet.fr/r/button.json`.

**Where files go:**

- restyled shadcn components: `components/ui/manga/<name>.tsx` (your `ui` alias + `/manga`); each one wraps your
  own `components/ui/<name>`, which the CLI adds if it is missing;
- manga pieces (speech bubble, screentone, speed lines, panels…): `components/manga/<name>.tsx`;
- full interfaces: `components/manga/blocks/<name>.tsx`;
- the gestures: `lib/manga/gestures.tsx`.

If the CLI asks whether to overwrite a component you already have (`components/ui/button.tsx`…), answer **No**:
the manga wrapper uses your version as it is.

## Use

Same props as shadcn, plus a few manga ones (`variant="shout"`, `tone`, `loading`…). Composition works the way
your library does it:

```tsx
// Radix: asChild
<Button asChild>
  <a href="/chapters/1">Read chapter 1</a>
</Button>

// Base UI: render
<Button render={<a href="/chapters/1" />} nativeButton={false}>
  Read chapter 1
</Button>
```

Each item's page on the site has a live preview, its props and the code to copy.

## Works with

| Project | Covered by |
| --- | --- |
| Vite + shadcn, **Radix** | CI on every push: Button alone, then all 128 items; typecheck, build, render |
| Vite + shadcn, **Base UI** | CI on every push: same test |
| Laravel React starter kit (Inertia, Radix) | Tested by hand: Button with an Inertia `<Link>` through `asChild` |
| Next.js | Any shadcn project works; see Known issues for Yonkoma at hydration |

React 19, Tailwind CSS v4, shadcn CLI 4.

## Components

<!-- items:start -->

128 items. Each one installs with `npx shadcn@latest add Romcharted/mangacn/<name>`.

### Foundations

| Name | Item | What it looks like |
| --- | --- | --- |
| Manga base | `base` | Ink, paper and one accent colour, screentone, speed lines, stepped motion. |
| Font: Atkinson Hyperlegible Next | `font-body` | The reading face for text and fields. |
| Font: Patrick Hand SC | `font-lettering` | Hand lettering for titles, buttons and badges. |
| Font: Dela Gothic One | `font-sfx` | A heavy face for sound effects, katakana included. |
| Font: Zen Kaku Gothic New | `font-japanese` | A Japanese reading face for furigana and vertical text. |
| Gestures | `gestures` | Impact and flash primitives shared by every component. |
| Typography | `typography` | Headings in lettering, body in the reading face, narration in a case. |
| Direction | `direction` | Left to right or right to left, for the whole subtree. |

### Actions & input

| Name | Item | What it looks like |
| --- | --- | --- |
| Button | `button` | Ink flats, a tone band, a burst for the one call to action. |
| Input | `input` | A 2px ink line that thickens on focus; serrated with a “!” on error. |
| Select | `select` | An ink-lined trigger; the list pops in as a notched case. |
| Checkbox | `checkbox` | A square box; the brush check draws itself. |
| Switch | `switch` | Paper track and ink thumb when off, the negative when on. |
| Textarea | `textarea` | Input's ink line, for longer text. |
| Label | `label` | Lettering for field labels. |
| Field | `field` | Labels, help text and errors with a “!” mark. |
| Radio Group | `radio-group` | Diamonds instead of circles; the chosen one turns to ink. |
| Slider | `slider` | A rail that fills with speed lines. |
| Command | `command` | A notched case of commands: the highlighted row inverts to ink. |
| Toggle | `toggle` | An ink-lined switch that floods with ink when on. |
| Toggle Group | `toggle-group` | Toggles joined in one frame; the pressed cell floods with ink. |
| Button Group | `button-group` | Buttons joined by one shared 2px line, like a strip of cells. |
| Input Group | `input-group` | One ink line around a field and its addons, with a small lettered button inside. |
| Native Select | `native-select` | A real select, drawn in ink with a brush chevron. |
| Combobox | `combobox` | Type to find; the list pops in as a notched case and marks your pick with a brush check. |
| Input OTP | `input-otp` | Code boxes joined in one ink frame, with a stepped caret. |
| Calendar | `calendar` | A month drawn in ink: chosen days turn to flat ink, today gets a frame. |
| Date Picker | `date-picker` | An ink field that opens a calendar in a speech bubble. |
| Questionnaire | `questionnaire` | One question at a time, in an inked case with a running progress rail. |

### Feedback

| Name | Item | What it looks like |
| --- | --- | --- |
| Badge | `badge` | Ink, outline, burst and a tilted stamp. |
| Skeleton | `skeleton` | A light screentone that flickers while content loads. |
| Toast (Sonner) | `sonner` | Toasts in a 3px panel, with room for a sound effect. |
| Alert | `alert` | A case that pops in; errors shake with a “!”. |
| Progress | `progress` | A rail that fills with speed lines, in steps. |
| Spinner | `spinner` | Concentration lines turning in steps. |
| Empty | `empty` | An empty panel with a heavy “…”. |
| Trace | `trace` | An agent's steps, inked line by line with status marks. |

### Overlays

| Name | Item | What it looks like |
| --- | --- | --- |
| Dialog | `dialog` | A centred panel over a light screentone veil. |
| Tooltip | `tooltip` | A tiny speech or thought bubble. |
| Alert Dialog | `alert-dialog` | A case that pops in over a screentone veil. |
| Popover | `popover` | A speech bubble pointing at its trigger. |
| Hover Card | `hover-card` | A preview in a speech bubble. |
| Dropdown Menu | `dropdown-menu` | A notched case; the row under the pointer turns to ink. |
| Sheet | `sheet` | A case sliding in from the edge. |
| Context Menu | `context-menu` | A case that opens at the pointer; the row under it turns to ink. |
| Drawer | `drawer` | A case that slides up from the edge, with an ink grab bar. |

### Navigation

| Name | Item | What it looks like |
| --- | --- | --- |
| Tabs | `tabs` | Chapter dividers, a thick underline or boxed tabs. |
| Pagination | `pagination` | Cells for pages; the current one is ink. |
| Breadcrumb | `breadcrumb` | Lettering, brush chevrons, the current page in ink. |
| Navigation Menu | `navigation-menu` | Lettering triggers; the open one turns to ink and its panel is a case. |
| Sidebar | `sidebar` | A ruled side panel: ink rows, an ink flat for the current one, a sheet on mobile. |
| Menubar | `menubar` | A lettering bar of menus; the open one turns to ink. |

### Display

| Name | Item | What it looks like |
| --- | --- | --- |
| Card | `card` | A comic panel with a screentone shadow. |
| Table | `table` | An ink header, 1px rules, and an ink bar for the hovered row. |
| Accordion | `accordion` | Stacked cases; the open one turns to ink. |
| Avatar | `avatar` | A square panel for a face or initials. |
| Separator | `separator` | An ink rule: 2px, fine or double. |
| Bubble | `bubble` | Chat messages as speech bubbles. |
| Message | `message` | A line of a conversation: avatar, name, bubbles. |
| Scroll Area | `scroll-area` | Ink thumb in a fine track, square corners, no fade. |
| Collapsible | `collapsible` | A lettering row that unfolds, its chevron turned to ink. |
| Item | `item` | A list row or a case, with a square media and lettering titles. |
| Kbd | `kbd` | A key cap in ink, with a heavier bottom edge like a pressed key. |
| Chart | `chart` | Recharts in screentone: each series gets its own pattern, never a colour. |
| Data Table | `data-table` | Sort, filter, select and page a list in an ink-lined table. |
| Resizable | `resizable` | Panels divided by a 2px ink line with a grip to pull. |
| Aspect Ratio | `aspect-ratio` | A box of a fixed ratio for covers, panels and frames. |
| Carousel | `carousel` | Panels in a strip, turned with brush arrows. |
| Attachment | `attachment` | A file attached to a message, with its progress and errors. |
| Marker | `marker` | A line in the conversation: a date, a switch, a compaction. |
| Message Scroller | `message-scroller` | A conversation column that jumps back to the latest line. |
| Code Block | `code-block` | A code frame in ink, with a copy square that stamps a check. |

### Manga pieces

| Name | Item | What it looks like |
| --- | --- | --- |
| Speech Bubble | `speech-bubble` | Seven bubble shapes drawn at their real size. |
| Screentone | `screentone` | Any tone: dots, lines, cross-hatching or noise, with a stepped fade. |
| Speed Lines | `speed-lines` | Focus or motion lines to make a moment hit. |
| Panel | `panel` | A manga page: tiers, slanted cuts, templates, bubbles that aim. |
| Sfx | `sfx` | Sound effects in heavy lettering, with a paper knockout. |
| Manpu | `manpu` | Emotion marks: anger, sweat, surprise… |
| Burst | `burst` | A starburst for news and shouts. |
| Stamp | `stamp` | A seal that lands with a thump. |
| Banner | `banner` | A ribbon for titles and announcements. |
| Stepper | `stepper` | Chapter marks for a multi-step flow. |
| Stat | `stat` | A key figure in heavy lettering. |
| Toned Image | `toned-image` | A photo turned into a screentone, in your browser. |
| Character Card | `character-card` | A character sheet: portrait, stats in bars, a quote. |
| Impact Counter | `impact-counter` | A score that jumps on every hit. |
| Versus Panel | `versus-panel` | Two options split by a diagonal, with a VS burst at the crossing. |
| Loading Screen | `loading-screen` | A waiting screen of concentration lines and a sound effect. |
| Volume Card | `volume-card` | A manga volume with its cover, status and reading progress. |
| Typing Bubble | `typing-bubble` | A bubble that waits, then writes. |
| Reaction Picker | `reaction-picker` | React with manga emotion marks. |
| Reader Strip | `reader-strip` | Pages in a vertical strip, for scroll reading. |
| Reading Progress | `reading-progress` | How far the reader has gone, in speed lines. |
| Page Reader | `page-reader` | A manga read page by page: spreads, reading order, swipe, zoom and full screen. |
| Page Thumbnails | `page-thumbnails` | Every page of a chapter in a grid, to jump anywhere. |
| Guided View | `guided-view` | A manga read panel by panel: the screen zooms from one panel to the next. |
| Reader Settings | `reader-settings` | Reading order, mode, fit and background for a manga reader. |
| Chapter End | `chapter-end` | The end card of a chapter: to be continued, and the next chapter. |
| Shelf | `shelf` | Volumes on a shelf, spine out: pull one to open it. |
| Series Header | `series-header` | Cover, title, status, genres, a folding summary and the actions of a series. |
| Obi Band | `obi-band` | A promotional band wrapped round the lower part of a volume. |
| Spoiler | `spoiler` | Hidden under a screentone until the reader taps. |
| Ranking List | `ranking-list` | A weekly ranking with big numbers, covers and change marks. |
| Release Calendar | `release-calendar` | A week of releases: a day strip on phones, seven columns on wide screens. |
| Social Button | `social-button` | A sign-in button with a logo plate and an “or” rule. |
| Password Strength | `password-strength` | A four-step gauge that fills with speed lines. |
| Yonkoma | `yonkoma` | Four panels, top to bottom, to tell it in four beats. |
| Dialogue Box | `dialogue-box` | A character speaks, line after line, with an arrow to go on. |
| Chapter Title | `chapter-title` | A chapter page that opens a section. |
| Magazine Cover | `magazine-cover` | A magazine cover: masthead, issue, cover lines around the art. |
| Scene Transition | `scene-transition` | A stepped wipe between two scenes. |
| Ruby | `ruby` | Furigana over the characters they read. |
| Vertical Text | `vertical-text` | Text written top to bottom, columns right to left. |
| Bilingual Bubble | `bilingual-bubble` | A speech bubble that flips between the original and its translation. |

### Full interfaces

| Name | Item | What it looks like |
| --- | --- | --- |
| Dashboard | `dashboard` | Sidebar, key figures, toned charts, a data table and a command palette. |
| Tasks | `tasks` | A task board: stamps for statuses, filters and actions on a selection. |
| Landing page | `landing-page` | An opening page, features in panels, pricing as a versus, reviews in bubbles. |
| AI chat | `ai-chat` | Thinking in a thought bubble, errors shouted, answers typed as they come. |
| Manga Reader | `manga-reader` | A vertical strip, chapters in a sheet, progress and reading order. |
| Author Site | `author-site` | A manga author's site: catalog, series page, then the chapter read page by page or panel by panel. |
| Developer portfolio | `portfolio` | Intro panels, projects on a manga page, skills as a character sheet, a contact form. |
| Catalog | `catalog` | Volume cards, filters, tabs and search. |
| Sign in | `sign-in` | A manga panel beside the sign-in form, with social buttons and a jagged error box. |
| Verify code | `verify-code` | Six digits, a resend countdown and a stamp when the code is right. |
| Reset password | `reset-password` | A new password with a strength gauge, then a 'Saved!' stamp. |
| Sign up | `sign-up` | A manga panel beside the sign-up form, with a strength gauge and social buttons. |
| Forgot password | `forgot-password` | A manga panel beside a one-field recovery form that stamps “Sent!”. |
| Story landing | `story-landing` | A product page told as a manga: cover, four-panel strip, a guide, chapters. |

<!-- items:end -->

## Examples

Fourteen full interfaces ship as `registry:block` items: a dashboard, a task board, an AI chat, two landing
pages, five auth screens, a manga reader, an author site, a catalog and a developer portfolio. See them running
with their code at [mangacn.romain-sonnet.fr/examples](https://mangacn.romain-sonnet.fr/examples).

## The grammar

Every component draws its motion from the same eight gestures, written once in `base`: case (G1), flat (G2),
hover (G3), impact (G4), pop (G5), bubble (G6), running line (G7) and mark (G8). They move in steps at
12 frames per second and stand still under `prefers-reduced-motion`. The
[Grammar page](https://mangacn.romain-sonnet.fr/docs/grammar) shows each one; [AGENTS.md](AGENTS.md) has the
rules.

## Dark mode, accent colour, reading order

- Dark mode uses shadcn's `.dark` class: the negative of the page.
- One accent colour, `--mg-accent` (stamp red by default). Presets: `data-accent="indigo"`, `"pine"`, `"ochre"`.
- Manga reading order: `data-reading="rtl"` on `<html>` and the `reading-rtl:` variant flip panels and bubbles
  right to left; text stays left to right. Writing direction (`dir="rtl"`) is supported separately.

## Use with AI assistants

- **llms.txt** lists every item with its install command, main props and a minimal example:
  [mangacn.romain-sonnet.fr/llms.txt](https://mangacn.romain-sonnet.fr/llms.txt).
- **shadcn MCP server.** With the `@mangacn` namespace above in `components.json`, set up the server for your
  assistant and restart it:

  ```bash
  npx shadcn@latest mcp init --client claude   # or cursor, vscode, codex, opencode
  ```

  Try: “Show me the components in the mangacn registry”, “Add the mangacn dialog and tabs”.

## Develop

Node 22 or later.

```bash
npm install
npm run dev            # the site, with hot reload
npm run build          # sync, typecheck, build the site, its static pages and r/*.json
npm run review         # build, then serve the built site on http://localhost:5198
npm run check          # every item complete, every page of the built site renders
npm run test:install   # fresh Vite projects (Radix and Base UI) install the built registry and render it
npm test               # check + test:install
npm run shots          # screenshots of the built site (light and dark)
npm run media          # this README's home screenshot (docs/hero.png) from the built site
```

The trailer and `docs/demo.gif` are made with [Remotion](https://www.remotion.dev/) in [video/](video/), from the
kit's own components; see [video/README.md](video/README.md).

The site is a single-page app; `npm run build` also writes one HTML page per address
(`scripts/prerender.mjs`) with its own title, description, structured data and text, plus `sitemap.xml` and
`robots.txt`, so search engines and AI crawlers read every page. See [AGENTS.md](AGENTS.md) for conventions and
the style rules, and [CONTRIBUTING.md](CONTRIBUTING.md) to send a change.

## Releases

Changes are listed in [CHANGELOG.md](CHANGELOG.md); each version is a tag `vX.Y.Z` and a
[GitHub release](https://github.com/Romcharted/mangacn/releases). Items install from `main`, so a release marks a
tested state of it. To release (maintainers):

```bash
npm run release -- 0.2.0                 # CHANGELOG [Unreleased] → [0.2.0], version in package.json
git commit -am "chore(release): v0.2.0"
git tag v0.2.0 && git push origin main v0.2.0
```

The Release workflow builds, runs every test and publishes the release with its notes. The site is deployed by
Coolify ([docs/deploy.md](docs/deploy.md)).

## Known issues

- **Vite + Base UI: `tsc -b` fails on `src/components/ui/scroll-area.tsx`** with `'React' is declared but its value
  is never read`. The file is shadcn's own Scroll Area, not a mangacn file: the same error shows in a fresh project
  with only `npx shadcn@latest add scroll-area`, without mangacn. `vite build` alone passes. Workaround: delete the
  unused `import * as React from "react"` line at the top of that file, or turn off `noUnusedLocals` in
  `tsconfig.app.json`.
- **Next.js: a Yonkoma with `orientation="auto"` jumps at hydration.** The server cannot measure the strip, so it
  renders the four panels in a column; once the browser measures 40rem or more, they move into a row. Workaround:
  pass `orientation="vertical"` or `"horizontal"` when you know the space, or render the strip on the client only
  (`next/dynamic` with `ssr: false`).

## License

[MIT](LICENSE). The fonts are under the SIL Open Font License and install from npm (Fontsource). The site's demo
art is **AI-generated**: "Mapless", a series invented for this repo (credits in
[site/public/art/CREDITS.md](site/public/art/CREDITS.md)). The registry items ship no image. Not affiliated with
shadcn.
