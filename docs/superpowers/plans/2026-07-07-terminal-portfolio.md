# Terminal Portfolio Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle matsubo.github.io with a terminal/CRT aesthetic (phosphor green, JetBrains Mono, prompt-line section leads) and add a Publications section fed by a build-time RSS fetch.

**Architecture:** New shared components under `src/components/terminal/` provide the terminal design language; each existing section keeps its i18n keys/images/links but gets rewritten markup. daisyUI themes are redefined (same `light`/`dark` names) so legacy daisyUI classes inherit the palette. A prebuild bun script writes `src/data/publications.json`.

**Tech Stack:** Next.js 15 (static export), Tailwind CSS 4, daisyUI 5, next-intl, next/font, bun.

## Global Constraints

- **No git commits** — user explicitly forbade committing; all work stays in the working tree.
- Preserve all i18n keys and content values; only add new `publications.*` keys (en + ja).
- Preserve section order; insert Publications between Projects and Hobbies.
- Keep theme names `light` / `dark` (footer toggle depends on them) and the locale-switch logic.
- Do not touch `/sfc`, `/ht`, `/rails` pages, `structured-data.tsx`, sitemap config.
- All animation gated by `prefers-reduced-motion`; typewriter text present in DOM from first render.
- Files ≤ ~200 lines each for new components; no new runtime dependencies.
- Verification after each task: `bunx tsc --noEmit` (hook also runs it); final: `bun run build` + visual preview.

---

### Task 1: Design tokens, fonts, global CSS

**Files:**

- Modify: `src/app/globals.css` (full rewrite)
- Modify: `src/app/layout.tsx` (add `next/font` JetBrains Mono, apply variable class)

**Interfaces (produces):**

- CSS custom props: `--term-glow` (text-shadow value), utility classes `.term-glow`, `.scanlines`, `.term-grid-bg`, `.blink`.
- daisyUI themes `light`/`dark` redefined via `@plugin "daisyui/theme"` blocks: dark = near-black green CRT (`--color-base-100: oklch(14% 0.02 150)`, primary phosphor green `oklch(80% 0.24 145)`); light = paper terminal (base `oklch(96% 0.015 90)`, primary `oklch(45% 0.15 145)`).
- Font: `--font-mono` variable from `JetBrains_Mono` (`next/font/google`, weights 400/500/700, `variable: '--font-jetbrains'`); body uses it.

**Steps:**

- [ ] Read `src/app/layout.tsx`; add `JetBrains_Mono` via `next/font/google`, attach variable class to `<html>`/`<body>`.
- [ ] Rewrite `globals.css`: remove Google Fonts `@import`, define daisyUI theme blocks, keyframes (`blink`, `fadeInUp`, `barFill`), utilities (`.term-glow`, `.scanlines` overlay via `repeating-linear-gradient`, `.term-grid-bg`), `@media (prefers-reduced-motion: reduce)` kill-switch, keep skip-link + focus styles.
- [ ] Verify: `bunx tsc --noEmit` passes; `bun run dev` renders without CSS errors.

### Task 2: Terminal shared components

**Files:**

- Create: `src/components/terminal/TerminalWindow.tsx`
- Create: `src/components/terminal/Prompt.tsx`
- Create: `src/components/terminal/Cursor.tsx`
- Create: `src/components/terminal/TypeWriter.tsx`
- Create: `src/components/terminal/SectionHeading.tsx`
- Create: `src/components/terminal/ScrollReveal.tsx`
- Create: `src/components/terminal/AsciiBar.tsx`
- Create: `src/components/terminal/index.ts` (re-exports)

**Interfaces (produces):**

```tsx
TerminalWindow({ title?: string, className?: string, children })   // ● ● ● title bar + bordered body
Prompt({ command: string, path?: string /* default "~/matsubo" */, className?: string })
Cursor({ className?: string })                                     // blinking █
TypeWriter({ text: string, speed?: number, startDelay?: number, showCursor?: boolean, className?: string })
SectionHeading({ index: string, title: string, comment?: string }) // "01. ABOUT // comment"
ScrollReveal({ children, delay?: number, className?: string })     // IntersectionObserver fade-in
AsciiBar({ label: string, level: number })                         // █████░ bar + % label
```

**Steps:**

- [ ] Implement each component (client components; TypeWriter renders full text with `aria-label`, animates via slicing; honors `prefers-reduced-motion` through `matchMedia`).
- [ ] ScrollReveal: `IntersectionObserver`, adds visible class once, `delay` for stagger; reduced-motion → visible immediately.
- [ ] AsciiBar: 10 block chars, filled count = `round(level/10)`, CSS width animation on reveal.
- [ ] Verify: `bunx tsc --noEmit`.

### Task 3: Publications prebuild script + data

**Files:**

- Create: `scripts/fetch-publications.ts`
- Create: `src/data/publications.json` (generated)
- Modify: `package.json` (`"prebuild": "bun scripts/fetch-publications.ts"`)

**Interfaces (produces):**

```ts
// src/data/publications.json
{ generatedAt: string,
  featured: Array<{ title: string; url: string; source: 'zenn'|'blog'; date: string }>,
  latest:   Array<{ title: string; url: string; source: 'zenn'|'blog'; date: string }> }
```

**Steps:**

- [ ] Script: fetch `https://zenn.dev/matsubokkuri/feed` + `https://blog.teraren.com/rss.xml`; regex-parse `<item>` title/link/pubDate; latest 4 per source (dedupe cross-posts by title); featured = 4 hardcoded entries (山頂検索PWA, Coolify自宅サーバ, WordPress→Astro移行, AI確定申告 — resolve URLs from feeds at implementation time); on fetch failure keep existing JSON and warn (exit 0).
- [ ] Run script; inspect generated JSON (featured 4 entries with real URLs, latest ≤ 8, exclude featured URLs from latest).
- [ ] Wire `prebuild` into package.json.
- [ ] Verify: `bun scripts/fetch-publications.ts` twice (idempotent); JSON valid.

### Task 4: Hero section

**Files:**

- Modify: `src/components/sections/HeroSection.tsx`

**Steps:**

- [ ] Full-height terminal: `TerminalWindow` titled `yuki@matsubo: ~`, `Prompt command="whoami"` + `TypeWriter` for name, output lines for title/tagline (existing strings), avatar with phosphor glow ring, socials as `[GitHub]`-style bracket links (same URLs).
- [ ] Verify visually at `localhost:3000` (dark + light).

### Task 5: About, Personality, Academic sections

**Files:**

- Modify: `src/components/sections/AboutSection.tsx` (`$ cat about.md`)
- Modify: `src/components/sections/PersonalitySection.tsx` (`$ mbti --analyze`, MBTI badge as code token)
- Modify: `src/components/sections/AcademicSection.tsx` (`$ ls education/`)

**Steps:**

- [ ] Rewrite each with `SectionHeading` (02/03/04) + `Prompt` + `ScrollReveal`; all t() keys unchanged.
- [ ] Verify: `bunx tsc --noEmit` + visual.

### Task 6: Experience, Skills sections

**Files:**

- Modify: `src/components/sections/ExperienceSection.tsx` (`$ git log --career`, commit-hash markers, timeline border)
- Modify: `src/components/sections/SkillsSection.tsx` (expert skills → `AsciiBar`; category cards → terminal panes with `#` comment headings)

**Steps:**

- [ ] Rewrite both; hash markers = deterministic pseudo-hash strings (static, not Math.random).
- [ ] Verify: type-check + visual.

### Task 7: Projects section

**Files:**

- Modify: `src/components/sections/ProjectsSection.tsx`

**Steps:**

- [ ] Extract repeated card markup into local `ProjectCard` component within file (or `src/components/sections/ProjectCard.tsx` if >800 lines): terminal window chrome, image kept, `> OPEN` CTA. All images/links/keys unchanged.
- [ ] Verify: type-check + visual (all 11 project images render).

### Task 8: Publications section (new) + i18n keys

**Files:**

- Create: `src/components/sections/PublicationsSection.tsx`
- Modify: `src/components/sections/index.tsx` (export)
- Modify: `src/app/page.tsx` (insert between Projects and Hobbies)
- Modify: `locales/en/translation.json` + `locales/ja/translation.json` (add `publications.*`)

**Steps:**

- [ ] Section: `$ tail -f publications.log` lead; featured pinned with `★`; latest as log lines `[zenn] YYYY-MM-DD Title`; source tag color-coded; imports `publications.json` statically.
- [ ] i18n keys: `publications.title`, `.featured`, `.latest` (en/ja).
- [ ] Verify: type-check + visual, en/ja switch.

### Task 9: Hobbies, Archive, Contact sections

**Files:**

- Modify: `src/components/sections/HobbiesSection.tsx` (terminal panes)
- Modify: `src/components/sections/ArchiveSection.tsx` (`$ ls archive/` directory-listing links)
- Modify: `src/components/sections/ContactSection.tsx` (`$ ping matsubo`)

**Steps:**

- [ ] Rewrite all three; keys/links unchanged.
- [ ] Verify: type-check + visual.

### Task 10: Footer + Layout chrome

**Files:**

- Modify: `src/components/footer.tsx` (tmux status-bar style; keep theme/locale logic + SVG icons)
- Modify: `src/components/layout.tsx` (scanline overlay wrapper)
- Modify: `src/app/page.tsx` (loading state → terminal boot line)

**Steps:**

- [ ] Footer: status-bar segments (brand | links | theme/lang), unchanged handlers.
- [ ] Layout: add `.scanlines` fixed overlay (`aria-hidden`, `pointer-events-none`).
- [ ] Verify: type-check + visual; theme toggle + locale switch still work.

### Task 11: Final verification

**Steps:**

- [ ] `bunx tsc --noEmit` clean.
- [ ] `bun run build` succeeds (includes prebuild fetch + next-sitemap postbuild).
- [ ] Visual pass on `localhost:3000`: dark/light, en/ja, 375px mobile width, reduced-motion (emulate), all sections + footer.
- [ ] Contrast spot-check: accent-on-bg both themes (AA for text-size usage).
- [ ] Report to user for preview; no commit.
