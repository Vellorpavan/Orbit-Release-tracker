<p align="center">
  <img src="public/orbit.svg" alt="Orbit Release Tracker logo" width="84" height="84" />
</p>

<h1 align="center">Orbit Release Tracker</h1>

<p align="center">
  A studio-grade release tracker for film and music teams. Manage upcoming premieres and past releases, track approval checklists, catch scheduling conflicts across platforms, and inspect releases with an interactive 3D vinyl record or film reel preview—all running locally in the browser with zero backend required.
</p>

---

## Highlights

- **Release Dashboard (List & Grid)** — Filter by period (`All`, `Upcoming`, `Past`, `Needs attention`), type, stage, or platform; sort by nearest launch, newest, oldest, or title; and inspect a parallax **Spotlight** hero carousel for upcoming work.
- **Kanban Board** — Drag releases across pipeline stages (`Draft` → `In production` → `In review` → `Scheduled` → `Released`) on desktop, or use the accessible stage picker on touch and keyboard. Includes instant **Undo** support.
- **Interactive Calendar & Agenda** — View releases in a Monday–Sunday month grid or compact agenda view. Drag releases between dates to reschedule, use quick presets (`Today`, `Tomorrow`, `In a week`), and receive automatic warnings for overlapping launch slots on shared platforms.
- **Instant Search (`⌘ K` / `Ctrl + K`)** — Keyboard-navigable finder across titles, artists/directors, release types, statuses, and platforms.
- **Launch Checklists & Reminders** — Five-step readiness checklist per release with progress meters, live countdown timers, and a reminders bell flagging overdue items or incomplete releases due within 7 days.
- **Interactive 3D Artwork Viewer** — On-demand **Three.js (WebGL 2)** preview that maps music releases (`Single`, `EP`, `Album`) to a spinning vinyl record and video releases (`Short film`, `Music video`, `Film`) to a brushed-metal film reel. Drag with momentum, spin, step via arrow keys, flip the sleeve for credits, or switch to the uncropped flat cover. Automatically falls back to a layered CSS renderer when WebGL 2 is unavailable and respects `prefers-reduced-motion`.
- **Briefs, Exports & Snapshots** — Copy formatted release briefs to the clipboard, download RFC 5545 `.ics` calendar invites, duplicate releases as fresh drafts, upload custom cover art (JPEG/PNG/WebP), and export full workspace JSON snapshots from the **VP** menu.
- **Light & Dark Themes** — Persistent theme toggle (`orbit.dark`) with responsive layouts tested from `320 px` mobile frames up to desktop viewports.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| UI & State | React 19, Vite 7 |
| Motion & Icons | Framer Motion 12, Lucide React |
| 3D Rendering | Three.js 0.180 (WebGL 2 + shader materials) |
| Typography | Inter Variable (`@fontsource-variable/inter`) |
| Persistence | Browser `localStorage` (schema-validated) |
| Testing | Node.js Test Runner (`node --test`), optional ANGLE/Mesa headless check |

---

## Getting Started

### Prerequisites

- **Node.js** `22.12+` or `24`
- **npm**

No accounts, API keys, or environment variables are needed.

### Install & Run Locally

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite in your browser. On first visit, Orbit seeds 10 fictional film and music releases relative to your current local date.

### Build & Preview Production

```sh
npm run build
npm run preview
```

The production build outputs a static site to `dist/`, ready to be served from a domain root.

---

## Quick Walkthrough

1. **Triage upcoming work** — Open **Needs attention** (or the bell icon) and click a release's checklist progress meter to complete a task. The reminder indicator updates immediately.
2. **Search & filter** — Press `⌘ K` (macOS) or `Ctrl + K` (Windows/Linux), filter by platform or title, and navigate with `↑` / `↓` and `Enter`.
3. **Move across stages** — Switch to **Board** and drag a card to a new column (or use the stage selector on the card). Click **Undo** in the toast to revert.
4. **Plan & reschedule** — Switch to **Calendar**, select any day to schedule a new release, or drag an existing release to another date. Overlapping launches on a shared platform trigger a conflict alert.
5. **Preview in 3D** — Open **The Last Horizon** (film reel) or **Midnight Tides** (vinyl record) and select **3D preview**. Drag to spin, click **Flip cover** for sleeve credits, or toggle **Cover only** to view the full uncropped asset.
6. **Share & export** — Open any release to copy its **Brief**, download an `.ics` calendar file, or open **VP → Export releases as JSON** to back up your workspace.

---

## Verification & Testing

### Automated Unit Tests

```sh
npm test
```

Runs 26 tests using Node's built-in test runner covering date math, filtering, validation, calendar folding, 3D geometry framing, gesture angle unwrapping, launch readiness, exports, and graphics error handling.

### Browser 3D Self-Check

Open the **VP** avatar menu and choose **Test 3D rendering**. On WebGL 2 browsers, Orbit renders both the film reel and vinyl record at `760 × 408` and `350 × 260`, reads back pixels, and verifies pixel changes across spin, slide, flip, and tilt animations. If WebGL 2 is unavailable, it reports the CSS fallback mode.

### Optional Headless Renderer Check

Run the same frame-comparison assertions in an isolated ANGLE / Mesa `llvmpipe` runtime:

```sh
npm ci --prefix qa
node qa/render.mjs
```

See [QA.md](QA.md) for the full manual verification matrix and remaining hardware checks.

---

## Project Structure

```text
Orbit-Release-Tracker/
├── index.html              # App entry shell
├── vite.config.js          # Vite build configuration
├── package.json            # Dependencies and scripts
├── QA.md                   # Manual & graphics verification report
├── public/                 # Bundled sample covers, panorama, and SVG mark
├── src/
│   ├── main.jsx            # App shell, navigation, state, persistence, modals
│   ├── model.js            # Domain schema, seeding, filters, .ics & brief helpers
│   ├── views.jsx           # List/Grid, Kanban Board, and Calendar/Agenda views
│   ├── forms.jsx           # Detail view, Editor, Filters, Finder, Reschedule dialog
│   ├── Spotlight.jsx       # Parallax hero spotlight carousel
│   ├── Studio.jsx          # Stage menu, checklist meter, briefs, conflicts, GPU test
│   ├── Artwork.jsx         # 3D viewer modal, drag physics, WebGL 2 / CSS fallback
│   ├── edition.js          # On-demand Three.js vinyl & film reel scene builder
│   ├── physical.js         # Medium mapping, angle unwrapping, spin coast math
│   ├── check.js            # In-browser WebGL 2 rendering diagnostic
│   ├── probe.js            # Shared pixel-diff graphics verification helpers
│   ├── ui.jsx              # Shared buttons, badges, platform logos, modal primitives
│   └── *.css               # Theme tokens, layout, studio, and 3D viewer styles
├── test/                   # Unit & graphics-error tests (node --test)
└── qa/                     # Optional headless ANGLE/WebGL 2 test runner
```

---

## Data & Scope

- **Local-first storage** — All releases, checklists, and uploaded cover images (resized up to `1000 px` WebP data URLs) are stored in browser `localStorage` under `orbit.studio.v1`.
- **Safe validation** — On startup, saved data is validated with `isWorkspace()`. If storage is corrupted or unavailable, Orbit protects existing data and displays an export warning instead of overwriting it.
- **Time zone handling** — All release dates and countdowns use local device time; `.ics` exports convert instants to UTC.
- **Status rules** — Missing a deadline flags a release as **Past due** but never automatically marks it as `Released`.
- **Prototype limits** — Does not publish to streaming platforms, send push/email notifications, or sync across devices. Clearing site data resets the workspace to the default 10 sample releases.

---

## Roadmap

- Shared review assignments so each checklist item has a clear owner.
- Cross-device sync and optional backend persistence.
- Hardware WebGL 2 verification across Safari, Firefox, and mobile touch devices.

---

## Author

Built by **Vellore Pavan** ([@Vellorpavan](https://github.com/Vellorpavan)).
