# Terminal Portfolio Redesign — Design Spec

Date: 2026-07-07
Status: Approved (verbal), not committed per user instruction

## Goal

Restyle the portfolio site (matsubo.github.io) with a terminal/hacker aesthetic.
All existing content (i18n keys, images, links, section order) is preserved.
One new section is added: **Publications** (featured + latest articles).

## Decisions

- **Aesthetic**: Terminal/CRT. Monospace everywhere, prompt lines, window chrome, scanlines.
- **Accent**: Phosphor green.
- **Themes**: Keep both. Dark (default feel) = near-black green-tinted CRT. Light = "paper terminal" (cream paper, dark-green ink). Existing `data-theme` toggle in footer is kept.
- **Motion**: Rich — typewriter hero, blinking cursor, scroll-reveal, hover glow, ASCII progress bars filling. `prefers-reduced-motion` disables animation (full text shown immediately).
- **Approach**: Full redesign of section markup with shared terminal components. Not just a CSS reskin.
- **Publications data**: Hybrid — hand-curated featured articles (static) + latest N fetched from feeds at build time via a prebuild script.

## Design System

- **Font**: JetBrains Mono via `next/font/google` (self-hosted at build; remove the Google Fonts CSS `@import` from `globals.css`). Single family, weights 400/500/700.
- **Dark palette**: bg `oklch(~14% 0.02 150)`, elevated `~18%`, text `oklch(~92% 0.05 145)`, accent phosphor green `oklch(~80% 0.24 145)`, dim text `~60%`. Subtle green text-shadow glow on headings/accents.
- **Light palette**: cream paper bg `oklch(~96% 0.015 90)`, ink `oklch(~25% 0.04 150)`, accent dark green `oklch(~45% 0.15 145)` (AA contrast on cream).
- **Background chrome**: faint scanline overlay (repeating-linear-gradient) + very faint grid. Static (no flicker) under reduced motion; scanlines are decorative and low-contrast in both themes.
- **Borders**: 1px solid, square corners (small radius ≤ 4px). No blur/glassmorphism.

## Shared Components — `src/components/terminal/`

Each file 50–150 lines, client components:

| Component        | Purpose                                                                                                                             |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `TerminalWindow` | Window frame: title bar with ● ● ● dots + title string, bordered body                                                               |
| `Prompt`         | `~/matsubo $ <command>` line; used as section lead-ins                                                                              |
| `TypeWriter`     | Types text progressively. Renders full text in DOM (visually hidden until typed) for SEO/a11y; skips animation under reduced motion |
| `Cursor`         | Blinking block cursor `█`                                                                                                           |
| `SectionHeading` | `01. ABOUT // comment` numbered heading style                                                                                       |
| `ScrollReveal`   | IntersectionObserver-driven fade/slide-in with stagger support                                                                      |
| `AsciiBar`       | Skill bar rendered as `█████████░` blocks + % label, fill animation                                                                 |

## Per-Section Treatment

Content, i18n keys, images, links: unchanged. Markup restyled.

1. **Hero**: full-viewport terminal window. `$ whoami` typewriter → name/title output lines. Avatar with phosphor glow ring. Social links as `[GitHub]` bracket buttons.
2. **About**: `$ cat about.md` prompt + paragraphs.
3. **Personality**: `$ mbti --analyze`; MBTI badge as code token.
4. **Academic**: `$ ls education/` listing style.
5. **Experience**: `$ git log --career` — timeline with commit-hash-style markers, period badges as refs.
6. **Skills**: expert skills as `AsciiBar`s; category cards as terminal panes with `#`-comment headings.
7. **Projects**: cards get terminal window chrome; images kept; CTA buttons `> OPEN`.
8. **Publications (NEW)**: see below.
9. **Hobbies**: terminal-pane cards, content unchanged.
10. **Archive**: `$ ls archive/` — links as a directory listing (name + description).
11. **Contact**: `$ ping matsubo` style; buttons kept.
12. **Footer**: tmux-status-bar styling; theme/locale switch logic unchanged.

## Publications Section (new)

- **Placement**: after Projects, before Hobbies.
- **Data file**: `src/data/publications.json`

  ```json
  {
    "generatedAt": "ISO-8601",
    "featured": [ { "title", "url", "source": "zenn"|"blog", "date" } ],
    "latest":   [ { "title", "url", "source", "date" } ]
  }
  ```
- **Prebuild script**: `scripts/fetch-publications.ts` (bun). Fetches
  - `https://zenn.dev/matsubokkuri/feed`
  - `https://blog.teraren.com/rss.xml`
    parses RSS (lightweight regex/DOMParser-free parsing, no new deps), takes latest 4 per source, merges featured list (hardcoded in the script), writes the JSON.
  - Wired as `"prebuild": "bun scripts/fetch-publications.ts"` in package.json (Next runs `prebuild` automatically before `build`).
  - **Failure mode**: if fetch fails, keep the existing JSON on disk and warn (never break the build). A baseline JSON is generated once and kept in the repo.
- **Rendering**: `$ tail -f publications.log` lead-in. Featured entries pinned with `★`, then latest entries as log lines: `[zenn] 2026-06-XX  Title`. Source tag color-coded. External links.
- **i18n**: section title/labels added to both `locales/*/translation.json`. Article titles rendered as-is (feed language).

## Untouched

Sub-pages (`/sfc`, `/ht`, `/rails`), `structured-data.tsx`, sitemap config, locale-switch logic, page/section order (except Publications insertion), all i18n content values.

## Accessibility / SEO

- `h1`/heading hierarchy unchanged; typewriter text present in DOM from first render.
- Contrast AA in both themes (accent-on-bg and text-on-bg).
- All animations gated by `prefers-reduced-motion`.
- Decorative elements `aria-hidden`.

## Verification

- `bun run dev` → manual preview at `localhost:3000`: dark/light, en/ja, mobile width (375px), reduced-motion.
- `bun run type-check` and `bun run build` pass.
- No commits; user previews locally.
