# Changelog

All notable changes to mangacn. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/);
versions follow [Semantic Versioning](https://semver.org/). Items install from the registry, so a version is a
tested state of `main`; tags mark releases (see README, "Releases").

## [Unreleased]

### Fixed

- **Command**: a palette drawn in the page no longer scrolls the whole page down to it when it mounts (cmdk
  scrolls its first item into view on mount).

## [1.0.0] — 2026-11-29

The first release: the whole shadcn/ui set redrawn in ink and screentone, manga pieces, and full interfaces.
Works with Radix or Base UI; one command installs an item and only what it needs.

### Added

- **Base**: tokens (ink, paper, one accent with four presets, dark mode as the negative), screentones, ink
  lines, stepped animations that stop under reduced motion, and fonts under the SIL Open Font License installed
  from npm (Atkinson Hyperlegible Next, Patrick Hand SC, Dela Gothic One, optional Zen Kaku Gothic New). The
  grammar of eight gestures (`gestures`) and right-to-left reading order (`direction`).
- **Foundations (8)**, **Actions and input (21)**, **Feedback (8)**, **Overlays (9)**, **Navigation (6)** and
  **Display (20)**: the shadcn/ui components, each a thin wrapper over your own shadcn component with the same
  props.
- **Manga pieces (42)**: speech bubbles, screentone, speed lines, panels and pages, sound effects, emotion marks,
  stamps, a page reader, a guided panel-by-panel view, shelves, series headers, yonkoma, ruby, vertical text and
  more.
- **Full interfaces (14 blocks)**: dashboard, tasks, AI chat, landing page, story landing, five auth screens,
  manga reader, author site, catalog and developer portfolio.
- **For AI agents**: `llms.txt`, the `@mangacn` namespace for the shadcn MCP server, and a "Copy for AI" button
  on every item page.
- **Site** at [mangacn.romain-sonnet.fr](https://mangacn.romain-sonnet.fr/): live states for every component,
  phone layout designed at 375 px, cookieless and Do-Not-Track-aware visit counts, a page per address with its
  own title, description and structured data, `sitemap.xml` and `robots.txt`.
- **Tests**: on every push, fresh Vite projects (Radix and Base UI) install the Button alone, then all 128 items,
  and must typecheck, build and render every block without a crash.

### Fixed

- `asChild` (Radix) on Button, Toggle, ToggleGroupItem and AlertDialogAction no longer crashes the page: the
  impact lines now go inside the child element.
- Touch screens: small controls (Checkbox, Radio, Switch, Toggle, Button) get a 44 px hit area (`touch-hit`).

[Unreleased]: https://github.com/Romcharted/mangacn/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/Romcharted/mangacn/releases/tag/v1.0.0
