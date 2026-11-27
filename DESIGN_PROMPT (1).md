# Design Prompt: "Slotly" Appointment Booking System (UI, theme, layout, animation, responsive behaviour)

Use this together with `FEATURE_PROMPT.md`. This file describes how every screen LOOKS and MOVES, exactly as the current code renders it. `FEATURE_PROMPT.md` describes data, APIs, business rules, security, long page copy (legal texts, FAQ answers, toasts) and tests. Where this file says "see FEATURE", the exact text or behaviour lives there.

Build the UI exactly as described. Do not simplify, skip sections, or substitute different colours, fonts, sizes, classes or animations. Every class string quoted here is the real class string from the source. When a sentence says "renders as", it describes the visible result in a browser, which sometimes differs from what a class name suggests (see sections 5.1 and 5.2: two global CSS rules override some Tailwind utilities, and the rebuild must keep that behaviour to look identical).

## Table of contents

0. How to use this prompt
1. Design direction and rules (as implemented)
2. Tech used for the UI
3. Fonts and how they are loaded
4. Design tokens: the complete `src/app/globals.css`
5. How the global CSS behaves (cascade facts, why each rule exists)
6. Shape, depth, colour usage and z-index map
7. Responsive system (breakpoints, global rules, per-screen summary, tap sizes)
8. Providers and route wrappers
9. Base UI components (`src/components/ui/*`)
10. Motion helpers (`src/components/motion/index.tsx`)
11. Global chrome: Logo, ThemeToggle, NavProgress, ScrollProgress, BackButton, ScrollTopButton, Navbar, Footer, site layout
12. Loading skeletons (`src/components/skeletons.tsx` and every `loading.tsx`)
13. Charts (`src/components/dashboard/charts.tsx`)
14. Home page (`/`), QuickBook, ClosingBand
15. Places list (`/places`) and place detail (`/places/[slug]`), BookingWidget, Calendar
16. About, FAQ, Contact, Legal pages
17. Auth pages (login, register, forgot, reset)
18. Account pages (My bookings, booking detail, cancel request, profile)
19. Booking success, booking failed, 404
20. Owner dashboard shell (sidebar, header, mobile drawer)
21. Dashboard pages and their components
22. Toasts and live updates (visual side only)
23. Dark mode checklist
24. Accessibility, hydration and quality checks
25. Register of code-vs-rule exceptions

---

## 0. How to use this prompt

- Read sections 1 to 7 first. They define the system (tokens, global CSS, breakpoints, rules). Sections 8 to 21 describe each component and page from top to bottom.
- Class strings are written in backticks. Tailwind CSS v4 default scale is used everywhere: spacing unit 0.25rem (4px), so `h-9` = 36px, `h-10` = 40px, `h-11` = 44px, `h-12` = 48px, `h-13` = 52px, `p-5` = 20px, `p-6` = 24px, `gap-1.5` = 6px. Radius: `rounded-md` = 6px, `rounded-lg` = 8px, `rounded` = 4px, `rounded-full` = pill/circle. Text: `text-[10px]`, `text-[11px]`, `text-xs` 12px, `text-sm` 14px, `text-[15px]`, `text-base` 16px, `text-lg` 18px, `text-xl` 20px, `text-2xl` 24px, `text-3xl` 30px, `text-4xl` 36px, `text-5xl` 48px, `text-6xl` 60px, `text-7xl` 72px.
- Icons are `lucide-react` components, named exactly as imported (for example `CalendarCheck2`, `ArrowRight`). Icon sizes are given as their classes (`h-4 w-4` = 16px).
- Text that is part of the visual design (eyebrows, button labels, step labels, empty-state lines, column headings) is quoted here. Long copy (FAQ answers, legal pages, toasts with dynamic values, validation messages) is in FEATURE; it is only quoted here when short.
- UI copy never uses em dashes or en dashes. Ranges are written with a spaced hyphen: "9:00 AM - 10:00 AM". Separators inside one line are a middle dot with spaces: " · ".
- Money is always printed with `formatINR(paise)` (Intl `en-IN`, currency INR, no decimals when the amount is whole rupees, otherwise 2), for example "₹500" or "₹1,250.50". Calendar dates (YYYY-MM-DD strings) are printed with `formatDateString` (short "Fri, 27 Nov 2026", long "Friday, 27 November 2026", or "27 Nov 2026" without weekday). Timestamps are printed with `fmtDate(d, pattern)` (default pattern "EEE, d MMM yyyy") and `fmtTime(d)` ("h:mm a") in the business time zone. See FEATURE for these helpers.

---

## 1. Design direction and rules (as implemented)

The site feels like a warm, editorial print layout, booking first. These are the rules the code follows. Where the code makes an exception, the exception is stated right under the rule and collected again in section 25.

1. **Layout.** Swiss-style 12-column grid on the public pages (`lg:grid-cols-12`) with asymmetric sections: a narrow 4- or 5-column text column beside a wide 7- or 8-column content column. Sections are separated by 1px horizontal rules (`border-t border-border`) and generous padding (`py-20`). Public content is centred in `max-w-6xl` (1152px) with `px-4` (16px) gutters.
2. **Typography.** DM Serif Display (one weight, 400, normal and italic) for headings and display numbers; Manrope for everything else; Geist Mono for booking codes, payment IDs and times in the owner schedule. The body uses tabular numerals so dates, times and prices line up. Accent words inside headings are serif italic in the accent colour (`<em class="text-accent">` or `<Scribble>`).
   - Exception (renders correctly anyway): several serif headings carry `font-bold`, `font-extrabold` or `tracking-tight` classes (FAQ h1, overview banner h1, AuthShowcase h2, Logo name, legal h1, auth h1s, account h1s, success/failed h1s, 404 h1, chart titles, "Today's schedule", FAQ numbers, "Analytics"). They still render at weight 400: on `h1`/`h2` an unlayered global rule forces `font-weight: 400` and `letter-spacing: -0.01em` (section 5.2), and on every `h1`, `h2` and `.font-display` element `font-synthesis: none` stops the browser from faking bold, because only weight 400 of the serif is loaded. Keep those classes as written; the result is regular-weight serif.
3. **Colours.** Off-white paper, charcoal ink and one accent, terracotta (`--accent`). No other brand colours. Status colours (success green, warning amber-brown, danger red) are used only for status and destructive actions.
4. **Borders.** Things are separated by 1px borders in `--border` (#e5e2dc light, #34322e dark). That is the default border colour for every element, set inside `@layer base` (section 5.1), so Tailwind border-colour utilities override it where the markup asks for another colour: form fields use `border-input`, focused fields `focus:border-primary` plus `ring-4 ring-primary/15`, the unscrolled navbar `border-transparent`, the open FAQ card `border-accent/50`, unread messages `border-primary/40`, danger panels `border-danger/40`, and hover states such as `hover:border-foreground/40` and `hover:border-primary/40` are visible.
5. **Cards only where they serve a purpose**: the booking widgets, place cards in the /places grid, form cards, dashboard panels, KPI cards. Lists with rules everywhere else (home popular places, facts lists, opening hours).
6. **Real photography** (owner uploads) or a typographic monogram. Never a generic icon standing in for a photo of a place. (Icons are used for functional UI: navigation, buttons, status, info lines, the dashboard category tile.)
7. **Shadows.** No shadows on cards, sections, the navbar or the account menu. Only these floating layers have a shadow: Dropdown panel (`shadow-2xl shadow-black/10`), DatePicker panel (`shadow-2xl shadow-black/10`), Modal dialog (`shadow-2xl`) and Tooltip (`shadow-lg`). The account menu panel and the chart tooltip have no shadow (border only).
8. **Animation.** Subtle transitions, CSS entrances for heroes, framer-motion scroll reveals, layout-animated pills. Small hover movements exist and are part of the look: buttons press to `scale(0.99)` on active; tactile day/slot buttons rise 1px on hover; some cards rise 2 to 4px on hover; images scale to 1.03 inside their frame; arrows nudge sideways; the logo tile tilts -6deg; the calendar day scales 1.12; the sidebar edge toggle scales 1.1; the scroll-to-top button rises 3px. Full list in section 25. There are no 3D tilts, magnetic buttons, shine sweeps, glows, confetti or parallax.
9. **Above-the-fold content and JavaScript.** The navbar, the route wrappers (`PageFade`), page heroes on the marketing pages (home hero, About hero, FAQ left column, place-detail left column, the centred `SectionHeading` when it is the page h1 on /places and /contact) and the auth forms use a pure CSS entrance (`.animate-enter`, `.enter-stagger`), so they are visible at first paint before JavaScript loads. All other animated content uses framer-motion with `initial={{ opacity: 0 }}` and stays invisible until hydration, including some content that is above the fold: the BackButton, AuthShowcase, StatCards, ChartCards, the dashboard Stagger lists, PlaceTabs panels, ScheduleEditor rows, the /places card grid, the FAQ accordion items, the Contact info cards and form, the Legal page header and article, the My bookings/profile/booking-detail Reveal blocks, the success/failed texts and AnimatedCheck, and the right column of the place detail page. Keep it exactly so.
10. **Buttons.** Solid fills, consistent sizes, `rounded-lg`. The accent (terracotta) fill is reserved for the main call to action of a screen.
11. **Booking first.** The real booking widget (QuickBook) is the home hero's right column.
12. **Never use:** gradients on brand elements (the only gradients are the skeleton shimmer and the revenue chart area fill), glows or blurred blobs (the only blur is `backdrop-blur` on the scrolled navbar, the BackButton, and the Modal/drawer backdrops), glassmorphism, gradient text (the legacy class `.text-gradient` is a solid colour), drop shadows on cards, 3D tilt, magnetic buttons, shine sweeps, floating badges, confetti, emojis, sparkle icons, dotted or grain textures, generic feature-icon grids, stat-counter marketing cards on public pages, rows of identical marketing cards.
13. **Small text and opacity.** Prefer `text-muted-foreground` for secondary text. The code applies opacity to small text in specific places (listed in section 25, for example the slot sub-labels, tab counts, booking-detail band labels, text on the charcoal bands); keep those exactly, do not add new ones.
14. **Hardcoded colours.** Only where listed in section 6.4. Everything else uses tokens.

---

## 2. Tech used for the UI

- Next.js 15 App Router, React 19, TypeScript. Tailwind CSS v4 with CSS-first configuration in `src/app/globals.css` (`@import "tailwindcss";`, `@theme inline`, `@custom-variant`). PostCSS plugin `@tailwindcss/postcss`. No `tailwind.config.js`.
- `cn()` helper = `twMerge(clsx(...))` (packages `clsx` and `tailwind-merge`).
- Dark mode by class: `@custom-variant dark (&:where(.dark, .dark *));` with `next-themes` (`attribute="class"`, `defaultTheme="system"`, `enableSystem`, `disableTransitionOnChange`). Dark mode is warm charcoal, never blue.
- `framer-motion` inside `<MotionConfig reducedMotion="user">` (framer animations respect the OS reduced-motion setting).
- `lenis` smooth scrolling (`duration: 1.1`, `smoothWheel: true`), skipped when the user prefers reduced motion; the instance is stored on `window.__lenis`.
- View Transitions API for the theme switch (circular reveal), with an instant fallback.
- `lucide-react` icons (functional UI only).
- `recharts` for the owner charts.
- `sonner` toasts: `<Toaster richColors position="top-center" closeButton toastOptions={{ className: "!rounded-lg" }} />`.
- Exact package versions are in FEATURE ("Stack and versions").

---

## 3. Fonts and how they are loaded

Loaded in `src/app/layout.tsx` with `next/font/google` (self-hosted at build time, no runtime request to Google):

```tsx
import { DM_Serif_Display, Geist_Mono, Manrope } from "next/font/google";

const sans = Manrope({ variable: "--font-manrope", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Editorial serif for headings (one weight, with italics for accent words).
const serif = DM_Serif_Display({ variable: "--font-dmserif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
```

- `<html lang="en" suppressHydrationWarning>`.
- `<body className={`${sans.variable} ${geistMono.variable} ${serif.variable} min-h-screen font-sans antialiased`} suppressHydrationWarning>` wrapping `<Providers>{children}</Providers>`.
- Font stacks (from `@theme inline`): `--font-sans: var(--font-manrope), ui-sans-serif, system-ui, sans-serif`; `--font-mono: var(--font-geist-mono), ui-monospace, monospace`; `--font-display: var(--font-dmserif), Georgia, serif`. Utilities: `font-sans`, `font-mono`, `font-display`.
- `h1` and `h2` always use the serif through a global rule (section 4), even without `font-display`. `h3` and below use Manrope unless they carry `font-display`.
- Root metadata (visual parts only): title default "{name} - Book appointments in seconds", template "%s · {name}" (the separator is a middle dot). Page titles are listed in FEATURE.

---

## 4. Design tokens: the complete `src/app/globals.css`

Reproduce this file exactly (order matters, and the custom rules must stay OUTSIDE any `@layer`, see section 5). The only change from the source is that a comment's decorative box-drawing characters are written here as plain hyphens.

```css
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));

:root {
  --background: #faf9f6;
  --foreground: #1a1a1a;
  --card: #ffffff;
  --card-foreground: #1a1a1a;
  --muted: #f2f0eb;
  --muted-foreground: #5c5a55;
  --border: #e5e2dc;
  --input: #d6d2ca;
  --primary: #1a1a1a;
  --primary-foreground: #faf9f6;
  --accent: #bf532d;
  --accent-foreground: #ffffff;
  --ring: #bf532d;
  --success: #2f6b3f;
  --warning: #8a5210;
  --danger: #b3261e;
  --glass: #ffffff;
  --band: #1a1a1a;
}

.dark {
  --background: #161514;
  --foreground: #edeae4;
  --card: #1e1d1b;
  --card-foreground: #edeae4;
  --muted: #262522;
  --muted-foreground: #a8a39a;
  --border: #34322e;
  --input: #47443e;
  --primary: #edeae4;
  --primary-foreground: #161514;
  --accent: #e07a55;
  --accent-foreground: #161514;
  --ring: #e07a55;
  --success: #7bc58f;
  --warning: #e0a050;
  --danger: #f08a80;
  --glass: #1e1d1b;
  --band: #23211e;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-ring: var(--ring);
  --color-success: var(--success);
  --color-warning: var(--warning);
  --color-danger: var(--danger);
  --color-glass: var(--glass);
  --color-band: var(--band);
  --font-sans: var(--font-manrope), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, monospace;
  --font-display: var(--font-dmserif), Georgia, serif;
  --animate-float: float 7s ease-in-out infinite;
  --animate-marquee: marquee 40s linear infinite;
  @keyframes float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-8px); }
  }
  @keyframes marquee {
    from { transform: translateX(0); }
    to { transform: translateX(-50%); }
  }
  --animate-shimmer: shimmer 1.8s linear infinite;
  --animate-spin-slow: spin 12s linear infinite;
  @keyframes shimmer {
    from { background-position: -200% 0; }
    to { background-position: 200% 0; }
  }
}

/*
 * Entrance animation in pure CSS: it starts at first paint, before JavaScript loads,
 * so headings are never hidden while the page hydrates (keeps Largest Contentful Paint fast).
 */
@keyframes enter {
  from { opacity: 0; transform: translateY(var(--enter-y, 14px)); }
  to { opacity: 1; transform: none; }
}
/*
 * fill-mode `backwards` (not `both`): the start state applies during any delay, and nothing stays
 * applied once the animation ends. A transform left applied would turn the element into the containing
 * block and stacking context for every `position: fixed` child (dialogs, overlays), trapping them.
 */
.animate-enter {
  animation: enter 0.5s cubic-bezier(0.22, 1, 0.36, 1) backwards;
}
/* Children enter one after another (auth forms). */
.enter-stagger > * {
  animation: enter 0.45s cubic-bezier(0.22, 1, 0.36, 1) backwards;
  --enter-y: 16px;
}
.enter-stagger > :nth-child(2) { animation-delay: 70ms; }
.enter-stagger > :nth-child(3) { animation-delay: 140ms; }
.enter-stagger > :nth-child(4) { animation-delay: 210ms; }
.enter-stagger > :nth-child(5) { animation-delay: 280ms; }
.enter-stagger > :nth-child(6) { animation-delay: 350ms; }
.enter-stagger > :nth-child(n + 7) { animation-delay: 420ms; }

/*
 * Default border colour, inside the base layer so Tailwind's border-colour utilities
 * (border-input, border-primary, border-danger/40, hover/focus borders, border-transparent) override it.
 * Unlayered, this rule would beat every utility and those classes would have no effect.
 */
@layer base {
  *, ::before, ::after, ::backdrop, ::file-selector-button {
    border-color: var(--border);
  }
}

html {
  scroll-behavior: auto;
}

body {
  background: var(--background);
  color: var(--foreground);
  -webkit-font-smoothing: antialiased;
}

::selection {
  background: color-mix(in oklab, var(--primary) 35%, transparent);
}

/* Headings use the editorial serif (single weight: never synthesize bold) */
h1, h2 {
  font-family: var(--font-dmserif), Georgia, serif;
  font-weight: 400;
  letter-spacing: -0.01em;
}
h1, h2, .font-display {
  font-synthesis: none;
}
/* Dates, times and prices line up */
body {
  font-variant-numeric: tabular-nums;
  /*
   * Long words (place names, emails, URLs, IDs) wrap instead of pushing a layout wider than the screen.
   * Text still breaks at spaces first; a word is only split when it cannot fit on a line by itself.
   * `anywhere` (unlike `break-word`) also lets flex and grid items shrink below their longest word.
   * Labels, badges and buttons that must stay on one line use `whitespace-nowrap` or `truncate`.
   */
  overflow-wrap: anywhere;
}

/* Brand helpers: solid colours, no gradients */
.text-gradient {
  color: var(--primary);
}

.bg-brand {
  background-color: var(--primary);
  color: var(--primary-foreground);
}

.glass {
  background: var(--card);
}



.skeleton {
  background: linear-gradient(90deg, var(--muted) 25%, color-mix(in oklab, var(--muted) 50%, var(--card)) 50%, var(--muted) 75%);
  background-size: 200% 100%;
  animation: var(--animate-shimmer);
}

/* Lenis smooth scroll */
html.lenis, html.lenis body { height: auto; }
.lenis.lenis-smooth { scroll-behavior: auto !important; }
.lenis.lenis-smooth [data-lenis-prevent] { overscroll-behavior: contain; }

/* Theme switch: circular reveal via View Transitions API */
::view-transition-old(root),
::view-transition-new(root) {
  animation: none;
  mix-blend-mode: normal;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

/* While the mobile booking bar is open, the scroll-to-top button sits above it instead of covering "Pay". */
.scroll-top-btn { transition: bottom 0.2s ease; }
@media (max-width: 1023.98px) {
  html[data-bottom-bar] .scroll-top-btn { bottom: 6.25rem; }
}

/* Native date input icon in dark mode */
.dark input[type="date"]::-webkit-calendar-picker-indicator,
.dark input[type="time"]::-webkit-calendar-picker-indicator {
  filter: invert(1);
}

/* Pointer cursor on everything clickable (Tailwind v4 no longer sets it on buttons) */
@layer base {
  a[href],
  button:not(:disabled),
  [role="button"]:not([aria-disabled="true"]),
  [role="switch"],
  [role="radio"],
  [role="tab"],
  select:not(:disabled),
  summary,
  label[for],
  input[type="checkbox"]:not(:disabled),
  input[type="radio"]:not(:disabled),
  input[type="date"]:not(:disabled),
  input[type="time"]:not(:disabled),
  input[type="file"]:not(:disabled),
  .recharts-sector,
  .recharts-bar-rectangle {
    cursor: pointer;
  }
  button:disabled,
  select:disabled,
  input:disabled,
  [aria-disabled="true"] {
    cursor: not-allowed;
  }
}

/* Prevent decorative blobs from causing horizontal scroll */
html, body { overflow-x: clip; }

/* -- Scrollbars: hidden everywhere (scrolling still works with wheel, touch, keyboard) -- */
* { scrollbar-width: none; -ms-overflow-style: none; }
*::-webkit-scrollbar { display: none; width: 0; height: 0; }
```

### 4.1 Token reference (what each token is for)

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--background` | #faf9f6 | #161514 | page background (body), Logo dot ring (`border-background`, but see 5.1) |
| `--foreground` | #1a1a1a | #edeae4 | body text, headings |
| `--card` | #ffffff | #1e1d1b | cards, panels, inputs, dropdown/date panels, modal, navbar when scrolled (`bg-card/95`) |
| `--card-foreground` | #1a1a1a | #edeae4 | text in `Card` (unused component) |
| `--muted` | #f2f0eb | #262522 | hover fills (`hover:bg-muted`), monogram background, secondary button, active nav pill, skeleton base, receipt footer (`bg-muted/50`) |
| `--muted-foreground` | #5c5a55 | #a8a39a | secondary text, eyebrows, labels, icons, chart axis text |
| `--border` | #e5e2dc | #34322e | EVERY border on the site (section 5.1), dividers, hairlines `h-px bg-border` |
| `--input` | #d6d2ca | #47443e | Switch track when off (`bg-input`). Input borders reference it (`border-input`) but render as `--border` |
| `--primary` | #1a1a1a | #edeae4 | charcoal (light) / bone (dark) solid fills: primary button, selected day/slot, `.bg-brand` tiles, active pills, progress bars, focus ring tint `ring-primary/15`, links `text-primary` |
| `--primary-foreground` | #faf9f6 | #161514 | text on primary fills |
| `--accent` | #bf532d | #e07a55 | terracotta: main CTAs, italic accent words, eyebrow hairline, step numerals, KPI top hairline, sidebar active marker, logo dot, revenue chart, link underline colour |
| `--accent-foreground` | #ffffff | #161514 | text on accent fills |
| `--ring` | #bf532d | #e07a55 | keyboard focus ring of `Button` (`focus-visible:ring-2 ring-ring`) |
| `--success` | #2f6b3f | #7bc58f | success badges, success buttons, 70% refund tile, success icons |
| `--warning` | #8a5210 | #e0a050 | warning badges, 50% refund tile |
| `--danger` | #b3261e | #f08a80 | danger badges and buttons, log out, closed days, sidebar count pills, error text |
| `--glass` | #ffffff | #1e1d1b | legacy alias of card (`.glass` class = `background: var(--card)`) |
| `--band` | #1a1a1a | #23211e | the always-dark bands: home/About closing band, FAQ help card, AuthShowcase, dashboard welcome banner (`bg-band`) |

The terracotta was deepened from #C85A32 to #bf532d so white text on it passes WCAG AA. Note that `--band` stays dark in both themes while `--primary` inverts (light in dark mode), so `.bg-brand` elements become light tiles with dark text in dark mode, while `bg-band` elements stay charcoal.

### 4.2 Custom classes and utilities (complete list)

- `.animate-enter`: CSS entrance, 0.5s, `cubic-bezier(0.22, 1, 0.36, 1)`, fill-mode `backwards`, from `opacity: 0; transform: translateY(var(--enter-y, 14px))` to `opacity: 1; transform: none`. The offset is set per element with the custom property `--enter-y` (inline style). Delay is set per element with inline `animation-delay`.
- `.enter-stagger > *`: same keyframes, 0.45s, `--enter-y: 16px`, delays 0, 70, 140, 210, 280, 350ms for children 1 to 6 and 420ms for the 7th onwards.
- `.bg-brand`: `background-color: var(--primary); color: var(--primary-foreground)` (charcoal tile with off-white text in light; bone tile with dark text in dark).
- `.text-gradient`: legacy name, a solid `color: var(--primary)`. Used for the second half of the /places and /contact h1s.
- `.glass`: legacy name, `background: var(--card)`. Used on the mobile nav menu panel and the dashboard header.
- `.skeleton`: shimmer placeholder (see 5.6).
- `.scroll-top-btn`: marker class on the ScrollTopButton; transitions `bottom` over 0.2s ease.
- Theme animation tokens: `animate-shimmer` (used), `animate-float`, `animate-marquee`, `animate-spin-slow` (defined, currently unused; keep them).
- Keyframes: `enter` (top level), `shimmer`, `float`, `marquee` (inside `@theme`), plus Tailwind's built-in `spin` (used by `animate-spin` on the button spinner).

---

## 5. How the global CSS behaves

Tailwind v4 places its preflight in `@layer base` and all utilities in `@layer utilities`. In the CSS cascade, unlayered declarations beat layered declarations regardless of specificity, and `utilities` beats `base`. Most custom rules in `globals.css` are unlayered on purpose (they style elements that carry no competing utility). Two rules need care:

### 5.1 Default border colour (in `@layer base`)

The default `border-color: var(--border)` for `*, ::before, ::after, ::backdrop, ::file-selector-button` sits **inside `@layer base`**, after Tailwind's preflight. This makes `--border` the colour of every border and divider that does not say otherwise, while every Tailwind border-colour utility still works. (An earlier version had this rule unlayered; then `border-input`, `border-primary`, `border-transparent`, `border-danger/40`, `border-accent/50` and all hover/focus border colours silently had no effect. Do not put it outside the layer.) What renders:

- Inputs, textareas, Dropdown and DatePicker triggers: `border-input` (#d6d2ca light / dark token) at rest; focused or open: `border-primary` plus `ring-4 ring-primary/15`.
- Navbar: `border-transparent` at the top of the page (no visible outline); after 12px of scroll a 1px `--border` outline with `bg-card/95 backdrop-blur-xl`.
- Hover borders are visible: `hover:border-foreground/40` on tactile day/slot buttons, filters and outline buttons; `hover:border-primary/40` on cards and rows; `hover:border-foreground/50` where used.
- Selected day and slot buttons: `border-primary bg-primary` (the border matches the solid fill).
- "How it works" step rules `border-t-2 border-foreground` and About value rules `border-t border-foreground` render in the foreground (charcoal) colour.
- FAQ open card `border-accent/50` (with the 3px accent bar); unread message `border-primary/40`; PendingRefunds and FailedEmails panels, their icon tiles and the cancel button `border-danger/40`; sidebar `kbd` `border-current/30`; Logo dot ring `border-background`.
- `divide-*` dividers use `--border` unless a divide colour is given.

### 5.2 `h1` and `h2` are always regular-weight serif with -0.01em tracking

`h1, h2 { font-family: var(--font-dmserif), Georgia, serif; font-weight: 400; letter-spacing: -0.01em; }` is unlayered, so it overrides `font-bold`, `font-extrabold`, `font-semibold` and `tracking-tight` on any `h1`/`h2` (verified: an `h1.font-bold.tracking-tight` computes weight 400 and letter-spacing -0.16px at 16px). Font size, colour and line-height utilities still apply (they are not set by the rule). For `h3` and other elements that use `font-display` with a weight class, the weight is set but `font-synthesis: none` plus the single loaded weight make the glyphs render regular.

### 5.3 Overflow and wrapping

- `body { overflow-wrap: anywhere; }`: long words (emails, booking codes, URLs, place names) break instead of widening the layout; flex and grid children can shrink below their longest word. Elements that must stay on one line use `whitespace-nowrap` or `truncate` (badges, buttons, table cells with dates/amounts, nav labels).
- `html, body { overflow-x: clip; }`: no horizontal page scroll at any width, and unlike `hidden`, `clip` does not create a scroll container, so `position: sticky` (FAQ column, booking summary, dashboard sidebar/header) keeps working.
- Scrollbars are hidden everywhere (`scrollbar-width: none`, `-ms-overflow-style: none`, `::-webkit-scrollbar { display: none; width: 0; height: 0 }`); wheel, touch and keyboard scrolling still work. Inner scroll areas (Dropdown list, slot grid, selected-slot list, revenue table, Modal) carry `data-lenis-prevent` so Lenis does not hijack them, and the rule `.lenis.lenis-smooth [data-lenis-prevent] { overscroll-behavior: contain; }` stops scroll chaining.

### 5.4 Why the CSS entrance uses `animation-fill-mode: backwards`

`backwards` applies the `from` state (invisible, offset) during any `animation-delay`, so delayed items do not flash before they animate, and then leaves nothing applied after the animation ends. With `forwards`/`both`, a transform animation would stay in effect forever, and an element with an active transform becomes the containing block and stacking context for every `position: fixed` descendant (dialogs, overlays, the mobile pay bar), trapping them inside the animated wrapper. Since `PageFade` wraps every page, this would break all fixed UI.

### 5.5 Reduced motion

- CSS: under `prefers-reduced-motion: reduce`, all animations and transitions (including pseudo-elements) get `0.01ms !important` duration and a single iteration. The entrances therefore jump to their end state, and the skeleton shimmer becomes static.
- framer-motion: `MotionConfig reducedMotion="user"` disables transform/layout animations for those users.
- Lenis is not created, the theme toggle switches instantly (no View Transition), and the ScrollTopButton falls back to `window.scrollTo({ top: 0, behavior: "smooth" })`.

### 5.6 Skeleton shimmer

`.skeleton { background: linear-gradient(90deg, var(--muted) 25%, color-mix(in oklab, var(--muted) 50%, var(--card)) 50%, var(--muted) 75%); background-size: 200% 100%; animation: var(--animate-shimmer); }` with `@keyframes shimmer { from { background-position: -200% 0 } to { background-position: 200% 0 } }`, 1.8s linear infinite. The `Skeleton` component adds `rounded-lg` by default.

### 5.7 Other global rules

- `html { scroll-behavior: auto; }` (Lenis handles smoothness); Lenis rules `html.lenis, html.lenis body { height: auto; }` and `.lenis.lenis-smooth { scroll-behavior: auto !important; }`.
- `::selection` background is the primary colour at 35% (charcoal tint in light, bone tint in dark).
- `::view-transition-old(root), ::view-transition-new(root) { animation: none; mix-blend-mode: normal; }` so the only theme-switch animation is the clip-path circle.
- Dark mode: native date and time picker icons are inverted (`filter: invert(1)`); the only native time inputs are in the ScheduleEditor.
- Cursor: `pointer` on links, enabled buttons, `[role=button]` (unless `aria-disabled="true"`), switches, radios, tabs, enabled selects, `summary`, `label[for]`, enabled checkbox/radio/date/time/file inputs, Recharts pie sectors and bars. `not-allowed` on disabled buttons, selects, inputs and `[aria-disabled="true"]`.
- Mobile pay bar: while any slot is selected in the BookingWidget, `<html>` gets the attribute `data-bottom-bar` (empty value). Below 1024px (`max-width: 1023.98px`) the rule `html[data-bottom-bar] .scroll-top-btn { bottom: 6.25rem; }` lifts the scroll-to-top button from 24px to 100px above the bottom edge, animated by `.scroll-top-btn { transition: bottom 0.2s ease; }`, so it never covers the "Pay" button.

---

## 6. Shape, depth, colour usage and z-index

### 6.1 Radius

- `rounded-lg` (8px): cards, panels, buttons, inputs, dropdown/date panels and their options, modal, nav pills, sidebar items, tiles (logo, initials, icon tiles), tabs and segmented controls, toasts (`!rounded-lg`), calendar and date-picker day cells, skeletons.
- `rounded-md` (6px): QuickBook day buttons, QuickBook/BookingWidget slot buttons, week-navigation buttons, thumbnails in the home list, selected-slot chips, dashboard KPI/panel icon tiles (`h-9 w-9 rounded-md`), dashboard place category tile, password toggle hit area, tooltip, date-picker clear button.
- `rounded-full`: badges, the logo dot, category pills on /places, the FAQ "+" circle, the ScrollTopButton, the sidebar edge toggle, sidebar count pills and dots, Switch track and knob, the booking-detail badge wrapper, eyebrow bars that use `h-0.5 rounded-full` (FAQ, overview banner), the sliding underline in PlaceTabs, donut skeleton.
- `rounded` (4px): calendar legend swatches, donut legend swatches, `kbd`.
- `rounded-r-full`: the sidebar active marker.

### 6.2 Depth

No shadows except the four floating layers listed in rule 1.7. `Card` declares `shadow-black/[0.03]` but no shadow size, so it renders no shadow (and `Card` is currently unused).

### 6.3 Accent (terracotta) is used for

Navbar "Book now" button; QuickBook "Continue" link and the "Show {date}" jump links; BookingWidget "Pay ₹X" buttons (desktop and mobile); ClosingBand "See availability"; FAQ help card "Contact us" button and icon tile; AuthShowcase dot and icon tiles; dashboard "Review tickets" button; italic accent words in headings (`<em class="text-accent">`, `Scribble`); the 24px eyebrow hairline (`h-px w-6 bg-accent`) and the 20px eyebrow bar (`h-0.5 w-5 rounded-full bg-accent`); link underlines (`underline decoration-accent decoration-2 underline-offset-4`, hover `text-accent`); home "How it works" numerals; popular-place name hover and "Book" label; PlaceCard name hover and arrow; KPI top hairline; sidebar active marker; logo dot; FAQ open-card left bar and "+" circle; "Upcoming closures" icon; theme toggle Moon icon; revenue chart line and fill; the Overview schedule contact link hover (`hover:text-accent`); text selection is NOT accent (it is primary). Accent is never used for body text.

### 6.4 Hardcoded colours (complete list)

- ClosingBand text `text-[#faf9f6]` on `bg-band`.
- `text-white` and white alphas on the always-dark bands: FAQ help card (`text-white`, `text-white/75`, link `text-white/80 hover:text-white`), AuthShowcase (`text-white`, `/80`, `/75`, `/70`, `/60`), Overview banner (`text-white`, eyebrow `text-white/70`, summary `text-white/75`, secondary button `border-white/20 bg-white/10 text-white hover:bg-white/15`).
- Booking detail: the status badge sits in a `rounded-full bg-white px-1 py-0.5` wrapper on the `bg-brand` band.
- Danger and success buttons and sidebar count pills: `text-white dark:text-slate-950`.
- Switch knob `bg-white`.
- Theme toggle Sun icon `text-amber-500`.
- Modal and drawer backdrops `bg-black/50`; panel shadows `shadow-black/10`.
- Razorpay checkout theme colour `#bf532d` (light accent, also in dark mode).
- Google "G" in the Google button: single path filled `#EA4335`.
- Native `Select` component (currently unused): chevron SVG stroke `#8b8fa8`.
- Charts: hex values in section 13.

### 6.5 z-index map

| Layer | z-index | Notes |
|---|---|---|
| Tooltip | `z-[100]` | portal on body, `position: fixed` |
| NavProgress bar | `z-[90]` | `fixed inset-x-0 top-0 h-[3px]` |
| Modal | `z-[80]` | portal on body |
| ScrollProgress bar | `z-[70]` | `fixed inset-x-0 top-0 h-[3px]` |
| ScrollTopButton | `z-[60]` | `fixed bottom-6 right-6` |
| Navbar header, Dropdown/DatePicker panels, dashboard mobile drawer panel | `z-50` | |
| Mobile pay bar, dashboard sidebar (`sticky`), drawer backdrop | `z-40` | |
| Dashboard header | `z-30` | `sticky top-0` |
| Site BackButton row, sidebar edge toggle | `z-10` | |

---

## 7. Responsive system

### 7.1 Breakpoints

Tailwind defaults, mobile first (`sm:` applies at that width and above): `sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px, `2xl` 1536px. `2xl` is not used anywhere. `max-xl:` (below 1280px) is used by the dashboard Table, `sm:max-xl:` and `lg:max-xl:` for its card columns. One raw media query exists: `@media (max-width: 1023.98px)` for the pay-bar lift.

Supported range: phones from 320px wide up to 2560px desktops, in portrait and landscape. At every width there is no horizontal page scroll, no clipped controls and no text overflowing its box. Public pages cap content at `max-w-6xl` (1152px) centred, so wide screens show more paper around the same column. The dashboard main area is fluid (no max width) except Messages, New place and Edit place, which cap at `max-w-4xl` (896px).

### 7.2 Global responsive rules (all in the current code)

1. Grids that set columns only from a breakpoint also declare a base `grid-cols-1` (for example `grid grid-cols-1 gap-10 lg:grid-cols-12`, `grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3`). Grids whose base is intentionally multi-column declare it (`grid-cols-2 sm:grid-cols-4`, `grid-cols-3 sm:grid-cols-4`, `grid-cols-2 sm:grid-cols-3`, `grid-cols-7`). Single exception: the `SkStatCards` skeleton uses `grid gap-4 sm:grid-cols-2 ...` with no base column class (it holds no text, so it cannot overflow).
2. `body { overflow-wrap: anywhere; }` (5.3).
3. `html, body { overflow-x: clip; }` (5.3).
4. Above-the-fold entrances use `.animate-enter` / `.enter-stagger` with `animation-fill-mode: backwards` (5.4).
5. `Modal` is rendered through `createPortal(..., document.body)` after mount, so it always covers the full viewport, above sticky headers, whatever transforms its parents have. On phones it is a bottom sheet (`items-end`), from `sm` a centred dialog (`sm:items-center`).
6. The BookingWidget mobile pay bar is rendered through `createPortal(..., document.body)` after mount (so the animated `PageFade`/`Reveal` ancestors cannot turn `position: fixed` into "fixed to the widget"); it is `lg:hidden`, and while it is open `html[data-bottom-bar]` lifts `.scroll-top-btn` to `bottom: 6.25rem` below 1024px. A spacer `div.h-16.lg:hidden` (64px) is added under the widget while slots are selected so the bar never covers content.
7. Dashboard `PageHeader`: the title column is `min-w-0` (long place names wrap instead of pushing the action off screen) and the action wrapper is `shrink-0`; the row stacks (`flex-col gap-4`) below `sm` and becomes `sm:flex-row sm:items-end sm:justify-between`.
8. ScheduleEditor time inputs: `h-10 min-w-0 flex-1 sm:w-32 sm:flex-none` inside a wrapper `flex w-full min-w-0 items-center gap-2 sm:w-auto`. Below 640px the two time fields share one full-width row; from 640px they are fixed 128px fields.
9. Dashboard `Table` is a real table only at `xl` (1280px) and above. Below `xl` the header row is hidden (`max-xl:hidden`) and every row becomes a card grid of labelled fields: 1 column below 640px, 2 columns from 640px, 3 columns from 1024px, each field preceded by its label from `data-label` via `::before`. No horizontal scroll at any width.
10. Navbar: the link list shows from `md` (768px); below `md` a hamburger toggles a stacked menu panel. The "Log in"/"Book now" pair or the account button shows from `sm` (640px).
11. Dashboard: the fixed sidebar shows from `lg` (1024px). Below `lg` an "Open menu" button opens a slide-in drawer.
12. Minimum tap sizes: primary controls are 36px or more (`Button` sm 36px, md 44px, lg 52px, icon 40px; inputs 44px; theme toggle 40px; navbar hamburger 40px; ScrollTopButton 48px; password show/hide `h-9 w-9` 36px square hit area; QuickBook day buttons are full-height tiles). Small inline targets meet the 24px minimum: dashboard booking-code links use `inline-flex min-h-6 items-center` (24px); the sidebar edge toggle is 28px (`h-7 w-7`). Known smaller targets that exist in the code: the DatePicker clear "X" (`p-0.5` around a 14px icon, 18px) and the selected-slot chip remove "X" (`p-0.5` around a 16px icon, 20px).

### 7.3 Per-screen summary of what changes at each breakpoint

| Screen / component | Base (from 320px) | sm 640 | md 768 | lg 1024 | xl 1280 |
|---|---|---|---|---|---|
| Navbar | logo, theme toggle, hamburger | + Log in/Book now or account button | link list shown, hamburger hidden | | |
| Footer | 1 column | bottom bar becomes a row | 5-column grid, brand spans 2 | | |
| Home hero | stacked, h1 48px, `pt-6` | h1 60px, `pt-10` | | 12-col: text 5 / QuickBook 7, `gap-10` | |
| QuickBook | sections `p-5`, day gap 6px, 3 slot columns, receipt stacked | `p-6`, day gap 8px, 4 slot columns, receipt in a row | | | |
| Home popular rows | thumb 88px + text; price row spans below | thumb 120px + text + price column on the right, gap 24px | | section grid 4 / 8 | |
| How it works | 1 column | 3 columns | | 4 / 8 | |
| Cancellations cells | 1 column | 2 columns | | 4 / 8 | |
| Closing band | stacked, `px-8`, h2 36px | `px-12`, h2 48px | | row, bottom aligned | |
| /places grid | 1 column | 2 columns | | 3 columns | |
| Place detail hero | stacked, h1 48px, facts 2x2 | h1 60px, facts 4 in a row with vertical rules | | 7 / 5 columns | |
| BookingWidget | stacked; slots 2 columns; pay bar at bottom | slots 3 columns | calendar and slots side by side | summary column 340px, sticky; pay bar hidden | |
| About | stacked | values 2 columns | | 7 / 5 hero, right column `pt-16`; 4 / 8 values | |
| FAQ | stacked, h1 36px, cards `p-5` | h1 48px, cards `p-6`, bigger questions | | 380px sticky left column + accordion, `gap-16` | |
| Contact | stacked, form `p-6`, name/email stacked, full-width submit | form `p-8`, name/email side by side, auto-width submit | | info 1fr / form 1.6fr | |
| Legal | article `p-6`, refund tiles stacked | article `p-10`, tiles side by side | | | |
| Auth | single column, `px-6`, no showcase | `px-12`, register fields in pairs | | 2 columns: form + sticky charcoal showcase | |
| My bookings rows | stacked tile/text/amount | one row | | | |
| Booking detail info | 1 column | 2 columns | | | |
| Modal | bottom sheet | centred | | | |
| Dashboard shell | header `px-4`, main `p-4`, drawer | header `px-8`, main `p-8` | | sidebar 264/84px, greeting text shown | |
| Dashboard PageHeader | stacked, h1 36px | row, h1 48px | | | |
| Overview banner | `px-6 py-8`, h1 30px, stacked | `px-10 py-10`, h1 36px | | text and buttons in one row | |
| KPI cards | 1 column | 2 columns | | | 4 columns |
| Charts | stacked | | donut and legend side by side | legend 2 columns | revenue and bookings side by side |
| Today's schedule rows | time + details; contact, amount, status stacked under details | | 5 aligned columns | | |
| Dashboard tables | 1-column cards | 2-column cards | | 3-column cards | real table |
| FilterBar | search full width (min 256px), dropdowns full width | dropdowns 224px | | | |
| Payments stats | 1 column | 3 columns | | | |
| Dashboard places | 1 column | | 2 columns | | 3 columns |
| PlaceForm | 1 column | number fields 2 columns | text pairs 2 columns | number fields 4 columns | |
| ScheduleEditor | times share a full row | times 128px each | | | |
| BlockedDates | form stacked; list 1 column | form `220px / 1fr / auto`; list 2 columns | | | |
| Pending refunds / failed emails rows | stacked | (failed emails header becomes a row) | grid columns | | |

Landscape phones (for example 740x360) fall in the `sm` or `md` column of this table; nothing depends on height except the auth showcase (`h-screen`, only from `lg`), the dashboard sidebar (`h-screen`, only from `lg`) and the Modal (`max-h-[90vh]`, scrolls inside).

---

## 8. Providers and route wrappers

### 8.1 `src/components/providers.tsx`

Order: `SessionProvider` > `ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange` > `MotionConfig reducedMotion="user"` > (`SmoothScroll`, `NavProgress`, `{children}`, `Toaster`).

- `SmoothScroll` (renders nothing): if `matchMedia("(prefers-reduced-motion: reduce)")` matches, does nothing. Otherwise creates `new Lenis({ duration: 1.1, smoothWheel: true })`, stores it on `window.__lenis`, drives it with a `requestAnimationFrame` loop, and destroys it on unmount (also clearing `window.__lenis`).
- `Toaster`: `richColors position="top-center" closeButton toastOptions={{ className: "!rounded-lg" }}`.

### 8.2 Route groups and wrappers

- `src/app/(site)/layout.tsx` (public and customer pages): `<ScrollProgress />`, `<Navbar />`, `<main className="min-h-[70vh] pt-24">` containing first a BackButton row `<div className="relative z-10 mx-auto max-w-6xl px-4"><BackButton /></div>` and then the page, then `<Footer />` and `<ScrollTopButton />`. The page background is the plain `--background` paper (no washes, no glows). `pt-24` (96px) clears the fixed navbar (12px gap + 64px bar + spacing).
- `src/app/(site)/template.tsx` and `src/app/dashboard/template.tsx`: `<PageFade>{children}</PageFade>`, a plain `<div class="animate-enter">`. Templates re-mount on every navigation, so the 0.5s fade-and-rise (14px) replays on each page change. It is CSS only, so content is visible at first paint.
- `src/app/(auth)/layout.tsx`: no navbar, footer, BackButton or progress bar (section 17).
- `src/app/dashboard/layout.tsx`: wraps pages in `DashboardShell` (section 20).
- `src/app/not-found.tsx`: rendered inside the root layout only, so the 404 view has no navbar or footer (section 19.3).

---

## 9. Base UI components (`src/components/ui/*`)

### 9.1 Button (`button.tsx`)

Exports `Button` (forwardRef `<button>`), `LinkButton` (Next `<Link>` with the same look) and `buttonClasses(variant = "primary", size = "md", className?)`.

- Base classes: `group/btn relative inline-flex items-center justify-center gap-2 overflow-hidden font-medium whitespace-nowrap transition-colors duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50`.
- Variants:
  - `primary` (default): `bg-primary text-primary-foreground font-semibold hover:bg-primary/85`.
  - `accent`: `bg-accent text-accent-foreground font-semibold hover:bg-accent/90`.
  - `secondary`: `bg-muted text-foreground hover:bg-muted/70`.
  - `outline`: `border border-input bg-card text-foreground hover:border-foreground/40 hover:bg-muted` (`--input` border at rest; on hover the border darkens to `foreground/40` and the fill turns muted).
  - `ghost`: `hover:bg-muted text-foreground`.
  - `danger`: `bg-danger text-white dark:text-slate-950 hover:bg-danger/90`.
  - `success`: `bg-success text-white dark:text-slate-950 hover:bg-success/90`.
- Sizes: `sm` `h-9 px-3.5 text-sm rounded-lg` (36px); `md` (default) `h-11 px-5 text-sm rounded-lg` (44px); `lg` `h-13 px-7 text-base rounded-lg` (52px); `icon` `h-10 w-10 rounded-lg`.
- `loading` prop: prepends `<Loader2 className="h-4 w-4 animate-spin" />` and disables the button. This is the only place a spinner appears on the site.
- States: hover changes the fill only (no lift, no glow, no offset shadow); active presses to 99%; keyboard focus shows a 2px terracotta ring offset 2px from the page background; disabled is 50% opacity with no pointer events.
- `group/btn` lets icons react to the button hover (for example the FAQ "Contact us" arrow `group-hover/btn:translate-x-1`, the contact "Send" icon `group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5`).

### 9.2 Inputs (`input.tsx`)

- Shared field class: `w-full rounded-lg border border-input bg-card px-4 text-sm text-foreground placeholder:text-muted-foreground/70 transition-all duration-200 outline-none focus:border-primary focus:ring-4 focus:ring-primary/15 disabled:opacity-60`. Visible result: white (dark: #1e1d1b) field with a `--border` outline; focus adds a soft 4px primary ring at 15% (charcoal tint in light, bone tint in dark); disabled 60% opacity.
- `Input`: field + `h-11` (44px).
- `Textarea`: field + `min-h-28 py-3` (112px minimum).
- `Select` (native, exported but currently unused): field + `h-11 cursor-pointer appearance-none bg-[length:16px] bg-[right_14px_center] bg-no-repeat pr-10` with an inline SVG chevron background, stroke `#8b8fa8`.
- `Label`: `mb-1.5 block text-sm font-medium text-foreground`.
- `Field({ label, hint, error, children, className })`: wraps one control. Generates an id with `useId()` (uses the child's own `id` if it has one), renders `<Label htmlFor={id}>`, clones the child with `id`, `aria-describedby="{id}-desc"` when a hint or error exists, and `aria-invalid` when there is an error. Below the control: error `<p id="{id}-desc" className="mt-1.5 text-xs text-danger">` or hint `<p id="{id}-desc" className="mt-1.5 text-xs text-muted-foreground">`.

### 9.3 Dropdown (`dropdown.tsx`): custom select

Props: `value`, `onChange`, `options: { value, label, hint? }[]`, `placeholder = "Select…"`, `label` (accessible name and visible prefix), `className`, `name` (adds `<input type="hidden" name value>` for forms), `icon`, `id` (for an external `<label htmlFor>`).

- Wrapper `relative` + className.
- Trigger `<button type="button" aria-haspopup="listbox" aria-expanded aria-controls="{id}-list" aria-label="{label}: {selected label or placeholder}">` with classes `flex h-11 w-full items-center gap-2 rounded-lg border bg-card px-4 text-left text-sm transition-all duration-200`, plus open `border-primary ring-4 ring-primary/15` or closed `border-input hover:border-primary/40` (visible effect: the ring when open). Content: optional `icon`, then `<span className="min-w-0 flex-1 truncate">` with the label prefix `<span className="text-muted-foreground">{label}: </span>` and the value `<span className="font-medium">` (muted when nothing is selected), then `ChevronDown h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-300`, which rotates 180deg and turns `text-primary` when open.
- Keyboard on the trigger: ArrowDown or ArrowUp opens.
- Panel `<motion.ul role="listbox" tabIndex={-1} aria-activedescendant data-lenis-prevent>` with classes `absolute left-0 right-0 z-50 mt-2 max-h-72 min-w-48 origin-top overflow-y-auto rounded-lg border border-border bg-card p-1.5 shadow-2xl shadow-black/10 outline-none`. Animation: from `{ opacity: 0, y: -6, scale: 0.97 }` to `{ opacity: 1, y: 0, scale: 1 }`, exit back, `duration: 0.16, ease: "easeOut"`. On open, the list receives focus (next animation frame) and the active option starts at the selected one.
- List keyboard: ArrowDown/ArrowUp move, Home/End jump, Enter/Space choose, Escape/Tab close. Mousedown outside closes. The active option scrolls into view (`block: "nearest"`).
- Options `<li role="option" aria-selected>`: `relative flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors`; active (hover or keyboard) `bg-primary/10 text-primary`, otherwise `text-foreground`. Label `block truncate` (`font-semibold` when selected); hint `block truncate text-xs text-muted-foreground`. The selected option shows a `Check h-4 w-4 text-primary` that pops in from `scale: 0`.

### 9.4 DatePicker (`date-picker.tsx`): custom calendar popover

Props: `value` ("YYYY-MM-DD" or ""), `onChange`, `min`, `max`, `placeholder = "Pick a date"`, `label`, `id`, `className`, `clearable = true`.

- Trigger `<button type="button" aria-haspopup="dialog" aria-expanded aria-label="{label}: {value or placeholder}">`: `flex h-11 w-full min-w-44 items-center gap-2.5 rounded-lg border bg-card pl-3.5 pr-3 text-left text-sm transition-all duration-200`, open `border-primary ring-4 ring-primary/15`, closed `border-input hover:border-primary/40`. Content: `CalendarDays h-4 w-4 shrink-0` (`text-primary` when a value is set, else muted), the text `flex-1 truncate` showing `formatDateString(value, "short", false)` (for example "27 Nov 2026", `font-medium`) or the placeholder (muted), and when clearable and set a clear control `<span role="button" tabIndex={0} aria-label="Clear date" className="rounded-md p-0.5 text-muted-foreground transition hover:bg-muted hover:text-foreground">` with `X h-3.5 w-3.5` (Enter/Space also clear).
- Panel `<motion.div role="dialog" aria-label={label ?? "Choose a date"}>`: `absolute right-0 z-50 mt-2 w-72 origin-top-right rounded-lg border border-border bg-card p-4 shadow-2xl shadow-black/10`; same 0.16s fade/slide/scale as the Dropdown. It is right-aligned to the trigger and 288px wide.
- Header `mb-3 flex items-center justify-between`: "Previous month" / "Next month" buttons (`rounded-lg p-1.5 transition hover:bg-muted`, `ChevronLeft`/`ChevronRight h-4 w-4`) around the month title "{Month} {yyyy}" (`text-sm font-semibold`) that slides 8px up or down (direction of navigation) when the month changes.
- Weekday row `grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground`: "Su Mo Tu We Th Fr Sa".
- Days `mt-1 grid grid-cols-7 gap-1`, each `<button data-date aria-pressed aria-label={formatDateString(d, "long")}>` `relative aspect-square rounded-lg text-sm transition-colors`; selected `bg-brand font-semibold`; otherwise `hover:bg-primary/10 hover:text-primary`; today (not selected) `ring-1 ring-primary/50`; out of range `pointer-events-none text-muted-foreground/40` and disabled.
- Footer `mt-3 flex justify-between border-t border-border pt-3 text-xs`: "Today" (`rounded-lg px-2 py-1 font-medium text-primary transition hover:bg-primary/10 disabled:opacity-40`, disabled when today is out of range; uses the browser's local date) and, when clearable, "Clear" (`rounded-lg px-2 py-1 text-muted-foreground transition hover:bg-muted hover:text-foreground`).
- Closes on pick, Escape and mousedown outside. When opened, the view jumps to the selected month (or `min`, or today).

### 9.5 Modal (`modal.tsx`)

Props `open`, `onClose`, `title`, `children`. Renders nothing until mounted, then `createPortal(..., document.body)`.

- Overlay wrapper `<motion.div className="fixed inset-0 z-[80] flex items-end justify-center p-4 sm:items-center">` fading 0 to 1.
- Backdrop `absolute inset-0 bg-black/50 backdrop-blur-sm`; click closes.
- Dialog `<motion.div role="dialog" aria-modal="true" aria-label={title} data-lenis-prevent>`: `relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-border bg-card p-6 shadow-2xl`. Animation from `{ opacity: 0, y: 40, scale: 0.95 }` to rest, exit `{ opacity: 0, y: 30, scale: 0.96 }`, spring `stiffness: 380, damping: 30`.
- Header `mb-4 flex items-center justify-between`: `<h3 className="text-lg font-semibold">{title}</h3>` (Manrope) and a close button `rounded-lg p-1.5 transition hover:bg-muted` with `X h-5 w-5`, `aria-label="Close"`.
- Escape closes. There is no focus trap.
- Responsive: bottom sheet below 640px (16px margin), centred from 640px, maximum width 512px, maximum height 90vh with internal scroll.

### 9.6 Switch (`switch.tsx`)

`<button type="button" role="switch" aria-checked aria-label={label}>` with `relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors duration-300`, track `bg-primary` when on, `bg-input` when off. Knob `<motion.span layout>` `h-5 w-5 rounded-full bg-white`, `ml-auto` when on, `ml-0` when off, moved by a layout spring `stiffness: 600, damping: 32`.

### 9.7 Badge and StatusBadge (`badge.tsx`)

- `Badge({ tone = "neutral" })`: `inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium` plus tone:
  - neutral `bg-muted text-muted-foreground border-border`
  - primary `bg-primary/10 text-primary border-primary/20`
  - success `bg-success/10 text-success border-success/25`
  - warning `bg-warning/10 text-warning border-warning/25`
  - danger `bg-danger/10 text-danger border-danger/25`
  (all borders render in `--border`; the tinted fill and text carry the tone).
- `StatusBadge({ status })`: always icon (`h-3.5 w-3.5`) + label, never colour alone:

| Status | Tone | Label | Icon |
|---|---|---|---|
| PENDING | warning | Awaiting payment | Clock |
| CONFIRMED | success | Confirmed | CheckCircle2 |
| CANCEL_REQUESTED | warning | Cancellation requested | AlertTriangle |
| CANCELLED | danger | Cancelled | XCircle |
| EXPIRED | neutral | Expired | Ban |
| COMPLETED | primary | Completed | CheckCircle2 |
| OPEN | warning | Open | CircleDot |
| APPROVED | success | Approved | CheckCircle2 |
| REJECTED | danger | Rejected | XCircle |
| CREATED | neutral | Created | Clock |
| PAID | success | Paid | CheckCircle2 |
| FAILED | danger | Failed | XCircle |
| PARTIALLY_REFUNDED | primary | Partially refunded | RotateCcw |
| REFUNDED | primary | Refunded | RotateCcw |
| anything else | neutral | the raw status text | CircleDot |

### 9.8 Card (`card.tsx`, currently unused but kept)

`Card` `rounded-lg border border-border bg-card text-card-foreground shadow-black/[0.03]` (no shadow size, so no shadow); `CardHeader` `flex flex-col gap-1 p-6 pb-3`; `CardTitle` (h3) `text-lg font-semibold tracking-tight`; `CardDescription` `text-sm text-muted-foreground`; `CardContent` `p-6 pt-3`. Pages build their panels inline with the same `rounded-lg border border-border bg-card` classes.

### 9.9 Tooltip (`tooltip.tsx`)

Used instead of the browser's `title` tooltips everywhere (no `title` attributes exist in the app).

- Props: `content`, `side = "right"` (`"right" | "top" | "bottom"`), `children`, `className` (wrapper classes), `delay = 120` (ms).
- The trigger is wrapped in `<span className={cn("inline-flex", className)}>` that listens to mouseenter/mouseleave and focus/blur (so keyboard focus on any focusable child opens it), and gets `aria-describedby` while open.
- Opens after the delay, positioned from the trigger's bounding box with a 10px offset: right side `left = rect.right + 10, top = centre` (box `-translate-y-1/2`); top `left = centre, top = rect.top - 10` (box `-translate-x-1/2 -translate-y-full`); bottom `top = rect.bottom + 10` (box `-translate-x-1/2`).
- Bubble: portal on body, `<motion.span role="tooltip">` `pointer-events-none fixed z-[100] max-w-xs whitespace-nowrap rounded-md bg-primary px-2.5 py-1.5 text-xs font-medium text-primary-foreground shadow-lg ring-1 ring-border`. Charcoal with off-white text in light mode, bone with dark text in dark mode.
- Arrow: `absolute h-2 w-2 rotate-45 bg-primary` at `-left-1 top-1/2 -translate-y-1/2` (right), `-bottom-1 left-1/2 -translate-x-1/2` (top) or `-top-1 left-1/2 -translate-x-1/2` (bottom).
- Motion: fades in and slides 4px from the trigger side (`x: -4` for right, `y: 4` for top, `y: -4` for bottom), `duration: 0.14, ease: "easeOut"`; exit fades.
- Closes on mouseleave, blur, Escape and any scroll (capture phase, so scrolling inner containers also closes it).
- Used for: collapsed sidebar items (label plus a red count pill), "View website", the collapsed user tile (name and email on two lines), "Log out" (collapsed), the sidebar edge toggle ("Collapse sidebar" / "Expand sidebar" with a `Ctrl B` kbd), truncated customer emails in Bookings (`side="top"`, wrapper `block max-w-56`), Customers (`side="top"`, `block max-w-64`) and the Overview schedule (`side="top"`, `max-w-full`). In Bookings and Customers the email `<p>` has `tabIndex={0}` and `outline-none` so keyboard users can open the tooltip.

### 9.10 Skeleton (`skeleton.tsx`)

`<div className={cn("skeleton rounded-lg", className)} style={style} />`. Static under reduced motion. All content loading uses skeletons, never spinners; spinners appear only inside buttons while an action runs (`Button loading`).

---

## 10. Motion helpers (`src/components/motion/index.tsx`)

Shared easing `ease = [0.22, 1, 0.36, 1]` (same curve as the CSS entrance).

- **Reveal** `({ children, className, delay = 0, y = 16, x = 0, once = true, immediate = false })`:
  - `immediate`: renders `<div className="animate-enter {className}" style={{ animationDelay: delay ? "{delay}s" : undefined, "--enter-y": "{y}px" }}>`. CSS only, visible at first paint. Used for page heroes: home hero text block (delay 0), home facts + link (delay 0.1), home QuickBook column (delay 0.05), About hero left (0) and right (0.08), FAQ left heading block (0) and help card (0.1), place detail left column (0), and `SectionHeading` parts when `as="h1"`.
  - otherwise: `<motion.div initial={{ opacity: 0, y, x }} whileInView={{ opacity: 1, y: 0, x: 0 }} viewport={{ once, margin: "-60px" }} transition={{ duration: 0.5, delay, ease }}>`. Hidden until hydration and until 60px inside the viewport.
- **Stagger** `({ children, className, when = "view" })` and **StaggerItem**: parent variants `show: { transition: { staggerChildren: 0.05, delayChildren: 0.03 } }`; child from `{ opacity: 0, y: 12 }` to `{ opacity: 1, y: 0 }` over 0.4s with `ease`. `when="view"` animates on scroll into view (`viewport { once: true, amount: 0 }`); `when="mount"` animates immediately (used on dashboard Cancellations and Places).
- **Counter** `({ to, prefix = "", suffix = "", decimals = 0, className })`: server renders "{prefix}0{suffix}"; when first in view it animates from 0 to `to` over 1.8s with `ease`, writing `prefix + v.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix` (Indian digit grouping, for example "₹1,25,000").
- **Scribble** `({ children, className })`: `<em className="font-display text-accent">` (serif italic accent word, no underline drawing; the `delay` prop is accepted and ignored).
- **ScrollProgress**: `<motion.div className="bg-brand fixed inset-x-0 top-0 z-[70] h-[3px] origin-left" style={{ scaleX }} />` where `scaleX` is `useSpring(scrollYProgress, { stiffness: 120, damping: 25 })`. A 3px charcoal (light) / bone (dark) bar across the very top that grows with page scroll. Only in the site layout.
- **PageFade** `({ children, className })`: `<div className="animate-enter {className}">`.
- **SectionHeading** `({ eyebrow, title, subtitle, className, as = "h2" })`: centred block `mx-auto max-w-2xl text-center`. Eyebrow (wrapped in Reveal, immediate when `as="h1"`): `<span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">` with `<span aria-hidden className="h-px w-6 bg-accent" />` before the text. Title (Reveal delay 0.05): `<Heading className="mt-4 text-4xl leading-[1.08] sm:text-5xl">`. Subtitle (Reveal delay 0.1): `<p className="mt-4 text-muted-foreground">`.
- Removed and not present: Marquee, TiltCard, Magnetic, WordReveal, SpotlightCard, Blobs.

### 10.1 The eyebrow pattern

Used across pages: `flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground` (as a `<p>`, or `inline-flex` on a `<span>`), with `<span aria-hidden className="h-px w-6 bg-accent" />` (a 24px terracotta hairline) before the text. Variants in the code: the FAQ eyebrow uses `text-primary` and a `h-0.5 w-5 rounded-full bg-accent` bar; the Overview banner eyebrow uses `text-white/70` and the same `h-0.5 w-5 rounded-full bg-accent` bar; the Legal pages use a plain `p.text-sm.font-semibold.text-primary` "Legal" label instead.

---

## 11. Global chrome

### 11.1 Logo (`logo.tsx`)

`Logo({ className, href = "/", compact = false })`:
- `<Link className="group flex items-center gap-2.5 font-semibold tracking-tight">`.
- Tile `bg-brand relative flex h-9 w-9 items-center justify-center rounded-lg transition-transform duration-300 group-hover:-rotate-6` containing `CalendarCheck2 h-5 w-5`, and a dot `absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-background bg-accent` (`aria-hidden`) at the top-right corner. The dot's 2px ring renders in `--border` colour (section 5.1).
- Name `font-display text-xl font-extrabold tracking-tight` showing the app name ("Slotly" by default). Renders as regular-weight serif. With `compact`, the name gets `sr-only` (tile only).

### 11.2 ThemeToggle (`theme-toggle.tsx`)

- Button `relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border border-border bg-card/70 text-foreground transition-all duration-300 hover:border-primary/40 hover:bg-muted`, `aria-label` "Switch to light mode" (when dark) or "Switch to dark mode".
- Icon: `Sun h-[18px] w-[18px] text-amber-500` in light mode, `Moon h-[18px] w-[18px] text-accent` in dark mode, swapped with `AnimatePresence mode="wait" initial={false}`: enter from `{ y: 20, rotate: -90, opacity: 0 }`, exit to `{ y: -20, rotate: 90, opacity: 0 }`, 0.3s. Before mount it shows the Sun (no hydration mismatch).
- Switch: if `document.startViewTransition` exists and reduced motion is off, it starts a view transition that toggles the `dark` class on `<html>`, sets `color-scheme`, and calls `setTheme`; then animates `clip-path` on `::view-transition-new(root)` from `circle(0px at x y)` to `circle(r at x y)` where (x, y) is the click point and r reaches the farthest corner, 700ms, `cubic-bezier(0.65, 0, 0.35, 1)`. Otherwise it switches instantly.

### 11.3 NavProgress (`nav-progress.tsx`)

- Wrapped in `<Suspense>` (it reads search params).
- A capture-phase document click listener starts the bar for internal link clicks only: it ignores already-prevented events, non-left buttons, clicks with Ctrl/Meta/Shift/Alt, links with `target="_blank"` or `download`, other origins, and links to the current path and query.
- Bar `<motion.div className="bg-brand fixed inset-x-0 top-0 z-[90] h-[3px] origin-left">`: from `scaleX: 0` it grows to `scaleX: 0.8` over 4s with ease `[0.1, 0.8, 0.3, 1]` while loading; when the pathname or search params change it completes to `scaleX: 1` in 0.2s, then after 400ms it is removed with a 0.25s fade.
- Present on every route (it is in Providers), above the ScrollProgress bar.

### 11.4 BackButton (`page-controls.tsx`)

`BackButton({ fallback = "/", hideOn = ["/"], className })`: returns nothing when the current path is in `hideOn`. Otherwise `<motion.button initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>` with classes `group inline-flex items-center gap-1.5 rounded-lg border border-border bg-card/70 px-3 py-1.5 text-sm font-medium text-muted-foreground backdrop-blur transition hover:border-primary/40 hover:text-foreground`, content `ArrowLeft h-4 w-4 transition-transform group-hover:-translate-x-0.5` + "Back". Click: `history.back()` when `window.history.length > 1`, otherwise navigates to `fallback`. On the site it sits in the row above each page (hidden on "/"); in the dashboard header it uses `fallback="/dashboard" hideOn={["/dashboard"]}`.

### 11.5 ScrollTopButton (`page-controls.tsx`)

- Appears when `scrollY > 400`, disappears below. Enter from `{ opacity: 0, scale: 0.6, y: 20 }`, exit back; `whileHover={{ y: -3 }}`, `whileTap={{ scale: 0.9 }}`.
- `<motion.button aria-label="Scroll to top" className="scroll-top-btn group fixed bottom-6 right-6 z-[60] flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card print:hidden">`.
- Progress ring: `<svg className="absolute inset-0 -rotate-90" viewBox="0 0 48 48" aria-hidden>` with a track circle `r=22 stroke="var(--border)" strokeWidth=2.5` and a progress circle `r=22 stroke="var(--primary)" strokeWidth=2.5 strokeLinecap="round"` whose `pathLength` follows `useSpring(scrollYProgress, { stiffness: 150, damping: 25 })`.
- Icon `ArrowUp relative h-5 w-5 text-primary transition-transform group-hover:-translate-y-0.5`.
- Click: `window.__lenis.scrollTo(0, { duration: 1.2 })`, or native smooth scroll when Lenis is off.
- Lifted to `bottom: 6.25rem` below 1024px while the booking pay bar is open (5.7).

### 11.6 Navbar (`layout/navbar.tsx`)

- `<header className="animate-enter fixed inset-x-0 top-0 z-50 px-3 pt-3" style={{ "--enter-y": "-24px" }}>`: slides down 24px with the CSS entrance, so it is visible and usable before JavaScript loads. 12px gap from the viewport edges.
- `<nav>`: `mx-auto flex max-w-6xl items-center justify-between rounded-lg px-4 transition-all duration-500` plus, after more than 12px of scroll, `h-14 border border-border bg-card/95 backdrop-blur-xl`, otherwise `h-16 border border-transparent` (the border still renders as `--border`, 5.1). No shadow.
- Left: `<Logo />`.
- Centre (`hidden items-center gap-1 md:flex`): links Home "/", Book "/places", About "/about", FAQ "/faq", Contact "/contact". Each `<li className="relative">` holds a link `relative z-10 block px-4 py-2 text-sm font-medium transition-colors`, active `text-foreground`, inactive `text-muted-foreground hover:text-foreground`. The active item has a sliding pill `<motion.span layoutId="nav-pill" className="absolute inset-0 rounded-lg bg-muted" transition={{ type: "spring", stiffness: 400, damping: 32 }} />` behind it. "/" is active only on exactly "/", the others when the path starts with their href.
- Right (`flex items-center gap-2`):
  - `ThemeToggle`.
  - Session loading: `<div className="skeleton hidden h-10 w-24 rounded-lg sm:block" />`.
  - Logged out (`hidden items-center gap-2 sm:flex`): `LinkButton href="/login" variant="ghost" size="sm"` "Log in" and `LinkButton href="/places" size="sm" variant="accent"` "Book now".
  - Logged in (`relative hidden sm:block`, with mouseenter/mouseleave/focus/blur handlers): account button `flex items-center gap-2 rounded-lg border border-border bg-card/70 py-1 pl-1 pr-3 transition hover:border-primary/40` with `aria-haspopup="menu" aria-expanded`, containing an initials tile `bg-brand flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold`, the first name `max-w-24 truncate text-sm font-medium`, and `ChevronDown h-4 w-4 transition-transform` (rotated 180deg when open).
  - Hamburger (`md:hidden`): `flex h-10 w-10 items-center justify-center rounded-lg border border-border`, `aria-label="Toggle menu"`, `Menu`/`X h-5 w-5` swapped with a rotate-and-fade (`rotate -90 to 0`, exit `rotate 90`, 0.2s).
- Account menu behaviour: hovering the wrapper opens it; leaving starts a 160ms close timer (so the pointer can travel into the panel); focus opens it; blur outside the wrapper closes it soon; Escape closes it. A mouse click only opens it (`e.detail > 0 ? true : toggle`), because the hover already opened it and a toggle would close it again; keyboard Enter/Space (detail 0) toggles.
- Account menu panel: outer `<motion.div className="absolute right-0 top-full w-56 origin-top-right pt-2">` (the `pt-2` is a hover bridge) animating from `{ opacity: 0, y: -8, scale: 0.95 }`, 0.18s; inner `<div role="menu" className="rounded-lg border border-border bg-card p-2">` (no shadow). Contents: a header `px-3 py-2` with the full name `truncate text-sm font-semibold` and email `truncate text-xs text-muted-foreground`; a divider `my-1 h-px bg-border`; for the owner "Dashboard" (`LayoutDashboard`) to /dashboard, otherwise "My bookings" (`CalendarDays`) to /account/bookings; "Profile" (`User`) to /account/profile; "Log out" button (`LogOut`) `flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-danger transition hover:bg-danger/10` (signs out to "/"). Menu links: `flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition hover:bg-muted` with the icon `h-4 w-4 text-muted-foreground`.
- Mobile menu (below md): `<motion.div className="glass mx-auto mt-2 max-w-6xl overflow-hidden rounded-lg border border-border md:hidden">` expanding from `{ opacity: 0, height: 0 }` to `height: "auto"`. Inside `flex flex-col p-3` a staggered list (0.05s, each item from `{ opacity: 0, x: -16 }`): the 5 links, then for a user "Dashboard" or "My bookings" and "Profile", or for a guest "Log in" and "Create account". Items `block rounded-lg px-4 py-3 text-sm font-medium`, active `bg-muted`, otherwise `hover:bg-muted/60`; tapping closes the menu. For a user the last item is a "Log out" button `w-full rounded-lg px-4 py-3 text-left text-sm font-medium text-danger`.

### 11.7 Footer (`layout/footer.tsx`)

- `<footer className="relative mt-24 border-t border-border">`.
- Grid `mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 py-14 md:grid-cols-5`.
- Brand column `md:col-span-2`: `<Logo />`; text `mt-4 max-w-sm text-sm text-muted-foreground` "{tagline} Pick a time, pay securely with Razorpay and get instant confirmation." (tagline in FEATURE); contact list `mt-6 space-y-2 text-sm text-muted-foreground` with `Mail`, `Phone` (rows `flex items-center gap-2`, icons `h-4 w-4`) and `MapPin` (row `flex items-start gap-2`, icon `mt-0.5 h-4 w-4 shrink-0`), each followed by the configured email, phone and address.
- Three link columns, each titled with `<p className="text-sm font-semibold">` (not a heading, so the page heading order never skips a level) and a list `mt-4 space-y-2.5`:
  - Product: "Book a slot" /places, "FAQ" /faq, "My bookings" /account/bookings.
  - Company: "About us" /about, "Contact" /contact.
  - Legal: "Terms & Conditions" /legal/terms, "Privacy Policy" /legal/privacy, "Refund & Cancellation" /legal/refund.
  - Link: `group relative text-sm text-muted-foreground transition hover:text-foreground` with an underline element `bg-brand absolute -bottom-0.5 left-0 h-px w-0 transition-all duration-300 group-hover:w-full` (a 1px primary-coloured line, charcoal in light and bone in dark, that grows left to right on hover).
- Bottom bar: `border-t border-border` > `mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row`: "© {year} {name}. All rights reserved." and "Payments secured by Razorpay".

---

## 12. Loading skeletons

Every data page has a route `loading.tsx` whose skeleton mirrors the real layout (same containers, borders, card shapes and spacing) so nothing jumps when content arrives. Skeleton cards have real 1px borders with shimmer bars inside; eyebrows keep their accent hairline. Charts show a skeleton plot until they are measured in the browser, and the photo upload shimmers over its preview while uploading. No spinners.

### 12.1 Building blocks (`src/components/skeletons.tsx`)

- `LoadingRegion({ label, className, children })`: `<div role="status" aria-live="polite" aria-busy="true" aria-label={label}>` with `<span className="sr-only">{label}</span>` and `<div aria-hidden className={className}>{children}</div>` (layout classes go on the inner wrapper). Screen readers hear one "Loading ..." status.
- `SkText({ lines = 2, className })`: `space-y-2` stack of `h-3.5` bars, last bar `w-2/3` when more than one line, others `w-full`.
- `SkHero({ center = false, titleWidth = "w-3/4", subtitle = true, className })`: eyebrow row `flex items-center gap-2` with the real `h-px w-6 bg-accent` hairline and a `h-3 w-24` bar; title bar `mt-5 h-12 sm:h-14 {titleWidth}`; optional `SkText lines=2` `mt-5 w-full max-w-md`. With `center`: `mx-auto flex max-w-2xl flex-col items-center text-center`.
- `SkPlaceCard`: `overflow-hidden rounded-lg border border-border bg-card` > `Skeleton aspect-[4/3] rounded-none` + `space-y-3 p-5` with bars `h-3 w-20`, `h-6 w-3/4`, `SkText 2`, footer `flex justify-between pt-2` (`h-4 w-16`, `h-4 w-20`).
- `SkRow({ tile = true })`: `flex items-center gap-4 rounded-lg border border-border bg-card p-5`; optional tile `h-14 w-14 shrink-0`; two bars `h-4 w-1/2` and `h-3.5 w-2/3` in `min-w-0 flex-1 space-y-2`; trailing pill `hidden h-6 w-20 sm:block`.
- `SkPageHeader({ action = false })`: same wrapper as PageHeader `mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between`; eyebrow hairline + `h-3 w-20`; title `mt-3 h-11 w-56`; description `mt-2.5 h-3.5 w-64`; optional action `h-9 w-28`.
- `SkStatCards({ count = 4 })`: `grid gap-4 sm:grid-cols-2` plus `sm:grid-cols-3` when count is 3, else `xl:grid-cols-4`; each `rounded-lg border border-border bg-card p-5` with a row (`h-3.5 w-28` + `h-9 w-9 rounded-md`), value `mt-4 h-9 w-24`, hint `mt-2 h-3 w-32`.
- `SkFilterBar({ selects = 2, dates = false })`: `mb-6 space-y-3`; row `flex flex-col gap-3 md:flex-row` with `h-11 flex-1` and `selects` bars `h-11 md:w-56`; optional date row `flex justify-end gap-3` with two `h-11 w-48`.
- `SkTable({ rows = 8, cols = 6 })`: `overflow-hidden rounded-lg border border-border bg-card`; header `flex gap-6 border-b border-border bg-muted/40 px-6 py-4` with `cols` bars `h-3 flex-1`; body `divide-y divide-border` rows `flex items-center gap-6 px-6 py-5`, first cell two bars (`h-3.5 w-4/5`, `h-3 w-1/2`), other cells `h-3.5 flex-1`, last cell also `max-w-16 ml-auto`.
- `SkChart({ className })`: `rounded-lg border border-border bg-card p-6` with `h-5 w-40`, `mt-2 h-3 w-56`, plot `mt-6 h-56`.
- `SkForm({ fields = 6, className })`: `rounded-lg border border-border bg-card p-6 sm:p-8`; grid `grid grid-cols-1 gap-5 sm:grid-cols-2` of label (`h-3.5 w-24`) + input (`h-11`) pairs, first pair `sm:col-span-2`; submit `mt-8 h-11 w-36`.

### 12.2 Route skeletons

- Home `(site)/(home)/loading.tsx` ("Loading home page"): wrapper `px-4 pb-20 pt-6 sm:pt-10`, grid `mx-auto grid grid-cols-1 max-w-6xl gap-12 lg:grid-cols-12 lg:gap-10`. Left `lg:col-span-5 lg:pt-4`: `SkHero titleWidth="w-full"` + facts `mt-10 max-w-md divide-y divide-border border-y border-border` of 3 rows `flex justify-between py-3.5` (`h-3.5 w-48` / `h-3.5 w-12`). Right `lg:col-span-7`: QuickBook card `rounded-lg border border-border bg-card` with sections `space-y-3 border-b border-border p-6` (`h-3 w-20`, `h-11`), `border-b border-border p-6` (`h-3 w-16`, then `mt-3 grid grid-cols-7 gap-1.5 sm:gap-2` of 7 `h-[4.5rem] rounded-md`), `p-6` (`h-3 w-28`, then `mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4` of 8 `h-14 rounded-md`), footer `flex items-center justify-between border-t border-border bg-muted/50 p-5` (`h-4 w-48`, `h-10 w-28`).
- Places list ("Loading places"): wrapper `px-4 pb-10`; `SkHero center titleWidth="w-full max-w-lg" className="pt-8"`; `mx-auto mt-12 max-w-6xl`: `flex flex-col items-center gap-5` with search `h-12 w-full max-w-xl` and pills `flex flex-wrap justify-center gap-2` of six `h-9` bars with widths 64, 96, 80, 112, 72, 88px; grid `mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3` of 6 `SkPlaceCard`.
- Place detail ("Loading place"): `px-4` > `mx-auto max-w-6xl`; grid `grid grid-cols-1 gap-10 pt-6 lg:grid-cols-12`; left `lg:col-span-7`: `SkHero titleWidth="w-4/5"` + facts `mt-8 grid max-w-2xl grid-cols-2 border-y border-border sm:grid-cols-4` of 4 cells `space-y-2 py-3 pr-4` (`h-3 w-14`, `h-4 w-20`); right `lg:col-span-5`: card `overflow-hidden rounded-lg border border-border bg-card` with `aspect-[4/3] rounded-none` and `p-5` (`h-6 w-36`, then 7 rows `flex justify-between` of `h-3.5 w-20` / `h-3.5 w-28` in `mt-4 space-y-3`). Widget skeleton `mt-14 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]`: card `p-6` with `grid grid-cols-1 gap-8 md:grid-cols-2`, calendar side (`h-3 w-28`, then `mt-4 grid grid-cols-7 gap-1.5` of 35 `aspect-square rounded-md`), slot side (`h-3 w-32`, then `mt-4 grid grid-cols-3 gap-2` of 12 `h-14 rounded-md`); summary `h-fit rounded-lg border border-border bg-card p-6` (`h-3 w-28`, `mt-5 h-20`, `mt-5 h-12`).
- My bookings ("Loading your bookings"): `mx-auto max-w-4xl px-4 pt-6`; `h-9 w-48`, `mt-2 h-4 w-72`, tabs `mt-8 h-11 w-80`, `mt-6 space-y-3` of 4 `SkRow`.
- Booking detail ("Loading booking"): `mx-auto max-w-3xl px-4 pt-6`; card `overflow-hidden rounded-lg border border-border bg-card`; header `border-b border-border p-6` (not the solid band): row `flex justify-between` with `h-3.5 w-20` + `h-6 w-36` and a `h-6 w-24 rounded-full`, then `mt-6 h-7 w-2/3`, `mt-2 h-4 w-32`; info `grid grid-cols-1 gap-6 p-6 sm:grid-cols-2` of 4 (`h-10 w-10 shrink-0` tile + `h-3 w-16`, `h-4 w-40`); footer `flex justify-end border-t border-border p-6` with `h-10 w-44`.
- Profile ("Loading profile"): `mx-auto max-w-2xl px-4 pt-6`; row `flex items-center gap-4` (`h-16 w-16`; `h-7 w-48`, `h-4 w-56`); `SkForm fields={5} className="mt-8"`.
- Booking success ("Confirming your booking"): `mx-auto flex max-w-lg flex-col items-center px-4 py-6 text-center`; `h-20 w-20 rounded-full`; `mt-6 h-9 w-56`; `mt-3 h-4 w-72`; card `mt-8 w-full space-y-3 rounded-lg border border-border bg-card p-5 text-left` with 3 rows (`h-4 w-40`, `h-4 w-16`); `mt-8 h-11 w-48`.
- Dashboard Overview ("Loading dashboard", inside the `(overview)` route group so it never wraps other dashboard pages): `space-y-8`; banner placeholder `rounded-lg border border-border bg-card px-6 py-8 sm:px-10 sm:py-10` (bordered card, not the dark band) with `h-3 w-40`, `mt-4 h-11 w-80 max-w-full`, `mt-3 h-4 w-96 max-w-full`, buttons `mt-6 flex gap-3` (`h-11 w-36`, `h-11 w-32`); `SkStatCards count={4}`; range row `flex justify-end` with `h-10 w-64`; `grid grid-cols-1 gap-6 xl:grid-cols-2` of 2 `SkChart`; `grid gap-6` of 2 `SkChart`; schedule card `rounded-lg border border-border bg-card p-6` (`h-5 w-40`, then `mt-4 divide-y divide-border` of 4 rows `flex items-center gap-4 py-3.5`: `h-4 w-16`, `h-4 flex-1`, `hidden h-6 w-24 md:block`).
- Dashboard Bookings: `SkPageHeader`, `SkFilterBar selects={2} dates`, `SkTable rows={8} cols={6}`.
- Dashboard Payments: `SkPageHeader`, `mb-8` + `SkStatCards count={3}`, `SkFilterBar selects={1}`, `SkTable rows={8} cols={6}`.
- Dashboard Customers: `SkPageHeader`, `SkFilterBar selects={0}`, `SkTable rows={8} cols={5}`.
- Dashboard Messages: `SkPageHeader`, `space-y-3` of 5 `SkRow tile={false}`.
- Dashboard Cancellations ("Loading cancellation tickets"): `SkPageHeader`, tabs `mb-6 h-11 w-56`, `space-y-4` of 3 cards `rounded-lg border border-border bg-card p-5` (row `flex flex-wrap items-start justify-between gap-4`: left `min-w-0 flex-1 space-y-2.5` with `h-4 w-28` + `h-5 w-20 rounded-full`, `h-4 w-1/2`, `SkText 2 max-w-lg`; right buttons `h-9 w-24`, `h-9 w-20`).
- Dashboard Places: `SkPageHeader action`, grid `grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3` of 6 cards `rounded-lg border border-border bg-card p-5` (`h-10 w-10 rounded-md` + `h-5 w-16 rounded-full`, `mt-4 h-5 w-3/4`, `SkText 2 mt-3`, footer `mt-5 flex gap-4 border-t border-border pt-4` of three `h-3.5 w-16`).
- New place ("Loading form"): `max-w-4xl`, `SkPageHeader`, `SkForm fields={8}`.
- Edit place ("Loading place"): `max-w-4xl`, `SkPageHeader action`, tabs `mb-6 h-11 w-80`, `SkForm fields={8}`.

---

## 13. Charts (`src/components/dashboard/charts.tsx`)

### 13.1 Colours (from `useChartTheme`, chosen after mount from the resolved theme)

| Role | Light | Dark |
|---|---|---|
| Revenue line and area fill (accent) | #bf532d | #e07a55 |
| Bookings bars (warm grey) | #5c5a55 | #a8a39a |
| Surface (dot ring, pie slice stroke) | #ffffff | #1e1d1b |
| Grid lines | rgba(26,26,26,0.07) | rgba(237,234,228,0.08) |
| Axis text | #5c5a55 | #a8a39a |
| Donut palette, fixed order | #257de0, #f47230, #00b894, #f2a600, #ee7fac, #008a17, #6a4ce2, #ec4647 | #338ced, #e76624, #00a888, #d28e05, #e24d8b, #0aac23, #9887ef, #eb6263 |
| Donut "Other" slice | #9ca3af | #6b7280 |

Single-series charts use the brand; only the donuts use the validated colourblind-safe categorical palette, because they need several distinguishable colours.

### 13.2 Layout (`OverviewCharts`)

`space-y-6`:
1. Header row `flex flex-wrap items-center justify-between gap-3`: `<h2 className="text-lg font-bold">Analytics</h2>` (serif, renders regular) and the `RangeFilter`.
2. `grid grid-cols-1 gap-6 xl:grid-cols-2`: Net revenue chart and Paid bookings chart (side by side from 1280px).
3. `grid gap-6`: "Bookings by status" donut, then "Revenue by place" donut, each full width.

### 13.3 RangeFilter

`<div className="inline-flex rounded-lg border border-border bg-card p-1" role="radiogroup" aria-label="Date range">` with three `role="radio" aria-checked` buttons "7 days", "30 days" (default), "90 days": `relative rounded-lg px-3 py-1.5 text-xs font-medium transition-colors`, selected `text-primary-foreground` over a sliding pill `<motion.span layoutId="range-pill" className="bg-brand absolute inset-0 rounded-lg" transition={{ type: "spring", stiffness: 400, damping: 30 }} />`, others `text-muted-foreground hover:text-foreground`.

### 13.4 ChartCard

`<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="rounded-lg border border-border bg-card p-6">`; header `mb-4 flex items-start justify-between gap-3`: title `<h3 className="font-display text-lg font-bold">` (serif, regular) with an optional subtitle `text-xs text-muted-foreground`, and an optional action on the right.

### 13.5 Net revenue (`RevenueChart`)

- Title "Net revenue", subtitle "{₹ total} after refunds". Action: a view toggle `flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-muted-foreground transition hover:bg-muted hover:text-foreground` showing `Table2 h-3.5 w-3.5` + "Table" (`aria-label="Show table"`) or `BarChart3` + "Chart" (`aria-label="Show chart"`). The two views cross-fade (`AnimatePresence mode="wait"`).
- Chart view `h-72` (288px): Recharts `AreaChart` with margins `{ top: 8, right: 8, left: -8, bottom: 0 }`; horizontal grid only; X axis day labels ("27 Nov"), 11px, no tick or axis lines, `minTickGap={24}`; Y axis compact rupees (`₹x.xL` from 1,00,000, `₹xk` from 10,000, `₹x.xk` from 1,000, else `₹x`), width 56; area `type="monotone"`, 2px accent stroke, fill a vertical linear gradient `revFill` from the accent at 35% opacity to 0; active dot `r: 5`, surface-coloured 2px ring; dashed cursor line (`4 4`, axis colour); animation 1200ms. Before mount: `Skeleton h-full w-full`.
- Table view: `h-72 overflow-y-auto` (`data-lenis-prevent`), `w-full text-sm` table with a sticky header `sticky top-0 bg-card text-left text-xs text-muted-foreground` ("Date", "Bookings" right-aligned, "Net revenue" right-aligned), rows `border-t border-border`, cells `py-2`, numbers `text-right tabular-nums`, newest day first.
- Tooltip (both charts): `rounded-lg border border-border bg-card px-3 py-2 text-xs` (no shadow) with the day label in muted text and the value `mt-0.5 text-sm font-semibold text-foreground` ("₹X" or "N booking(s)").

### 13.6 Paid bookings per day (`BookingsChart`)

Title "Paid bookings per day", subtitle "{n} bookings in this period". `h-72` `BarChart` margins `{ top: 8, right: 8, left: -12, bottom: 0 }`, same axes (Y integers, width 48), bars in warm grey with radius `[4, 4, 0, 0]`, `maxBarSize={28}`, animation 1000ms, hover cursor a grid-coloured band.

### 13.7 Donuts (`DonutChart`)

- "Bookings by status", subtitle "Paid bookings in this period", centre label "Bookings"; slices in this order and palette index: Upcoming (0), Completed (1), Cancel requested (2), Cancelled (3); empty slices are dropped.
- "Revenue by place", subtitle "Net of refunds", centre label "Net revenue", values formatted as ₹; places keep a stable colour index (`i % 8` by creation order); when more than 7 places have revenue, the top 6 are shown plus an "Other" slice in the grey "Other" colour.
- Empty: `flex h-64 items-center justify-center text-sm text-muted-foreground` "No data for this period yet".
- Layout `flex flex-col items-center gap-8 md:flex-row md:items-center md:gap-12 md:px-4`. Donut box `relative h-48 w-48 shrink-0` (192px): `Pie` `innerRadius="68%" outerRadius="100%"`, `paddingAngle` 2 (0 when one slice), `cornerRadius={4}`, slice stroke = surface colour 2px, animation 1000ms; hovering a slice or its legend row dims the other slices to opacity 0.35 (`transition: opacity 200ms`). Before mount: `Skeleton h-full w-full rounded-full`.
- Centre label: `pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center`, value `text-lg font-bold leading-tight` (total, or the hovered slice's value) and caption `line-clamp-2 text-[11px] leading-tight text-muted-foreground` (centre label, or the hovered slice's name); swaps with a 0.15s scale-fade.
- Legend `<ul className="grid grid-cols-1 w-full min-w-0 flex-1 gap-1 lg:grid-cols-2 lg:gap-x-8">`, rows `flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition` (hovered row `bg-muted`): swatch `h-3 w-3 shrink-0 rounded` in the slice colour, full name `min-w-0 flex-1 leading-snug text-foreground/85`, and right-aligned value `font-semibold tabular-nums` over the percentage `text-xs tabular-nums text-muted-foreground`.

---

## 14. Home page (`/`)

Public, `max-w-6xl` sections stacked top to bottom. Shared section markup: `<section className="border-t border-border px-4 py-20">` > `<div className="mx-auto grid grid-cols-1 max-w-6xl gap-10 lg:grid-cols-12">`; left column `lg:col-span-4` (a non-immediate `Reveal`) with an eyebrow and `<h2 className="mt-4 text-4xl leading-tight">`; right column `lg:col-span-8`.

### 14.1 Hero

- `<section className="px-4 pb-20 pt-6 sm:pt-10">` > `mx-auto grid grid-cols-1 max-w-6xl gap-12 lg:grid-cols-12 lg:gap-10`.
- Left `lg:col-span-5 lg:pt-4`:
  - `Reveal immediate`: eyebrow "Appointments, simplified"; `<h1 className="mt-5 text-5xl leading-[1.02] sm:text-6xl">Book your next appointment <em className="text-accent">in under a minute.</em></h1>`; paragraph `mt-6 max-w-md text-lg leading-relaxed text-muted-foreground` "Clinics, sports grounds, studios and more. See real availability, pay securely with Razorpay and get an instant confirmation."
  - `Reveal delay={0.1} immediate`: a ruled fact list `<dl className="mt-10 max-w-md divide-y divide-border border-y border-border text-sm">` with rows `flex justify-between py-3`, `dt` muted and `dd font-semibold`: "Your slot is held while you pay" / "{HOLD_MINUTES} min" (10 min); "Refund if you cancel 1h+ ahead" / "70%"; "Places you can book today" / "{active place count}". Then a link `mt-6 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-accent decoration-2 underline-offset-4 hover:text-accent` "Browse all places" + `ArrowRight h-4 w-4`, to /places.
- Right `lg:col-span-7`: `Reveal delay={0.05} immediate` > `QuickBook` (14.2).

### 14.2 QuickBook (`components/home/quick-book.tsx`): the real booking widget

One bordered card `rounded-lg border border-border bg-card` with ruled sections. Section labels are `text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground` and the numbering uses " · ".

- No active places: the card is `rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground` "Nothing is open for booking yet. Please check back soon."
- **1 · Place** (`border-b border-border p-5 sm:p-6`): label `mb-2`; `Dropdown label="Place"` listing all active places (option label = name, hint "{category} · {min} min · {₹price}"), first place selected by default; changing place resets the day and week to today. Under it `mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground`: `Clock h-4 w-4` + "{min} min per slot"; "{₹price} per slot" in `font-semibold text-foreground`; when capacity > 1 `Users h-4 w-4` + "{n} people per slot". If the place has preparation notes: `mt-2 text-sm italic text-muted-foreground` "Before you come: {prepNotes}".
- **2 · Day** (`border-b border-border p-5 sm:p-6`): header `mb-3 flex items-center justify-between` with the label and week navigation `flex gap-1`: two buttons `rounded-md border border-border p-1.5 transition-colors hover:border-foreground/40 disabled:opacity-30` (`ChevronLeft`/`ChevronRight h-4 w-4`, `aria-label` "Previous week" / "Next week"; previous is disabled when the week starts today, next when the following week starts after the booking window). Day grid `grid grid-cols-7 gap-1.5 sm:gap-2` of 7 tactile day buttons:
  - classes `flex flex-col items-center rounded-md border px-1 py-2.5 transition-all duration-150`; selected `border-primary bg-primary text-primary-foreground` (solid charcoal, bone in dark); unselected `border-border hover:-translate-y-px hover:border-foreground/40` (rises 1px on hover); closed and unselected also `text-muted-foreground` (full contrast, no opacity).
  - content: weekday `text-[11px] font-medium uppercase tracking-wide` ("SAT"), a space, the date number `font-display text-xl leading-tight`, a space, then `text-[10px]` with the short month ("Nov") or "Closed", plus an `sr-only` year (", Nov 2026" when closed, " 2026" otherwise).
  - `aria-pressed`, NO `aria-label`: the visible text is the accessible name (for example "Sat 28 Nov 2026" or "Sun 29 Closed, Nov 2026"), so voice-control users can say what they see (WCAG 2.5.3).
  - Closed days (weekly off, blocked, beyond the window) stay clickable; the time section then explains why and shows the next opening.
- **3 · Time · {formatDateString(date)}** (`p-5 sm:p-6`, label `mb-3`):
  - Loading: `grid grid-cols-3 gap-2 sm:grid-cols-4` of 8 `Skeleton h-11 rounded-md`.
  - No bookable slot: `flex flex-col items-start gap-3 rounded-md border border-dashed border-border p-4 text-sm` containing `<p className="flex items-start gap-2 text-muted-foreground">` with `Info mt-0.5 h-4 w-4 shrink-0` and the text "{closed reason}." (for example "Weekly off day.") or "Fully booked.", followed by "Next opening is **{dateLabel} at {time}**." (`strong` in `text-foreground`) or "No openings in the booking window right now." When there is a next opening, a button `inline-flex items-center gap-1.5 font-semibold text-accent underline-offset-4 hover:underline` "Show {dateLabel}" + `ArrowRight h-4 w-4` jumps the week and day there.
  - Slots: `grid grid-cols-3 gap-2 sm:grid-cols-4`, children stagger in (0.02s each, from `{ opacity: 0, y: 6 }`). Each `motion.button` `rounded-md border px-2 py-2.5 text-center text-sm font-semibold transition-all duration-150`: past or booked `cursor-not-allowed border-dashed border-border text-muted-foreground line-through` and disabled; free and unselected `border-border hover:-translate-y-px hover:border-foreground/50`; selected `border-primary bg-primary text-primary-foreground`. Content: the time label ("10:00 AM"), then a sub-label `block text-[11px] font-normal opacity-75`: "Passed", "Booked", "{n} left" (capacity > 1) or "Open" (capacity 1). `aria-pressed`. Single select; clicking the selected slot again deselects it.
- **Live receipt** footer: `flex flex-col gap-3 border-t border-border bg-muted/50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6`.
  - Left text `text-sm`, swapped with a 4px slide-fade when the selection changes: with a slot "**{date}, {time}** · {min} min · **{₹price}**" (middle part muted), without "Choose a time to continue" (muted).
  - Right: with a slot a link `inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent/90` "Continue" + `ArrowRight h-4 w-4` to `/places/{slug}?date={date}&slot={encoded ISO start}`; without, a `<span>` `inline-flex h-11 items-center justify-center rounded-lg bg-muted px-5 text-sm font-semibold text-muted-foreground` "Continue" (looks disabled, not a link).
- Live updates refresh the slot grid silently; when the selected slot is taken by someone else it is deselected and an info toast appears (text in FEATURE).

### 14.3 Popular places (only when at least one active place exists)

- Shared section markup. Left `Reveal className="lg:col-span-4"`: eyebrow "Popular places"; h2 "Pick a place that fits your day"; `mt-4 text-muted-foreground` "Every place shows its exact slot length, price and what to bring. No surprises at checkout."
- Right: `<ul className="divide-y divide-border border-y border-border lg:col-span-8">` of the 4 most-booked places of the last 30 days (selection rule in FEATURE). Each `<li>` contains `Reveal delay={min(i, 6) * 0.04} y={8}` > link `group grid grid-cols-[88px_1fr] items-center gap-4 py-5 sm:grid-cols-[120px_1fr_auto] sm:gap-6`:
  - Thumbnail `aspect-[4/3] overflow-hidden rounded-md border border-border` > `PlaceVisual small` with `transition-transform duration-500 group-hover:scale-[1.03]`.
  - Text `min-w-0`: category `text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground`; name `<h3 className="mt-1 font-display text-2xl leading-tight transition-colors group-hover:text-accent">`; meta `mt-1 text-sm text-muted-foreground` "{min} min" + " · {n} per slot" (capacity > 1) + " · {address}" (when set); prep note `mt-1 line-clamp-1 text-sm italic text-muted-foreground` (when set).
  - Price column `col-span-2 flex items-center justify-between gap-4 sm:col-span-1 sm:flex-col sm:items-end`: price `text-lg font-semibold`; `inline-flex items-center gap-1 text-sm font-semibold text-accent` "Book" + `ArrowRight h-4 w-4 transition-transform group-hover:translate-x-1`.
- When there are more active places than shown: `<div className="lg:col-span-8 lg:col-start-5">` with the accent-underlined link "See all {N} places" + `ArrowRight h-4 w-4` (same classes as "Browse all places" without `mt-6`).

### 14.4 How it works

- Left: eyebrow "How it works"; h2 "Three steps, no phone calls".
- Right: `<ol className="grid grid-cols-1 gap-10 sm:grid-cols-3 lg:col-span-8">`, each `<li className="border-t-2 border-foreground pt-5">` (2px rule, renders in `--border`) > `Reveal delay={i * 0.06}`: numeral `font-display text-5xl leading-none text-accent` ("1", "2", "3"), title `mt-4 text-lg font-semibold`, text `mt-2 text-sm leading-relaxed text-muted-foreground`. Steps: "Choose a time", "Pay securely", "You're confirmed" (texts in FEATURE; the second mentions the hold minutes). No icons.

### 14.5 Cancellations

- Left: eyebrow "Cancellations"; h2 "Plans change. That's fine."; `mt-4 text-muted-foreground` text with "My bookings" in `<em>`; link `mt-5` (accent-underlined, same classes) "Read the refund policy" + `ArrowRight` to /legal/refund.
- Right: `grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:col-span-8` (the 1px gap shows the border colour as a hairline between cells). Two cells `bg-card p-8`: big number `font-display text-6xl leading-none` (foreground, not accent) "70%" / "50%"; `mt-4 font-semibold` "More than 1 hour before your slot" / "Within 1 hour of your slot"; `mt-1 text-sm text-muted-foreground` "Cancel early and get most of your money back." / "Last-minute changes still get half back."

### 14.6 Closing band (`components/home/closing-band.tsx`, shared with About)

`<section className="px-4 pb-8 pt-4">` > `Reveal className="mx-auto max-w-6xl"` > `<div className="flex flex-col items-start justify-between gap-8 rounded-lg bg-band px-8 py-14 text-[#faf9f6] sm:px-12 lg:flex-row lg:items-end">` with `<h2 className="max-w-xl text-4xl leading-tight sm:text-5xl">Ready when you are. <em className="text-accent">Find your slot.</em></h2>` and `LinkButton href="/places" size="lg" variant="accent"` "See availability" + `ArrowRight h-4 w-4`. Always charcoal in both themes.

---

## 15. Places list and place detail

### 15.1 PlaceVisual (`components/places/place-visual.tsx`)

`PlaceVisual({ name, category, imageUrl, className, small = false })`:
- With a photo: `<img src alt={name} loading="lazy" className="h-full w-full object-cover {className}">`.
- Without: a typographic monogram on warm paper: `<div role="img" aria-label="{name} (no photo yet)" className="flex h-full w-full flex-col items-center justify-center bg-muted {className}">` containing the initials (first character of the first two words after stripping non-alphanumerics) in `font-display leading-none text-foreground/80`, `text-5xl` (or `text-2xl` when `small`), and, unless small, the category `mt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground`. Never a generic icon.

### 15.2 CategoryIcon (`components/places/category-icon.tsx`)

Used only on dashboard place cards. Lower-cased substring match, first hit wins: "hospital" or "clinic" `HeartPulse`; "ground" or "sport" `Trophy`; "salon" or "spa" `Scissors`; "studio" `Mic2`; "meeting" `Presentation`; "consult" `Stethoscope`; "fitness" `Dumbbell`; otherwise `Building2`.

### 15.3 /places (`(site)/places/(list)/page.tsx`)

- Wrapper `relative isolate px-4 pb-10`.
- `SectionHeading as="h1" className="pt-8" eyebrow="Book a slot" title={<>Find a place and <span className="text-gradient">book it</span></>} subtitle="Every place shows its slot length and price upfront. Pick one to see live availability."` (centred, CSS entrance; "book it" in solid primary).
- `mx-auto mt-12 max-w-6xl` > `PlacesExplorer`:
  - Controls `flex flex-col items-center gap-5`: search `relative w-full max-w-xl` with `Search` icon `pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground` and an `<input placeholder="Search places…" className="h-12 w-full rounded-lg border border-input bg-card pl-11 pr-4 text-sm outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/15">` (filters name, description and address as you type).
  - Category pills `flex flex-wrap justify-center gap-2`: "All" plus only the categories in use. Each `relative rounded-full px-4 py-2 text-sm font-medium transition-colors`, active `text-primary-foreground` over `<motion.span layoutId="cat-pill" className="bg-brand absolute inset-0 rounded-full" transition={{ type: "spring", stiffness: 400, damping: 30 }} />` (solid charcoal pill that slides), inactive `text-muted-foreground hover:text-foreground`.
  - Grid `<motion.div layout className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">` with `AnimatePresence mode="popLayout"`; each card wrapper `motion.div layout className="h-full"` enters from `{ opacity: 0, scale: 0.9, y: 20 }` (0.35s, delay `i * 0.04`) and exits to `{ opacity: 0, scale: 0.9 }`.
  - Empty: `mt-16 flex flex-col items-center text-center text-muted-foreground` (fades up 10px): `SearchX h-12 w-12`, `mt-4 font-medium text-foreground` "No places found", `text-sm` "Try a different search or category." (or, when there are no places at all, "Nothing is open for booking yet. Please check back soon.").
- **PlaceCard** (`components/places/place-card.tsx`): `<Link className="group block h-full">` > `<article className="flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card transition-colors duration-200 group-hover:border-foreground/40">` (on hover the border darkens to `foreground/40`, the image scales and the arrow moves):
  - Picture `aspect-[4/3] overflow-hidden border-b border-border` > `PlaceVisual` with `transition-transform duration-500 group-hover:scale-[1.03]`.
  - Body `flex flex-1 flex-col p-5`: category `text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground`; name `<h3 className="mt-1.5 font-display text-2xl leading-tight transition-colors group-hover:text-accent">`; description `mt-2 line-clamp-2 text-sm text-muted-foreground`; prep note `mt-2 line-clamp-1 text-sm italic text-muted-foreground` (when set).
  - Footer `mt-auto flex items-end justify-between border-t border-border pt-4 text-sm`: left muted "{min} min" + " · {n} per slot" when capacity > 1; right `flex items-center gap-1.5 font-semibold` "{₹price}" + `ArrowRight h-4 w-4 text-accent transition-transform group-hover:translate-x-1`.
  - Equal-height cards per row (`h-full`, footer pinned with `mt-auto`).

### 15.4 /places/[slug] (`(site)/places/[slug]/page.tsx`)

- Wrapper `px-4` > `mx-auto max-w-6xl`.
- Hero grid `grid grid-cols-1 gap-10 pt-6 lg:grid-cols-12`:
  - Left `Reveal immediate className="lg:col-span-7"`: eyebrow with the category; `<h1 className="mt-4 text-5xl leading-[1.04] sm:text-6xl">{name}</h1>`; description `mt-5 max-w-2xl whitespace-pre-line text-lg leading-relaxed text-muted-foreground`; facts `<dl className="mt-8 grid max-w-2xl grid-cols-2 border-y border-border text-sm sm:grid-cols-4">` of four cells `py-3 pr-4 sm:border-l sm:border-border sm:pl-4 sm:first:border-l-0 sm:first:pl-0` (vertical rules between cells from 640px; a 2x2 grid below) with `dt` `text-xs text-muted-foreground` and `dd` `mt-0.5 font-semibold`: "Duration" / "{min} min"; "Price" / "{₹price} / slot"; "Per slot" / "Just you" or "{n} people"; "Book ahead" / "Up to {n} days". Address (when set) `mt-4 flex items-center gap-2 text-sm text-muted-foreground` with `MapPin h-4 w-4`.
  - Right `Reveal delay={0.08} className="lg:col-span-5"` (framer, not immediate): panel `overflow-hidden rounded-lg border border-border bg-card`:
    - `aspect-[4/3] border-b border-border` > `PlaceVisual` (large monogram or photo).
    - When prep notes exist: `border-b border-border p-5` with `<h2 className="font-display text-xl">Before you come</h2>` and `mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground`.
    - `p-5`: `<h2 className="font-display text-xl">Opening hours</h2>`; `<ul className="mt-3 divide-y divide-border text-sm">` of 7 rows Sunday to Saturday `flex justify-between py-1.5`: day name muted; hours `font-semibold` in 12-hour format "9:00 AM - 6:00 PM", or "Closed" muted.
    - Upcoming closures (only blocked dates from today, at most 5, sorted): inside the hours block `mt-4 border-t border-border pt-3 text-sm`: a plain `<p className="flex items-center gap-1.5 font-semibold">` with `CalendarX h-4 w-4 text-accent` + "Upcoming closures" (not a heading), then `<ul className="mt-1.5 space-y-0.5 text-muted-foreground">` of "{Fri, 27 Nov 2026}" + " - {reason}" when a reason exists.
- Below: `Reveal className="mt-14" delay={0.1}` > `BookingWidget` (15.5).

### 15.5 BookingWidget (`components/booking/booking-widget.tsx`)

Outer grid `grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]`.

- **Card 1** `rounded-lg border border-border bg-card p-6` > `grid grid-cols-1 gap-8 md:grid-cols-2`:
  - Left: `<h3 className="mb-4 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">1 · Pick a date</h3>` + `Calendar` (15.6).
  - Right: `<h3 className="mb-1 ...same label classes">2 · Pick time slots</h3>`; hint `mb-4 text-xs text-muted-foreground` "Tap to select one or more slots. Tap again to remove."; then one of:
    - No date yet: `flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-border text-center text-sm text-muted-foreground` with `CalendarDays h-6 w-6` and `mt-3` "Choose a date to see open slots".
    - Loading: `grid grid-cols-2 gap-2 sm:grid-cols-3` of 9 `Skeleton h-14`.
    - Closed, empty or fully booked: `flex flex-col items-start gap-3 rounded-lg border border-dashed border-border p-5 text-sm` with `Info mt-0.5 h-4 w-4 shrink-0` and "{closed reason}." or "Fully booked on this day." + "Next opening is **{dateLabel} at {time}**." or "No openings in the booking window right now."; jump button `font-semibold text-accent underline-offset-4 hover:underline` "Show {dateLabel} →" (a text arrow, the character U+2192 written as `&rarr;`).
    - Slots: `<motion.div data-lenis-prevent className="-m-1.5 grid max-h-[392px] grid-cols-2 gap-2 overflow-y-auto p-1.5 sm:grid-cols-3">` (the negative margin plus padding leaves room for the hover lift inside the scroll area; scrolls inside after 392px), stagger 0.025s from `{ opacity: 0, y: 6 }`. Each `motion.button` with `data-slot={startAt}` and `aria-pressed`: `relative rounded-md border px-2 py-2.5 text-center transition-all duration-150`; disabled (past or booked) `cursor-not-allowed border-dashed border-border text-muted-foreground`; free unselected `border-border hover:-translate-y-px hover:border-foreground/50`; selected `border-primary bg-primary text-primary-foreground` with a check mark "✓" (`absolute right-1.5 top-1.5 text-[10px] font-bold`, `aria-hidden`, pops in from scale 0). Content: time `block text-sm font-semibold` (`line-through` when disabled) and sub-label `block text-[11px]`, `opacity-80` when selected else `text-muted-foreground`: "Passed", "Booked", "{n} left" (capacity > 1) or "Available". Multi-select, at most 10 slots.
- **Card 2** (summary) wrapper `lg:sticky lg:top-24 lg:self-start` > `rounded-lg border border-border bg-card p-6`:
  - `<h3>` label "3 · Your booking".
  - `<dl className="mt-4 space-y-3 text-sm">` rows `flex justify-between gap-4` (`dt` muted, `dd text-right font-medium`): "Place" / name; "Duration" / "{n} minutes each"; when capacity > 1 "Seats per slot" / `Users h-3.5 w-3.5` + n.
  - `mt-4`: line `mb-2 flex items-center justify-between text-sm` "Selected slots" (muted) / "{n} × {₹price}" (`font-medium`). Empty: `rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground` "No slots selected yet". Otherwise `<ul data-lenis-prevent className="max-h-48 space-y-1.5 overflow-y-auto p-0.5">` of chips `flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2 text-sm` ("**Sat, 28 Nov** · 10:00 AM", date without year in `font-medium`) with a remove button `rounded-md p-0.5 text-muted-foreground transition hover:bg-card hover:text-danger` (`X h-4 w-4`, `aria-label="Remove {time}"`). Chips slide in from x 16 and out to x -16 with layout animation.
  - Divider `my-5 h-px bg-border`.
  - Total row `flex items-end justify-between`: "Total" muted `text-sm`; amount `font-display text-3xl` that re-enters (8px rise) whenever it changes.
  - Notes `Textarea className="mt-5 min-h-20"` placeholder "Notes for the business (optional)", max 500.
  - Pay button `Button className="mt-4 w-full" size="lg" variant="accent"` with `CreditCard h-4 w-4` + "Pay {₹total}" (or "Select a slot" and disabled when nothing is selected); spinner while paying.
  - `mt-3 flex items-center justify-center gap-1.5 text-xs text-muted-foreground` `Lock h-3.5 w-3.5` + "Secure payment via Razorpay".
- **Mobile pay bar** (below 1024px, only while slots are selected): portal on `document.body` after mount; `<motion.div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card px-4 py-3 lg:hidden">` sliding up from `y: 80` (0.2s) and back down on exit. Inside `mx-auto flex max-w-xl items-center justify-between gap-4`: text `min-w-0 text-sm` with `font-semibold` "{n} slot(s) · {₹total}" and `truncate text-xs text-muted-foreground` "{Sat, 28 Nov 10:00 AM}, ... · {min} min each"; and `Button size="md" variant="accent"` "Pay {₹total}". It sets `html[data-bottom-bar]` while open (5.7), and a `h-16 lg:hidden` spacer is rendered after the widget.
- Razorpay Checkout opens with theme colour `#bf532d`. Payment flow, toasts and redirects are in FEATURE.

### 15.6 Calendar (`components/booking/calendar.tsx`)

- Header `mb-4 flex items-center justify-between`: "Previous month" / "Next month" buttons `rounded-lg p-2 transition hover:bg-muted disabled:opacity-30` (`ChevronLeft`/`ChevronRight h-5 w-5`), disabled before the current month and after the month of the last bookable date; title "{Month} {yyyy}" `font-semibold` slides 10px up or down with the navigation direction.
- Weekday row `grid grid-cols-7 gap-1 text-center text-xs font-medium text-muted-foreground`: "Sun Mon Tue Wed Thu Fri Sat" (cells `py-1`).
- Days grid `mt-1 grid grid-cols-7 gap-1`, sliding 30px left or right between months (0.25s). Each day `motion.button` with `data-date`, `aria-pressed` and `aria-label="{Weekday}, {d} {Month} {yyyy}"` plus " (closed)" or " (unavailable)": `relative aspect-square rounded-lg text-sm font-medium transition-colors`, and:
  - open: enabled, `hover:bg-primary/10 hover:text-primary`, `whileHover={{ scale: 1.12 }}`, `whileTap={{ scale: 0.92 }}`;
  - closed (weekly off or blocked): disabled, `text-danger/70 line-through`;
  - past or beyond the window: disabled, `text-muted-foreground/35`;
  - today (unselected): `ring-1 ring-primary/40`;
  - selected: a sliding fill `<motion.span layoutId="cal-selected" className="bg-brand absolute inset-0 rounded-lg" transition={{ type: "spring", stiffness: 500, damping: 35 }} />` behind the number (`relative text-primary-foreground`).
- Legend `mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground`: `bg-brand h-3 w-3 rounded` "Selected"; `h-3 w-3 rounded ring-1 ring-primary/40` "Today"; a struck red "12" (`text-danger line-through`) "Closed".
- Unlike QuickBook, closed days here are disabled (not clickable), and the BookingWidget's empty state shows the next opening when a selected date has no free slots.

---

## 16. About, FAQ, Contact, Legal

### 16.1 About (`/about`)

- Wrapper `px-4`.
- Hero `<section className="mx-auto grid grid-cols-1 max-w-6xl gap-10 pb-20 pt-6 lg:grid-cols-12">`:
  - `Reveal immediate className="lg:col-span-7"`: eyebrow "About us"; `<h1 className="mt-5 text-5xl leading-[1.04] sm:text-6xl">We make booking feel <em className="text-accent">simple.</em></h1>`.
  - `Reveal delay={0.08} immediate className="space-y-5 text-lg leading-relaxed text-muted-foreground lg:col-span-5 lg:pt-16"`: two paragraphs (copy in FEATURE).
- Values `<section className="border-t border-border py-20">` > `mx-auto grid grid-cols-1 max-w-6xl gap-10 lg:grid-cols-12`: left `Reveal lg:col-span-4` eyebrow "What we care about" + h2 `mt-4 text-4xl leading-tight` "Four promises we keep"; right `<dl className="grid grid-cols-1 gap-x-10 gap-y-10 sm:grid-cols-2 lg:col-span-8">` of four `Reveal delay={i * 0.05} className="border-t border-foreground pt-5"` (1px rule, renders in `--border`) with `dt` `font-display text-2xl` and `dd` `mt-2 text-sm leading-relaxed text-muted-foreground`: "Transparency", "Trust", "Respect for time", "Fairness" (texts in FEATURE).
- `ClosingBand` (14.6).

### 16.2 FAQ (`/faq`)

- Wrapper `relative isolate px-4` > `mx-auto grid grid-cols-1 max-w-6xl gap-12 pt-8 lg:grid-cols-[380px_1fr] lg:gap-16`.
- Left column `lg:sticky lg:top-28 lg:self-start` (stays in view while the accordion scrolls, from 1024px):
  - `Reveal immediate`: eyebrow variant `inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-primary` with `h-0.5 w-5 rounded-full bg-accent` + "FAQ"; `<h1 className="mt-4 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">Questions? <br />We've got <Scribble>answers</Scribble></h1>` (renders regular serif, 2 lines, "answers" in accent italic); intro `mt-5 text-muted-foreground` (copy in FEATURE).
  - `Reveal delay={0.1} immediate`: help card `relative mt-8 overflow-hidden rounded-lg bg-band p-6 text-white` > `relative`: icon tile `flex h-11 w-11 items-center justify-center rounded-lg bg-accent text-accent-foreground` with `MessageCircleQuestion h-5 w-5`; `<h2 className="mt-4 text-xl font-bold">Still need help?</h2>`; `mt-1.5 text-sm text-white/75` "Our team usually replies within a few hours on working days."; `LinkButton href="/contact" variant="accent" className="mt-5 w-full"` "Contact us" + `ArrowRight h-4 w-4 transition-transform group-hover/btn:translate-x-1`; a mailto link `mt-3 flex items-center justify-center gap-2 text-sm text-white/80 underline-offset-4 hover:text-white hover:underline` with `Mail h-4 w-4` + the support email.
- Right column: `FaqList` with 8 items (questions and answers in FEATURE).
- **FaqList** (`components/faq-list.tsx`): `space-y-3`; the first item is open by default and only one is open at a time.
  - Card `<motion.div>` entering when in view (`initial { opacity: 0, y: 14 }`, `whileInView`, once, delay `i * 0.04`): `relative overflow-hidden rounded-lg border bg-card transition-all duration-300`, open `border-accent/50`, closed `border-border hover:border-primary/30` (both render as `--border`).
  - Left bar `absolute inset-y-0 left-0 w-1 transition-colors duration-300`, `bg-accent` when open, `bg-transparent` when closed (the visible "open" edge).
  - Button `flex w-full items-center gap-4 p-5 text-left sm:p-6` with `aria-expanded`: number `font-display text-lg font-extrabold tabular-nums transition-colors` zero-padded "01".."08", `text-primary` when open, `text-muted-foreground` when closed; question `flex-1 font-semibold sm:text-lg`; plus circle `<motion.span animate={{ rotate: isOpen ? 45 : 0 }}>` `flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors`, open `bg-accent text-accent-foreground` (rotated into an "x"), closed `bg-muted text-foreground`, with `Plus h-4 w-4`.
  - Answer: height/opacity expand over 0.3s; `<p className="px-5 pb-6 pl-[3.75rem] text-[15px] leading-relaxed text-muted-foreground sm:px-6 sm:pl-[4.25rem]">` (aligned under the question text).

### 16.3 Contact (`/contact`)

- Wrapper `relative isolate px-4`.
- `SectionHeading as="h1" className="pt-10" eyebrow="Contact" title={<>We'd love to <span className="text-gradient">hear from you</span></>} subtitle="Questions about a booking, a refund or anything else? Send us a message."`.
- Grid `mx-auto mt-12 grid grid-cols-1 max-w-6xl gap-6 lg:grid-cols-[1fr_1.6fr]`:
  - Left `space-y-4`: three info cards, each in `Reveal delay={i * 0.08} x={-20} y={0}` (slides in from the left): `<a className="group flex items-start gap-4 rounded-lg border border-border bg-card p-5 transition hover:-translate-y-1 hover:border-primary/40">` (rises 4px on hover) with an icon tile `flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform duration-500` (`Mail`, `Phone`, `MapPin` at `h-5 w-5`) and text `min-w-0`: label `text-sm text-muted-foreground` ("Email", "Phone", "Address") and value `break-words font-medium`. Email links to `mailto:`, phone to `tel:` (spaces removed), address has no link.
  - Right `Reveal delay={0.1}` > `rounded-lg border border-border bg-card p-6 sm:p-8` > `ContactForm`.
- **ContactForm** (`components/contact-form.tsx`):
  - Form `space-y-4`: `grid grid-cols-1 gap-4 sm:grid-cols-2` with Field "Name" (placeholder "Your name") and Field "Email" ("you@example.com"); Field "Subject" ("How can we help?"); Field "Message" (Textarea `rows={5}`, "Tell us more…"); a honeypot "Website" input in `absolute -left-[9999px] h-0 w-0 overflow-hidden` with `aria-hidden` and `tabIndex={-1}`; submit `Button type="submit" className="w-full sm:w-auto"` with `Send h-4 w-4` (moves up-right on hover) + "Send message".
  - Sent state (form fades up 10px out, success scales in from 0.9): `flex h-full flex-col items-center justify-center py-16 text-center` with `CheckCircle2 h-14 w-14 text-success`, `<h3 className="mt-4 text-xl font-semibold">Message sent!</h3>`, `mt-2 text-sm text-muted-foreground` "We'll get back to you as soon as possible.", `Button variant="outline" className="mt-6"` "Send another".

### 16.4 Legal pages (`/legal/terms`, `/legal/privacy`, `/legal/refund`)

- `LegalPage({ title, updated, children })` (`components/legal-page.tsx`): `px-4` > `mx-auto max-w-3xl pt-10`.
  - `Reveal` (framer): `<p className="text-sm font-semibold text-primary">Legal</p>`; `<h1 className="mt-2 text-4xl font-bold tracking-tight">{title}</h1>` (renders regular serif, -0.01em); `mt-2 text-sm text-muted-foreground` "Last updated: {updated}" (all three use "26 November 2026").
  - `Reveal delay={0.1}`: `<article className="mt-10 space-y-6 rounded-lg border border-border bg-card p-6 text-[15px] leading-relaxed text-muted-foreground sm:p-10 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-foreground [&_ul]:space-y-1.5">`. Section headings are `<h2>` numbered "1. ..." (serif 18px, foreground; the semibold renders regular), lists are disc bullets indented 20px, `strong` is foreground.
- Terms: the link to the refund policy is `<a className="text-primary underline" href="/legal/refund">`.
- Refund page "2. Refund amount" has two tiles in `grid grid-cols-1 gap-4 sm:grid-cols-2`: `rounded-lg bg-success/10 p-5` with `text-3xl font-semibold text-success` "70%" and `mt-1 text-sm` text, and `rounded-lg bg-warning/10 p-5` with `text-warning` "50%".
- Full texts in FEATURE.

---

## 17. Auth pages (`/login`, `/register`, `/forgot-password`, `/reset-password`)

### 17.1 Layout (`(auth)/layout.tsx`)

- `grid grid-cols-1 min-h-screen lg:grid-cols-2`.
- Left `relative flex flex-col px-6 py-6 sm:px-12`: top row `flex items-center justify-between` with `<Logo />` and `<ThemeToggle />`; then `flex flex-1 items-center justify-center py-10` > `w-full max-w-md` (448px) holding the form, vertically centred.
- Right: `AuthShowcase` (only from 1024px).
- No navbar, footer, BackButton, ScrollProgress or ScrollTopButton on these pages (NavProgress still runs).

### 17.2 AuthShowcase (`components/auth/showcase.tsx`)

- `sticky top-0 hidden h-screen overflow-hidden bg-band p-12 text-white lg:flex lg:flex-col lg:justify-between` (charcoal in both themes, fills the viewport height, stays while the form column scrolls).
- Top: `relative flex items-center gap-2 text-sm font-semibold text-white/80` with a dot `h-2 w-2 rounded-full bg-accent` + the app name.
- Middle `relative max-w-md`:
  - `<motion.h2 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="text-4xl font-extrabold leading-[1.1] tracking-tight">Appointments, without the <Scribble>back-and-forth.</Scribble></motion.h2>` (renders regular serif; accent italic words).
  - `mt-4 text-white/75` "Clinics, grounds, studios and more. Pick a time, pay securely and get an instant confirmation."
  - `<ul className="mt-10 space-y-6">` of three items, each `motion.li` from `{ opacity: 0, y: 10 }`, delay `0.2 + i * 0.1`, 0.4s, `flex gap-4`: icon tile `flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground` (`CalendarCheck2`, `ShieldCheck`, `RotateCcw` at `h-5 w-5`), title `font-semibold` and text `mt-0.5 text-sm text-white/70`: "Live availability" / "See open slots in real time and book in a few clicks."; "Secure payments" / "Pay with UPI, cards or netbanking through Razorpay."; "Fair cancellations" / "Raise a ticket from your account; approved refunds go back to you."
- Bottom: `relative text-xs text-white/60` "Payments secured by Razorpay".
- The component comment still says "deep navy with a soft coral glow"; that comment is stale. The panel is the charcoal band with no glow.

### 17.3 Shared form parts (`components/auth/auth-forms.tsx`)

- Every form wraps its rows in `<div className="enter-stagger space-y-5">` (CSS stagger, visible before JavaScript). Each row is a plain element (`div`/`p`), not a motion component.
- Headings: `<h1 className="text-3xl font-bold tracking-tight">` (renders regular serif 30px) with a subtitle `mt-2 text-muted-foreground`.
- `PasswordInput`: `relative` wrapper, `Input` with `pr-11`, and a toggle button `absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground` (36px square hit area) showing `Eye` / `EyeOff h-4 w-4`, `aria-label` "Show password" / "Hide password".
- Google button (only when Google sign-in is configured): `Button variant="outline" className="w-full"` with a 16px "G" SVG (`#EA4335`) + "Continue with Google", then a divider row `flex items-center gap-3 text-xs text-muted-foreground` with `h-px flex-1 bg-border` lines around "or".
- In-text links: `text-primary hover:underline` (`font-medium` for "Create an account" and "Log in"); terms links `text-primary underline underline-offset-2`.
- Submit buttons: `Button type="submit" className="w-full" size="lg"` (52px, charcoal primary) with a spinner while loading.

### 17.4 Login

Rows: heading "Welcome back" + "Log in to manage your bookings."; optional Google block; Field "Email" (placeholder "you@example.com"); Field "Password" (`PasswordInput`, placeholder "••••••••") with `mt-2 text-right` link "Forgot password?" (`text-sm text-primary hover:underline`); "Log in" button; `text-center text-sm text-muted-foreground` "New here? Create an account". Logged-in visitors are redirected (FEATURE).

### 17.5 Register

Rows: heading "Create your account" + "It takes 30 seconds and it's free."; optional Google block; Field "Full name" ("Jane Doe"); `grid grid-cols-1 gap-4 sm:grid-cols-2` with "Email" ("you@example.com") and "Phone (optional)" ("+91 98xxxxxx"); same grid with "Password" ("Min 8 characters") and "Confirm password" ("Repeat password"), both `PasswordInput`; the password rules line `-mt-2 text-xs text-muted-foreground` (text in FEATURE, ending with "."); `text-xs text-muted-foreground` "By creating an account you agree to our Terms and Privacy Policy." with both links; "Create account" button; `text-center text-sm text-muted-foreground` "Already have an account? Log in".

### 17.6 Forgot password

Rows: a tile `flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary` with `Mail h-6 w-6`, heading `mt-4` "Forgot password?" + "Enter your email and we'll send you a reset link."; Field "Email"; "Send reset link" button; `text-center text-sm` link "Back to login". Sent state (scales in from 0.95, centred): `MailCheck mx-auto h-14 w-14 text-success`, `<h1 className="mt-4 text-2xl font-bold">Check your inbox</h1>`, `mt-2 text-muted-foreground` text (FEATURE), `mt-6 inline-block text-sm font-medium text-primary hover:underline` "Back to login".

### 17.7 Reset password

Rows: tile with `KeyRound h-6 w-6` and heading `mt-4` "Set a new password"; when the token is missing, an alert `rounded-lg bg-danger/10 p-3 text-sm text-danger` "This reset link is missing its token. Request a new one." (and the submit is disabled); Field "New password" with the password-rules hint; Field "Confirm password"; "Update password" button.

---

## 18. Account pages

All are inside the site layout (navbar, BackButton row, footer). Their headers use framer `Reveal` (not immediate).

### 18.1 My bookings (`/account/bookings`)

- Container `mx-auto max-w-4xl px-4 pt-6`.
- `Reveal`: `<h1 className="text-3xl font-bold tracking-tight">My bookings</h1>` (regular serif) and `mt-1 text-muted-foreground` "Hi {first name}, here are all your appointments."
- `Reveal delay={0.1} className="mt-8"` > `BookingsTabs`:
  - Segmented control `inline-flex rounded-lg border border-border bg-card p-1` with three buttons "Upcoming", "Past", "Cancelled", each followed by a count `<span className="opacity-70">({n})</span>`; button `relative rounded-lg px-4 py-2 text-sm font-medium transition-colors`, active `text-primary-foreground` over `<motion.span layoutId="bk-tab" className="bg-brand absolute inset-0 rounded-lg" transition={{ type: "spring", stiffness: 400, damping: 30 }} />`, inactive `text-muted-foreground hover:text-foreground`. Switching is client-side.
  - List `mt-6 space-y-3` with `AnimatePresence mode="popLayout"`; each row wrapper enters from `{ opacity: 0, y: 16 }` (delay `i * 0.04`) and exits to `{ opacity: 0, x: -20 }`.
  - Row link `group flex flex-col gap-3 rounded-lg border border-border bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/40 sm:flex-row sm:items-center` (rises 2px on hover):
    - Date tile `bg-brand flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg` (56px) with the month `text-[10px] uppercase` and the day number `text-xl font-bold leading-none` (Manrope).
    - Text `min-w-0 flex-1`: `flex flex-wrap items-center gap-2` with `<h3 className="font-semibold">{place}</h3>` and `StatusBadge`; meta `mt-1 flex flex-wrap gap-x-4 text-sm text-muted-foreground` with `CalendarDays h-3.5 w-3.5` + "Sat 28 Nov 2026", `Clock h-3.5 w-3.5` + "10:00 AM - 11:00 AM", and the code `font-mono text-xs leading-5`.
    - Right `flex items-center justify-between gap-3 sm:justify-end`: amount `font-semibold` and `ChevronRight h-5 w-5 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-primary`.
  - Empty tab: `flex flex-col items-center rounded-lg border border-dashed border-border py-16 text-center` (fades in) with `Inbox h-12 w-12 text-muted-foreground`, `mt-3 font-medium` "No upcoming bookings" / "No past bookings" / "No cancelled bookings", and on Upcoming only `LinkButton href="/places" className="mt-5" size="sm"` "Book a slot".

### 18.2 Booking detail (`/account/bookings/[id]`)

- Container `mx-auto max-w-3xl px-4 pt-6` > `Reveal` > card `overflow-hidden rounded-lg border border-border bg-card`.
- Header band `bg-brand p-6` (charcoal with off-white text in light; bone with dark text in dark):
  - Row `flex flex-wrap items-start justify-between gap-3`: left `text-sm opacity-80` "Booking ID" over the code `font-mono text-xl font-bold`; right the status badge inside `rounded-full bg-white px-1 py-0.5` (a white pill so the tinted badge stays readable on the dark band).
  - `<h1 className="mt-6 text-2xl font-bold">{place}</h1>` (regular serif 24px) and `<p className="opacity-80">{category}</p>`.
- Info grid `grid grid-cols-1 gap-6 p-6 sm:grid-cols-2` of items `flex gap-3`: tile `flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary` with the icon `h-5 w-5`, then label `text-xs text-muted-foreground` over value `font-medium`: `CalendarDays` "Date" ("Sat, 28 Nov 2026"); `Clock` "Time" ("10:00 AM - 11:00 AM"); `MapPin` "Address" (when set); `CreditCard` "Payment" ("₹500 · Paid", or "₹500 · {status in lower case with a space}", or "₹500 · -"); `MessageSquare` "Your notes" (when set).
- Ticket box (when a cancellation ticket exists) `mx-6 mb-6 rounded-lg border border-border bg-muted/40 p-5`: row `flex flex-wrap items-center justify-between gap-2` with `flex items-center gap-2 font-semibold` `Ticket h-4 w-4 text-primary` + "Cancellation ticket" and its `StatusBadge`; `mt-2 text-sm text-muted-foreground` "Reason: ..."; `mt-1 text-sm` "Refund issued: **₹X** (p%)" (approved) or "Refund if approved: **₹X** (p%)"; optional `mt-1 text-sm text-muted-foreground` "Note from us: ...".
- Action bar (only for the booking's own customer, a confirmed booking that has not started): `flex flex-wrap justify-end gap-2 border-t border-border p-6` > `CancelRequest`.

### 18.3 CancelRequest (`components/account/cancel-request.tsx`)

- Trigger `Button variant="outline" className="border-danger/40 text-danger hover:bg-danger/10"` "Request cancellation" (red text, red-tinted 40% red border, red-tinted hover fill).
- `Modal title="Request cancellation"` > `space-y-4`:
  - Notice `flex gap-3 rounded-lg p-4 text-sm`, `bg-success/10` for 70% or `bg-warning/10` for 50%, with `AlertTriangle h-5 w-5 shrink-0` in `text-success` / `text-warning`; `font-semibold` "If approved, you'll get {₹refund} back ({pct}% of {₹amount})" and `mt-1 text-muted-foreground` explanation (FEATURE).
  - Field "Reason for cancellation" with a Textarea placeholder "Let us know why you're cancelling…" (max 1000).
  - Buttons `flex justify-end gap-2`: ghost "Keep booking"; danger "Raise ticket" (disabled until at least 5 characters, spinner while sending).

### 18.4 Profile (`/account/profile`)

- Container `mx-auto max-w-2xl px-4 pt-6`.
- `Reveal className="flex items-center gap-4"`: initials tile `bg-brand flex h-16 w-16 shrink-0 items-center justify-center rounded-lg text-xl font-bold` (64px); `min-w-0` text with `<h1 className="text-2xl font-bold">{name}</h1>` (regular serif) and `text-sm text-muted-foreground` "Owner" or "Customer" + " · member since {November 2026}" (formatted with `toLocaleDateString("en-IN", { month: "long", year: "numeric" })`).
- `Reveal delay={0.1} className="mt-8 rounded-lg border border-border bg-card p-6 sm:p-8"` > `ProfileForm`:
  - `space-y-5`: `grid grid-cols-1 gap-4 sm:grid-cols-2` with "Full name" and "Phone"; Field "Email" (disabled input, 60% opacity, hint "Email can't be changed"); divider `h-px bg-border`; `text-sm font-semibold` "Change password"; `grid grid-cols-1 gap-4 sm:grid-cols-2` with "Current password" (only when the account has a password) and "New password" (hint "Leave blank to keep it. 8+ characters with a letter and a number."); `Button type="submit"` "Save changes".

---

## 19. Booking success, booking failed, 404

### 19.1 AnimatedCheck (`components/booking/animated-check.tsx`)

`AnimatedCheck({ tone = "success" | "danger" })`: wrapper `<motion.div className="relative mx-auto h-24 w-24">` (96px) springing in from `scale: 0` (`stiffness: 260, damping: 18`); `<svg viewBox="0 0 52 52" className="relative h-24 w-24">` with a circle `cx=26 cy=26 r=24`, no fill, stroke `var(--success)` or `var(--danger)`, width 3, drawing its path over 0.6s; then (delay 0.5s, 0.4s) a check `M15 27 l7 7 l15 -16` or a cross `M18 18 l16 16 M34 18 l-16 16`, stroke width 4, round caps (and round joins for the check).

### 19.2 /booking/success

- Container `mx-auto max-w-lg px-4 py-6 text-center`. While any booking of the payment is still pending, `AutoRefresh` calls `router.refresh()` every 3000ms (no visible element).
- `AnimatedCheck` (success).
- `Reveal delay={0.3}`: `<h1 className="mt-6 text-3xl font-bold">` "Confirming your payment…" (processing) or "You're booked" (regular serif); `mt-2 text-muted-foreground` sentence (FEATURE).
- `Reveal delay={0.45}`: card `mt-8 rounded-lg border border-border bg-card p-6 text-left`:
  - `<h2 className="text-lg font-bold">{place}</h2>` (regular serif); address line `mt-1 flex items-center gap-1.5 text-sm text-muted-foreground` with `MapPin h-4 w-4 text-primary` (when set).
  - Dashed rule `my-4 border-t border-dashed border-border` (a ticket-stub look).
  - `<ul className="space-y-2">`, one link per booking `group flex items-center gap-3 rounded-lg border border-border p-3 transition hover:border-primary/40 hover:bg-muted/40` to the booking detail: `min-w-0 flex-1 text-sm` with `flex items-center gap-1.5 font-medium` `CalendarDays h-4 w-4 text-primary` + date, and `mt-0.5 flex items-center gap-1.5 text-muted-foreground` `Clock h-4 w-4` + "{start} - {end} · " + code `font-mono text-xs`; then `StatusBadge`; then `ChevronRight h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5`.
  - `mt-4 flex items-center justify-end gap-1.5 text-sm` `Receipt h-4 w-4 text-primary` + "Paid **₹X**"; when part was refunded automatically, `mt-1 text-right text-xs text-muted-foreground` "{₹X} refunded automatically for slots that were no longer available."
- `Reveal delay={0.6} className="mt-8 flex flex-wrap justify-center gap-3"`: `LinkButton` "My bookings" (primary) and `LinkButton variant="outline"` "Book more" (back to the place).

### 19.3 /booking/failed

Container `mx-auto max-w-lg px-4 py-16 text-center`: `AnimatedCheck tone="danger"`; `Reveal delay={0.3}` with `<h1 className="mt-6 text-3xl font-bold">Payment unsuccessful</h1>` and `mt-2 text-muted-foreground` explanation (FEATURE); `Reveal delay={0.45} className="mt-8 flex flex-wrap justify-center gap-3"` with `LinkButton` "Try again" (/places), outline "My bookings", ghost "Contact support" (/contact).

### 19.4 404 (`src/app/not-found.tsx`)

No navbar or footer. `relative isolate flex min-h-screen flex-col items-center justify-center px-4 text-center`: `Compass h-16 w-16 text-primary`; `<h1 className="mt-6 text-7xl font-bold tracking-tight text-primary">404</h1>` (regular serif 72px in primary); `mt-4 text-xl font-semibold` "This page wandered off"; `mt-2 max-w-md text-muted-foreground` "The page you're looking for doesn't exist or has moved."; `mt-8 flex gap-3` with `LinkButton href="/"` "Go home" and `LinkButton href="/places" variant="outline"` "Book a slot".

---

## 20. Owner dashboard shell (`components/dashboard/sidebar.tsx`, `DashboardShell`)

### 20.1 Grid and collapse

- Root `min-h-screen lg:grid lg:[grid-template-columns:var(--side-w)_1fr] lg:transition-[grid-template-columns] lg:duration-300 lg:ease-out` with inline `--side-w` = `264px` expanded or `84px` collapsed. Below 1024px the root is a plain block (no sidebar column).
- Collapse state is saved in `localStorage` key `slotly:sidebar-collapsed` ("1" or "0") and restored after mount (server and first client render are always expanded, so the HTML matches). Ctrl+B (Cmd+B on Mac) toggles it anywhere.

### 20.2 Desktop sidebar (from 1024px)

- `<aside className="sticky top-0 z-40 hidden h-screen flex-col justify-between border-r border-border bg-card/50 py-4 lg:flex">` with `px-4` expanded or `px-3` collapsed. A translucent card tint over the page background.
- Edge toggle, wrapped in `Tooltip className="absolute -right-3.5 top-7 z-10"` (sits on the sidebar's right edge, half outside): `<button aria-label="Collapse sidebar" | "Expand sidebar" aria-expanded={!collapsed} className="group flex h-7 w-7 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-all duration-300 hover:scale-110 hover:border-primary/50 hover:text-primary">` with `ChevronLeft h-4 w-4 transition-transform duration-300` (rotated 180deg when collapsed). Tooltip content: "Collapse sidebar" / "Expand sidebar" + `<kbd className="rounded border border-current/30 px-1 font-mono text-[10px] opacity-80">Ctrl B</kbd>`.
- Top block `min-w-0`:
  - Logo row `flex items-center py-2`, `px-2` expanded or `justify-center px-0` collapsed: `Logo href="/dashboard" compact={collapsed}` (collapsed shows only the tile).
  - Section label `mb-2 mt-6 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground`, `px-4` with the text "Manage", or `text-center` "···" when collapsed.
  - Nav list `space-y-1` (7 items, label, path, icon): Overview `/dashboard` `LayoutDashboard`; Places `/dashboard/places` `MapPinned`; Bookings `/dashboard/bookings` `CalendarRange`; Cancellations `/dashboard/tickets` `Ticket` (badge: open tickets); Payments `/dashboard/payments` `CreditCard`; Customers `/dashboard/customers` `Users`; Messages `/dashboard/messages` `Mail` (badge: unread messages). Overview is active only on exactly `/dashboard`; the others when the path starts with their href.
  - Item `<li className="relative">`: when active, a fill `<motion.span layoutId="side-active" className="absolute inset-0 rounded-lg bg-primary/10" transition={{ type: "spring", stiffness: 400, damping: 32 }} />` and a terracotta marker `<motion.span layoutId="side-bar" className="absolute left-0 top-2 h-6 w-1 rounded-r-full bg-accent" />` (both slide between items). Link `relative flex w-full items-center gap-3 rounded-lg py-2.5 text-sm font-medium transition-colors`, `px-4` expanded or `justify-center px-0` collapsed, active `text-primary`, inactive `text-muted-foreground hover:bg-muted hover:text-foreground`. Icon `h-[18px] w-[18px]`. Expanded: label `flex-1 whitespace-nowrap` and, when the count is above 0, a pill `rounded-full bg-danger px-2 py-0.5 text-[11px] font-bold text-white dark:text-slate-950`. Collapsed: the label is hidden, the link gets `aria-label="{label}"` or "{label} ({n})", a dot `absolute -right-1.5 -top-1.5 h-2.5 w-2.5 rounded-full bg-danger ring-2 ring-card` sits on the icon, and the item is wrapped in a right-side Tooltip (`className="flex w-full"`) showing the label plus a pill `rounded-full bg-danger px-1.5 text-[10px] font-bold leading-4 text-white dark:text-slate-950` with the count.
- Footer (bottom of the sidebar):
  - Expanded `space-y-2`: link "View website" `flex items-center gap-3 whitespace-nowrap rounded-lg px-4 py-2.5 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground` with `ExternalLink h-[18px] w-[18px]`; user card `flex items-center gap-3 rounded-lg border border-border p-3` with initials tile `bg-brand flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold`, `min-w-0 flex-1` name `truncate text-sm font-semibold` and email `truncate text-xs text-muted-foreground`, and a log-out icon button `rounded-lg p-1.5 text-muted-foreground transition hover:bg-danger/10 hover:text-danger` (`LogOut h-4 w-4`, `aria-label="Log out"`).
  - Collapsed `flex flex-col items-center gap-2`: "View website" icon link `flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground` (Tooltip "View website"); the initials tile `bg-brand flex h-9 w-9 ... text-xs font-bold` with `tabIndex={0}` and `aria-label="{name}, {email}"` (Tooltip with name `block font-semibold` over email `block opacity-75`, `leading-tight`); log-out button `rounded-lg p-2 ...` (Tooltip "Log out").

### 20.3 Header and main

- Right column `min-w-0`.
- `<header className="glass sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border px-4 sm:px-8">` (solid card colour, 64px). Children in order (spread by `justify-between`): the "Open menu" button `flex h-10 w-10 items-center justify-center rounded-lg border border-border lg:hidden` (`Menu h-5 w-5`); a group `flex items-center gap-3` with `BackButton fallback="/dashboard" hideOn={["/dashboard"]}` and, from 1024px, `hidden text-sm text-muted-foreground lg:block` "Welcome back, **{first name}**" (name `font-semibold text-foreground`); `OwnerLive` (renders nothing; live updates have no on-screen indicator); `ThemeToggle`.
- `<main className="p-4 sm:p-8">{children}</main>` (pages are wrapped in `PageFade`), then `ScrollTopButton`.

### 20.4 Mobile drawer (below 1024px)

- Backdrop `fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden` (fades; click closes).
- Panel `<motion.aside className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col justify-between bg-card p-4 lg:hidden">` (288px) sliding from `x: "-100%"` with a spring `stiffness: 350, damping: 35`.
- Top: row `flex items-center justify-between px-2 py-2` with the full `Logo href="/dashboard"` and a close button `rounded-lg p-1.5 hover:bg-muted` (`X h-5 w-5`, `aria-label="Close menu"`); `mt-6` the expanded nav list (tapping an item closes the drawer). Bottom: the expanded footer. No "Manage" label in the drawer.

---

## 21. Dashboard pages and their components

### 21.1 PageHeader (`components/dashboard/page-header.tsx`)

`PageHeader({ title, description, action, eyebrow = "Dashboard" })`: wrapper `mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between`; left `min-w-0`: eyebrow `inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground` with the `h-px w-6 bg-accent` hairline; `<h1 className="mt-2 text-4xl sm:text-5xl">{title}</h1>` (serif); description `mt-1.5 text-sm text-muted-foreground`; right action wrapper `shrink-0`.

### 21.2 Overview (`/dashboard`)

Root `space-y-8` (32px between blocks), in this order:

1. **Welcome banner** `<section className="relative overflow-hidden rounded-lg bg-band px-6 py-8 text-white sm:px-10 sm:py-10">` > `relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between`:
   - Left: eyebrow variant `inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-white/70` with `h-0.5 w-5 rounded-full bg-accent` + the date "EEEE, d MMMM" ("FRIDAY, 27 NOVEMBER") in the business time zone; `<h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">{Good morning|Good afternoon|Good evening}, <Scribble>{first name}</Scribble></h1>` (regular serif, name in accent italic); summary `mt-3 max-w-xl text-white/75` (sentence in FEATURE).
   - Right `flex flex-wrap gap-3`: when tickets are open, link `inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-sm font-semibold text-accent-foreground transition-all hover:-translate-y-0.5` with `Ticket h-4 w-4` + "Review tickets"; always link `inline-flex h-11 items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/15` with `CalendarRange h-4 w-4` + "All bookings" (translucent white on the band with a `white/20` border).
2. **PendingRefunds** (only when a refund must be done by hand): `<section aria-labelledby="pending-refunds-title" className="rounded-lg border border-danger/40 bg-card p-5 sm:p-6">`: `flex gap-3` with tile `flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-danger/40 text-danger` (`CircleAlert h-[18px] w-[18px]`), `<h2 className="font-display text-xl">` "{n} refund(s) to do by hand", `mt-1 text-sm text-muted-foreground` explanation; list `mt-4 divide-y divide-border border-t border-border text-sm`, rows `grid grid-cols-1 gap-2 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_6rem_auto] md:items-center md:gap-4`: customer `truncate font-medium` over "{place} · {code}" `truncate text-xs text-muted-foreground`; payment reference `truncate font-mono text-xs text-muted-foreground` (or "No payment reference"); amount `font-medium tabular-nums md:text-right`; `Button variant="outline" size="sm"` `Check h-4 w-4` + "Mark refunded".
3. **FailedEmails** (only when some emails failed): same panel classes, `aria-labelledby="failed-emails-title"`; header `flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between` with the tile (`MailWarning`), `<h2 className="font-display text-xl">` "{n} email(s) could not be sent", text "Customers may be missing confirmations or reset links. Check the email settings, then retry.", and `Button variant="outline" size="sm"` `RotateCcw h-4 w-4` + "Retry now"; list rows `grid grid-cols-1 gap-1 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto] md:items-center md:gap-4`: subject `truncate font-medium` over "to {email} · {d MMM, h:mm a}" `truncate text-xs text-muted-foreground`; error `truncate text-xs text-danger` (or "Unknown error"); "{n} attempt(s)" `text-xs text-muted-foreground md:text-right`. Footer `mt-2 text-xs text-muted-foreground` "and {n} more" when more than 5.
4. **KPI cards** `grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4` of four `StatCard`s: "Today's appointments" (icon calendar, hint "Confirmed for today"); "Revenue this month" (icon rupee, prefix "₹", hint "Net of refunds"); "Upcoming bookings" (icon check, hint "Confirmed, not started"); "Open cancellation tickets" (icon ticket, hint "Waiting for your review" or "All caught up").
5. **Charts**: `OverviewCharts` (section 13).
6. **Today's schedule** card `rounded-lg border border-border bg-card p-6`:
   - Header `mb-4 flex items-center justify-between`: `<h3 className="font-display text-lg font-bold">Today's schedule</h3>` (regular serif) and link `group flex items-center gap-1 text-sm text-primary` "All bookings" + `ArrowRight h-4 w-4 transition group-hover:translate-x-1`.
   - Empty: `flex flex-col items-center py-10 text-center text-sm text-muted-foreground` with `CalendarX2 h-10 w-10` and `mt-2` "No appointments today".
   - List `divide-y divide-border`; every row uses the same grid so columns line up: `grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-1.5 py-3 md:grid-cols-[5rem_minmax(0,1fr)_12rem_6rem_11.5rem]`:
     - time `font-mono text-sm font-semibold` ("10:00 AM");
     - details `min-w-0 flex-1`: customer `font-medium`, then `text-xs text-muted-foreground` "{place} · {code}";
     - contact `col-start-2 min-w-0 md:col-start-auto`: with a phone, a tap-to-call link `inline-flex items-center gap-1.5 text-sm font-medium tabular-nums hover:text-accent` (`tel:` with only digits and "+") with `Phone h-3.5 w-3.5 text-muted-foreground`; without, a `mailto:` link `inline-flex max-w-full items-center gap-1.5 text-sm text-muted-foreground hover:text-accent` with `Mail h-3.5 w-3.5 shrink-0` and the email `truncate`, wrapped in `Tooltip side="top" className="max-w-full"` showing the full email;
     - amount `col-start-2 text-sm font-medium tabular-nums md:col-start-auto md:text-right`;
     - status `col-start-2 md:col-start-auto md:justify-self-end` with `StatusBadge` (raw booking status).
   - Below 768px: two columns (time | details), with contact, amount and status stacked under the details in column 2. From 768px: five columns (time 80px | details | contact 192px | amount 96px right-aligned | status 184px right-aligned).

### 21.3 StatCard (`components/dashboard/stat-card.tsx`)

`<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.08, duration: 0.5 }} whileHover={{ y: -3 }} className="group relative overflow-hidden rounded-lg border border-border bg-card p-5">`:
- Top hairline `absolute inset-x-0 top-0 h-0.5 bg-accent` (2px terracotta line across the card top).
- Row `flex items-center justify-between`: label `text-sm font-medium text-muted-foreground`; neutral icon tile `flex h-9 w-9 items-center justify-center rounded-md border border-border text-muted-foreground` with the icon `h-5 w-5` (calendar `CalendarClock`, rupee `IndianRupee`, ticket `Ticket`, check `CalendarCheck2`).
- Value `Counter` `mt-3 block font-display text-4xl` (counts up over 1.8s).
- Hint `mt-1 text-xs text-muted-foreground`.
- Hover: the card rises 3px.

### 21.4 Table (`components/dashboard/table.tsx`)

`Table({ head, children, empty })`:
- Wrapper `overflow-hidden rounded-lg border border-border bg-card`; `<table className="w-full text-sm">`.
- `<thead className="max-xl:hidden">` row `border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground`; `th` `px-6 py-3.5 font-semibold`, the last column `text-right`.
- `tbody` classes: `divide-y divide-border [&>tr]:transition-colors [&>tr:hover]:bg-muted/40 [&_td]:px-6 [&_td]:py-4 [&_td]:align-top` plus the card layout below xl: `max-xl:[&>tr]:grid max-xl:[&>tr]:grid-cols-1 max-xl:[&>tr]:gap-4 max-xl:[&>tr]:p-5 sm:max-xl:[&>tr]:grid-cols-2 lg:max-xl:[&>tr]:grid-cols-3 max-xl:[&_td]:p-0 max-xl:[&_td]:text-left max-xl:[&_td]:before:mb-1 max-xl:[&_td]:before:block max-xl:[&_td]:before:text-[11px] max-xl:[&_td]:before:font-semibold max-xl:[&_td]:before:uppercase max-xl:[&_td]:before:tracking-wider max-xl:[&_td]:before:text-muted-foreground max-xl:[&_td]:before:content-[attr(data-label)]`.
- Every `td` carries `data-label` equal to its column heading, so below 1280px each row is a card with small uppercase labels above each value; rows are separated by the `divide-y` rule and highlight on hover.
- `empty`: `<p className="py-14 text-center text-sm text-muted-foreground">Nothing to show here yet.</p>` under the (empty) table.
- Amount cells use `xl:text-right` so they align right only in table mode.

### 21.5 FilterBar (`components/dashboard/filter-bar.tsx`)

`FilterBar({ selects = [], dates = false, searchPlaceholder = "Search…" })`, wrapper `mb-6 space-y-3`:
- Row 1 `flex flex-wrap items-center gap-3`: search `relative min-w-64 flex-1` with `Search pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground` and `Input className="pl-10" aria-label="Search" maxLength={100}` (URL updates 350ms after typing stops); one `Dropdown` per select with `label` (for example "Status", "Place"), first option "All", `className="w-full sm:w-56"`; when there is no date row and any filter is set, the "Clear filters" button at the end.
- Row 2 (only with `dates`) `flex flex-wrap items-center justify-end gap-3` (right-aligned): `flex items-center gap-1.5 text-sm text-muted-foreground` `CalendarRange h-4 w-4` + "Slot date"; `DatePicker label="From date" placeholder="From" className="w-48"` (max = to); `text-sm text-muted-foreground` "to"; `DatePicker label="To date" placeholder="To" className="w-48"` (min = from); "Clear filters" when any filter is set.
- "Clear filters": `flex h-11 items-center gap-1 rounded-lg px-3 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground` with `X h-4 w-4`.
- Every change replaces the URL without scrolling (FEATURE).

### 21.6 Pagination (`components/dashboard/pagination.tsx`)

Hidden when there is one page or none. `<nav aria-label="Pagination" className="mt-6 flex items-center justify-between text-sm">`: muted "Page {p} of {n}"; `flex gap-2` with "Prev" (`ChevronLeft h-4 w-4` before) and "Next" (`ChevronRight` after). Items share `flex h-10 items-center gap-1 rounded-lg border border-border px-3.5 text-sm transition`; available: a link with `hover:border-primary/40 hover:bg-muted`; unavailable: `<span aria-disabled="true">` with `cursor-not-allowed bg-muted/50 text-muted-foreground` (not a link).

### 21.7 Bookings (`/dashboard/bookings`)

- `PageHeader title="Bookings" description="{n} booking(s) found"`.
- `FilterBar searchPlaceholder="Search booking ID, name or email…" dates` with selects "Status" (options "Confirmed", "Cancel requested", "Cancelled", "Pending", "Expired") and "Place" (places sorted by name).
- `Table head={["Booking", "Customer", "Place", "Slot", "Status", "Amount"]}`:
  - Booking `whitespace-nowrap`: code link `inline-flex min-h-6 items-center font-mono text-xs font-semibold text-primary hover:underline` (24px tap height) to the booking detail, then `mt-0.5 text-xs text-muted-foreground` "Booked {d MMM, h:mm a}".
  - Customer `min-w-0`: name `font-medium`; email in `Tooltip side="top" className="block max-w-56"` as `<p tabIndex={0} className="truncate text-xs text-muted-foreground outline-none">` (truncated at 224px, full email in the tooltip); phone `whitespace-nowrap text-xs text-muted-foreground` when set.
  - Place: plain name.
  - Slot `whitespace-nowrap`: "Sat 28 Nov 2026" over `text-xs text-muted-foreground` "10:00 AM - 11:00 AM".
  - Status `whitespace-nowrap`: `StatusBadge`.
  - Amount `whitespace-nowrap font-semibold tabular-nums xl:text-right`.
- `Pagination` (20 per page).

### 21.8 Payments (`/dashboard/payments`)

- `PageHeader title="Payments" description="All Razorpay transactions and refunds."`.
- Stats `mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3`: `StatCard`s "Gross collected" (rupee), "Refunded" (ticket), "Net revenue" (check), all with prefix "₹" and no hint.
- `FilterBar searchPlaceholder="Search payment ID, order ID, booking or customer…"` with select "Status" whose options are lower case: "paid", "partially refunded", "refunded", "created", "failed".
- `Table head={["Date", "Customer", "Booking", "Razorpay IDs", "Status", "Amount"]}`:
  - Date `whitespace-nowrap`: "27 Nov 2026" over `text-xs text-muted-foreground` "3:45 PM".
  - Customer: first booking's customer name or "-".
  - Booking: code `font-mono text-xs`; when the payment covers several slots a pill `ml-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary` "+{n} more"; then `text-xs text-muted-foreground` "{place}" + " · {n} slots".
  - Razorpay IDs `break-all font-mono text-[11px] text-muted-foreground`: payment ID (or "-"), order ID, and "Refund: {id}" when refunded.
  - Status: `StatusBadge` of the payment status.
  - Amount `whitespace-nowrap tabular-nums xl:text-right`: `font-semibold` amount, and when refunded `text-xs text-danger` "−₹X" (the first character is the Unicode minus sign U+2212).
- `Pagination` (25 per page).

### 21.9 Customers (`/dashboard/customers`)

- `PageHeader title="Customers" description="{n} registered customer(s)"`; `FilterBar searchPlaceholder="Search name, email or phone…"` (no selects).
- `Table head={["Customer", "Phone", "Joined", "Active bookings", "Spent"]}`: Customer = `flex items-center gap-3` with initials tile `bg-brand flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold` and `min-w-0` name `font-medium` over the email in `Tooltip side="top" className="block max-w-64"` (`truncate text-xs text-muted-foreground outline-none`, `tabIndex={0}`); Phone `whitespace-nowrap` (or "-"); Joined `whitespace-nowrap` "27 Nov 2026" (`toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })`); Active bookings `tabular-nums`; Spent `whitespace-nowrap font-semibold tabular-nums xl:text-right`.
- `Pagination` (25 per page).

### 21.10 Cancellations (`/dashboard/tickets`)

- `PageHeader title="Cancellation tickets" description="Approve to refund the customer through Razorpay (70% if raised more than 1 hour before the slot, otherwise 50%)."`.
- Tabs `mb-6 inline-flex rounded-lg border border-border bg-card p-1` of two plain `<a>` links (full page loads) "Open" and "Resolved" (`?show=open|resolved`): `rounded-lg px-4 py-2 text-sm font-medium transition`, current `bg-brand text-primary-foreground` with `aria-current="page"`, other `text-muted-foreground hover:text-foreground`. No sliding animation here.
- Empty: `flex flex-col items-center rounded-lg border border-dashed border-border py-20 text-center text-muted-foreground` with `Ticket h-12 w-12` and `mt-3 font-medium text-foreground` "No open tickets" / "No resolved tickets yet".
- List `Stagger when="mount" className="space-y-4"`, each `StaggerItem` > card `rounded-lg border border-border bg-card p-5` with `data-ticket={code}`:
  - Top `flex flex-wrap items-start justify-between gap-4`: left `min-w-0`: `flex flex-wrap items-center gap-2` code `font-mono text-sm font-semibold` + `StatusBadge`; `mt-1 font-medium` customer name + `text-sm font-normal text-muted-foreground` " · {email}"; `text-sm text-muted-foreground` "{place} · {Sat, 28 Nov 2026} at {10:00 AM}". Right `text-right`: `text-xs text-muted-foreground` "Refund ({pct}% of {₹amount})" over `text-2xl font-bold` refund amount (Manrope bold).
  - Reason box `mt-4 rounded-lg bg-muted/50 p-4 text-sm`: label `text-xs font-semibold uppercase tracking-wider text-muted-foreground` "Reason", `mt-1` reason text, `mt-2 text-xs text-muted-foreground` "Raised {d MMM yyyy, h:mm a}" + " · resolved {...}" when resolved, optional `mt-2 text-xs` "Your note: ...".
  - When open: `mt-4 flex justify-end` > `TicketActions`.
- **TicketActions** (`components/dashboard/ticket-actions.tsx`): `flex gap-2` with `Button size="sm" variant="success"` `Check h-4 w-4` + "Approve" and `Button size="sm" variant="outline" className="text-danger"` `X h-4 w-4` + "Reject". Each opens a `Modal` titled "Approve cancellation · {code}" or "Reject cancellation · {code}" with `space-y-4`: a notice `rounded-lg bg-success/10 p-4 text-sm` ("**{₹refund}** ({pct}%) will be refunded to the customer through Razorpay and the slot will be released. This can't be undone.") or `rounded-lg bg-danger/10 p-4 text-sm` ("The booking will stay confirmed and the customer will get an email."); Field "Note to customer (optional)" (Textarea, max 500); buttons `flex justify-end gap-2`: ghost "Cancel" and success "Approve & refund" or danger "Reject ticket" (spinner while sending).

### 21.11 Messages (`/dashboard/messages`)

- Page `max-w-4xl`; `PageHeader title="Messages" description="Messages sent from the contact page."`.
- Empty: `flex flex-col items-center rounded-lg border border-dashed border-border py-20 text-muted-foreground` with `Inbox h-12 w-12` and `mt-3` "No messages yet".
- List `space-y-3` of `MessageItem`s (`components/dashboard/message-item.tsx`): `<motion.div layout className="rounded-lg border bg-card transition">` with `border-primary/40` when unread or `border-border` when read.
  - Header button `flex w-full items-center gap-4 p-4 text-left`: icon tile `flex h-10 w-10 shrink-0 items-center justify-center rounded-lg` with `Mail h-5 w-5`, `bg-primary/10 text-primary` when unread or `bg-muted text-muted-foreground` when read; `min-w-0 flex-1` subject `truncate` (`font-semibold` when unread) over `truncate text-xs text-muted-foreground` "{name} · {email}"; date `shrink-0 text-xs text-muted-foreground` ("27 Nov, 3:45 PM"). Clicking expands and marks it read.
  - Expanded `border-t border-border p-4` (expands from height 0): message `whitespace-pre-wrap text-sm`; `mt-4 flex gap-2` with "Reply" `flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary transition hover:bg-primary/20` (`Reply h-4 w-4`, a `mailto:` link) and "Delete" `flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-danger transition hover:bg-danger/10` (`Trash2 h-4 w-4`, asks the browser confirm "Delete this message?").

### 21.12 Places list (`/dashboard/places`)

- `PageHeader title="Places" description="Create places, set their prices, hours and off days." action={<LinkButton href="/dashboard/places/new" size="sm">+ New place</LinkButton>}` (the "+" is literal text).
- Empty: `flex flex-col items-center rounded-lg border border-dashed border-border py-20 text-center` with `MapPinned h-12 w-12 text-primary`, `<h3 className="mt-4 text-lg font-semibold">Create your first place</h3>`, `mt-1 max-w-sm text-sm text-muted-foreground` "A place is anything customers can book: a doctor's consultation, a turf, a studio room…", `LinkButton className="mt-6"` "+ New place".
- Grid `Stagger when="mount" className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"`, each card a link `group block rounded-lg border border-border bg-card p-5 transition hover:-translate-y-1 hover:border-primary/40` (rises 4px on hover):
  - Row `flex items-start justify-between`: tile `flex h-11 w-11 items-center justify-center rounded-md border border-border text-muted-foreground` with `CategoryIcon h-6 w-6`; `Badge tone="success"` "Live" or neutral `Badge` "Inactive".
  - `<h3 className="mt-4 font-display text-2xl">{name}</h3>` and `text-xs text-muted-foreground` category.
  - Facts `mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground`: price `font-semibold text-foreground`; `Clock h-3.5 w-3.5` "{n} min"; `Users h-3.5 w-3.5` "{n}/slot"; "{n} open days/week".
  - Footer `mt-4 flex items-center justify-between border-t border-border pt-4 text-sm`: muted "{n} active bookings"; `flex items-center gap-1 text-primary opacity-0 transition group-hover:opacity-100` `Pencil h-3.5 w-3.5` + "Manage" (appears on hover).

### 21.13 New place (`/dashboard/places/new`)

`max-w-4xl`; `PageHeader title="New place" description="Set the basics and pricing. You'll set weekly hours and off days next."`; card `rounded-lg border border-border bg-card p-6` > `PlaceForm` with defaults (FEATURE).

### 21.14 Edit place (`/dashboard/places/[id]`)

- `max-w-4xl`; `PageHeader title={name} description={category}` with, when the place is active, `LinkButton variant="outline" size="sm"` `ExternalLink h-4 w-4` + "View public page".
- **PlaceTabs** (`components/dashboard/place-tabs.tsx`): tab row `mb-6 flex gap-1 overflow-x-auto border-b border-border` (scrolls sideways on narrow screens, scrollbar hidden) with buttons "Details & pricing", "Weekly hours", "Off days" (`?tab=details|hours|off`, URL replaced without scroll): `relative whitespace-nowrap px-4 py-3 text-sm font-medium transition-colors`, active `text-primary` with an underline `<motion.span layoutId="place-tab" className="bg-brand absolute inset-x-0 -bottom-px h-0.5 rounded-full" />` that slides, inactive `text-muted-foreground hover:text-foreground`. Panel `<motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="rounded-lg border border-border bg-card p-6">`.

### 21.15 PlaceForm (`components/dashboard/place-form.tsx`)

`<form className="space-y-6">`:
1. `grid grid-cols-1 gap-5 md:grid-cols-2`: Field "Name" (placeholder "e.g. Turf A - Floodlit 5-a-side"); Field "Category" with a `Dropdown` of the categories.
2. Field "Description": Textarea `rows={4}`, placeholder "What customers should know: facilities, what to bring, rules…".
3. `grid grid-cols-1 gap-5 md:grid-cols-2`: Field "Address (optional)" ("Street, area, city"); Field "Image URL (optional)" with hint "Or paste an https:// link to a photo" and placeholder "https://…" (shows empty when the image is an uploaded file).
4. Photo: `<p className="mb-1.5 text-sm font-medium">Photo</p>` + `PhotoUpload`.
5. Field "Preparation notes (optional)" with hint "Shown to customers before they book, e.g. what to bring or how early to arrive.": Textarea `rows={3}`, max 600, placeholder "Please arrive 10 minutes early and bring any previous reports."
6. `grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4` of number inputs: "Price per slot (₹)" (step 0.01); "Slot duration (minutes)" (hint "e.g. 30, 60, 90", step 5); "Bookings per slot" (hint "1 = exclusive slot"); "Book up to (days ahead)".
7. Toggle row `flex items-center justify-between rounded-lg border border-border p-4`: `font-medium` "Accept bookings" over `text-sm text-muted-foreground` "Inactive places are hidden from customers."; `Switch label="Accept bookings"`.
8. Actions `flex flex-wrap justify-between gap-3`: when editing, `Button type="button" variant="ghost" className="text-danger hover:bg-danger/10"` `Trash2 h-4 w-4` + "Delete place" (browser confirm first); otherwise an empty `<span />` placeholder; and `Button type="submit"` "Save changes" or "Create place".

### 21.16 PhotoUpload (`components/dashboard/photo-upload.tsx`)

`flex items-stretch gap-4`:
- Preview `relative flex h-28 w-40 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted` (160x112px): the image `h-full w-full object-cover` (alt "Place photo preview") or `ImagePlus h-6 w-6 text-muted-foreground`. While uploading, a shimmer overlay `<div role="status" className="skeleton absolute inset-0 rounded-none">` with `sr-only` "Uploading photo".
- Controls `flex flex-col justify-center gap-2 text-sm`: hidden file input (`sr-only`, `id="place-photo"`, accepts JPEG, PNG, WebP); a label styled as a button `inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-input bg-card px-3.5 font-medium transition-colors hover:border-foreground/40 hover:bg-muted` with `ImagePlus h-4 w-4` + "Upload photo" or "Replace photo"; when set, "Remove photo" `inline-flex items-center gap-1.5 text-left text-xs text-muted-foreground hover:text-danger` (`Trash2 h-3.5 w-3.5`); hint `text-xs text-muted-foreground` "JPEG, PNG or WebP, up to 5 MB. Real photos of the space build trust."

### 21.17 ScheduleEditor (`components/dashboard/schedule-editor.tsx`)

`space-y-3`, seven rows Sunday to Saturday, each `<motion.div>` sliding in from `{ opacity: 0, x: -12 }` with delay `i * 0.04`:
- Row `flex flex-wrap items-center gap-4 rounded-lg border p-4 transition-colors`; open day `border-border bg-card`; off day `border-dashed border-border bg-muted/30`.
- Label block `flex w-40 items-center gap-3`: `Switch label="{Day} open"` + day name `font-medium`.
- Off: `text-sm font-medium text-danger` "Weekly off".
- Open: time wrapper `flex w-full min-w-0 items-center gap-2 sm:w-auto` with two native time inputs `Input type="time" className="h-10 min-w-0 flex-1 sm:w-32 sm:flex-none"` (`aria-label` "Opening time" / "Closing time") around a muted "to"; `text-xs text-muted-foreground` "{n} slots of {m} min"; "Copy to all" `ml-auto flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-primary transition hover:bg-primary/10` with `Copy h-3.5 w-3.5`.
- Footer `flex justify-end pt-2` with `Button` "Save weekly hours".
- Below 640px the time pair takes its own full-width line under the day label; the slot count and "Copy to all" wrap to the next line.

### 21.18 BlockedDates (`components/dashboard/blocked-dates.tsx`)

`space-y-6`:
- Form `grid grid-cols-1 gap-4 rounded-lg border border-border p-4 sm:grid-cols-[220px_1fr_auto] sm:items-end`: Field "Date" with `DatePicker` (min today, placeholder "Choose a date", not clearable); Field "Reason (shown to customers)" with placeholder "e.g. Diwali holiday, maintenance" (max 200); `Button type="submit"` `Plus h-4 w-4` + "Block date".
- Help `text-xs text-muted-foreground` "Blocking a date stops new bookings for that day. Bookings already confirmed for that day are not cancelled automatically."
- List `grid grid-cols-1 gap-3 sm:grid-cols-2` of upcoming blocked dates (layout-animated, scale 0.9 in and out): `flex items-center gap-3 rounded-lg border border-border bg-card p-4` with a tile `flex h-10 w-10 items-center justify-center rounded-lg bg-danger/10 text-danger` (`CalendarOff h-5 w-5`), `min-w-0 flex-1` date `font-medium` ("Fri, 27 Nov 2026") over `truncate text-xs text-muted-foreground` reason (or "No reason given"), and a remove button `rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-danger` (`X h-4 w-4`, `aria-label="Unblock date"`).
- Empty: `py-6 text-center text-sm text-muted-foreground` "No upcoming off days. Customers can book on every open weekday."

---

## 22. Toasts and live updates (visual side only)

- All toasts are sonner, top-centre, rich colours (green success, red error, blue info, amber warning), with a close button and 8px radius. Texts are in FEATURE.
- Live updates have NO on-screen indicator (no badge, dot or "live" label). Customers see the slot grids refresh in place; a selected slot that someone else takes is removed with an info toast. The owner's dashboard re-renders in place and shows toasts: a success toast "New booking: {customer} · {place}" with a description line "{first slot}{ (+N more)} · {₹amount}", an info toast "New cancellation request" with description "Booking {code}", and an info toast "New message from the contact form".

---

## 23. Dark mode checklist

- Every colour comes from tokens, except the hardcoded colours listed in 6.4.
- `.dark` swaps the tokens: paper #161514, cards #1e1d1b, text #edeae4, borders #34322e, primary becomes a light bone fill (#edeae4) with dark text (#161514), accent becomes #e07a55 with dark text, status colours lighten (#7bc58f, #e0a050, #f08a80).
- Selected days and slots, `.bg-brand` tiles (logo, initials, My bookings date tiles, booking-detail header, pills) become light fills with dark text in dark mode. `bg-band` surfaces (closing band, FAQ help card, AuthShowcase, dashboard banner) stay charcoal (#23211e) with white text.
- Danger/success buttons and sidebar count pills switch their text to `dark:text-slate-950`.
- The theme toggle shows a terracotta Moon in dark mode and an amber Sun in light mode.
- Native time-picker icons are inverted in dark mode.
- Charts switch to their dark palette after mount (section 13.1).
- The theme defaults to the system setting; the choice is remembered by next-themes; theme-dependent UI (toggle icon, charts, sidebar collapse) is read after mount so the server HTML never mismatches.
- axe (WCAG 2.1 AA) must report no serious or critical issues on every page in light and dark (FEATURE tests).

---

## 24. Accessibility, hydration and quality checks

- One `h1` per page; heading levels never skip (footer column titles are `<p>`, the "Upcoming closures" title is a `<p>`).
- Status is never colour-only (StatusBadge icon + label; closed days are struck through and labelled "Closed"; slot sub-labels say "Booked"/"Passed").
- In-text links are underlined (accent underline on the home page, `underline` on legal and register links, `hover:underline` on auth links).
- Every form control has a visible label linked with `htmlFor`/`id` (`Field`), or an `aria-label` when it has no visible label (search box, time inputs, switches, date pickers, dropdowns with `label`). Hints and errors are linked with `aria-describedby`; errors set `aria-invalid`.
- Interactive widgets: Dropdown is a listbox with keyboard support; DatePicker is a dialog of `aria-pressed` day buttons with full-date `aria-label`s; the BookingWidget Calendar days have `aria-pressed` and full-date `aria-label`s with " (closed)" / " (unavailable)"; QuickBook days deliberately have no `aria-label` (visible text is the name); slot buttons use `aria-pressed`; the range filter is a `radiogroup`; the sidebar toggle has `aria-expanded`; the FAQ buttons have `aria-expanded`; the Modal is `role="dialog" aria-modal="true"` with Escape to close; tooltips use `role="tooltip"` and `aria-describedby`; loading regions use `role="status"`.
- Keyboard: everything is reachable with Tab; focus rings come from `focus-visible:ring-2 ring-ring` on buttons and `ring-4 ring-primary/15` on fields and custom selects; Escape closes menus, dropdowns, date pickers, tooltips and modals; Ctrl/Cmd+B toggles the dashboard sidebar.
- Hydration: `<html>` and `<body>` have `suppressHydrationWarning`; calendar dates in client components use `formatDateString` (no Intl locale data); localStorage and theme are read after mount; charts render a skeleton until mounted; lists keep valid markup (`ul > li > div`, never `ul > div`).
- No horizontal scroll from 320px to 2560px, portrait and landscape (section 7).

---

## 25. Register of code-vs-rule exceptions

These are deliberate descriptions of the current code. Rebuild them exactly as listed; do not "fix" them.

1. **Border colour utilities work** (5.1): the default border colour lives in `@layer base`, so `border-input`, `border-primary`, `border-foreground`, `border-transparent`, `border-accent/50`, `border-primary/40`, `border-danger/40`, `border-white/20`, `border-current/30`, `border-background` and all `hover:`/`focus:` border changes render as written. (Kept in this list because an unlayered version silently disables all of them.)
2. **Bold or extrabold serif classes render at 400** (5.2): FAQ h1 (`font-extrabold tracking-tight`), Overview banner h1 (`font-extrabold tracking-tight`), AuthShowcase h2 (`font-extrabold tracking-tight`), Logo name (`font-display font-extrabold tracking-tight`), Legal h1 (`font-bold tracking-tight`), auth h1s (`font-bold tracking-tight`, "Check your inbox" `font-bold`), My bookings h1 (`font-bold tracking-tight`), booking detail h1, profile h1, success/failed h1s, success place h2 (`font-bold`), FAQ "Still need help?" h2 (`font-bold`), Analytics h2 (`font-bold`), legal article h2s (`font-semibold`), 404 h1 (`font-bold tracking-tight`), chart titles and "Today's schedule" (`font-display font-bold`), FAQ numbers (`font-display font-extrabold`). Not serif and therefore really bold: My bookings date-tile numbers (`text-xl font-bold`), ticket refund amount (`text-2xl font-bold`), donut centre value (`text-lg font-bold`), booking code in the detail band (`font-mono font-bold`).
3. **Hover lifts and scales**: StatCard `whileHover={{ y: -3 }}`; Overview "Review tickets" `hover:-translate-y-0.5`; dashboard place cards `hover:-translate-y-1`; Contact info cards `hover:-translate-y-1`; My bookings rows `hover:-translate-y-0.5`; QuickBook day and slot buttons and BookingWidget slot buttons `hover:-translate-y-px`; Calendar days `whileHover scale 1.12` and `whileTap scale 0.92`; sidebar edge toggle `hover:scale-110`; Logo tile `group-hover:-rotate-6`; ScrollTopButton `whileHover y -3`, `whileTap scale 0.9`; place images `group-hover:scale-[1.03]`; arrows `group-hover:translate-x-1` / `translate-x-0.5`, BackButton arrow `-translate-x-0.5`, ScrollTop arrow `-translate-y-0.5`; Button `active:scale-[0.99]`.
4. **Opacity on small or secondary text**: QuickBook slot sub-label `opacity-75`; BookingWidget selected slot sub-label `opacity-80`; Calendar closed days `text-danger/70`, past/far days `text-muted-foreground/35`; DatePicker out-of-range days `text-muted-foreground/40`; DatePicker "Today" `disabled:opacity-40`; week and month navigation `disabled:opacity-30`; My bookings tab counts `opacity-70`; booking detail band "Booking ID" and category `opacity-80`; sidebar tooltip email `opacity-75` and kbd `opacity-80`; donut legend names `text-foreground/85`; PlaceVisual monogram `text-foreground/80` (large text); input placeholders `placeholder:text-muted-foreground/70`; band texts `text-white/60` to `/80` (AuthShowcase, FAQ help card, Overview banner); disabled fields `opacity-60`; disabled buttons `opacity-50`; dashboard place card "Manage" hidden at `opacity-0` until hover.
5. **Hardcoded white text and fills on bands**: ClosingBand `text-[#faf9f6]`; FAQ help card, AuthShowcase and Overview banner `text-white` with white alphas; Overview "All bookings" `bg-white/10 hover:bg-white/15`; booking-detail badge wrapper `bg-white`; full list in 6.4.
6. **framer-motion `initial opacity 0` above the fold** (rule 1.9): AuthShowcase h2 and points; StatCard (Overview and Payments); ChartCard; BackButton; dashboard Stagger lists (Cancellations, Places); PlaceTabs panel; ScheduleEditor rows; /places card grid; FAQ accordion cards; Contact info cards and form; Legal header and article; My bookings, profile and booking-detail Reveals; success/failed Reveals and AnimatedCheck (scale 0); place-detail right column. Everything else above the fold uses the CSS entrance.
7. **Account menu has no shadow** (only Dropdown, DatePicker, Modal and Tooltip have shadows). The chart tooltip also has none.
8. **ScrollProgress and NavProgress are charcoal** (`bg-brand`: charcoal in light, bone in dark), not accent.
9. **Eyebrow variants**: FAQ (`text-primary`, `h-0.5 w-5 rounded-full` bar), Overview banner (`text-white/70`, same bar), Legal ("Legal" as `text-sm font-semibold text-primary`, no bar).
10. **Calendar vs QuickBook**: Calendar days are `rounded-lg` (QuickBook days are `rounded-md`), have `aria-label`s, scale on hover, and closed days are disabled; QuickBook closed days stay clickable and have no `aria-label`.
11. **Dates formatted with `toLocaleDateString`** in two places: profile "member since" and Customers "Joined" (and the chart day labels with `timeZone: "UTC"`). Everything else uses `formatDateString`, `fmtDate` or `fmtTime`.
12. **Unused but present**: `Card` components, native `Select` (with the `#8b8fa8` chevron), theme animations `animate-float`, `animate-marquee`, `animate-spin-slow`. Keep them.
13. **Stale comments** in the code (do not affect the look): AuthShowcase "deep navy with a soft coral glow", ScrollProgress "Thin gradient bar", NavProgress "Thin gradient bar", SectionHeading "gradient title", FaqList "coral edge", `html, body { overflow-x: clip }` "Prevent decorative blobs".
14. **Skeleton grid without a base column**: `SkStatCards` (`grid gap-4 sm:grid-cols-2 ...`).
15. **Small tap targets**: DatePicker clear "X" (about 18px) and selected-slot chip remove "X" (about 20px); everything else is 24px or larger (7.2 rule 12).
