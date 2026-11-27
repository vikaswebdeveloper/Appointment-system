# Feature Prompt: "Slotly" Appointment Booking System (functionality, data, copy, APIs, security, tests, setup)

Use this together with `prompts/DESIGN_PROMPT.md` (colours, fonts, spacing, components' visual styling, motion, dark mode). This document is the functional specification: every feature, data model, rule, endpoint, message, page text, test and setup step. It is written so that the exact same project can be rebuilt from scratch, including on a Windows laptop. Where this document quotes a text in double quotes or in a code block, use it character for character. Where it embeds a whole file in a code block, create that file with exactly that content.

House rules for everything you write (code, copy, comments, docs, commit messages):
- Never use em dashes or en dashes anywhere. Use a normal hyphen "-" or rephrase.
- No emojis in the UI, emails or docs. (The only non-ASCII symbols used in copy are "₹", "·", "×", "…", "✓", "→" in a few code comments, "−" for a refund amount, "©" and the box-drawing "─" in `.env.example` and code comments.)
- The project name shown everywhere is `NEXT_PUBLIC_APP_NAME` (default "Slotly").

---

## Table of contents

1. How to use this document
2. Building this on Windows (step by step)
3. Product summary
4. Stack, versions and root configuration files
5. Environment variables
6. Data model, migrations
7. Seed scripts (owner and demo data)
8. Library modules (`src/lib/*`)
9. Middleware, instrumentation and type augmentation
10. API routes
11. Live updates (Server-Sent Events)
12. Booking, payment and cancellation flows (client side)
13. Public site, customer and auth pages (behaviour and exact copy)
14. Owner dashboard (behaviour and exact copy)
15. Shared UI components (behaviour, accessibility, copy)
16. Loading skeletons and the 404 architecture
17. Performance rules
18. Security hardening checklist
19. Tests (unit, integration, end-to-end, accessibility, responsive)
20. Project file tree
21. Setup, operations and maintenance
22. Appendix A: verbatim source of `src/lib/*`, middleware, instrumentation, types, live hooks
23. Appendix B: verbatim source of every API route
24. Appendix C: verbatim source of the test helpers and test configuration files

---

## 1. How to use this document

- Sections 3 to 21 describe the behaviour in prose, with every limit, message and text quoted exactly. Appendices A to C contain the exact source of the logic-heavy files (library modules, API routes, test helpers). When prose and an appendix disagree, the appendix (the real code) wins.
- Visual styling (Tailwind classes, colours, radius, shadows, typography scale, motion values, icons' sizes) is specified in `prompts/DESIGN_PROMPT.md`. This document only names the components, their structure, behaviour, accessibility attributes and copy. Lucide icon names are mentioned where they carry meaning.
- Two equally valid ways to get the identical project:
  1. Copy it (fastest, byte-identical): see 2.8.
  2. Rebuild it from these two prompts: follow sections 2 and 4 to 21.
- Keep both prompts updated after every change to the project (full detail, no summaries).

## 2. Building this on Windows (step by step)

Everything in this project is cross-platform. The npm scripts contain no Unix-only syntax (no `VAR=value cmd`, no `rm -rf`, no bash features), the helper scripts are Node (`.mjs` / `.ts`), SQLite needs no server, bcryptjs is pure JavaScript, and Next.js 15, Turbopack and Prisma 6 run on Windows x64 without native build tools. Use these exact steps on Windows 10 or 11. All commands are for PowerShell (Windows Terminal recommended).

### 2.1 Install the tools (once)

1. **Node.js 22 LTS.** The project was built and tested on Node 22 (v22.23.x, npm 10). `vitest.config.mts` uses `import.meta.dirname` (needs Node 20.11 or newer) and `@types/node` is `^22`, so use Node 22. Install from https://nodejs.org (Windows Installer `.msi`, "LTS") or:
   ```powershell
   winget install OpenJS.NodeJS.LTS
   ```
   Close and reopen the terminal, then check:
   ```powershell
   node -v     # must print v22.x
   npm -v      # 10.x
   ```
2. **Git for Windows**: https://git-scm.com/download/win or `winget install Git.Git`. During setup keep the default "Checkout Windows-style, commit Unix-style line endings". The repository's `.gitattributes` (see 2.6) forces LF for every text file anyway.
3. **Google Chrome** (desktop). The end-to-end tests run in the installed Chrome through Playwright's `channel: "chrome"` (bundled Chromium is not used). Install Chrome normally, or run `npx playwright install chrome` inside the project after `npm install`.
4. **An editor**: VS Code is recommended (`winget install Microsoft.VisualStudioCode`), with the ESLint, Prisma and Tailwind CSS IntelliSense extensions. Set VS Code's default line ending to LF (`"files.eol": "\n"`) and encoding to UTF-8.
5. Optional: **Docker Desktop** (with WSL2) only if you later switch to PostgreSQL (`npm run db:up` uses `docker-compose.yml`). Not needed for SQLite.
6. Windows on ARM: Prisma 6 needs its arm64 engines; check this works before starting if the laptop is ARM. Windows x64 needs nothing extra.

### 2.2 Allow npm and npx to run in PowerShell

If PowerShell refuses with "running scripts is disabled on this system" (it blocks `npm.ps1` / `npx.ps1`), run once:
```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```
(Alternatively run `npm.cmd` / `npx.cmd`, or use Command Prompt.)

### 2.3 Where to put the project

- Use a short local path **outside OneDrive, Dropbox or Google Drive sync folders**, for example `C:\dev\slotly`. Sync tools lock files while Next.js and SQLite write to `.next` and `prisma\dev.db`, which causes `EBUSY` / `EPERM` errors and corrupted builds. (Desktop and Documents are often redirected into OneDrive; do not use them.)
- Paths with spaces work, but a path without spaces is simpler to type. Keep it short (deep `node_modules` paths can hit old 260-character limits in some tools).
- If Windows Defender makes `npm install` and builds very slow, add the project folder to Defender's exclusions (Windows Security > Virus & threat protection > Manage settings > Exclusions > Add an exclusion > Folder).
- Windows file names are case-insensitive, Linux is not. Keep every file and folder name exactly as in the tree in section 20 (all lower-case kebab-case: `ui/`, `motion/`, `layout/`, `booking-widget.tsx`). A wrong-case import works on Windows and breaks the build on Linux.

### 2.4 Create the project and install

Option A (recommended): copy the existing project (section 2.8), then continue at step 3 below.

Option B: rebuild from the prompts:
```powershell
mkdir C:\dev\slotly
cd C:\dev\slotly
git init
# Create every file listed in section 20 with the content described in this document and in DESIGN_PROMPT.md.
# Start with the root files of section 4 (package.json, tsconfig.json, next.config.ts, ...), prisma\ and .env.example.
```
Do not use `create-next-app` on top of these files (it adds a default `src/app/page.tsx` and sample SVGs in `public/` that this project does not have). If you use it to start, delete everything it generated that is not in section 20.

Then, in both options:
```powershell
# 1. Install dependencies (also runs "prisma generate" through the postinstall script)
npm install

# 2. Create .env from the example (Copy-Item copies the bytes as-is: UTF-8, no BOM)
Copy-Item .env.example .env

# 3. Generate secrets and paste them into .env
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"   # -> NEXTAUTH_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"      # -> CRON_SECRET (optional)

# 4. Edit .env (see section 5): at least NEXTAUTH_SECRET, OWNER_EMAIL, OWNER_PASSWORD,
#    and for payments RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, NEXT_PUBLIC_RAZORPAY_KEY_ID.
code .env

# 5. Create the SQLite database prisma\dev.db with every migration
npx prisma migrate deploy        # same as: npm run db:deploy

# 6. Create the owner account from OWNER_NAME / OWNER_EMAIL / OWNER_PASSWORD
npm run db:seed

# 7. Optional: demo places, customers, bookings, tickets and messages (never on a live database)
npm run db:seed:demo             # demo customers log in with customer@demo.local / Demo@1234

# 8. Start the dev server (Turbopack) and open http://localhost:3000
npm run dev
```

Important details for these steps:
- **`.env` must be UTF-8 without BOM.** `Copy-Item` keeps the example's encoding (UTF-8, no BOM). VS Code saves UTF-8 without BOM by default. Do not create or rewrite `.env` with Windows PowerShell 5.1's `Set-Content` / `Out-File` / `>` (they write UTF-16 or a BOM, and the first variable then silently fails to load). If you must write it from PowerShell 7, use `Set-Content -Encoding utf8NoBOM`.
- **The owner seed needs real values.** `npm run db:seed` refuses to run unless `OWNER_EMAIL` is set to a real address you control (it rejects any address ending in `@example.com`, and `.env.example` leaves it empty) and `OWNER_PASSWORD` is strong: at least 12 characters, at most 72 bytes, with a lower-case letter, an upper-case letter and a digit, and not one of `changeme@123`, `password1234`, `admin@123456` (compared case-insensitively). Error texts are in section 7.1.
- `DATABASE_URL="file:./dev.db"` is resolved relative to `prisma\schema.prisma`, so the database file is `prisma\dev.db` on Windows too. Never write a Windows absolute path with backslashes there. (The e2e helper converts its absolute path to forward slashes for the same reason: `file:C:/dev/slotly/prisma/e2e.db`.)
- Stop the dev server with `Ctrl+C` (in Command Prompt answer `Y` to "Terminate batch job").
- Restart the dev server after changing `.env`, `prisma\schema.prisma` or `next.config.ts`.

### 2.5 Windows file locks: stop the dev server before Prisma commands

While `npm run dev` (or `npm start`, or any Node process using Prisma, such as a leftover e2e server on port 3200) is running, Windows locks the Prisma query engine DLL (`node_modules\.prisma\client\query_engine-windows.dll.node`). Then `npm install`, `npx prisma generate` and `npx prisma migrate dev/deploy` fail with:
```
EPERM: operation not permitted, rename '...\query_engine-windows.dll.node.tmp...' -> '...\query_engine-windows.dll.node'
```
Fix: stop the dev server (`Ctrl+C`), run the Prisma command, start the server again. Likewise, deleting `prisma\e2e.db` or `prisma\test.db` (the test setups do this) fails with `EBUSY` if a previous server still holds the file. Find and stop a leftover server:
```powershell
Get-NetTCPConnection -LocalPort 3000,3200 -ErrorAction SilentlyContinue | Select-Object LocalPort, OwningProcess
Stop-Process -Id <OwningProcess> -Force
```

### 2.6 Line endings (`.gitattributes`) and why

The project root contains this `.gitattributes` (exact content in section 4.9):
```
* text=auto eol=lf
*.png binary
*.jpg binary
*.jpeg binary
*.webp binary
*.ico binary
*.woff binary
*.woff2 binary
*.db binary
```
Why: Prisma stores a checksum of every `prisma\migrations\*\migration.sql` in the database. If a database was migrated from LF files and the same migrations are later checked out with CRLF (Git's `core.autocrlf=true`, the Windows default), `prisma migrate` reports "The migration `...` was modified after it was applied" and wants to reset the database. Forcing LF everywhere keeps the checksums identical on every OS. If files were already committed or checked out with CRLF before adding `.gitattributes`, commit your work first, then run `git add --renormalize .` and `git commit -m "Normalize line endings"`. Do not use `git reset --hard` for this: it throws away uncommitted changes.

### 2.7 Day-to-day commands on Windows

```powershell
npm run dev                 # dev server on http://localhost:3000 (Turbopack)
npm run build               # production build into .next
npm start                   # serve the production build on :3000
npm run lint                # ESLint
npm run typecheck           # tsc --noEmit
npm run test                # unit + integration (Vitest)
npm run test:unit
npm run test:integration    # creates and deletes prisma\test.db
npm run test:e2e            # Playwright in Chrome; builds into .next-e2e and serves on :3200 with prisma\e2e.db
npm run test:all            # typecheck, lint, test, test:e2e
npx prisma studio           # browse the database (npm run db:studio)
```
- `test:all` and the Playwright web server command use `&&`. npm runs scripts through `cmd.exe`, where `&&` works, so this is fine from any shell. (Typing `a && b` directly into Windows PowerShell 5.1 does not work; run the commands one per line or use PowerShell 7.)
- Clean rebuild (only while the dev server is stopped; never delete `prisma\dev.db`):
  ```powershell
  Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
  npm run build
  ```
- Clean up test artifacts after test runs:
  ```powershell
  Remove-Item -Recurse -Force .next-e2e, test-results, playwright-report -ErrorAction SilentlyContinue
  Remove-Item -Force prisma\e2e.db, prisma\e2e.db-journal, prisma\test.db, prisma\test.db-journal, tsconfig.tsbuildinfo -ErrorAction SilentlyContinue
  ```
- **Folders with brackets.** Route folders such as `src\app\(site)\places\[slug]` are valid on Windows, but PowerShell treats `[` `]` as wildcards in `-Path`. Use `-LiteralPath` (and single quotes) with `Get-Content`, `Set-Content`, `Copy-Item`, `Move-Item`, `Remove-Item`, `Test-Path`:
  ```powershell
  Get-Content -LiteralPath 'src\app\(site)\places\[slug]\page.tsx'
  Remove-Item -LiteralPath 'src\app\api\auth\[...nextauth]' -Recurse
  New-Item -ItemType Directory -Force 'src\app\(site)\places\[slug]' | Out-Null
  ```
  In Command Prompt and Git Bash quote these paths.
- **Lighthouse performance check** (section 17), against a production build (`npm run build; npm start`):
  ```powershell
  $env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
  npx lighthouse http://localhost:3000/ --throttling-method=devtools --only-categories=performance --view
  ```
  (Linux/macOS equivalent: `CHROME_PATH=/usr/bin/google-chrome npx lighthouse ...`.)
- Seed scripts print "✔" and `.env.example` uses box-drawing characters ("─"). Windows Terminal and PowerShell show them correctly; the legacy console with an old code page may show garbled characters (harmless). `chcp 65001` switches a legacy console to UTF-8.

### 2.8 The quickest way to get this exact project

These prompts are the full specification, but the fastest way to have the byte-identical project (including the exact `package-lock.json` dependency versions and the migration files with matching checksums) on the laptop is to copy it:
1. Push the project to a **private** Git repository (GitHub, GitLab, Bitbucket) and `git clone` it on the laptop, **or** zip the project folder **without** these: `node_modules`, `.next`, `.next-e2e`, `.next-devtest` (any `.next*` folder), `prisma\*.db` and `prisma\*.db-journal`, `test-results`, `playwright-report`, `tsconfig.tsbuildinfo`, `next-env.d.ts` (regenerated) and **`.env`** (secrets), then unzip it into `C:\dev\slotly`.
2. Create `.env` from `.env.example` with your own values (section 2.4 step 2 to 4).
3. `npm install`, `npx prisma migrate deploy`, `npm run db:seed`, optionally `npm run db:seed:demo`, then `npm run dev`.

Never commit or share `.env`: it holds the NextAuth secret and the Razorpay, Mailjet and Backblaze credentials. The `.gitignore` (section 4.8) already excludes it.

## 3. Product summary

A general-purpose appointment system for a **single business** that runs any kind of bookable "place" (clinic consultation, sports ground, salon, studio, meeting room, fitness class...). Currency is Indian Rupees (amounts are stored in paise), all slot times are in one business timezone (default `Asia/Kolkata`), payments go through Razorpay.

- Only two roles: **OWNER** and **CUSTOMER**. There is no separate admin; the owner does everything an admin would. The owner account is created only by `npm run db:seed`; registration and Google sign-in always create customers.
- The **owner** creates places and sets each place's price per slot, fixed slot length, bookings per slot (capacity), how many days ahead customers can book, weekly opening hours per weekday, weekly off days, blocked dates (holidays) with a reason, preparation notes and a photo.
- **Customers** browse places and live availability without logging in, but must be logged in to pay. They pick one or more slots (up to 10, across different dates of the same place) and **pay first** with Razorpay. Bookings are confirmed only after the server verifies the payment signature (or the signed webhook arrives). Seats are held for 10 minutes (`SLOT_HOLD_MINUTES`) while paying.
- **Cancellation** is ticket-based: the customer raises a ticket with a reason; the owner approves (refund through Razorpay) or rejects (booking stays confirmed). Refund: **70%** if the ticket is raised more than 1 hour before the slot start, **50%** if raised 1 hour or less before. The percentage is locked when the ticket is raised. A refund is issued only after approval.
- Confirmations, cancellation results and password resets go to the customer **by email only** (no SMS/WhatsApp), through an outbox with retries (Mailjet SMTP).
- Everything updates live (Server-Sent Events): availability on open booking pages and the owner dashboard.
- Place photos are stored in a private Backblaze B2 bucket and streamed by the app.
- No pricing page. Pages: Home, Book (places list), place detail, About, FAQ, Contact, Legal (Terms, Privacy, Refund & Cancellation), Login, Register, Forgot password, Reset password, My bookings, Booking detail, Profile, Booking success, Booking failed, 404, and the owner dashboard (Overview, Places, New place, Edit place, Bookings, Cancellations, Payments, Customers, Messages).

## 4. Stack, versions and root configuration files

- Next.js **15.5.29** (App Router, exact version) with Turbopack for `next dev`, React **19.1.0** and React DOM **19.1.0** (exact), TypeScript 5 (strict), Tailwind CSS v4 (through `@tailwindcss/postcss`).
- Prisma **6.19** (`prisma` CLI in devDependencies, `@prisma/client` in dependencies) with **SQLite** for local development (`DATABASE_URL="file:./dev.db"`, the file lives in `prisma/`). Code must stay portable to PostgreSQL: no raw SQL, no SQLite-only features.
- next-auth 4 (JWT sessions, Credentials provider and optional Google provider).
- razorpay (Node SDK 2.9), bcryptjs 3, zod 4, date-fns 4 and date-fns-tz 3, nodemailer 10, `@aws-sdk/client-s3` 3 (Backblaze B2 through its S3-compatible API).
- UI libraries (styling in DESIGN_PROMPT.md): framer-motion 14, lenis 1.3 (smooth scroll), lucide-react, next-themes 0.4, recharts 3, sonner 2 (toasts), clsx 2 and tailwind-merge 3 (used by `cn`).
- Tests: vitest 5, `@playwright/test` 1.65 (uses the installed Google Chrome through `channel: "chrome"`), `@axe-core/playwright` 4.14. `tsx` 4 runs TypeScript scripts (seeds).
- Node.js 22 LTS. There is no `engines` field in `package.json`.
- `npm audit` must report 0 vulnerabilities. The `overrides` in `package.json` exist for that: `"next-auth": { "nodemailer": "$nodemailer" }` (next-auth declares nodemailer 7 as an optional peer; this reuses our nodemailer 10), `"next": { "postcss": "8.5.33" }` (patched PostCSS advisories in Next's bundled copy) and `"@prisma/config": { "effect": "3.22.5", "deepmerge-ts": "8.0.2" }` (patched ReDoS / stack-exhaustion advisories in the Prisma CLI). Remove them once Next 16 / Prisma 7 ship the fixes.
- Performance notes: in development every page compiles on its first visit (about 1-2 s each, then about 0.2-0.3 s). Production (`npm run build && npm start`) serves pages in tens of milliseconds and prefetches links. The NavProgress bar gives instant feedback on every click.
- The `public/` folder exists and is empty. The favicon is `src/app/favicon.ico` (a 25,931-byte multi-size .ico; any favicon works).

### 4.1 `package.json` (exact)

````json
{
  "name": "appointment-system",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev --turbopack",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "postinstall": "prisma generate",
    "db:up": "docker compose up -d",
    "db:migrate": "prisma migrate dev",
    "db:deploy": "prisma migrate deploy",
    "db:seed": "prisma db seed",
    "db:studio": "prisma studio",
    "typecheck": "tsc --noEmit",
    "db:seed:demo": "tsx prisma/seed-demo.ts",
    "test": "vitest run",
    "test:unit": "vitest run --project unit",
    "test:integration": "vitest run --project integration",
    "test:e2e": "playwright test",
    "test:all": "npm run typecheck && npm run lint && npm run test && npm run test:e2e"
  },
  "dependencies": {
    "@aws-sdk/client-s3": "^3.1178.0",
    "@prisma/client": "^6.19.3",
    "bcryptjs": "^3.0.3",
    "clsx": "^2.1.1",
    "date-fns": "^4.4.0",
    "date-fns-tz": "^3.2.0",
    "framer-motion": "^14.14.0",
    "lenis": "^1.3.28",
    "lucide-react": "^1.81.0",
    "next": "15.5.29",
    "next-auth": "^4.24.15",
    "next-themes": "^0.4.6",
    "nodemailer": "^10.6.1",
    "razorpay": "^2.9.8",
    "react": "19.1.0",
    "react-dom": "19.1.0",
    "recharts": "^3.11.1",
    "sonner": "^2.0.8",
    "tailwind-merge": "^3.7.1",
    "zod": "^4.6.7"
  },
  "devDependencies": {
    "@axe-core/playwright": "^4.14.1",
    "@eslint/eslintrc": "^3",
    "@playwright/test": "^1.65.1",
    "@tailwindcss/postcss": "^4",
    "@types/bcryptjs": "^2.4.6",
    "@types/node": "^22.20.7",
    "@types/nodemailer": "^8.0.2",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^9",
    "eslint-config-next": "15.5.29",
    "prisma": "^6.19.3",
    "tailwindcss": "^4",
    "tsx": "^4.23.15",
    "typescript": "^5",
    "vitest": "^5.1.2"
  },
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  },
  "overrides": {
    "next-auth": {
      "nodemailer": "$nodemailer"
    },
    "next": {
      "postcss": "8.5.33"
    },
    "@prisma/config": {
      "effect": "3.22.5",
      "deepmerge-ts": "8.0.2"
    }
  }
}
````

Script notes:
- `lint` is plain `eslint` (flat config, lints the project directory).
- `postinstall: prisma generate` creates the Prisma client after every `npm install`.
- `db:seed` runs `prisma db seed`, which runs `"prisma": { "seed": "tsx prisma/seed.ts" }` (the owner seed). `db:seed:demo` runs the demo seed directly with tsx.
- `db:up` starts the optional PostgreSQL container from `docker-compose.yml`.
- `test:all` is literally `npm run typecheck && npm run lint && npm run test && npm run test:e2e`.

### 4.2 `next.config.ts` (exact)

````ts
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content Security Policy.
 * - Razorpay Checkout loads scripts, styles, fonts and iframes from several *.razorpay.com hosts
 *   (checkout, api, api-dark, cdn, express, lumberjack), so the whole razorpay.com family is allowed.
 * - Next.js injects small inline scripts, and Framer Motion sets inline styles, hence 'unsafe-inline'.
 * - Place images may be any https URL entered by the owner.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://*.razorpay.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline' https://*.razorpay.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://*.razorpay.com",
  `connect-src 'self' https://*.razorpay.com${isDev ? " ws: wss:" : ""}`,
  "frame-src https://*.razorpay.com",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: 'camera=(), microphone=(), geolocation=(), payment=(self "https://api.razorpay.com")' },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Lets the end-to-end tests build into a separate folder without disturbing `npm run dev`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async headers() {
    return [
      // Every page and API response except uploaded photos, which get their own stricter rule below.
      { source: "/((?!api/uploads/).*)", headers: securityHeaders },
      // Authenticated/API responses must never be cached by shared caches.
      { source: "/api/((?!uploads/).*)", headers: [{ key: "Cache-Control", value: "no-store" }] },
      // Uploaded photos: never executable (sandboxed, no sniffing) and cacheable forever (names are random and never reused).
      {
        source: "/api/uploads/:name",
        headers: [
          { key: "Content-Security-Policy", value: "default-src 'none'; sandbox" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
          ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
        ],
      },
    ];
  },
};

export default nextConfig;
````

What it does:
- `poweredByHeader: false` (no `X-Powered-By`).
- `distDir` comes from `NEXT_DIST_DIR` (default `.next`) so the e2e server can build into `.next-e2e` without disturbing `npm run dev`.
- Content-Security-Policy (production value): `default-src 'self'; script-src 'self' 'unsafe-inline' https://*.razorpay.com; style-src 'self' 'unsafe-inline' https://*.razorpay.com; img-src 'self' data: blob: https:; font-src 'self' data: https://*.razorpay.com; connect-src 'self' https://*.razorpay.com; frame-src https://*.razorpay.com; frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests`. In development `script-src` also gets `'unsafe-eval'`, `connect-src` also gets `ws: wss:` (hot reload), and `upgrade-insecure-requests` is left out. Razorpay Checkout uses the checkout, api, api-dark, cdn, express and lumberjack subdomains, so the whole `*.razorpay.com` family is allowed.
- Other headers on every route except `/api/uploads/*`: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(self "https://api.razorpay.com")`, `Cross-Origin-Opener-Policy: same-origin-allow-popups`, and in production `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`.
- Header rule sources: security headers on `/((?!api/uploads/).*)`; `Cache-Control: no-store` on `/api/((?!uploads/).*)`; uploaded photos `/api/uploads/:name` get their own rule (`Content-Security-Policy: default-src 'none'; sandbox`, `X-Content-Type-Options: nosniff`, `Cross-Origin-Resource-Policy: same-origin`, `Cache-Control: public, max-age=31536000, immutable`, HSTS in production). Without the exclusions, the site-wide rules would override the photo route's own headers and photos would be re-downloaded from B2 on every view.

### 4.3 `tsconfig.json` (exact)

````json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": [
      "dom",
      "dom.iterable",
      "esnext"
    ],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": [
        "./src/*"
      ]
    }
  },
  "include": [
    "**/*.ts",
    "**/*.tsx",
    ".next-devtest/types/**/*.ts",
    ".next-e2e/types/**/*.ts",
    ".next/types/**/*.ts",
    "next-env.d.ts",
    ".next-sectest/types/**/*.ts"
  ],
  "exclude": [
    "node_modules"
  ]
}
````

(`.next-devtest` and `.next-sectest` in `include` are leftovers from earlier separate builds; harmless. `paths` maps `@/*` to `./src/*`.)

### 4.4 `vitest.config.mts` (exact)

````ts
import { defineConfig } from "vitest/config";
import path from "node:path";

const alias = { "@": path.resolve(import.meta.dirname, "src") };

export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: "unit",
          include: ["tests/unit/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        resolve: { alias },
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          environment: "node",
          globalSetup: ["tests/helpers/global-setup.ts"],
          setupFiles: ["tests/helpers/integration-setup.ts"],
          // One SQLite database is shared, so run files one after another.
          fileParallelism: false,
          testTimeout: 30_000,
          hookTimeout: 60_000,
          env: {
            DATABASE_URL: "file:./test.db",
            NEXTAUTH_SECRET: "test-secret",
            RAZORPAY_KEY_ID: "rzp_test_key",
            RAZORPAY_KEY_SECRET: "test_key_secret",
            RAZORPAY_WEBHOOK_SECRET: "test_webhook_secret",
            BUSINESS_TIMEZONE: "Asia/Kolkata",
            SLOT_HOLD_MINUTES: "10",
            TRUSTED_PROXY_COUNT: "0",
          },
        },
      },
    ],
  },
});
````

### 4.5 `playwright.config.ts` (exact)

````ts
import { defineConfig, devices } from "@playwright/test";

export const E2E_PORT = 3200;
export const E2E_URL = `http://localhost:${E2E_PORT}`;

/** Environment for the isolated end-to-end server (own build folder, own database, test-only secrets). */
export const E2E_ENV = {
  NODE_ENV: "production",
  NEXT_DIST_DIR: ".next-e2e",
  DATABASE_URL: "file:./e2e.db",
  NEXTAUTH_URL: E2E_URL,
  NEXT_PUBLIC_APP_URL: E2E_URL,
  NEXTAUTH_SECRET: "e2e-secret-not-for-production",
  RAZORPAY_KEY_ID: "rzp_test_e2e",
  NEXT_PUBLIC_RAZORPAY_KEY_ID: "rzp_test_e2e",
  RAZORPAY_KEY_SECRET: "e2e_key_secret",
  RAZORPAY_WEBHOOK_SECRET: "e2e_webhook_secret",
  OWNER_NAME: "E2E Owner",
  OWNER_EMAIL: "owner@e2e.test",
  OWNER_PASSWORD: "Owner123pass",
  SMTP_HOST: "",
  SMTP_USER: "",
  // Never touch the real photo bucket from tests (photo uploads answer "not configured").
  B2_ENDPOINT: "",
  B2_KEY_ID: "",
  B2_APPLICATION_KEY: "",
  B2_BUCKET: "",
  // The e2e database is throwaway, so the demo seed may run even though NODE_ENV is production.
  ALLOW_DEMO_SEED: "1",
  GOOGLE_CLIENT_ID: "",
  GOOGLE_CLIENT_SECRET: "",
  NEXT_TELEMETRY_DISABLED: "1",
};

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: "test-results",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  globalSetup: "./tests/e2e/global-setup.ts",
  use: {
    baseURL: E2E_URL,
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1440, height: 900 } }, testIgnore: /responsive\.spec\.ts/ },
    // Responsive checks run on several real device sizes (Chrome with mobile emulation and touch).
    { name: "mobile", use: { ...devices["Pixel 7"], channel: "chrome" }, testMatch: /responsive\.spec\.ts/ },
    { name: "small-phone", use: { ...devices["iPhone SE"], defaultBrowserType: "chromium", channel: "chrome", viewport: { width: 320, height: 568 } }, testMatch: /responsive\.spec\.ts/ },
    { name: "landscape-phone", use: { ...devices["Pixel 7 landscape"], channel: "chrome" }, testMatch: /responsive\.spec\.ts/ },
    { name: "tablet", use: { ...devices["iPad (gen 7)"], defaultBrowserType: "chromium", channel: "chrome" }, testMatch: /responsive\.spec\.ts/ },
  ],
  webServer: {
    command: "node tests/e2e/prepare-db.mjs && npx next build && npx next start -p 3200",
    url: `${E2E_URL}/about`,
    timeout: 400_000,
    reuseExistingServer: !process.env.CI,
    env: E2E_ENV,
    stdout: "ignore",
    stderr: "pipe",
  },
});
````

### 4.6 `postcss.config.mjs` (exact)

````js
const config = {
  plugins: ["@tailwindcss/postcss"],
};

export default config;
````

### 4.7 `eslint.config.mjs` (exact)

````js
import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      ".next-e2e/**",
      ".next-devtest/**",
      "playwright-report/**",
      "test-results/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
    ],
  },
];

export default eslintConfig;
````

### 4.8 `.gitignore` (exact)

````text
# See https://help.github.com/articles/ignoring-files/ for more about ignoring files.

# dependencies
/node_modules
/.pnp
.pnp.*
.yarn/*
!.yarn/patches
!.yarn/plugins
!.yarn/releases
!.yarn/versions

# testing
/coverage

# next.js
/.next/
/out/

# production
/build

# misc
.DS_Store
*.pem

# debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*
.pnpm-debug.log*

# env files (can opt-in for committing if needed)
.env*

# vercel
.vercel

# typescript
*.tsbuildinfo
next-env.d.ts
!.env.example

# SQLite database
prisma/*.db
prisma/*.db-journal

# Test artifacts
prisma/test.db*
prisma/e2e.db*
.next-e2e/
test-results/
playwright-report/
.next-devtest/

# Uploaded place photos (runtime data)
````

(The last comment line "# Uploaded place photos (runtime data)" has no pattern under it any more: photos now live in Backblaze B2, not on disk. `.env*` is ignored and `!.env.example` re-includes the example. `next-env.d.ts` and `*.tsbuildinfo` are ignored.)

### 4.9 `.gitattributes` (exact)

````text
# Keep LF line endings on every OS (Windows checkouts included). Prisma checksums migration.sql files,
# so CRLF conversions would make it report "migration was modified".
* text=auto eol=lf
*.png binary
*.jpg binary
*.jpeg binary
*.webp binary
*.ico binary
*.woff binary
*.woff2 binary
*.db binary
````

### 4.10 `docker-compose.yml` (exact, optional PostgreSQL 16)

````yaml
services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: appointments
    ports:
      - "127.0.0.1:5432:5432" # local only: never expose the database to the network
    volumes:
      - pgdata:/var/lib/postgresql/data
volumes:
  pgdata:
````

### 4.11 `next-env.d.ts` (generated by Next.js, git-ignored)

````ts
/// <reference types="next" />
/// <reference types="next/image-types/global" />
/// <reference path="./.next/types/routes.d.ts" />

// NOTE: This file should not be edited
// see https://nextjs.org/docs/app/api-reference/config/typescript for more information.
````

## 5. Environment variables

### 5.1 `.env.example` (exact; `.env` is a copy with real values)

````ini
# ───────── App ─────────
NEXT_PUBLIC_APP_NAME="Slotly"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
# Business details (shown on Contact / Legal pages)
NEXT_PUBLIC_BUSINESS_EMAIL="support@example.com"
NEXT_PUBLIC_BUSINESS_PHONE="+91 90000 00000"
NEXT_PUBLIC_BUSINESS_ADDRESS="Your business address, City, State, PIN"
# All slot times are interpreted in this timezone
BUSINESS_TIMEZONE="Asia/Kolkata"

# ───────── Database ─────────
# SQLite file (created at prisma/dev.db). For PostgreSQL use: postgresql://USER:PASS@HOST:5432/DB?schema=public
DATABASE_URL="file:./dev.db"

# ───────── Auth (NextAuth) ─────────
# Generate with (works on Windows, macOS and Linux): node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
NEXTAUTH_SECRET=""
NEXTAUTH_URL="http://localhost:3000"
# Optional Google login (leave empty to hide the button)
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""

# ───────── Owner account (created by `npm run db:seed`) ─────────
OWNER_NAME="Business Owner"
OWNER_EMAIL=""            # a real address you control (the seed refuses @example.com)
OWNER_PASSWORD=""          # 12+ characters, upper and lower case letters and a number

# ───────── Razorpay ─────────
RAZORPAY_KEY_ID=""
RAZORPAY_KEY_SECRET=""
RAZORPAY_WEBHOOK_SECRET=""
NEXT_PUBLIC_RAZORPAY_KEY_ID=""

# ───────── Email: Mailjet (free plan: 6,000 emails/month, 200/day) ─────────
# Mailjet dashboard → Account settings → SMTP and SEND API settings:
#   SMTP_USER = your API key, SMTP_PASSWORD = your Secret key (shown only once when created).
# MAIL_FROM must be a sender address (or domain) validated in Mailjet → Sender domains & addresses.
# Leave SMTP_USER empty to log emails to the console instead of sending (development).
SMTP_HOST="in-v3.mailjet.com"
SMTP_PORT="587"
SMTP_USER=""
SMTP_PASSWORD=""
MAIL_FROM="Slotly <no-reply@example.com>"

# Minutes a slot is held while the customer pays
SLOT_HOLD_MINUTES="10"

# ───────── Security ─────────
# Number of reverse proxies in front of the app (nginx, Cloudflare, Vercel…). Used to read the real client IP for rate limiting.
TRUSTED_PROXY_COUNT="0"

# Optional: protects GET /api/cron/outbox (backup email trigger for serverless hosts / external cron).
# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
CRON_SECRET=""

# Place photos on Backblaze B2 (S3-compatible API). Required for photo uploads.
# Bucket: private. App key: restricted to this bucket with read + write + delete access.
B2_ENDPOINT=""          # e.g. https://s3.us-west-004.backblazeb2.com (shown on the bucket page)
B2_KEY_ID=""            # keyID
B2_APPLICATION_KEY=""   # applicationKey (shown only once)
B2_BUCKET=""            # bucket name
````

### 5.2 Every variable the code reads

| Variable | Default in code | Used by | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_APP_NAME` | `"Slotly"` | `siteConfig.name` | Logo, titles, emails, legal pages |
| `NEXT_PUBLIC_APP_URL` | `"http://localhost:3000"` | `siteConfig.url`, `metadataBase` | Links in emails (bookings, reset link, policy links). No trailing slash. |
| `NEXT_PUBLIC_BUSINESS_EMAIL` | `"support@example.com"` | Contact, footer, legal pages, FAQ help card, email footer, fallback `MAIL_FROM` | |
| `NEXT_PUBLIC_BUSINESS_PHONE` | `"+91 90000 00000"` | Contact, footer, legal, email footer | |
| `NEXT_PUBLIC_BUSINESS_ADDRESS` | `"Your business address"` | Contact, footer, legal, email footer | (`.env.example` value: "Your business address, City, State, PIN") |
| `BUSINESS_TIMEZONE` | `"Asia/Kolkata"` | `BUSINESS_TZ`, demo seed | All slot times, "today", day buckets |
| `DATABASE_URL` | none | Prisma | `file:./dev.db` (relative to `prisma/`) or a `postgresql://` URL |
| `NEXTAUTH_SECRET` | none | NextAuth, middleware | Required; `src/lib/auth.ts` throws "NEXTAUTH_SECRET must be set in production" at startup in production when missing |
| `NEXTAUTH_URL` | none | NextAuth | Site URL |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | empty | `googleEnabled` | Both set = Google button shown |
| `OWNER_NAME`, `OWNER_EMAIL`, `OWNER_PASSWORD` | `OWNER_NAME` falls back to "Owner" | `prisma/seed.ts` | See 7.1 rules |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | none | `razorpay()`, signature check | Test keys start with `rzp_test_` |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | falls back to `RAZORPAY_KEY_ID` | `POST /api/bookings` response `keyId` | Public key only; never send the secret |
| `RAZORPAY_WEBHOOK_SECRET` | none | webhook | Only needed once the site is reachable from the internet |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | port 587; from falls back to the business email | `src/lib/mail.ts` | Transport exists only when `SMTP_HOST` and `SMTP_USER` are set |
| `SLOT_HOLD_MINUTES` | `10` | `HOLD_MINUTES` | |
| `TRUSTED_PROXY_COUNT` | `0` | `clientIp()` | Number of reverse proxies in front of the app |
| `CRON_SECRET` | empty | `GET /api/cron/outbox` | Empty = endpoint answers 404 |
| `B2_ENDPOINT`, `B2_KEY_ID`, `B2_APPLICATION_KEY`, `B2_BUCKET` | empty | `src/lib/uploads.ts` | All four required for photo uploads |
| `B2_REGION` | parsed from the endpoint, else `us-west-004` | `src/lib/uploads.ts` | Optional, not in `.env.example` |
| `NEXT_DIST_DIR` | `.next` | `next.config.ts` | Set to `.next-e2e` by the e2e config; not in `.env.example` |
| `ALLOW_DEMO_SEED` | unset | `prisma/seed-demo.ts` | `"1"` lets the demo seed run with `NODE_ENV=production` (only the e2e server sets it); not in `.env.example` |
| `NODE_ENV` | set by Next | many | production changes CSP, HSTS, mail behaviour, secret check |
| `NEXT_RUNTIME` | set by Next | `src/instrumentation.ts` | Sweeper starts only in `"nodejs"` |
| `CI` | unset | `playwright.config.ts` | retries 1 and no server reuse on CI |

Never read, print or commit real `.env` values. Restart the server after changing `.env`.

## 6. Data model, migrations

### 6.1 `prisma/schema.prisma` (exact)

````prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

enum Role {
  OWNER
  CUSTOMER
}

enum BookingStatus {
  PENDING          // slot held, waiting for payment
  CONFIRMED        // paid
  CANCEL_REQUESTED // customer raised a cancellation ticket
  CANCELLED        // ticket approved & refunded
  EXPIRED          // payment not completed in time
  COMPLETED        // slot time passed (derived/optional)
}

enum PaymentStatus {
  CREATED
  PAID
  FAILED
  PARTIALLY_REFUNDED
  REFUNDED
}

enum TicketStatus {
  OPEN
  APPROVED
  REJECTED
}

model User {
  id            String    @id @default(cuid())
  name          String
  email         String    @unique
  phone         String?
  passwordHash  String?
  image         String?
  role          Role      @default(CUSTOMER)
  // Bumped on password change/reset; sessions carrying an older version are rejected.
  sessionVersion Int      @default(0)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  bookings      Booking[]
  tickets       CancellationTicket[]
  resetTokens   PasswordResetToken[]
}

model PasswordResetToken {
  id        String   @id @default(cuid())
  tokenHash String   @unique
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  expiresAt DateTime
  usedAt    DateTime?
  createdAt DateTime @default(now())
}

model Place {
  id                 String           @id @default(cuid())
  name               String
  slug               String           @unique
  category           String
  description        String
  address            String?
  imageUrl           String?
  prepNotes          String?          // preparation notes shown to customers (e.g. "Bring previous reports")
  pricePaise         Int              // price per slot in paise
  slotMinutes        Int              @default(60)
  capacity           Int              @default(1) // bookings allowed per slot
  advanceDays        Int              @default(30) // how far ahead customers can book
  isActive           Boolean          @default(true)
  createdAt          DateTime         @default(now())
  updatedAt          DateTime         @updatedAt
  schedules          WeeklySchedule[]
  blockedDates       BlockedDate[]
  bookings           Booking[]
}

model WeeklySchedule {
  id        String  @id @default(cuid())
  placeId   String
  place     Place   @relation(fields: [placeId], references: [id], onDelete: Cascade)
  weekday   Int     // 0 = Sunday ... 6 = Saturday
  isOff     Boolean @default(false)
  openTime  String  @default("09:00") // HH:mm in business timezone
  closeTime String  @default("18:00")

  @@unique([placeId, weekday])
}

model BlockedDate {
  id      String @id @default(cuid())
  placeId String
  place   Place  @relation(fields: [placeId], references: [id], onDelete: Cascade)
  date    String // YYYY-MM-DD in business timezone
  reason  String?

  @@unique([placeId, date])
}

model Booking {
  id             String              @id @default(cuid())
  code           String              @unique // human friendly reference
  placeId        String
  place          Place               @relation(fields: [placeId], references: [id], onDelete: Restrict)
  customerId     String
  customer       User                @relation(fields: [customerId], references: [id], onDelete: Restrict)
  startAt        DateTime
  endAt          DateTime
  // seat within the slot (0..capacity-1). Set to null when the slot is released,
  // so the unique index below makes double-booking impossible.
  seat           Int?
  amountPaise    Int
  // One payment can cover several slots booked together.
  paymentId      String?
  payment        Payment?            @relation(fields: [paymentId], references: [id], onDelete: SetNull)
  status         BookingStatus       @default(PENDING)
  holdExpiresAt  DateTime?
  notes          String?
  createdAt      DateTime            @default(now())
  updatedAt      DateTime            @updatedAt
  ticket         CancellationTicket?

  @@unique([placeId, startAt, seat])
  @@index([customerId])
  @@index([paymentId])
  @@index([status])
  @@index([startAt])
}

model Payment {
  id                String        @id @default(cuid())
  customerId        String
  bookings          Booking[]
  razorpayOrderId   String        @unique
  razorpayPaymentId String?       @unique
  razorpaySignature String?
  amountPaise       Int
  refundedPaise     Int           @default(0)
  razorpayRefundId  String?       // latest refund id (a payment can have several partial refunds)
  status            PaymentStatus @default(CREATED)
  paidAt            DateTime?
  createdAt         DateTime      @default(now())
  updatedAt         DateTime      @updatedAt

  @@index([customerId])
}

model CancellationTicket {
  id            String       @id @default(cuid())
  bookingId     String       @unique
  booking       Booking      @relation(fields: [bookingId], references: [id], onDelete: Cascade)
  customerId    String
  customer      User         @relation(fields: [customerId], references: [id], onDelete: Restrict)
  reason        String
  refundPercent Int          // 70 or 50, locked when the ticket is raised
  refundPaise   Int
  status        TicketStatus @default(OPEN)
  ownerNote     String?
  resolvedAt    DateTime?
  createdAt     DateTime     @default(now())
}

model ContactMessage {
  id        String   @id @default(cuid())
  name      String
  email     String
  subject   String
  message   String
  isRead    Boolean  @default(false)
  createdAt DateTime @default(now())
}

enum EmailStatus {
  PENDING // waiting to be sent (or waiting for its next retry)
  SENDING // claimed by a sender (lockedUntil protects against crashes)
  SENT
  FAILED  // gave up after the maximum attempts; owner can retry from the dashboard
}

/// Outbox: every email is saved here first, then delivered in the background with retries.
model EmailOutbox {
  id            String      @id @default(cuid())
  to            String
  subject       String
  title         String
  body          String      // HTML body (user values already escaped); cleared after sending
  text          String      @default("") // plain-text version; cleared after sending
  status        EmailStatus @default(PENDING)
  attempts      Int         @default(0)
  nextAttemptAt DateTime    @default(now())
  lockedUntil   DateTime?
  lastError     String?
  sentAt        DateTime?
  createdAt     DateTime    @default(now())
  updatedAt     DateTime    @updatedAt

  @@index([status, nextAttemptAt])
}
````

Model notes (behaviour that relies on the schema):
- `Booking.seat` is the seat index `0..capacity-1` while a booking holds a place in a slot. It is set to `null` whenever a booking is released (expired, cancelled), so the unique index `@@unique([placeId, startAt, seat])` makes double booking impossible (SQLite and PostgreSQL both allow several NULLs in a unique index).
- One `Payment` can cover several bookings (`Booking.paymentId`). `Payment.customerId` is a plain string column (no relation).
- `Booking.code` is "BK-" plus 8 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (demo data uses `BK-DEMO0001`...).
- `PasswordResetToken.tokenHash` is the SHA-256 hex of the token; the raw token only exists in the email.
- `CancellationTicket.refundPercent` (70 or 50) and `refundPaise` are locked when the ticket is raised.
- `EmailOutbox.title` stores the email's preheader; `body` (HTML) and `text` are cleared after sending.
- `BookingStatus.COMPLETED` exists but is not written by the app: a CONFIRMED booking whose end time has passed is displayed as COMPLETED by `displayStatus()`.
- `prisma/migrations/migration_lock.toml` (exact):

````toml
# Please do not edit this file manually
# It should be added in your version-control system (e.g., Git)
provider = "sqlite"
````

### 6.2 Migrations (folder names in order, exact SQL)

| # | Folder | What it does |
|---|---|---|
| 1 | `20261126105547_init` | All original tables (User, PasswordResetToken, Place, WeeklySchedule, BlockedDate, Booking, a one-to-one Payment with `bookingId`, CancellationTicket, ContactMessage) and indexes |
| 2 | `20261126120000_multi_slot_payments` | Booking gets `paymentId` (FK to Payment, ON DELETE SET NULL, index); Payment loses `bookingId` and gets `customerId` (index). Hand-written backfill links each booking to its old payment and copies the customer id |
| 3 | `20261126130000_session_version` | `User.sessionVersion INTEGER NOT NULL DEFAULT 0` (table redefined) |
| 4 | `20261127090000_place_prep_notes` | `Place.prepNotes TEXT` |
| 5 | `20261127120000_email_outbox` | `EmailOutbox` table and `(status, nextAttemptAt)` index |
| 6 | `20261127150000_email_text` | `EmailOutbox.text TEXT NOT NULL DEFAULT ''` |

How they were created: the first one with `npx prisma migrate dev --name init`. The later ones were generated as SQL after editing `schema.prisma` (`npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script`, or `npx prisma migrate dev --create-only`), saved in the hand-named folders above, with backfill statements added by hand where existing data had to be transformed (migration 2), then applied with `npx prisma migrate deploy`. To rebuild the identical project, create the six folders with exactly these names and exactly this SQL (LF line endings), plus `migration_lock.toml`; do not regenerate them. SHA-256 of each `migration.sql` for verification (Prisma's checksum is the same SHA-256):

```
853075262bbcf42b48cf0481bac23c899fdd956727a9e089fc4ea9289d363178  20261126105547_init/migration.sql
a1634b9fba3aeb34f727c1352ea551ef5a4c61ad236d499717040be9e01999f2  20261126120000_multi_slot_payments/migration.sql
3fdb2f7db53b1f078f69e2379bfe020fe1287afdbb4764b0092f12e1909919b0  20261126130000_session_version/migration.sql
2f4cbfbff8fa2b383c1e82d20616658503cac19d73206cc962cdf1e08c250900  20261127090000_place_prep_notes/migration.sql
f4e93eda129bcdf0080ce7b00d337d16d354a875f2d73cb4d7863c36f9ba3658  20261127120000_email_outbox/migration.sql
f772fef8d7905a79142e022b7b6de5efff1eaee4cc4d3df9d34c199545887538  20261127150000_email_text/migration.sql
```
Exact bytes: `init` and `email_text` end with a single newline after the last `;`. `multi_slot_payments`, `session_version`, `place_prep_notes` and `email_outbox` end with one empty line (the last statement line, then `\n\n`). Check on Windows with `Get-FileHash -Algorithm SHA256 -LiteralPath 'prisma\migrations\20261126105547_init\migration.sql'`.

#### `prisma/migrations/20261126105547_init/migration.sql`

````sql
-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "passwordHash" TEXT,
    "image" TEXT,
    "role" TEXT NOT NULL DEFAULT 'CUSTOMER',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "PasswordResetToken" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "usedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PasswordResetToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Place" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "address" TEXT,
    "imageUrl" TEXT,
    "pricePaise" INTEGER NOT NULL,
    "slotMinutes" INTEGER NOT NULL DEFAULT 60,
    "capacity" INTEGER NOT NULL DEFAULT 1,
    "advanceDays" INTEGER NOT NULL DEFAULT 30,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "WeeklySchedule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "placeId" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "isOff" BOOLEAN NOT NULL DEFAULT false,
    "openTime" TEXT NOT NULL DEFAULT '09:00',
    "closeTime" TEXT NOT NULL DEFAULT '18:00',
    CONSTRAINT "WeeklySchedule_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BlockedDate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "placeId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "reason" TEXT,
    CONSTRAINT "BlockedDate_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Booking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "startAt" DATETIME NOT NULL,
    "endAt" DATETIME NOT NULL,
    "seat" INTEGER,
    "amountPaise" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "holdExpiresAt" DATETIME,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Booking_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Booking_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingId" TEXT NOT NULL,
    "razorpayOrderId" TEXT NOT NULL,
    "razorpayPaymentId" TEXT,
    "razorpaySignature" TEXT,
    "amountPaise" INTEGER NOT NULL,
    "refundedPaise" INTEGER NOT NULL DEFAULT 0,
    "razorpayRefundId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'CREATED',
    "paidAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Payment_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CancellationTicket" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "bookingId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "refundPercent" INTEGER NOT NULL,
    "refundPaise" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "ownerNote" TEXT,
    "resolvedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CancellationTicket_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CancellationTicket_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ContactMessage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "PasswordResetToken_tokenHash_key" ON "PasswordResetToken"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "Place_slug_key" ON "Place"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklySchedule_placeId_weekday_key" ON "WeeklySchedule"("placeId", "weekday");

-- CreateIndex
CREATE UNIQUE INDEX "BlockedDate_placeId_date_key" ON "BlockedDate"("placeId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_code_key" ON "Booking"("code");

-- CreateIndex
CREATE INDEX "Booking_customerId_idx" ON "Booking"("customerId");

-- CreateIndex
CREATE INDEX "Booking_status_idx" ON "Booking"("status");

-- CreateIndex
CREATE INDEX "Booking_startAt_idx" ON "Booking"("startAt");

-- CreateIndex
CREATE UNIQUE INDEX "Booking_placeId_startAt_seat_key" ON "Booking"("placeId", "startAt", "seat");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_bookingId_key" ON "Payment"("bookingId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_razorpayOrderId_key" ON "Payment"("razorpayOrderId");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_razorpayPaymentId_key" ON "Payment"("razorpayPaymentId");

-- CreateIndex
CREATE UNIQUE INDEX "CancellationTicket_bookingId_key" ON "CancellationTicket"("bookingId");
````

#### `prisma/migrations/20261126120000_multi_slot_payments/migration.sql`

````sql
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Booking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "placeId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "startAt" DATETIME NOT NULL,
    "endAt" DATETIME NOT NULL,
    "seat" INTEGER,
    "amountPaise" INTEGER NOT NULL,
    "paymentId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "holdExpiresAt" DATETIME,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Booking_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Booking_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Booking_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "Payment" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
-- Backfill: link each booking to its (previously one-to-one) payment.
INSERT INTO "new_Booking" ("amountPaise", "code", "createdAt", "customerId", "endAt", "holdExpiresAt", "id", "notes", "placeId", "seat", "startAt", "status", "updatedAt", "paymentId") SELECT "amountPaise", "code", "createdAt", "customerId", "endAt", "holdExpiresAt", "id", "notes", "placeId", "seat", "startAt", "status", "updatedAt", (SELECT "id" FROM "Payment" WHERE "Payment"."bookingId" = "Booking"."id") FROM "Booking";
DROP TABLE "Booking";
ALTER TABLE "new_Booking" RENAME TO "Booking";
CREATE UNIQUE INDEX "Booking_code_key" ON "Booking"("code");
CREATE INDEX "Booking_customerId_idx" ON "Booking"("customerId");
CREATE INDEX "Booking_paymentId_idx" ON "Booking"("paymentId");
CREATE INDEX "Booking_status_idx" ON "Booking"("status");
CREATE INDEX "Booking_startAt_idx" ON "Booking"("startAt");
CREATE UNIQUE INDEX "Booking_placeId_startAt_seat_key" ON "Booking"("placeId", "startAt", "seat");
CREATE TABLE "new_Payment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "customerId" TEXT NOT NULL,
    "razorpayOrderId" TEXT NOT NULL,
    "razorpayPaymentId" TEXT,
    "razorpaySignature" TEXT,
    "amountPaise" INTEGER NOT NULL,
    "refundedPaise" INTEGER NOT NULL DEFAULT 0,
    "razorpayRefundId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'CREATED',
    "paidAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
-- Backfill: the payment's customer is the customer of the booking it belonged to.
INSERT INTO "new_Payment" ("amountPaise", "createdAt", "id", "paidAt", "razorpayOrderId", "razorpayPaymentId", "razorpayRefundId", "razorpaySignature", "refundedPaise", "status", "updatedAt", "customerId") SELECT "amountPaise", "createdAt", "id", "paidAt", "razorpayOrderId", "razorpayPaymentId", "razorpayRefundId", "razorpaySignature", "refundedPaise", "status", "updatedAt", (SELECT "customerId" FROM "Booking" WHERE "Booking"."id" = "Payment"."bookingId") FROM "Payment";
DROP TABLE "Payment";
ALTER TABLE "new_Payment" RENAME TO "Payment";
CREATE UNIQUE INDEX "Payment_razorpayOrderId_key" ON "Payment"("razorpayOrderId");
CREATE UNIQUE INDEX "Payment_razorpayPaymentId_key" ON "Payment"("razorpayPaymentId");
CREATE INDEX "Payment_customerId_idx" ON "Payment"("customerId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

````

#### `prisma/migrations/20261126130000_session_version/migration.sql`

````sql
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "passwordHash" TEXT,
    "image" TEXT,
    "role" TEXT NOT NULL DEFAULT 'CUSTOMER',
    "sessionVersion" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_User" ("createdAt", "email", "id", "image", "name", "passwordHash", "phone", "role", "updatedAt") SELECT "createdAt", "email", "id", "image", "name", "passwordHash", "phone", "role", "updatedAt" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

````

#### `prisma/migrations/20261127090000_place_prep_notes/migration.sql`

````sql
-- AlterTable
ALTER TABLE "Place" ADD COLUMN "prepNotes" TEXT;

````

#### `prisma/migrations/20261127120000_email_outbox/migration.sql`

````sql
-- CreateTable
CREATE TABLE "EmailOutbox" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "to" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lockedUntil" DATETIME,
    "lastError" TEXT,
    "sentAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "EmailOutbox_status_nextAttemptAt_idx" ON "EmailOutbox"("status", "nextAttemptAt");

````

#### `prisma/migrations/20261127150000_email_text/migration.sql`

````sql
-- Plain-text version of each email (sent alongside the HTML).
ALTER TABLE "EmailOutbox" ADD COLUMN "text" TEXT NOT NULL DEFAULT '';
````

### 6.3 Prisma client

`src/lib/prisma.ts` exports a singleton `prisma` (`new PrismaClient()`), cached on `globalThis.prisma` outside production so hot reload does not open new connections.

## 7. Seed scripts

### 7.1 Owner seed `prisma/seed.ts` (`npm run db:seed`)

Behaviour:
1. Reads `OWNER_EMAIL` (lower-cased, trimmed), `OWNER_PASSWORD`, `OWNER_NAME` (default "Owner").
2. Missing email or password: throws `Set OWNER_EMAIL and OWNER_PASSWORD in .env`.
3. Weak password (shorter than 12 characters, more than 72 bytes, no lower-case letter, no upper-case letter, no digit, or equal (case-insensitive) to one of `changeme@123`, `password1234`, `admin@123456`): throws `OWNER_PASSWORD is too weak: use 12+ characters with upper and lower case letters and a number (not the example value).`
4. Email ending in `@example.com`: throws `Set OWNER_EMAIL to a real address you control (not @example.com).`
5. Upserts the user by email: create or update with role OWNER, the name and a bcrypt hash (cost 12). Prints `✔ Owner account ready: {email}`. Exits with code 1 on any error.

````ts
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.OWNER_EMAIL?.toLowerCase().trim();
  const password = process.env.OWNER_PASSWORD;
  const name = process.env.OWNER_NAME || "Owner";
  if (!email || !password) throw new Error("Set OWNER_EMAIL and OWNER_PASSWORD in .env");
  // The owner account controls refunds and customer data, so it needs a strong, non-default password.
  const weak =
    password.length < 12 ||
    new TextEncoder().encode(password).length > 72 ||
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/\d/.test(password) ||
    ["changeme@123", "password1234", "admin@123456"].includes(password.toLowerCase());
  if (weak) {
    throw new Error("OWNER_PASSWORD is too weak: use 12+ characters with upper and lower case letters and a number (not the example value).");
  }
  if (email.endsWith("@example.com")) throw new Error("Set OWNER_EMAIL to a real address you control (not @example.com).");

  const user = await prisma.user.upsert({
    where: { email },
    update: { role: "OWNER", name, passwordHash: await bcrypt.hash(password, 12) },
    create: { email, name, role: "OWNER", passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log(`✔ Owner account ready: ${user.email}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
````

### 7.2 Demo seed `prisma/seed-demo.ts` (`npm run db:seed:demo`)

Purpose: realistic local test data. Safe to re-run: it first deletes previous demo data (places by the 7 demo slugs, users whose email ends in `@demo.local` with their tickets, payments and bookings, and contact messages from `@demo.local`). It never touches the owner.

Guard: throws `Refusing to seed demo data in production (demo accounts use a published password).` when `NODE_ENV === "production"` or `DATABASE_URL` starts with `postgres`, unless `ALLOW_DEMO_SEED === "1"` (set only by the isolated e2e server).

Determinism: a seeded Park-Miller random generator (`seed = 42`, `seed = seed * 16807 % 2147483647`), so every run produces the same-looking data relative to "today".

Customers (all with password `Demo@1234`, bcrypt cost 10, role CUSTOMER, `createdAt` = now minus (90 - index × 8) days):

| Name | Email | Phone |
|---|---|---|
| Demo Customer | customer@demo.local | +91 98765 00001 |
| Aarav Sharma | aarav@demo.local | +91 98765 00002 |
| Priya Patel | priya@demo.local | +91 98765 00003 |
| Rohan Mehta | rohan@demo.local | +91 98765 00004 |
| Ananya Iyer | ananya@demo.local | (none) |
| Vikram Singh | vikram@demo.local | +91 98765 00006 |
| Sneha Reddy | sneha@demo.local | +91 98765 00007 |
| Kabir Khan | kabir@demo.local | +91 98765 00008 |

Places (all `advanceDays: 30`, no photos, `createdAt` = now minus (120 - index) days, index 0 to 6 in this order; schedules for all 7 weekdays, off days stored as `isOff: true` with 09:00-18:00):

| # | Slug | Name | Category | Price | Slot | Capacity | Hours | Address |
|---|---|---|---|---|---|---|---|---|
| 0 | `city-care-general-physician` | City Care Clinic - General Physician | Hospital / Clinic | ₹500 | 30 min | 1 | Mon-Sat 10:00-18:00, Sun off | 12 MG Road, Bengaluru |
| 1 | `green-turf-arena` | Green Turf Arena - 5-a-side | Sports Ground | ₹1200 | 60 min | 1 | Every day 06:00-23:00 | Plot 7, Sector 21, Gurugram |
| 2 | `glow-salon-spa` | Glow Salon & Spa - Hair & Styling | Salon & Spa | ₹800 | 45 min | 2 | Sun and Tue-Sat 10:00-20:00, Mon off | 3rd Floor, Phoenix Mall, Pune |
| 3 | `echo-podcast-studio` | Echo Podcast Studio | Studio | ₹1500 | 120 min | 1 | Mon-Fri 09:00-21:00, Sat and Sun off | Bandra West, Mumbai |
| 4 | `focus-meeting-room` | Focus Meeting Room (8 seats) | Meeting Room | ₹400 | 60 min | 1 | Mon-Fri 08:00-20:00, Sat 09:00-14:00, Sun off | WeWork Galaxy, Residency Road, Bengaluru |
| 5 | `powerfit-morning-yoga` | PowerFit Morning Yoga | Fitness | ₹300 | 60 min | 15 | Mon-Sat 06:00-10:00, Sun off | PowerFit Studio, Indiranagar, Bengaluru |
| 6 | `smile-dental-checkup` | Smile Dental - Check-up | Hospital / Clinic | ₹700 | 30 min | 1 | Mon-Sat 10:00-17:00, Sun off; **`isActive: false`** | Koramangala, Bengaluru |

Descriptions (exact; `\n` is a real line break):
- City Care: "Consultation with an experienced general physician for fever, infections, routine check-ups and prescriptions.\nPlease arrive 10 minutes early and bring any previous reports."
- Green Turf: "Floodlit 5-a-side football turf with FIFA-grade artificial grass, changing rooms and drinking water. Footballs and bibs included."
- Glow Salon: "Haircut, styling and hair spa by senior stylists. Two stylists are available, so each slot can take two bookings."
- Echo Podcast: "Soundproof podcast room with 4 broadcast mics, a mixer and multi-camera video recording. A sound engineer is included."
- Focus Meeting Room: "Quiet meeting room for 8 with a 65\" display, whiteboard, high-speed Wi-Fi and complimentary coffee." (a real double quote after 65)
- PowerFit: "Group yoga session for all levels. Mats are provided. Up to 15 people per class."
- Smile Dental: "Dental check-up and cleaning with an experienced dentist. Includes an oral examination, professional scaling and advice on home care."

Preparation notes (exact):
- City Care: "Please arrive 10 minutes early. Bring any previous prescriptions or reports, and a valid photo ID."
- Green Turf: "Turf shoes only (no metal studs). Arrive 10 minutes early to collect bibs; changing rooms close 15 minutes after your slot."
- Glow Salon: "Come with clean, dry hair for styling sessions. Let us know about any allergies in the booking notes."
- Echo Podcast: "Arrive 15 minutes early for a sound check. Bring your scripts; headphones and mics are provided."
- Focus Meeting Room: "Check in at the WeWork reception with your booking ID. HDMI and USB-C adapters are in the room."
- PowerFit: "Wear comfortable clothing and eat light at least an hour before class. Mats are provided; bring a water bottle."
- Smile Dental: "Brush before your visit and bring any earlier X-rays."

The inactive state of Smile Dental is shown only by the Live/Inactive badge; it is never written into the name or description.

Blocked dates per place (index `i`): today + (5 + i) days with a random reason from "Maintenance", "Staff training", "Public holiday", "Private event"; and for even `i` also today + 12 days with reason "Festival holiday".

Bookings (active places only), for every day from 60 days ago to 10 days ahead that has slots:
- Number per day: `floor(rand × (weekend ? 4 : 3))`, plus 1 when the day is within the last 20 days or later (busier recently and on weekends).
- Each picks a random slot of that day; skipped if the slot already has `capacity` seats, or if it is today/future but already started. Seat index = seats used so far.
- Customer: the demo customer with probability 0.25, else a random customer.
- `paidAt` = min(start minus (2 + random 0-95) hours, now minus 1 hour). One Payment per booking: `razorpayOrderId "order_demo_{code}"`, `razorpayPaymentId "pay_demo_{code}"`, amount = price, `createdAt = paidAt`. Codes are `BK-DEMO0001`, `BK-DEMO0002`, ... in creation order.
- Lifecycle by a random `r`: past and `r < 0.08` → CANCELLED with an APPROVED ticket (70% with probability 0.7, else 50%), payment PARTIALLY_REFUNDED with `refundedPaise` and `razorpayRefundId "rfnd_demo_{code}"`, seat null; past and `r < 0.11` → stays CONFIRMED with a REJECTED ticket (70%); future and `r < 0.1` → CANCEL_REQUESTED with an OPEN ticket (70% if more than 1 hour ahead, else 50%); otherwise CONFIRMED.
- Notes on about 15%: one of "Please keep the AC on.", "First visit.", "Need parking.", "Bringing 2 guests.".
- Tickets: reason one of "Something urgent came up at work.", "Feeling unwell, need to reschedule.", "Booked the wrong date by mistake.", "Travel plans changed.", "Team members are not available that day."; raised at min(paidAt + 1-24 h, start - 30 min, now); owner note "Sorry, the slot can't be released this close to the date." (REJECTED) or "Approved - hope to see you soon!" (APPROVED); `resolvedAt` = raised + 90 min for resolved ones.
- Guarantee: if the demo customer has no OPEN ticket, the first free Green Turf slot between 3 and 9 days ahead is booked for them (PAID yesterday, seat 0, CANCEL_REQUESTED) with an OPEN 70% ticket "Travel plans changed.".

Contact messages:
| Name | Email | Subject | Message | Created | Read |
|---|---|---|---|---|---|
| Aarav Sharma | aarav@demo.local | Parking at Green Turf? | Hi, is there parking available near the turf for 5-6 bikes? Thanks! | 5 hours ago | no |
| Priya Patel | priya@demo.local | Group booking for yoga | We are a group of 10 colleagues. Can we book a whole yoga class together every Saturday? | 1 day ago | yes |
| Kabir Khan | kabir@demo.local | Invoice for podcast studio | Could you share a GST invoice for my last booking at Echo Podcast Studio? | 3 days ago | no |

Console output: `✔ Demo data ready: {places} places, {customers} customers, {bookings} bookings, {tickets} cancellation tickets, 3 messages` and `  Customer login: customer@demo.local / Demo@1234  (all *@demo.local customers use the same password)`.

Exact source:

````ts
/**
 * Demo data for local testing: places, schedules, off days, customers,
 * past & upcoming bookings, payments, cancellation tickets and messages.
 *
 * Run:   npm run db:seed:demo
 * Safe to re-run: it removes previous demo data first (demo places by slug,
 * demo customers by @demo.local email). The owner account is never touched.
 */
import { PrismaClient, type BookingStatus, type PaymentStatus, type TicketStatus } from "@prisma/client";
import bcrypt from "bcryptjs";
import { addMinutes, subDays, subHours } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

const prisma = new PrismaClient();
const TZ = process.env.BUSINESS_TIMEZONE || "Asia/Kolkata";
// Demo customers share a published password, so this script must never run against a live database.
// ALLOW_DEMO_SEED=1 is set only by the isolated end-to-end test server (its own throwaway database).
if ((process.env.NODE_ENV === "production" || /^postgres/.test(process.env.DATABASE_URL ?? "")) && process.env.ALLOW_DEMO_SEED !== "1") {
  throw new Error("Refusing to seed demo data in production (demo accounts use a published password).");
}

const DEMO_PASSWORD = "Demo@1234";

// Deterministic random so every run produces the same-looking data.
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

type DaySpec = { open: string; close: string } | null; // null = weekly off
type PlaceSpec = {
  slug: string;
  name: string;
  category: string;
  description: string;
  address: string;
  prepNotes: string;
  price: number; // rupees
  slotMinutes: number;
  capacity: number;
  isActive?: boolean;
  week: DaySpec[]; // index 0 = Sunday
};

const allDays = (open: string, close: string): DaySpec[] => Array.from({ length: 7 }, () => ({ open, close }));

const PLACES: PlaceSpec[] = [
  {
    slug: "city-care-general-physician",
    prepNotes: "Please arrive 10 minutes early. Bring any previous prescriptions or reports, and a valid photo ID.",
    name: "City Care Clinic - General Physician",
    category: "Hospital / Clinic",
    description: "Consultation with an experienced general physician for fever, infections, routine check-ups and prescriptions.\nPlease arrive 10 minutes early and bring any previous reports.",
    address: "12 MG Road, Bengaluru",
    price: 500,
    slotMinutes: 30,
    capacity: 1,
    week: [null, ...Array.from({ length: 6 }, () => ({ open: "10:00", close: "18:00" }))],
  },
  {
    slug: "green-turf-arena",
    prepNotes: "Turf shoes only (no metal studs). Arrive 10 minutes early to collect bibs; changing rooms close 15 minutes after your slot.",
    name: "Green Turf Arena - 5-a-side",
    category: "Sports Ground",
    description: "Floodlit 5-a-side football turf with FIFA-grade artificial grass, changing rooms and drinking water. Footballs and bibs included.",
    address: "Plot 7, Sector 21, Gurugram",
    price: 1200,
    slotMinutes: 60,
    capacity: 1,
    week: allDays("06:00", "23:00"),
  },
  {
    slug: "glow-salon-spa",
    prepNotes: "Come with clean, dry hair for styling sessions. Let us know about any allergies in the booking notes.",
    name: "Glow Salon & Spa - Hair & Styling",
    category: "Salon & Spa",
    description: "Haircut, styling and hair spa by senior stylists. Two stylists are available, so each slot can take two bookings.",
    address: "3rd Floor, Phoenix Mall, Pune",
    price: 800,
    slotMinutes: 45,
    capacity: 2,
    week: [{ open: "10:00", close: "20:00" }, null, ...Array.from({ length: 5 }, () => ({ open: "10:00", close: "20:00" }))],
  },
  {
    slug: "echo-podcast-studio",
    prepNotes: "Arrive 15 minutes early for a sound check. Bring your scripts; headphones and mics are provided.",
    name: "Echo Podcast Studio",
    category: "Studio",
    description: "Soundproof podcast room with 4 broadcast mics, a mixer and multi-camera video recording. A sound engineer is included.",
    address: "Bandra West, Mumbai",
    price: 1500,
    slotMinutes: 120,
    capacity: 1,
    week: [null, ...Array.from({ length: 5 }, () => ({ open: "09:00", close: "21:00" })), null],
  },
  {
    slug: "focus-meeting-room",
    prepNotes: "Check in at the WeWork reception with your booking ID. HDMI and USB-C adapters are in the room.",
    name: "Focus Meeting Room (8 seats)",
    category: "Meeting Room",
    description: "Quiet meeting room for 8 with a 65\" display, whiteboard, high-speed Wi-Fi and complimentary coffee.",
    address: "WeWork Galaxy, Residency Road, Bengaluru",
    price: 400,
    slotMinutes: 60,
    capacity: 1,
    week: [null, ...Array.from({ length: 5 }, () => ({ open: "08:00", close: "20:00" })), { open: "09:00", close: "14:00" }],
  },
  {
    slug: "powerfit-morning-yoga",
    prepNotes: "Wear comfortable clothing and eat light at least an hour before class. Mats are provided; bring a water bottle.",
    name: "PowerFit Morning Yoga",
    category: "Fitness",
    description: "Group yoga session for all levels. Mats are provided. Up to 15 people per class.",
    address: "PowerFit Studio, Indiranagar, Bengaluru",
    price: 300,
    slotMinutes: 60,
    capacity: 15,
    week: [null, ...Array.from({ length: 6 }, () => ({ open: "06:00", close: "10:00" }))],
  },
  {
    slug: "smile-dental-checkup",
    prepNotes: "Brush before your visit and bring any earlier X-rays.",
    name: "Smile Dental - Check-up",
    category: "Hospital / Clinic",
    description: "Dental check-up and cleaning with an experienced dentist. Includes an oral examination, professional scaling and advice on home care.",
    // Seeded switched off to demonstrate the inactive state (shown by the Live/Inactive badge, never in the name).
    address: "Koramangala, Bengaluru",
    price: 700,
    slotMinutes: 30,
    capacity: 1,
    isActive: false,
    week: [null, ...Array.from({ length: 6 }, () => ({ open: "10:00", close: "17:00" }))],
  },
];

const CUSTOMERS = [
  { name: "Demo Customer", email: "customer@demo.local", phone: "+91 98765 00001" },
  { name: "Aarav Sharma", email: "aarav@demo.local", phone: "+91 98765 00002" },
  { name: "Priya Patel", email: "priya@demo.local", phone: "+91 98765 00003" },
  { name: "Rohan Mehta", email: "rohan@demo.local", phone: "+91 98765 00004" },
  { name: "Ananya Iyer", email: "ananya@demo.local", phone: null },
  { name: "Vikram Singh", email: "vikram@demo.local", phone: "+91 98765 00006" },
  { name: "Sneha Reddy", email: "sneha@demo.local", phone: "+91 98765 00007" },
  { name: "Kabir Khan", email: "kabir@demo.local", phone: "+91 98765 00008" },
];

const CANCEL_REASONS = [
  "Something urgent came up at work.",
  "Feeling unwell, need to reschedule.",
  "Booked the wrong date by mistake.",
  "Travel plans changed.",
  "Team members are not available that day.",
];

const dateStr = (d: Date) => formatInTimeZone(d, TZ, "yyyy-MM-dd");
const addDaysStr = (date: string, n: number) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
const weekdayOf = (date: string) => {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
};
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

function slotsFor(p: PlaceSpec, date: string) {
  const day = p.week[weekdayOf(date)];
  if (!day) return [];
  const midnight = fromZonedTime(`${date}T00:00:00`, TZ);
  const out: Date[] = [];
  for (let t = toMin(day.open); t + p.slotMinutes <= toMin(day.close); t += p.slotMinutes) out.push(addMinutes(midnight, t));
  return out;
}

let codeN = 0;
const code = () => `BK-DEMO${String(++codeN).padStart(4, "0")}`;

async function main() {
  const now = new Date();
  const today = dateStr(now);

  // ── Clean previous demo data ──────────────────────────────────────────
  const slugs = PLACES.map((p) => p.slug);
  const oldPlaces = await prisma.place.findMany({ where: { slug: { in: slugs } }, select: { id: true } });
  const oldUsers = await prisma.user.findMany({ where: { email: { endsWith: "@demo.local" } }, select: { id: true } });
  const bookingWhere = { OR: [{ placeId: { in: oldPlaces.map((p) => p.id) } }, { customerId: { in: oldUsers.map((u) => u.id) } }] };
  await prisma.cancellationTicket.deleteMany({ where: { booking: bookingWhere } });
  await prisma.payment.deleteMany({ where: { OR: [{ bookings: { some: bookingWhere } }, { customerId: { in: oldUsers.map((u) => u.id) } }] } });
  await prisma.booking.deleteMany({ where: bookingWhere });
  await prisma.place.deleteMany({ where: { slug: { in: slugs } } });
  await prisma.user.deleteMany({ where: { email: { endsWith: "@demo.local" } } });
  await prisma.contactMessage.deleteMany({ where: { email: { endsWith: "@demo.local" } } });

  // ── Customers ─────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const customers = [];
  for (const [i, c] of CUSTOMERS.entries()) {
    customers.push(await prisma.user.create({ data: { ...c, passwordHash, role: "CUSTOMER", createdAt: subDays(now, 90 - i * 8) } }));
  }
  const mainCustomer = customers[0];

  // ── Places, weekly hours, off days ────────────────────────────────────
  const places = [];
  for (const [i, p] of PLACES.entries()) {
    const place = await prisma.place.create({
      data: {
        slug: p.slug,
        name: p.name,
        category: p.category,
        description: p.description,
        address: p.address,
        prepNotes: p.prepNotes,
        pricePaise: p.price * 100,
        slotMinutes: p.slotMinutes,
        capacity: p.capacity,
        advanceDays: 30,
        isActive: p.isActive ?? true,
        createdAt: subDays(now, 120 - i),
        schedules: {
          create: p.week.map((d, weekday) => ({ weekday, isOff: d === null, openTime: d?.open ?? "09:00", closeTime: d?.close ?? "18:00" })),
        },
        blockedDates: {
          create: [
            { date: addDaysStr(today, 5 + i), reason: pick(["Maintenance", "Staff training", "Public holiday", "Private event"]) },
            ...(i % 2 === 0 ? [{ date: addDaysStr(today, 12), reason: "Festival holiday" }] : []),
          ],
        },
      },
    });
    places.push({ spec: p, place });
  }

  // ── Bookings (past 60 days + next 10 days) ────────────────────────────
  let counts = { bookings: 0, tickets: 0 };
  const usedSeats = new Map<string, number>(); // `${placeId}|${startISO}` -> seats used

  for (const { spec, place } of places) {
    if (!place.isActive) continue;
    for (let offset = -60; offset <= 10; offset++) {
      const date = addDaysStr(today, offset);
      const slots = slotsFor(spec, date);
      if (!slots.length || place.capacity === 0) continue;
      // Busier recently and on weekends.
      const weekend = [0, 6].includes(weekdayOf(date));
      const n = Math.floor(rand() * (weekend ? 4 : 3)) + (offset > -20 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const startAt = pick(slots);
        const key = `${place.id}|${startAt.toISOString()}`;
        const seat = usedSeats.get(key) ?? 0;
        if (seat >= place.capacity) continue;
        if (offset >= 0 && startAt <= now) continue; // keep today's past slots out of "upcoming"
        usedSeats.set(key, seat + 1);

        const isPast = startAt < now;
        const customer = rand() < 0.25 ? mainCustomer : pick(customers);
        const paidAt = new Date(Math.min(subHours(startAt, 2 + Math.floor(rand() * 96)).getTime(), subHours(now, 1).getTime()));
        const amount = place.pricePaise;

        // Decide the lifecycle of this booking.
        let status: BookingStatus = "CONFIRMED";
        let ticket: { status: TicketStatus; percent: number } | null = null;
        const r = rand();
        if (isPast && r < 0.08) {
          status = "CANCELLED";
          ticket = { status: "APPROVED", percent: rand() < 0.7 ? 70 : 50 };
        } else if (isPast && r < 0.11) {
          ticket = { status: "REJECTED", percent: 70 };
        } else if (!isPast && r < 0.1) {
          status = "CANCEL_REQUESTED";
          ticket = { status: "OPEN", percent: startAt.getTime() - now.getTime() > 3600_000 ? 70 : 50 };
        }

        const refund = ticket?.status === "APPROVED" ? Math.round((amount * ticket.percent) / 100) : 0;
        const paymentStatus: PaymentStatus = refund > 0 ? "PARTIALLY_REFUNDED" : "PAID";
        const id = code();

        const payment = await prisma.payment.create({
          data: {
            customerId: customer.id,
            razorpayOrderId: `order_demo_${id}`,
            razorpayPaymentId: `pay_demo_${id}`,
            amountPaise: amount,
            refundedPaise: refund,
            razorpayRefundId: refund ? `rfnd_demo_${id}` : null,
            status: paymentStatus,
            paidAt,
            createdAt: paidAt,
          },
        });
        const booking = await prisma.booking.create({
          data: {
            paymentId: payment.id,
            code: id,
            placeId: place.id,
            customerId: customer.id,
            startAt,
            endAt: addMinutes(startAt, place.slotMinutes),
            seat: status === "CANCELLED" ? null : seat,
            amountPaise: amount,
            status,
            notes: rand() < 0.15 ? pick(["Please keep the AC on.", "First visit.", "Need parking.", "Bringing 2 guests."]) : null,
            createdAt: paidAt,
          },
        });
        counts.bookings++;

        if (ticket) {
          const raisedAt = new Date(Math.min(addMinutes(paidAt, 60 * (1 + Math.floor(rand() * 24))).getTime(), subMinutesSafe(startAt, 30).getTime(), now.getTime()));
          await prisma.cancellationTicket.create({
            data: {
              bookingId: booking.id,
              customerId: customer.id,
              reason: pick(CANCEL_REASONS),
              refundPercent: ticket.percent,
              refundPaise: Math.round((amount * ticket.percent) / 100),
              status: ticket.status,
              ownerNote: ticket.status === "REJECTED" ? "Sorry, the slot can't be released this close to the date." : ticket.status === "APPROVED" ? "Approved - hope to see you soon!" : null,
              resolvedAt: ticket.status === "OPEN" ? null : addMinutes(raisedAt, 90),
              createdAt: raisedAt,
            },
          });
          counts.tickets++;
        }
      }
    }
  }

  // Guarantee the demo customer has an upcoming booking with an open ticket to look at.
  const hasOpen = await prisma.cancellationTicket.count({ where: { customerId: mainCustomer.id, status: "OPEN" } });
  if (!hasOpen) {
    const turf = places.find((p) => p.spec.slug === "green-turf-arena")!;
    for (let offset = 3; offset < 10; offset++) {
      const slot = slotsFor(turf.spec, addDaysStr(today, offset)).find((s) => !usedSeats.has(`${turf.place.id}|${s.toISOString()}`));
      if (!slot) continue;
      const id = code();
      const pay = await prisma.payment.create({
        data: { customerId: mainCustomer.id, razorpayOrderId: `order_demo_${id}`, razorpayPaymentId: `pay_demo_${id}`, amountPaise: turf.place.pricePaise, status: "PAID", paidAt: subDays(now, 1) },
      });
      const b = await prisma.booking.create({
        data: {
          paymentId: pay.id,
          code: id, placeId: turf.place.id, customerId: mainCustomer.id, startAt: slot, endAt: addMinutes(slot, 60), seat: 0,
          amountPaise: turf.place.pricePaise, status: "CANCEL_REQUESTED", createdAt: subDays(now, 1),
        },
      });
      await prisma.cancellationTicket.create({
        data: { bookingId: b.id, customerId: mainCustomer.id, reason: "Travel plans changed.", refundPercent: 70, refundPaise: Math.round(turf.place.pricePaise * 0.7) },
      });
      counts = { bookings: counts.bookings + 1, tickets: counts.tickets + 1 };
      break;
    }
  }

  // ── Contact messages ──────────────────────────────────────────────────
  await prisma.contactMessage.createMany({
    data: [
      { name: "Aarav Sharma", email: "aarav@demo.local", subject: "Parking at Green Turf?", message: "Hi, is there parking available near the turf for 5-6 bikes? Thanks!", createdAt: subHours(now, 5) },
      { name: "Priya Patel", email: "priya@demo.local", subject: "Group booking for yoga", message: "We are a group of 10 colleagues. Can we book a whole yoga class together every Saturday?", createdAt: subDays(now, 1), isRead: true },
      { name: "Kabir Khan", email: "kabir@demo.local", subject: "Invoice for podcast studio", message: "Could you share a GST invoice for my last booking at Echo Podcast Studio?", createdAt: subDays(now, 3) },
    ],
  });

  console.log(`✔ Demo data ready: ${places.length} places, ${customers.length} customers, ${counts.bookings} bookings, ${counts.tickets} cancellation tickets, 3 messages`);
  console.log(`  Customer login: customer@demo.local / ${DEMO_PASSWORD}  (all *@demo.local customers use the same password)`);
}

function subMinutesSafe(d: Date, m: number) {
  return addMinutes(d, -m);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
````

## 8. Library modules (`src/lib/*`)

Exact source of every file in this section is in Appendix A. This section explains each one and lists every exported name, constant, limit and message.

### 8.1 `src/lib/config.ts`

- `siteConfig = { name, url, email, phone, address, tagline }` from `NEXT_PUBLIC_APP_NAME` ("Slotly"), `NEXT_PUBLIC_APP_URL` ("http://localhost:3000"), `NEXT_PUBLIC_BUSINESS_EMAIL` ("support@example.com"), `NEXT_PUBLIC_BUSINESS_PHONE` ("+91 90000 00000"), `NEXT_PUBLIC_BUSINESS_ADDRESS` ("Your business address"); `tagline: "Book any slot, anywhere - in seconds."`.
- `BUSINESS_TZ` = `BUSINESS_TIMEZONE` or "Asia/Kolkata". `HOLD_MINUTES` = `Number(SLOT_HOLD_MINUTES || 10)`.
- `REFUND_POLICY = { thresholdMinutes: 60, earlyPercent: 70, latePercent: 50 }`.
- `CATEGORIES` (const tuple, in this order): "Hospital / Clinic", "Sports Ground", "Salon & Spa", "Studio", "Meeting Room", "Consultation", "Fitness", "Other".

### 8.2 `src/lib/utils.ts`

- `cn(...inputs)` = `twMerge(clsx(inputs))`.
- `formatINR(paise)`: `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: paise % 100 === 0 ? 0 : 2 })` of `paise / 100`. Examples: 49900 → "₹499", 34930 → "₹349.30", 10000000 → "₹1,00,000".
- `fmtDate(d, pattern = "EEE, d MMM yyyy")` and `fmtTime(d)` ("h:mm a") format in the business timezone with `formatInTimeZone`.
- `slugify(s)`: lower-case, trim, every run of non `[a-z0-9]` becomes "-", leading/trailing "-" removed, max 60 characters.
- `bookingCode()`: "BK-" + 8 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, chosen with an unbiased `randomInt(max)` built on `globalThis.crypto.getRandomValues` (rejection sampling; works on server and client; never `Math.random`).
- `initials(name)`: first letters of the first two words, upper-case; "U" for empty.
- `formatDateString(date, style = "short", withWeekday = true)`: formats a "YYYY-MM-DD" calendar date without Intl or locale data so server and browsers produce identical text (no hydration mismatch). Short: "Fri, 27 Nov 2026" (or "27 Nov 2026" without weekday); long: "Friday, 27 November 2026". Returns the input unchanged if it cannot be parsed.

### 8.3 `src/lib/prisma.ts`

Singleton client (see 6.3).

### 8.4 `src/lib/session.ts`

- `getSession()` = `getServerSession(authOptions)`.
- `requireUser(callbackUrl = "/account/bookings")`: no session user id → `redirect("/login?callbackUrl=" + encodeURIComponent(callbackUrl))`; returns `session.user`.
- `requireOwner()`: no user → `redirect("/login?callbackUrl=/dashboard")`; role not OWNER → `redirect("/")`.
- `apiUser()`: the session user or null (no redirect), for API routes.

### 8.5 `src/lib/auth.ts`

- At import time in production without `NEXTAUTH_SECRET`: `throw new Error("NEXTAUTH_SECRET must be set in production")`.
- `DUMMY_HASH = bcrypt.hashSync("not-a-real-password-0", 12)`: compared against when the email does not exist, with the same cost (12) as real hashes so response time does not reveal registered emails.
- `RECHECK_MS = 60_000`.
- `verifyCredentials(emailRaw, passwordRaw, ip)`: email = lower-cased, trimmed, max 254 chars; password max 200 chars; empty → null. Rate limits `login:ip:{ip}` (30 per 15 min) and `login:email:{email}` (8 per 15 min); either exceeded → `throw new Error("TooManyAttempts")`. Always runs `bcrypt.compare` (against the dummy hash when the user does not exist). Returns `{ id, name, email, image, role }` or null.
- Providers: `CredentialsProvider({ name: "Email", credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } }, authorize })` where authorize passes `clientIp(req.headers)`. `GoogleProvider` only when `googleEnabled = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET)` (exported; the login and register pages use it to show the Google button).
- `authOptions`: `secret: NEXTAUTH_SECRET`, `session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 }` (14 days), `pages: { signIn: "/login", error: "/login" }`.
- `signIn` callback (Google only): refuse unless `user.email` exists and `profile.email_verified === true` (a missing flag is refused → NextAuth redirects with `?error=AccessDenied`); if the existing user with that email is OWNER, return `"/login?error=OwnerPasswordOnly"`; otherwise upsert by email: update only `image`, create a CUSTOMER with `name = (user.name || local part of email).slice(0, 80)` and `image`.
- `jwt` callback: on sign-in (`user.email` present) load the DB user by lower-cased email; missing → token with `id` and `role` undefined; else set `id`, `role`, `name`, `sv` (sessionVersion), `checkedAt = now`. On later calls, if `token.id` and more than 60 s since `checkedAt`: re-read `{ role, name, sessionVersion }`; user missing or `sessionVersion !== token.sv ?? 0` → clear `id` and `role` (session revoked); else refresh role, name, `checkedAt`.
- `session` callback: no `token.id` → session with `user: undefined`; else set `session.user.id`, `role` (default CUSTOMER) and `name`.
- `redirect` callback: relative URLs starting with "/" but not "//" → `${baseUrl}${url}`; absolute URLs with the same origin as `baseUrl` → url; anything else → `baseUrl`.
- Session cookies use NextAuth defaults: HttpOnly, SameSite=Lax, Secure on https (`__Secure-` prefix), name contains `session-token`.

### 8.6 `src/lib/security.ts`

- `rateLimit(key, limit, windowMs, now = Date.now())` → `{ ok, remaining, retryAfterSec }`: in-memory fixed window per key (`Map<string, { count, resetAt }>`); when the window has expired a new one starts; every call increments `count`; `ok = count <= limit`; `retryAfterSec = max(1, ceil((resetAt - now) / 1000))`. Every 60 s at most, expired buckets are swept. Single instance only (use Redis/Upstash behind the same interface when scaling out). `resetRateLimits()` clears it (tests).
- `LIMITS` (limit per window): `loginPerIp` 30 / 15 min, `loginPerEmail` 8 / 15 min, `register` 5 / 60 min, `forgotPerIp` 5 / 60 min, `forgotPerEmail` 3 / 60 min (silent), `resetPassword` 10 / 60 min, `contact` 5 / 60 min, `createBooking` 15 / 10 min (per user), `createBookingPerIp` 40 / 10 min (per IP across all accounts, so throwaway accounts cannot hold every slot), `cancelBooking` 10 / 60 min, `verifyPayment` 30 / 10 min, `slots` 120 / 1 min (per IP), `profile` 10 / 15 min. Other limits are inline: photo uploads 20 / 10 min per owner, uploaded photo downloads (cache misses) 120 / min per IP, live streams 60 / min per IP.
- `clientIp(headers, trustedProxies = Number(TRUSTED_PROXY_COUNT || 0))`: accepts `Headers` or a plain object (array values joined with ","); splits `x-forwarded-for` on ",", trims, drops empties; if any hops, returns `hops[max(0, length - 1 - max(0, trustedProxies))]` (read from the right; the left-most entry is client-controlled and never trusted); else `x-real-ip` trimmed; else "unknown". Undefined headers → "unknown".
- `safeRedirectPath(input, fallback = "/")`: returns the fallback for non-strings/empty; trims and `decodeURIComponent` (decode error → fallback); must start with "/" and not with "//" or "/\", and must not contain "\"; no control characters (`\u0000-\u001f`, `\u007f`); parsed against `http://local.invalid` the origin must stay the same; returns `pathname + search + hash`. Blocks `https://evil.com`, `//evil.com`, `/\evil.com`, `\\evil.com`, `javascript:alert(1)`, `%2F%2Fevil.com`, `/%5Cevil.com`, `http:/evil.com`, ` //evil.com`, `/foo\u0000bar`.
- `escapeHtml(value)`: `String(value ?? "")` with `&` → `&amp;`, `<` → `&lt;`, `>` → `&gt;`, `"` → `&quot;`, `'` → `&#39;`.
- `isSameOriginRequest(method, headers, requestUrl)`: GET/HEAD/OPTIONS → true. Host = `x-forwarded-host` or `host` or the URL's host. Source = Origin unless missing or the string "null", then Referer. No source → false. Returns `new URL(source).host === host` (parse error → false). Lookalikes like `app.test.evil.com` fail.
- `PASSWORD_RULES = { min: 8, maxBytes: 72, message: "Password must be 8+ characters and include a letter and a number" }`; `isStrongPassword(pw)`: length ≥ 8, UTF-8 bytes ≤ 72 (bcrypt limit), at least one `[A-Za-z]` and one digit.

### 8.7 `src/lib/validation.ts` (zod field builders)

- `emailField = z.string().trim().toLowerCase().max(254).email("Enter a valid email")`
- `nameField = z.string().trim().min(2, "Name is too short").max(80).regex(/^[^<>{}]*$/, "Name contains invalid characters")`
- `phoneField = z.string().trim().max(20).regex(/^[+\d\s()-]*$/, "Enter a valid phone number")`
- `passwordField = z.string().refine(isStrongPassword, PASSWORD_RULES.message)`

### 8.8 `src/lib/api.ts` (route helpers)

- `MAX_BODY_BYTES = 64 * 1024`.
- `ok(data = { ok: true }, status = 200)` → `NextResponse.json(data, { status })`. `fail(message, status = 400, headers?)` → `NextResponse.json({ error: message }, { status, headers })`.
- `readBodyCapped(req, maxBytes)`: if the declared `content-length` exceeds `maxBytes` → `BookingError("Request is too large", 413)`; no body → empty array; else reads the stream chunk by chunk and, as soon as the running total passes `maxBytes`, cancels the reader and throws the same 413. Chunked requests without Content-Length therefore cannot make the server buffer an unbounded body. Used by `parseBody` (64 KB), the Razorpay webhook (256 KB) and photo uploads (5 MB + 64 KB).
- `parseBody(req, schema)`: reads at most 64 KB, `JSON.parse` failure → `BookingError("Invalid request body")` (400); `schema.safeParse` failure → `BookingError(firstIssue.message || "Invalid input")` (400). zod objects strip unknown keys (no mass assignment).
- `RateLimitError extends BookingError` with message "Too many requests. Please wait a moment and try again." and status 429 plus `retryAfterSec`. `limitOrThrow(key, { limit, windowMs })` throws it.
- `ipOf(req)` = `clientIp(req.headers)`.
- `handle(fn)`: runs the handler and maps errors: `RateLimitError` → 429 with `Retry-After: {seconds}`; `BookingError` → its message and status; Prisma known errors `P2025` → 404 "Not found", `P2003` → 400 "Related record not found", `P2002` → 409 "This already exists"; anything else → logged (`console.error("[api] unexpected error", e)`) and 500 "Something went wrong. Please try again." (never stack traces, Prisma messages or internals).
- `ownerOrThrow()`: no user → 401 "Please log in"; not OWNER → 403 "Forbidden". `userOrThrow()`: no user → 401 "Please log in".

### 8.9 `src/lib/place-schema.ts`

- `placeSchema` (zod object; unknown keys stripped):
  - `name`: trimmed string, min 2 "Name is too short", max 100.
  - `category`: `z.enum(CATEGORIES, { message: "Choose a valid category" })`.
  - `description`: trimmed, min 10 "Description should be at least 10 characters", max 4000.
  - `address`: trimmed, max 300, optional, or "".
  - `prepNotes`: trimmed, max 600 "Keep preparation notes under 600 characters", optional, or "".
  - `imageUrl`: trimmed, max 500, regex `/^(https:\/\/[^\s"'<>]+|\/api\/uploads\/[a-f0-9]{32}\.(jpg|png|webp))$/i` (note the `i` flag) with message "Upload a photo or use an https:// image link", optional, or "".
  - `priceRupees`: `z.coerce.number().min(1, "Price must be at least ₹1").max(1000000)`.
  - `slotMinutes`: coerce, int, min 10 "Minimum slot is 10 minutes", max 720.
  - `capacity`: coerce, int, 1 to 500. `advanceDays`: coerce, int, 1 to 365.
  - `isActive`: boolean, default true.
- `scheduleSchema`: `{ days: array of exactly 7 { weekday int 0-6, isOff boolean, openTime HH:mm, closeTime HH:mm } }` where HH:mm is `/^([01]\d|2[0-3]):[0-5]\d$/` with message "Use HH:mm"; refined so every open day has `openTime < closeTime` (string comparison), message "Closing time must be after opening time".
- `blockedSchema`: `date` matches `/^\d{4}-\d{2}-\d{2}$/` ("Invalid date") and is a real calendar date (`new Date(d + "T00:00:00Z").toISOString()` starts with `d`; rejects 2027-02-29, 2026-13-01), message "Invalid date"; `reason` trimmed, max 200, optional.
- `DEFAULT_SCHEDULE`: 7 days, weekday 0 (Sunday) off, all 09:00-18:00. New places get it (Mon-Sat 09:00-18:00, Sunday off).

### 8.10 `src/lib/queries.ts`

All wrapped in React `cache()` so a route's `layout.tsx`, `page.tsx` and `generateMetadata` share one query per request:
- `getActivePlaceBySlug(slug)`: place with `schedules` ordered by weekday ascending and `blockedDates`; null unless `isActive`.
- `getBookingDetail(id)`: booking with `place`, `payment`, `ticket` (callers check access).
- `getPlaceForOwner(id)`: place with schedules and blocked dates (any state).

### 8.11 `src/lib/slots.ts` (slot engine)

- Types: `Slot = { startAt, endAt (ISO strings), label ("9:00 AM"), available, capacity, isPast }`, `NextAvailable = { date, startAt, label, dateLabel } | null`, `PlaceWithSchedule = Place & { schedules, blockedDates }`. `SEAT_HOLDING = ["PENDING", "CONFIRMED", "CANCEL_REQUESTED", "COMPLETED"]` (exported constant).
- `todayInTz()`: today's "YYYY-MM-DD" in the business timezone. `weekdayOf(date)` (0 = Sunday) and `addDaysToDateString(date, n)` use UTC calendar math (no DST bugs).
- `dateClosedReason(place, date)` (first match wins): date before today → "This date has passed"; after today + advanceDays → "Bookings open {advanceDays} days in advance"; blocked → the blocked date's reason or "Closed on this day"; no schedule or `isOff` → "Weekly off day"; else null.
- `generateSlotTimes(place, date)`: none on off days; from openTime to closeTime in steps of `slotMinutes`, only slots that end by closing time (`t + slotMinutes <= close`); times are `addMinutes(fromZonedTime(date + "T00:00:00", TZ), t)`.
- Internal `takenCounts(placeId, from, to, viewerId?)`: ONE `groupBy startAt` over bookings with a seat (`seat not null`) in `[from, to]` whose status is CONFIRMED, CANCEL_REQUESTED or COMPLETED, or PENDING with `holdExpiresAt > now` and (when a viewer is given) `customerId != viewerId`. So a viewer's own unexpired unpaid holds do not count against them (their own "Pay" never makes their slots look booked to them), while everyone else sees those seats as taken.
- `findNextAvailable(place, fromDate, viewerId?)`: from max(fromDate, today) to today + advanceDays, skipping closed dates, builds every future slot (start > now), counts taken seats for the whole range with one groupBy, returns the first slot with a free seat as `{ date, startAt (ISO), label ("h:mm a"), dateLabel ("EEE, d MMM", e.g. "Tue, 2 Dec") }` or null.
- `getSlotsForDate(place, date, viewerId?)` → `{ closed, slots, nextAvailable }`: closed date → `{ closed: reason, slots: [], nextAvailable: findNextAvailable(next day) }`; no generated slots → closed "No slots on this day" plus next available; else every slot with `available = max(0, capacity - taken)` and `isPast = startAt <= now`; `nextAvailable` is filled from the next day only when no slot of the day is bookable (not past and available > 0), else null.
- `isValidSlot(place, startAt)`: the date (business TZ) must be open (`dateClosedReason` null) and `startAt` must equal one of the generated slot starts; returns that `{ startAt, endAt }` or null.

### 8.12 `src/lib/booking.ts` (booking engine)

Constants and helpers:
- `REFUND_PENDING_NOTE = "Refund pending:"` (exported; marks bookings whose automatic refund failed).
- `class BookingError extends Error { status = 400 }` for user-facing errors.
- Unique violation = Prisma `P2002`. Transient = Prisma `P1008`, `P2028`, `P2034`, or a message matching `/database is locked|SQLITE_BUSY|Socket timeout/i`.
- `backoff(attempt)` sleeps `random × 25 × 2^min(attempt, 6) + 5` ms. `withRetry(fn, attempts = 8)` retries only transient errors.
- `expireStaleHolds()`: finds PENDING bookings with `holdExpiresAt < now`; if none, returns (read first, write only if needed); else (with retry) sets them EXPIRED with `seat = null` and publishes a live "released" event per place. Never throws: logs `console.warn("[booking] could not expire stale holds right now", message)`.
- `pickSeats(placeId, startAts, capacity)`: one read of used seats; returns the first free seat index per slot or null when full.
- `MAX_SLOTS_PER_ORDER = 10`, `MAX_ACTIVE_HOLDS_PER_CUSTOMER = 20`.

`createHoldAndOrder(placeId, startAtIsos, customerId)`:
1. Load the place with schedules and blocked dates; missing or inactive → 404 "This place is not available".
2. De-duplicate the ISO strings; none → 400 "Select at least one slot"; more than 10 → 400 "You can book up to 10 slots at a time".
3. For each: unparseable → "Invalid slot"; not a real slot of an open date → "One of the selected slots is not bookable"; already started → "The {h:mm a} slot has already started". Sort by start time.
4. `expireStaleHolds()`. Release this customer's own PENDING holds on this place (EXPIRED, seat null) because they are re-picking.
5. Count the customer's PENDING holds with `holdExpiresAt > now` across all places; if that + requested > 20 → 429 "You have too many unpaid slots on hold. Complete or wait for those payments first."
6. Optimistic allocation, up to 12 attempts: `pickSeats`; any slot full → 409 "Sorry, the {d MMM} {h:mm a} slot just got fully booked". Otherwise create all bookings in **one batch transaction** (`prisma.$transaction([...creates])`, all-or-nothing) with a new `bookingCode()`, the seat, `amountPaise = place.pricePaise` (price always from the server), status PENDING, `holdExpiresAt = now + HOLD_MINUTES`. On P2002 or a transient error, back off and retry. Never succeeded → 409 "This slot is in high demand right now. Please try again."
7. Create ONE Razorpay order: `{ amount: total, currency: "INR", receipt: first booking code, notes: { bookings: codes joined with ",", place: place name } }`, then a Payment `{ customerId, razorpayOrderId, amountPaise: total, bookings: connect all }`. Publish "held" for the place and dates. Return `{ bookings, payment, orderId, place, total }`.
8. If the order or payment creation fails: set the bookings EXPIRED with seat null, publish "released", rethrow a `BookingError` as is, otherwise log `console.error("[booking] could not create Razorpay order", e)` and throw 502 "Payment service is unavailable right now. Please try again in a few minutes." (never leak gateway details).

`confirmPaidOrder(orderId, paymentId, signature?)` (idempotent; used by verify and the webhook):
1. Find the payment by order id with bookings; none → 404 "Unknown order".
2. Atomically claim it: `updateMany where { id, status in [CREATED, FAILED] }` → PAID with `razorpayPaymentId`, `razorpaySignature` (undefined from the webhook), `paidAt = now`. Nothing claimed → already processed, return.
3. Each booking: PENDING with a seat → CONFIRMED, `holdExpiresAt = null`. Otherwise (hold expired, seat released) try up to 8 times to re-allocate: `pickSeats`, full → give up; update with seat, CONFIRMED; retry on P2002/transient. Collect bookings that could not get a seat.
4. Unavailable bookings: refund their total in full via `razorpay().payments.refund(paymentId, { amount, notes: { reason: "Slot no longer available" } })`. On success: payment `refundedPaise += amount`, `razorpayRefundId`, status REFUNDED if `amount >= payment.amountPaise` else PARTIALLY_REFUNDED; bookings CANCELLED, seat null, note "Auto-refunded: slot was taken after the hold expired". If the refund call fails (the payment is already PAID, so no webhook retry would come back here): log `console.error("[refund] automatic refund of {amount} paise failed for payment {paymentId}", message)`, leave the payment as PAID, and still mark those bookings CANCELLED, seat null, with the note "Refund pending: this slot was taken after the payment hold expired and the automatic refund of {formatINR(amount)} did not go through. It will be refunded manually." The owner Overview lists them (14.2).
5. Send one confirmation email (`bookingConfirmedEmail`) with all CONFIRMED slots (sorted by start), the place's address, slot length and preparation notes, `totalPaidPaise = amountPaise - refundedPaise`, `bookingsUrl = {APP_URL}/account/bookings`. Nothing confirmed → no email.
6. Publish per place: "booked" (if any confirmed) or "released", with owner-only detail `{ placeName, customerName, count (confirmed), firstSlot ("EEE d MMM, h:mm a" or null), amountPaise (sum of confirmed) }`.

`refundPercentFor(startAt, now = new Date())`: minutes left > 60 → 70, else 50 (61 min → 70, 60 min → 50, 1 min → 50).

`raiseCancellationTicket(bookingId, customerId, reason)`: booking missing or not the customer's → 404 "Booking not found"; status not CONFIRMED → "Only confirmed bookings can be cancelled"; started (`startAt <= now`) → "This appointment has already started"; no `payment.paidAt` → "No payment found for this booking". `refundPaise = round(amountPaise × percent / 100)`. One transaction: create the ticket (reason sliced to 1000) and set the booking CANCEL_REQUESTED. Publish owner event `{ kind: "ticket", detail: { code } }`. Returns the ticket.

`approveTicket(ticketId, ownerNote?)`: ticket missing → 404 "Ticket not found"; not OPEN → "Ticket already resolved"; no `payment.razorpayPaymentId` → "Payment reference missing". Claim atomically: `updateMany where { id, status: OPEN }` → APPROVED with `ownerNote`, `resolvedAt` (count 0 → "Ticket already resolved"), so double clicks cannot refund twice. Call `razorpay().payments.refund(razorpayPaymentId, { amount: refundPaise, notes: { ticketId, booking: code } })`. If it fails: put the ticket back to OPEN with `resolvedAt: null`, log `console.error("[refund] Razorpay refund failed", e)` and throw 502 "Refund failed: {Razorpay error.description}" or, without a description, exactly "Refund failed. Check the Razorpay keys and the payment, then try again.". On success, one transaction: payment `refundedPaise += refundPaise`, `razorpayRefundId`, status REFUNDED if `refundedPaise + refundPaise >= amountPaise` else PARTIALLY_REFUNDED; booking CANCELLED with seat null. Publish place "cancelled" and owner "ticket-resolved". Email `cancellationApprovedEmail` (owner note escaped).

`rejectTicket(ticketId, ownerNote?)`: same not found / already resolved checks; one transaction: ticket REJECTED with note and `resolvedAt`, booking back to CONFIRMED. Publish owner "ticket-resolved". Email `cancellationDeclinedEmail` with `bookingUrl = {APP_URL}/account/bookings`.

`displayStatus(b)`: CONFIRMED with `endAt < now` → "COMPLETED", else the status.

### 8.13 `src/lib/razorpay.ts`

- `razorpay()`: lazy SDK instance; without `RAZORPAY_KEY_ID` or `RAZORPAY_KEY_SECRET` throws "Razorpay keys are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env".
- `verifyCheckoutSignature(orderId, paymentId, signature)`: HMAC-SHA256 hex of `"{orderId}|{paymentId}"` with `RAZORPAY_KEY_SECRET`, compared with `crypto.timingSafeEqual` after a length check. **Fails closed**: returns false when the secret is not set (an HMAC with an empty key could be computed by anyone).
- `verifyWebhookSignature(rawBody, signature)`: HMAC-SHA256 hex of the exact raw body with `RAZORPAY_WEBHOOK_SECRET`; false when the secret is not configured.
- Keys: `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` are enough for local test payments. `RAZORPAY_WEBHOOK_SECRET` is only needed once the site is reachable from the internet (or a tunnel) and the webhook is configured. Use `rzp_test_` keys until going live. Razorpay dashboard: enable payment auto-capture (Settings > Payment capture); webhook URL `https://YOUR_DOMAIN/api/payments/webhook` with events `payment.captured` and `payment.failed`.

### 8.14 `src/lib/live.ts` (event bus)

Node `EventEmitter` stored on `globalThis.__slotlyLiveBus` (all route bundles of the process share it), `setMaxListeners(0)`. Types:
```ts
type LiveEvent =
  | { scope: "place"; placeId: string; dates: string[]; kind: "held" | "released" | "booked" | "cancelled" | "place-updated"; detail?: Record<string, unknown> }
  | { scope: "owner"; kind: "ticket" | "ticket-resolved" | "message"; detail?: Record<string, unknown> };
```
`dates` are business-timezone "YYYY-MM-DD" strings; empty means "could affect any date". `detail` is owner-only. Exports `publish(event)` (never throws; logs "[live] publish failed"), `subscribe(listener) => unsubscribe`, `subscriberCount()`, `datesOf(starts)` (unique dates), `publishPlace(placeId, starts, kind, detail?)`. Single instance only; use Redis pub/sub for several instances.

### 8.15 `src/lib/mail.ts` (email outbox)

- Constants: `MAX_ATTEMPTS = 5` (exported); retry delays after failure N: 1 min, 5 min, 30 min, 2 h (`[60_000, 300_000, 1_800_000, 7_200_000]`, the last repeats); `LOCK_MS = 5 min`; `BATCH = 20`; `SENT_RETENTION_DAYS = 30`.
- Transport: `nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT || 587), secure: port === 465, requireTLS: port !== 465, auth: { user: SMTP_USER, pass: SMTP_PASSWORD } })`, only when `SMTP_HOST` and `SMTP_USER` are set; created lazily. `__setTransport(t)` replaces it (tests; `null` simulates "not configured", `undefined` resets).
- `sendMail(to, email: RenderedEmail)`: only inserts an `EmailOutbox` row `{ to, subject: subject.slice(0, 300), title: preheader.slice(0, 300), body: html, text }` (status PENDING) and calls `kickOutbox()`. Insert errors are logged (`[mail] could not queue email`) and swallowed: a booking or refund never fails because of email.
- `kickOutbox()`: schedules `processOutbox()` with Next.js `after()` (runs after the response is sent); outside a request (`after` throws) it uses `setTimeout(run, 0)`.
- `processOutbox(limit = 20)` → `{ sent, failed }`: one run at a time per process (concurrent callers share the running promise). Selects due rows: PENDING with `nextAttemptAt <= now`, or SENDING with `lockedUntil < now` (a crashed sender), oldest first, up to `limit`. For each, **claims** it with a conditional `updateMany` (still due) → SENDING, `lockedUntil = now + 5 min`, `attempts + 1`; count 0 → skip (another sender has it). Delivers; on success: SENT, `sentAt`, `lockedUntil: null`, `lastError: null`, and **clears `body` and `text`** (no reset links or personal data kept). On failure: FAILED if `attempts >= 5` or the error has `permanent: true`, else PENDING with `nextAttemptAt = now + delay[attempts - 1]`; `lockedUntil: null`; `lastError` = first 300 characters of the message; logs `[mail] "{subject}" to {to} failed (attempt n/5), giving up|, will retry`.
- `deliver()`: with a transport, `sendMail({ from: MAIL_FROM || siteConfig.email, to, subject, html, text? })` (the stored HTML is sent as is; text only when non-empty). Without a transport: in production throw a permanent error "Email is not configured (set the SMTP_* values in .env)" (never print bodies in production logs); in development log `[mail:dev] To: ... Subject: ...` followed by the plain text (or the HTML with tags stripped) and count it as sent.
- `retryFailedEmails()`: all FAILED → PENDING, `attempts: 0`, `nextAttemptAt: now`, `lastError: null`; kicks delivery if any; returns the count.
- `pruneSentEmails()`: deletes SENT rows with `sentAt` older than 30 days.
- `startOutboxSweeper(intervalMs = 30_000)`: guarded by `globalThis.__slotlyOutboxSweeper`; first run 5 s after boot (sends anything left from before a restart), then every 30 s; every 120th tick (about once an hour) also prunes; the interval is `unref()`'d. Started from `src/instrumentation.ts`.
- Provider: **Mailjet** SMTP (free plan 6,000 emails/month, 200/day): host `in-v3.mailjet.com`, port 587, API key as `SMTP_USER`, Secret key as `SMTP_PASSWORD`, `MAIL_FROM` a sender address or domain validated in Mailjet (e.g. `Slotly <bookings@yourdomain.com>`).

### 8.16 `src/lib/email-templates.ts` (exact email copy)

Every function returns `RenderedEmail = { subject, preheader, html, text }`. Every value that can come from users or the database is escaped with `escapeHtml` in the HTML. No emojis, no em dashes. Dates and times use `fmtDate` / `fmtTime` (business timezone). The exact source (with every inline style) is in Appendix A; the copy is:

Layout (`layout({ preheader, label, title, content })`), email-client safe (tables, inline styles, max width 600px):
- `<!doctype html>`, `<html lang="en">`, meta charset utf-8, viewport, `<meta name="color-scheme" content="light only">`, `<title>{title}</title>`.
- Hidden preheader div containing the preheader followed by `&#8199;&#65279;&#847;&#8199;&#65279;&#847;`.
- Header row above the card: "{app name}" followed by an accent "." on the left; the uppercase label on the right ("Booking confirmed", "Cancellation" or "Account").
- Card: h1 = title, then the content.
- Footer below the card, four lines:
  1. "Need help? Reply to this email or contact {business email as mailto link} · {phone}"
  2. "{business address}"
  3. Links "Refund policy · Terms · Privacy" to `{APP_URL}/legal/refund`, `/legal/terms`, `/legal/privacy` (trailing slash of the URL removed)
  4. "You are receiving this because of a booking or account action on {app name}."
- Colours: page `#faf9f6`, card `#ffffff`, ink `#1a1a1a`, muted `#5c5a55`, border `#e5e2dc`, soft `#f2f0eb`, accent `#bf532d`; fonts Georgia (headings) and `Manrope,'Segoe UI',Helvetica,Arial,sans-serif` (text).
- Building blocks: paragraph `p()`, small muted text `small()`, details table (label column 38%), button (accent background, white text), callout (soft background, 3px accent left border, bold title line, muted body).
- Plain-text footer appended to every text version: `\n\n--\nNeed help? Reply to this email or contact {email} · {phone}\n{address}\nRefund policy: {APP_URL}/legal/refund`.

`bookingConfirmedEmail({ customerName, placeName, address, slotMinutes, prepNotes, slots: { code, startAt, endAt, amountPaise }[], totalPaidPaise, bookingsUrl })`:
- Subject: one slot "Booking confirmed: {place}, {EEE d MMM} at {h:mm a}"; several "Booking confirmed: {place} ({N} slots)".
- Preheader: one slot "{EEE, d MMM yyyy} · {start} - {end} at {place}. Paid {amount}."; several "{N} slots at {place}, starting {EEE d MMM} at {start}. Paid {amount}."
- Label "Booking confirmed"; title "Your booking is confirmed" / "Your bookings are confirmed".
- HTML content: "Hi {name}," / "Your payment was received and your booking is confirmed. Here are the details:" (or "bookings are"); details table. One slot: Booking ID, Place, Date ("EEEE, d MMMM yyyy"), Time ("{start} - {end} ({N} min)"), Address (only if set), Amount paid. Several: Place, Address (if set), Slots (one line per slot "{EEE d MMM yyyy} · {start} - {end} ({code})" with the code muted, joined by `<br>`), Duration ("{N} min each"), Amount paid. Then a "Before you come" callout with the preparation notes (if set), the "View my bookings" button (bookingsUrl), and small text "Need to cancel? Raise a cancellation from <em>My bookings</em> before your slot starts. Once approved, you get 70% back if you cancel more than 1 hour before, or 50% within the last hour." (percentages from `REFUND_POLICY`).
- Text version lines: "Hi {name},", "", "Your payment was received and your booking is confirmed." (or "bookings are"), "", "Place: {place}", "Address: {address}" (if set), one line per slot "When: {EEEE, d MMMM yyyy}, {start} - {end} (Booking ID {code})" (prefix "Slot:" instead of "When:" when several), "Duration: {N} min" (+ " each" when several), "Amount paid: {amount}", then (if notes) "" and "Before you come: {notes}", "", "View my bookings: {url}", "", "Need to cancel? Raise a cancellation from My bookings before your slot starts. Once approved, you get 70% back if you cancel more than 1 hour before, or 50% within the last hour." + footer.

`cancellationApprovedEmail({ customerName, code, placeName, startAt, endAt, amountPaise, refundPaise, refundPercent, ownerNote? })`:
- Subject "Cancellation approved: refund of {refund} ({code})"; preheader "Your booking at {place} is cancelled. {refund} is on its way back to you."; label "Cancellation"; title "Your cancellation is approved".
- HTML: "Hi {name},", "Your cancellation has been approved and your refund has been started.", table: Booking ID, Place, Was booked for ("{EEE d MMM yyyy} · {start} - {end}"), Amount paid, Refund ("{refund} ({percent}%)" with the percent muted), Refunded to "Your original payment method", Expected in "5-7 working days"; "Note from us" callout with the owner note (if any); small "The refund can take a few days to show on your statement, depending on your bank."
- Text: "Hi {name},", "", "Your cancellation has been approved and your refund has been started.", "", "Booking ID: {code}", "Place: {place}", "Was booked for: {EEE d MMM yyyy}, {start} - {end}", "Amount paid: {amount}", "Refund: {refund} ({percent}%) to your original payment method, usually within 5-7 working days.", then (if note) "" and "Note from us: {note}" + footer.

`cancellationDeclinedEmail({ customerName, code, placeName, startAt, endAt, ownerNote?, bookingUrl })`:
- Subject "Your booking {code} is still confirmed"; preheader "Your cancellation request was declined. Your booking at {place} remains confirmed."; label "Cancellation"; title "Your booking is still confirmed".
- HTML: "Hi {name},", "We reviewed your cancellation request and could not approve it this time. Your booking remains confirmed:", table: Booking ID, Place, Date ("EEEE, d MMMM yyyy"), Time ("{start} - {end}"), Status "Confirmed"; "Reason" callout with the owner note (if any); "View booking" button; small "If you have questions about this decision, just reply to this email."
- Text: "Hi {name},", "", "We reviewed your cancellation request and could not approve it this time. Your booking remains confirmed.", "", "Booking ID: {code}", "Place: {place}", "When: {EEEE, d MMMM yyyy}, {start} - {end}", then (if note) "" and "Reason: {note}", "", "View booking: {url}" + footer.

`passwordResetEmail({ name, link, minutes })` (the forgot-password route passes `minutes: 30`):
- Subject "Reset your {app name} password"; preheader "Use this link within {minutes} minutes to choose a new password."; label "Account"; title "Reset your password".
- HTML: "Hi {name},", "We received a request to reset the password for your account. Click the button below to choose a new one.", "Reset password" button, small "This link works once and expires in {minutes} minutes. If the button does not work, copy this address into your browser:" + `<br>` + the link as an anchor (word-break: break-all), small "Didn't ask for this? You can ignore this email. Your password stays the same."
- Text: "Hi {name},", "", "We received a request to reset the password for your account.", "Choose a new password here (works once, expires in {minutes} minutes):", "{link}", "", "Didn't ask for this? You can ignore this email. Your password stays the same." + footer.

### 8.17 `src/lib/uploads.ts` (place photos on Backblaze B2)

- `MAX_UPLOAD_BYTES = 5 * 1024 * 1024`; `UPLOAD_NAME = /^[a-f0-9]{32}\.(jpg|png|webp)$/` (exact random names only, no paths, no upper case); URL prefix `/api/uploads/`; bucket key prefix `places/`; types jpg → image/jpeg, png → image/png, webp → image/webp.
- `sniffImage(buf)`: real type from the first bytes, never the file name or the browser's MIME type: JPEG `FF D8 FF`; PNG `89 50 4E 47 0D 0A 1A 0A`; WebP "RIFF" at 0-3 and "WEBP" at 8-11; else null (SVG, GIF, PHP, scripts, empty are rejected).
- B2 client (lazy, `__setB2(v)` for tests; `null` = not configured): requires `B2_ENDPOINT`, `B2_KEY_ID`, `B2_APPLICATION_KEY`, `B2_BUCKET`. Endpoint gets `https://` when it does not start with "http". Region = `B2_REGION`, else parsed from `s3.<region>.backblazeb2.com`, else "us-west-004". `new S3Client({ endpoint, region, credentials: { accessKeyId: B2_KEY_ID, secretAccessKey: B2_APPLICATION_KEY }, requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED" })`.
- `saveImage(buf)`: unknown type → "Only JPEG, PNG or WebP images are allowed"; over 5 MB → "Image must be 5 MB or smaller"; name = 16 random bytes hex + "." + ext; no B2 → logs "[uploads] photo storage is not configured (set the B2_* values in .env)" and throws "Photo storage is not configured. Please try again later."; else `PutObject { Bucket, Key: "places/" + name, Body, ContentType, CacheControl: "public, max-age=31536000, immutable" }`; returns `{ name, url: "/api/uploads/" + name }`.
- In-memory LRU cache (on `globalThis.__slotlyImgCache` / `__slotlyImgCacheBytes`): total up to 64 MB; photos over 8 MB (64 MB / 8) are not cached; least recently used dropped first. `cachedImage(name)` returns a hit and marks it recently used. Names are random and never reused, so cached copies never go stale.
- `readImage(name)`: invalid name → null; cache hit → it; no B2 → null; `GetObject`; missing body → null; caches and returns `{ data, type }`; errors → null, logging "[uploads] B2 read failed" with the error name only for non-404 errors.
- `uploadNameFromUrl(url)`: the name only for `/api/uploads/<valid name>` URLs, never for external https links.
- `deleteImage(name)`: invalid → return; evicts from the cache; no B2 → throws "Photo storage is not configured"; `ListObjectVersions` with the key as prefix and deletes every version and delete marker of that exact key by `VersionId` (B2 keeps old versions by default, so a plain delete would only hide the file).
- `deleteImageIfUnused(url)`: no upload name → false; if another place still has the same `imageUrl` → false; else `deleteImage`; never throws (logs "[uploads] could not delete photo") so a storage problem never fails the owner's action. Returns true when deleted.
- The bucket is **private**; photos are streamed through `/api/uploads/[name]`. B2 setup: create a private bucket, note its endpoint (e.g. `s3.us-west-004.backblazeb2.com`), create an application key restricted to that bucket with read, write and delete access, copy keyID and applicationKey (shown once).

## 9. Middleware, instrumentation and type augmentation

### 9.1 `src/middleware.ts`

- Matcher: `["/dashboard/:path*", "/account/:path*", "/api/:path*"]`.
- `/api/*`: except paths starting with `/api/payments/webhook` or `/api/auth/` (they receive legitimate cross-site POSTs and have their own verification), a request that fails `isSameOriginRequest(method, headers, url)` gets `403 { "error": "Cross-site request blocked" }`. Otherwise `NextResponse.next()` (API routes do their own auth).
- Pages: `withAuth` with `pages: { signIn: "/login" }`, `secret: NEXTAUTH_SECRET`, `callbacks.authorized: ({ token }) => Boolean(token?.id)` (a token without an id was revoked). Inside, `/dashboard*` with a role other than OWNER redirects to `/`. Anonymous visitors to `/account/*` or `/dashboard/*` are redirected to `/login?callbackUrl=...`.

### 9.2 `src/instrumentation.ts`

`register()`: when `process.env.NEXT_RUNTIME === "nodejs"`, dynamically imports `./lib/mail` and calls `startOutboxSweeper()` (not in the edge middleware runtime).

### 9.3 `src/types/next-auth.d.ts`

Augments `next-auth` `Session.user` to `{ id: string; name: string; email: string; image?: string | null; role: Role }`, `User.role?: Role`, and `next-auth/jwt` `JWT` with `id?`, `role?`, `sv?` (sessionVersion at login) and `checkedAt?` (ms of the last DB re-check).

## 10. API routes

All JSON. Every route except NextAuth, `/api/live`, `/api/cron/outbox`, `/api/payments/webhook` and `/api/uploads/[name]` is wrapped in `handle()` (8.8), so error bodies are `{ "error": "message" }` with the statuses below, rate limits answer 429 "Too many requests. Please wait a moment and try again." with `Retry-After`, invalid JSON answers 400 "Invalid request body", bodies over 64 KB answer 413 "Request is too large", and validation failures answer 400 with the first zod message. All non-GET API requests must pass the middleware's same-origin check (403 "Cross-site request blocked") except the webhook and `/api/auth/*`. API responses carry `Cache-Control: no-store` (except photos). Next 15 route `params` are Promises (`await params`). Exact source of every route is in Appendix B.

### 10.1 Overview table

| Method and path | Auth | Rate limit (key) | Success |
|---|---|---|---|
| GET/POST `/api/auth/[...nextauth]` | - | login limits inside `verifyCredentials` | NextAuth handler |
| POST `/api/register` | public | 5/h per IP (`register:{ip}`) | 201 `{ ok: true }` |
| POST `/api/forgot-password` | public | 5/h per IP (`forgot:ip:{ip}`) + silent 3/h per email | 200 `{ ok: true }` always |
| POST `/api/reset-password` | public | 10/h per IP (`reset:{ip}`) | 200 `{ ok: true }` |
| POST `/api/contact` | public | 5/h per IP (`contact:{ip}`) | 201 `{ ok: true }` |
| GET `/api/places/[id]/slots?date=YYYY-MM-DD` | public (viewer-aware) | 120/min per IP (`slots:{ip}`) | `{ closed, slots, nextAvailable }` |
| GET `/api/uploads/[name]` | public | cache misses 120/min per IP (`img:{ip}`) | image bytes |
| GET `/api/live?place=<id>` / `?owner=1` | public / owner | 60/min per IP (`live:{ip}`), 6 open streams per IP, 2,000 total | SSE stream |
| POST `/api/bookings` | customer | 15/10 min per user (`booking:{id}`) + 40/10 min per IP (`booking:ip:{ip}`) | order details |
| POST `/api/bookings/[id]/cancel` | customer | 10/h per user (`cancel:{id}`) | `{ ticketId, refundPercent, refundPaise }` |
| POST `/api/payments/verify` | customer | 30/10 min per user (`verify:{id}`) | `{ paymentId }` |
| PATCH `/api/profile` | logged in | 10/15 min per user (`profile:{id}`) | `{ passwordChanged }` |
| POST `/api/payments/webhook` | Razorpay signature | - | `{ ok: true }` |
| POST `/api/owner/places` | owner | - | 201 `{ id }` |
| PATCH / DELETE `/api/owner/places/[id]` | owner | - | `{ ok: true }` |
| PUT `/api/owner/places/[id]/schedule` | owner | - | `{ ok: true }` |
| POST / DELETE `/api/owner/places/[id]/blocked` | owner | - | 201 row / `{ ok: true }` |
| POST `/api/owner/uploads` | owner | 20/10 min per owner (`upload:{id}`) | 201 `{ name, url }` |
| POST `/api/owner/tickets/[id]` | owner | - | `{ ok: true }` |
| PATCH / DELETE `/api/owner/messages/[id]` | owner | - | `{ ok: true }` |
| POST `/api/owner/bookings/[id]/refunded` | owner | - | `{ ok: true }` |
| POST `/api/owner/emails/retry` | owner | - | `{ requeued }` |
| GET `/api/cron/outbox` | `Authorization: Bearer <CRON_SECRET>` | - | `{ sent, failed }` |

Owner endpoints: anonymous → 401 "Please log in", customers → 403 "Forbidden". Customer endpoints: anonymous → 401 "Please log in".

### 10.2 Public endpoints

**`/api/auth/[...nextauth]`**: `NextAuth(authOptions)` exported as GET and POST.

**POST `/api/register`** body `{ name: nameField, email: emailField, phone?: phoneField, password: passwordField }`. Limit first. Existing email → 409 "An account with this email already exists". Creates `{ name, email (normalised), phone || null, passwordHash: bcrypt(password, 12), role: "CUSTOMER" }`; any `role` in the body is ignored (stripped). 201 `{ ok: true }`.

**POST `/api/forgot-password`** body `{ email: emailField }`. IP limit (429 visible). The per-email limit (`forgot:email:{email}`, 3/h) is silent: when exceeded the user lookup is skipped. If the user exists: one transaction deletes their unused tokens (only the newest link works) and creates `{ userId, tokenHash: sha256hex(token), expiresAt: now + 30 min }` where `token = randomBytes(32).toString("hex")` (`RESET_MINUTES = 30`); then emails `passwordResetEmail({ name, link: "{APP_URL}/reset-password?token={token}", minutes: 30 })`. Always responds 200 `{ ok: true }` (no account enumeration).

**POST `/api/reset-password`** body `{ token: regex /^[a-f0-9]{64}$/ with message "This reset link is invalid or has expired", password: passwordField }`. Limit. Looks up by `sha256(token)`; missing, used or expired → 400 "This reset link is invalid or has expired". Claims atomically (`updateMany where { id, usedAt: null }` → `usedAt = now`; count 0 → same 400). One transaction: new bcrypt(12) hash and `sessionVersion + 1` (signs out every session), and delete the user's other tokens. 200 `{ ok: true }`.

**POST `/api/contact`** body `{ name: nameField, email: emailField, subject: trimmed 3 ("Subject is too short") to 150, message: trimmed 10 ("Message is too short") to 3000, website?: max 200 }`. Limit first. If the honeypot `website` is non-empty → 201 `{ ok: true }` without saving (pretend success for bots). Else creates the ContactMessage, publishes owner event `{ kind: "message" }`, 201 `{ ok: true }`.

**GET `/api/places/[id]/slots?date=YYYY-MM-DD`** (`dynamic = "force-dynamic"`). Limit. `date` not matching `/^\d{4}-\d{2}-\d{2}$/` → 400 "Invalid date". Place missing or inactive → 404 "Not found". Passes the logged-in viewer id (`apiUser()?.id`) to `getSlotsForDate` (viewer-aware counts). Returns `{ closed: string | null, slots: Slot[], nextAvailable }`.

**GET `/api/uploads/[name]`**: name not matching `UPLOAD_NAME` → 404 `{ error: "Not found" }`. Cache hit → served. Cache miss: rate limit `img:{ip}` 120/min → 429 `{ error: "Too many requests" }` with `Retry-After: 60`; `readImage` null → 404. Response headers: `Content-Type` (from the extension), `Cache-Control: public, max-age=31536000, immutable`, `Content-Security-Policy: default-src 'none'; sandbox` (plus `nosniff`, CORP and HSTS from next.config).

### 10.3 Customer endpoints

**POST `/api/bookings`** body `{ placeId: string 1-40, startAts: array (1, message "Select at least one slot") to (10, message "You can book up to 10 slots at a time") of string 1-40, notes?: string max 500 }`. Order of checks: logged in (401), owner → 403 "Owner accounts cannot book. Use a customer account.", per-user limit, per-IP limit, body, `createHoldAndOrder`. If notes are given, they are saved on all created bookings. Response 200:
```json
{ "paymentId": "...", "bookingCodes": ["BK-..."], "orderId": "order_...", "amount": 80000, "currency": "INR",
  "keyId": "NEXT_PUBLIC_RAZORPAY_KEY_ID or RAZORPAY_KEY_ID", "placeName": "...", "holdMinutes": 10,
  "prefill": { "name": "...", "email": "...", "contact": "phone or undefined" } }
```
Never returns the key secret.

**POST `/api/bookings/[id]/cancel`** body `{ reason: trimmed, min 5 "Please tell us a little more (min 5 characters)", max 1000 }`. Limit, then `raiseCancellationTicket(id, user.id, reason)` (errors in 8.12). Response `{ ticketId, refundPercent, refundPaise }`.

**POST `/api/payments/verify`** body `{ razorpay_order_id: 1-64, razorpay_payment_id: 1-64, razorpay_signature: /^[a-f0-9]{64}$/ with message "Payment signature verification failed" }`. Limit. Bad signature → 400 "Payment signature verification failed". The payment for the order must exist and belong to the caller, else 404 "Order not found" (IDOR protection). `confirmPaidOrder(orderId, paymentId, signature)`. Response `{ paymentId: <our Payment id> }`.

**PATCH `/api/profile`** body `{ name: nameField, phone?: phoneField, currentPassword?: max 200, newPassword?: passwordField or "" }`. Limit. If `newPassword` is non-empty: when the user has a password hash, `currentPassword` must match, else 400 "Current password is incorrect"; then bcrypt(12) and `sessionVersion + 1` (signs out other sessions). Updates `name` and `phone || null`. Email and role can never change here (not in the schema). Response `{ passwordChanged: boolean }`.

### 10.4 Razorpay webhook

**POST `/api/payments/webhook`** (no `handle`, no CSRF check):
1. Reads the raw body with `readBodyCapped(req, 256 KB)`; too large → 413 `{ error: "Too large" }`.
2. `verifyWebhookSignature(raw, x-razorpay-signature)` false → 400 `{ error: "Invalid signature" }`.
3. Parses JSON. `payment.captured` with `payload.payment.entity.order_id`: find the Payment by order id; if missing, or `Number(entity.amount) !== payment.amountPaise`, or `entity.currency` is present and not "INR" → `console.warn("[webhook] amount/order mismatch, ignoring", order_id)` and 200 `{ ok: true }`. Else `confirmPaidOrder(entity.order_id, entity.id)` (no signature argument). `payment.failed` with an order id: `updateMany where { razorpayOrderId, status: CREATED }` → FAILED.
4. Any exception is logged (`[webhook]`) and swallowed. Always 200 `{ ok: true }` after a valid signature (unknown orders must not cause retry storms).

### 10.5 Owner endpoints

**POST `/api/owner/places`** body `placeSchema`. Slug = `slugify(name) || "place"`; if taken, append "-" + the last 4 characters of `Date.now().toString(36)`. Creates the place with `address || null`, `imageUrl || null`, `prepNotes || null`, `pricePaise = round(priceRupees × 100)`, and `DEFAULT_SCHEDULE` (Mon-Sat 09:00-18:00, Sunday off). 201 `{ id }`.

**PATCH `/api/owner/places/[id]`** body `placeSchema` (validated first, so invalid input on an unknown id gives 400). Reads the current `imageUrl`; place missing → 404 "Not found". Updates every field (same conversions). If the stored image URL changed (replaced or removed), `deleteImageIfUnused(old)`. Publishes place "place-updated" with no dates (all dates). 200.

**DELETE `/api/owner/places/[id]`**: counts the place's bookings first. If any: sets `isActive: false` and answers 409 "This place has bookings, so it was deactivated instead of deleted." (no live event is published on this path; the photo is kept). Otherwise: place missing → 404 "Not found"; delete the place (schedules and blocked dates cascade), then `deleteImageIfUnused(imageUrl)`, publish "place-updated", 200.

**PUT `/api/owner/places/[id]/schedule`** body `scheduleSchema`. One transaction upserting all 7 weekdays by `(placeId, weekday)`. Publishes "place-updated" (all dates). 200.

**POST `/api/owner/places/[id]/blocked`** body `blockedSchema`. Already blocked → 400 "This date is already blocked". Creates `{ placeId, date, reason || null }`, publishes "place-updated" for that date, 201 with the created row `{ id, placeId, date, reason }`.
**DELETE `/api/owner/places/[id]/blocked?date=YYYY-MM-DD`**: `deleteMany { placeId, date }`, publishes "place-updated" for that date (or all dates if empty). 200.

**POST `/api/owner/uploads`** (multipart, field `file`): owner, limit 20 per 10 min. Reads at most 5 MB + 64 KB with `readBodyCapped` (any read error → 413 "Image must be 5 MB or smaller"), parses it with `new Response(raw, { headers: { "content-type": <request content-type> } }).formData()` (failure → 400 "Upload a file in the 'file' field"). No file or a string → 400 "Choose an image to upload"; file over 5 MB → 413 "Image must be 5 MB or smaller". `saveImage` errors become 400 with their message ("Only JPEG, PNG or WebP images are allowed", "Image must be 5 MB or smaller", "Photo storage is not configured. Please try again later."). 201 `{ name, url: "/api/uploads/<name>" }`.

**POST `/api/owner/tickets/[id]`** body `{ action: "approve" | "reject", note?: trimmed max 500 }`. Calls `approveTicket(id, note || undefined)` or `rejectTicket(...)` (errors in 8.12, including 502 "Refund failed..."). 200.

**PATCH `/api/owner/messages/[id]`** marks `isRead: true`; **DELETE** deletes. Unknown id → 404 "Not found" (P2025). 200.

**POST `/api/owner/bookings/[id]/refunded`** (a failed automatic refund was paid back by hand in the Razorpay dashboard): booking missing or its notes do not start with "Refund pending:" → 404 "Not found". Claims it with `updateMany where { id, notes: <current notes> }` → notes "Refunded manually: this slot was taken after the payment hold expired."; count 0 → 409 "Already marked as refunded" (double clicks). Then, if it has a payment: `refundedPaise = payment.refundedPaise + booking.amountPaise`, status REFUNDED if that reaches `amountPaise` else PARTIALLY_REFUNDED. 200.

**POST `/api/owner/emails/retry`**: `retryFailedEmails()`; 200 `{ requeued: count }`.

**GET `/api/cron/outbox`** (`dynamic = "force-dynamic"`, `runtime = "nodejs"`): backup trigger for serverless hosts or an external cron. `CRON_SECRET` unset → 404 `{ error: "Not found" }`. `Authorization` header with the `Bearer ` prefix removed (case-insensitive) must equal the secret (length check plus `timingSafeEqual`), else 401 `{ error: "Unauthorized" }`. Then `processOutbox(50)`, `pruneSentEmails()`, 200 `{ sent, failed }`. Call it every minute on serverless hosts.

### 10.6 Live stream

**GET `/api/live`**: see section 11.

## 11. Live updates (Server-Sent Events)

Goal: when anyone holds, pays, cancels or the owner edits availability, every open page reflects it within about 2 seconds, with no refresh button and no visible "live" indicator.

### 11.1 Events published (8.14 bus)

| Where | Event |
|---|---|
| `createHoldAndOrder` success | place "held" for the held dates |
| `createHoldAndOrder` order failure | place "released" |
| `expireStaleHolds` (only when something expired) | place "released", grouped per place |
| `confirmPaidOrder` | place "booked" with owner detail `{ placeName, customerName, count, firstSlot, amountPaise }`, or "released" when everything was auto-refunded |
| `raiseCancellationTicket` | owner "ticket" with `{ code }` |
| `approveTicket` | place "cancelled" for that date, then owner "ticket-resolved" |
| `rejectTicket` | owner "ticket-resolved" |
| PATCH place, DELETE place (real delete only), PUT schedule | place "place-updated", dates `[]` |
| POST / DELETE blocked date | place "place-updated" for that date |
| POST contact (not for honeypot spam) | owner "message" |

### 11.2 Stream endpoint `GET /api/live` (`runtime = "nodejs"`, `dynamic = "force-dynamic"`)

- `?place=<id>`: public. The id must match `/^[a-z0-9]{8,40}$/i`, else 400 `{ error: "Invalid place" }`. Forwards only `{ scope, placeId, dates, kind }` of events for that place (owner-only `detail` is stripped, so no customer data leaks).
- `?owner=1`: requires an owner session (401 `{ error: "Please log in" }`, 403 `{ error: "Forbidden" }`) and forwards every event as is.
- Rate limit `live:{ip}` 60 per minute → 429 `{ error: "Too many requests" }`.
- Open-stream caps counted in `globalThis.__slotlyLiveOpen` (a Map ip → count): at most **6 per IP** and **2,000 in total**; beyond that 429 `{ error: "Too many open connections" }` with `Retry-After: 30`. The count is released exactly once on abort, cancel, lifetime end or a write error.
- Each stream is closed after **30 minutes**; EventSource reconnects and the request is authorised again (a revoked owner session stops receiving events).
- On start it writes `retry: 5000` then `data: {"scope":"system","kind":"ready"}`, and a `: ping` comment every 25 s. Messages are `data: <json>\n\n`.
- Headers: `Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-cache, no-store, no-transform`, `Connection: keep-alive`, `X-Accel-Buffering: no` (nginx).
- While at least one subscriber exists, one global 30-second interval (`globalThis.__slotlyLiveSweep`) runs `expireStaleHolds()` so slots freed by abandoned payments reappear live; it stops itself when nobody is subscribed.

### 11.3 Client hook `useLive(url, onChange, { debounceMs = 400, pollMs = 60_000 })` (`src/components/live/use-live.ts`)

Opens an `EventSource(url)` (no-op when `url` is null), ignores `scope: "system"` messages, batches bursts into one `onChange(events)` call after 400 ms of quiet, and as a safety net calls `onChange([])` every 60 s while the tab is visible and whenever the tab becomes visible again (the page stays fresh even if the stream drops behind a proxy, sleep or a network change). Returns `connected` (not displayed anywhere). Exact source in Appendix A.

### 11.4 Consumers

- **Home QuickBook** and **place BookingWidget** subscribe to `/api/live?place=<id>`; on any batch that is empty (poll), contains an event without dates, or includes the visible date, they reload that day's slots silently (the grid stays on screen; out-of-order responses are ignored by a request counter). Lost selections are handled as described in 12.2 and 12.3.
- **OwnerLive** (`src/components/live/owner-live.tsx`, rendered invisibly in the dashboard header) subscribes to `/api/live?owner=1`. For each event: place "booked" with `count > 0` → `toast.success("New booking: {customerName} · {placeName}", { description: "{firstSlot}{ (+N more) when count > 1} · {formatINR(amountPaise)}" })`; owner "ticket" → `toast.info("New cancellation request", { description: "Booking {code}" })`; owner "message" → `toast.info("New message from the contact form")`. After every batch (including the poll) it calls `router.refresh()` (fresh KPIs, charts, schedule, tables and sidebar badges).
- Hosting: works on any long-running Node server (VPS, Railway, Render). Serverless platforms limit streaming duration; there the 60-second safety poll still keeps pages fresh.

## 12. Booking, payment and cancellation flows (client side)

### 12.1 Lazy Razorpay Checkout (performance rule)

Load `https://checkout.razorpay.com/v1/checkout.js` **on demand, never on page load** (it pulls about 2 MB of third-party scripts and sets third-party cookies; loading it eagerly made the place page score 78 instead of 98 on mobile Lighthouse). `loadRazorpay()` in `booking-widget.tsx`: resolves immediately when `window.Razorpay` exists; otherwise appends one `async` `<script>` to `<body>` and shares one module-level promise; on error it removes the script, resets the promise (so a retry is possible) and rejects with "Could not load the payment page. Check your connection and try again.". A `useEffect` starts loading as soon as the first slot is selected (`selected.length > 0`, errors ignored there), and `pay()` awaits it again inside its try block. Do not use `next/script`.

### 12.2 Place page BookingWidget (`src/components/booking/booking-widget.tsx`)

Props: `place { id, name, pricePaise, slotMinutes, capacity }`, `rules { today, maxDate, offWeekdays, blocked }` (CalendarRules), `businessName` (app name), optional `initialDate` and `initialSlot` (from the home page quick-book).

Layout: two columns on large screens (`1fr` and a 340px summary column that is sticky). Left card has two halves:
1. Heading "1 · Pick a date" and the `Calendar` (13.6).
2. Heading "2 · Pick time slots", hint "Tap to select one or more slots. Tap again to remove.", then:
   - no date yet: dashed box with a CalendarDays icon and "Choose a date to see open slots";
   - loading (not silent): 9 skeleton tiles;
   - closed, no slots, or no bookable slot: dashed box with an Info icon and the text "{closed reason}." (for example "Weekly off day.", "This date has passed.", "Bookings open 30 days in advance.", "Festival holiday.") or "Fully booked on this day." when the day is open, followed by a space and either "Next opening is **{dateLabel} at {label}**." (e.g. "Next opening is **Tue, 2 Dec at 10:00 AM**.") or "No openings in the booking window right now."; when there is a next opening, an accent text button "Show {dateLabel} →" (`&rarr;`) that switches the date;
   - otherwise a scrollable grid (2 columns, 3 from `sm`, max height 392px, `data-lenis-prevent`) of slot buttons. Each button: `type="button"`, `aria-pressed`, `data-slot={startAt ISO}`, disabled when past or full (struck through), a "✓" mark when selected; first line the time label ("9:00 AM"), second line "Passed" (past), "Booked" (no seats left), "{n} left" (capacity > 1) or "Available".

Right summary card "3 · Your booking": rows "Place" = name, "Duration" = "{N} minutes each", and only when capacity > 1 "Seats per slot" = Users icon + capacity. "Selected slots" with "{count} × {price}" on the right (e.g. "2 × ₹400"). Empty: dashed "No slots selected yet". Otherwise a list of chips "{dateLabel} · {time}" where dateLabel is `formatDateString(date)` without the year (e.g. "Fri, 27 Nov · 10:00 AM"), each with an X button `aria-label="Remove {time}"`. Divider, "Total" with the animated serif total (`formatINR(price × count)`). A textarea placeholder "Notes for the business (optional)" (max 500). The accent pay button: CreditCard icon + "Pay {total}" (e.g. "Pay ₹800"), or "Select a slot" when nothing is selected (disabled). Below: Lock icon + "Secure payment via Razorpay".

Mobile (below `lg`): when at least one slot is selected, a fixed bottom bar portalled to `<body>`: "{n} slot(s) · {total}" and a truncated line "{dateLabel} {time}, ... · {N} min each", with an accent "Pay {total}" button; a 64px spacer is added under the widget; `<html data-bottom-bar>` is set while it is open so the scroll-to-top button moves above it (CSS: `html[data-bottom-bar] .scroll-top-btn { bottom: 6.25rem; }` below 1024px).

Behaviour:
- Changing the date fetches `/api/places/{id}/slots?date=...` with `cache: "no-store"`. Fetch errors show `toast.error(message || "Could not load slots")` and an empty grid.
- Toggling: clicking a selected slot removes it; adding an 11th shows `toast.info("You can book up to 10 slots at a time")`; selections persist across dates and are kept sorted by start time.
- Pre-selection: with `initialSlot`, after the first load the slot is selected if it is still free, else `toast.info("That time was just taken. Please pick another slot.")`.
- Live refresh (11.4): on a silent reload, if not currently paying, selected slots of that date that are no longer bookable are removed with `toast.info("{labels joined by ", "} was just booked by someone else.")` (or "were" for several).
- `pay()`: nothing selected → no-op. Not authenticated → `toast.info("Please log in to continue")` and `router.push("/login?callbackUrl=" + encodeURIComponent(pathname))`. Owner → `toast.error("You're logged in as the owner. Use a customer account to book.")`. Otherwise sets paying, awaits `loadRazorpay()`, POSTs `/api/bookings` with `{ placeId, startAts, notes || undefined }`, then opens `new window.Razorpay({ key: keyId, amount, currency, name: businessName, description: "{placeName} · {n} slot(s)", order_id, prefill, notes: { bookings: codes joined with "," }, theme: { color: "#bf532d" }, handler, modal: { ondismiss } })`.
  - `handler(response)`: POST `/api/payments/verify` with the three Razorpay fields; failure → `toast.error(error || "Payment verification failed")` and `router.push("/booking/failed")`; success → `router.push("/booking/success?payment={paymentId}")`.
  - `ondismiss`: stops paying and `toast.info("Payment not completed. Your slots are held for {holdMinutes} minutes, so you can try again.")`.
  - `rzp.on("payment.failed")` → `toast.error("Payment failed. You can try again.")`.
  - Any error before opening (including API errors such as "Sorry, the 2 Dec 10:00 AM slot just got fully booked") → `toast.error(message || "Could not start payment")`, stop paying, reload the day's slots.

### 12.3 Home QuickBook (`src/components/home/quick-book.tsx`)

A real booking widget on the home page: pick a place, a day and a time, then continue to the place page to pay. Props: `places: QuickPlace[]` (`{ id, slug, name, category, slotMinutes, pricePaise, capacity, prepNotes, maxDate, offWeekdays, blocked }`) and `today`.
- No places: a card "Nothing is open for booking yet. Please check back soon."
- Section "1 · Place": the `Dropdown` (label "Place") of all active places (oldest first), each option with hint "{category} · {N} min · {price}". The first place is selected by default; changing the place resets the day and the week to today. Below: Clock icon "{N} min per slot", bold "{price} per slot", and only when capacity > 1 Users icon "{n} people per slot". If the place has preparation notes, an italic line "Before you come: {notes}".
- Section "2 · Day": buttons "Previous week" (disabled at today; never goes before today) and "Next week" (disabled when the next week starts after maxDate) as icon buttons with those aria-labels. Seven day tiles from `weekStart`: weekday (Sun..Sat), date number, and month (Jan..Dec) or "Closed" for off weekdays, blocked dates and dates after maxDate; each tile has `aria-pressed` and a screen-reader-only suffix so the accessible name is "Sat 28 Nov 2026" (open) or "Sat 28 Closed, Nov 2026" (closed). Closed tiles can still be selected (the slots API then explains why).
- Section "3 · Time · {formatDateString(date)}": 8 skeleton tiles while loading; empty state (dashed box, Info icon) "{closed reason}." or "Fully booked." followed by "Next opening is **{dateLabel} at {label}**." or "No openings in the booking window right now."; with a next opening an accent button "Show {dateLabel}" with an ArrowRight icon that sets both the week start and the date to that day. Otherwise a grid (3 columns, 4 from `sm`) of slot buttons (`aria-pressed`, single selection, click again to deselect): the time and a sub-label "Passed", "Booked", "{n} left" (capacity > 1) or "Open".
- Receipt footer: "Choose a time to continue" or "**{Fri, 27 Nov 2026}, {10:00 AM}** · {N} min · **{price}**"; a "Continue" link (with ArrowRight) to `/places/{slug}?date={date}&slot={encodeURIComponent(startAt)}`, or a disabled-looking "Continue" span when nothing is selected.
- Loading is non-silent on place/date change (clears slots and selection). A live reload that finds the selected slot gone deselects it with `toast.info("{label} was just booked by someone else. Please pick another time.")`.

### 12.4 Place page query handoff

`/places/[slug]?date=YYYY-MM-DD&slot=<ISO>`: `date` is used only if it matches `/^\d{4}-\d{2}-\d{2}$/` and is within today..maxDate; `slot` only when the date is valid and `Date.parse` succeeds, normalised with `new Date(slot).toISOString()`. The widget opens on that date and pre-selects the slot if still free.

### 12.5 After payment

- `/booking/success?payment=<Payment id>` (13.11) auto-refreshes every 3 s (`AutoRefresh`, `router.refresh()`) while any booking of the payment is still PENDING (the webhook or verify may still be confirming).
- `/booking/failed` (13.12) explains what happens to money that was taken.

### 12.6 Cancellation (customer)

On the booking detail page, the "Request cancellation" button opens a modal "Request cancellation" (13.10). The client computes the preview with the same rule as the server (more than 60 minutes left → 70%, else 50%), recomputed when the modal opens. Submitting POSTs `/api/bookings/{id}/cancel`; success shows `toast.success("Cancellation ticket raised. Once approved you'll get {refund} ({percent}%).")`, closes the modal and refreshes the page (the ticket card and the "Cancellation requested" badge appear).

### 12.7 Cancellation (owner)

On `/dashboard/tickets` the owner approves (Razorpay refund, seat freed, email) or rejects (booking stays confirmed, email) with an optional note (14.6).

## 13. Public site, customer and auth pages (behaviour and exact copy)

General rules:
- All pages that read data are dynamic (`export const dynamic = "force-dynamic"` on the home, places list, place detail, My bookings, booking detail, profile, booking success pages, the dashboard layout and the slots/live/cron routes). Next 15 `params` and `searchParams` are Promises: always `await` them.
- `{name}` below is `siteConfig.name`, `{email}` / `{phone}` / `{address}` are the business values from `siteConfig`, `{hold}` is `HOLD_MINUTES` (10).
- Headings marked "accent" render the wrapped words in the accent italic serif (`<em>` or the `Scribble` component) as described in DESIGN_PROMPT.md; the words themselves are exactly as quoted.

### 13.1 Metadata (titles and descriptions)

Root layout `src/app/layout.tsx`: `title: { default: "{name} - Book appointments in seconds", template: "%s · {name}" }`, `description: "Book time slots for clinics, sports grounds, studios and more. Pay securely and get instant confirmation."`, `metadataBase: new URL(siteConfig.url)`. `<html lang="en" suppressHydrationWarning>`. Fonts via `next/font/google`: Manrope (`--font-manrope`), Geist Mono (`--font-geist-mono`), DM Serif Display weight 400 normal and italic (`--font-dmserif`). The body wraps everything in `Providers`.

| Route | `<title>` | Description |
|---|---|---|
| `/` | "Slotly - Book appointments in seconds" (default) | root description |
| `/places` | "Book a slot · Slotly" | root |
| `/places/[slug]` | "{place name} · Slotly" ("Place" if missing) | first 150 characters of the place description |
| `/about` | "About · Slotly" | root |
| `/faq` | "FAQ · Slotly" | root |
| `/contact` | "Contact · Slotly" | root |
| `/legal/terms` | "Terms & Conditions · Slotly" | root |
| `/legal/privacy` | "Privacy Policy · Slotly" | root |
| `/legal/refund` | "Refund & Cancellation Policy · Slotly" | root |
| `/login` | "Log in · Slotly" | root |
| `/register` | "Create account · Slotly" | root |
| `/forgot-password` | "Forgot password · Slotly" | root |
| `/reset-password` | "Reset password · Slotly" | root |
| `/account/bookings` | "My bookings · Slotly" | root |
| `/account/bookings/[id]` | default (no own metadata) | root |
| `/account/profile` | "Profile · Slotly" | root |
| `/booking/success`, `/booking/failed` | default (no own metadata) | root |
| `/dashboard` | "Dashboard · Slotly" (dashboard layout: `title: { default: "Dashboard", template: "%s · Dashboard" }`) | root |
| `/dashboard/places` | "Places · Dashboard" | |
| `/dashboard/places/new` | "New place · Dashboard" | |
| `/dashboard/places/[id]` | "Dashboard · Slotly" (no own metadata) | |
| `/dashboard/bookings` | "Bookings · Dashboard" | |
| `/dashboard/tickets` | "Cancellations · Dashboard" | |
| `/dashboard/payments` | "Payments · Dashboard" | |
| `/dashboard/customers` | "Customers · Dashboard" | |
| `/dashboard/messages` | "Messages · Dashboard" | |

(With a different `NEXT_PUBLIC_APP_NAME`, "Slotly" changes accordingly.)

### 13.2 Providers (`src/components/providers.tsx`, client)

`SessionProvider` > `ThemeProvider` (next-themes: `attribute="class"`, `defaultTheme="system"`, `enableSystem`, `disableTransitionOnChange`) > `MotionConfig reducedMotion="user"` > `SmoothScroll` (Lenis with `duration: 1.1, smoothWheel: true`, driven by requestAnimationFrame, stored on `window.__lenis`; not started when the user prefers reduced motion), `NavProgress`, the children, and the sonner `Toaster` (`richColors`, `position="top-center"`, `closeButton`, toast class `!rounded-lg`). Scrollable inner areas (slot grids, dropdown lists, modals, chart tables, selected-slot list) carry `data-lenis-prevent`.

### 13.3 Site layout and chrome (`src/app/(site)/layout.tsx`)

Order: `ScrollProgress` (a 3px bar fixed at the top showing page scroll), `Navbar`, `<main>` (top padding for the fixed navbar) containing a `BackButton` row and the page, `Footer`, `ScrollTopButton`. `src/app/(site)/template.tsx` wraps every page in `PageFade` (CSS entrance replayed on each navigation).

**Navbar** (`src/components/layout/navbar.tsx`, client, fixed, enters with the CSS `animate-enter` from -24px so it is usable before JavaScript loads; compact with a border after scrolling 12px):
- Logo (13.3.1) on the left.
- Links: "Home" (`/`), "Book" (`/places`), "About" (`/about`), "FAQ" (`/faq`), "Contact" (`/contact`). Active = exact match for `/`, prefix match for others; the active link has a moving pill behind it.
- Right side: `ThemeToggle`; while the session loads, a skeleton block; logged out: ghost "Log in" (`/login`) and accent "Book now" (`/places`); logged in: an account button with initials, first name and a chevron (`aria-haspopup="menu"`, `aria-expanded`). The menu opens on hover and on focus, closes 160 ms after the pointer leaves (so the pointer can travel into the panel), closes on Escape and on blur outside; a mouse click on the button always keeps it open (keyboard activation toggles). The panel (`role="menu"`) shows the full name and email, then "Dashboard" (`/dashboard`, owners) or "My bookings" (`/account/bookings`, customers), "Profile" (`/account/profile`) and a danger "Log out" button (`signOut({ callbackUrl: "/" })`).
- Mobile (below `md`): a "Toggle menu" icon button (`aria-label="Toggle menu"`) opens a panel with the 5 links plus, logged in, "Dashboard"/"My bookings" and "Profile" and a "Log out" button; logged out, "Log in" (`/login`) and "Create account" (`/register`). Clicking a link closes the panel.

**13.3.1 Logo** (`src/components/logo.tsx`): a link (default `/`) with a square brand tile containing a CalendarCheck2 icon and a small accent dot at the top right, then the app name (screen-reader-only when `compact`).

**ThemeToggle** (`src/components/theme-toggle.tsx`): icon button, `aria-label` "Switch to dark mode" / "Switch to light mode" (decided after mount from `resolvedTheme`), Sun icon in light and Moon in dark. Click toggles the `dark` class on `<html>`, sets `colorScheme` and calls `setTheme`; uses `document.startViewTransition` to reveal the new theme as a circle expanding from the click point (700 ms), falling back to an instant switch when the API is missing or reduced motion is preferred. The choice persists (next-themes stores it in localStorage).

**NavProgress** (`src/components/nav-progress.tsx`): a 3px bar at the very top that starts (scaleX to 0.8 over 4 s) the moment an internal link is clicked (left click, no modifier keys, same origin, not `_blank` or `download`, different path or query) and completes when the pathname or search params change, then fades out (idle again 400 ms later). Wrapped in `Suspense` because it reads `useSearchParams`.

**BackButton** (`src/components/page-controls.tsx`): "Back" with an ArrowLeft icon; hidden on `/` (props `fallback = "/"`, `hideOn = ["/"]`); `router.back()` when `window.history.length > 1`, else `router.push(fallback)`.

**ScrollTopButton**: appears after scrolling 400px; round button `aria-label="Scroll to top"` with an ArrowUp icon and a progress ring that fills with scroll; scrolls to top with Lenis (`duration: 1.2`) or `window.scrollTo({ top: 0, behavior: "smooth" })`; carries the class `scroll-top-btn`; hidden when printing.

**Footer** (`src/components/layout/footer.tsx`): Logo; "{tagline} Pick a time, pay securely with Razorpay and get instant confirmation." (= "Book any slot, anywhere - in seconds. Pick a time, pay securely with Razorpay and get instant confirmation."); contact lines with icons: {email}, {phone}, {address}. Three link columns:
- "Product": "Book a slot" (`/places`), "FAQ" (`/faq`), "My bookings" (`/account/bookings`)
- "Company": "About us" (`/about`), "Contact" (`/contact`)
- "Legal": "Terms & Conditions" (`/legal/terms`), "Privacy Policy" (`/legal/privacy`), "Refund & Cancellation" (`/legal/refund`)

Bottom bar: "© {current year} {name}. All rights reserved." and "Payments secured by Razorpay".

**ClosingBand** (`src/components/home/closing-band.tsx`, used at the end of Home and About): h2 "Ready when you are. *Find your slot.*" (accent on "Find your slot.") and an accent large button "See availability" with ArrowRight to `/places`.

### 13.4 Home `/` (`src/app/(site)/(home)/page.tsx`)

Data: all active places, oldest first, with schedules and blocked dates (errors → empty list). Popularity: one `groupBy placeId` counting bookings with status CONFIRMED, COMPLETED or CANCEL_REQUESTED created in the last 30 days; "Popular places" shows the top 4 by count (stable sort keeps the oldest first on ties). QuickBook gets every active place with `maxDate = today + advanceDays`, `offWeekdays` (weekdays without a schedule or with `isOff`), `blocked` dates and `prepNotes`.

Sections and exact copy:
1. Hero, left column (CSS entrance, visible before JavaScript):
   - Eyebrow (accent hairline + uppercase label): "Appointments, simplified"
   - h1: "Book your next appointment *in under a minute.*" (accent on "in under a minute.")
   - Paragraph: "Clinics, sports grounds, studios and more. See real availability, pay securely with Razorpay and get an instant confirmation."
   - Facts list (`<dl>`, three ruled rows, label left, bold value right): "Your slot is held while you pay" = "{hold} min" ("10 min"); "Refund if you cancel 1h+ ahead" = "70%"; "Places you can book today" = number of active places.
   - Underlined link "Browse all places" with ArrowRight → `/places`.
   Right column: `QuickBook` (12.3).
2. Only when there are places: "Popular places" section. Eyebrow "Popular places"; h2 "Pick a place that fits your day"; paragraph "Every place shows its exact slot length, price and what to bring. No surprises at checkout." A ruled list of up to 4 rows; each row is a link to `/places/{slug}` with the PlaceVisual (small), uppercase category, the name (serif h3), the meta line "{N} min" + " · {capacity} per slot" (only when capacity > 1) + " · {address}" (only when set), the preparation notes in italics on one line (if set), the price and "Book" with an ArrowRight. When there are more places than shown: underlined link "See all {N} places" with ArrowRight → `/places`.
3. "How it works": eyebrow "How it works"; h2 "Three steps, no phone calls"; an ordered list of three, each with a big accent serif number 1, 2, 3, an h3 and a paragraph:
   - "Choose a time" - "Pick a place and a free slot. Closed days and booked times are clearly marked, with the next opening shown."
   - "Pay securely" - "Pay with UPI, card or netbanking through Razorpay. Your slot is held for {hold} minutes while you pay."
   - "You're confirmed" - "Your booking is confirmed the moment the payment is verified. The details arrive by email."
4. "Cancellations": eyebrow "Cancellations"; h2 "Plans change. That's fine."; paragraph "Raise a cancellation from *My bookings*. Once it's approved, the refund goes back to your original payment method." (My bookings in `<em>`); underlined link "Read the refund policy" with ArrowRight → `/legal/refund`. Two panels: big serif "70%", "More than 1 hour before your slot", "Cancel early and get most of your money back."; big serif "50%", "Within 1 hour of your slot", "Last-minute changes still get half back."
5. `ClosingBand`.

### 13.5 Places list `/places` (`src/app/(site)/places/(list)/page.tsx`)

Data: active places, newest first. Heading (`SectionHeading as="h1"`, centred): eyebrow "Book a slot", h1 "Find a place and *book it*" (accent/gradient on "book it"), subtitle "Every place shows its slot length and price upfront. Pick one to see live availability."

`PlacesExplorer` (client): a search input with a Search icon, placeholder "Search places…", filtering case-insensitively on name + description + address; category pills "All" then each distinct category of the listed places in order of appearance (the active pill has a moving background); a responsive grid (1/2/3 columns) of `PlaceCard`s with a layout animation. Empty result: SearchX icon, "No places found" and "Try a different search or category." (or "Nothing is open for booking yet. Please check back soon." when there are no places at all).

`PlaceCard` (link to `/places/{slug}`): 4:3 `PlaceVisual`, uppercase category, serif h3 name, the description clamped to 2 lines, the preparation notes in italics clamped to 1 line (if set), and a footer: "{N} min" + " · {capacity} per slot" (capacity > 1) on the left, "{price}" + an accent ArrowRight on the right.

`PlaceVisual` (`src/components/places/place-visual.tsx`): the real photo (`<img src={imageUrl} alt={name} loading="lazy">`, object-cover) when set; otherwise a typographic monogram on a muted background with `role="img"` and `aria-label="{name} (no photo yet)"`: the first letters of the first two words of the name (non-alphanumerics treated as spaces) and, unless `small`, the uppercase category under it. No generic icons.

`CategoryIcon` (`src/components/places/category-icon.tsx`, used on dashboard place cards): lower-cased category contains "hospital" or "clinic" → HeartPulse; "ground" or "sport" → Trophy; "salon" or "spa" → Scissors; "studio" → Mic2; "meeting" → Presentation; "consult" → Stethoscope; "fitness" → Dumbbell; else Building2.

### 13.6 Place detail `/places/[slug]`

Access: `src/app/(site)/places/[slug]/layout.tsx` calls `getActivePlaceBySlug(slug)` and `notFound()` for unknown or inactive places (real HTTP 404, before the skeleton streams); the page repeats the check. Metadata: title = place name, description = first 150 characters of the description.

Content:
- Left (CSS entrance): eyebrow = the category; h1 = the place name; the description (line breaks preserved); a facts row (`<dl>`, 2 columns, 4 from `sm`): "Duration" = "{N} min"; "Price" = "{price} / slot"; "Per slot" = "{n} people" (capacity > 1) or "Just you"; "Book ahead" = "Up to {advanceDays} days". If set, the address with a MapPin icon.
- Right card: the 4:3 PlaceVisual; if set, a section with serif h2 "Before you come" and the preparation notes (line breaks preserved); then serif h2 "Opening hours" and a ruled list Sunday to Saturday ("Sunday", "Monday", ...) with "Closed" or "{open} - {close}" in 12-hour format (`to12`: "9:00 AM - 6:00 PM"). If there are blocked dates on or after today, under the hours (separated by a rule) a bold line with an accent CalendarX icon "Upcoming closures" and up to 5 lines (sorted by date) "{formatDateString(date)}" + " - {reason}" when there is a reason (e.g. "Tue, 2 Dec 2026 - Maintenance").
- Below: the BookingWidget (12.2) with `rules = { today, maxDate: today + advanceDays, offWeekdays, blocked }`, `businessName = siteConfig.name` and the validated `initialDate` / `initialSlot` (12.4).

**Calendar** (`src/components/booking/calendar.tsx`, used by the widget): month header "{Month} {year}" (full English month names) with icon buttons `aria-label="Previous month"` (disabled before the month of today) and "Next month" (disabled after the month of maxDate); weekday header "Sun".."Sat"; day buttons with `data-date="YYYY-MM-DD"`, `aria-pressed` when selected, and `aria-label="{Weekday}, {d} {Month} {yyyy}"` + " (closed)" for off/blocked days or " (unavailable)" for past dates and dates after maxDate. Only "open" days are enabled. Off and blocked days are struck through in the danger colour; today has a ring; the selected day has the brand background with a shared layout animation. Legend: "Selected", "Today", and a struck-through red "12" followed by "Closed". Month changes slide in the direction of travel. Computation uses UTC calendar math only.

### 13.7 About `/about`

- Eyebrow "About us"; h1 "We make booking feel *simple.*" (accent on "simple.").
- Two paragraphs: "Booking a doctor, a turf or a studio used to mean phone calls, waiting on hold and the occasional double booking." and "{name} puts real availability in front of you. Pick a time, pay securely and you're confirmed, day or night."
- Section: eyebrow "What we care about"; h2 "Four promises we keep"; a `<dl>` of four (serif `dt`, muted `dd`):
  - "Transparency" - "Prices, slot lengths and refund rules are shown before you pay. No hidden charges, no fine print."
  - "Trust" - "Every payment goes through Razorpay and is verified on our server before a booking is confirmed."
  - "Respect for time" - "Fixed slots mean no queues and no double bookings. You arrive, you're expected."
  - "Fairness" - "Plans change. Cancellations are reviewed by a person, and approved refunds go straight back to you."
- `ClosingBand`.

### 13.8 FAQ `/faq`

Left column (sticky on desktop): eyebrow "FAQ"; h1 "Questions?" + line break + "We've got *answers*" (accent on "answers"); paragraph "Everything about booking, payments and cancellations. Can't find what you need? We're a message away." A dark help card: MessageCircleQuestion icon tile, h2 "Still need help?", "Our team usually replies within a few hours on working days.", accent full-width button "Contact us" with ArrowRight → `/contact`, and a mail link with a Mail icon showing {email} (`mailto:`).

Right column: `FaqList`, a numbered accordion ("01", "02", ...). The first item is open by default; one open at a time; clicking an open item closes it; each question is a button with `aria-expanded`; a "+" rotates 45° when open. Questions and answers (exact):
1. "How do I book a slot?" - "Open a place, pick a date on the calendar, choose an available time and pay with Razorpay. Your booking is confirmed as soon as the payment is verified."
2. "Do I need an account?" - "Yes. A free account lets us send your confirmation and lets you see and manage your bookings."
3. "Which payment methods are accepted?" - "Everything Razorpay supports: UPI, credit and debit cards, netbanking and popular wallets."
4. "What happens if I close the payment window?" - "The slot stays reserved for you for {hold} minutes so you can try again. After that it is released for others."
5. "Can I cancel my booking?" - "Yes. Open the booking under My bookings and raise a cancellation ticket. Once it is approved, you are refunded 70% if you cancelled more than 1 hour before the slot, or 50% if you cancelled within the last hour."
6. "How long do refunds take?" - "Approved refunds are sent through Razorpay straight away. Banks usually credit them within 5-7 working days."
7. "Why are some days greyed out?" - "Those are weekly off days, holidays, or dates too far ahead to book yet."
8. "Can I reschedule?" - "To change your time, cancel the current booking (the refund policy applies) and book a new slot."

### 13.9 Contact `/contact`

Heading (`SectionHeading as="h1"`): eyebrow "Contact", h1 "We'd love to *hear from you*" (gradient/accent on "hear from you"), subtitle "Questions about a booking, a refund or anything else? Send us a message."

Left: three link cards with icon tiles: "Email" = {email} (`mailto:`), "Phone" = {phone} (`tel:` with spaces removed), "Address" = {address} (no link).

Right card: `ContactForm` (client): fields "Name" (placeholder "Your name", required, min 2), "Email" (type email, placeholder "you@example.com", required), "Subject" (placeholder "How can we help?", required, min 3), "Message" (textarea, 5 rows, placeholder "Tell us more…", required, min 10, max 3000); a honeypot field `website` hidden off-screen (`aria-hidden`, label "Website", `tabIndex -1`, `autoComplete off`); submit "Send message" with a Send icon (spinner while sending). Posts JSON of the form to `/api/contact`. Errors → `toast.error(message || "Could not send message")`. Success replaces the form with a CheckCircle2 icon, h3 "Message sent!", "We'll get back to you as soon as possible." and an outline button "Send another" (shows the form again).

### 13.10 Legal pages (`LegalPage` component: label "Legal", h1 = title, "Last updated: {updated}", then the article)

All three use `updated="26 November 2026"`. Links inside are plain `<a>`. Full text (exact; `{n}` = app name):

**Terms & Conditions** (`/legal/terms`):
- "These Terms & Conditions ("Terms") govern your use of {n} ("we", "us", "our"), available at {siteConfig.url}. By creating an account or making a booking you agree to these Terms."
- h2 "1. Our service": "{n} lets you book fixed-length time slots at places run by our business, such as clinics, sports grounds, studios and rooms. The duration and price of each slot are set by us and shown before you pay."
- h2 "2. Accounts" (list): "You must give accurate information and keep your password safe." / "You are responsible for all activity on your account." / "We may suspend accounts that misuse the service."
- h2 "3. Bookings & payments" (list): "A booking is confirmed only after full payment is received and verified through our payment partner, Razorpay." / "When you start a payment, the selected slot is held for {hold} minutes. If payment is not completed in that time, the slot is released." / "All prices are in Indian Rupees (INR) and include applicable taxes unless stated otherwise." / "If a payment is captured but the slot is no longer available, you will receive a full refund automatically."
- h2 "4. Cancellations & refunds": "Cancellations are handled through tickets and are subject to approval. Refunds are 70% or 50% of the amount paid depending on when the ticket is raised. See our Refund & Cancellation Policy for the full details." ("Refund & Cancellation Policy" links to `/legal/refund`.)
- h2 "5. Your responsibilities" (list): "Arrive on time. Slots end at the scheduled time and late arrival does not extend them." / "Follow the rules of the place you book." / "Do not resell bookings or use automated tools to reserve slots."
- h2 "6. Changes by us": "If we have to cancel a confirmed booking (for example because of an emergency or maintenance), you will receive a full refund."
- h2 "7. Limitation of liability": "To the extent permitted by law, our total liability for any booking is limited to the amount you paid for it."
- h2 "8. Governing law": "These Terms are governed by the laws of India. Disputes are subject to the courts at the city of our registered address."
- h2 "9. Contact": "Questions? Email **{email}** or call **{phone}**. Address: {address}."

**Privacy Policy** (`/legal/privacy`):
- "This policy explains what personal data {n} collects, why we collect it and how we protect it."
- h2 "1. Information we collect" (list): "**Account details:** your name, email address, phone number (optional) and an encrypted password." / "**Booking details:** the places, dates and times you book and any notes you add." / "**Payment details:** Razorpay processes your payment. We store only reference IDs, amounts and status. We never see or store your card or UPI details." / "**Messages:** anything you send through the contact form or a cancellation ticket."
- h2 "2. How we use it" (list): "To create and manage your bookings and send confirmations." / "To process payments, cancellations and refunds." / "To respond to your questions and provide support." / "To keep the service secure and prevent fraud."
- h2 "3. Sharing": "We do not sell your data. We share it only with service providers we need to run the service (such as Razorpay for payments and our email provider), or when the law requires it."
- h2 "4. Cookies": "We use essential cookies to keep you logged in, and local storage to remember your light/dark theme choice."
- h2 "5. Data retention": "We keep booking and payment records for as long as tax and accounting laws require. You can ask us to delete your account at any time. Records we are legally required to keep will be retained."
- h2 "6. Your rights": "You can access, correct or delete your personal data. Update your profile from your account, or email **{email}**."
- h2 "7. Security": "Passwords are hashed, every connection is encrypted, and each payment is verified with cryptographic signatures."
- h2 "8. Contact": "{n}, {address}. Email: {email}."

**Refund & Cancellation Policy** (`/legal/refund`):
- "We know plans change. This policy explains how cancellations and refunds work at {n}."
- h2 "1. How to cancel" (list): "Go to **My bookings**, open the booking and click **Request cancellation**." / "Give a short reason. This raises a cancellation ticket." / "Our team reviews the ticket. A refund is issued **only after the ticket is approved**." / "Cancellations can only be requested before the booked slot starts."
- h2 "2. Refund amount": two tiles: success-tinted "70%" + "of the amount paid, if the ticket is raised **more than 1 hour** before the slot starts."; warning-tinted "50%" + "of the amount paid, if the ticket is raised **1 hour or less** before the slot starts." Then: "The refund percentage is fixed at the moment you raise the ticket. It does not change based on when the ticket is approved."
- h2 "3. Refund timeline": "Once approved, the refund is sent through Razorpay to your original payment method. Banks usually credit it within 5-7 working days."
- h2 "4. Rejected tickets": "If a ticket is rejected, your booking stays confirmed and we tell you why by email."
- h2 "5. Full refunds" (list): "If we cancel your booking for any reason." / "If you were charged but the slot became unavailable (for example, your {hold}-minute hold expired and someone else booked the slot)." / "If you were charged twice for the same booking."
- h2 "6. No-shows": "Bookings that are not cancelled before the slot starts cannot be refunded."
- h2 "7. Contact": "For refund questions, email **{email}** with your booking ID."

### 13.11 Auth pages (`src/app/(auth)/*`)

Layout (`src/app/(auth)/layout.tsx`): two columns on large screens. Left: a top row with the Logo and the ThemeToggle, then the form centred (max width md). Right (large screens only, sticky full height): **AuthShowcase**:
- Top: accent dot + "{name}".
- h2 "Appointments, without the *back-and-forth.*" (accent on "back-and-forth.").
- "Clinics, grounds, studios and more. Pick a time, pay securely and get an instant confirmation."
- Three points with accent icon tiles: CalendarCheck2 "Live availability" - "See open slots in real time and book in a few clicks."; ShieldCheck "Secure payments" - "Pay with UPI, cards or netbanking through Razorpay."; RotateCcw "Fair cancellations" - "Raise a ticket from your account; approved refunds go back to you."
- Bottom: "Payments secured by Razorpay".

Form rows enter one after another with the CSS `enter-stagger` class (visible before JavaScript). Password inputs have a show/hide icon button (`aria-label` "Show password" / "Hide password"). All fields use the `Field` component (label linked to the control).

**Login** (`/login`): server page; if already logged in, redirects to `/dashboard` (owner) or `/account/bookings`. `LoginForm` (inside `Suspense`):
- h1 "Welcome back"; "Log in to manage your bookings."
- If Google is enabled: outline button with the Google "G" logo "Continue with Google" (`signIn("google", { callbackUrl: callbackUrl || "/account/bookings" })`) and a divider "or".
- "Email" (placeholder "you@example.com", autocomplete email), "Password" (placeholder "••••••••", autocomplete current-password), link "Forgot password?" (`/forgot-password`), large submit "Log in".
- "New here? Create an account" (link to `/register`, keeping `?callbackUrl=` when present).
- `callbackUrl` from the query is sanitised with `safeRedirectPath(raw, "")`.
- Query `error=OwnerPasswordOnly` → `toast.error("The owner account signs in with its email and password.")`; `error=AccessDenied` → `toast.error("Google sign-in was not allowed for this account.")`.
- Submit: `signIn("credentials", { email, password, redirect: false })`; error "TooManyAttempts" → `toast.error("Too many login attempts. Please wait 15 minutes and try again.")`, any other failure → `toast.error("Invalid email or password")`. Success: `getSession()`, `toast.success("Welcome back, {first name}!")`, then exactly one navigation `router.replace(callbackUrl || (owner ? "/dashboard" : "/account/bookings"))` (no extra `router.refresh()`, which rendered the destination twice).

**Register** (`/register`): same redirect when logged in. `RegisterForm`:
- h1 "Create your account"; "It takes 30 seconds and it's free."
- Google button when enabled (callback = the sanitised callbackUrl).
- "Full name" (placeholder "Jane Doe", required, min 2), "Email" (placeholder "you@example.com"), "Phone (optional)" (type tel, placeholder "+91 98xxxxxx"), "Password" (placeholder "Min 8 characters", min 8, max 72), "Confirm password" (placeholder "Repeat password").
- Hint "Password must be 8+ characters and include a letter and a number."; "By creating an account you agree to our Terms and Privacy Policy." (links to `/legal/terms` and `/legal/privacy`); large submit "Create account"; "Already have an account? Log in" (`/login`).
- `callbackUrl = safeRedirectPath(query callbackUrl, "/account/bookings")`.
- Submit: passwords differ → `toast.error("Passwords do not match")`. POST `/api/register` with `{ name, email, phone, password }`; error → toast with the API message (e.g. "Password must be 8+ characters and include a letter and a number", "An account with this email already exists"). Success: `signIn("credentials", { redirect: false })`, `toast.success("Account created!")`, `router.replace(callbackUrl)`.

**Forgot password** (`/forgot-password`): Mail icon tile; h1 "Forgot password?"; "Enter your email and we'll send you a reset link."; "Email" (placeholder "you@example.com"); large "Send reset link"; link "Back to login". Errors → toast with the API error. Success view: MailCheck icon, h1 "Check your inbox", "If an account exists for that email, we've sent a reset link. It expires in 30 minutes.", link "Back to login".

**Reset password** (`/reset-password?token=...`): KeyRound icon tile; h1 "Set a new password"; without a token a danger box "This reset link is missing its token. Request a new one." and the submit disabled; "New password" (hint "Password must be 8+ characters and include a letter and a number", placeholder "Min 8 characters", min 8, max 72), "Confirm password" (placeholder "Repeat password"); large "Update password". Passwords differ → `toast.error("Passwords do not match")`; API error → toast (e.g. "This reset link is invalid or has expired"); success → `toast.success("Password updated. Please log in.")` and `router.push("/login")`.

### 13.12 My bookings `/account/bookings` (`src/app/(site)/account/bookings/(list)/page.tsx`)

`requireUser("/account/bookings")`, `expireStaleHolds()`, then the user's bookings except EXPIRED with their place, newest slot first. Rows: `{ id, code, placeName, category, date: "EEE d MMM yyyy", time: "{start} - {end}", amount, status: displayStatus, group }` with group "cancelled" (status CANCELLED), "past" (ended) or "upcoming". Upcoming rows are reversed (soonest first) and listed before the others.
- h1 "My bookings"; "Hi {first name}, here are all your appointments."
- `BookingsTabs` (client): tab buttons "Upcoming ({n})", "Past ({n})", "Cancelled ({n})" (the active tab has a moving brand background). Each row is a link to `/account/bookings/{id}`: a date tile (month abbreviation above, day number below, taken from the "EEE d MMM yyyy" string), the place name, the StatusBadge, CalendarDays + date, Clock + time, the code in mono, the amount and a ChevronRight. Empty tab: Inbox icon, "No {upcoming|past|cancelled} bookings" and, on Upcoming, a small button "Book a slot" (`/places`).

### 13.13 Booking detail `/account/bookings/[id]`

Access: `src/app/(site)/account/bookings/[id]/layout.tsx` runs `requireUser("/account/bookings/{id}")` and `getBookingDetail(id)`, and calls `notFound()` unless the booking belongs to the user or the user is the owner (real 404 for other customers' bookings); the page repeats the same check.
- Header band: "Booking ID" and the code (mono, large), the StatusBadge of `displayStatus` on a white pill, h1 = place name, the category.
- Info grid with icon tiles: "Date" = `fmtDate(startAt)` ("Fri, 27 Nov 2026"); "Time" = "{start} - {end}"; "Address" (only if set); "Payment" = "{amount} · Paid" when the payment status is PAID, otherwise the status with the first "_" replaced by a space and lower-cased (e.g. "partially refunded", "refunded"), or "-" without payment; "Your notes" (only if notes).
- If a ticket exists: a box with a Ticket icon "Cancellation ticket" and the ticket's StatusBadge; "Reason: {reason}"; "Refund issued: **{refund}** ({percent}%)" when APPROVED, else "Refund if approved: **{refund}** ({percent}%)"; "Note from us: {ownerNote}" if any.
- Only for the booking's own customer, when the booking is CONFIRMED and has not started: an action bar with `CancelRequest`.

**CancelRequest** (`src/components/account/cancel-request.tsx`): outline danger button "Request cancellation" opens a Modal titled "Request cancellation":
- A tinted box (success tint for 70%, warning for 50%) with an AlertTriangle icon: bold "If approved, you'll get {refund} back ({pct}% of {amount})" and "You're cancelling more than 1 hour before your slot." (70%) or "Your slot starts within 1 hour, so the 50% rate applies." (50%) followed by " The refund is issued only after our team approves your ticket."
- Field "Reason for cancellation" (textarea, placeholder "Let us know why you're cancelling…", max 1000).
- Buttons: ghost "Keep booking" (closes), danger "Raise ticket" (disabled until the trimmed reason has at least 5 characters; spinner while sending).
- Success: `toast.success("Cancellation ticket raised. Once approved you'll get {refund} ({percent}%).")`, close, `router.refresh()`. Error → toast with the API message.

### 13.14 Profile `/account/profile`

`requireUser("/account/profile")`, loads the user. Header: initials tile, h1 = name, "{Owner|Customer} · member since {Month yyyy}" (`toLocaleDateString("en-IN", { month: "long", year: "numeric" })`, e.g. "November 2026").

`ProfileForm`: "Full name" (required, min 2) and "Phone" (default values); "Email" disabled with hint "Email can't be changed"; a divider; bold "Change password"; "Current password" (only when the account has a password; Google-only accounts do not), "New password" (hint "Leave blank to keep it. 8+ characters with a letter and a number.", min 8, max 72); submit "Save changes". PATCH `/api/profile` with the form fields. If `passwordChanged`: `toast.success("Password changed. Please log in again.")` and `signOut({ callbackUrl: "/login" })`. Else `toast.success("Profile updated")`, clear the password inputs, `router.refresh()`. Errors → toast with the API message (e.g. "Current password is incorrect").

### 13.15 Booking success `/booking/success?payment=<id>`

`requireUser("/account/bookings")`; no `payment` → `notFound()`; the payment (with bookings and places, by start) must exist, belong to the user and have bookings, else `notFound()`. While any booking is PENDING it renders `AutoRefresh` (refresh every 3 s).
- `AnimatedCheck` (success tone: a circle and a check drawn in).
- h1 "Confirming your payment…" while processing, else "You're booked".
- Text: processing "This usually takes a few seconds. This page refreshes automatically."; done "{n} slot(s) confirmed. A confirmation has been sent to your email." (e.g. "2 slots confirmed. A confirmation has been sent to your email.").
- Card: h2 place name; address with a MapPin (if set); a dashed rule; one link per booking to `/account/bookings/{id}` with CalendarDays + `fmtDate(startAt)`, Clock + "{start} - {end} · {code}", its StatusBadge and a ChevronRight; then "Paid **{payment amount}**" with a Receipt icon; if `refundedPaise > 0`: "{refunded} refunded automatically for slots that were no longer available."
- Buttons: "My bookings" (`/account/bookings`), outline "Book more" (`/places/{slug}`).
There is no confetti and no theme variant: only the animated check.

### 13.16 Booking failed `/booking/failed`

`AnimatedCheck tone="danger"` (a circle and an X), h1 "Payment unsuccessful", "We couldn't confirm your payment. If money was taken from your account, it is either confirmed automatically within a few minutes or refunded by Razorpay." Buttons: "Try again" (`/places`), outline "My bookings" (`/account/bookings`), ghost "Contact support" (`/contact`).

### 13.17 404 (`src/app/not-found.tsx`)

Full-screen centred: Compass icon, h1 "404", "This page wandered off", "The page you're looking for doesn't exist or has moved.", buttons "Go home" (`/`) and outline "Book a slot" (`/places`). Real 404 status for unknown URLs, unknown or inactive places, other customers' bookings and unknown dashboard place ids (section 16).

## 14. Owner dashboard (behaviour and exact copy)

### 14.1 Layout, shell and access

- `src/app/dashboard/layout.tsx` (`dynamic = "force-dynamic"`): `requireOwner()`, counts OPEN tickets and unread messages, renders `DashboardShell` with `user { name, email }` and `counts { tickets, messages }`. Metadata `title: { default: "Dashboard", template: "%s · Dashboard" }`.
- **Every dashboard `page.tsx` also starts with `await requireOwner();`** (with the comment "each page checks access itself: layouts are not re-run on client navigation"). A regression test reads every dashboard page file and checks it contains `await requireOwner()`.
- `src/app/dashboard/template.tsx` wraps pages in `PageFade`.
- **DashboardShell / sidebar** (`src/components/dashboard/sidebar.tsx`, client):
  - Desktop (`lg`+): a sticky full-height sidebar, 264px wide or 84px collapsed (CSS variable `--side-w`, grid column transition). Top: Logo linking to `/dashboard` (name hidden when collapsed); a small label "Manage" ("···" when collapsed); the nav list. Bottom: "View website" (ExternalLink icon, link to `/` in the same tab, never `target="_blank"`) and a user card (initials, name, email, Log out icon button `aria-label="Log out"` → `signOut({ callbackUrl: "/" })`). Collapsed: icon-only items with tooltips (the user tile shows name and email in a tooltip; "View website" and "Log out" have tooltips too).
  - Collapse toggle: a round button on the sidebar edge with ChevronLeft, `aria-label` "Collapse sidebar" / "Expand sidebar", `aria-expanded`, tooltip with the same text and a `Ctrl B` key hint. Keyboard shortcut Ctrl+B (or Cmd+B) toggles it. The preference is stored in `localStorage` key `slotly:sidebar-collapsed` ("1" / "0") and restored after mount (server and client HTML stay identical); storage errors are ignored.
  - Nav items (in order): "Overview" `/dashboard` (LayoutDashboard; active only on exact match), "Places" `/dashboard/places` (MapPinned), "Bookings" `/dashboard/bookings` (CalendarRange), "Cancellations" `/dashboard/tickets` (Ticket, badge = open tickets), "Payments" `/dashboard/payments` (CreditCard), "Customers" `/dashboard/customers` (Users), "Messages" `/dashboard/messages` (Mail, badge = unread messages). Active items have a tinted background and an accent bar (shared layout animations). Badges show the count in a danger pill (only when > 0); collapsed, a small danger dot on the icon, and the link's `aria-label` becomes "{label} ({count})".
  - Header (sticky, glass): mobile "Open menu" icon button (`aria-label="Open menu"`); `BackButton` with `fallback="/dashboard"` hidden on `/dashboard`; on desktop "Welcome back, **{first name}**"; `OwnerLive` (invisible, 11.4); `ThemeToggle`.
  - Mobile drawer: overlay + a 288px panel sliding from the left with the Logo, a close button (`aria-label="Close menu"`), the nav list (navigating closes it) and the expanded footer.
  - `ScrollTopButton` inside the content column.
- **PageHeader** (`src/components/dashboard/page-header.tsx`): eyebrow (accent hairline + uppercase "Dashboard" by default), serif h1 = title, optional muted description, optional action on the right.
- **StatCard** (`src/components/dashboard/stat-card.tsx`): props `label, value, prefix?, hint?, icon ("calendar" CalendarClock | "rupee" IndianRupee | "ticket" Ticket | "check" CalendarCheck2), index` (entrance delay `index × 0.08 s`); accent top hairline; label, icon tile, the value as an animated `Counter` (counts up from 0 over 1.8 s when in view, `toLocaleString("en-IN")`, with the prefix), and the hint.

### 14.2 Overview `/dashboard` (`src/app/dashboard/(overview)/page.tsx`)

Data (after `requireOwner()` and `expireStaleHolds()`):
- `firstName` = first word of the session name or "there"; greeting by the business-timezone hour: < 12 "Good morning", < 17 "Good afternoon", else "Good evening".
- Failed emails: up to 5 newest FAILED outbox rows (by `updatedAt`) and the total count.
- Pending refunds: up to 20 newest (by `updatedAt`) CANCELLED bookings whose notes start with "Refund pending:", with customer name, place name and the payment's Razorpay payment id.
- Chart data: bookings whose payment was paid in the last 91 days and whose status is not PENDING or EXPIRED. Net per booking = amount minus refund, where refund = the ticket's `refundPaise` for an APPROVED ticket, or the full amount for a CANCELLED booking without a ticket (auto-refunded), else 0. Records `{ day: paidAt as YYYY-MM-DD in business TZ, status: displayStatus, placeId, net }`. 90 day buckets ending today, labels `toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })` (e.g. "27 Nov"). Places ordered oldest first with `colorIndex = index % 8`.
- KPIs: today's appointments = bookings with status CONFIRMED **or CANCEL_REQUESTED** whose start date in the business timezone is today; revenue this month = sum of `net` for records with `day >= first day of this month` (in rupees, rounded); upcoming = CONFIRMED bookings with `startAt > now`; open tickets = OPEN tickets.

Content, top to bottom:
1. Dark welcome band: eyebrow with an accent bar and today's date "{EEEE, d MMMM}" (business TZ, e.g. "Friday, 27 November"); h1 "{greeting}, *{firstName}*" (accent on the name); text "No appointments today." or "{n} appointment(s) on today's schedule." followed by a space and "{n} cancellation ticket is waiting for your review." / "{n} cancellation tickets are waiting for your review." or "No cancellation tickets waiting.". Buttons: accent "Review tickets" (Ticket icon, `/dashboard/tickets`, only when open tickets > 0) and a translucent "All bookings" (CalendarRange icon, `/dashboard/bookings`). There is no "+ New place" button on the overview.
2. `PendingRefunds` panel (only when there are some): CircleAlert icon tile, serif h2 "{N} refund(s) to do by hand" ("1 refund to do by hand", "2 refunds to do by hand"), text "These customers paid after their hold expired and the slot was taken. The automatic refund failed. Refund them from the Razorpay dashboard, then mark them done." A ruled list: customer name; "{place} · {code}"; the Razorpay payment id in mono (or "No payment reference"); the amount; an outline small button "Mark refunded" (Check icon) → POST `/api/owner/bookings/{id}/refunded`; success `toast.success("Marked as refunded")` and `router.refresh()`; error → `toast.error(message || "Could not update")`.
3. `FailedEmails` panel (only when any email is FAILED): MailWarning icon tile, serif h2 "{N} email(s) could not be sent" ("1 email could not be sent"), text "Customers may be missing confirmations or reset links. Check the email settings, then retry.", outline small button "Retry now" (RotateCcw icon) → POST `/api/owner/emails/retry`; success `toast.success("{n} email(s) queued again. Sending now.")` ("1 email queued again. Sending now.") and `router.refresh()` after 2.5 s; error `toast.error(message || "Could not retry")`. A ruled list of up to 5: subject; "to {email} · {d MMM, h:mm a}"; the last error in the danger colour (or "Unknown error"); "{n} attempt(s)". Under it, when there are more: "and {N} more".
4. Four StatCards (grid 1 / 2 / 4 columns): "Today's appointments" (calendar) hint "Confirmed for today"; "Revenue this month" (rupee, prefix "₹") hint "Net of refunds"; "Upcoming bookings" (check) hint "Confirmed, not started"; "Open cancellation tickets" (ticket) hint "Waiting for your review" or "All caught up".
5. `OverviewCharts` (14.3).
6. "Today's schedule" card: serif h3 "Today's schedule" and a link "All bookings" with ArrowRight (`/dashboard/bookings`). Empty: CalendarX2 icon and "No appointments today". Otherwise one row per booking today (by start): the start time in mono; customer name and "{place} · {code}"; contact: when the customer has a phone, a `tel:` link (digits and "+" only) with a Phone icon showing the phone; otherwise a `mailto:` link with a Mail icon showing the (truncated) email inside a Tooltip with the full email; the amount; the raw status badge (CONFIRMED or CANCEL_REQUESTED).

### 14.3 Charts (`src/components/dashboard/charts.tsx`, recharts, client)

- `OverviewCharts({ records, days, places, today })`: a row with h2 "Analytics" and the `RangeFilter`; then Revenue and Bookings side by side from `xl` (`xl:grid-cols-2`), then the two donuts full width, one under the other. Default range 30 days.
- `RangeFilter`: `role="radiogroup"` `aria-label="Date range"` with three `role="radio"` buttons (`aria-checked`) "7 days", "30 days", "90 days".
- The range takes the last N day buckets; records with `day >= first bucket` are summed per day (`revenue += net`, `bookings += 1`).
- `RevenueChart`: ChartCard title "Net revenue", subtitle "{formatINR(total)} after refunds"; an area chart of daily net revenue (accent colour), Y axis ticks via `compactINR` (≥ 1 lakh "₹{x.x}L", ≥ 1000 "₹{x.x}k" (no decimal from 10k), else "₹{n}"); tooltip shows the day label and `formatINR`. A `ViewToggle` button (`aria-label` "Show table" / "Show chart", text "Table" / "Chart") switches to a data table with column headers "Date", "Bookings", "Net revenue" (newest day first).
- `BookingsChart`: title "Paid bookings per day", subtitle "{total} bookings in this period"; a bar chart (neutral colour, integer Y axis); tooltip "{n} booking(s)".
- `DonutChart` "Bookings by status", subtitle "Paid bookings in this period", centre label "Bookings". Slices in this order, only when > 0: "Upcoming" (CONFIRMED), "Completed" (COMPLETED), "Cancel requested" (CANCEL_REQUESTED), "Cancelled" (CANCELLED).
- `DonutChart` "Revenue by place", subtitle "Net of refunds", centre label "Net revenue", values formatted as INR: net per place, only places with value > 0, sorted descending; more than 7 slices fold into 6 plus "Other" (grey). Legend rows show the full place name (never truncated), the value and the percentage; hovering a slice or a legend row highlights it and shows its value and name in the centre. With no data: "No data for this period yet".
- Palette (light / dark) for categorical series: `#257de0 #f47230 #00b894 #f2a600 #ee7fac #008a17 #6a4ce2 #ec4647` / `#338ced #e76624 #00a888 #d28e05 #e24d8b #0aac23 #9887ef #eb6263`; "Other" `#9ca3af` / `#6b7280` (details in DESIGN_PROMPT.md).
- Until mounted (recharts measures its box in the browser), each plot area shows a `Skeleton` filling it (round for the donut); `useChartTheme()` returns `mounted`.

### 14.4 Places `/dashboard/places` (`src/app/dashboard/places/(list)/page.tsx`)

All places newest first, with the count of CONFIRMED or CANCEL_REQUESTED bookings and the schedules. PageHeader "Places", description "Create places, set their prices, hours and off days.", action small button "+ New place" (`/dashboard/places/new`).
- Empty: MapPinned icon, h3 "Create your first place", "A place is anything customers can book: a doctor's consultation, a turf, a studio room…" and a button "+ New place".
- Grid (1/2/3 columns, staggered entrance on mount) of link cards to `/dashboard/places/{id}`: CategoryIcon tile; badge "Live" (success) or "Inactive" (neutral); serif h3 name; category; facts: price (bold), Clock "{N} min", Users "{capacity}/slot", "{n} open days/week"; footer "{n} active bookings" and, on hover, Pencil "Manage".

### 14.5 New place `/dashboard/places/new` and Edit place `/dashboard/places/[id]`

- New: PageHeader "New place", description "Set the basics and pricing. You'll set weekly hours and off days next."; a card with `PlaceForm` initialised with `emptyPlace = { name: "", category: "Hospital / Clinic", description: "", address: "", imageUrl: "", prepNotes: "", priceRupees: 500, slotMinutes: 60, capacity: 1, advanceDays: 30, isActive: true }`.
- Edit: `src/app/dashboard/places/[id]/layout.tsx` runs `requireOwner()` and `getPlaceForOwner(id)` → `notFound()` for unknown ids (real 404); the page repeats both. PageHeader title = place name, description = category, action (only when active) outline small "View public page" with ExternalLink → `/places/{slug}`. `PlaceTabs` (`?tab=details|hours|off`, default details, switching uses `router.replace("?tab=...")` without scrolling): tabs "Details & pricing", "Weekly hours", "Off days"; the active tab has an underline; the content sits in a card.

**PlaceForm** (`src/components/dashboard/place-form.tsx`):
- "Name" (required, placeholder "e.g. Turf A - Floodlit 5-a-side") and "Category" (Dropdown of the 8 CATEGORIES; the Field label names the dropdown).
- "Description" (textarea, 4 rows, required, placeholder "What customers should know: facilities, what to bring, rules…").
- "Address (optional)" (placeholder "Street, area, city") and "Image URL (optional)" (hint "Or paste an https:// link to a photo", placeholder "https://…"; the input shows "" when the current value is an uploaded `/api/uploads/...` URL).
- "Photo": `PhotoUpload`.
- "Preparation notes (optional)" (hint "Shown to customers before they book, e.g. what to bring or how early to arrive.", textarea 3 rows, max 600, placeholder "Please arrive 10 minutes early and bring any previous reports.").
- Numbers: "Price per slot (₹)" (min 1, step 0.01, required), "Slot duration (minutes)" (hint "e.g. 30, 60, 90", min 10, max 720, step 5), "Bookings per slot" (hint "1 = exclusive slot", 1-500), "Book up to (days ahead)" (1-365).
- A bordered row "Accept bookings" with "Inactive places are hidden from customers." and a `Switch` labelled "Accept bookings".
- Footer: on edit a ghost danger "Delete place" (Trash2) on the left; submit "Save changes" (edit) or "Create place" (new).
- Save: POST `/api/owner/places` or PATCH `/api/owner/places/{id}` with the whole form state. Edit success `toast.success("Place updated")` + `router.refresh()`; create success `toast.success("Place created! Now set its weekly hours.")` + `router.push("/dashboard/places/{id}?tab=hours")`. Errors → toast with the API message (e.g. "Upload a photo or use an https:// image link").
- Delete: `confirm("Delete this place? Places with bookings will be deactivated instead.")`; DELETE; non-OK → `toast.warning(error)` (e.g. "This place has bookings, so it was deactivated instead of deleted.") + refresh; OK → `toast.success("Place deleted")` + `router.push("/dashboard/places")`.

**PhotoUpload** (`src/components/dashboard/photo-upload.tsx`): a 160×112 preview (the image with alt "Place photo preview", or an ImagePlus icon); while uploading a shimmering skeleton overlay with `role="status"` and a screen-reader-only "Uploading photo" (no spinner). A hidden file input `id="place-photo"` (`accept="image/jpeg,image/png,image/webp"`) with a label button "Upload photo" / "Replace photo"; when a photo is set, a small "Remove photo" (Trash2) that clears the value (the old file is deleted from B2 when the form is saved). Hint "JPEG, PNG or WebP, up to 5 MB. Real photos of the space build trust." Client check: over 5 MB → `toast.error("Image must be 5 MB or smaller")`. POST multipart `file` to `/api/owner/uploads`; success sets the URL and `toast.success("Photo uploaded")`; error → `toast.error(message || "Upload failed")`. The input is reset after each attempt.

**ScheduleEditor** (`src/components/dashboard/schedule-editor.tsx`): seven rows Sunday..Saturday (missing weekdays default to off 09:00-18:00). Each row: a `Switch` labelled "{Day} open" and the day name; off rows show "Weekly off" in the danger colour; open rows show two time inputs (`aria-label` "Opening time" / "Closing time") separated by "to", "{n} slots of {N} min" (`floor((close - open) / slotMinutes)`), and a "Copy to all" button (Copy icon) that copies this day's times to every open day with `toast.success("Copied {Day}'s hours to all open days")`. Button "Save weekly hours" → PUT `/api/owner/places/{id}/schedule` with `{ days }`; success `toast.success("Weekly hours saved")` + refresh; error toast with the API message (e.g. "Closing time must be after opening time").

**BlockedDates** (`src/components/dashboard/blocked-dates.tsx`): a form with "Date" (DatePicker, `min = today`, placeholder "Choose a date", not clearable), "Reason (shown to customers)" (placeholder "e.g. Diwali holiday, maintenance", max 200) and a button "Block date" (Plus icon). No date → `toast.error("Choose a date to block")`. POST `/api/owner/places/{id}/blocked` with `{ date, reason }`; success `toast.success("Date blocked")`, clears the form, refresh; error toast (e.g. "This date is already blocked"). Note under the form: "Blocking a date stops new bookings for that day. Bookings already confirmed for that day are not cancelled automatically." A grid of upcoming blocked dates (>= today, sorted): CalendarOff tile, `formatDateString(date)`, the reason or "No reason given", and an X button `aria-label="Unblock date"` → DELETE `?date=...`, `toast.success("Date unblocked")`, refresh. None: "No upcoming off days. Customers can book on every open weekday."

### 14.6 Cancellations `/dashboard/tickets?show=open|resolved`

PageHeader "Cancellation tickets", description "Approve to refund the customer through Razorpay (70% if raised more than 1 hour before the slot, otherwise 50%)." Two tabs "Open" and "Resolved" as plain `<a href="/dashboard/tickets?show=open|resolved">` links (full page loads; `aria-current="page"` on the active one) because client-side streaming navigation between them could stall. Open: OPEN tickets oldest first; resolved: the rest newest first; max 100 each, with booking, place, payment and customer.
- Empty: Ticket icon and "No open tickets" / "No resolved tickets yet".
- Each ticket card has `data-ticket="{booking code}"`: the code (mono) and the ticket StatusBadge; "{customer name} · {customer email}"; "{place} · {fmtDate(start)} at {time}"; on the right "Refund ({percent}% of {booking amount})" and the refund amount (large). A muted box: label "Reason", the reason, "Raised {d MMM yyyy, h:mm a}" + " · resolved {d MMM yyyy, h:mm a}" when resolved, and "Your note: {ownerNote}" if any. OPEN tickets show `TicketActions`.
- **TicketActions** (`src/components/dashboard/ticket-actions.tsx`): small success "Approve" (Check) and outline danger "Reject" (X). A Modal titled "Approve cancellation · {code}" or "Reject cancellation · {code}". Approve body: "**{refund}** ({percent}%) will be refunded to the customer through Razorpay and the slot will be released. This can't be undone." Reject body: "The booking will stay confirmed and the customer will get an email." Field "Note to customer (optional)" (textarea, max 500). Buttons ghost "Cancel" and "Approve & refund" (success) / "Reject ticket" (danger). POST `/api/owner/tickets/{id}` with `{ action, note }`. Success: `toast.success("Approved. {refund} refund started.")` or `toast.success("Ticket rejected. The booking stays confirmed.")`, close, refresh. Error (e.g. "Refund failed. Check the Razorpay keys and the payment, then try again.") → toast, modal stays open.

### 14.7 Bookings `/dashboard/bookings`

Filters in the URL: `q`, `status` (one of CONFIRMED, CANCEL_REQUESTED, CANCELLED, PENDING, EXPIRED; anything else or none = every status except EXPIRED), `place` (place id), `from` / `to` (slot dates in the business TZ: `startAt >= fromZonedTime(from 00:00)` and `< fromZonedTime(to + 1 day 00:00)`), `page`. `q` matches `contains` on the booking code, the customer name or the customer email. 20 per page, ordered by slot start descending. `expireStaleHolds()` first.
- PageHeader "Bookings", description "{n} booking(s) found" ("1 booking found").
- FilterBar (search placeholder "Search booking ID, name or email…", `dates`): Dropdown "Status" with options "All", "Confirmed", "Cancel requested", "Cancelled", "Pending", "Expired" (the enum with the first "_" replaced by a space, lower-cased, first letter capitalised); Dropdown "Place" with "All" and every place by name (A-Z).
- Table headers "Booking", "Customer", "Place", "Slot", "Status", "Amount". Cells: the code as a link to `/account/bookings/{id}` and "Booked {d MMM, h:mm a}"; customer name, the email truncated with a Tooltip showing it in full (focusable), and the phone if any; place name; "{EEE d MMM yyyy}" and "{start} - {end}"; `StatusBadge(displayStatus)`; amount.
- Pagination (basePath `/dashboard/bookings`, keeps the other params).

### 14.8 Payments `/dashboard/payments`

Filters `q` and `status` (PAID, PARTIALLY_REFUNDED, REFUNDED, CREATED, FAILED; default every status except CREATED). `q` matches the Razorpay payment id, order id, any booking code or any booking customer's name. 25 per page, newest first. Totals over all payments with `paidAt` set: gross = sum of `amountPaise`, refunded = sum of `refundedPaise`.
- PageHeader "Payments", description "All Razorpay transactions and refunds."
- Three StatCards: "Gross collected" (rupee, "₹"), "Refunded" (ticket, "₹"), "Net revenue" (check, "₹", gross - refunded).
- FilterBar (placeholder "Search payment ID, order ID, booking or customer…"), Dropdown "Status" options "All", "paid", "partially refunded", "refunded", "created", "failed" (lower-case labels).
- Table headers "Date", "Customer", "Booking", "Razorpay IDs", "Status", "Amount". Cells: `paidAt` (or `createdAt`) as "d MMM yyyy" and "h:mm a"; first booking's customer name or "-"; first booking code (mono) plus a pill "+{n} more" when several, and "{place}" + " · {n} slots" when several; payment id (or "-"), order id and "Refund: {refund id}" if any (mono, small); StatusBadge; the amount and, when refunded, "−{refunded}" in the danger colour (a minus sign U+2212).

### 14.9 Customers `/dashboard/customers`

`q` matches name, email or phone (`contains`); 25 per page, newest first; per customer the count and sum of CONFIRMED or CANCEL_REQUESTED bookings (one groupBy).
- PageHeader "Customers", description "{n} registered customer(s)".
- FilterBar (placeholder "Search name, email or phone…", no selects).
- Table headers "Customer", "Phone", "Joined", "Active bookings", "Spent". Cells: initials tile, name and the truncated email with a Tooltip; phone or "-"; `toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })`; count; `formatINR(sum)`.

### 14.10 Messages `/dashboard/messages`

Newest first, max 200. PageHeader "Messages", description "Messages sent from the contact page." Empty: Inbox icon and "No messages yet". Each `MessageItem` (client): a button row with a Mail tile (tinted when unread), the subject (bold when unread), "{name} · {email}" and the date "d MMM, h:mm a". Clicking toggles the message body (whitespace preserved); opening an unread message PATCHes it read and refreshes. Actions: "Reply" (Reply icon, `mailto:{email}?subject=Re: {encoded subject}`) and "Delete" (Trash2) with `confirm("Delete this message?")` → DELETE and refresh. User-supplied text is always rendered as text (React escaping), never as HTML.

### 14.11 FilterBar, Table and Pagination

- **FilterBar** (`src/components/dashboard/filter-bar.tsx`, client, rendered inside `Suspense`): row 1 = a search input (Search icon, `aria-label="Search"`, max 100) and one Dropdown per select (each with an "All" option, value ""); row 2 (only with `dates`, right-aligned) = CalendarRange "Slot date", DatePicker "From date" (placeholder "From", `max` = current `to`), "to", DatePicker "To date" (placeholder "To", `min` = current `from`). A "Clear filters" button (X icon) appears when any param other than `page` is set (in row 1 without dates, in row 2 with dates); it clears the search box and replaces the URL with the bare pathname. Every change builds the new URL from `window.location.search` (the live URL, not a render snapshot, so "Clear" is never undone by a later change), removes `page`, and calls `router.replace(url, { scroll: false })`. The search input is debounced 350 ms.
- **Table** (`src/components/dashboard/table.tsx`): never scrolls sideways. From `xl` a normal table with an uppercase header row (last column right-aligned); below `xl` the header is hidden and each row becomes a card grid (1 / 2 / 3 columns) whose cells show their label from `data-label` via a CSS `::before`. `empty` shows "Nothing to show here yet.".
- **Pagination** (`src/components/dashboard/pagination.tsx`): hidden when there is one page; `<nav aria-label="Pagination">` with "Page {page} of {pages}" and "Prev" / "Next" (chevrons); unavailable directions render as non-link text with `aria-disabled="true"`; links keep the other params and set `page`.

## 15. Shared UI components (behaviour, accessibility, copy)

Visual styling of every component is in DESIGN_PROMPT.md. Behaviour and text:

- **StatusBadge** (`src/components/ui/badge.tsx`): status always shows an icon and a label, never colour alone. Map (status → tone, label, icon): PENDING → warning "Awaiting payment" Clock; CONFIRMED → success "Confirmed" CheckCircle2; CANCEL_REQUESTED → warning "Cancellation requested" AlertTriangle; CANCELLED → danger "Cancelled" XCircle; EXPIRED → neutral "Expired" Ban; COMPLETED → primary "Completed" CheckCircle2; OPEN → warning "Open" CircleDot; APPROVED → success "Approved" CheckCircle2; REJECTED → danger "Rejected" XCircle; CREATED → neutral "Created" Clock; PAID → success "Paid" CheckCircle2; FAILED → danger "Failed" XCircle; PARTIALLY_REFUNDED → primary "Partially refunded" RotateCcw; REFUNDED → primary "Refunded" RotateCcw; unknown → neutral, the raw status, CircleDot. `Badge({ tone = "neutral" })` with tones neutral, primary, success, warning, danger.
- **Button / LinkButton** (`src/components/ui/button.tsx`): variants primary, accent, secondary, outline, ghost, danger, success; sizes sm, md (default), lg, icon; `loading` shows a spinning Loader2 and disables the button. Spinners appear only inside buttons (an action is running), never for loading content. `buttonClasses()` is exported.
- **Input / Textarea / Select / Label / Field** (`src/components/ui/input.tsx`): `Field({ label, hint?, error?, children })` generates an id with `useId`, links the `<label htmlFor>` to the control, and links the hint or error with `aria-describedby` (error also sets `aria-invalid`), so `getByLabel("Email")` works and clicking a label focuses its field. `Select` (native, with an SVG chevron) exists but the app uses `Dropdown`.
- **Card** family (`src/components/ui/card.tsx`): Card, CardHeader, CardTitle, CardDescription, CardContent (simple wrappers).
- **Dropdown** (`src/components/ui/dropdown.tsx`): styled replacement for `<select>`. Props `value, onChange, options: { value, label, hint? }[], placeholder = "Select…", label?, className?, name? (adds a hidden input), icon?, id?`. Trigger button: `aria-haspopup="listbox"`, `aria-expanded`, `aria-controls`, `aria-label="{label}: {selected label or placeholder}"` when `label` is given, visible text "{label}: " (muted) + the selected label. ArrowDown/ArrowUp on the trigger opens it. The list (`role="listbox"`, focused when opened, `aria-activedescendant`) supports ArrowUp/ArrowDown, Home, End, Enter and Space (choose), Escape and Tab (close); closes on outside mousedown; options are `role="option"` with `aria-selected`, an optional hint line, and a Check on the selected one; the active option scrolls into view.
- **DatePicker** (`src/components/ui/date-picker.tsx`): styled replacement for the native date popup; value "YYYY-MM-DD". Props `value, onChange, min?, max?, placeholder = "Pick a date", label?, id?, className?, clearable = true`. Trigger: CalendarDays icon, the value as "27 Nov 2026" (`formatDateString(value, "short", false)`) or the placeholder, `aria-haspopup="dialog"`, `aria-expanded`, `aria-label="{label}: {value or placeholder}"` when `label` is given; when clearable and set, an inner `role="button"` "Clear date" (X) that clears without opening. Popup `role="dialog"` `aria-label={label ?? "Choose a date"}`: month header "{Month} {year}" with "Previous month" / "Next month" buttons, weekday header "Su Mo Tu We Th Fr Sa", day buttons with `data-date`, `aria-pressed` and `aria-label` = long date ("Friday, 27 November 2026"), disabled outside min/max, today ringed; footer "Today" (disabled when today is outside min/max) and, when clearable, "Clear". Closes on outside mousedown, Escape and after picking. Opens on the month of the value, else min, else today (browser local date).
- **Modal** (`src/components/ui/modal.tsx`): portalled to `<body>` (covers the whole screen above sticky headers whatever the parents' transforms), overlay click and Escape close it, `role="dialog"`, `aria-modal="true"`, `aria-label={title}`, an h3 title and a close button `aria-label="Close"`; scrollable content (`data-lenis-prevent`, max 90vh).
- **Tooltip** (`src/components/ui/tooltip.tsx`): replaces the native `title` tooltip. Props `content, side = "right" | "top" | "bottom", children, className?, delay = 120`. Shows on hover and keyboard focus after the delay, closes on leave, blur, Escape and any scroll; `role="tooltip"` portalled to `<body>` with fixed positioning, linked with `aria-describedby` while open.
- **Switch** (`src/components/ui/switch.tsx`): `role="switch"`, `aria-checked`, `aria-label={label}`, `type="button"`.
- **Skeleton** (`src/components/ui/skeleton.tsx`): a `div.skeleton` (shimmer defined in `globals.css`, static under reduced motion) accepting `className` and `style`.
- **Motion helpers** (`src/components/motion/index.tsx`): `Reveal({ delay, y = 16, x = 0, once = true, immediate })` (scroll-in fade; with `immediate` it renders a `div.animate-enter` with `--enter-y` instead, so above-the-fold heroes animate with CSS before JavaScript); `Stagger({ when = "view" | "mount" })` + `StaggerItem`; `Counter({ to, prefix, suffix, decimals })`; `Scribble` (an `<em>` in the accent serif; the `delay` prop is accepted and ignored); `ScrollProgress`; `PageFade` (`div.animate-enter`); `SectionHeading({ eyebrow, title, subtitle, as = "h2" | "h1" })` (centred; `as="h1"` uses immediate CSS entrance).

## 16. Loading skeletons and the 404 architecture

### 16.1 Rules

Every data page has a route `loading.tsx` built from `src/components/skeletons.tsx` (the NavProgress bar still runs on top). A skeleton streams before the page, so a page's own `notFound()` could then only render the 404 view with HTTP status 200. Rules that keep real 404 statuses:
- **Never put a `loading.tsx` above a route that can 404.** Index pages live in route groups so their skeleton covers only themselves: `src/app/(site)/(home)/page.tsx`, `src/app/(site)/places/(list)/page.tsx`, `src/app/(site)/account/bookings/(list)/page.tsx`, `src/app/dashboard/(overview)/page.tsx`, `src/app/dashboard/places/(list)/page.tsx`, each with its `loading.tsx` beside it. There is no `loading.tsx` at the `(site)/`, `dashboard/` or `dashboard/places/` level.
- **Routes that can 404 check in a `layout.tsx`** (a layout above the segment's own `loading.tsx` finishes before streaming starts): `(site)/places/[slug]/layout.tsx` (`getActivePlaceBySlug`; unknown or inactive → `notFound()`), `(site)/account/bookings/[id]/layout.tsx` (`requireUser` + `getBookingDetail`; not the customer's own and not the owner → `notFound()`), `dashboard/places/[id]/layout.tsx` (`requireOwner` + `getPlaceForOwner`). The pages repeat the same checks with the same cached functions (pages never rely on layouts for access).
- `booking/success` reads the payment from the query string, which layouts cannot see; its `loading.tsx` is kept and an invalid link shows the not-found view with status 200 (a private page; Next adds `noindex`). This is the only exception.
- With JavaScript disabled, data pages show their skeleton (the streamed content is swapped in by an inline script); static pages (about, faq, contact, legal, login) render completely. The real `<h1>` is always present in the HTML.

### 16.2 Skeleton kit (`src/components/skeletons.tsx`, no client code)

- `LoadingRegion({ label, className, children })` = `<div role="status" aria-live="polite" aria-busy="true" aria-label={label}>` with an `sr-only` copy of the label and an `aria-hidden` inner wrapper that receives `className` (so `space-y` / grid utilities apply to the shapes). Screen readers hear one "Loading ..." status.
- `SkText({ lines = 2 })` (3.5-unit bars, the last one 2/3 wide when more than one line).
- `SkHero({ center, titleWidth = "w-3/4", subtitle = true })` (accent hairline + label bar, a 48-56px title bar, two subtitle lines).
- `SkPlaceCard` (bordered card, 4:3 picture block, label, title, two lines, footer pair).
- `SkRow({ tile = true })` (bordered row: 56px tile, two lines, trailing pill hidden on mobile).
- Dashboard: `SkPageHeader({ action })`, `SkStatCards({ count = 4 })` (3 → `sm:grid-cols-3`, else `sm:grid-cols-2 xl:grid-cols-4`; label, 36px icon tile, value, hint), `SkFilterBar({ selects = 2, dates })` (44px search + 224px selects; optional right-aligned row with two 192px date pickers), `SkTable({ rows = 8, cols = 6 })` (muted header row; first cell two lines; last cell short and right-aligned), `SkChart` (title, subtitle, 224px plot), `SkForm({ fields = 6 })` (first field full width, label + 44px input pairs, a submit bar).

### 16.3 Route skeletons (each mirrors its page's containers and spacing) and their labels

| Route `loading.tsx` | `LoadingRegion` label | Shapes |
|---|---|---|
| `(site)/(home)` | "Loading home page" | Left: SkHero + 3-row facts list. Right: QuickBook card with place select, 7 day tiles, 8 time tiles and the receipt footer |
| `(site)/places/(list)` | "Loading places" | Centred SkHero, search bar, 6 category pills (widths 64, 96, 80, 112, 72, 88 px), 6 SkPlaceCards in the 1/2/3-column grid |
| `(site)/places/[slug]` | "Loading place" | SkHero + 4 facts; photo + 7-row hours card; booking card with a 35-tile month grid, 12 slot tiles and the summary card |
| `(site)/account/bookings/(list)` | "Loading your bookings" | Title, subtitle, tabs bar, 4 SkRows |
| `(site)/account/bookings/[id]` | "Loading booking" | Header with ID and status pill, title lines, 2×2 info grid with icon tiles, action bar |
| `(site)/account/profile` | "Loading profile" | 64px avatar + two name lines, SkForm with 5 fields |
| `(site)/booking/success` | "Confirming your booking" | Round 80px check, title, line, 3 summary rows, button |
| `dashboard/(overview)` | "Loading dashboard" | Banner card (date line, greeting bar, text line, two buttons), SkStatCards(4), a right-aligned range filter bar, two SkCharts side by side from `xl` (`xl:grid-cols-2`), then two SkCharts full width, and a schedule card with 4 rows. This matches the real chart layout (no 2/3 + 1/3 split) |
| `dashboard/bookings` | "Loading bookings" | SkPageHeader, SkFilterBar(2 selects, dates), SkTable 8×6 |
| `dashboard/customers` | "Loading customers" | SkPageHeader, SkFilterBar(0), SkTable 8×5 |
| `dashboard/payments` | "Loading payments" | SkPageHeader, SkStatCards(3), SkFilterBar(1), SkTable 8×6 |
| `dashboard/messages` | "Loading messages" | SkPageHeader, 5 SkRows without tile |
| `dashboard/tickets` | "Loading cancellation tickets" | SkPageHeader, tab bar, 3 ticket cards with two action buttons |
| `dashboard/places/(list)` | "Loading places" | SkPageHeader with action, 6 cards (icon tile, status pill, title, two lines, 3 facts) |
| `dashboard/places/[id]` | "Loading place" | SkPageHeader with action, tab bar, SkForm(8) |
| `dashboard/places/new` | "Loading form" | SkPageHeader, SkForm(8) |

### 16.4 Inline skeletons

Slot grids (BookingWidget 9 tiles, QuickBook 8 tiles) and the navbar session area use skeletons; dashboard charts show a Skeleton filling the plot area (round for the donut) until mounted; the photo upload shows a shimmering overlay with `role="status"` and "Uploading photo".

## 17. Performance rules

- **CSS entrance animations, not JavaScript, for anything above the fold**: `@keyframes enter { from { opacity: 0; transform: translateY(var(--enter-y, 14px)); } to { opacity: 1; transform: none; } }`, `.animate-enter { animation: enter 0.5s cubic-bezier(0.22, 1, 0.36, 1) backwards; }` and `.enter-stagger > *` (0.45 s, `--enter-y: 16px`, delays 0, 70, 140, 210, 280, 350, then 420 ms) in `globals.css`. Used by the navbar, page templates (`PageFade`), `Reveal immediate` heroes, `SectionHeading as="h1"`, and the auth forms. They start at first paint, so headings are visible before JavaScript loads (fast Largest Contentful Paint, and the pages work without JavaScript). Fill mode `backwards` (not `both`): nothing stays applied afterwards, because a leftover transform would make the element the containing block of every `position: fixed` child (dialogs, overlays). Under `prefers-reduced-motion: reduce` all animations and transitions run in 0.01 ms.
- Below-the-fold reveals use framer-motion `whileInView` (`Reveal`, `Stagger`).
- **Lazy Razorpay script** (12.1): never requested on page load; requested exactly once after the first slot is picked.
- Popular places on the home page are limited to 4 (one groupBy query).
- Slot availability: one groupBy per request; next opening: one groupBy for the whole window.
- Uploaded photos: immutable caching (1 year) and an in-memory LRU cache in the app.
- `React cache()` dedupes the layout and page queries.
- Measured with Lighthouse 12 mobile with real throttling on a production build (`npx lighthouse <url> --throttling-method=devtools --only-categories=performance`, Chrome path in `CHROME_PATH`; Windows command in 2.7): home 92-97 (LCP 1.8-3.0 s); about, faq, login, places and the place page 98 (LCP 1.7-1.8 s), up from 78-87 (LCP 3.8-4.9 s) before these fixes; total blocking time 110-140 ms; CLS 0. The e2e performance budget requires `/`, `/places` and `/places/green-turf-arena` to finish loading in under 4,000 ms.

## 18. Security hardening checklist

- Passwords: bcrypt cost 12, 8+ characters with a letter and a digit, max 72 bytes; constant-time login (dummy hash with the same cost); login rate limited per IP (30/15 min) and per email (8/15 min). Owner seed requires 12+ characters with upper, lower and digit, and refuses the example values and `@example.com`.
- Sessions: JWT cookies (HttpOnly, SameSite=Lax, Secure on https), 14 days; `sessionVersion` bump on password change or reset signs out every other session within 60 s; deleted users lose their session; roles refreshed every 60 s.
- Access: middleware for pages; every API checks its own auth (`userOrThrow` / `ownerOrThrow`); every dashboard page calls `requireOwner()` itself; IDOR checks on cancel (booking owner), verify (payment owner), booking detail and booking success pages. Owners cannot book. Registration and Google never create owners; the owner cannot sign in with Google; Google requires `email_verified === true`.
- CSRF: middleware Origin/Referer check on every state-changing API request (webhook and NextAuth exempt), plus SameSite=Lax cookies.
- Open redirects: `safeRedirectPath` on login/register callback URLs; NextAuth `redirect` callback same-origin only.
- Payments: HMAC-SHA256 signature checks with `timingSafeEqual`, failing closed without a secret; webhook amount and currency check; prices only from the server; idempotent confirmation with an atomic claim; atomic ticket claim (no double refunds); failed automatic refunds recorded ("Refund pending:") and listed for the owner; the manual "Mark refunded" is claimed atomically.
- Double booking: unique index `(placeId, startAt, seat)`, optimistic seat allocation with retries, all-or-nothing multi-slot holds, per-customer hold cap (20) and per-IP booking limit (40/10 min).
- Input: zod on every endpoint with unknown keys stripped; request bodies capped while reading (64 KB JSON, 256 KB webhook, 5 MB + 64 KB uploads) even without Content-Length; `https://` or own-upload image URLs only; uploads checked by magic bytes and stored under random names; served uploads sandboxed (`default-src 'none'; sandbox`, nosniff, CORP same-origin).
- Output: React escapes all user text; emails escape every dynamic value; errors never expose stack traces, Prisma messages or gateway details (generic 500 and 502 messages).
- Abuse limits: register, forgot password (IP + silent per email), reset password, contact (+ honeypot), booking (user + IP), cancel, verify, profile, slots API, photo downloads from B2, uploads, live streams (60/min per IP, 6 open per IP, 2,000 total, 30-minute lifetime).
- Reset tokens: 32 random bytes, only the SHA-256 stored, 30-minute expiry, single use (atomic claim), only the newest link works, no account enumeration.
- Emails: queued with retries; bodies (reset links, personal data) cleared after sending; production never logs bodies; SMTP with STARTTLS required on 587.
- Headers: CSP, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, COOP, HSTS (production), no `X-Powered-By`, `no-store` on API responses.
- Secrets: `NEXTAUTH_SECRET` required in production; the Razorpay key secret never reaches the browser; `.env*` git-ignored; the demo seed refuses production and Postgres unless `ALLOW_DEMO_SEED=1`; the e2e config blanks SMTP and B2 so tests never send email or touch the real bucket; `docker-compose.yml` binds Postgres to 127.0.0.1 only.
- Dependencies: `npm audit` reports 0 vulnerabilities thanks to the `overrides`. Accepted residual risks (documented): PostCSS inside Next (build-time only; fixed in Next 16) and the Prisma CLI config packages (build and migrate time only). Run `npm audit --omit=dev` before releases.

## 19. Tests

Commands: `npm run test` (Vitest: unit + integration), `npm run test:unit`, `npm run test:integration`, `npm run test:e2e` (Playwright), `npm run test:all` (typecheck, lint, Vitest, Playwright). After any test run, delete the temporary artifacts (`test-results`, `playwright-report`, `.next-e2e`, `prisma/e2e.db`, `prisma/test.db`, `tsconfig.tsbuildinfo`; Windows commands in 2.7).

### 19.1 Configuration and helpers

- `vitest.config.mts` (4.4): alias `@` → `src` at the root and in each project. Project **unit**: `tests/unit/**/*.test.ts`, node environment. Project **integration**: `tests/integration/**/*.test.ts`, node, `globalSetup: tests/helpers/global-setup.ts`, `setupFiles: tests/helpers/integration-setup.ts`, `fileParallelism: false` (one SQLite file shared, files run one after another), `testTimeout: 30_000`, `hookTimeout: 60_000`, env `DATABASE_URL=file:./test.db`, `NEXTAUTH_SECRET=test-secret`, `RAZORPAY_KEY_ID=rzp_test_key`, `RAZORPAY_KEY_SECRET=test_key_secret`, `RAZORPAY_WEBHOOK_SECRET=test_webhook_secret`, `BUSINESS_TIMEZONE=Asia/Kolkata`, `SLOT_HOLD_MINUTES=10`, `TRUSTED_PROXY_COUNT=0`.
- `tests/helpers/global-setup.ts`: deletes `prisma/test.db` (and `-journal`), runs `npx prisma migrate deploy` with `DATABASE_URL=file:./test.db` (real migrations), and deletes the database again in teardown.
- `tests/helpers/integration-setup.ts`: mocks the Razorpay SDK through `@/lib/razorpay` (`razorpay()` returns `rzp` with `orders.create` → `{ id: "order_<random>", amount, currency: "INR" }` and `payments.refund` → `{ id: "rfnd_<random>", amount }`, both `vi.fn`; the signature helpers stay real); mocks only `sendMail` in `@/lib/mail` (captures `{ to, subject, body: html, text }` in `sentMail`; the rest of the outbox stays real); mocks `@/lib/session` (`apiUser`, `getSession`, `requireUser`, `requireOwner`) controlled by `setSessionUser(user | null)`.
- `tests/helpers/factories.ts`: `resetDb()` (resets rate limits and deletes every table in FK-safe order), `PASSWORD = "Passw0rd!x"` (bcrypt cost 4 for speed), `makeUser(role = "CUSTOMER", { email?, name? })` (emails `u{uid}@test.local`, names `User {uid}`), `makePlace({ capacity?, pricePaise = 50000, isActive = true, slotMinutes = 60 })` (category "Sports Ground", description "Test place for automated tests", advanceDays 30, open every day 06:00-22:00), `futureSlots(place, daysAhead = 3, count = 3)` (ISO starts of real slots), `jsonRequest(url, body?, { method?, headers? })` (a `Request` to `http://localhost:3000{url}` with `content-type: application/json`, `origin: http://localhost:3000`, `host: localhost:3000`, `x-forwarded-for: 10.0.0.1`), `ctx(id)` (`{ params: Promise.resolve({ id }) }`).
- `playwright.config.ts` (4.5): `testDir: tests/e2e`, `outputDir: test-results`, timeout 45 s, expect timeout 10 s, one worker, not parallel, retries 1 on CI, reporters list + html (never opened), `globalSetup: tests/e2e/global-setup.ts`, `baseURL http://localhost:3200`, `channel: "chrome"`, traces retained and screenshots on failure. Projects: **desktop** (Desktop Chrome, 1440×900, ignores `responsive.spec.ts`) and **mobile** (Pixel 7, only `responsive.spec.ts`). Web server: `node tests/e2e/prepare-db.mjs && npx next build && npx next start -p 3200` with `E2E_ENV` (production mode, `NEXT_DIST_DIR=.next-e2e`, `DATABASE_URL=file:./e2e.db`, test-only secrets `e2e-secret-not-for-production`, `rzp_test_e2e` / `e2e_key_secret` / `e2e_webhook_secret`, owner `E2E Owner` / `owner@e2e.test` / `Owner123pass`, blank `SMTP_HOST`, `SMTP_USER`, every `B2_*`, Google and `ALLOW_DEMO_SEED=1`, `NEXT_TELEMETRY_DISABLED=1`), ready URL `/about`, timeout 400 s, reuses a running server except on CI. (The e2e owner password "Owner123pass" passes the seed's strength rule: 12 characters, upper, lower, digit.)
- `tests/e2e/prepare-db.mjs`: deletes `prisma/e2e.db` (+ journal), runs `npx prisma migrate deploy`, `npx tsx prisma/seed.ts`, `npx tsx prisma/seed-demo.ts` with the e2e environment.
- `tests/e2e/global-setup.ts`: logs in once as the owner and as `customer@demo.local` in Chrome and saves the storage states to `test-results/.auth/owner.json` and `customer.json` (so tests do not hammer the rate-limited login).
- `tests/e2e/helpers.ts`: `DB_FILE` = absolute `prisma/e2e.db`; `db` = a PrismaClient on `file:${DB_FILE with backslashes replaced by forward slashes}` (identical URL on Windows and Linux); `OWNER`, `CUSTOMER = { email: "customer@demo.local", password: "Demo@1234" }`, `STATE` paths; `sign(data, secret = e2e key secret)` (HMAC-SHA256 hex); `dateAhead(min, weekdaysOnly = false)` (a YYYY-MM-DD date in IST at least `min` days ahead, skipping weekends when asked; tests open places with `?date=` so they never depend on how many days are left in the month); `login(page, email, password)`; `settle(page)` (network idle + 300 ms); `expectNoHorizontalScroll(page)` (scrollWidth - clientWidth ≤ 1).
- Exact source of these helper files: Appendix C.

### 19.2 Unit tests (`tests/unit`)

- `policy.test.ts` (mocks prisma and mail): `refundPercentFor` 61 min and 7 days → 70; 60 min and 1 min → 50. `displayStatus`: past CONFIRMED → COMPLETED; future CONFIRMED stays; past CANCELLED stays.
- `razorpay-signature.test.ts` (secrets `unit_secret` / `unit_webhook`): valid checkout signature accepted; changed order id, payment id, one changed hex character, or "short" rejected; signature made with another secret rejected. Webhook: exact raw body accepted; body + " " rejected; no webhook secret → false even for an empty-key HMAC.
- `security.test.ts`: `rateLimit` allows 3 then blocks with `retryAfterSec` 60; resets after the window; keys are independent. `safeRedirectPath` keeps `/account/bookings` and `/places/x?y=1#z`, rejects `https://evil.com`, `//evil.com`, `/\evil.com`, `\\evil.com`, `javascript:alert(1)`, `%2F%2Fevil.com`, `/%5Cevil.com`, `http:/evil.com`, ` //evil.com`, `/foo\u0000bar`, "", null, undefined (fallback "/safe"). `escapeHtml` escapes `<img src=x onerror="alert('1')">&` to `&lt;img src=x onerror=&quot;alert(&#39;1&#39;)&quot;&gt;&amp;` and handles null, undefined, numbers. `isSameOriginRequest`: GET without origin allowed; same-origin POST allowed; Referer fallback; cross-site blocked; lookalike `app.test.evil.com` blocked; no origin and no referer blocked; origin "null" blocked. `isStrongPassword` accepts `Passw0rd`, `abcdefg1`, `1234567a`; rejects `short1`, `abcdefgh`, `12345678`, a 82-character password. `clientIp`: right-most hop by default; skips one trusted proxy; never past the first hop; plain objects and `x-real-ip`; undefined → "unknown".
- `slots.test.ts` (mocks prisma): `weekdayOf("2026-11-26")` = 4, `("2026-11-29")` = 0; `addDaysToDateString` crosses year end, leap day 2028-02-29 and month start backwards. `generateSlotTimes` with 09:00-12:00, 60 min → 3 slots, first `2026-12-01T03:30:00.000Z` (09:00 IST), last ends `06:30Z`; 90 min → 2 (trailing slot dropped); Sunday off → []. `dateClosedReason`: yesterday /passed/, beyond 5-day window /5 days/, blocked date → its reason "Diwali", Sunday /off/i. `isValidSlot` accepts a real start, rejects +1 minute and midnight.
- `uploads.test.ts`: `sniffImage` detects JPEG, PNG, WebP; rejects `<svg onload=alert(1)>`, `GIF89a...`, `<?php ...?>`, empty. `UPLOAD_NAME` accepts 32 hex + ".jpg"; rejects `../.env`, `..%2F.env`, `.svg`, 31 characters, traversal, upper case. `placeSchema` image URL accepts `/api/uploads/<32 b>.webp` and `https://example.com/a.jpg`, rejects `/api/uploads/../../.env`; prep notes of 601 characters rejected.
- `utils.test.ts`: `formatINR(49900)` "₹499", `(34930)` "₹349.30", `(10000000)` "₹1,00,000"; `slugify("  Turf A - Floodlit 5-a-side! ")` "turf-a-floodlit-5-a-side", `slugify("<script>alert(1)</script>")` "script-alert-1-script", 100 x's → length 60; 2000 booking codes are unique and match `/^BK-[A-HJ-NP-Z2-9]{8}$/`; `initials("Rupak Kumar Das")` "RK", `initials(undefined)` "U".
- `validation.test.ts`: valid place accepted; rejects `javascript:` image, `http://` image, `data:` image, image with quotes, unknown category, zero price, negative capacity, 5-minute slot, 30.5-minute slot, 1000-day window; unknown fields `id` and `pricePaise` stripped. Schedule: 7 valid days accepted; closing before opening rejected; "25:00" and 6 days rejected. Blocked: 2028-02-29 accepted; 2027-02-29, 2026-13-01, 2026-1-1, "tomorrow" rejected. Email normalised `"  Foo@Example.COM "` → `foo@example.com`; HTML name rejected; "call me" phone rejected; `+91 98765-43210` accepted.

### 19.3 Integration tests (`tests/integration`, real SQLite `prisma/test.db`, Razorpay and session mocked)

- `booking-engine.test.ts`:
  - holds & orders: holds every selected slot and creates ONE Razorpay order for the total (3 × 40000 = 120000, INR, all PENDING, payment owned by the customer); uses the server-side price only; de-duplicates repeated slots; all-or-nothing when one slot is taken; rejects invalid, past, off-schedule and inactive-place slots; rejects more than 10 slots; caps unpaid holds per customer across places (`MAX_ACTIVE_HOLDS_PER_CUSTOMER`, 429); releases the customer's own earlier holds on the same place when they re-pick; releases seats and hides the gateway error when order creation fails (502 generic message); expired holds free their seats.
  - double-booking under concurrency: 12 simultaneous customers → exactly 1 hold on a capacity-1 slot; capacity 3 → exactly 3 bookings with distinct seats.
  - stress: 40 customers racing for a 5-seat slot → exactly 5 holds, every other error is "fully booked" or "high demand"; overlapping multi-slot orders racing never oversell any slot.
  - payment confirmation: confirms all bookings of the order and emails the customer once; idempotent with verify and webhook racing (3 parallel calls); re-allocates a seat when the hold expired but the slot is still free; auto-refunds only the slots taken meanwhile (partial refund, PARTIALLY_REFUNDED, note); unknown orders rejected (404).
  - cancellation tickets: 70% locked more than 1 hour ahead, refunded on approval (refund call amount, payment refundedPaise, booking CANCELLED, seat released, approval email contains the escaped owner note); 50% inside the last hour; refunds accumulate across several approved slots of one payment (REFUNDED when fully refunded); only the booking's owner can raise a ticket, only once, only before the slot starts; cannot cancel a started or unpaid slot; a failed refund leaves the ticket OPEN (no money lost, retry possible); three parallel approve clicks refund only once; rejecting keeps the booking CONFIRMED.
- `api-routes.test.ts` (calls the route handlers directly with `jsonRequest`):
  - authorization matrix: anonymous 401 on every owner endpoint; customers 403 on every owner endpoint; anonymous cannot book, cancel, verify or edit a profile (401); owners cannot book (403); a customer cannot cancel someone else's booking (404) or confirm someone else's order (404).
  - owner place management: creates, updates and deactivates places and validates input (400 messages); unknown place ids → 404 without internals; a place with bookings is deactivated, not deleted (409); weekly hours and blocked dates change the slots API's availability.
  - registration & login: hashed password and normalised email; `role: "OWNER"` in the body is ignored; weak passwords, bad emails and HTML names rejected; registrations rate-limited per IP (6th → 429); `verifyCredentials` correct / wrong / unknown, then "TooManyAttempts"; session revoked after a password change (jwt callback with an old `sv` clears the id); the redirect callback never leaves the site.
  - password reset: same response for known and unknown emails; only the SHA-256 is stored, the token works once and old sessions are revoked (`sessionVersion` bumped); only the newest link works and expired links fail; the user's name is escaped in the email HTML.
  - profile: changing the password requires the current one and bumps `sessionVersion`; role and email cannot be changed.
  - booking & payment endpoints: full happy path hold → verify (real signature) → cancel ticket; forged checkout signature rejected (400); malformed JSON and oversized bodies rejected (400 / 413); booking attempts rate-limited per customer (429); slots API validates the date (400) and hides inactive places (404); unexpected errors return a generic 500 without internals.
  - Razorpay webhook: valid `payment.captured` confirms; invalid signature 400; amount mismatch ignored (still PENDING); `payment.failed` marks FAILED and unknown orders are safe (200).
  - contact: stores valid messages, silently drops honeypot spam, rate-limits (429).
- `live.test.ts`: a hold publishes place "held" with the date, a payment publishes "booked" with `{ count: 1, customerName }`; a cancellation request publishes owner "ticket" and approval publishes place "cancelled"; an owner schedule edit (PUT through the route) publishes "place-updated" with `dates: []`; viewer-aware availability: a customer's own unpaid hold shows as available to them and taken for others, also through the slots API for the logged-in viewer.
- `outbox.test.ts` (uses the real module via `vi.importActual("@/lib/mail")` and `__setTransport` with a mock `sendMail`): `sendMail` queues and delivery sends once with the HTML and text versions, then `status SENT`, `attempts 1`, `body ""`, `text ""`, `sentAt` set; a failure is retried only when due (not immediately); after 5 attempts the email is FAILED; never sends a row claimed by another sender and recovers one whose lock expired; parallel `processOutbox` runs deliver each email exactly once; in production without SMTP (`__setTransport(null)`, `NODE_ENV` stubbed) one run marks the email FAILED with `lastError` matching /not configured/ (no retries); `retryFailedEmails` re-queues and sends. Endpoints: retry endpoint 401 anonymous, 403 customer, 200 owner with `{ requeued }`; cron endpoint 404 without `CRON_SECRET`, 401 with a missing or wrong secret, 200 with the right one.
- `photo-storage.test.ts` (an in-memory versioned fake bucket handling Put, Get, ListObjectVersions and Delete, passed to `__setB2`): the upload endpoint stores `places/<name>` with the right content type and the photo is served back by `/api/uploads/[name]`; deleting a place deletes its photo including every stored version; replacing and then removing the photo deletes the old ones; saving with the same photo keeps it; a photo another place still uses is kept; a place with bookings (409, deactivated) keeps its photo; external https URLs are never touched and B2 errors do not fail the delete; a deleted photo is evicted from the in-memory cache; without B2 configured, uploads are refused with "Photo storage is not configured" and nothing is served.
- `security-hardening.test.ts`: chunked bodies without Content-Length over the cap get 413 (`readBodyCapped`, a JSON endpoint, the webhook); the checkout signature fails closed without a secret (an empty-key HMAC is refused); SSE allows 6 streams per IP, refuses the 7th (429), leaves other IPs alone and frees a slot on abort; 6 accounts from one IP each trying 10 single-slot holds (60 requests, capacity-500 place): exactly 40 succeed and the rest include 429s; a failed automatic refund leaves a "Refund pending" CANCELLED booking, customers get 403 on the refunded endpoint, two parallel owner clicks give 200 + 409 and the payment becomes REFUNDED; the endpoint 404s for bookings that do not need a manual refund; Google sign-in refuses a missing or false `email_verified` and refuses owner accounts (returns "/login?error=OwnerPasswordOnly"); every file `src/app/dashboard/**/page.tsx` contains `await requireOwner()`; booking codes keep their format and use the full alphabet.

### 19.4 End-to-end tests (`tests/e2e`, Playwright in Chrome against the isolated server on :3200)

`public.spec.ts`:
- Each of `/` (h1 /Book your next appointment/), `/places` (/Find a place/), `/about` (/We make booking/), `/faq` (/We.ve got answers/), `/contact` (/hear from you/), `/legal/terms`, `/legal/privacy`, `/legal/refund`, `/login` (/Welcome back/), `/register` (/Create your account/), `/forgot-password` (/Forgot password/) answers 200, its first h1 contains the text, and no page errors occur.
- `/does-not-exist` answers 404 and shows "This page wandered off".
- Navbar "FAQ" and "Book" links navigate.
- Theme toggle: "Switch to dark mode" adds `dark` to `<html>`, it persists after reload, "Switch to light mode" removes it.
- Places search "podcast" shows "Echo Podcast Studio" and hides Green Turf; category "Fitness" shows "PowerFit Morning Yoga"; "zzzz-nothing" shows "No places found".
- Inactive places: "Smile Dental" absent from `/places` and `/places/smile-dental-checkup` answers 404.
- Place page shows "Opening hours", "Upcoming closures" and slot buttons after picking a date.
- Logged out: picking a slot and clicking "Pay ₹..." goes to `/login?callbackUrl=%2Fplaces%2Fgreen-turf-arena...`.
- The Razorpay script is not requested on page load (network idle) and is requested exactly once after a slot is picked.
- With JavaScript disabled, the h1 of `/about`, `/faq`, `/contact`, `/login` is visible and no ancestor has opacity below 1; the raw HTML of `/`, `/places` and the Green Turf page contains an `<h1>` with the real heading.
- A loading skeleton (status "Loading places") shows while navigation data is held back (2.5 s delay on `_rsc` requests), then the h1 "book it" appears and the status disappears.
- `/places/not-a-real-place` and `/places/smile-dental-check-up` answer 404.
- "Back" returns to `/`; after scrolling, "Scroll to top" brings `scrollY` under 50.
- Contact form fills Name, Email, Subject, Message, clicks "Send message" and sees "Message sent!".
- Performance budget: `/`, `/places`, `/places/green-turf-arena` load in under 4,000 ms.

`auth.spec.ts`: register a new customer (Full name, Email, Password, Confirm password, "Create account") → `/account/bookings` with h1 "My bookings"; weak password "onlyletters" shows a toast containing "include a letter and a number" and stays on `/register`; wrong password shows "Invalid email or password"; the owner logs in and sees an h1 matching "Good (morning|afternoon|evening)"; `/account/profile` redirects to `/login?callbackUrl=` and back after login; `callbackUrl=https://evil.example/phish` ends on `localhost:3200/account/bookings`; as a customer, `/dashboard` redirects to `/`; logout: click the account button (name /Demo/), the `menu` is visible, click its "Log out", "Log in" link appears and `/account/bookings` redirects to `/login`.

`booking.spec.ts` (Razorpay simulated only at the edges: the checkout script is blocked; `window.Razorpay` is a stub whose `open()` signs `"{order}|{payment}"` through an exposed `__e2eSign` function and calls the handler; `POST /api/bookings` is answered by the test, which creates real PENDING rows with codes `BK-E2E...` and a Payment in the e2e database; verification and confirmation run for real on the server):
- Full journey on Focus Meeting Room opened with `?date=` a weekday at least 3 days ahead: the date button is pressed; select 3 free slots, deselect the third; "2 × ₹400" and an enabled "Pay ₹800"; pay → `/booking/success?payment=` with "2 slots confirmed"; both bookings CONFIRMED in the database; open the first booking, "Request cancellation" shows "you'll get ₹280 back (70% of ₹400)"; reason "Meeting moved online", "Raise ticket" → "Cancellation ticket" and "Cancellation requested" visible.
- My bookings tabs "Upcoming", "Past", "Cancelled" each show rows or "No ... bookings".
- Another customer's booking answers 404.
- Owner: the ticket card (`[data-ticket]` with the reason) → "Approve" → "Approve & refund" fails with "Refund failed" (fake keys) and the ticket stays; "Reject" with note "Sorry, too close to the date" → "Reject ticket" → "Ticket rejected" and the card disappears.

`owner.spec.ts` (owner storage state):
- Overview: h1 greeting; headings "Net revenue", "Paid bookings per day", "Bookings by status", "Revenue by place"; no "+ New place" link; recharts area, bar and pie sectors visible; the full name "Green Turf Arena - 5-a-side" in the legend; "View website" has no `target="_blank"`; radio "7 days" becomes checked; "Show table" shows a "Net revenue" column header.
- Create a place: Name, Category Dropdown option "Fitness", Description, "Price per slot (₹)" 350, "Slot duration (minutes)" 45, "Create place" → `?tab=hours`; switch "Sunday open", "Save weekly hours" → "Weekly hours saved"; "Off days" tab, open the "Date" picker, "Next month", the 15th, reason "Test holiday", "Block date" → listed; database has category Fitness, 35000 paise, 45 min, Sunday open, the 15th blocked with the reason.
- Unsafe image URL `javascript:alert(document.cookie)` → error mentioning "https:// link".
- Bookings filters: "Status:" dropdown (listbox) → "Cancelled" → URL `status=CANCELLED` and the first row says "Cancelled"; wait for the page to settle; keyboard on the "Place:" dropdown (ArrowDown opens, ArrowDown, Enter) → `place=` in the URL; "Clear filters"; search "BK-DEMO0001" → `q=` and exactly one row; the "From date" picker sits below the search box and its "Today" sets `from=`; no horizontal overflow.
- Tickets (Approve buttons; "Resolved" link shows Approved/Rejected), payments ("Gross collected" `.first()` and rows), customers ("customer@demo.local" `.first()`, since a resting mouse can open an email tooltip repeating the text), messages (open "Parking at Green Turf" and see its text).
- Skeleton "Loading bookings" while navigation data is held back, then the h1 "Bookings"; `/dashboard/places/not-a-real-id` answers 404.

`security.spec.ts`: CSP contains `frame-ancestors 'none'` and `object-src 'none'` and no `unsafe-eval` (production build); `X-Frame-Options: DENY`, nosniff, referrer policy, HSTS, no `x-powered-by`; API `cache-control` contains `no-store`; the session cookie is HttpOnly and SameSite Lax; a cross-site POST to `/api/contact` (origin `https://evil.example`) gets 403; anonymous POST `/api/bookings`, POST `/api/owner/places`, PATCH `/api/profile` get 401; a customer gets 403 on `/api/owner/places`; stored XSS: a subject `<img src=x onerror="window.__xss=1">Hello` and message `<script>window.__xss=1</script> message body` are shown as text in the owner's Messages and nothing executes; login is rate-limited within 10 failed attempts ("Too many login attempts"); a forged reset token gets 400; every stored password hash matches `/^\$2[aby]\$/`.

`a11y.spec.ts`: axe (`@axe-core/playwright`) with tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `reducedMotion: "reduce"`; zero serious or critical violations on `/`, `/places`, `/places/green-turf-arena`, `/about`, `/faq`, `/contact`, `/login`, `/register`, `/legal/refund` in light and dark colour schemes, and as the owner on `/dashboard`, `/dashboard/bookings`, `/dashboard/places/new`, `/dashboard/tickets`.

`responsive.spec.ts` runs in four device projects: `mobile` (Pixel 7, 412x915), `small-phone` (iPhone SE settings at 320x568, Chrome), `landscape-phone` (Pixel 7 landscape) and `tablet` (iPad gen 7, 810x1080, Chrome), all with mobile emulation, touch and reduced motion. Every check uses `expectNoHorizontalScroll(page)`, which asserts that the document does not scroll sideways AND that `elementsPastTheEdge(page)` is empty. The second check matters because `html, body { overflow-x: clip }` hides overflow instead of scrolling: it lists visible elements whose box extends past the left or right edge, skipping elements inside horizontal scroll/clip containers, fixed layers, `.sr-only`/`aria-hidden` content and anything still invisible (an ancestor with opacity below 0.05, e.g. waiting for a scroll-triggered entrance). Tests:
- public pages fit the screen: `/`, `/places`, `/places/green-turf-arena`, `/about`, `/faq`, `/contact`, `/login`, `/register`, `/forgot-password`, `/legal/terms`, `/legal/refund`; the mobile menu ("Toggle menu") opens and its "Contact" link navigates to `/contact` (skipped when the desktop navigation is shown at that width);
- customer pages fit: `/account/bookings`, `/account/profile`; a confirmed future booking's detail page fits and its "Request cancellation" dialog lies fully inside the viewport;
- on phones the "Scroll to top" button never overlaps the mobile "Pay ₹..." bar (Focus Meeting Room with `?date=` a weekday 3+ days ahead, one slot selected, scrolled down; skipped when there is no scroll-to-top button);
- owner pages fit: `/dashboard`, `/dashboard/places`, `/dashboard/places/new`, `/dashboard/bookings`, `/dashboard/tickets`, `/dashboard/payments`, `/dashboard/customers`, `/dashboard/messages`, and the place editor's three tabs (details, `?tab=hours`, `?tab=off`);
- dialogs sit above the sticky dashboard header: after clicking the first "Approve" on `/dashboard/tickets`, `document.elementFromPoint` at the dialog title returns an element inside the dialog.
Full run: 176 tests pass (2 skipped by design) across the five projects.

## 20. Project file tree

Every file of the project (excluding `node_modules`, build output, databases and `.env`), each with its purpose. Names are case-sensitive on Linux: keep them exactly.

```
.env.example                      Example environment (section 5.1); copy to .env
.gitattributes                    Forces LF line endings (migration checksums), binary types
.gitignore                        Ignores deps, builds, env files, databases, test artifacts
README.md                         Human overview: stack, setup, Razorpay/Mailjet/B2 setup, security, testing
docker-compose.yml                Optional local PostgreSQL 16 (127.0.0.1:5432)
eslint.config.mjs                 ESLint flat config (next/core-web-vitals + next/typescript) and ignores
next-env.d.ts                     Generated Next.js type references (git-ignored)
next.config.ts                    Security headers, CSP, photo headers, distDir, poweredByHeader off
package.json                      Scripts, dependencies, overrides, prisma seed command
package-lock.json                 Exact dependency tree (copy it for identical versions)
playwright.config.ts              E2E config, isolated server on :3200, E2E_ENV
postcss.config.mjs                Tailwind v4 PostCSS plugin
tsconfig.json                     Strict TypeScript, "@/*" path alias
vitest.config.mts                 Unit and integration test projects
public/                           Empty folder (no static assets)

prisma/schema.prisma              Data model (section 6.1)
prisma/seed.ts                    Owner account seed (npm run db:seed)
prisma/seed-demo.ts               Demo data seed (npm run db:seed:demo)
prisma/migrations/migration_lock.toml                       Provider lock (sqlite)
prisma/migrations/20261126105547_init/migration.sql         Initial tables
prisma/migrations/20261126120000_multi_slot_payments/migration.sql  One payment for many bookings (+ backfill)
prisma/migrations/20261126130000_session_version/migration.sql      User.sessionVersion
prisma/migrations/20261127090000_place_prep_notes/migration.sql     Place.prepNotes
prisma/migrations/20261127120000_email_outbox/migration.sql         EmailOutbox table
prisma/migrations/20261127150000_email_text/migration.sql           EmailOutbox.text
(prisma/dev.db                    Local SQLite database, created by migrate deploy, git-ignored)

prompts/DESIGN_PROMPT.md          Visual design specification (kept up to date)
prompts/FEATURE_PROMPT.md         This functional specification (kept up to date)

src/middleware.ts                 CSRF origin check for APIs, page auth, owner-only dashboard
src/instrumentation.ts            Starts the email outbox sweeper on server boot (Node runtime)
src/types/next-auth.d.ts          Session/User/JWT type augmentation (id, role, sv, checkedAt)

src/lib/api.ts                    ok/fail, readBodyCapped, parseBody, handle, limitOrThrow, ownerOrThrow, userOrThrow
src/lib/auth.ts                   NextAuth options, verifyCredentials, Google rules, session revocation
src/lib/booking.ts                Holds, Razorpay orders, payment confirmation, tickets, refunds, displayStatus
src/lib/config.ts                 siteConfig, BUSINESS_TZ, HOLD_MINUTES, REFUND_POLICY, CATEGORIES
src/lib/email-templates.ts        Email layout and the four templates (HTML + text + preheader)
src/lib/live.ts                   In-process live event bus (publish/subscribe)
src/lib/mail.ts                   Email outbox: queue, claim, deliver, retry, prune, sweeper
src/lib/place-schema.ts           zod schemas: place, weekly schedule, blocked date; DEFAULT_SCHEDULE
src/lib/prisma.ts                 Prisma client singleton
src/lib/queries.ts                Cached lookups shared by layouts and pages
src/lib/razorpay.ts               Razorpay SDK instance and HMAC signature checks
src/lib/security.ts               Rate limiter, LIMITS, clientIp, safeRedirectPath, escapeHtml, CSRF check, password rules
src/lib/session.ts                getSession, requireUser, requireOwner, apiUser
src/lib/slots.ts                  Slot engine: dates, closures, slot times, availability, next opening
src/lib/uploads.ts                Photo sniffing, Backblaze B2 storage, LRU cache, deletion
src/lib/utils.ts                  cn, formatINR, fmtDate, fmtTime, slugify, bookingCode, initials, formatDateString
src/lib/validation.ts             zod fields: email, name, phone, password

src/app/layout.tsx                Root layout: fonts, metadata, Providers
src/app/globals.css               Tailwind v4 theme tokens, entrance animations, skeleton shimmer (DESIGN_PROMPT)
src/app/favicon.ico               Favicon
src/app/not-found.tsx             404 page

src/app/(site)/layout.tsx         Public chrome: ScrollProgress, Navbar, BackButton, Footer, ScrollTopButton
src/app/(site)/template.tsx       PageFade entrance on every navigation
src/app/(site)/(home)/page.tsx    Home: hero + QuickBook, popular places, how it works, cancellations, closing band
src/app/(site)/(home)/loading.tsx Home skeleton
src/app/(site)/places/(list)/page.tsx     Places list with search and category filter
src/app/(site)/places/(list)/loading.tsx  Places skeleton
src/app/(site)/places/[slug]/layout.tsx   404 check for unknown/inactive places before streaming
src/app/(site)/places/[slug]/page.tsx     Place detail, hours, closures, BookingWidget
src/app/(site)/places/[slug]/loading.tsx  Place skeleton
src/app/(site)/about/page.tsx     About
src/app/(site)/faq/page.tsx       FAQ with help card and accordion
src/app/(site)/contact/page.tsx   Contact cards and form
src/app/(site)/legal/terms/page.tsx    Terms & Conditions
src/app/(site)/legal/privacy/page.tsx  Privacy Policy
src/app/(site)/legal/refund/page.tsx   Refund & Cancellation Policy
src/app/(site)/account/bookings/(list)/page.tsx     My bookings (tabs)
src/app/(site)/account/bookings/(list)/loading.tsx  My bookings skeleton
src/app/(site)/account/bookings/[id]/layout.tsx     Access/404 check for a booking before streaming
src/app/(site)/account/bookings/[id]/page.tsx       Booking detail, ticket, cancel request
src/app/(site)/account/bookings/[id]/loading.tsx    Booking detail skeleton
src/app/(site)/account/profile/page.tsx     Profile and password change
src/app/(site)/account/profile/loading.tsx  Profile skeleton
src/app/(site)/booking/success/page.tsx     Payment result (auto-refresh while confirming)
src/app/(site)/booking/success/loading.tsx  "Confirming your booking" skeleton
src/app/(site)/booking/failed/page.tsx      Payment unsuccessful

src/app/(auth)/layout.tsx                 Split layout with AuthShowcase
src/app/(auth)/login/page.tsx             Login (redirects when signed in)
src/app/(auth)/register/page.tsx          Register (redirects when signed in)
src/app/(auth)/forgot-password/page.tsx   Forgot password
src/app/(auth)/reset-password/page.tsx    Reset password

src/app/dashboard/layout.tsx              requireOwner, badge counts, DashboardShell
src/app/dashboard/template.tsx            PageFade
src/app/dashboard/(overview)/page.tsx     Overview: banner, panels, KPIs, charts, today's schedule
src/app/dashboard/(overview)/loading.tsx  Overview skeleton (mirrors the chart layout)
src/app/dashboard/places/(list)/page.tsx     Places cards
src/app/dashboard/places/(list)/loading.tsx  Places skeleton
src/app/dashboard/places/new/page.tsx        New place form
src/app/dashboard/places/new/loading.tsx     Form skeleton
src/app/dashboard/places/[id]/layout.tsx     Owner + 404 check before streaming
src/app/dashboard/places/[id]/page.tsx       Edit place: details, weekly hours, off days tabs
src/app/dashboard/places/[id]/loading.tsx    Edit place skeleton
src/app/dashboard/bookings/page.tsx          Bookings table with filters
src/app/dashboard/bookings/loading.tsx       Bookings skeleton
src/app/dashboard/tickets/page.tsx           Cancellation tickets (open/resolved)
src/app/dashboard/tickets/loading.tsx        Tickets skeleton
src/app/dashboard/payments/page.tsx          Payments table and totals
src/app/dashboard/payments/loading.tsx       Payments skeleton
src/app/dashboard/customers/page.tsx         Customers table
src/app/dashboard/customers/loading.tsx      Customers skeleton
src/app/dashboard/messages/page.tsx          Contact messages
src/app/dashboard/messages/loading.tsx       Messages skeleton

src/app/api/auth/[...nextauth]/route.ts      NextAuth handler
src/app/api/register/route.ts                Customer registration
src/app/api/forgot-password/route.ts         Reset link email
src/app/api/reset-password/route.ts          Set a new password with a token
src/app/api/contact/route.ts                 Contact form
src/app/api/places/[id]/slots/route.ts       Slots of a day (viewer-aware)
src/app/api/uploads/[name]/route.ts          Serve a place photo
src/app/api/live/route.ts                    Server-Sent Events stream
src/app/api/bookings/route.ts                Hold slots and create the Razorpay order
src/app/api/bookings/[id]/cancel/route.ts    Raise a cancellation ticket
src/app/api/payments/verify/route.ts         Verify the checkout signature and confirm
src/app/api/payments/webhook/route.ts        Razorpay webhook
src/app/api/profile/route.ts                 Update profile / password
src/app/api/cron/outbox/route.ts             Backup email trigger (CRON_SECRET)
src/app/api/owner/places/route.ts                  Create place
src/app/api/owner/places/[id]/route.ts             Update / delete place (photo cleanup)
src/app/api/owner/places/[id]/schedule/route.ts    Save weekly hours
src/app/api/owner/places/[id]/blocked/route.ts     Block / unblock a date
src/app/api/owner/uploads/route.ts                 Upload a place photo
src/app/api/owner/tickets/[id]/route.ts            Approve / reject a ticket
src/app/api/owner/messages/[id]/route.ts           Mark read / delete a message
src/app/api/owner/bookings/[id]/refunded/route.ts  Mark a failed auto-refund as refunded by hand
src/app/api/owner/emails/retry/route.ts            Re-queue failed emails

src/components/providers.tsx         Session, theme, motion config, smooth scroll, NavProgress, Toaster
src/components/theme-toggle.tsx      Light/dark toggle with circular view transition
src/components/nav-progress.tsx      Top progress bar on internal navigation
src/components/page-controls.tsx     BackButton and ScrollTopButton
src/components/logo.tsx              Logo link
src/components/legal-page.tsx        Legal page frame
src/components/faq-list.tsx          Numbered FAQ accordion
src/components/contact-form.tsx      Contact form with honeypot
src/components/skeletons.tsx         Skeleton kit for loading.tsx files
src/components/motion/index.tsx      Reveal, Stagger, Counter, Scribble, ScrollProgress, PageFade, SectionHeading
src/components/layout/navbar.tsx     Navbar with account menu and mobile menu
src/components/layout/footer.tsx     Footer
src/components/home/quick-book.tsx   Home booking widget
src/components/home/closing-band.tsx Closing call to action
src/components/places/places-explorer.tsx  Search + category filter + grid
src/components/places/place-card.tsx       Place card
src/components/places/place-visual.tsx     Photo or monogram
src/components/places/category-icon.tsx    Category to icon
src/components/booking/booking-widget.tsx  Calendar, slots, summary, Razorpay checkout
src/components/booking/calendar.tsx        Month calendar with closures
src/components/booking/animated-check.tsx  Animated success/failure mark
src/components/booking/auto-refresh.tsx    router.refresh() every 3 s
src/components/account/bookings-tabs.tsx   Upcoming/Past/Cancelled tabs and rows
src/components/account/cancel-request.tsx  Cancellation modal with refund preview
src/components/account/profile-form.tsx    Profile and password form
src/components/auth/auth-forms.tsx         Login, Register, Forgot, Reset forms
src/components/auth/showcase.tsx           Auth side panel
src/components/live/use-live.ts            useLive hook (EventSource + safety poll)
src/components/live/owner-live.tsx         Owner live toasts + router.refresh()
src/components/dashboard/sidebar.tsx       DashboardShell (sidebar, header, drawer)
src/components/dashboard/page-header.tsx   Dashboard page title
src/components/dashboard/stat-card.tsx     KPI card
src/components/dashboard/charts.tsx        Range filter, revenue/bookings charts, donuts
src/components/dashboard/filter-bar.tsx    URL-driven search, dropdowns, date range
src/components/dashboard/table.tsx         Responsive table (cards below xl)
src/components/dashboard/pagination.tsx    Prev/Next pager
src/components/dashboard/place-form.tsx    Place details form
src/components/dashboard/photo-upload.tsx  Photo upload with preview
src/components/dashboard/place-tabs.tsx    Details / Weekly hours / Off days tabs
src/components/dashboard/schedule-editor.tsx  Weekly hours editor
src/components/dashboard/blocked-dates.tsx    Off days editor
src/components/dashboard/ticket-actions.tsx   Approve / reject modal
src/components/dashboard/message-item.tsx     Contact message row
src/components/dashboard/failed-emails.tsx    Failed emails panel
src/components/dashboard/pending-refunds.tsx  Manual refunds panel
src/components/ui/badge.tsx        Badge and StatusBadge
src/components/ui/button.tsx       Button, LinkButton, buttonClasses
src/components/ui/card.tsx         Card family
src/components/ui/input.tsx        Input, Textarea, Select, Label, Field
src/components/ui/dropdown.tsx     Accessible custom select
src/components/ui/date-picker.tsx  Accessible date picker
src/components/ui/modal.tsx        Portal dialog
src/components/ui/tooltip.tsx      Portal tooltip
src/components/ui/switch.tsx       Switch
src/components/ui/skeleton.tsx     Skeleton block

tests/helpers/global-setup.ts         Creates/deletes prisma/test.db with real migrations
tests/helpers/integration-setup.ts    Razorpay, sendMail and session mocks
tests/helpers/factories.ts            resetDb, makeUser, makePlace, futureSlots, jsonRequest, ctx
tests/unit/policy.test.ts             Refund policy, displayStatus
tests/unit/razorpay-signature.test.ts Checkout and webhook signatures
tests/unit/security.test.ts           Rate limit, redirects, escaping, CSRF, passwords, client IP
tests/unit/slots.test.ts              Date math, slot generation, closures, slot validation
tests/unit/uploads.test.ts            Magic bytes, served names, image URL rule
tests/unit/utils.test.ts              INR, slugify, booking codes, initials
tests/unit/validation.test.ts         Place/schedule/blocked schemas, user fields
tests/integration/booking-engine.test.ts      Holds, concurrency, confirmation, tickets
tests/integration/api-routes.test.ts          Authorization matrix and every endpoint
tests/integration/live.test.ts                Live events and viewer-aware availability
tests/integration/outbox.test.ts              Email outbox and its endpoints
tests/integration/photo-storage.test.ts       B2 storage with a fake versioned bucket
tests/integration/security-hardening.test.ts  Body caps, fail-closed signatures, SSE caps, manual refunds, Google rules
tests/e2e/prepare-db.mjs       Fresh e2e database (migrate + owner seed + demo seed)
tests/e2e/global-setup.ts      Saves owner and customer sessions
tests/e2e/helpers.ts           db client, credentials, sign, dateAhead, login, settle, no-scroll + past-the-edge checks
tests/e2e/public.spec.ts       Public site
tests/e2e/auth.spec.ts         Authentication
tests/e2e/booking.spec.ts      Customer journey and owner ticket handling
tests/e2e/owner.spec.ts        Owner dashboard
tests/e2e/security.spec.ts     Headers, cookies, CSRF, access, XSS, rate limit
tests/e2e/a11y.spec.ts         axe WCAG 2.1 A/AA audits
tests/e2e/responsive.spec.ts   Every page fits the screen on 4 device sizes; dialog and pay-bar overlap checks
```

## 21. Setup, operations and maintenance

### 21.1 Local setup (any OS)

1. `npm install` (runs `prisma generate`).
2. Copy `.env.example` to `.env` and fill at least `NEXTAUTH_SECRET` (`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`), `OWNER_EMAIL` (real address, not `@example.com`), `OWNER_PASSWORD` (12+ characters, upper, lower, digit), and the Razorpay test keys.
3. `npm run db:deploy` (or `npm run db:migrate` while developing schema changes), then `npm run db:seed`, optionally `npm run db:seed:demo`.
4. `npm run dev` → http://localhost:3000. Log in with the owner credentials; you land on `/dashboard` and can create your first place.
5. Restart the dev server after changing `.env`, the Prisma schema or `next.config.ts`. After changing the schema or re-running `prisma generate`, rebuild before `npm start` (delete `.next`, then `npm run build`; Windows command in 2.7).
On Windows follow section 2 step by step.

### 21.2 Razorpay

1. Create API keys in Test mode (`rzp_test_...`) and put them in `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`.
2. Enable payment auto-capture (Dashboard > Settings > Payment capture).
3. Once the site is reachable from the internet, add a webhook `https://YOUR_DOMAIN/api/payments/webhook` with the events `payment.captured` and `payment.failed` and copy its secret into `RAZORPAY_WEBHOOK_SECRET`.

### 21.3 Email (Mailjet)

1. Mailjet > Account settings > SMTP and SEND API settings: API key → `SMTP_USER`, Secret key → `SMTP_PASSWORD` (shown once).
2. Sender domains & addresses: validate the sending address or domain (add Mailjet's SPF/DKIM records) and set `MAIL_FROM`, e.g. `Slotly <bookings@yourdomain.com>`.
3. `SMTP_HOST="in-v3.mailjet.com"` and `SMTP_PORT="587"` are preset. Restart the server. Without `SMTP_USER`, development prints emails in the terminal.
4. Serverless hosts: set `CRON_SECRET` and call `GET /api/cron/outbox` every minute with `Authorization: Bearer <CRON_SECRET>`.

### 21.4 Place photos (Backblaze B2)

Private bucket; application key restricted to the bucket with read, write and delete; set the four `B2_*` values; restart. Without them uploads answer "Photo storage is not configured. Please try again later." Photos are deleted with their place, or when replaced/removed and saved (every version), unless another place uses the same photo; a place with bookings is only deactivated, so its photo stays.

### 21.5 Switching to PostgreSQL later

1. In `prisma/schema.prisma` set `provider = "postgresql"`.
2. Set `DATABASE_URL` to the Postgres URL (`docker-compose.yml` gives `postgresql://postgres:postgres@127.0.0.1:5432/appointments?schema=public` after `npm run db:up`; change the port if 5432 is in use).
3. Delete `prisma/migrations` (the SQLite SQL does not apply), then `npm run db:migrate` and `npm run db:seed` (the demo seed refuses Postgres URLs).
4. Optional: add `mode: "insensitive"` to the `contains` filters on the dashboard Bookings, Payments and Customers pages (Postgres is case-sensitive; SQLite is not).

### 21.6 Hosting notes

- Any long-running Node host (VPS, Railway, Render) supports live updates, the outbox sweeper and the in-memory caches. For several instances, move the rate limiter, the live bus (Redis pub/sub) and stream counters to Redis.
- Set `TRUSTED_PROXY_COUNT` to the number of proxies in front of the app (e.g. 1 behind nginx, Cloudflare or Vercel) so rate limits use the real client IP.
- Production requires `NEXTAUTH_SECRET`, SMTP settings (otherwise emails fail and show on the Overview), Razorpay live keys and the webhook secret.

### 21.7 Maintenance rules

- Keep `prompts/DESIGN_PROMPT.md` and `prompts/FEATURE_PROMPT.md` updated after every change, in full detail.
- Never use em or en dashes; never commit `.env`; keep `npm audit` at 0.
- Delete temporary test artifacts after test runs (2.7). Never delete `prisma/dev.db` or `.next` as "cleanup" while the dev server is in use.

## 22. Appendix A: verbatim source of `src/lib/*`, middleware, instrumentation, types, live hooks

Create each file with exactly this content.

### `src/lib/config.ts`

````ts
export const siteConfig = {
  name: process.env.NEXT_PUBLIC_APP_NAME || "Slotly",
  url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  email: process.env.NEXT_PUBLIC_BUSINESS_EMAIL || "support@example.com",
  phone: process.env.NEXT_PUBLIC_BUSINESS_PHONE || "+91 90000 00000",
  address: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || "Your business address",
  tagline: "Book any slot, anywhere - in seconds.",
};

export const BUSINESS_TZ = process.env.BUSINESS_TIMEZONE || "Asia/Kolkata";
export const HOLD_MINUTES = Number(process.env.SLOT_HOLD_MINUTES || 10);

/** Refund policy: approved tickets raised more than 1 hour before the slot get 70%, otherwise 50%. */
export const REFUND_POLICY = {
  thresholdMinutes: 60,
  earlyPercent: 70,
  latePercent: 50,
};

export const CATEGORIES = [
  "Hospital / Clinic",
  "Sports Ground",
  "Salon & Spa",
  "Studio",
  "Meeting Room",
  "Consultation",
  "Fitness",
  "Other",
] as const;
````

### `src/lib/utils.ts`

````ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatInTimeZone } from "date-fns-tz";
import { BUSINESS_TZ } from "./config";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatINR(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
}

export function fmtDate(d: Date | string, pattern = "EEE, d MMM yyyy") {
  return formatInTimeZone(new Date(d), BUSINESS_TZ, pattern);
}

export function fmtTime(d: Date | string) {
  return formatInTimeZone(new Date(d), BUSINESS_TZ, "h:mm a");
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

/** Unbiased random integer in [0, max) from the Web Crypto API (works on the server and in the browser). */
function randomInt(max: number) {
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  do globalThis.crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % max;
}

export function bookingCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 8; i++) s += alphabet[randomInt(alphabet.length)];
  return `BK-${s}`;
}

export function initials(name?: string | null) {
  if (!name) return "U";
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LONG_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/**
 * Format a "YYYY-MM-DD" calendar date without Intl/locale data, so the server and every browser
 * produce exactly the same text (avoids hydration mismatches).
 * short: "Fri, 27 Nov 2026" (or "27 Nov 2026" without weekday); long: "Friday, 27 November 2026".
 */
export function formatDateString(date: string, style: "short" | "long" = "short", withWeekday = true) {
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return date;
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const day = style === "long" ? LONG_DAYS[wd] : SHORT_DAYS[wd];
  const month = style === "long" ? LONG_MONTHS[m - 1] : SHORT_MONTHS[m - 1];
  return `${withWeekday ? `${day}, ` : ""}${d} ${month} ${y}`;
}
````

### `src/lib/prisma.ts`

````ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
````

### `src/lib/session.ts`

````ts
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "./auth";

export async function getSession() {
  return getServerSession(authOptions);
}

export async function requireUser(callbackUrl = "/account/bookings") {
  const session = await getSession();
  if (!session?.user?.id) redirect(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  return session.user;
}

export async function requireOwner() {
  const session = await getSession();
  if (!session?.user?.id) redirect("/login?callbackUrl=/dashboard");
  if (session.user.role !== "OWNER") redirect("/");
  return session.user;
}

/** For API routes: returns the user or null (no redirect). */
export async function apiUser() {
  const session = await getSession();
  return session?.user?.id ? session.user : null;
}
````

### `src/lib/auth.ts`

````ts
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";
import { clientIp, LIMITS, rateLimit } from "./security";

if (process.env.NODE_ENV === "production" && !process.env.NEXTAUTH_SECRET) {
  throw new Error("NEXTAUTH_SECRET must be set in production");
}

// Compared against when the email doesn't exist, so response time doesn't reveal which emails are registered.
// Same cost (12) as real password hashes, otherwise the faster compare would reveal unknown emails.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password-0", 12);

/** How often a session re-checks the user in the database (role changes, password resets, deleted users). */
const RECHECK_MS = 60_000;

export async function verifyCredentials(emailRaw: unknown, passwordRaw: unknown, ip: string) {
  const email = typeof emailRaw === "string" ? emailRaw.toLowerCase().trim().slice(0, 254) : "";
  const password = typeof passwordRaw === "string" ? passwordRaw.slice(0, 200) : "";
  if (!email || !password) return null;

  const byIp = rateLimit(`login:ip:${ip}`, LIMITS.loginPerIp.limit, LIMITS.loginPerIp.windowMs);
  const byEmail = rateLimit(`login:email:${email}`, LIMITS.loginPerEmail.limit, LIMITS.loginPerEmail.windowMs);
  if (!byIp.ok || !byEmail.ok) throw new Error("TooManyAttempts");

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user?.passwordHash || !ok) return null;
  return { id: user.id, name: user.name, email: user.email, image: user.image, role: user.role };
}

const providers: NextAuthOptions["providers"] = [
  CredentialsProvider({
    name: "Email",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials, req) {
      return verifyCredentials(credentials?.email, credentials?.password, clientIp(req?.headers as Record<string, string> | undefined));
    },
  }),
];

export const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

if (googleEnabled) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  );
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 },
  pages: { signIn: "/login", error: "/login" },
  providers,
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        const verified = (profile as { email_verified?: boolean } | undefined)?.email_verified;
        if (!user.email || verified !== true) return false;
        const email = user.email.toLowerCase();
        // The owner account must sign in with its password; Google sign-in is for customers only.
        const existing = await prisma.user.findUnique({ where: { email }, select: { role: true } });
        if (existing?.role === "OWNER") return "/login?error=OwnerPasswordOnly";
        // Google sign-in creates customer accounts only; existing users keep their role.
        await prisma.user.upsert({
          where: { email },
          update: { image: user.image ?? undefined },
          create: { email, name: (user.name || email.split("@")[0]).slice(0, 80), image: user.image, role: "CUSTOMER" },
        });
      }
      return true;
    },
    async jwt({ token, user }) {
      const now = Date.now();
      if (user?.email) {
        const dbUser = await prisma.user.findUnique({ where: { email: user.email.toLowerCase() } });
        if (!dbUser) return { ...token, id: undefined, role: undefined };
        return { ...token, id: dbUser.id, role: dbUser.role, name: dbUser.name, sv: dbUser.sessionVersion, checkedAt: now };
      }
      // Periodically re-validate: user still exists, password not changed since login, role up to date.
      if (token.id && (!token.checkedAt || now - (token.checkedAt as number) > RECHECK_MS)) {
        const dbUser = await prisma.user.findUnique({ where: { id: token.id as string }, select: { role: true, name: true, sessionVersion: true } });
        if (!dbUser || dbUser.sessionVersion !== (token.sv ?? 0)) return { ...token, id: undefined, role: undefined };
        return { ...token, role: dbUser.role, name: dbUser.name, checkedAt: now };
      }
      return token;
    },
    async session({ session, token }) {
      if (!token.id) return { ...session, user: undefined as never };
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role ?? "CUSTOMER";
        session.user.name = (token.name as string) ?? session.user.name;
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      // Only ever redirect within this site.
      if (url.startsWith("/") && !url.startsWith("//")) return `${baseUrl}${url}`;
      try {
        if (new URL(url).origin === baseUrl) return url;
      } catch {}
      return baseUrl;
    },
  },
};
````

### `src/lib/security.ts`

````ts
/**
 * Small, dependency-free security helpers shared by API routes, auth and email.
 */

// ── Rate limiting ────────────────────────────────────────────────────────────
// Fixed-window counter kept in memory. Good for a single server instance.
// For multiple instances / serverless, back this with Redis (e.g. Upstash) using the same interface.

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();
let lastSweep = Date.now();

export type RateLimitResult = { ok: boolean; remaining: number; retryAfterSec: number };

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): RateLimitResult {
  // Occasionally drop expired buckets so memory stays bounded.
  if (now - lastSweep > 60_000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    lastSweep = now;
  }
  let b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + windowMs };
    buckets.set(key, b);
  }
  b.count++;
  return {
    ok: b.count <= limit,
    remaining: Math.max(0, limit - b.count),
    retryAfterSec: Math.max(1, Math.ceil((b.resetAt - now) / 1000)),
  };
}

/** Clears limiter state (used by tests). */
export function resetRateLimits() {
  buckets.clear();
}

/** Named limits used across the app (limit per window). */
export const LIMITS = {
  loginPerIp: { limit: 30, windowMs: 15 * 60_000 },
  loginPerEmail: { limit: 8, windowMs: 15 * 60_000 },
  register: { limit: 5, windowMs: 60 * 60_000 },
  forgotPerIp: { limit: 5, windowMs: 60 * 60_000 },
  forgotPerEmail: { limit: 3, windowMs: 60 * 60_000 },
  resetPassword: { limit: 10, windowMs: 60 * 60_000 },
  contact: { limit: 5, windowMs: 60 * 60_000 },
  createBooking: { limit: 15, windowMs: 10 * 60_000 },
  /** Per IP across all accounts, so many throwaway accounts cannot hold every slot. */
  createBookingPerIp: { limit: 40, windowMs: 10 * 60_000 },
  cancelBooking: { limit: 10, windowMs: 60 * 60_000 },
  verifyPayment: { limit: 30, windowMs: 10 * 60_000 },
  slots: { limit: 120, windowMs: 60_000 },
  profile: { limit: 10, windowMs: 15 * 60_000 },
} as const;

/**
 * Client IP for rate limiting.
 * X-Forwarded-For entries on the left can be forged by the client, so we read from the right:
 * TRUSTED_PROXY_COUNT = number of reverse proxies you run in front of the app (e.g. 1 for nginx/Vercel/Cloudflare).
 * The default 0 uses the right-most entry, i.e. the address that connected to this server.
 */
export function clientIp(
  headers: Headers | Record<string, string | string[] | undefined> | undefined,
  trustedProxies = Number(process.env.TRUSTED_PROXY_COUNT || 0),
): string {
  if (!headers) return "unknown";
  const get = (name: string) => {
    if (headers instanceof Headers) return headers.get(name) ?? undefined;
    const v = headers[name];
    return Array.isArray(v) ? v.join(",") : v;
  };
  const hops = (get("x-forwarded-for") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (hops.length) {
    const idx = Math.max(0, hops.length - 1 - Math.max(0, trustedProxies));
    return hops[idx];
  }
  return get("x-real-ip")?.trim() || "unknown";
}

// ── Redirect safety ──────────────────────────────────────────────────────────

/**
 * Only allow same-site relative paths as post-login redirects.
 * Blocks absolute URLs, protocol-relative `//evil.com`, backslash tricks and `javascript:`.
 */
export function safeRedirectPath(input: string | null | undefined, fallback = "/"): string {
  if (!input || typeof input !== "string") return fallback;
  let value = input.trim();
  try {
    value = decodeURIComponent(value);
  } catch {
    return fallback;
  }
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\") || value.includes("\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;
  try {
    const u = new URL(value, "http://local.invalid");
    if (u.origin !== "http://local.invalid") return fallback;
    return u.pathname + u.search + u.hash;
  } catch {
    return fallback;
  }
}

// ── Output encoding ──────────────────────────────────────────────────────────

/** Escape user-controlled text before putting it into HTML (emails). */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ── CSRF defence-in-depth ────────────────────────────────────────────────────

/**
 * For state-changing requests, require the Origin (or Referer) header to match the host.
 * Session cookies are SameSite=Lax already; this blocks any cross-site form/fetch that slips through.
 */
export function isSameOriginRequest(method: string, headers: Headers, requestUrl: string): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase())) return true;
  const host = headers.get("x-forwarded-host") || headers.get("host") || new URL(requestUrl).host;
  const origin = headers.get("origin");
  const referer = headers.get("referer");
  const source = origin && origin !== "null" ? origin : referer;
  if (!source) return false;
  try {
    return new URL(source).host === host;
  } catch {
    return false;
  }
}

// ── Passwords ────────────────────────────────────────────────────────────────

/** bcrypt only uses the first 72 bytes, so cap length; require a letter and a digit. */
export const PASSWORD_RULES = {
  min: 8,
  maxBytes: 72,
  message: "Password must be 8+ characters and include a letter and a number",
};

export function isStrongPassword(pw: string) {
  return (
    pw.length >= PASSWORD_RULES.min &&
    new TextEncoder().encode(pw).length <= PASSWORD_RULES.maxBytes &&
    /[A-Za-z]/.test(pw) &&
    /\d/.test(pw)
  );
}
````

### `src/lib/validation.ts`

````ts
import { z } from "zod";
import { isStrongPassword, PASSWORD_RULES } from "./security";

export const emailField = z.string().trim().toLowerCase().max(254).email("Enter a valid email");
export const nameField = z.string().trim().min(2, "Name is too short").max(80).regex(/^[^<>{}]*$/, "Name contains invalid characters");
export const phoneField = z.string().trim().max(20).regex(/^[+\d\s()-]*$/, "Enter a valid phone number");
export const passwordField = z.string().refine(isStrongPassword, PASSWORD_RULES.message);
````

### `src/lib/api.ts`

````ts
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { BookingError } from "./booking";
import { apiUser } from "./session";
import { clientIp, rateLimit } from "./security";

const MAX_BODY_BYTES = 64 * 1024;

export function ok(data: unknown = { ok: true }, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400, headers?: Record<string, string>) {
  return NextResponse.json({ error: message }, { status, headers });
}

/**
 * Read a request body but stop as soon as it exceeds `maxBytes`, whether or not the client sent a
 * Content-Length header (chunked uploads cannot make the server buffer an unbounded body).
 */
export async function readBodyCapped(req: Request, maxBytes: number): Promise<Uint8Array> {
  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > maxBytes) throw new BookingError("Request is too large", 413);
  if (!req.body) return new Uint8Array(0);
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new BookingError("Request is too large", 413);
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

export async function parseBody<T extends z.ZodTypeAny>(req: Request, schema: T): Promise<z.infer<T>> {
  const text = new TextDecoder().decode(await readBodyCapped(req, MAX_BODY_BYTES));
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new BookingError("Invalid request body");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new BookingError(parsed.error.issues[0]?.message || "Invalid input");
  return parsed.data;
}

export class RateLimitError extends BookingError {
  constructor(public retryAfterSec: number) {
    super("Too many requests. Please wait a moment and try again.", 429);
  }
}

/** Throw a 429 when `key` exceeded its budget. */
export function limitOrThrow(key: string, cfg: { limit: number; windowMs: number }) {
  const r = rateLimit(key, cfg.limit, cfg.windowMs);
  if (!r.ok) throw new RateLimitError(r.retryAfterSec);
}

export function ipOf(req: Request) {
  return clientIp(req.headers);
}

/**
 * Wrap a route handler: known errors map to their status, Prisma "not found"/FK errors to 404/400,
 * and anything unexpected becomes a generic 500 (details are logged, never sent to the client).
 */
export function handle(fn: () => Promise<Response>) {
  return fn().catch((e: unknown) => {
    if (e instanceof RateLimitError) return fail(e.message, 429, { "Retry-After": String(e.retryAfterSec) });
    if (e instanceof BookingError) return fail(e.message, e.status);
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2025") return fail("Not found", 404);
      if (e.code === "P2003") return fail("Related record not found", 400);
      if (e.code === "P2002") return fail("This already exists", 409);
    }
    console.error("[api] unexpected error", e);
    return fail("Something went wrong. Please try again.", 500);
  });
}

export async function ownerOrThrow() {
  const u = await apiUser();
  if (!u) throw new BookingError("Please log in", 401);
  if (u.role !== "OWNER") throw new BookingError("Forbidden", 403);
  return u;
}

export async function userOrThrow() {
  const u = await apiUser();
  if (!u) throw new BookingError("Please log in", 401);
  return u;
}
````

### `src/lib/place-schema.ts`

````ts
import { z } from "zod";
import { CATEGORIES } from "./config";

export const placeSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(100),
  category: z.enum(CATEGORIES, { message: "Choose a valid category" }),
  description: z.string().trim().min(10, "Description should be at least 10 characters").max(4000),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  prepNotes: z.string().trim().max(600, "Keep preparation notes under 600 characters").optional().or(z.literal("")),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .regex(/^(https:\/\/[^\s"'<>]+|\/api\/uploads\/[a-f0-9]{32}\.(jpg|png|webp))$/i, "Upload a photo or use an https:// image link")
    .optional()
    .or(z.literal("")),
  priceRupees: z.coerce.number().min(1, "Price must be at least ₹1").max(1000000),
  slotMinutes: z.coerce.number().int().min(10, "Minimum slot is 10 minutes").max(720),
  capacity: z.coerce.number().int().min(1).max(500),
  advanceDays: z.coerce.number().int().min(1).max(365),
  isActive: z.boolean().default(true),
});

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm");

export const scheduleSchema = z.object({
  days: z
    .array(z.object({ weekday: z.number().int().min(0).max(6), isOff: z.boolean(), openTime: hhmm, closeTime: hhmm }))
    .length(7),
}).refine((v) => v.days.every((d) => d.isOff || d.openTime < d.closeTime), { message: "Closing time must be after opening time" });

export const blockedSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date")
    .refine((d) => !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().startsWith(d), "Invalid date"),
  reason: z.string().trim().max(200).optional(),
});

export const DEFAULT_SCHEDULE = Array.from({ length: 7 }, (_, weekday) => ({
  weekday,
  isOff: weekday === 0,
  openTime: "09:00",
  closeTime: "18:00",
}));
````

### `src/lib/queries.ts`

````ts
import { cache } from "react";
import { prisma } from "./prisma";

/*
 * Lookups shared by a route's layout.tsx (which calls notFound() before the loading skeleton starts
 * streaming, so missing pages still answer 404) and its page.tsx. React `cache()` runs each query once
 * per request, so the layout check costs nothing extra.
 */

/** A public, active place with its weekly hours and blocked dates, or null. */
export const getActivePlaceBySlug = cache(async (slug: string) => {
  const place = await prisma.place.findUnique({
    where: { slug },
    include: { schedules: { orderBy: { weekday: "asc" } }, blockedDates: true },
  });
  return place?.isActive ? place : null;
});

/** A booking with its place, payment and cancellation ticket (access is checked by the caller). */
export const getBookingDetail = cache((id: string) =>
  prisma.booking.findUnique({ where: { id }, include: { place: true, payment: true, ticket: true } }),
);

/** A place for the owner's edit screen (any state). */
export const getPlaceForOwner = cache((id: string) =>
  prisma.place.findUnique({ where: { id }, include: { schedules: true, blockedDates: true } }),
);
````

### `src/lib/slots.ts`

````ts
import { addMinutes } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import type { BlockedDate, Place, WeeklySchedule } from "@prisma/client";
import { prisma } from "./prisma";
import { BUSINESS_TZ } from "./config";

export type Slot = {
  startAt: string; // ISO
  endAt: string;
  label: string; // "9:00 AM"
  available: number;
  capacity: number;
  isPast: boolean;
};

export type NextAvailable = { date: string; startAt: string; label: string; dateLabel: string } | null;

export type PlaceWithSchedule = Place & { schedules: WeeklySchedule[]; blockedDates: BlockedDate[] };

/** Statuses that occupy a seat. PENDING only counts while its hold is valid (handled via seat=null on expiry). */
export const SEAT_HOLDING = ["PENDING", "CONFIRMED", "CANCEL_REQUESTED", "COMPLETED"] as const;

function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function todayInTz() {
  return formatInTimeZone(new Date(), BUSINESS_TZ, "yyyy-MM-dd");
}

/** Weekday (0=Sun) of a YYYY-MM-DD calendar date. */
export function weekdayOf(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDaysToDateString(date: string, days: number) {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/** Why a date is not bookable, or null if it is. */
export function dateClosedReason(place: PlaceWithSchedule, date: string): string | null {
  const today = todayInTz();
  if (date < today) return "This date has passed";
  if (date > addDaysToDateString(today, place.advanceDays)) return `Bookings open ${place.advanceDays} days in advance`;
  const blocked = place.blockedDates.find((b) => b.date === date);
  if (blocked) return blocked.reason || "Closed on this day";
  const sched = place.schedules.find((s) => s.weekday === weekdayOf(date));
  if (!sched || sched.isOff) return "Weekly off day";
  return null;
}

/** Generate the theoretical slots for a date (no availability info). */
export function generateSlotTimes(place: PlaceWithSchedule, date: string) {
  const sched = place.schedules.find((s) => s.weekday === weekdayOf(date));
  if (!sched || sched.isOff) return [];
  const open = toMinutes(sched.openTime);
  const close = toMinutes(sched.closeTime);
  const out: { startAt: Date; endAt: Date }[] = [];
  const midnight = fromZonedTime(`${date}T00:00:00`, BUSINESS_TZ);
  for (let t = open; t + place.slotMinutes <= close; t += place.slotMinutes) {
    const startAt = addMinutes(midnight, t);
    out.push({ startAt, endAt: addMinutes(startAt, place.slotMinutes) });
  }
  return out;
}

/**
 * Seat counts for every slot start in [from, to] (one query). Expired holds don't count, and
 * the viewer's own unpaid holds don't count for the viewer (so their own "Pay" doesn't hide their slots).
 */
async function takenCounts(placeId: string, from: Date, to: Date, viewerId?: string) {
  const now = new Date();
  const taken = await prisma.booking.groupBy({
    by: ["startAt"],
    where: {
      placeId,
      seat: { not: null },
      startAt: { gte: from, lte: to },
      OR: [
        { status: { in: ["CONFIRMED", "CANCEL_REQUESTED", "COMPLETED"] } },
        { status: "PENDING", holdExpiresAt: { gt: now }, ...(viewerId ? { customerId: { not: viewerId } } : {}) },
      ],
    },
    _count: { _all: true },
  });
  return new Map(taken.map((t) => [t.startAt.getTime(), t._count._all]));
}

/**
 * First bookable slot on or after `fromDate` within the booking window, or null.
 * Powers friendly empty states ("Fully booked - next opening is Tue, 2 Dec at 10:00 AM").
 */
export async function findNextAvailable(place: PlaceWithSchedule, fromDate: string, viewerId?: string): Promise<NextAvailable> {
  const today = todayInTz();
  const last = addDaysToDateString(today, place.advanceDays);
  const start = fromDate < today ? today : fromDate;
  const now = new Date();
  const candidates: { date: string; startAt: Date }[] = [];
  for (let d = start; d <= last; d = addDaysToDateString(d, 1)) {
    if (dateClosedReason(place, d)) continue;
    for (const t of generateSlotTimes(place, d)) if (t.startAt > now) candidates.push({ date: d, startAt: t.startAt });
  }
  if (!candidates.length) return null;
  const taken = await takenCounts(place.id, candidates[0].startAt, candidates[candidates.length - 1].startAt, viewerId);
  const hit = candidates.find((c) => (taken.get(c.startAt.getTime()) ?? 0) < place.capacity);
  if (!hit) return null;
  return {
    date: hit.date,
    startAt: hit.startAt.toISOString(),
    label: formatInTimeZone(hit.startAt, BUSINESS_TZ, "h:mm a"),
    dateLabel: formatInTimeZone(hit.startAt, BUSINESS_TZ, "EEE, d MMM"),
  };
}

export async function getSlotsForDate(
  place: PlaceWithSchedule,
  date: string,
  viewerId?: string,
): Promise<{ closed: string | null; slots: Slot[]; nextAvailable: NextAvailable }> {
  const closed = dateClosedReason(place, date);
  if (closed) return { closed, slots: [], nextAvailable: await findNextAvailable(place, addDaysToDateString(date, 1), viewerId) };
  const times = generateSlotTimes(place, date);
  if (!times.length) return { closed: "No slots on this day", slots: [], nextAvailable: await findNextAvailable(place, addDaysToDateString(date, 1), viewerId) };

  const now = new Date();
  const takenMap = await takenCounts(place.id, times[0].startAt, times[times.length - 1].startAt, viewerId);
  const slots: Slot[] = times.map(({ startAt, endAt }) => ({
    startAt: startAt.toISOString(),
    endAt: endAt.toISOString(),
    label: formatInTimeZone(startAt, BUSINESS_TZ, "h:mm a"),
    capacity: place.capacity,
    available: Math.max(0, place.capacity - (takenMap.get(startAt.getTime()) ?? 0)),
    isPast: startAt <= now,
  }));
  // Nothing left to book on this day: point to the next opening.
  const bookable = slots.some((x) => !x.isPast && x.available > 0);
  return { closed: null, slots, nextAvailable: bookable ? null : await findNextAvailable(place, addDaysToDateString(date, 1), viewerId) };
}

/** Validate a requested start time is a real slot of this place. */
export function isValidSlot(place: PlaceWithSchedule, startAt: Date) {
  const date = formatInTimeZone(startAt, BUSINESS_TZ, "yyyy-MM-dd");
  if (dateClosedReason(place, date)) return null;
  return generateSlotTimes(place, date).find((s) => s.startAt.getTime() === startAt.getTime()) ?? null;
}
````

### `src/lib/booking.ts`

````ts
import { Prisma } from "@prisma/client";
import { addMinutes } from "date-fns";
import { prisma } from "./prisma";
import { razorpay } from "./razorpay";
import { HOLD_MINUTES, REFUND_POLICY, siteConfig } from "./config";
import { bookingCode, fmtDate, fmtTime, formatINR } from "./utils";
import { isValidSlot, type PlaceWithSchedule } from "./slots";
import { sendMail } from "./mail";
import { bookingConfirmedEmail, cancellationApprovedEmail, cancellationDeclinedEmail } from "./email-templates";
import { publish, publishPlace } from "./live";

/** Marks bookings whose automatic refund failed; the owner Overview lists them until refunded by hand. */
export const REFUND_PENDING_NOTE = "Refund pending:";

export class BookingError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

function isUniqueViolation(e: unknown) {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
}

/** Lock timeouts / write conflicts that are safe to retry (SQLite busy, Postgres serialization, etc.). */
function isTransient(e: unknown) {
  if (e instanceof Prisma.PrismaClientKnownRequestError && ["P1008", "P2028", "P2034"].includes(e.code)) return true;
  return /database is locked|SQLITE_BUSY|Socket timeout/i.test(String((e as Error)?.message ?? ""));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const backoff = (attempt: number) => sleep(Math.random() * 25 * 2 ** Math.min(attempt, 6) + 5);

/** Retry short database operations that failed only because the database was busy. */
export async function withRetry<T>(fn: () => Promise<T>, attempts = 8): Promise<T> {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i >= attempts - 1 || !isTransient(e)) throw e;
      await backoff(i);
    }
  }
}

/** Release seats of unpaid holds whose time ran out. Safe to call often (read first, write only if needed). */
export async function expireStaleHolds() {
  const where = { status: "PENDING" as const, holdExpiresAt: { lt: new Date() } };
  try {
    const stale = await prisma.booking.findMany({ where, select: { placeId: true, startAt: true } });
    if (stale.length === 0) return;
    await withRetry(() => prisma.booking.updateMany({ where, data: { status: "EXPIRED", seat: null } }));
    const byPlace = new Map<string, Date[]>();
    for (const b of stale) byPlace.set(b.placeId, [...(byPlace.get(b.placeId) ?? []), b.startAt]);
    for (const [placeId, starts] of byPlace) publishPlace(placeId, starts, "released");
  } catch (e) {
    // Housekeeping only: a busy database must never block a customer's request.
    console.warn("[booking] could not expire stale holds right now", (e as Error).message);
  }
}

/** First free seat per slot, or null when a slot is full. Read-only; the unique index enforces correctness on write. */
async function pickSeats(placeId: string, startAts: Date[], capacity: number) {
  const used = await prisma.booking.findMany({
    where: { placeId, startAt: { in: startAts }, seat: { not: null } },
    select: { startAt: true, seat: true },
  });
  return startAts.map((at) => {
    const taken = new Set(used.filter((u) => u.startAt.getTime() === at.getTime()).map((u) => u.seat));
    for (let s = 0; s < capacity; s++) if (!taken.has(s)) return s;
    return null;
  });
}

export const MAX_SLOTS_PER_ORDER = 10;
/** Unpaid holds one customer may have across all places at once (stops slot-hoarding). */
export const MAX_ACTIVE_HOLDS_PER_CUSTOMER = 20;

/**
 * Hold one seat per requested slot (all-or-nothing) and create a single Razorpay order for the total.
 * The unique index (placeId, startAt, seat) guarantees no double booking even under races.
 */
export async function createHoldAndOrder(placeId: string, startAtIsos: string[], customerId: string) {
  const place = (await prisma.place.findUnique({
    where: { id: placeId },
    include: { schedules: true, blockedDates: true },
  })) as PlaceWithSchedule | null;
  if (!place || !place.isActive) throw new BookingError("This place is not available", 404);

  const unique = Array.from(new Set(startAtIsos));
  if (unique.length === 0) throw new BookingError("Select at least one slot");
  if (unique.length > MAX_SLOTS_PER_ORDER) throw new BookingError(`You can book up to ${MAX_SLOTS_PER_ORDER} slots at a time`);

  const slots = unique
    .map((iso) => {
      const startAt = new Date(iso);
      if (Number.isNaN(startAt.getTime())) throw new BookingError("Invalid slot");
      const slot = isValidSlot(place, startAt);
      if (!slot) throw new BookingError("One of the selected slots is not bookable");
      if (slot.startAt <= new Date()) throw new BookingError(`The ${fmtTime(slot.startAt)} slot has already started`);
      return slot;
    })
    .sort((a, b) => a.startAt.getTime() - b.startAt.getTime());

  await expireStaleHolds();
  // Release this customer's own abandoned holds on this place (e.g. they closed the payment popup and changed slots).
  await withRetry(() =>
    prisma.booking.updateMany({
      where: { placeId, customerId, status: "PENDING" },
      data: { status: "EXPIRED", seat: null },
    }),
  );

  const activeHolds = await prisma.booking.count({ where: { customerId, status: "PENDING", holdExpiresAt: { gt: new Date() } } });
  if (activeHolds + slots.length > MAX_ACTIVE_HOLDS_PER_CUSTOMER) {
    throw new BookingError("You have too many unpaid slots on hold. Complete or wait for those payments first.", 429);
  }

  const holdUntil = addMinutes(new Date(), HOLD_MINUTES);
  // Optimistic allocation: read free seats, then insert all holds in one short atomic batch.
  // If another customer wins a seat in between, the unique index rejects the batch and we retry.
  let bookings: Awaited<ReturnType<typeof prisma.booking.create>>[] | null = null;
  for (let attempt = 0; attempt < 12 && !bookings; attempt++) {
    const seats = await withRetry(() => pickSeats(placeId, slots.map((s) => s.startAt), place.capacity));
    const full = seats.findIndex((seat) => seat === null);
    if (full !== -1) {
      const slot = slots[full];
      throw new BookingError(`Sorry, the ${fmtDate(slot.startAt, "d MMM")} ${fmtTime(slot.startAt)} slot just got fully booked`, 409);
    }
    try {
      bookings = await prisma.$transaction(
        slots.map((slot, i) =>
          prisma.booking.create({
            data: {
              code: bookingCode(),
              placeId,
              customerId,
              startAt: slot.startAt,
              endAt: slot.endAt,
              seat: seats[i],
              amountPaise: place.pricePaise,
              status: "PENDING",
              holdExpiresAt: holdUntil,
            },
          }),
        ),
      );
    } catch (e) {
      if (!isUniqueViolation(e) && !isTransient(e)) throw e;
      await backoff(attempt);
    }
  }
  if (!bookings) throw new BookingError("This slot is in high demand right now. Please try again.", 409);

  const total = bookings.reduce((s, b) => s + b.amountPaise, 0);
  try {
    const order = await razorpay().orders.create({
      amount: total,
      currency: "INR",
      receipt: bookings[0].code,
      notes: { bookings: bookings.map((b) => b.code).join(","), place: place.name },
    });
    const created = bookings;
    const payment = await withRetry(() =>
      prisma.payment.create({
        data: { customerId, razorpayOrderId: order.id, amountPaise: total, bookings: { connect: created.map((b) => ({ id: b.id })) } },
      }),
    );
    publishPlace(placeId, created.map((b) => b.startAt), "held");
    return { bookings, payment, orderId: order.id, place, total };
  } catch (e) {
    // Release the seats if we could not create the order.
    const ids = bookings.map((b) => b.id);
    await withRetry(() => prisma.booking.updateMany({ where: { id: { in: ids } }, data: { status: "EXPIRED", seat: null } }));
    publishPlace(placeId, bookings.map((b) => b.startAt), "released");
    if (e instanceof BookingError) throw e;
    console.error("[booking] could not create Razorpay order", e);
    throw new BookingError("Payment service is unavailable right now. Please try again in a few minutes.", 502);
  }
}

/**
 * Mark a Razorpay order as paid and confirm its bookings. Idempotent:
 * called by both the checkout verify endpoint and the webhook.
 */
export async function confirmPaidOrder(orderId: string, paymentId: string, signature?: string) {
  const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: orderId }, include: { bookings: true } });
  if (!payment) throw new BookingError("Unknown order", 404);

  const claimed = await withRetry(() => prisma.payment.updateMany({
    where: { id: payment.id, status: { in: ["CREATED", "FAILED"] } },
    data: { status: "PAID", razorpayPaymentId: paymentId, razorpaySignature: signature, paidAt: new Date() },
  }));
  if (claimed.count === 0) return payment; // already processed

  const unavailable: typeof payment.bookings = [];
  for (const b of payment.bookings) {
    if (b.status === "PENDING" && b.seat !== null) {
      await withRetry(() => prisma.booking.update({ where: { id: b.id }, data: { status: "CONFIRMED", holdExpiresAt: null } }));
      continue;
    }
    // The hold expired before payment completed: try to grab a seat again.
    const place = await prisma.place.findUniqueOrThrow({ where: { id: b.placeId } });
    let ok = false;
    for (let attempt = 0; attempt < 8 && !ok; attempt++) {
      const [seat] = await withRetry(() => pickSeats(b.placeId, [b.startAt], place.capacity));
      if (seat === null) break;
      try {
        await prisma.booking.update({ where: { id: b.id }, data: { seat, status: "CONFIRMED", holdExpiresAt: null } });
        ok = true;
      } catch (e) {
        if (!isUniqueViolation(e) && !isTransient(e)) throw e;
        await backoff(attempt);
      }
    }
    if (!ok) unavailable.push(b);
  }

  if (unavailable.length) {
    // Those slots were taken meanwhile: refund them in full automatically.
    const amount = unavailable.reduce((s, b) => s + b.amountPaise, 0);
    let refundId: string | null = null;
    try {
      refundId = (await razorpay().payments.refund(paymentId, { amount, notes: { reason: "Slot no longer available" } })).id;
    } catch (e) {
      // The payment is already marked PAID, so a webhook retry would not come back here.
      // Record what happened so the owner can refund by hand instead of the money silently staying captured.
      console.error(`[refund] automatic refund of ${amount} paise failed for payment ${paymentId}`, (e as Error)?.message);
    }
    if (refundId) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { refundedPaise: { increment: amount }, razorpayRefundId: refundId, status: amount >= payment.amountPaise ? "REFUNDED" : "PARTIALLY_REFUNDED" },
      });
    }
    await prisma.booking.updateMany({
      where: { id: { in: unavailable.map((b) => b.id) } },
      data: {
        status: "CANCELLED",
        seat: null,
        notes: refundId
          ? "Auto-refunded: slot was taken after the hold expired"
          : `${REFUND_PENDING_NOTE} this slot was taken after the payment hold expired and the automatic refund of ${formatINR(amount)} did not go through. It will be refunded manually.`,
      },
    });
  }

  await sendConfirmation(payment.id);
  await announceBooked(payment.id);
  return payment;
}

/** Live update after a payment: slots are now booked (or released if auto-refunded). */
async function announceBooked(paymentId: string) {
  const p = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { bookings: { include: { place: { select: { name: true } }, customer: { select: { name: true } } }, orderBy: { startAt: "asc" } } },
  });
  if (!p) return;
  const byPlace = new Map<string, typeof p.bookings>();
  for (const b of p.bookings) byPlace.set(b.placeId, [...(byPlace.get(b.placeId) ?? []), b]);
  for (const [placeId, list] of byPlace) {
    const confirmed = list.filter((b) => b.status === "CONFIRMED");
    publishPlace(placeId, list.map((b) => b.startAt), confirmed.length ? "booked" : "released", {
      placeName: list[0].place.name,
      customerName: list[0].customer.name,
      count: confirmed.length,
      firstSlot: confirmed[0] ? `${fmtDate(confirmed[0].startAt, "EEE d MMM")}, ${fmtTime(confirmed[0].startAt)}` : null,
      amountPaise: confirmed.reduce((s, b) => s + b.amountPaise, 0),
    });
  }
}

async function sendConfirmation(paymentId: string) {
  const p = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { bookings: { include: { place: true, customer: true }, orderBy: { startAt: "asc" } } },
  });
  const confirmed = p?.bookings.filter((b) => b.status === "CONFIRMED") ?? [];
  if (!p || !confirmed.length) return;
  const customer = confirmed[0].customer;
  const place = confirmed[0].place;
  await sendMail(
    customer.email,
    bookingConfirmedEmail({
      customerName: customer.name,
      placeName: place.name,
      address: place.address,
      slotMinutes: place.slotMinutes,
      prepNotes: place.prepNotes,
      slots: confirmed.map((b) => ({ code: b.code, startAt: b.startAt, endAt: b.endAt, amountPaise: b.amountPaise })),
      totalPaidPaise: p.amountPaise - p.refundedPaise,
      bookingsUrl: `${siteConfig.url}/account/bookings`,
    }),
  );
}

export function refundPercentFor(startAt: Date, now = new Date()) {
  const minutesLeft = (startAt.getTime() - now.getTime()) / 60000;
  return minutesLeft > REFUND_POLICY.thresholdMinutes ? REFUND_POLICY.earlyPercent : REFUND_POLICY.latePercent;
}

/** Customer raises a cancellation ticket. Refund % is locked at the time of raising. */
export async function raiseCancellationTicket(bookingId: string, customerId: string, reason: string) {
  const b = await prisma.booking.findUnique({ where: { id: bookingId }, include: { payment: true } });
  if (!b || b.customerId !== customerId) throw new BookingError("Booking not found", 404);
  if (b.status !== "CONFIRMED") throw new BookingError("Only confirmed bookings can be cancelled");
  if (b.startAt <= new Date()) throw new BookingError("This appointment has already started");
  if (!b.payment?.paidAt) throw new BookingError("No payment found for this booking");

  const refundPercent = refundPercentFor(b.startAt);
  const refundPaise = Math.round((b.amountPaise * refundPercent) / 100);

  const [ticket] = await prisma.$transaction([
    prisma.cancellationTicket.create({
      data: { bookingId, customerId, reason: reason.slice(0, 1000), refundPercent, refundPaise },
    }),
    prisma.booking.update({ where: { id: bookingId }, data: { status: "CANCEL_REQUESTED" } }),
  ]);
  publish({ scope: "owner", kind: "ticket", detail: { code: b.code } });
  return ticket;
}

/** Owner approves: refund via Razorpay, release the seat. */
export async function approveTicket(ticketId: string, ownerNote?: string) {
  const t = await prisma.cancellationTicket.findUnique({
    where: { id: ticketId },
    include: { booking: { include: { payment: true, customer: true, place: true } } },
  });
  if (!t) throw new BookingError("Ticket not found", 404);
  if (t.status !== "OPEN") throw new BookingError("Ticket already resolved");
  const pay = t.booking.payment;
  if (!pay?.razorpayPaymentId) throw new BookingError("Payment reference missing");

  // Claim the ticket first so a double click cannot refund twice.
  const claimed = await prisma.cancellationTicket.updateMany({
    where: { id: t.id, status: "OPEN" },
    data: { status: "APPROVED", ownerNote, resolvedAt: new Date() },
  });
  if (claimed.count === 0) throw new BookingError("Ticket already resolved");

  let refundId: string;
  try {
    const refund = await razorpay().payments.refund(pay.razorpayPaymentId, {
      amount: t.refundPaise,
      notes: { ticketId: t.id, booking: t.booking.code },
    });
    refundId = refund.id;
  } catch (e) {
    await prisma.cancellationTicket.update({ where: { id: t.id }, data: { status: "OPEN", resolvedAt: null } });
    console.error("[refund] Razorpay refund failed", e);
    const msg = (e as { error?: { description?: string } })?.error?.description;
    throw new BookingError(`Refund failed${msg ? `: ${msg}` : ". Check the Razorpay keys and the payment, then try again."}`, 502);
  }

  await prisma.$transaction([
    prisma.payment.update({
      where: { id: pay.id },
      data: {
        refundedPaise: { increment: t.refundPaise },
        razorpayRefundId: refundId,
        status: pay.refundedPaise + t.refundPaise >= pay.amountPaise ? "REFUNDED" : "PARTIALLY_REFUNDED",
      },
    }),
    prisma.booking.update({ where: { id: t.bookingId }, data: { status: "CANCELLED", seat: null } }),
  ]);
  publishPlace(t.booking.placeId, [t.booking.startAt], "cancelled");
  publish({ scope: "owner", kind: "ticket-resolved" });

  await sendMail(
    t.booking.customer.email,
    cancellationApprovedEmail({
      customerName: t.booking.customer.name,
      code: t.booking.code,
      placeName: t.booking.place.name,
      startAt: t.booking.startAt,
      endAt: t.booking.endAt,
      amountPaise: t.booking.amountPaise,
      refundPaise: t.refundPaise,
      refundPercent: t.refundPercent,
      ownerNote,
    }),
  );
}

export async function rejectTicket(ticketId: string, ownerNote?: string) {
  const t = await prisma.cancellationTicket.findUnique({ where: { id: ticketId }, include: { booking: { include: { customer: true, place: true } } } });
  if (!t) throw new BookingError("Ticket not found", 404);
  if (t.status !== "OPEN") throw new BookingError("Ticket already resolved");
  await prisma.$transaction([
    prisma.cancellationTicket.update({ where: { id: t.id }, data: { status: "REJECTED", ownerNote, resolvedAt: new Date() } }),
    prisma.booking.update({ where: { id: t.bookingId }, data: { status: "CONFIRMED" } }),
  ]);
  publish({ scope: "owner", kind: "ticket-resolved" });
  await sendMail(
    t.booking.customer.email,
    cancellationDeclinedEmail({
      customerName: t.booking.customer.name,
      code: t.booking.code,
      placeName: t.booking.place.name,
      startAt: t.booking.startAt,
      endAt: t.booking.endAt,
      ownerNote,
      bookingUrl: `${siteConfig.url}/account/bookings`,
    }),
  );
}

/** Display status: confirmed bookings whose time has passed show as completed. */
export function displayStatus(b: { status: string; endAt: Date }) {
  if (b.status === "CONFIRMED" && b.endAt < new Date()) return "COMPLETED";
  return b.status;
}
````

### `src/lib/razorpay.ts`

````ts
import Razorpay from "razorpay";
import crypto from "crypto";

let instance: Razorpay | null = null;

export function razorpay() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error("Razorpay keys are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env");
  }
  instance ??= new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
  return instance;
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

/** Verify the signature returned by Razorpay Checkout. */
export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  // Fail closed: with no secret, an HMAC with an empty key could be computed by anyone.
  if (!secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return safeEqual(expected, signature);
}

/** Verify the X-Razorpay-Signature header of a webhook call. */
export function verifyWebhookSignature(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}
````

### `src/lib/live.ts`

````ts
import { EventEmitter } from "events";
import { formatInTimeZone } from "date-fns-tz";
import { BUSINESS_TZ } from "./config";

/**
 * In-process live event bus (powers /api/live Server-Sent Events).
 * Stored on globalThis so every route bundle in the same server process shares one bus.
 * Single-instance only: when running several app instances, back publish/subscribe with Redis pub/sub.
 */
export type LiveEvent =
  | {
      scope: "place";
      placeId: string;
      /** Affected calendar dates (YYYY-MM-DD, business timezone). Empty = could affect any date. */
      dates: string[];
      kind: "held" | "released" | "booked" | "cancelled" | "place-updated";
      /** Owner-only details (never sent to public subscribers). */
      detail?: Record<string, unknown>;
    }
  | { scope: "owner"; kind: "ticket" | "ticket-resolved" | "message"; detail?: Record<string, unknown> };

type Bus = EventEmitter;
const g = globalThis as unknown as { __slotlyLiveBus?: Bus };
const bus: Bus =
  g.__slotlyLiveBus ??
  (g.__slotlyLiveBus = (() => {
    const e = new EventEmitter();
    e.setMaxListeners(0);
    return e;
  })());

export function publish(event: LiveEvent) {
  try {
    bus.emit("event", event);
  } catch (e) {
    console.warn("[live] publish failed", (e as Error).message);
  }
}

export function subscribe(listener: (e: LiveEvent) => void) {
  bus.on("event", listener);
  return () => {
    bus.off("event", listener);
  };
}

export function subscriberCount() {
  return bus.listenerCount("event");
}

export function datesOf(starts: Date[]) {
  return Array.from(new Set(starts.map((d) => formatInTimeZone(d, BUSINESS_TZ, "yyyy-MM-dd"))));
}

/** Announce that availability at a place changed on the given slot start times. */
export function publishPlace(placeId: string, starts: Date[], kind: Extract<LiveEvent, { scope: "place" }>["kind"], detail?: Record<string, unknown>) {
  publish({ scope: "place", placeId, dates: datesOf(starts), kind, detail });
}
````

### `src/lib/mail.ts`

````ts
import nodemailer from "nodemailer";
import { after } from "next/server";
import { prisma } from "./prisma";
import { siteConfig } from "./config";
import type { RenderedEmail } from "./email-templates";

/**
 * Email outbox.
 *
 * sendMail() never talks to the mail server directly. It saves the email in the EmailOutbox table
 * (so nothing is lost if the server restarts or Mailjet is down) and then:
 *   1. kicks delivery right after the current response is sent (Next.js `after()`), and
 *   2. a background sweeper (started from src/instrumentation.ts) retries anything due every 30 s.
 * Each email is claimed atomically before sending (PENDING -> SENDING), so it is never sent twice,
 * even when the kick and the sweeper run at the same moment.
 */

export const MAX_ATTEMPTS = 5;
/** Wait before retry N (after the Nth failure): 1 min, 5 min, 30 min, 2 h. */
const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 30 * 60_000, 2 * 60 * 60_000];
/** A send that has not finished within this time is considered crashed and may be retried. */
const LOCK_MS = 5 * 60_000;
const BATCH = 20;
const SENT_RETENTION_DAYS = 30;

type Transport = { sendMail: (msg: { from: string; to: string; subject: string; html: string; text?: string }) => Promise<unknown> };

function createTransport(): Transport | null {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    // On 587 (e.g. Mailjet) insist on STARTTLS so emails and reset links never travel unencrypted.
    requireTLS: Number(process.env.SMTP_PORT || 587) !== 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  });
}

let transport: Transport | null | undefined;
function getTransport() {
  if (transport === undefined) transport = createTransport();
  return transport;
}
/** Tests only: replace the SMTP transport (pass null to simulate "not configured"). */
export function __setTransport(t: Transport | null | undefined) {
  transport = t;
}

/**
 * Queue an email built by one of the templates in ./email-templates.
 * Fast (one database insert); delivery happens right after the response.
 */
export async function sendMail(to: string, email: RenderedEmail) {
  try {
    await prisma.emailOutbox.create({
      data: { to, subject: email.subject.slice(0, 300), title: email.preheader.slice(0, 300), body: email.html, text: email.text },
    });
  } catch (e) {
    // The booking/refund itself must never fail because the outbox is unavailable.
    console.error("[mail] could not queue email", email.subject, (e as Error).message);
    return;
  }
  kickOutbox();
}

/** Deliver due emails as soon as possible without delaying the current response. */
export function kickOutbox() {
  const run = () => void processOutbox().catch((e) => console.error("[mail] outbox run failed", (e as Error).message));
  try {
    after(run); // inside a request: runs once the response has been sent
  } catch {
    setTimeout(run, 0); // outside a request (scripts, tests, sweeper)
  }
}

let running: Promise<{ sent: number; failed: number }> | null = null;

/**
 * Send every email that is due. Safe to call concurrently (from several requests, the sweeper
 * and other server instances): each row is claimed atomically before it is sent.
 */
export async function processOutbox(limit = BATCH): Promise<{ sent: number; failed: number }> {
  if (running) return running; // one run at a time per process; callers share its result
  running = (async () => {
    let sent = 0;
    let failed = 0;
    const now = new Date();
    const due = await prisma.emailOutbox.findMany({
      where: {
        OR: [
          { status: "PENDING", nextAttemptAt: { lte: now } },
          { status: "SENDING", lockedUntil: { lt: now } }, // a sender crashed mid-send
        ],
      },
      orderBy: { createdAt: "asc" },
      take: limit,
      select: { id: true },
    });

    for (const { id } of due) {
      const claimedAt = new Date();
      const claim = await prisma.emailOutbox.updateMany({
        where: {
          id,
          OR: [
            { status: "PENDING", nextAttemptAt: { lte: claimedAt } },
            { status: "SENDING", lockedUntil: { lt: claimedAt } },
          ],
        },
        data: { status: "SENDING", lockedUntil: new Date(claimedAt.getTime() + LOCK_MS), attempts: { increment: 1 } },
      });
      if (claim.count === 0) continue; // someone else is sending it

      const row = await prisma.emailOutbox.findUniqueOrThrow({ where: { id } });
      try {
        await deliver(row.to, row.subject, row.body, row.text);
        // Sent: clear the body so reset links and personal details are not kept around.
        await prisma.emailOutbox.update({ where: { id }, data: { status: "SENT", sentAt: new Date(), lockedUntil: null, lastError: null, body: "", text: "" } });
        sent++;
      } catch (e) {
        const giveUp = row.attempts >= MAX_ATTEMPTS || (e as { permanent?: boolean }).permanent === true;
        const delay = RETRY_DELAYS_MS[Math.min(row.attempts - 1, RETRY_DELAYS_MS.length - 1)];
        await prisma.emailOutbox.update({
          where: { id },
          data: {
            status: giveUp ? "FAILED" : "PENDING",
            nextAttemptAt: new Date(Date.now() + delay),
            lockedUntil: null,
            lastError: String((e as Error).message || e).slice(0, 300),
          },
        });
        failed++;
        console.warn(`[mail] "${row.subject}" to ${row.to} failed (attempt ${row.attempts}/${MAX_ATTEMPTS})${giveUp ? ", giving up" : ", will retry"}`);
      }
    }
    return { sent, failed };
  })();
  try {
    return await running;
  } finally {
    running = null;
  }
}

async function deliver(to: string, subject: string, html: string, text: string) {
  const t = getTransport();
  if (!t) {
    if (process.env.NODE_ENV === "production") {
      // Never print email bodies (reset links, personal data) in production logs.
      throw Object.assign(new Error("Email is not configured (set the SMTP_* values in .env)"), { permanent: true });
    }
    console.info(`\n[mail:dev] To: ${to}\nSubject: ${subject}\n${text || html.replace(/<[^>]+>/g, " ")}\n`);
    return;
  }
  await t.sendMail({ from: process.env.MAIL_FROM || siteConfig.email, to, subject, html, ...(text ? { text } : {}) });
}

/** Owner action: put failed emails back in the queue and send them now. */
export async function retryFailedEmails() {
  const r = await prisma.emailOutbox.updateMany({
    where: { status: "FAILED" },
    data: { status: "PENDING", attempts: 0, nextAttemptAt: new Date(), lastError: null },
  });
  if (r.count) kickOutbox();
  return r.count;
}

/** Remove sent emails older than the retention period (their bodies are already empty). */
export async function pruneSentEmails() {
  const cutoff = new Date(Date.now() - SENT_RETENTION_DAYS * 86_400_000);
  await prisma.emailOutbox.deleteMany({ where: { status: "SENT", sentAt: { lt: cutoff } } });
}

const g = globalThis as unknown as { __slotlyOutboxSweeper?: ReturnType<typeof setInterval> };

/** Background sweeper: retries due emails every 30 s and catches anything left after a restart. */
export function startOutboxSweeper(intervalMs = 30_000) {
  if (g.__slotlyOutboxSweeper) return;
  let ticks = 0;
  const tick = () => {
    void processOutbox().catch((e) => console.error("[mail] sweeper run failed", (e as Error).message));
    if (++ticks % 120 === 0) void pruneSentEmails().catch(() => {}); // about once an hour
  };
  setTimeout(tick, 5_000); // shortly after the server starts: send anything left pending
  g.__slotlyOutboxSweeper = setInterval(tick, intervalMs);
  g.__slotlyOutboxSweeper.unref?.();
}
````

### `src/lib/email-templates.ts`

````ts
/**
 * Transactional email templates.
 * Email-client-safe HTML (tables + inline styles, 600px), a hidden preheader, and a plain-text version.
 * Every value that can come from users or the database is escaped.
 */
import { siteConfig, REFUND_POLICY } from "./config";
import { escapeHtml as h } from "./security";
import { fmtDate, fmtTime, formatINR } from "./utils";

export type RenderedEmail = { subject: string; preheader: string; html: string; text: string };

const C = {
  page: "#faf9f6",
  card: "#ffffff",
  ink: "#1a1a1a",
  muted: "#5c5a55",
  border: "#e5e2dc",
  soft: "#f2f0eb",
  accent: "#bf532d",
};
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "Manrope,'Segoe UI',Helvetica,Arial,sans-serif";

type Row = [label: string, value: string];

function detailsTable(rows: Row[]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:20px 0;border-top:1px solid ${C.border}">
${rows
  .map(
    ([l, v]) => `<tr>
  <td style="padding:12px 0;border-bottom:1px solid ${C.border};font:13px/1.4 ${SANS};color:${C.muted};width:38%;vertical-align:top">${h(l)}</td>
  <td style="padding:12px 0;border-bottom:1px solid ${C.border};font:600 14px/1.4 ${SANS};color:${C.ink};vertical-align:top">${v}</td>
</tr>`,
  )
  .join("")}
</table>`;
}

function button(label: string, url: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px"><tr>
  <td style="border-radius:6px;background:${C.accent}">
    <a href="${h(url)}" style="display:inline-block;padding:12px 22px;font:600 14px/1 ${SANS};color:#ffffff;text-decoration:none;border-radius:6px">${h(label)}</a>
  </td></tr></table>`;
}

function callout(title: string, body: string) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 4px"><tr>
  <td style="background:${C.soft};border-left:3px solid ${C.accent};padding:14px 16px">
    <p style="margin:0 0 4px;font:600 13px/1.4 ${SANS};color:${C.ink}">${h(title)}</p>
    <p style="margin:0;font:14px/1.6 ${SANS};color:${C.muted}">${body}</p>
  </td></tr></table>`;
}

const p = (html: string, extra = "") => `<p style="margin:0 0 14px;font:15px/1.6 ${SANS};color:${C.ink};${extra}">${html}</p>`;
const small = (html: string) => `<p style="margin:14px 0 0;font:13px/1.6 ${SANS};color:${C.muted}">${html}</p>`;

/** Full HTML document around the email content. */
function layout({ preheader, label, title, content }: { preheader: string; label: string; title: string; content: string }) {
  const name = h(siteConfig.name);
  const url = siteConfig.url.replace(/\/$/, "");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${h(title)}</title></head>
<body style="margin:0;padding:0;background:${C.page}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${h(preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page}"><tr><td align="center" style="padding:32px 16px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
    <tr><td style="padding:0 4px 16px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td style="font:22px/1 ${SERIF};color:${C.ink}">${name}<span style="color:${C.accent}">.</span></td>
        <td align="right" style="font:600 11px/1 ${SANS};letter-spacing:1.4px;text-transform:uppercase;color:${C.muted}">${h(label)}</td>
      </tr></table>
    </td></tr>
    <tr><td style="background:${C.card};border:1px solid ${C.border};border-radius:8px;padding:32px 32px 28px">
      <h1 style="margin:0 0 16px;font:400 26px/1.25 ${SERIF};color:${C.ink}">${h(title)}</h1>
      ${content}
    </td></tr>
    <tr><td style="padding:20px 4px 0;font:12px/1.7 ${SANS};color:${C.muted}">
      Need help? Reply to this email or contact <a href="mailto:${h(siteConfig.email)}" style="color:${C.ink}">${h(siteConfig.email)}</a> · ${h(siteConfig.phone)}<br>
      ${h(siteConfig.address)}<br>
      <a href="${url}/legal/refund" style="color:${C.muted}">Refund policy</a> · <a href="${url}/legal/terms" style="color:${C.muted}">Terms</a> · <a href="${url}/legal/privacy" style="color:${C.muted}">Privacy</a><br>
      You are receiving this because of a booking or account action on ${name}.
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

function textFooter() {
  return `\n\n--\nNeed help? Reply to this email or contact ${siteConfig.email} · ${siteConfig.phone}\n${siteConfig.address}\nRefund policy: ${siteConfig.url}/legal/refund`;
}

/* ───────────────────────── Booking confirmed ───────────────────────── */

export type ConfirmedSlot = { code: string; startAt: Date; endAt: Date; amountPaise: number };

export function bookingConfirmedEmail(input: {
  customerName: string;
  placeName: string;
  address: string | null;
  slotMinutes: number;
  prepNotes: string | null;
  slots: ConfirmedSlot[];
  totalPaidPaise: number;
  bookingsUrl: string;
}): RenderedEmail {
  const { slots } = input;
  const first = slots[0];
  const many = slots.length > 1;
  const subject = many ? `Booking confirmed: ${input.placeName} (${slots.length} slots)` : `Booking confirmed: ${input.placeName}, ${fmtDate(first.startAt, "EEE d MMM")} at ${fmtTime(first.startAt)}`;
  const preheader = many
    ? `${slots.length} slots at ${input.placeName}, starting ${fmtDate(first.startAt, "EEE d MMM")} at ${fmtTime(first.startAt)}. Paid ${formatINR(input.totalPaidPaise)}.`
    : `${fmtDate(first.startAt)} · ${fmtTime(first.startAt)} - ${fmtTime(first.endAt)} at ${input.placeName}. Paid ${formatINR(input.totalPaidPaise)}.`;

  const rows: Row[] = many
    ? [
        ["Place", h(input.placeName)],
        ...(input.address ? ([["Address", h(input.address)]] as Row[]) : []),
        ["Slots", slots.map((s) => `${fmtDate(s.startAt, "EEE d MMM yyyy")} · ${fmtTime(s.startAt)} - ${fmtTime(s.endAt)} <span style="color:${C.muted};font-weight:400">(${h(s.code)})</span>`).join("<br>")],
        ["Duration", `${input.slotMinutes} min each`],
        ["Amount paid", formatINR(input.totalPaidPaise)],
      ]
    : [
        ["Booking ID", h(first.code)],
        ["Place", h(input.placeName)],
        ["Date", fmtDate(first.startAt, "EEEE, d MMMM yyyy")],
        ["Time", `${fmtTime(first.startAt)} - ${fmtTime(first.endAt)} (${input.slotMinutes} min)`],
        ...(input.address ? ([["Address", h(input.address)]] as Row[]) : []),
        ["Amount paid", formatINR(input.totalPaidPaise)],
      ];

  const content = [
    p(`Hi ${h(input.customerName)},`),
    p(`Your payment was received and your ${many ? "bookings are" : "booking is"} confirmed. Here are the details:`),
    detailsTable(rows),
    input.prepNotes ? callout("Before you come", h(input.prepNotes)) : "",
    button("View my bookings", input.bookingsUrl),
    small(
      `Need to cancel? Raise a cancellation from <em>My bookings</em> before your slot starts. Once approved, you get ${REFUND_POLICY.earlyPercent}% back if you cancel more than 1 hour before, or ${REFUND_POLICY.latePercent}% within the last hour.`,
    ),
  ].join("\n");

  const text = [
    `Hi ${input.customerName},`,
    ``,
    `Your payment was received and your ${many ? "bookings are" : "booking is"} confirmed.`,
    ``,
    `Place: ${input.placeName}`,
    ...(input.address ? [`Address: ${input.address}`] : []),
    ...slots.map((s) => `${many ? "Slot" : "When"}: ${fmtDate(s.startAt, "EEEE, d MMMM yyyy")}, ${fmtTime(s.startAt)} - ${fmtTime(s.endAt)} (Booking ID ${s.code})`),
    `Duration: ${input.slotMinutes} min${many ? " each" : ""}`,
    `Amount paid: ${formatINR(input.totalPaidPaise)}`,
    ...(input.prepNotes ? [``, `Before you come: ${input.prepNotes}`] : []),
    ``,
    `View my bookings: ${input.bookingsUrl}`,
    ``,
    `Need to cancel? Raise a cancellation from My bookings before your slot starts. Once approved, you get ${REFUND_POLICY.earlyPercent}% back if you cancel more than 1 hour before, or ${REFUND_POLICY.latePercent}% within the last hour.`,
  ].join("\n") + textFooter();

  return { subject, preheader, html: layout({ preheader, label: "Booking confirmed", title: many ? "Your bookings are confirmed" : "Your booking is confirmed", content }), text };
}

/* ──────────────────────── Cancellation approved ──────────────────────── */

export function cancellationApprovedEmail(input: {
  customerName: string;
  code: string;
  placeName: string;
  startAt: Date;
  endAt: Date;
  amountPaise: number;
  refundPaise: number;
  refundPercent: number;
  ownerNote?: string | null;
}): RenderedEmail {
  const subject = `Cancellation approved: refund of ${formatINR(input.refundPaise)} (${input.code})`;
  const preheader = `Your booking at ${input.placeName} is cancelled. ${formatINR(input.refundPaise)} is on its way back to you.`;
  const content = [
    p(`Hi ${h(input.customerName)},`),
    p(`Your cancellation has been approved and your refund has been started.`),
    detailsTable([
      ["Booking ID", h(input.code)],
      ["Place", h(input.placeName)],
      ["Was booked for", `${fmtDate(input.startAt, "EEE d MMM yyyy")} · ${fmtTime(input.startAt)} - ${fmtTime(input.endAt)}`],
      ["Amount paid", formatINR(input.amountPaise)],
      ["Refund", `${formatINR(input.refundPaise)} <span style="color:${C.muted};font-weight:400">(${input.refundPercent}%)</span>`],
      ["Refunded to", "Your original payment method"],
      ["Expected in", "5-7 working days"],
    ]),
    input.ownerNote ? callout("Note from us", h(input.ownerNote)) : "",
    small(`The refund can take a few days to show on your statement, depending on your bank.`),
  ].join("\n");
  const text = [
    `Hi ${input.customerName},`,
    ``,
    `Your cancellation has been approved and your refund has been started.`,
    ``,
    `Booking ID: ${input.code}`,
    `Place: ${input.placeName}`,
    `Was booked for: ${fmtDate(input.startAt, "EEE d MMM yyyy")}, ${fmtTime(input.startAt)} - ${fmtTime(input.endAt)}`,
    `Amount paid: ${formatINR(input.amountPaise)}`,
    `Refund: ${formatINR(input.refundPaise)} (${input.refundPercent}%) to your original payment method, usually within 5-7 working days.`,
    ...(input.ownerNote ? [``, `Note from us: ${input.ownerNote}`] : []),
  ].join("\n") + textFooter();
  return { subject, preheader, html: layout({ preheader, label: "Cancellation", title: "Your cancellation is approved", content }), text };
}

/* ──────────────────────── Cancellation declined ──────────────────────── */

export function cancellationDeclinedEmail(input: {
  customerName: string;
  code: string;
  placeName: string;
  startAt: Date;
  endAt: Date;
  ownerNote?: string | null;
  bookingUrl: string;
}): RenderedEmail {
  const subject = `Your booking ${input.code} is still confirmed`;
  const preheader = `Your cancellation request was declined. Your booking at ${input.placeName} remains confirmed.`;
  const content = [
    p(`Hi ${h(input.customerName)},`),
    p(`We reviewed your cancellation request and could not approve it this time. Your booking remains confirmed:`),
    detailsTable([
      ["Booking ID", h(input.code)],
      ["Place", h(input.placeName)],
      ["Date", fmtDate(input.startAt, "EEEE, d MMMM yyyy")],
      ["Time", `${fmtTime(input.startAt)} - ${fmtTime(input.endAt)}`],
      ["Status", "Confirmed"],
    ]),
    input.ownerNote ? callout("Reason", h(input.ownerNote)) : "",
    button("View booking", input.bookingUrl),
    small(`If you have questions about this decision, just reply to this email.`),
  ].join("\n");
  const text = [
    `Hi ${input.customerName},`,
    ``,
    `We reviewed your cancellation request and could not approve it this time. Your booking remains confirmed.`,
    ``,
    `Booking ID: ${input.code}`,
    `Place: ${input.placeName}`,
    `When: ${fmtDate(input.startAt, "EEEE, d MMMM yyyy")}, ${fmtTime(input.startAt)} - ${fmtTime(input.endAt)}`,
    ...(input.ownerNote ? [``, `Reason: ${input.ownerNote}`] : []),
    ``,
    `View booking: ${input.bookingUrl}`,
  ].join("\n") + textFooter();
  return { subject, preheader, html: layout({ preheader, label: "Cancellation", title: "Your booking is still confirmed", content }), text };
}

/* ─────────────────────────── Password reset ─────────────────────────── */

export function passwordResetEmail(input: { name: string; link: string; minutes: number }): RenderedEmail {
  const subject = `Reset your ${siteConfig.name} password`;
  const preheader = `Use this link within ${input.minutes} minutes to choose a new password.`;
  const content = [
    p(`Hi ${h(input.name)},`),
    p(`We received a request to reset the password for your account. Click the button below to choose a new one.`),
    button("Reset password", input.link),
    small(`This link works once and expires in ${input.minutes} minutes. If the button does not work, copy this address into your browser:<br><a href="${h(input.link)}" style="color:${C.ink};word-break:break-all">${h(input.link)}</a>`),
    small(`Didn't ask for this? You can ignore this email. Your password stays the same.`),
  ].join("\n");
  const text = [
    `Hi ${input.name},`,
    ``,
    `We received a request to reset the password for your account.`,
    `Choose a new password here (works once, expires in ${input.minutes} minutes):`,
    input.link,
    ``,
    `Didn't ask for this? You can ignore this email. Your password stays the same.`,
  ].join("\n") + textFooter();
  return { subject, preheader, html: layout({ preheader, label: "Account", title: "Reset your password", content }), text };
}
````

### `src/lib/uploads.ts`

````ts
import crypto from "crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectVersionsCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { prisma } from "./prisma";

/**
 * Place photo storage on Backblaze B2 (S3-compatible API), configured with B2_ENDPOINT, B2_KEY_ID,
 * B2_APPLICATION_KEY and B2_BUCKET. The bucket stays private; photos are streamed through
 * /api/uploads/[name], so the stored URL is `/api/uploads/<random name>`.
 * Photos are deleted when their place is deleted or when the owner replaces or removes the photo.
 */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const UPLOAD_NAME = /^[a-f0-9]{32}\.(jpg|png|webp)$/;
const URL_PREFIX = "/api/uploads/";
/** Objects are stored under this prefix in the bucket. */
const KEY_PREFIX = "places/";

const TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;
type Ext = keyof typeof TYPES;

/** Detect the real image type from the file's first bytes (never trust the name or the browser's MIME type). */
export function sniffImage(buf: Uint8Array): Ext | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  if (buf.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => buf[i] === b)) return "png";
  if (buf.length >= 12 && String.fromCharCode(...buf.slice(0, 4)) === "RIFF" && String.fromCharCode(...buf.slice(8, 12)) === "WEBP") return "webp";
  return null;
}

/* ───────────────────────── Backblaze B2 ───────────────────────── */

type B2 = { client: Pick<S3Client, "send">; bucket: string };
let b2: B2 | null | undefined;

function createB2(): B2 | null {
  const { B2_ENDPOINT, B2_KEY_ID, B2_APPLICATION_KEY, B2_BUCKET } = process.env;
  if (!B2_ENDPOINT || !B2_KEY_ID || !B2_APPLICATION_KEY || !B2_BUCKET) return null;
  const endpoint = B2_ENDPOINT.startsWith("http") ? B2_ENDPOINT : `https://${B2_ENDPOINT}`;
  // The region is part of the endpoint: https://s3.<region>.backblazeb2.com
  const region = process.env.B2_REGION || /s3\.([a-z0-9-]+)\.backblazeb2\.com/.exec(endpoint)?.[1] || "us-west-004";
  const client = new S3Client({
    endpoint,
    region,
    credentials: { accessKeyId: B2_KEY_ID, secretAccessKey: B2_APPLICATION_KEY },
    // Only send/validate checksums when an operation requires them (B2 compatibility).
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return { client, bucket: B2_BUCKET };
}

function getB2() {
  if (b2 === undefined) b2 = createB2();
  return b2;
}
/** Tests only: replace the B2 client (pass null to simulate "not configured"). */
export function __setB2(v: B2 | null | undefined) {
  b2 = v;
}

/* ───────────────────────── Save / read / delete ───────────────────────── */

export async function saveImage(buf: Uint8Array) {
  const ext = sniffImage(buf);
  if (!ext) throw new Error("Only JPEG, PNG or WebP images are allowed");
  if (buf.length > MAX_UPLOAD_BYTES) throw new Error("Image must be 5 MB or smaller");
  const name = `${crypto.randomBytes(16).toString("hex")}.${ext}`;
  const s = getB2();
  if (!s) {
    console.error("[uploads] photo storage is not configured (set the B2_* values in .env)");
    throw new Error("Photo storage is not configured. Please try again later.");
  }
  await s.client.send(
    new PutObjectCommand({
      Bucket: s.bucket,
      Key: KEY_PREFIX + name,
      Body: buf,
      ContentType: TYPES[ext],
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return { name, url: URL_PREFIX + name };
}

/* In-memory cache of served photos. Names are random and never reused, so a cached copy never goes stale;
   it keeps repeat views from turning into B2 downloads. Least recently used photos are dropped first. */
type Img = { data: Uint8Array; type: string };
const CACHE_MAX_BYTES = 64 * 1024 * 1024;
const cg = globalThis as unknown as { __slotlyImgCache?: Map<string, Img>; __slotlyImgCacheBytes?: number };
const cache = (cg.__slotlyImgCache ??= new Map<string, Img>());

export function cachedImage(name: string): Img | undefined {
  const img = cache.get(name);
  if (img) {
    cache.delete(name); // mark as recently used
    cache.set(name, img);
  }
  return img;
}
function remember(name: string, img: Img) {
  if (img.data.byteLength > CACHE_MAX_BYTES / 8) return;
  forget(name);
  cache.set(name, img);
  cg.__slotlyImgCacheBytes = (cg.__slotlyImgCacheBytes ?? 0) + img.data.byteLength;
  for (const [k] of cache) {
    if ((cg.__slotlyImgCacheBytes ?? 0) <= CACHE_MAX_BYTES) break;
    forget(k);
  }
}
function forget(name: string) {
  const v = cache.get(name);
  if (!v) return;
  cache.delete(name);
  cg.__slotlyImgCacheBytes = (cg.__slotlyImgCacheBytes ?? 0) - v.data.byteLength;
}

export async function readImage(name: string): Promise<Img | null> {
  if (!UPLOAD_NAME.test(name)) return null;
  const hit = cachedImage(name);
  if (hit) return hit;
  const type = TYPES[name.split(".").pop() as Ext];
  const s = getB2();
  if (!s) return null;
  try {
    const r = await s.client.send(new GetObjectCommand({ Bucket: s.bucket, Key: KEY_PREFIX + name }));
    if (!r.Body) return null;
    const img = { data: await r.Body.transformToByteArray(), type };
    remember(name, img);
    return img;
  } catch (e) {
    const status = (e as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
    if (status !== 404) console.error("[uploads] B2 read failed", name, (e as Error).name);
    return null;
  }
}

/** The upload name inside a stored image URL, or null for external (https) URLs and anything else. */
export function uploadNameFromUrl(url: string | null | undefined) {
  if (!url?.startsWith(URL_PREFIX)) return null;
  const name = url.slice(URL_PREFIX.length);
  return UPLOAD_NAME.test(name) ? name : null;
}

/** Permanently delete an uploaded photo from B2 (every stored version, not just a "hide" marker). */
export async function deleteImage(name: string) {
  if (!UPLOAD_NAME.test(name)) return;
  forget(name);
  const s = getB2();
  if (!s) throw new Error("Photo storage is not configured");
  const key = KEY_PREFIX + name;
  // B2 buckets keep old versions by default; a plain delete would only hide the file.
  const listed = await s.client.send(new ListObjectVersionsCommand({ Bucket: s.bucket, Prefix: key }));
  const versions = [...(listed.Versions ?? []), ...(listed.DeleteMarkers ?? [])].filter((v) => v.Key === key && v.VersionId);
  for (const v of versions) {
    await s.client.send(new DeleteObjectCommand({ Bucket: s.bucket, Key: key, VersionId: v.VersionId }));
  }
}

/**
 * Delete a photo that a place no longer uses, unless another place still shows the same image.
 * Never throws: a storage error must not fail the owner's save or delete (it is logged instead).
 */
export async function deleteImageIfUnused(url: string | null | undefined) {
  const name = uploadNameFromUrl(url);
  if (!name) return false;
  try {
    const stillUsed = await prisma.place.count({ where: { imageUrl: URL_PREFIX + name } });
    if (stillUsed > 0) return false;
    await deleteImage(name);
    return true;
  } catch (e) {
    console.error("[uploads] could not delete photo", name, (e as Error).message);
    return false;
  }
}
````

### `src/middleware.ts`

````ts
import { withAuth, type NextRequestWithAuth } from "next-auth/middleware";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { isSameOriginRequest } from "@/lib/security";

const pageAuth = withAuth(
  function middleware(req) {
    const role = req.nextauth.token?.role;
    if (req.nextUrl.pathname.startsWith("/dashboard") && role !== "OWNER") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  },
  {
    pages: { signIn: "/login" },
    secret: process.env.NEXTAUTH_SECRET,
    // A token without an id was revoked (password changed / user removed).
    callbacks: { authorized: ({ token }) => Boolean(token?.id) },
  },
);

/** Routes that legitimately receive cross-site POSTs (they have their own verification). */
const CROSS_SITE_ALLOWED = ["/api/payments/webhook", "/api/auth/"];

export default function middleware(req: NextRequest, event: NextFetchEvent) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/")) {
    if (!CROSS_SITE_ALLOWED.some((p) => pathname.startsWith(p)) && !isSameOriginRequest(req.method, req.headers, req.url)) {
      return NextResponse.json({ error: "Cross-site request blocked" }, { status: 403 });
    }
    return NextResponse.next();
  }
  return pageAuth(req as NextRequestWithAuth, event);
}

export const config = { matcher: ["/dashboard/:path*", "/account/:path*", "/api/:path*"] };
````

### `src/instrumentation.ts`

````ts
/**
 * Runs once when the Next.js server starts.
 * Starts the email outbox sweeper (Node.js runtime only; not in the edge middleware runtime).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startOutboxSweeper } = await import("./lib/mail");
    startOutboxSweeper();
  }
}
````

### `src/types/next-auth.d.ts`

````ts
import type { Role } from "@prisma/client";
import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      image?: string | null;
      role: Role;
    };
  }
  interface User {
    role?: Role;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: Role;
    /** sessionVersion at login time */
    sv?: number;
    /** last time the token was re-validated against the database (ms) */
    checkedAt?: number;
  }
}
````

### `src/components/live/use-live.ts`

````ts
"use client";

import { useEffect, useRef, useState } from "react";

export type LiveMessage = {
  scope: "place" | "owner" | "system";
  kind: string;
  placeId?: string;
  dates?: string[];
  detail?: Record<string, unknown>;
};

/**
 * Subscribe to /api/live Server-Sent Events.
 * - Bursts of events are batched into one `onChange` call (debounced).
 * - Safety net: also calls `onChange` every `pollMs` and when the tab becomes visible again,
 *   so the page stays fresh even if the stream drops (proxies, sleep, network changes).
 * Returns whether the stream is currently connected.
 */
export function useLive(url: string | null, onChange: (events: LiveMessage[]) => void, { debounceMs = 400, pollMs = 60_000 } = {}) {
  const [connected, setConnected] = useState(false);
  const handler = useRef(onChange);
  handler.current = onChange;

  useEffect(() => {
    if (!url) return;
    let queue: LiveMessage[] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    const flush = () => {
      const batch = queue;
      queue = [];
      handler.current(batch);
    };
    const enqueue = (m: LiveMessage) => {
      queue.push(m);
      clearTimeout(timer);
      timer = setTimeout(flush, debounceMs);
    };

    const es = new EventSource(url);
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false); // EventSource reconnects by itself
    es.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data) as LiveMessage;
        if (msg.scope === "system") return;
        enqueue(msg);
      } catch {}
    };

    const poll = setInterval(() => {
      if (document.visibilityState === "visible") handler.current([]);
    }, pollMs);
    const onVisible = () => document.visibilityState === "visible" && handler.current([]);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      es.close();
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onVisible);
      setConnected(false);
    };
  }, [url, debounceMs, pollMs]);

  return connected;
}
````

### `src/components/live/owner-live.tsx`

````tsx
"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useLive, type LiveMessage } from "./use-live";
import { formatINR } from "@/lib/utils";

/**
 * Keeps every owner dashboard page live: on any booking/ticket/message change it re-renders the
 * current page with fresh server data (router.refresh) and shows a short notice for new activity.
 * Renders nothing (no on-screen indicator).
 */
export function OwnerLive() {
  const router = useRouter();
  useLive("/api/live?owner=1", (events: LiveMessage[]) => {
    for (const e of events) {
      const d = e.detail ?? {};
      if (e.scope === "place" && e.kind === "booked" && Number(d.count) > 0) {
        const more = Number(d.count) > 1 ? ` (+${Number(d.count) - 1} more)` : "";
        toast.success(`New booking: ${d.customerName} · ${d.placeName}`, { description: `${d.firstSlot}${more} · ${formatINR(Number(d.amountPaise))}` });
      } else if (e.scope === "owner" && e.kind === "ticket") {
        toast.info("New cancellation request", { description: d.code ? `Booking ${d.code}` : undefined });
      } else if (e.scope === "owner" && e.kind === "message") {
        toast.info("New message from the contact form");
      }
    }
    router.refresh();
  });
  return null;
}
````

## 23. Appendix B: verbatim source of every API route

### `src/app/api/auth/[...nextauth]/route.ts`

````ts
import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth";

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
````

### `src/app/api/bookings/[id]/cancel/route.ts`

````ts
import { z } from "zod";
import { handle, limitOrThrow, ok, parseBody, userOrThrow } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { raiseCancellationTicket } from "@/lib/booking";

const schema = z.object({ reason: z.string().trim().min(5, "Please tell us a little more (min 5 characters)").max(1000) });

export function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await userOrThrow();
    limitOrThrow(`cancel:${user.id}`, LIMITS.cancelBooking);
    const { id } = await params;
    const { reason } = await parseBody(req, schema);
    const ticket = await raiseCancellationTicket(id, user.id, reason);
    return ok({ ticketId: ticket.id, refundPercent: ticket.refundPercent, refundPaise: ticket.refundPaise });
  });
}
````

### `src/app/api/bookings/route.ts`

````ts
import { z } from "zod";
import { handle, ipOf, limitOrThrow, ok, parseBody, userOrThrow } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { createHoldAndOrder, BookingError, MAX_SLOTS_PER_ORDER } from "@/lib/booking";
import { prisma } from "@/lib/prisma";
import { HOLD_MINUTES } from "@/lib/config";

const schema = z.object({
  placeId: z.string().min(1).max(40),
  startAts: z.array(z.string().min(1).max(40)).min(1, "Select at least one slot").max(MAX_SLOTS_PER_ORDER, `You can book up to ${MAX_SLOTS_PER_ORDER} slots at a time`),
  notes: z.string().max(500).optional(),
});

export function POST(req: Request) {
  return handle(async () => {
    const user = await userOrThrow();
    if (user.role === "OWNER") throw new BookingError("Owner accounts cannot book. Use a customer account.", 403);
    limitOrThrow(`booking:${user.id}`, LIMITS.createBooking);
    limitOrThrow(`booking:ip:${ipOf(req)}`, LIMITS.createBookingPerIp);
    const { placeId, startAts, notes } = await parseBody(req, schema);
    const { bookings, payment, orderId, place, total } = await createHoldAndOrder(placeId, startAts, user.id);
    if (notes) await prisma.booking.updateMany({ where: { id: { in: bookings.map((b) => b.id) } }, data: { notes } });
    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    return ok({
      paymentId: payment.id,
      bookingCodes: bookings.map((b) => b.code),
      orderId,
      amount: total,
      currency: "INR",
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID,
      placeName: place.name,
      holdMinutes: HOLD_MINUTES,
      prefill: { name: dbUser?.name, email: dbUser?.email, contact: dbUser?.phone ?? undefined },
    });
  });
}
````

### `src/app/api/contact/route.ts`

````ts
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handle, ipOf, limitOrThrow, ok, parseBody } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { publish } from "@/lib/live";
import { emailField, nameField } from "@/lib/validation";

const schema = z.object({
  name: nameField,
  email: emailField,
  subject: z.string().trim().min(3, "Subject is too short").max(150),
  message: z.string().trim().min(10, "Message is too short").max(3000),
  // Honeypot: hidden from people, bots tend to fill it.
  website: z.string().max(200).optional(),
});

export function POST(req: Request) {
  return handle(async () => {
    limitOrThrow(`contact:${ipOf(req)}`, LIMITS.contact);
    const { website, ...data } = await parseBody(req, schema);
    if (website) return ok({ ok: true }, 201); // pretend success for bots
    await prisma.contactMessage.create({ data });
    publish({ scope: "owner", kind: "message" });
    return ok({ ok: true }, 201);
  });
}
````

### `src/app/api/cron/outbox/route.ts`

````ts
import crypto from "crypto";
import { NextResponse } from "next/server";
import { processOutbox, pruneSentEmails } from "@/lib/mail";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Backup trigger for hosts where servers don't stay running (serverless) or for an external cron.
 * Call: GET /api/cron/outbox with header "Authorization: Bearer <CRON_SECRET>".
 * Disabled (404) unless CRON_SECRET is set.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const given = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const result = await processOutbox(50);
  await pruneSentEmails();
  return NextResponse.json(result);
}
````

### `src/app/api/forgot-password/route.ts`

````ts
import crypto from "crypto";
import { addMinutes } from "date-fns";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handle, ipOf, limitOrThrow, ok, parseBody } from "@/lib/api";
import { sendMail } from "@/lib/mail";
import { passwordResetEmail } from "@/lib/email-templates";
import { siteConfig } from "@/lib/config";
import { LIMITS, rateLimit } from "@/lib/security";
import { emailField } from "@/lib/validation";

const schema = z.object({ email: emailField });
const RESET_MINUTES = 30;

export function POST(req: Request) {
  return handle(async () => {
    limitOrThrow(`forgot:ip:${ipOf(req)}`, LIMITS.forgotPerIp);
    const { email } = await parseBody(req, schema);
    // Per-email limit is silent so the response never reveals whether the account exists.
    const perEmail = rateLimit(`forgot:email:${email}`, LIMITS.forgotPerEmail.limit, LIMITS.forgotPerEmail.windowMs);
    const user = perEmail.ok ? await prisma.user.findUnique({ where: { email } }) : null;
    if (user) {
      const token = crypto.randomBytes(32).toString("hex");
      await prisma.$transaction([
        // Only the newest link works.
        prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } }),
        prisma.passwordResetToken.create({
          data: {
            userId: user.id,
            tokenHash: crypto.createHash("sha256").update(token).digest("hex"),
            expiresAt: addMinutes(new Date(), RESET_MINUTES),
          },
        }),
      ]);
      const link = `${siteConfig.url}/reset-password?token=${token}`;
      await sendMail(user.email, passwordResetEmail({ name: user.name, link, minutes: RESET_MINUTES }));
    }
    return ok();
  });
}
````

### `src/app/api/live/route.ts`

````ts
import { NextResponse } from "next/server";
import { apiUser } from "@/lib/session";
import { subscribe, subscriberCount, type LiveEvent } from "@/lib/live";
import { expireStaleHolds } from "@/lib/booking";
import { clientIp, rateLimit } from "@/lib/security";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Server-Sent Events stream of live booking changes.
 *  - /api/live?place=<id>  public: only "this place's availability changed" (no customer data)
 *  - /api/live?owner=1     owner only: every change, with details for notifications
 */

/** Open streams per client IP and in total (each stream holds a connection and memory). */
const MAX_STREAMS_PER_IP = 6;
const MAX_STREAMS_TOTAL = 2000;
/** Streams are closed after this long; the browser reconnects (EventSource retry) and is re-authorised. */
const MAX_STREAM_MS = 30 * 60_000;

const open = (globalThis as unknown as { __slotlyLiveOpen?: Map<string, number> }).__slotlyLiveOpen ?? new Map<string, number>();
(globalThis as unknown as { __slotlyLiveOpen?: Map<string, number> }).__slotlyLiveOpen = open;
const totalOpen = () => [...open.values()].reduce((a, b) => a + b, 0);

// While anyone is watching, release expired payment holds every 30 s so freed slots appear live.
const g = globalThis as unknown as { __slotlyLiveSweep?: ReturnType<typeof setInterval> };
function ensureSweeper() {
  if (g.__slotlyLiveSweep) return;
  g.__slotlyLiveSweep = setInterval(() => {
    if (subscriberCount() === 0) {
      clearInterval(g.__slotlyLiveSweep);
      g.__slotlyLiveSweep = undefined;
      return;
    }
    void expireStaleHolds();
  }, 30_000);
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const placeId = url.searchParams.get("place");
  const ownerStream = url.searchParams.get("owner") === "1";

  const ip = clientIp(req.headers);
  if (!rateLimit(`live:${ip}`, 60, 60_000).ok) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  if (ownerStream) {
    const user = await apiUser();
    if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
    if (user.role !== "OWNER") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  } else if (!placeId || !/^[a-z0-9]{8,40}$/i.test(placeId)) {
    return NextResponse.json({ error: "Invalid place" }, { status: 400 });
  }

  if ((open.get(ip) ?? 0) >= MAX_STREAMS_PER_IP || totalOpen() >= MAX_STREAMS_TOTAL) {
    return NextResponse.json({ error: "Too many open connections" }, { status: 429, headers: { "Retry-After": "30" } });
  }
  open.set(ip, (open.get(ip) ?? 0) + 1);
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    const n = (open.get(ip) ?? 1) - 1;
    if (n <= 0) open.delete(ip);
    else open.set(ip, n);
  };

  const encoder = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const write = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };
      const send = (data: unknown) => write(`data: ${JSON.stringify(data)}\n\n`);

      const unsubscribe = subscribe((event: LiveEvent) => {
        if (ownerStream) return send(event);
        if (event.scope === "place" && event.placeId === placeId) {
          // Public subscribers never receive owner-only details.
          send({ scope: event.scope, placeId: event.placeId, dates: event.dates, kind: event.kind });
        }
      });
      const ping = setInterval(() => write(`: ping\n\n`), 25_000);
      // Close long-lived streams; EventSource reconnects and the request is authorised again.
      const lifetime = setTimeout(() => {
        cleanup();
        try {
          controller.close();
        } catch {}
      }, MAX_STREAM_MS);
      cleanup = () => {
        clearInterval(ping);
        clearTimeout(lifetime);
        unsubscribe();
        release();
      };
      req.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {}
      });
      write(`retry: 5000\n\n`);
      send({ scope: "system", kind: "ready" });
      ensureSweeper();
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
````

### `src/app/api/owner/bookings/[id]/refunded/route.ts`

````ts
import { prisma } from "@/lib/prisma";
import { fail, handle, ok, ownerOrThrow } from "@/lib/api";
import { REFUND_PENDING_NOTE } from "@/lib/booking";

/** Owner: a failed automatic refund was paid back by hand from the Razorpay dashboard. */
export function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    const b = await prisma.booking.findUnique({ where: { id }, include: { payment: true } });
    if (!b || !b.notes?.startsWith(REFUND_PENDING_NOTE)) return fail("Not found", 404);
    // Claim first so a double click cannot count the refund twice.
    const claimed = await prisma.booking.updateMany({
      where: { id, notes: b.notes },
      data: { notes: "Refunded manually: this slot was taken after the payment hold expired." },
    });
    if (claimed.count === 0) return fail("Already marked as refunded", 409);
    if (b.payment) {
      const refunded = b.payment.refundedPaise + b.amountPaise;
      await prisma.payment.update({
        where: { id: b.payment.id },
        data: { refundedPaise: refunded, status: refunded >= b.payment.amountPaise ? "REFUNDED" : "PARTIALLY_REFUNDED" },
      });
    }
    return ok();
  });
}
````

### `src/app/api/owner/emails/retry/route.ts`

````ts
import { handle, ok, ownerOrThrow } from "@/lib/api";
import { retryFailedEmails } from "@/lib/mail";

/** Owner: re-queue every failed email and send them now. */
export function POST() {
  return handle(async () => {
    await ownerOrThrow();
    const count = await retryFailedEmails();
    return ok({ requeued: count });
  });
}
````

### `src/app/api/owner/messages/[id]/route.ts`

````ts
import { prisma } from "@/lib/prisma";
import { handle, ok, ownerOrThrow } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export function PATCH(_req: Request, { params }: Ctx) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    await prisma.contactMessage.update({ where: { id }, data: { isRead: true } });
    return ok();
  });
}

export function DELETE(_req: Request, { params }: Ctx) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    await prisma.contactMessage.delete({ where: { id } });
    return ok();
  });
}
````

### `src/app/api/owner/places/[id]/blocked/route.ts`

````ts
import { prisma } from "@/lib/prisma";
import { fail, handle, ok, ownerOrThrow, parseBody } from "@/lib/api";
import { blockedSchema } from "@/lib/place-schema";
import { publish } from "@/lib/live";

type Ctx = { params: Promise<{ id: string }> };

export function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    const { date, reason } = await parseBody(req, blockedSchema);
    const exists = await prisma.blockedDate.findUnique({ where: { placeId_date: { placeId: id, date } } });
    if (exists) return fail("This date is already blocked");
    const row = await prisma.blockedDate.create({ data: { placeId: id, date, reason: reason || null } });
    publish({ scope: "place", placeId: id, dates: [date], kind: "place-updated" });
    return ok(row, 201);
  });
}

export function DELETE(req: Request, { params }: Ctx) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    const date = new URL(req.url).searchParams.get("date") || "";
    await prisma.blockedDate.deleteMany({ where: { placeId: id, date } });
    publish({ scope: "place", placeId: id, dates: date ? [date] : [], kind: "place-updated" });
    return ok();
  });
}
````

### `src/app/api/owner/places/[id]/route.ts`

````ts
import { prisma } from "@/lib/prisma";
import { fail, handle, ok, ownerOrThrow, parseBody } from "@/lib/api";
import { placeSchema } from "@/lib/place-schema";
import { publishPlace } from "@/lib/live";
import { deleteImageIfUnused } from "@/lib/uploads";

type Ctx = { params: Promise<{ id: string }> };

export function PATCH(req: Request, { params }: Ctx) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    const d = await parseBody(req, placeSchema);
    const before = await prisma.place.findUnique({ where: { id }, select: { imageUrl: true } });
    if (!before) return fail("Not found", 404);
    const imageUrl = d.imageUrl || null;
    await prisma.place.update({
      where: { id },
      data: {
        name: d.name,
        category: d.category,
        description: d.description,
        address: d.address || null,
        imageUrl,
        prepNotes: d.prepNotes || null,
        pricePaise: Math.round(d.priceRupees * 100),
        slotMinutes: d.slotMinutes,
        capacity: d.capacity,
        advanceDays: d.advanceDays,
        isActive: d.isActive,
      },
    });
    // The photo was replaced or removed: delete the old file from storage.
    if (before.imageUrl !== imageUrl) await deleteImageIfUnused(before.imageUrl);
    publishPlace(id, [], "place-updated");
    return ok();
  });
}

export function DELETE(_req: Request, { params }: Ctx) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    const count = await prisma.booking.count({ where: { placeId: id } });
    if (count > 0) {
      // Keep history intact: deactivate instead of deleting.
      await prisma.place.update({ where: { id }, data: { isActive: false } });
      return fail("This place has bookings, so it was deactivated instead of deleted.", 409);
    }
    const place = await prisma.place.findUnique({ where: { id }, select: { imageUrl: true } });
    if (!place) return fail("Not found", 404);
    await prisma.place.delete({ where: { id } });
    // The place is gone, so its photo is deleted from storage too.
    await deleteImageIfUnused(place.imageUrl);
    publishPlace(id, [], "place-updated");
    return ok();
  });
}
````

### `src/app/api/owner/places/[id]/schedule/route.ts`

````ts
import { prisma } from "@/lib/prisma";
import { handle, ok, ownerOrThrow, parseBody } from "@/lib/api";
import { scheduleSchema } from "@/lib/place-schema";
import { publishPlace } from "@/lib/live";

export function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    const { days } = await parseBody(req, scheduleSchema);
    await prisma.$transaction(
      days.map((d) =>
        prisma.weeklySchedule.upsert({
          where: { placeId_weekday: { placeId: id, weekday: d.weekday } },
          update: { isOff: d.isOff, openTime: d.openTime, closeTime: d.closeTime },
          create: { placeId: id, ...d },
        }),
      ),
    );
    publishPlace(id, [], "place-updated");
    return ok();
  });
}
````

### `src/app/api/owner/places/route.ts`

````ts
import { prisma } from "@/lib/prisma";
import { handle, ok, ownerOrThrow, parseBody } from "@/lib/api";
import { DEFAULT_SCHEDULE, placeSchema } from "@/lib/place-schema";
import { slugify } from "@/lib/utils";

export function POST(req: Request) {
  return handle(async () => {
    await ownerOrThrow();
    const d = await parseBody(req, placeSchema);
    let slug = slugify(d.name) || "place";
    if (await prisma.place.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    const place = await prisma.place.create({
      data: {
        name: d.name,
        slug,
        category: d.category,
        description: d.description,
        address: d.address || null,
        imageUrl: d.imageUrl || null,
        prepNotes: d.prepNotes || null,
        pricePaise: Math.round(d.priceRupees * 100),
        slotMinutes: d.slotMinutes,
        capacity: d.capacity,
        advanceDays: d.advanceDays,
        isActive: d.isActive,
        schedules: { create: DEFAULT_SCHEDULE },
      },
    });
    return ok({ id: place.id }, 201);
  });
}
````

### `src/app/api/owner/tickets/[id]/route.ts`

````ts
import { z } from "zod";
import { handle, ok, ownerOrThrow, parseBody } from "@/lib/api";
import { approveTicket, rejectTicket } from "@/lib/booking";

const schema = z.object({ action: z.enum(["approve", "reject"]), note: z.string().trim().max(500).optional() });

export function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    await ownerOrThrow();
    const { id } = await params;
    const { action, note } = await parseBody(req, schema);
    if (action === "approve") await approveTicket(id, note || undefined);
    else await rejectTicket(id, note || undefined);
    return ok();
  });
}
````

### `src/app/api/owner/uploads/route.ts`

````ts
import { BookingError } from "@/lib/booking";
import { handle, limitOrThrow, ok, ownerOrThrow, readBodyCapped } from "@/lib/api";
import { MAX_UPLOAD_BYTES, saveImage } from "@/lib/uploads";

/** Owner uploads a place photo (multipart field "file"). Returns the URL to store in Place.imageUrl. */
export function POST(req: Request) {
  return handle(async () => {
    const owner = await ownerOrThrow();
    limitOrThrow(`upload:${owner.id}`, { limit: 20, windowMs: 10 * 60_000 });
    // Read at most 5 MB + room for the multipart framing, even if no Content-Length was sent.
    let raw: Uint8Array;
    try {
      raw = await readBodyCapped(req, MAX_UPLOAD_BYTES + 64 * 1024);
    } catch {
      throw new BookingError("Image must be 5 MB or smaller", 413);
    }
    let file: FormDataEntryValue | null;
    try {
      const form = await new Response(raw as BodyInit, { headers: { "content-type": req.headers.get("content-type") || "" } }).formData();
      file = form.get("file");
    } catch {
      throw new BookingError("Upload a file in the 'file' field");
    }
    if (!file || typeof file === "string") throw new BookingError("Choose an image to upload");
    if (file.size > MAX_UPLOAD_BYTES) throw new BookingError("Image must be 5 MB or smaller", 413);
    try {
      const saved = await saveImage(new Uint8Array(await file.arrayBuffer()));
      return ok(saved, 201);
    } catch (e) {
      throw new BookingError((e as Error).message);
    }
  });
}
````

### `src/app/api/payments/verify/route.ts`

````ts
import { z } from "zod";
import { fail, handle, limitOrThrow, ok, parseBody, userOrThrow } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { confirmPaidOrder } from "@/lib/booking";
import { verifyCheckoutSignature } from "@/lib/razorpay";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  razorpay_order_id: z.string().min(1).max(64),
  razorpay_payment_id: z.string().min(1).max(64),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/, "Payment signature verification failed"),
});

export function POST(req: Request) {
  return handle(async () => {
    const user = await userOrThrow();
    limitOrThrow(`verify:${user.id}`, LIMITS.verifyPayment);
    const body = await parseBody(req, schema);
    if (!verifyCheckoutSignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) {
      return fail("Payment signature verification failed", 400);
    }
    const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: body.razorpay_order_id } });
    if (!payment || payment.customerId !== user.id) return fail("Order not found", 404);
    await confirmPaidOrder(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature);
    return ok({ paymentId: payment.id });
  });
}
````

### `src/app/api/payments/webhook/route.ts`

````ts
import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { confirmPaidOrder } from "@/lib/booking";
import { prisma } from "@/lib/prisma";
import { readBodyCapped } from "@/lib/api";

/**
 * Razorpay webhook (backup path if the browser closes before /verify).
 * Configure in Razorpay Dashboard → Webhooks with events: payment.captured, payment.failed.
 */
export async function POST(req: Request) {
  let raw: string;
  try {
    raw = new TextDecoder().decode(await readBodyCapped(req, 256 * 1024));
  } catch {
    return NextResponse.json({ error: "Too large" }, { status: 413 });
  }
  const signature = req.headers.get("x-razorpay-signature") || "";
  if (!verifyWebhookSignature(raw, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }
  try {
    const event = JSON.parse(raw);
    const entity = event?.payload?.payment?.entity;
    if (event.event === "payment.captured" && entity?.order_id) {
      const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: String(entity.order_id) } });
      // Never confirm if the captured amount/currency doesn't match what we charged.
      if (!payment || Number(entity.amount) !== payment.amountPaise || (entity.currency && entity.currency !== "INR")) {
        console.warn("[webhook] amount/order mismatch, ignoring", entity.order_id);
        return NextResponse.json({ ok: true });
      }
      await confirmPaidOrder(entity.order_id, entity.id);
    } else if (event.event === "payment.failed" && entity?.order_id) {
      await prisma.payment.updateMany({ where: { razorpayOrderId: entity.order_id, status: "CREATED" }, data: { status: "FAILED" } });
    }
  } catch (e) {
    console.error("[webhook]", e);
    // Return 200 for unknown orders so Razorpay doesn't retry forever.
  }
  return NextResponse.json({ ok: true });
}
````

### `src/app/api/places/[id]/slots/route.ts`

````ts
import { prisma } from "@/lib/prisma";
import { fail, handle, ipOf, limitOrThrow, ok } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { getSlotsForDate } from "@/lib/slots";
import { apiUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    limitOrThrow(`slots:${ipOf(req)}`, LIMITS.slots);
    const { id } = await params;
    const date = new URL(req.url).searchParams.get("date") || "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail("Invalid date");
    const place = await prisma.place.findUnique({ where: { id }, include: { schedules: true, blockedDates: true } });
    if (!place || !place.isActive) return fail("Not found", 404);
    const viewer = await apiUser();
    return ok(await getSlotsForDate(place, date, viewer?.id));
  });
}
````

### `src/app/api/profile/route.ts`

````ts
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fail, handle, limitOrThrow, ok, parseBody, userOrThrow } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { nameField, passwordField, phoneField } from "@/lib/validation";

const schema = z.object({
  name: nameField,
  phone: phoneField.optional(),
  currentPassword: z.string().max(200).optional(),
  newPassword: passwordField.optional().or(z.literal("")),
});

export function PATCH(req: Request) {
  return handle(async () => {
    const u = await userOrThrow();
    limitOrThrow(`profile:${u.id}`, LIMITS.profile);
    const data = await parseBody(req, schema);
    const user = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    let passwordHash: string | undefined;
    if (data.newPassword) {
      if (user.passwordHash && !(await bcrypt.compare(data.currentPassword || "", user.passwordHash))) {
        return fail("Current password is incorrect");
      }
      passwordHash = await bcrypt.hash(data.newPassword, 12);
    }
    await prisma.user.update({
      where: { id: u.id },
      data: {
        name: data.name,
        phone: data.phone || null,
        // Changing the password signs out other sessions.
        ...(passwordHash && { passwordHash, sessionVersion: { increment: 1 } }),
      },
    });
    return ok({ passwordChanged: Boolean(passwordHash) });
  });
}
````

### `src/app/api/register/route.ts`

````ts
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fail, handle, ipOf, limitOrThrow, ok, parseBody } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { emailField, nameField, passwordField, phoneField } from "@/lib/validation";

const schema = z.object({
  name: nameField,
  email: emailField,
  phone: phoneField.optional(),
  password: passwordField,
});

export function POST(req: Request) {
  return handle(async () => {
    limitOrThrow(`register:${ipOf(req)}`, LIMITS.register);
    const data = await parseBody(req, schema);
    const exists = await prisma.user.findUnique({ where: { email: data.email } });
    if (exists) return fail("An account with this email already exists", 409);
    await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        passwordHash: await bcrypt.hash(data.password, 12),
        role: "CUSTOMER",
      },
    });
    return ok({ ok: true }, 201);
  });
}
````

### `src/app/api/reset-password/route.ts`

````ts
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { fail, handle, ipOf, limitOrThrow, ok, parseBody } from "@/lib/api";
import { LIMITS } from "@/lib/security";
import { passwordField } from "@/lib/validation";

const schema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/, "This reset link is invalid or has expired"),
  password: passwordField,
});

export function POST(req: Request) {
  return handle(async () => {
    limitOrThrow(`reset:${ipOf(req)}`, LIMITS.resetPassword);
    const { token, password } = await parseBody(req, schema);
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const row = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
    if (!row || row.usedAt || row.expiresAt < new Date()) return fail("This reset link is invalid or has expired");
    // Claim the token atomically so it can't be used twice in parallel.
    const claimed = await prisma.passwordResetToken.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
    if (claimed.count === 0) return fail("This reset link is invalid or has expired");
    await prisma.$transaction([
      // New password + sign out every existing session.
      prisma.user.update({ where: { id: row.userId }, data: { passwordHash: await bcrypt.hash(password, 12), sessionVersion: { increment: 1 } } }),
      prisma.passwordResetToken.deleteMany({ where: { userId: row.userId, id: { not: row.id } } }),
    ]);
    return ok();
  });
}
````

### `src/app/api/uploads/[name]/route.ts`

````ts
import { NextResponse } from "next/server";
import { cachedImage, readImage, UPLOAD_NAME } from "@/lib/uploads";
import { clientIp, rateLimit } from "@/lib/security";

/** Serves uploaded place photos. Only exact random file names are accepted (no paths, no traversal). */
export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!UPLOAD_NAME.test(name)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  let img = cachedImage(name) ?? null;
  if (!img) {
    // Only cache misses reach B2 (cost and load), so only they are rate limited.
    if (!rateLimit(`img:${clientIp(req.headers)}`, 120, 60_000).ok) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": "60" } });
    }
    img = await readImage(name);
    if (!img) return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return new NextResponse(new Uint8Array(img.data), {
    headers: {
      "Content-Type": img.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
````


## 24. Appendix C: verbatim source of the test helpers and every test file

### `tests/helpers/global-setup.ts`

````ts
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

/** Fresh SQLite database for the integration suite, built from the real migrations. */
export default function setup() {
  const db = path.resolve(process.cwd(), "prisma/test.db");
  for (const f of [db, `${db}-journal`]) if (fs.existsSync(f)) fs.rmSync(f);
  execSync("npx prisma migrate deploy", {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: "file:./test.db" },
    stdio: "pipe",
  });
  return () => {
    for (const f of [db, `${db}-journal`]) if (fs.existsSync(f)) fs.rmSync(f);
  };
}
````

### `tests/helpers/integration-setup.ts`

````ts
import { vi } from "vitest";

/**
 * Shared mocks for integration tests:
 * - Razorpay SDK (orders/refunds) is faked; signature helpers stay real.
 * - Email sending is captured instead of sent.
 * - The session is controlled per test via `setSessionUser`.
 */
export const rzp = {
  orders: { create: vi.fn(async (o: { amount: number }) => ({ id: `order_${Math.random().toString(36).slice(2, 12)}`, amount: o.amount, currency: "INR" })) },
  payments: { refund: vi.fn(async (_id: string, r: { amount: number }) => ({ id: `rfnd_${Math.random().toString(36).slice(2, 10)}`, amount: r.amount })) },
};

vi.mock("@/lib/razorpay", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/razorpay")>();
  return { ...actual, razorpay: () => rzp };
});

export const sentMail: { to: string; subject: string; body: string; text: string }[] = [];
vi.mock("@/lib/mail", async (importOriginal) => {
  // Keep the real outbox functions; only capture sendMail so tests can inspect what would be sent.
  const actual = await importOriginal<typeof import("@/lib/mail")>();
  return {
    ...actual,
    sendMail: vi.fn(async (to: string, email: { subject: string; html: string; text: string }) => {
      sentMail.push({ to, subject: email.subject, body: email.html, text: email.text });
    }),
  };
});

type SessionUser = { id: string; name: string; email: string; role: "OWNER" | "CUSTOMER" } | null;
let current: SessionUser = null;
export function setSessionUser(u: SessionUser) {
  current = u;
}
vi.mock("@/lib/session", () => ({
  apiUser: vi.fn(async () => current),
  getSession: vi.fn(async () => (current ? { user: current } : null)),
  requireUser: vi.fn(async () => current),
  requireOwner: vi.fn(async () => current),
}));
````

### `tests/helpers/factories.ts`

````ts
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { resetRateLimits } from "@/lib/security";
import { addDaysToDateString, todayInTz, generateSlotTimes, type PlaceWithSchedule } from "@/lib/slots";

let n = 0;
const uid = () => `${Date.now().toString(36)}${(n++).toString(36)}`;

export async function resetDb() {
  resetRateLimits();
  await prisma.cancellationTicket.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.blockedDate.deleteMany();
  await prisma.weeklySchedule.deleteMany();
  await prisma.place.deleteMany();
  await prisma.passwordResetToken.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.emailOutbox.deleteMany();
  await prisma.user.deleteMany();
}

export const PASSWORD = "Passw0rd!x";
const hash = bcrypt.hashSync(PASSWORD, 4);

export async function makeUser(role: "OWNER" | "CUSTOMER" = "CUSTOMER", over: Partial<{ email: string; name: string }> = {}) {
  const u = await prisma.user.create({
    data: { name: over.name ?? `User ${uid()}`, email: over.email ?? `u${uid()}@test.local`, role, passwordHash: hash },
  });
  return { id: u.id, name: u.name, email: u.email, role: u.role } as const;
}

/** A place open every day 06:00-22:00 with 60-minute slots. */
export async function makePlace(over: Partial<{ capacity: number; pricePaise: number; isActive: boolean; slotMinutes: number }> = {}) {
  const place = await prisma.place.create({
    data: {
      name: `Place ${uid()}`,
      slug: `place-${uid()}`,
      category: "Sports Ground",
      description: "Test place for automated tests",
      pricePaise: over.pricePaise ?? 50000,
      slotMinutes: over.slotMinutes ?? 60,
      capacity: over.capacity ?? 1,
      advanceDays: 30,
      isActive: over.isActive ?? true,
      schedules: { create: Array.from({ length: 7 }, (_, weekday) => ({ weekday, isOff: false, openTime: "06:00", closeTime: "22:00" })) },
    },
    include: { schedules: true, blockedDates: true },
  });
  return place as PlaceWithSchedule;
}

/** ISO start times of real slots `daysAhead` days from today (business timezone). */
export function futureSlots(place: PlaceWithSchedule, daysAhead = 3, count = 3) {
  const date = addDaysToDateString(todayInTz(), daysAhead);
  return generateSlotTimes(place, date)
    .slice(0, count)
    .map((s) => s.startAt.toISOString());
}

/** Build a JSON Request like the browser would send (same-origin headers included). */
export function jsonRequest(url: string, body?: unknown, init: { method?: string; headers?: Record<string, string> } = {}) {
  const text = body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body);
  return new Request(`http://localhost:3000${url}`, {
    method: init.method ?? (body === undefined ? "GET" : "POST"),
    headers: { "content-type": "application/json", origin: "http://localhost:3000", host: "localhost:3000", "x-forwarded-for": "10.0.0.1", ...init.headers },
    body: text,
  });
}

export const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
````

### `tests/e2e/prepare-db.mjs`

````js
// Fresh e2e database before the e2e server starts: migrations + owner + demo data.
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const db = path.resolve("prisma/e2e.db");
for (const f of [db, `${db}-journal`]) if (fs.existsSync(f)) fs.rmSync(f);
for (const cmd of ["npx prisma migrate deploy", "npx tsx prisma/seed.ts", "npx tsx prisma/seed-demo.ts"]) {
  execSync(cmd, { stdio: "inherit", env: process.env });
}
````

### `tests/e2e/global-setup.ts`

````ts
import fs from "node:fs";
import { chromium } from "@playwright/test";
import { E2E_URL } from "../../playwright.config";
import { CUSTOMER, OWNER, STATE } from "./helpers";

/**
 * The web server (started first by Playwright) resets the e2e database - see prepare-db.mjs.
 * Here we log in once per role and save the sessions, so tests don't hammer the rate-limited login.
 */
export default async function globalSetup() {
  fs.mkdirSync("test-results/.auth", { recursive: true });
  const browser = await chromium.launch({ channel: "chrome" });
  for (const [who, cred] of [["owner", OWNER], ["customer", CUSTOMER]] as const) {
    const page = await browser.newPage({ baseURL: E2E_URL });
    await page.goto("/login");
    await page.getByLabel("Email").fill(cred.email);
    await page.getByLabel("Password", { exact: true }).fill(cred.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await page.waitForURL(who === "owner" ? /\/dashboard/ : /\/account\/bookings/, { timeout: 30_000 });
    await page.context().storageState({ path: STATE[who] });
    await page.close();
  }
  await browser.close();
}
````

### `tests/e2e/helpers.ts`

````ts
import path from "node:path";
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { expect, type Page } from "@playwright/test";
import { E2E_ENV } from "../../playwright.config";

export const DB_FILE = path.resolve(process.cwd(), "prisma/e2e.db");
// Forward slashes so the SQLite URL is identical on Windows (C:\...\e2e.db -> C:/.../e2e.db) and Linux/macOS.
export const db = new PrismaClient({ datasources: { db: { url: `file:${DB_FILE.replace(/\\/g, "/")}` } } });

export const OWNER = { email: E2E_ENV.OWNER_EMAIL, password: E2E_ENV.OWNER_PASSWORD };
export const CUSTOMER = { email: "customer@demo.local", password: "Demo@1234" };
export const STATE = { owner: "test-results/.auth/owner.json", customer: "test-results/.auth/customer.json" };

export const sign = (data: string, secret = E2E_ENV.RAZORPAY_KEY_SECRET) => crypto.createHmac("sha256", secret).update(data).digest("hex");

/**
 * A date (business timezone, IST) at least `min` days from today, as YYYY-MM-DD.
 * `weekdaysOnly` skips Saturday and Sunday. Tests open places with ?date= so they never depend on
 * how many days are left in the current calendar month.
 */
export function dateAhead(min: number, weekdaysOnly = false) {
  const d = new Date(Date.now() + 5.5 * 3_600_000 + min * 86_400_000);
  while (weekdaysOnly && (d.getUTCDay() === 0 || d.getUTCDay() === 6)) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

/** Wait for the page to finish entrance animations (prefers-reduced-motion keeps them short). */
export async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);
}

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  // html/body use `overflow-x: clip`, so a too-wide element never creates a scrollbar; it is silently cut off.
  // So also look for any visible element that sticks out past the left or right edge of the screen.
  expect(await elementsPastTheEdge(page)).toEqual([]);
}

/**
 * Visible elements whose box extends past the viewport's left/right edge. Skips elements inside intentional
 * horizontal scroll/clip containers, fixed-position layers, and anything still invisible (e.g. waiting for a
 * scroll-triggered entrance animation).
 */
export function elementsPastTheEdge(page: Page) {
  return page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const out: string[] = [];
    const invisible = (el: Element) => {
      for (let n: Element | null = el; n; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) < 0.05) return true;
      }
      return false;
    };
    const inScroller = (el: Element) => {
      for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (["auto", "scroll", "hidden", "clip"].includes(cs.overflowX) || cs.position === "fixed") return true;
      }
      return false;
    };
    for (const el of document.body.querySelectorAll("*")) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || (r.right <= vw + 1 && r.left >= -1)) continue;
      if (getComputedStyle(el).position === "fixed" || el.closest(".sr-only, [aria-hidden='true']") || inScroller(el) || invisible(el)) continue;
      const text = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 30);
      out.push(`${el.tagName.toLowerCase()} "${text}" [${Math.round(r.left)}..${Math.round(r.right)} of ${vw}]`);
    }
    return [...new Set(out)].slice(0, 5);
  });
}
````

### `tests/unit/policy.test.ts`

````ts
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/mail", () => ({ sendMail: vi.fn() }));
import { displayStatus, refundPercentFor } from "@/lib/booking";

describe("refund policy", () => {
  const now = new Date("2026-12-01T10:00:00Z");
  const at = (min: number) => new Date(now.getTime() + min * 60_000);
  it("70% when more than 1 hour before the slot", () => {
    expect(refundPercentFor(at(61), now)).toBe(70);
    expect(refundPercentFor(at(60 * 24 * 7), now)).toBe(70);
  });
  it("50% when 1 hour or less before the slot", () => {
    expect(refundPercentFor(at(60), now)).toBe(50);
    expect(refundPercentFor(at(1), now)).toBe(50);
  });
});

describe("displayStatus", () => {
  it("shows confirmed bookings in the past as completed", () => {
    expect(displayStatus({ status: "CONFIRMED", endAt: new Date(Date.now() - 1000) })).toBe("COMPLETED");
    expect(displayStatus({ status: "CONFIRMED", endAt: new Date(Date.now() + 60_000) })).toBe("CONFIRMED");
    expect(displayStatus({ status: "CANCELLED", endAt: new Date(Date.now() - 1000) })).toBe("CANCELLED");
  });
});
````

### `tests/unit/razorpay-signature.test.ts`

````ts
import crypto from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { verifyCheckoutSignature, verifyWebhookSignature } from "@/lib/razorpay";

beforeAll(() => {
  process.env.RAZORPAY_KEY_SECRET = "unit_secret";
  process.env.RAZORPAY_WEBHOOK_SECRET = "unit_webhook";
});

const hmac = (secret: string, data: string) => crypto.createHmac("sha256", secret).update(data).digest("hex");

describe("checkout signature", () => {
  it("accepts a valid signature", () => {
    expect(verifyCheckoutSignature("order_1", "pay_1", hmac("unit_secret", "order_1|pay_1"))).toBe(true);
  });
  it("rejects tampered order/payment ids or signature", () => {
    const sig = hmac("unit_secret", "order_1|pay_1");
    expect(verifyCheckoutSignature("order_2", "pay_1", sig)).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_2", sig)).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_1", sig.replace(/.$/, (c) => (c === "0" ? "1" : "0")))).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_1", "short")).toBe(false);
  });
  it("rejects signatures made with another secret", () => {
    expect(verifyCheckoutSignature("order_1", "pay_1", hmac("other", "order_1|pay_1"))).toBe(false);
  });
});

describe("webhook signature", () => {
  const body = JSON.stringify({ event: "payment.captured" });
  it("accepts the exact raw body", () => expect(verifyWebhookSignature(body, hmac("unit_webhook", body))).toBe(true));
  it("rejects a modified body", () => expect(verifyWebhookSignature(body + " ", hmac("unit_webhook", body))).toBe(false));
  it("rejects when no webhook secret is configured", () => {
    const saved = process.env.RAZORPAY_WEBHOOK_SECRET;
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    expect(verifyWebhookSignature(body, hmac("", body))).toBe(false);
    process.env.RAZORPAY_WEBHOOK_SECRET = saved;
  });
});
````

### `tests/unit/security.test.ts`

````ts
import { beforeEach, describe, expect, it } from "vitest";
import { clientIp, escapeHtml, isSameOriginRequest, isStrongPassword, rateLimit, resetRateLimits, safeRedirectPath } from "@/lib/security";

describe("rateLimit", () => {
  beforeEach(() => resetRateLimits());

  it("allows up to the limit, then blocks", () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) expect(rateLimit("k", 3, 60_000, t).ok).toBe(true);
    const blocked = rateLimit("k", 3, 60_000, t);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBe(60);
  });

  it("resets after the window", () => {
    const t = 2_000_000;
    for (let i = 0; i < 4; i++) rateLimit("w", 3, 1_000, t);
    expect(rateLimit("w", 3, 1_000, t + 1_001).ok).toBe(true);
  });

  it("keeps keys independent", () => {
    for (let i = 0; i < 5; i++) rateLimit("a", 1, 60_000);
    expect(rateLimit("b", 1, 60_000).ok).toBe(true);
  });
});

describe("safeRedirectPath (open-redirect protection)", () => {
  it.each([
    ["/account/bookings", "/account/bookings"],
    ["/places/x?y=1#z", "/places/x?y=1#z"],
  ])("keeps same-site path %s", (input, out) => expect(safeRedirectPath(input)).toBe(out));

  it.each([
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "\\\\evil.com",
    "javascript:alert(1)",
    "%2F%2Fevil.com",
    "/%5Cevil.com",
    "http:/evil.com",
    " //evil.com",
    "/foo\u0000bar",
    "",
    null,
    undefined,
  ])("rejects %s", (input) => expect(safeRedirectPath(input as string, "/safe")).toBe("/safe"));
});

describe("escapeHtml", () => {
  it("escapes HTML special characters", () => {
    expect(escapeHtml(`<img src=x onerror="alert('1')">&`)).toBe("&lt;img src=x onerror=&quot;alert(&#39;1&#39;)&quot;&gt;&amp;");
  });
  it("handles null/undefined/numbers", () => {
    expect(escapeHtml(null)).toBe("");
    expect(escapeHtml(undefined)).toBe("");
    expect(escapeHtml(5)).toBe("5");
  });
});

describe("isSameOriginRequest (CSRF)", () => {
  const h = (o: Record<string, string>) => new Headers({ host: "app.test", ...o });
  it("allows safe methods without origin", () => expect(isSameOriginRequest("GET", h({}), "http://app.test/api")).toBe(true));
  it("allows same-origin POST", () => expect(isSameOriginRequest("POST", h({ origin: "https://app.test" }), "https://app.test/api")).toBe(true));
  it("falls back to Referer", () => expect(isSameOriginRequest("POST", h({ referer: "https://app.test/page" }), "https://app.test/api")).toBe(true));
  it("blocks cross-site POST", () => expect(isSameOriginRequest("POST", h({ origin: "https://evil.com" }), "https://app.test/api")).toBe(false));
  it("blocks lookalike domains", () => expect(isSameOriginRequest("POST", h({ origin: "https://app.test.evil.com" }), "https://app.test/api")).toBe(false));
  it("blocks POST with no origin and no referer", () => expect(isSameOriginRequest("POST", h({}), "https://app.test/api")).toBe(false));
  it("blocks origin 'null' (sandboxed iframes)", () => expect(isSameOriginRequest("DELETE", h({ origin: "null" }), "https://app.test/api")).toBe(false));
});

describe("isStrongPassword", () => {
  it.each(["Passw0rd", "abcdefg1", "1234567a"])("accepts %s", (p) => expect(isStrongPassword(p)).toBe(true));
  it.each(["short1", "abcdefgh", "12345678", "a1" + "x".repeat(80)])("rejects %s", (p) => expect(isStrongPassword(p)).toBe(false));
});

describe("clientIp", () => {
  it("uses the right-most X-Forwarded-For hop by default (cannot be spoofed by the client)", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "6.6.6.6, 1.2.3.4" }), 0)).toBe("1.2.3.4");
  });
  it("skips trusted proxies", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "6.6.6.6, 1.2.3.4, 10.0.0.1" }), 1)).toBe("1.2.3.4");
  });
  it("never goes past the first hop", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "1.2.3.4" }), 5)).toBe("1.2.3.4");
  });
  it("works with plain header objects and x-real-ip", () => {
    expect(clientIp({ "x-real-ip": "9.9.9.9" })).toBe("9.9.9.9");
    expect(clientIp(undefined)).toBe("unknown");
  });
});
````

### `tests/unit/slots.test.ts`

````ts
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
import { addDaysToDateString, dateClosedReason, generateSlotTimes, isValidSlot, todayInTz, weekdayOf, type PlaceWithSchedule } from "@/lib/slots";

function place(over: Partial<PlaceWithSchedule> = {}): PlaceWithSchedule {
  return {
    id: "p1", name: "P", slug: "p", category: "Studio", description: "d", address: null, imageUrl: null, prepNotes: null,
    pricePaise: 10000, slotMinutes: 60, capacity: 1, advanceDays: 30, isActive: true,
    createdAt: new Date(), updatedAt: new Date(),
    schedules: Array.from({ length: 7 }, (_, weekday) => ({ id: `s${weekday}`, placeId: "p1", weekday, isOff: weekday === 0, openTime: "09:00", closeTime: "12:00" })),
    blockedDates: [],
    ...over,
  };
}

describe("date helpers", () => {
  it("weekdayOf", () => {
    expect(weekdayOf("2026-11-26")).toBe(4); // Thursday
    expect(weekdayOf("2026-11-29")).toBe(0); // Sunday
  });
  it("addDaysToDateString crosses month and year boundaries", () => {
    expect(addDaysToDateString("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDaysToDateString("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDaysToDateString("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("generateSlotTimes", () => {
  it("creates fixed-length slots inside opening hours, in the business timezone (IST)", () => {
    const slots = generateSlotTimes(place(), "2026-12-01");
    expect(slots).toHaveLength(3);
    // 09:00 IST == 03:30 UTC
    expect(slots[0].startAt.toISOString()).toBe("2026-12-01T03:30:00.000Z");
    expect(slots[2].endAt.toISOString()).toBe("2026-12-01T06:30:00.000Z");
  });
  it("drops a trailing slot that would run past closing time", () => {
    expect(generateSlotTimes(place({ slotMinutes: 90 }), "2026-12-01")).toHaveLength(2);
  });
  it("returns nothing on weekly off days", () => {
    expect(generateSlotTimes(place(), "2026-11-29")).toEqual([]);
  });
});

describe("dateClosedReason", () => {
  const today = todayInTz();
  it("rejects past dates", () => expect(dateClosedReason(place(), addDaysToDateString(today, -1))).toMatch(/passed/));
  it("rejects dates beyond the advance window", () => expect(dateClosedReason(place({ advanceDays: 5 }), addDaysToDateString(today, 6))).toMatch(/5 days/));
  it("rejects blocked dates with the owner's reason", () => {
    const d = addDaysToDateString(today, 2);
    const p = place({ blockedDates: [{ id: "b", placeId: "p1", date: d, reason: "Diwali" }] });
    expect(dateClosedReason(p, d)).toBe("Diwali");
  });
  it("rejects weekly off days", () => {
    let d = addDaysToDateString(today, 1);
    while (weekdayOf(d) !== 0) d = addDaysToDateString(d, 1);
    expect(dateClosedReason(place(), d)).toMatch(/off/i);
  });
});

describe("isValidSlot", () => {
  it("accepts a real slot start and rejects shifted/odd times", () => {
    let d = addDaysToDateString(todayInTz(), 2);
    while (weekdayOf(d) === 0) d = addDaysToDateString(d, 1);
    const p = place();
    const [first] = generateSlotTimes(p, d);
    expect(isValidSlot(p, first.startAt)).not.toBeNull();
    expect(isValidSlot(p, new Date(first.startAt.getTime() + 60_000))).toBeNull();
    expect(isValidSlot(p, new Date(`${d}T00:00:00Z`))).toBeNull();
  });
});
````

### `tests/unit/uploads.test.ts`

````ts
import { describe, expect, it } from "vitest";
import { sniffImage, UPLOAD_NAME } from "@/lib/uploads";
import { placeSchema } from "@/lib/place-schema";

const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);

describe("image upload checks", () => {
  it("detects real JPEG, PNG and WebP by their bytes", () => {
    expect(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("jpg");
    expect(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("png");
    const webp = new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ");
    expect(sniffImage(webp)).toBe("webp");
  });
  it("rejects everything else, whatever it is named", () => {
    expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("GIF89a........"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("<?php system($_GET[1]); ?>"))).toBeNull();
    expect(sniffImage(new Uint8Array([]))).toBeNull();
  });
  it("only serves exact random names (no traversal)", () => {
    expect(UPLOAD_NAME.test(`${"a".repeat(32)}.jpg`)).toBe(true);
    for (const bad of ["../.env", "..%2F.env", `${"a".repeat(32)}.svg`, `${"a".repeat(31)}.png`, "x/../../etc/passwd", `${"A".repeat(32)}.png`]) {
      expect(UPLOAD_NAME.test(bad)).toBe(false);
    }
  });
  it("place images accept uploaded photos and https links only", () => {
    const base = { name: "Court", category: "Sports Ground", description: "Indoor court for tests", priceRupees: 300, slotMinutes: 60, capacity: 1, advanceDays: 30, isActive: true };
    expect(placeSchema.safeParse({ ...base, imageUrl: `/api/uploads/${"b".repeat(32)}.webp` }).success).toBe(true);
    expect(placeSchema.safeParse({ ...base, imageUrl: "https://example.com/a.jpg" }).success).toBe(true);
    expect(placeSchema.safeParse({ ...base, imageUrl: "/api/uploads/../../.env" }).success).toBe(false);
    expect(placeSchema.safeParse({ ...base, prepNotes: "x".repeat(601) }).success).toBe(false);
  });
});
````

### `tests/unit/utils.test.ts`

````ts
import { describe, expect, it } from "vitest";
import { bookingCode, formatINR, initials, slugify } from "@/lib/utils";

describe("utils", () => {
  it("formatINR", () => {
    expect(formatINR(49900)).toBe("₹499");
    expect(formatINR(34930)).toBe("₹349.30");
    expect(formatINR(10000000)).toBe("₹1,00,000");
  });
  it("slugify strips unsafe characters", () => {
    expect(slugify("  Turf A - Floodlit 5-a-side! ")).toBe("turf-a-floodlit-5-a-side");
    expect(slugify("<script>alert(1)</script>")).toBe("script-alert-1-script");
    expect(slugify("x".repeat(100))).toHaveLength(60);
  });
  it("bookingCode is unambiguous and unique enough", () => {
    const codes = new Set(Array.from({ length: 2000 }, bookingCode));
    expect(codes.size).toBe(2000);
    for (const c of codes) expect(c).toMatch(/^BK-[A-HJ-NP-Z2-9]{8}$/);
  });
  it("initials", () => {
    expect(initials("Rupak Kumar Das")).toBe("RK");
    expect(initials(undefined)).toBe("U");
  });
});
````

### `tests/unit/validation.test.ts`

````ts
import { describe, expect, it } from "vitest";
import { blockedSchema, placeSchema, scheduleSchema } from "@/lib/place-schema";
import { emailField, nameField, phoneField } from "@/lib/validation";

const validPlace = { name: "Turf", category: "Sports Ground", description: "A nice turf to play", priceRupees: 500, slotMinutes: 60, capacity: 1, advanceDays: 30, isActive: true };

describe("placeSchema", () => {
  it("accepts a valid place", () => expect(placeSchema.safeParse(validPlace).success).toBe(true));
  it.each([
    ["javascript: image", { imageUrl: "javascript:alert(1)" }],
    ["http (not https) image", { imageUrl: "http://x.com/a.png" }],
    ["data: image", { imageUrl: "data:text/html,<script>" }],
    ["image with quotes", { imageUrl: 'https://x.com/a.png" onerror="x' }],
    ["unknown category", { category: "<script>" }],
    ["zero price", { priceRupees: 0 }],
    ["negative capacity", { capacity: -1 }],
    ["tiny slot", { slotMinutes: 5 }],
    ["fractional slot", { slotMinutes: 30.5 }],
    ["huge advance window", { advanceDays: 1000 }],
  ])("rejects %s", (_l, over) => expect(placeSchema.safeParse({ ...validPlace, ...over }).success).toBe(false));
  it("ignores unknown fields (no mass assignment)", () => {
    const r = placeSchema.parse({ ...validPlace, id: "hack", pricePaise: 1 });
    expect(r).not.toHaveProperty("id");
    expect(r).not.toHaveProperty("pricePaise");
  });
});

describe("scheduleSchema", () => {
  const days = Array.from({ length: 7 }, (_, weekday) => ({ weekday, isOff: false, openTime: "09:00", closeTime: "18:00" }));
  it("accepts 7 valid days", () => expect(scheduleSchema.safeParse({ days }).success).toBe(true));
  it("rejects closing before opening", () => {
    const bad = days.map((d, i) => (i === 2 ? { ...d, closeTime: "08:00" } : d));
    expect(scheduleSchema.safeParse({ days: bad }).success).toBe(false);
  });
  it("rejects invalid times and wrong day counts", () => {
    expect(scheduleSchema.safeParse({ days: days.map((d) => ({ ...d, openTime: "25:00" })) }).success).toBe(false);
    expect(scheduleSchema.safeParse({ days: days.slice(0, 6) }).success).toBe(false);
  });
});

describe("blockedSchema", () => {
  it("accepts real dates", () => expect(blockedSchema.safeParse({ date: "2028-02-29" }).success).toBe(true));
  it.each(["2027-02-29", "2026-13-01", "2026-1-1", "tomorrow"])("rejects %s", (date) => expect(blockedSchema.safeParse({ date }).success).toBe(false));
});

describe("user fields", () => {
  it("normalizes email", () => expect(emailField.parse("  Foo@Example.COM ")).toBe("foo@example.com"));
  it("rejects HTML in names", () => expect(nameField.safeParse("<script>x</script>").success).toBe(false));
  it("rejects letters in phone", () => expect(phoneField.safeParse("call me").success).toBe(false));
  it("accepts Indian phone formats", () => expect(phoneField.safeParse("+91 98765-43210").success).toBe(true));
});
````

### `tests/integration/api-routes.test.ts`

````ts
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it } from "vitest";
import { rzp, sentMail, setSessionUser } from "../helpers/integration-setup";
import { ctx, futureSlots, jsonRequest, makePlace, makeUser, PASSWORD, resetDb } from "../helpers/factories";
import { prisma } from "@/lib/prisma";
import { createHoldAndOrder, confirmPaidOrder } from "@/lib/booking";

import * as register from "@/app/api/register/route";
import * as forgot from "@/app/api/forgot-password/route";
import * as reset from "@/app/api/reset-password/route";
import * as contact from "@/app/api/contact/route";
import * as profile from "@/app/api/profile/route";
import * as bookings from "@/app/api/bookings/route";
import * as cancel from "@/app/api/bookings/[id]/cancel/route";
import * as verify from "@/app/api/payments/verify/route";
import * as webhook from "@/app/api/payments/webhook/route";
import * as slotsApi from "@/app/api/places/[id]/slots/route";
import * as ownerPlaces from "@/app/api/owner/places/route";
import * as ownerPlace from "@/app/api/owner/places/[id]/route";
import * as ownerSchedule from "@/app/api/owner/places/[id]/schedule/route";
import * as ownerBlocked from "@/app/api/owner/places/[id]/blocked/route";
import * as ownerTicket from "@/app/api/owner/tickets/[id]/route";
import * as ownerMessage from "@/app/api/owner/messages/[id]/route";

const body = async (r: Response) => ({ status: r.status, json: await r.json() });
const sign = (secret: string, data: string) => crypto.createHmac("sha256", secret).update(data).digest("hex");
const validPlace = { name: "Court 1", category: "Sports Ground", description: "Indoor badminton court", priceRupees: 300, slotMinutes: 60, capacity: 1, advanceDays: 30, isActive: true };

beforeEach(async () => {
  await resetDb();
  setSessionUser(null);
  rzp.orders.create.mockClear();
  rzp.payments.refund.mockClear();
  sentMail.length = 0;
});

describe("authorization matrix", () => {
  const ownerCalls = (id: string) => [
    () => ownerPlaces.POST(jsonRequest("/api/owner/places", validPlace)),
    () => ownerPlace.PATCH(jsonRequest(`/api/owner/places/${id}`, validPlace, { method: "PATCH" }), ctx(id)),
    () => ownerPlace.DELETE(jsonRequest(`/api/owner/places/${id}`, undefined, { method: "DELETE" }), ctx(id)),
    () => ownerSchedule.PUT(jsonRequest(`/api/owner/places/${id}/schedule`, { days: [] }, { method: "PUT" }), ctx(id)),
    () => ownerBlocked.POST(jsonRequest(`/api/owner/places/${id}/blocked`, { date: "2030-01-01" }), ctx(id)),
    () => ownerBlocked.DELETE(jsonRequest(`/api/owner/places/${id}/blocked?date=2030-01-01`, undefined, { method: "DELETE" }), ctx(id)),
    () => ownerTicket.POST(jsonRequest(`/api/owner/tickets/x`, { action: "approve" }), ctx("x")),
    () => ownerMessage.PATCH(jsonRequest(`/api/owner/messages/x`, undefined, { method: "PATCH" }), ctx("x")),
    () => ownerMessage.DELETE(jsonRequest(`/api/owner/messages/x`, undefined, { method: "DELETE" }), ctx("x")),
  ];

  it("anonymous users get 401 on every owner endpoint", async () => {
    const place = await makePlace();
    for (const call of ownerCalls(place.id)) expect((await call()).status).toBe(401);
  });

  it("customers get 403 on every owner endpoint", async () => {
    const place = await makePlace();
    setSessionUser(await makeUser("CUSTOMER"));
    for (const call of ownerCalls(place.id)) expect((await call()).status).toBe(403);
    expect(await prisma.place.count()).toBe(1); // nothing changed
  });

  it("anonymous users can't book, cancel, verify or edit a profile", async () => {
    expect((await bookings.POST(jsonRequest("/api/bookings", { placeId: "x", startAts: ["y"] }))).status).toBe(401);
    expect((await cancel.POST(jsonRequest("/api/bookings/x/cancel", { reason: "hello" }), ctx("x"))).status).toBe(401);
    expect((await verify.POST(jsonRequest("/api/payments/verify", {}))).status).toBe(401);
    expect((await profile.PATCH(jsonRequest("/api/profile", { name: "x" }, { method: "PATCH" }))).status).toBe(401);
  });

  it("owners can't book (prevents mixing roles)", async () => {
    const place = await makePlace();
    setSessionUser(await makeUser("OWNER"));
    const r = await body(await bookings.POST(jsonRequest("/api/bookings", { placeId: place.id, startAts: futureSlots(place, 3, 1) })));
    expect(r.status).toBe(403);
  });

  it("a customer cannot cancel someone else's booking (IDOR)", async () => {
    const place = await makePlace();
    const [a, b] = [await makeUser(), await makeUser()];
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), a.id);
    await confirmPaidOrder(r.orderId, "pay_1");
    setSessionUser(b);
    const res = await body(await cancel.POST(jsonRequest(`/api/bookings/${r.bookings[0].id}/cancel`, { reason: "not mine" }), ctx(r.bookings[0].id)));
    expect(res.status).toBe(404);
    expect(await prisma.cancellationTicket.count()).toBe(0);
  });

  it("a customer cannot confirm someone else's order", async () => {
    const place = await makePlace();
    const [a, b] = [await makeUser(), await makeUser()];
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), a.id);
    setSessionUser(b);
    const sig = sign("test_key_secret", `${r.orderId}|pay_z`);
    const res = await verify.POST(jsonRequest("/api/payments/verify", { razorpay_order_id: r.orderId, razorpay_payment_id: "pay_z", razorpay_signature: sig }));
    expect(res.status).toBe(404);
  });
});

describe("owner place management", () => {
  it("creates, updates and deactivates places; validates input", async () => {
    setSessionUser(await makeUser("OWNER"));
    const created = await body(await ownerPlaces.POST(jsonRequest("/api/owner/places", validPlace)));
    expect(created.status).toBe(201);
    const p = await prisma.place.findUniqueOrThrow({ where: { id: created.json.id }, include: { schedules: true } });
    expect(p.pricePaise).toBe(30000);
    expect(p.schedules).toHaveLength(7);

    const bad = await body(await ownerPlaces.POST(jsonRequest("/api/owner/places", { ...validPlace, imageUrl: "javascript:alert(1)" })));
    expect(bad.status).toBe(400);

    const upd = await ownerPlace.PATCH(jsonRequest(`/api/owner/places/${p.id}`, { ...validPlace, priceRupees: 450 }, { method: "PATCH" }), ctx(p.id));
    expect(upd.status).toBe(200);
    expect((await prisma.place.findUniqueOrThrow({ where: { id: p.id } })).pricePaise).toBe(45000);
  });

  it("returns 404 (not a 500 with internals) for unknown place ids", async () => {
    setSessionUser(await makeUser("OWNER"));
    const r = await body(await ownerPlace.PATCH(jsonRequest("/api/owner/places/nope", validPlace, { method: "PATCH" }), ctx("nope")));
    expect(r.status).toBe(404);
    expect(JSON.stringify(r.json)).not.toMatch(/prisma|invocation|stack/i);
  });

  it("keeps history: a place with bookings is deactivated, not deleted", async () => {
    const place = await makePlace();
    const c = await makeUser();
    await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    setSessionUser(await makeUser("OWNER"));
    const r = await ownerPlace.DELETE(jsonRequest(`/api/owner/places/${place.id}`, undefined, { method: "DELETE" }), ctx(place.id));
    expect(r.status).toBe(409);
    expect((await prisma.place.findUniqueOrThrow({ where: { id: place.id } })).isActive).toBe(false);
  });

  it("weekly hours and blocked dates change availability", async () => {
    const place = await makePlace();
    setSessionUser(await makeUser("OWNER"));
    const days = Array.from({ length: 7 }, (_, weekday) => ({ weekday, isOff: true, openTime: "09:00", closeTime: "18:00" }));
    expect((await ownerSchedule.PUT(jsonRequest(`/api/owner/places/${place.id}/schedule`, { days }, { method: "PUT" }), ctx(place.id))).status).toBe(200);
    const date = futureSlots(place, 3, 1)[0].slice(0, 10);
    const slots = await body(await slotsApi.GET(jsonRequest(`/api/places/${place.id}/slots?date=${date}`), ctx(place.id)));
    expect(slots.json.slots).toEqual([]);
    expect(slots.json.closed).toMatch(/off/i);

    const blocked = await body(await ownerBlocked.POST(jsonRequest(`/api/owner/places/${place.id}/blocked`, { date: "2030-05-05", reason: "Holiday" }), ctx(place.id)));
    expect(blocked.status).toBe(201);
    const dup = await ownerBlocked.POST(jsonRequest(`/api/owner/places/${place.id}/blocked`, { date: "2030-05-05" }), ctx(place.id));
    expect(dup.status).toBe(400);
  });
});

describe("registration & login security", () => {
  it("registers with a hashed password and normalized email", async () => {
    const r = await register.POST(jsonRequest("/api/register", { name: "Asha", email: " Asha@Example.com ", password: "Secur3pass" }));
    expect(r.status).toBe(201);
    const u = await prisma.user.findUniqueOrThrow({ where: { email: "asha@example.com" } });
    expect(u.role).toBe("CUSTOMER");
    expect(u.passwordHash).not.toContain("Secur3pass");
    expect(await bcrypt.compare("Secur3pass", u.passwordHash!)).toBe(true);
  });

  it("cannot self-register as owner (role is ignored)", async () => {
    await register.POST(jsonRequest("/api/register", { name: "Eve", email: "eve@x.com", password: "Secur3pass", role: "OWNER" }));
    expect((await prisma.user.findUniqueOrThrow({ where: { email: "eve@x.com" } })).role).toBe("CUSTOMER");
  });

  it("rejects weak passwords, bad emails and HTML names", async () => {
    for (const b of [
      { name: "Al", email: "a@x.com", password: "password" },
      { name: "Al", email: "a@x.com", password: "12345678" },
      { name: "Al", email: "not-an-email", password: "Secur3pass" },
      { name: "<img src=x>", email: "a@x.com", password: "Secur3pass" },
    ]) expect((await register.POST(jsonRequest("/api/register", b))).status).toBe(400);
  });

  it("rate-limits registrations per IP", async () => {
    const statuses = [];
    for (let i = 0; i < 7; i++) statuses.push((await register.POST(jsonRequest("/api/register", { name: "User", email: `r${i}@x.com`, password: "Secur3pass" }))).status);
    expect(statuses.slice(0, 5).every((s) => s === 201)).toBe(true);
    expect(statuses[5]).toBe(429);
  });

  it("login: correct password works, wrong/unknown fail, then gets rate-limited", async () => {
    const { verifyCredentials } = await import("@/lib/auth");
    const u = await makeUser("CUSTOMER", { email: "login@x.com" });
    expect(await verifyCredentials("LOGIN@x.com", PASSWORD, "1.1.1.1")).toMatchObject({ id: u.id });
    expect(await verifyCredentials("login@x.com", "wrong", "1.1.1.1")).toBeNull();
    expect(await verifyCredentials("ghost@x.com", "wrong", "1.1.1.1")).toBeNull();
    let error: Error | null = null;
    for (let i = 0; i < 12 && !error; i++) {
      try {
        await verifyCredentials("login@x.com", "wrong", "2.2.2.2");
      } catch (e) {
        error = e as Error;
      }
    }
    expect(error?.message).toBe("TooManyAttempts");
  });

  it("session is revoked after a password change (sessionVersion)", async () => {
    const { authOptions } = await import("@/lib/auth");
    const u = await makeUser("CUSTOMER", { email: "sv@x.com" });
    const jwt = authOptions.callbacks!.jwt!;
    const token = await jwt({ token: {}, user: { id: u.id, email: u.email } } as never);
    expect(token.id).toBe(u.id);
    await prisma.user.update({ where: { id: u.id }, data: { sessionVersion: { increment: 1 } } });
    const later = await jwt({ token: { ...token, checkedAt: 0 } } as never);
    expect(later.id).toBeUndefined();
  });

  it("redirect callback never leaves the site", async () => {
    const { authOptions } = await import("@/lib/auth");
    const redirect = authOptions.callbacks!.redirect!;
    const base = "http://localhost:3000";
    expect(await redirect({ url: "/dashboard", baseUrl: base })).toBe(`${base}/dashboard`);
    expect(await redirect({ url: "https://evil.com/phish", baseUrl: base })).toBe(base);
    expect(await redirect({ url: "//evil.com", baseUrl: base })).toBe(base);
  });
});

describe("password reset", () => {
  async function requestToken(email: string) {
    sentMail.length = 0;
    await forgot.POST(jsonRequest("/api/forgot-password", { email }));
    const m = sentMail.find((x) => x.to === email);
    return m?.body.match(/token=([a-f0-9]{64})/)?.[1];
  }

  it("does not reveal whether an email exists", async () => {
    await makeUser("CUSTOMER", { email: "known@x.com" });
    const a = await body(await forgot.POST(jsonRequest("/api/forgot-password", { email: "known@x.com" })));
    const b = await body(await forgot.POST(jsonRequest("/api/forgot-password", { email: "unknown@x.com" })));
    expect(a).toEqual(b);
  });

  it("stores only a hash of the token; token works once; old sessions are revoked", async () => {
    const u = await makeUser("CUSTOMER", { email: "reset@x.com" });
    const token = (await requestToken("reset@x.com"))!;
    expect(token).toBeTruthy();
    const row = await prisma.passwordResetToken.findFirstOrThrow({ where: { userId: u.id } });
    expect(row.tokenHash).not.toBe(token);

    const ok1 = await reset.POST(jsonRequest("/api/reset-password", { token, password: "N3wPassword" }));
    expect(ok1.status).toBe(200);
    const after = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    expect(await bcrypt.compare("N3wPassword", after.passwordHash!)).toBe(true);
    expect(after.sessionVersion).toBe(1);

    const again = await reset.POST(jsonRequest("/api/reset-password", { token, password: "Another1pass" }));
    expect(again.status).toBe(400);
  });

  it("only the newest link works, and expired links fail", async () => {
    await makeUser("CUSTOMER", { email: "two@x.com" });
    const first = (await requestToken("two@x.com"))!;
    const second = (await requestToken("two@x.com"))!;
    expect((await reset.POST(jsonRequest("/api/reset-password", { token: first, password: "N3wPassword" }))).status).toBe(400);
    await prisma.passwordResetToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await reset.POST(jsonRequest("/api/reset-password", { token: second, password: "N3wPassword" }))).status).toBe(400);
  });

  it("escapes the user's name in the email", async () => {
    await prisma.user.create({ data: { name: "<script>x</script>", email: "xss@x.com", passwordHash: "x" } });
    sentMail.length = 0;
    await forgot.POST(jsonRequest("/api/forgot-password", { email: "xss@x.com" }));
    expect(sentMail[0].body).toContain("&lt;script&gt;");
    expect(sentMail[0].body).not.toContain("<script>");
  });
});

describe("profile", () => {
  it("requires the current password to change it, and revokes sessions after", async () => {
    const u = await makeUser();
    setSessionUser(u);
    const wrong = await profile.PATCH(jsonRequest("/api/profile", { name: "New Name", currentPassword: "nope", newPassword: "Br4ndNewPass" }, { method: "PATCH" }));
    expect(wrong.status).toBe(400);
    const right = await body(await profile.PATCH(jsonRequest("/api/profile", { name: "New Name", currentPassword: PASSWORD, newPassword: "Br4ndNewPass" }, { method: "PATCH" })));
    expect(right).toEqual({ status: 200, json: { passwordChanged: true } });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: u.id } })).sessionVersion).toBe(1);
  });

  it("cannot escalate role via the profile endpoint", async () => {
    const u = await makeUser();
    setSessionUser(u);
    await profile.PATCH(jsonRequest("/api/profile", { name: "Mallory", role: "OWNER", email: "owner@x.com" }, { method: "PATCH" }));
    const after = await prisma.user.findUniqueOrThrow({ where: { id: u.id } });
    expect(after.role).toBe("CUSTOMER");
    expect(after.email).toBe(u.email);
  });
});

describe("booking & payment endpoints", () => {
  it("full happy path: hold → verify signature → cancel ticket", async () => {
    const place = await makePlace({ pricePaise: 20000 });
    const c = await makeUser();
    setSessionUser(c);
    const hold = await body(await bookings.POST(jsonRequest("/api/bookings", { placeId: place.id, startAts: futureSlots(place, 3, 2), notes: "hi" })));
    expect(hold.status).toBe(200);
    expect(hold.json).toMatchObject({ amount: 40000, currency: "INR" });
    expect(hold.json).not.toHaveProperty("keySecret");

    const sig = sign("test_key_secret", `${hold.json.orderId}|pay_ok`);
    const v = await body(await verify.POST(jsonRequest("/api/payments/verify", { razorpay_order_id: hold.json.orderId, razorpay_payment_id: "pay_ok", razorpay_signature: sig })));
    expect(v.status).toBe(200);
    const bs = await prisma.booking.findMany({ where: { paymentId: hold.json.paymentId } });
    expect(bs.every((b) => b.status === "CONFIRMED")).toBe(true);

    const t = await body(await cancel.POST(jsonRequest(`/api/bookings/${bs[0].id}/cancel`, { reason: "Change of plans" }), ctx(bs[0].id)));
    expect(t.json).toMatchObject({ refundPercent: 70, refundPaise: 14000 });
  });

  it("rejects a forged checkout signature", async () => {
    const place = await makePlace();
    const c = await makeUser();
    setSessionUser(c);
    const hold = await body(await bookings.POST(jsonRequest("/api/bookings", { placeId: place.id, startAts: futureSlots(place, 3, 1) })));
    const forged = sign("wrong_secret", `${hold.json.orderId}|pay_x`);
    const v = await verify.POST(jsonRequest("/api/payments/verify", { razorpay_order_id: hold.json.orderId, razorpay_payment_id: "pay_x", razorpay_signature: forged }));
    expect(v.status).toBe(400);
    expect(await prisma.booking.count({ where: { status: "CONFIRMED" } })).toBe(0);
  });

  it("rejects malformed and oversized bodies", async () => {
    setSessionUser(await makeUser());
    expect((await bookings.POST(jsonRequest("/api/bookings", "{not json"))).status).toBe(400);
    expect((await bookings.POST(jsonRequest("/api/bookings", { placeId: "x", startAts: [] }))).status).toBe(400);
    const huge = JSON.stringify({ placeId: "x", startAts: ["a"], notes: "x".repeat(70_000) });
    expect((await bookings.POST(jsonRequest("/api/bookings", huge))).status).toBe(413);
  });

  it("rate-limits booking attempts per customer", async () => {
    const place = await makePlace();
    setSessionUser(await makeUser());
    const statuses = [];
    for (let i = 0; i < 17; i++) statuses.push((await bookings.POST(jsonRequest("/api/bookings", { placeId: place.id, startAts: ["2000-01-01T00:00:00Z"] }))).status);
    expect(statuses).toContain(429);
  });

  it("slots API validates the date and hides inactive places", async () => {
    const place = await makePlace();
    const inactive = await makePlace({ isActive: false });
    expect((await slotsApi.GET(jsonRequest(`/api/places/${place.id}/slots?date=bad`), ctx(place.id))).status).toBe(400);
    expect((await slotsApi.GET(jsonRequest(`/api/places/${inactive.id}/slots?date=2030-01-01`), ctx(inactive.id))).status).toBe(404);
    const ok = await body(await slotsApi.GET(jsonRequest(`/api/places/${place.id}/slots?date=${futureSlots(place, 2, 1)[0].slice(0, 10)}`), ctx(place.id)));
    expect(ok.json.slots.length).toBeGreaterThan(0);
  });

  it("unexpected errors return a generic 500 without internals", async () => {
    const c = await makeUser();
    setSessionUser(c);
    const place = await makePlace();
    rzp.orders.create.mockImplementationOnce(() => { throw new TypeError("Cannot read secret_config of undefined"); });
    const r = await body(await bookings.POST(jsonRequest("/api/bookings", { placeId: place.id, startAts: futureSlots(place, 3, 1) })));
    expect(r.status).toBe(502);
    expect(JSON.stringify(r.json)).not.toContain("secret_config");
  });
});

describe("Razorpay webhook", () => {
  const send = (payload: object, secret = "test_webhook_secret") => {
    const raw = JSON.stringify(payload);
    return webhook.POST(new Request("http://localhost:3000/api/payments/webhook", { method: "POST", headers: { "x-razorpay-signature": sign(secret, raw) }, body: raw }));
  };

  it("confirms the order on payment.captured with a valid signature", async () => {
    const place = await makePlace({ pricePaise: 15000 });
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    const res = await send({ event: "payment.captured", payload: { payment: { entity: { id: "pay_wh", order_id: r.orderId, amount: 15000, currency: "INR" } } } });
    expect(res.status).toBe(200);
    expect((await prisma.booking.findFirstOrThrow({ where: { paymentId: r.payment.id } })).status).toBe("CONFIRMED");
  });

  it("rejects an invalid signature", async () => {
    const res = await send({ event: "payment.captured" }, "attacker_secret");
    expect(res.status).toBe(400);
  });

  it("ignores events whose amount doesn't match the order", async () => {
    const place = await makePlace({ pricePaise: 15000 });
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    await send({ event: "payment.captured", payload: { payment: { entity: { id: "pay_cheap", order_id: r.orderId, amount: 100, currency: "INR" } } } });
    expect((await prisma.booking.findFirstOrThrow({ where: { paymentId: r.payment.id } })).status).toBe("PENDING");
  });

  it("marks payment.failed and is safe for unknown orders", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    await send({ event: "payment.failed", payload: { payment: { entity: { id: "pay_f", order_id: r.orderId } } } });
    expect((await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id } })).status).toBe("FAILED");
    expect((await send({ event: "payment.captured", payload: { payment: { entity: { id: "p", order_id: "order_unknown", amount: 1 } } } })).status).toBe(200);
  });
});

describe("contact form", () => {
  it("stores valid messages, silently drops honeypot spam, rate-limits", async () => {
    const msg = { name: "Ravi", email: "ravi@x.com", subject: "Hello there", message: "Is parking available nearby?" };
    expect((await contact.POST(jsonRequest("/api/contact", msg))).status).toBe(201);
    expect((await contact.POST(jsonRequest("/api/contact", { ...msg, website: "http://spam" }))).status).toBe(201);
    expect(await prisma.contactMessage.count()).toBe(1);
    const statuses = [];
    for (let i = 0; i < 5; i++) statuses.push((await contact.POST(jsonRequest("/api/contact", msg))).status);
    expect(statuses).toContain(429);
  });
});
````

### `tests/integration/booking-engine.test.ts`

````ts
import { beforeEach, describe, expect, it } from "vitest";
import { rzp, sentMail } from "../helpers/integration-setup";
import { futureSlots, makePlace, makeUser, resetDb } from "../helpers/factories";
import { prisma } from "@/lib/prisma";
import {
  approveTicket, BookingError, confirmPaidOrder, createHoldAndOrder, expireStaleHolds,
  MAX_ACTIVE_HOLDS_PER_CUSTOMER, raiseCancellationTicket, rejectTicket,
} from "@/lib/booking";

beforeEach(async () => {
  await resetDb();
  rzp.orders.create.mockClear();
  rzp.payments.refund.mockClear();
  sentMail.length = 0;
});

async function paidOrder(customerId: string, placeId: string, startAts: string[]) {
  const r = await createHoldAndOrder(placeId, startAts, customerId);
  await confirmPaidOrder(r.orderId, `pay_${r.orderId}`);
  return r;
}

describe("holds & orders", () => {
  it("holds every selected slot and creates ONE Razorpay order for the total", async () => {
    const place = await makePlace({ pricePaise: 40000 });
    const c = await makeUser();
    const slots = futureSlots(place, 3, 3);
    const r = await createHoldAndOrder(place.id, slots, c.id);
    expect(r.bookings).toHaveLength(3);
    expect(r.total).toBe(120000);
    expect(rzp.orders.create).toHaveBeenCalledTimes(1);
    expect(rzp.orders.create.mock.calls[0][0]).toMatchObject({ amount: 120000, currency: "INR" });
    const payment = await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id }, include: { bookings: true } });
    expect(payment.bookings.map((b) => b.status)).toEqual(["PENDING", "PENDING", "PENDING"]);
    expect(payment.customerId).toBe(c.id);
  });

  it("uses the server-side price, never anything from the client", async () => {
    const place = await makePlace({ pricePaise: 99900 });
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 2, 1), c.id);
    expect(r.total).toBe(99900);
  });

  it("de-duplicates repeated slots", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const [s] = futureSlots(place, 3, 1);
    const r = await createHoldAndOrder(place.id, [s, s, s], c.id);
    expect(r.bookings).toHaveLength(1);
  });

  it("is all-or-nothing: if one slot is taken, nothing is held", async () => {
    const place = await makePlace();
    const [a, b] = [await makeUser(), await makeUser()];
    const slots = futureSlots(place, 3, 3);
    await createHoldAndOrder(place.id, [slots[1]], a.id);
    await expect(createHoldAndOrder(place.id, slots, b.id)).rejects.toThrow(/fully booked/);
    expect(await prisma.booking.count({ where: { customerId: b.id } })).toBe(0);
  });

  it("rejects invalid, past, off-schedule and inactive-place slots", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const [s] = futureSlots(place, 3, 1);
    await expect(createHoldAndOrder(place.id, [new Date(new Date(s).getTime() + 60_000).toISOString()], c.id)).rejects.toThrow(/not bookable/);
    await expect(createHoldAndOrder(place.id, ["not-a-date"], c.id)).rejects.toThrow(/Invalid slot/);
    await expect(createHoldAndOrder(place.id, [new Date(Date.now() - 86_400_000).toISOString()], c.id)).rejects.toThrow();
    const inactive = await makePlace({ isActive: false });
    await expect(createHoldAndOrder(inactive.id, futureSlots(inactive, 3, 1), c.id)).rejects.toThrow(/not available/);
    await expect(createHoldAndOrder("nope", [s], c.id)).rejects.toThrow(/not available/);
  });

  it("rejects more than 10 slots in one order", async () => {
    const place = await makePlace();
    const c = await makeUser();
    await expect(createHoldAndOrder(place.id, futureSlots(place, 3, 11), c.id)).rejects.toThrow(/up to 10/);
  });

  it("caps unpaid holds per customer across places (anti slot-hoarding)", async () => {
    const c = await makeUser();
    let held = 0;
    for (let i = 0; held + 10 <= MAX_ACTIVE_HOLDS_PER_CUSTOMER; i++) {
      const p = await makePlace();
      await createHoldAndOrder(p.id, futureSlots(p, 3, 10), c.id);
      held += 10;
    }
    const extra = await makePlace();
    await expect(createHoldAndOrder(extra.id, futureSlots(extra, 3, 1), c.id)).rejects.toThrow(/too many unpaid/);
  });

  it("releases the customer's own earlier holds on the same place when they re-pick", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const slots = futureSlots(place, 3, 3);
    await createHoldAndOrder(place.id, [slots[0]], c.id);
    await createHoldAndOrder(place.id, [slots[1]], c.id);
    const statuses = await prisma.booking.findMany({ where: { customerId: c.id }, orderBy: { startAt: "asc" }, select: { status: true, seat: true } });
    expect(statuses).toEqual([{ status: "EXPIRED", seat: null }, { status: "PENDING", seat: 0 }]);
  });

  it("releases seats if Razorpay order creation fails, and hides the gateway error", async () => {
    const place = await makePlace();
    const c = await makeUser();
    rzp.orders.create.mockRejectedValueOnce(new Error("secret internal gateway detail"));
    const err = await createHoldAndOrder(place.id, futureSlots(place, 3, 2), c.id).catch((e) => e);
    expect(err).toBeInstanceOf(BookingError);
    expect(err.message).not.toContain("secret internal");
    expect(await prisma.booking.count({ where: { seat: { not: null } } })).toBe(0);
  });

  it("expired holds free their seats", async () => {
    const place = await makePlace();
    const [a, b] = [await makeUser(), await makeUser()];
    const [s] = futureSlots(place, 3, 1);
    await createHoldAndOrder(place.id, [s], a.id);
    await prisma.booking.updateMany({ data: { holdExpiresAt: new Date(Date.now() - 1000) } });
    await expireStaleHolds();
    await expect(createHoldAndOrder(place.id, [s], b.id)).resolves.toBeTruthy();
  });
});

describe("double-booking protection under concurrency", () => {
  it("only one of 12 simultaneous customers gets a single-capacity slot", async () => {
    const place = await makePlace({ capacity: 1 });
    const users = await Promise.all(Array.from({ length: 12 }, () => makeUser()));
    const [s] = futureSlots(place, 4, 1);
    const results = await Promise.allSettled(users.map((u) => createHoldAndOrder(place.id, [s], u.id)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await prisma.booking.count({ where: { placeId: place.id, seat: { not: null } } })).toBe(1);
  });

  it("a capacity-3 slot takes exactly 3 bookings with distinct seats", async () => {
    const place = await makePlace({ capacity: 3 });
    const users = await Promise.all(Array.from({ length: 8 }, () => makeUser()));
    const [s] = futureSlots(place, 4, 1);
    const results = await Promise.allSettled(users.map((u) => createHoldAndOrder(place.id, [s], u.id)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    const seats = (await prisma.booking.findMany({ where: { placeId: place.id, seat: { not: null } } })).map((b) => b.seat).sort();
    expect(seats).toEqual([0, 1, 2]);
  });
});

describe("stress", () => {
  it("40 customers racing for a 5-seat slot: exactly 5 holds, no errors other than 'fully booked'", async () => {
    const place = await makePlace({ capacity: 5 });
    const users = await Promise.all(Array.from({ length: 40 }, () => makeUser()));
    const [s] = futureSlots(place, 5, 1);
    const results = await Promise.allSettled(users.map((u) => createHoldAndOrder(place.id, [s], u.id)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(5);
    for (const r of results) if (r.status === "rejected") expect(String(r.reason?.message)).toMatch(/fully booked|high demand/);
  }, 60_000);

  it("multi-slot orders racing over overlapping slots never oversell any slot", async () => {
    const place = await makePlace({ capacity: 2 });
    const users = await Promise.all(Array.from({ length: 10 }, () => makeUser()));
    const slots = futureSlots(place, 6, 4);
    await Promise.allSettled(users.map((u, i) => createHoldAndOrder(place.id, [slots[i % 4], slots[(i + 1) % 4]], u.id)));
    const perSlot = await prisma.booking.groupBy({ by: ["startAt"], where: { placeId: place.id, seat: { not: null } }, _count: { _all: true } });
    for (const g of perSlot) expect(g._count._all).toBeLessThanOrEqual(2);
  }, 60_000);
});

describe("payment confirmation", () => {
  it("confirms all bookings of the order and emails the customer once", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 2));
    const bs = await prisma.booking.findMany({ where: { paymentId: r.payment.id } });
    expect(bs.every((b) => b.status === "CONFIRMED" && b.holdExpiresAt === null)).toBe(true);
    const p = await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id } });
    expect(p.status).toBe("PAID");
    expect(p.paidAt).not.toBeNull();
    expect(sentMail.filter((m) => m.to === c.email)).toHaveLength(1);
  });

  it("is idempotent (verify + webhook racing)", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    await Promise.all([confirmPaidOrder(r.orderId, "pay_x"), confirmPaidOrder(r.orderId, "pay_x"), confirmPaidOrder(r.orderId, "pay_x")]);
    expect(sentMail).toHaveLength(1);
    expect(rzp.payments.refund).not.toHaveBeenCalled();
  });

  it("re-allocates a seat if the hold expired but the slot is still free", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    await prisma.booking.updateMany({ data: { holdExpiresAt: new Date(Date.now() - 1000) } });
    await expireStaleHolds();
    await confirmPaidOrder(r.orderId, "pay_late");
    const b = await prisma.booking.findFirstOrThrow({ where: { paymentId: r.payment.id } });
    expect(b.status).toBe("CONFIRMED");
    expect(b.seat).toBe(0);
  });

  it("auto-refunds only the slots that were taken meanwhile", async () => {
    const place = await makePlace({ pricePaise: 30000 });
    const [a, b] = [await makeUser(), await makeUser()];
    const slots = futureSlots(place, 3, 2);
    const r = await createHoldAndOrder(place.id, slots, a.id);
    await prisma.booking.updateMany({ data: { holdExpiresAt: new Date(Date.now() - 1000) } });
    await expireStaleHolds();
    await paidOrder(b.id, place.id, [slots[0]]); // someone else takes slot 0
    await confirmPaidOrder(r.orderId, "pay_a");
    expect(rzp.payments.refund).toHaveBeenCalledWith("pay_a", expect.objectContaining({ amount: 30000 }));
    const mine = await prisma.booking.findMany({ where: { paymentId: r.payment.id }, orderBy: { startAt: "asc" } });
    expect(mine.map((x) => x.status)).toEqual(["CANCELLED", "CONFIRMED"]);
    const p = await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id } });
    expect(p.status).toBe("PARTIALLY_REFUNDED");
    expect(p.refundedPaise).toBe(30000);
  });

  it("unknown orders are rejected", async () => {
    await expect(confirmPaidOrder("order_missing", "pay")).rejects.toThrow(/Unknown order/);
  });
});

describe("cancellation tickets", () => {
  it("locks 70% when raised more than 1 hour ahead, refunds on approval and frees the seat", async () => {
    const place = await makePlace({ pricePaise: 50000 });
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 2));
    const [b1] = r.bookings;
    const t = await raiseCancellationTicket(b1.id, c.id, "Plans changed");
    expect(t).toMatchObject({ refundPercent: 70, refundPaise: 35000, status: "OPEN" });
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: b1.id } })).status).toBe("CANCEL_REQUESTED");

    await approveTicket(t.id, "ok <b>note</b>");
    expect(rzp.payments.refund).toHaveBeenCalledWith(`pay_${r.orderId}`, expect.objectContaining({ amount: 35000 }));
    const b = await prisma.booking.findUniqueOrThrow({ where: { id: b1.id } });
    expect(b).toMatchObject({ status: "CANCELLED", seat: null });
    const p = await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id } });
    expect(p).toMatchObject({ refundedPaise: 35000, status: "PARTIALLY_REFUNDED" });
    // Owner note is HTML-escaped in the email
    const mail = sentMail.find((m) => m.subject.startsWith("Cancellation approved"))!;
    expect(mail.body).toContain("&lt;b&gt;note&lt;/b&gt;");
    expect(mail.body).not.toContain("<b>note</b>");
  });

  it("locks 50% inside the last hour", async () => {
    const place = await makePlace({ pricePaise: 50000 });
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 1));
    await prisma.booking.update({ where: { id: r.bookings[0].id }, data: { startAt: new Date(Date.now() + 30 * 60_000) } });
    const t = await raiseCancellationTicket(r.bookings[0].id, c.id, "Running late");
    expect(t).toMatchObject({ refundPercent: 50, refundPaise: 25000 });
  });

  it("refunds accumulate across several approved slots of one payment", async () => {
    const place = await makePlace({ pricePaise: 10000 });
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 2));
    for (const b of r.bookings) await approveTicket((await raiseCancellationTicket(b.id, c.id, "no")).id);
    const p = await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id } });
    expect(p.refundedPaise).toBe(14000);
    expect(p.status).toBe("PARTIALLY_REFUNDED");
  });

  it("only the booking's owner can raise a ticket, once, before the slot starts", async () => {
    const place = await makePlace();
    const [c, other] = [await makeUser(), await makeUser()];
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 1));
    const id = r.bookings[0].id;
    await expect(raiseCancellationTicket(id, other.id, "steal")).rejects.toThrow(/not found/);
    await raiseCancellationTicket(id, c.id, "first");
    await expect(raiseCancellationTicket(id, c.id, "again")).rejects.toThrow(/Only confirmed/);
  });

  it("cannot cancel a slot that already started or was never paid", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 1));
    await prisma.booking.update({ where: { id: r.bookings[0].id }, data: { startAt: new Date(Date.now() - 1000) } });
    await expect(raiseCancellationTicket(r.bookings[0].id, c.id, "late")).rejects.toThrow(/already started/);
    const unpaid = await createHoldAndOrder(place.id, futureSlots(place, 4, 1), c.id);
    await expect(raiseCancellationTicket(unpaid.bookings[0].id, c.id, "x")).rejects.toThrow(/Only confirmed/);
  });

  it("a failed refund leaves the ticket open (no money lost, retry possible)", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 1));
    const t = await raiseCancellationTicket(r.bookings[0].id, c.id, "x");
    rzp.payments.refund.mockRejectedValueOnce({ error: { description: "Insufficient balance" } });
    await expect(approveTicket(t.id)).rejects.toThrow(/Refund failed: Insufficient balance/);
    expect((await prisma.cancellationTicket.findUniqueOrThrow({ where: { id: t.id } })).status).toBe("OPEN");
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: r.bookings[0].id } })).status).toBe("CANCEL_REQUESTED");
  });

  it("double-clicking approve refunds only once", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 1));
    const t = await raiseCancellationTicket(r.bookings[0].id, c.id, "x");
    const res = await Promise.allSettled([approveTicket(t.id), approveTicket(t.id), approveTicket(t.id)]);
    expect(res.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(rzp.payments.refund).toHaveBeenCalledTimes(1);
  });

  it("rejecting keeps the booking confirmed", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await paidOrder(c.id, place.id, futureSlots(place, 3, 1));
    const t = await raiseCancellationTicket(r.bookings[0].id, c.id, "x");
    await rejectTicket(t.id, "Too late");
    expect((await prisma.booking.findUniqueOrThrow({ where: { id: r.bookings[0].id } })).status).toBe("CONFIRMED");
    expect(rzp.payments.refund).not.toHaveBeenCalled();
    await expect(rejectTicket(t.id)).rejects.toThrow(/already resolved/);
  });
});
````

### `tests/integration/live.test.ts`

````ts
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "../helpers/integration-setup";
import { setSessionUser } from "../helpers/integration-setup";
import { ctx, futureSlots, jsonRequest, makePlace, makeUser, resetDb } from "../helpers/factories";
import { subscribe, type LiveEvent } from "@/lib/live";
import { approveTicket, confirmPaidOrder, createHoldAndOrder, raiseCancellationTicket } from "@/lib/booking";
import { getSlotsForDate } from "@/lib/slots";
import * as slotsApi from "@/app/api/places/[id]/slots/route";
import * as schedule from "@/app/api/owner/places/[id]/schedule/route";

let events: LiveEvent[] = [];
let stop = () => {};
beforeEach(async () => {
  await resetDb();
  setSessionUser(null);
  events = [];
  stop = subscribe((e) => events.push(e));
});
afterEach(() => stop());

describe("live events", () => {
  it("a hold, then a payment, announce the affected place and date", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const [s] = futureSlots(place, 3, 1);
    const r = await createHoldAndOrder(place.id, [s], c.id);
    expect(events.at(-1)).toMatchObject({ scope: "place", placeId: place.id, kind: "held", dates: [expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)] });
    await confirmPaidOrder(r.orderId, "pay_live");
    const booked = events.find((e) => e.scope === "place" && e.kind === "booked");
    expect(booked).toMatchObject({ placeId: place.id, detail: { count: 1, customerName: c.name } });
  });

  it("cancellation requests notify the owner; approval frees the slot live", async () => {
    const place = await makePlace();
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    await confirmPaidOrder(r.orderId, "pay_x");
    const t = await raiseCancellationTicket(r.bookings[0].id, c.id, "Plans changed");
    expect(events.some((e) => e.scope === "owner" && e.kind === "ticket")).toBe(true);
    await approveTicket(t.id);
    expect(events.some((e) => e.scope === "place" && e.kind === "cancelled")).toBe(true);
  });

  it("owner schedule edits announce a place update (all dates)", async () => {
    const place = await makePlace();
    setSessionUser(await makeUser("OWNER"));
    const days = Array.from({ length: 7 }, (_, weekday) => ({ weekday, isOff: false, openTime: "08:00", closeTime: "20:00" }));
    await schedule.PUT(jsonRequest(`/api/owner/places/${place.id}/schedule`, { days }, { method: "PUT" }), ctx(place.id));
    expect(events.at(-1)).toMatchObject({ scope: "place", placeId: place.id, kind: "place-updated", dates: [] });
  });
});

describe("viewer-aware availability", () => {
  it("a customer's own unpaid hold still shows as available to them, but taken to others", async () => {
    const place = await makePlace();
    const [me, other] = [await makeUser(), await makeUser()];
    const [s] = futureSlots(place, 3, 1);
    await createHoldAndOrder(place.id, [s], me.id);
    const date = events[0].scope === "place" ? events[0].dates[0] : "";
    const mine = await getSlotsForDate(place, date, me.id);
    const theirs = await getSlotsForDate(place, date, other.id);
    expect(mine.slots.find((x) => x.startAt === s)?.available).toBe(1);
    expect(theirs.slots.find((x) => x.startAt === s)?.available).toBe(0);
  });

  it("the slots API applies it for the logged-in viewer", async () => {
    const place = await makePlace();
    const me = await makeUser();
    const [s] = futureSlots(place, 3, 1);
    await createHoldAndOrder(place.id, [s], me.id);
    const date = events[0].scope === "place" ? events[0].dates[0] : "";
    setSessionUser(me);
    const res = await (await slotsApi.GET(jsonRequest(`/api/places/${place.id}/slots?date=${date}`), ctx(place.id))).json();
    expect(res.slots.find((x: { startAt: string }) => x.startAt === s).available).toBe(1);
    setSessionUser(null);
    const anon = await (await slotsApi.GET(jsonRequest(`/api/places/${place.id}/slots?date=${date}`), ctx(place.id))).json();
    expect(anon.slots.find((x: { startAt: string }) => x.startAt === s).available).toBe(0);
  });
});
````

### `tests/integration/outbox.test.ts`

````ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setSessionUser } from "../helpers/integration-setup";
import { jsonRequest, makeUser, resetDb } from "../helpers/factories";
import { prisma } from "@/lib/prisma";

// The shared setup mocks "@/lib/mail"; these tests exercise the real outbox.
const mail = await vi.importActual<typeof import("@/lib/mail")>("@/lib/mail");

const sendMock = vi.fn<(msg: { to: string; subject: string; html: string }) => Promise<object>>(async () => ({}));
const sentTo = () => sendMock.mock.calls.map((c) => c[0].to);

beforeEach(async () => {
  await resetDb();
  sendMock.mockReset();
  sendMock.mockImplementation(async () => ({}));
  mail.__setTransport({ sendMail: sendMock as never });
});
afterEach(() => mail.__setTransport(undefined));

async function queue(to = "a@x.com", subject = "Hello") {
  await prisma.emailOutbox.create({ data: { to, subject, title: "T", body: "<p>Reset link: https://x/reset?token=abc</p>" } });
}

describe("email outbox", () => {
  it("sendMail queues the email; processing delivers it once and clears the body", async () => {
    await mail.sendMail("cust@x.com", { subject: "Booking confirmed", preheader: "See you soon", html: "<p>See you</p>", text: "See you" });
    // sendMail also kicks delivery in the background; wait for it, then run again (nothing left)
    await vi.waitFor(async () => expect((await prisma.emailOutbox.findFirstOrThrow()).status).toBe("SENT"));
    await mail.processOutbox();
    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(sentTo()).toEqual(["cust@x.com"]);
    expect(sendMock.mock.calls[0][0]).toMatchObject({ html: "<p>See you</p>", text: "See you" });
    const row = await prisma.emailOutbox.findFirstOrThrow();
    expect(row).toMatchObject({ status: "SENT", attempts: 1, body: "", text: "" });
    expect(row.sentAt).not.toBeNull();
  });

  it("a failure is retried later, not immediately", async () => {
    await queue();
    sendMock.mockRejectedValueOnce(new Error("Mailjet unavailable"));
    expect(await mail.processOutbox()).toEqual({ sent: 0, failed: 1 });
    const row = await prisma.emailOutbox.findFirstOrThrow();
    expect(row).toMatchObject({ status: "PENDING", attempts: 1, lastError: "Mailjet unavailable" });
    expect(row.nextAttemptAt.getTime()).toBeGreaterThan(Date.now() + 50_000); // ~1 minute later
    expect(row.body).not.toBe(""); // still needed for the retry

    expect(await mail.processOutbox()).toEqual({ sent: 0, failed: 0 }); // not due yet
    await prisma.emailOutbox.updateMany({ data: { nextAttemptAt: new Date(Date.now() - 1000) } });
    expect(await mail.processOutbox()).toEqual({ sent: 1, failed: 0 });
    expect((await prisma.emailOutbox.findFirstOrThrow()).status).toBe("SENT");
  });

  it("gives up after the maximum attempts and marks the email FAILED", async () => {
    await queue();
    sendMock.mockRejectedValue(new Error("535 Authentication failed"));
    for (let i = 0; i < mail.MAX_ATTEMPTS; i++) {
      await prisma.emailOutbox.updateMany({ data: { nextAttemptAt: new Date(Date.now() - 1000) } });
      await mail.processOutbox();
    }
    const row = await prisma.emailOutbox.findFirstOrThrow();
    expect(row).toMatchObject({ status: "FAILED", attempts: mail.MAX_ATTEMPTS, lastError: "535 Authentication failed" });
    expect(sendMock).toHaveBeenCalledTimes(mail.MAX_ATTEMPTS);
  });

  it("never sends an email another sender has claimed; recovers one stuck after a crash", async () => {
    await queue("claimed@x.com");
    await prisma.emailOutbox.updateMany({ data: { status: "SENDING", lockedUntil: new Date(Date.now() + 60_000), attempts: 1 } });
    await mail.processOutbox();
    expect(sendMock).not.toHaveBeenCalled();

    // The other sender crashed: its lock expires, so the email is picked up again
    await prisma.emailOutbox.updateMany({ data: { lockedUntil: new Date(Date.now() - 1000) } });
    await mail.processOutbox();
    expect(sentTo()).toEqual(["claimed@x.com"]);
    expect((await prisma.emailOutbox.findFirstOrThrow()).status).toBe("SENT");
  });

  it("parallel runs deliver each email exactly once", async () => {
    for (let i = 0; i < 5; i++) await queue(`p${i}@x.com`);
    await Promise.all([mail.processOutbox(), mail.processOutbox(), mail.processOutbox()]);
    await mail.processOutbox();
    expect(sentTo().sort()).toEqual(["p0@x.com", "p1@x.com", "p2@x.com", "p3@x.com", "p4@x.com"]);
  });

  it("without SMTP in production, emails fail immediately with a clear reason (no retries)", async () => {
    mail.__setTransport(null);
    vi.stubEnv("NODE_ENV", "production");
    try {
      await queue();
      await mail.processOutbox();
      const row = await prisma.emailOutbox.findFirstOrThrow();
      expect(row.status).toBe("FAILED");
      expect(row.lastError).toMatch(/not configured/);
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("retryFailedEmails re-queues failed emails and sends them", async () => {
    await queue();
    await prisma.emailOutbox.updateMany({ data: { status: "FAILED", attempts: 5, lastError: "x" } });
    expect(await mail.retryFailedEmails()).toBe(1);
    await vi.waitFor(async () => expect((await prisma.emailOutbox.findFirstOrThrow()).status).toBe("SENT"));
  });
});

describe("outbox endpoints", () => {
  it("owner-only retry endpoint", async () => {
    const retry = await import("@/app/api/owner/emails/retry/route");
    expect((await retry.POST()).status).toBe(401);
    setSessionUser(await makeUser("CUSTOMER"));
    expect((await retry.POST()).status).toBe(403);
    setSessionUser(await makeUser("OWNER"));
    expect((await retry.POST()).status).toBe(200);
    setSessionUser(null);
  });

  it("cron trigger is disabled without CRON_SECRET and requires the exact secret", async () => {
    const cron = await import("@/app/api/cron/outbox/route");
    vi.stubEnv("CRON_SECRET", "");
    expect((await cron.GET(jsonRequest("/api/cron/outbox"))).status).toBe(404);
    vi.stubEnv("CRON_SECRET", "s3cret-value");
    expect((await cron.GET(jsonRequest("/api/cron/outbox", undefined, { headers: { authorization: "Bearer wrong" } }))).status).toBe(401);
    expect((await cron.GET(jsonRequest("/api/cron/outbox"))).status).toBe(401);
    const ok = await cron.GET(jsonRequest("/api/cron/outbox", undefined, { headers: { authorization: "Bearer s3cret-value" } }));
    expect(ok.status).toBe(200);
    vi.unstubAllEnvs();
  });
});
````

### `tests/integration/photo-storage.test.ts`

````ts
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DeleteObjectCommand, GetObjectCommand, ListObjectVersionsCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { setSessionUser } from "../helpers/integration-setup";
import { ctx, futureSlots, jsonRequest, makePlace, makeUser, resetDb } from "../helpers/factories";
import { prisma } from "@/lib/prisma";
import { createHoldAndOrder } from "@/lib/booking";
import * as uploads from "@/lib/uploads";
import * as ownerUploads from "@/app/api/owner/uploads/route";
import * as ownerPlace from "@/app/api/owner/places/[id]/route";
import * as serve from "@/app/api/uploads/[name]/route";

/** In-memory stand-in for a B2 bucket that keeps every version, like B2 does by default. */
function fakeBucket() {
  const versions: { Key: string; VersionId: string; Body: Uint8Array; ContentType?: string }[] = [];
  let n = 0;
  const client = {
    async send(cmd: unknown) {
      if (cmd instanceof PutObjectCommand) {
        const i = cmd.input;
        versions.push({ Key: i.Key!, VersionId: `v${++n}`, Body: i.Body as Uint8Array, ContentType: i.ContentType });
        return {};
      }
      if (cmd instanceof GetObjectCommand) {
        const v = versions.filter((x) => x.Key === cmd.input.Key).at(-1);
        if (!v) throw Object.assign(new Error("NoSuchKey"), { name: "NoSuchKey", $metadata: { httpStatusCode: 404 } });
        return { Body: { transformToByteArray: async () => v.Body } };
      }
      if (cmd instanceof ListObjectVersionsCommand) {
        return { Versions: versions.filter((x) => x.Key.startsWith(cmd.input.Prefix!)).map(({ Key, VersionId }) => ({ Key, VersionId })) };
      }
      if (cmd instanceof DeleteObjectCommand) {
        const i = versions.findIndex((x) => x.Key === cmd.input.Key && x.VersionId === cmd.input.VersionId);
        if (i >= 0) versions.splice(i, 1);
        return {};
      }
      throw new Error("unexpected command");
    },
  };
  return { client, versions };
}

const png = () => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array(32).fill(7)]);
const placeBody = (imageUrl: string | null) => ({
  name: "Court 1",
  category: "Sports Ground",
  description: "Indoor badminton court",
  priceRupees: 300,
  slotMinutes: 60,
  capacity: 1,
  advanceDays: 30,
  isActive: true,
  ...(imageUrl ? { imageUrl } : {}),
});
const del = (id: string) => ownerPlace.DELETE(jsonRequest(`/api/owner/places/${id}`, undefined, { method: "DELETE" }), ctx(id));
const patch = (id: string, imageUrl: string | null) =>
  ownerPlace.PATCH(jsonRequest(`/api/owner/places/${id}`, placeBody(imageUrl), { method: "PATCH" }), ctx(id));

let bucket: ReturnType<typeof fakeBucket>;
beforeEach(async () => {
  await resetDb();
  bucket = fakeBucket();
  uploads.__setB2({ client: bucket.client as never, bucket: "slotly-test" });
  const owner = await makeUser("OWNER");
  setSessionUser({ id: owner.id, name: owner.name, email: owner.email, role: "OWNER" });
});
afterEach(() => uploads.__setB2(undefined));

async function placeWithPhoto() {
  const { url } = await uploads.saveImage(png());
  const place = await makePlace();
  await prisma.place.update({ where: { id: place.id }, data: { imageUrl: url } });
  return { place, url, key: `places/${url.split("/").pop()}` };
}

describe("place photos on Backblaze B2", () => {
  it("upload endpoint stores the photo in the bucket and it is served back", async () => {
    const fd = new FormData();
    fd.append("file", new Blob([png()], { type: "image/png" }), "a.png");
    const res = await ownerUploads.POST(new Request("http://localhost:3000/api/owner/uploads", { method: "POST", body: fd, headers: { origin: "http://localhost:3000" } }));
    expect(res.status).toBe(201);
    const { url, name } = await res.json();
    expect(url).toBe(`/api/uploads/${name}`);
    expect(bucket.versions).toMatchObject([{ Key: `places/${name}`, ContentType: "image/png" }]);
    const got = await serve.GET(new Request(`http://localhost:3000${url}`), { params: Promise.resolve({ name }) });
    expect(got.status).toBe(200);
    expect(got.headers.get("content-type")).toBe("image/png");
  });

  it("deleting a place deletes its photo, including every stored version", async () => {
    const { place, key } = await placeWithPhoto();
    // simulate an older version of the same object kept by the bucket
    bucket.versions.push({ Key: key, VersionId: "old", Body: png() });
    const name = key.slice("places/".length);
    expect(await uploads.readImage(name)).not.toBeNull(); // served once, so now cached in memory
    expect((await del(place.id)).status).toBe(200);
    expect(await prisma.place.count()).toBe(0);
    expect(bucket.versions.filter((v) => v.Key === key)).toHaveLength(0);
    expect(uploads.cachedImage(name)).toBeUndefined(); // a deleted photo is not served from the cache either
    expect(await uploads.readImage(name)).toBeNull();
  });

  it("replacing or removing the photo deletes the old one", async () => {
    const { place, url, key } = await placeWithPhoto();
    const { url: newUrl } = await uploads.saveImage(png());
    expect((await patch(place.id, newUrl)).status).toBe(200);
    expect(bucket.versions.some((v) => v.Key === key)).toBe(false);
    expect(bucket.versions).toHaveLength(1);

    expect((await patch(place.id, null)).status).toBe(200);
    expect(bucket.versions).toHaveLength(0);
    expect(url).not.toBe(newUrl);
  });

  it("saving without changing the photo keeps it", async () => {
    const { place, url } = await placeWithPhoto();
    expect((await patch(place.id, url)).status).toBe(200);
    expect(bucket.versions).toHaveLength(1);
  });

  it("keeps a photo that another place still uses", async () => {
    const { place, url } = await placeWithPhoto();
    const other = await makePlace();
    await prisma.place.update({ where: { id: other.id }, data: { imageUrl: url } });
    expect((await del(place.id)).status).toBe(200);
    expect(bucket.versions).toHaveLength(1);
  });

  it("a place with bookings is only deactivated, so its photo stays", async () => {
    const { place } = await placeWithPhoto();
    const customer = await makeUser("CUSTOMER");
    const full = await prisma.place.findUniqueOrThrow({ where: { id: place.id }, include: { schedules: true, blockedDates: true } });
    await createHoldAndOrder(place.id, futureSlots(full, 3, 1), customer.id);
    expect((await del(place.id)).status).toBe(409);
    expect(bucket.versions).toHaveLength(1);
  });

  it("external photo URLs are never touched, and storage errors do not fail the delete", async () => {
    const place = await makePlace();
    await prisma.place.update({ where: { id: place.id }, data: { imageUrl: "https://images.example.com/court.jpg" } });
    expect((await del(place.id)).status).toBe(200);

    const { place: p2 } = await placeWithPhoto();
    uploads.__setB2({ client: { send: async () => { throw new Error("B2 down"); } } as never, bucket: "x" });
    expect((await del(p2.id)).status).toBe(200);
  });
});

describe("without B2 configured", () => {
  it("uploads are refused with a clear error and nothing is served", async () => {
    uploads.__setB2(null);
    await expect(uploads.saveImage(png())).rejects.toThrow("Photo storage is not configured");
    expect(await uploads.readImage("a".repeat(32) + ".png")).toBeNull();
  });
});
````

### `tests/integration/security-hardening.test.ts`

````ts
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { rzp, setSessionUser } from "../helpers/integration-setup";
import { ctx, futureSlots, jsonRequest, makePlace, makeUser, resetDb } from "../helpers/factories";
import { prisma } from "@/lib/prisma";
import { confirmPaidOrder, createHoldAndOrder, expireStaleHolds, REFUND_PENDING_NOTE } from "@/lib/booking";
import { readBodyCapped } from "@/lib/api";
import { verifyCheckoutSignature } from "@/lib/razorpay";
import { resetRateLimits } from "@/lib/security";
import { authOptions } from "@/lib/auth";
import { bookingCode } from "@/lib/utils";
import * as live from "@/app/api/live/route";
import * as register from "@/app/api/register/route";
import * as bookings from "@/app/api/bookings/route";
import * as webhook from "@/app/api/payments/webhook/route";
import * as refunded from "@/app/api/owner/bookings/[id]/refunded/route";

beforeEach(async () => {
  await resetDb();
  resetRateLimits();
  setSessionUser(null);
  rzp.payments.refund.mockClear();
});

/** A request body sent in chunks with no Content-Length header. */
function chunkedRequest(url: string, totalBytes: number, headers: Record<string, string> = {}) {
  let sent = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(c) {
      if (sent >= totalBytes) return c.close();
      const n = Math.min(16 * 1024, totalBytes - sent);
      sent += n;
      c.enqueue(new Uint8Array(n).fill(0x61));
    },
  });
  return new Request(url, { method: "POST", body, headers: { origin: "http://localhost:3000", ...headers }, duplex: "half" } as RequestInit);
}

describe("request size limits (no Content-Length)", () => {
  it("readBodyCapped stops reading as soon as the cap is passed", async () => {
    await expect(readBodyCapped(chunkedRequest("http://localhost:3000/x", 200_000), 64 * 1024)).rejects.toMatchObject({ status: 413 });
    expect((await readBodyCapped(chunkedRequest("http://localhost:3000/x", 1000), 64 * 1024)).byteLength).toBe(1000);
  });
  it("JSON endpoints answer 413 to an oversized chunked body", async () => {
    const res = await register.POST(chunkedRequest("http://localhost:3000/api/register", 300_000, { "content-type": "application/json" }));
    expect(res.status).toBe(413);
  });
  it("the webhook answers 413 to an oversized chunked body", async () => {
    const res = await webhook.POST(chunkedRequest("http://localhost:3000/api/payments/webhook", 400_000));
    expect(res.status).toBe(413);
  });
});

describe("payment signature", () => {
  it("fails closed when the Razorpay secret is not configured", () => {
    const saved = process.env.RAZORPAY_KEY_SECRET;
    try {
      delete process.env.RAZORPAY_KEY_SECRET;
      // Anyone can compute an HMAC with an empty key; before the fix this signature was accepted.
      const forged = crypto.createHmac("sha256", "").update("order_1|pay_1").digest("hex");
      expect(verifyCheckoutSignature("order_1", "pay_1", forged)).toBe(false);
    } finally {
      process.env.RAZORPAY_KEY_SECRET = saved;
    }
  });
});

describe("live updates (SSE) connection limits", () => {
  const streams: AbortController[] = [];
  afterEach(() => streams.splice(0).forEach((c) => c.abort()));
  const open = (ip: string) => {
    const c = new AbortController();
    streams.push(c);
    return live.GET(new Request("http://localhost:3000/api/live?place=abcdefgh12", { headers: { "x-forwarded-for": ip }, signal: c.signal }));
  };

  it("allows a few streams per IP, refuses more, and frees a slot when one closes", async () => {
    const ok = [];
    for (let i = 0; i < 6; i++) ok.push((await open("203.0.113.7")).status);
    expect(ok.every((s) => s === 200)).toBe(true);
    expect((await open("203.0.113.7")).status).toBe(429);
    expect((await open("203.0.113.8")).status).toBe(200); // other clients are unaffected
    streams[0].abort();
    await new Promise((r) => setTimeout(r, 10));
    expect((await open("203.0.113.7")).status).toBe(200);
  });
});

describe("booking holds per IP", () => {
  it("many accounts from one IP cannot keep creating holds", async () => {
    const place = await makePlace({ capacity: 500 });
    const slots = futureSlots(place, 3, 10);
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const u = await makeUser("CUSTOMER", { email: `bulk${i}@x.com` });
      setSessionUser({ id: u.id, name: u.name, email: u.email, role: "CUSTOMER" });
      for (const s of slots) {
        const res = await bookings.POST(jsonRequest("/api/bookings", { placeId: place.id, startAts: [s] }, { headers: { "x-forwarded-for": "198.51.100.9" } }));
        statuses.push(res.status);
      }
    }
    expect(statuses.filter((s) => s === 200)).toHaveLength(40);
    expect(statuses.filter((s) => s === 429).length).toBeGreaterThan(0);
  });
});

describe("failed automatic refund", () => {
  async function lateTakenPayment() {
    const place = await makePlace({ pricePaise: 30000 });
    const [a, b] = [await makeUser(), await makeUser()];
    const slot = futureSlots(place, 3, 1);
    const r = await createHoldAndOrder(place.id, slot, a.id);
    await prisma.booking.updateMany({ data: { holdExpiresAt: new Date(Date.now() - 1000) } });
    await expireStaleHolds();
    const other = await createHoldAndOrder(place.id, slot, b.id);
    await confirmPaidOrder(other.orderId, "pay_b");
    return r;
  }

  it("is recorded for the owner instead of being lost, and can be marked refunded once", async () => {
    const r = await lateTakenPayment();
    rzp.payments.refund.mockRejectedValueOnce(new Error("Razorpay unavailable"));
    await confirmPaidOrder(r.orderId, "pay_a");

    const b = await prisma.booking.findFirstOrThrow({ where: { paymentId: r.payment.id } });
    expect(b.status).toBe("CANCELLED");
    expect(b.notes?.startsWith(REFUND_PENDING_NOTE)).toBe(true);
    expect((await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id } })).status).toBe("PAID");

    // customers cannot mark it
    const cust = await makeUser();
    setSessionUser({ id: cust.id, name: cust.name, email: cust.email, role: "CUSTOMER" });
    expect((await refunded.POST(jsonRequest(`/api/owner/bookings/${b.id}/refunded`, {}), ctx(b.id))).status).toBe(403);

    const owner = await makeUser("OWNER");
    setSessionUser({ id: owner.id, name: owner.name, email: owner.email, role: "OWNER" });
    const [first, second] = await Promise.all([
      refunded.POST(jsonRequest(`/api/owner/bookings/${b.id}/refunded`, {}), ctx(b.id)),
      refunded.POST(jsonRequest(`/api/owner/bookings/${b.id}/refunded`, {}), ctx(b.id)),
    ]);
    expect([first.status, second.status].sort()).toEqual([200, 409]);
    const p = await prisma.payment.findUniqueOrThrow({ where: { id: r.payment.id } });
    expect(p).toMatchObject({ refundedPaise: 30000, status: "REFUNDED" });
  });

  it("the endpoint refuses bookings that do not need a manual refund", async () => {
    const owner = await makeUser("OWNER");
    setSessionUser({ id: owner.id, name: owner.name, email: owner.email, role: "OWNER" });
    const place = await makePlace();
    const c = await makeUser();
    const r = await createHoldAndOrder(place.id, futureSlots(place, 3, 1), c.id);
    const id = r.bookings[0].id;
    expect((await refunded.POST(jsonRequest(`/api/owner/bookings/${id}/refunded`, {}), ctx(id))).status).toBe(404);
  });
});

describe("Google sign-in rules", () => {
  const signIn = authOptions.callbacks!.signIn!;
  const google = (email: string, verified?: boolean) =>
    signIn({ user: { id: "g", email, name: "G" }, account: { provider: "google", type: "oauth", providerAccountId: "g" }, profile: { email_verified: verified } as never } as never);

  it("requires a verified email (missing flag is refused)", async () => {
    expect(await google("new@x.com", undefined)).toBe(false);
    expect(await google("new@x.com", false)).toBe(false);
    expect(await google("new@x.com", true)).toBe(true);
  });
  it("never signs in the owner through Google", async () => {
    const owner = await makeUser("OWNER", { email: "boss@x.com" });
    expect(await google(owner.email, true)).toBe("/login?error=OwnerPasswordOnly");
  });
});

describe("hardening guards", () => {
  it("every dashboard page checks the owner role itself", () => {
    const root = path.join(process.cwd(), "src/app/dashboard");
    const pages: string[] = [];
    const walk = (d: string) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name === "page.tsx" && pages.push(path.join(d, e.name))));
    walk(root);
    expect(pages.length).toBeGreaterThan(5);
    for (const p of pages) expect(fs.readFileSync(p, "utf8"), p).toMatch(/await requireOwner\(\)/);
  });
  it("booking codes keep their format and use the full alphabet", () => {
    const codes = new Set(Array.from({ length: 2000 }, bookingCode));
    expect(codes.size).toBe(2000);
    for (const c of codes) expect(c).toMatch(/^BK-[A-HJ-NP-Z2-9]{8}$/);
  });
});
````

### `tests/e2e/a11y.spec.ts`

````ts
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { settle, STATE } from "./helpers";

/** Automated accessibility audit (WCAG 2.1 A/AA) - fails on serious or critical issues. */
async function audit(page: import("@playwright/test").Page) {
  await settle(page);
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  return bad.map((v) => `${v.id} (${v.impact}): ${v.help} → ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
}

test.use({ reducedMotion: "reduce" });

for (const scheme of ["light", "dark"] as const) {
  test.describe(`accessibility (${scheme})`, () => {
    test.use({ colorScheme: scheme });
    for (const path of ["/", "/places", "/places/green-turf-arena", "/about", "/faq", "/contact", "/login", "/register", "/legal/refund"]) {
      test(`public ${path}`, async ({ page }) => {
        await page.goto(path);
        expect(await audit(page)).toEqual([]);
      });
    }
  });
}

test.describe("accessibility (signed in)", () => {
  test.use({ storageState: STATE.owner, reducedMotion: "reduce" });
  for (const path of ["/dashboard", "/dashboard/bookings", "/dashboard/places/new", "/dashboard/tickets"]) {
    test(`owner ${path}`, async ({ page }) => {
      await page.goto(path);
      expect(await audit(page)).toEqual([]);
    });
  }
});
````

### `tests/e2e/auth.spec.ts`

````ts
import { expect, test } from "@playwright/test";
import { CUSTOMER, login, OWNER, STATE } from "./helpers";

test.describe("authentication", () => {
  test("register a new customer and land on My bookings", async ({ page }) => {
    const email = `new${Date.now()}@e2e.test`;
    await page.goto("/register");
    await page.getByLabel("Full name").fill("New Customer");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password", { exact: true }).fill("Str0ngpass");
    await page.getByLabel("Confirm password").fill("Str0ngpass");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/account\/bookings/);
    await expect(page.getByRole("heading", { name: "My bookings" })).toBeVisible();
  });

  test("weak password is rejected with a clear message", async ({ page }) => {
    await page.goto("/register");
    await page.getByLabel("Full name").fill("Weak Pass");
    await page.getByLabel("Email").fill(`weak${Date.now()}@e2e.test`);
    await page.getByLabel("Password", { exact: true }).fill("onlyletters");
    await page.getByLabel("Confirm password").fill("onlyletters");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.locator("[data-sonner-toast]", { hasText: /include a letter and a number/ })).toBeVisible();
    await expect(page).toHaveURL(/\/register/);
  });

  test("wrong password shows a generic error", async ({ page }) => {
    await login(page, CUSTOMER.email, "WrongPass1");
    await expect(page.getByText("Invalid email or password")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("owner logs in and reaches the dashboard", async ({ page }) => {
    await login(page, OWNER.email, OWNER.password);
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Good (morning|afternoon|evening)/);
  });

  test("protected pages redirect to login and come back after", async ({ page }) => {
    await page.goto("/account/profile");
    await expect(page).toHaveURL(/\/login\?callbackUrl=/);
    await page.getByLabel("Email").fill(CUSTOMER.email);
    await page.getByLabel("Password", { exact: true }).fill(CUSTOMER.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/\/account\/profile/);
  });

  test("callbackUrl cannot redirect to another site (open redirect)", async ({ page }) => {
    await page.goto("/login?callbackUrl=https%3A%2F%2Fevil.example%2Fphish");
    await page.getByLabel("Email").fill(CUSTOMER.email);
    await page.getByLabel("Password", { exact: true }).fill(CUSTOMER.password);
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page).toHaveURL(/localhost:3200\/account\/bookings/);
  });

  test.describe("as a customer", () => {
    test.use({ storageState: STATE.customer });
    test("cannot open the owner dashboard", async ({ page }) => {
      await page.goto("/dashboard");
      await expect(page).toHaveURL(/localhost:3200\/$/);
    });
    test("can log out", async ({ page, context }) => {
      // Use a separate login so the shared customer session stays valid for other tests.
      await context.clearCookies();
      await login(page, CUSTOMER.email, CUSTOMER.password);
      await expect(page).toHaveURL(/\/account\/bookings/);
      // The account menu opens on hover and stays open when its button is clicked.
      await page.getByRole("button", { name: /Demo/ }).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await page.getByRole("menu").getByRole("button", { name: "Log out" }).click();
      await expect(page.getByRole("link", { name: "Log in" })).toBeVisible();
      await page.goto("/account/bookings");
      await expect(page).toHaveURL(/\/login/);
    });
  });
});
````

### `tests/e2e/booking.spec.ts`

````ts
import { expect, test, type Page } from "@playwright/test";
import { CUSTOMER, db, settle, sign, STATE, dateAhead } from "./helpers";

/**
 * Full customer journey in the real UI. Razorpay is the only thing simulated:
 *  - the order-creation call is answered by the test (no real Razorpay account in CI),
 *  - the checkout popup is replaced by a stub that "pays" and returns a correctly signed response,
 *  - signature verification and confirmation run for real on the server.
 * (Hold/seat logic behind POST /api/bookings is covered by the integration tests.)
 */
async function stubRazorpay(page: Page) {
  await page.route("https://checkout.razorpay.com/**", (r) => r.fulfill({ contentType: "application/javascript", body: "" }));
  await page.exposeFunction("__e2eSign", (orderId: string, paymentId: string) => sign(`${orderId}|${paymentId}`));
  await page.addInitScript(() => {
    type Opts = { order_id: string; handler: (r: unknown) => void };
    (window as unknown as { Razorpay: unknown }).Razorpay = class {
      constructor(private o: Opts) {}
      on() {}
      async open() {
        const payId = `pay_e2e_${Date.now()}`;
        const sig = await (window as unknown as { __e2eSign: (a: string, b: string) => Promise<string> }).__e2eSign(this.o.order_id, payId);
        this.o.handler({ razorpay_order_id: this.o.order_id, razorpay_payment_id: payId, razorpay_signature: sig });
      }
    };
  });
  await page.route("**/api/bookings", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const { placeId, startAts } = JSON.parse(route.request().postData() || "{}");
    const place = await db.place.findUniqueOrThrow({ where: { id: placeId } });
    const customer = await db.user.findUniqueOrThrow({ where: { email: CUSTOMER.email } });
    const orderId = `order_e2e_${Date.now()}`;
    const payment = await db.payment.create({ data: { customerId: customer.id, razorpayOrderId: orderId, amountPaise: place.pricePaise * startAts.length } });
    const codes: string[] = [];
    for (const [i, iso] of (startAts as string[]).entries()) {
      const code = `BK-E2E${Date.now().toString(36).slice(-4).toUpperCase()}${i}`;
      codes.push(code);
      const startAt = new Date(iso);
      const used = await db.booking.count({ where: { placeId, startAt, seat: { not: null } } });
      await db.booking.create({
        data: { code, placeId, customerId: customer.id, startAt, endAt: new Date(startAt.getTime() + place.slotMinutes * 60_000), seat: used, amountPaise: place.pricePaise, status: "PENDING", holdExpiresAt: new Date(Date.now() + 600_000), paymentId: payment.id },
      });
    }
    await route.fulfill({
      json: { paymentId: payment.id, bookingCodes: codes, orderId, amount: payment.amountPaise, currency: "INR", keyId: "rzp_test_e2e", placeName: place.name, holdMinutes: 10, prefill: {} },
    });
  });
}

test.describe("customer booking journey", () => {
  test.use({ storageState: STATE.customer });

  test("select several slots, pay, see confirmation, then request a cancellation", async ({ page }) => {
    await stubRazorpay(page);
    // Open the place on a weekday a few days out (the meeting room is closed on Sundays and short on Saturdays).
    // Using ?date= keeps the test independent of how many days are left in the current month.
    const date = dateAhead(3, true);
    await page.goto(`/places/focus-meeting-room?date=${date}`);
    await settle(page);
    await expect(page.locator(`button[data-date="${date}"]`)).toHaveAttribute("aria-pressed", "true");
    const free = page.locator("button[data-slot]:not([disabled])");
    await expect(free.first()).toBeVisible();
    await free.nth(0).click();
    await free.nth(1).click();
    await free.nth(2).click();
    await free.nth(2).click(); // tap again removes it
    await expect(page.getByText("2 × ₹400")).toBeVisible();
    await expect(page.getByRole("button", { name: "Pay ₹800" })).toBeEnabled();

    await page.getByRole("button", { name: "Pay ₹800" }).click();
    await expect(page).toHaveURL(/\/booking\/success\?payment=/, { timeout: 20_000 });
    await expect(page.getByText("2 slots confirmed")).toBeVisible();

    // Server really verified the signature and confirmed both bookings.
    const paymentId = new URL(page.url()).searchParams.get("payment")!;
    const confirmed = await db.booking.findMany({ where: { paymentId } });
    expect(confirmed.map((b) => b.status)).toEqual(["CONFIRMED", "CONFIRMED"]);

    // Cancel one slot.
    await page.locator("a[href^='/account/bookings/']").first().click();
    await page.getByRole("button", { name: "Request cancellation" }).click();
    await expect(page.getByText(/you.ll get ₹280 back \(70% of ₹400\)/)).toBeVisible();
    await page.getByLabel("Reason for cancellation").fill("Meeting moved online");
    await page.getByRole("button", { name: "Raise ticket" }).click();
    await expect(page.getByText("Cancellation ticket", { exact: true })).toBeVisible();
    await expect(page.getByText("Cancellation requested").first()).toBeVisible();
  });

  test("My bookings shows upcoming, past and cancelled tabs", async ({ page }) => {
    await page.goto("/account/bookings");
    await expect(page.getByRole("heading", { name: "My bookings" })).toBeVisible();
    for (const tab of ["Upcoming", "Past", "Cancelled"]) {
      await page.getByRole("button", { name: new RegExp(`^${tab}`) }).click();
      await expect(page.locator("a[href^='/account/bookings/']").or(page.getByText(/^No .* bookings$/)).first()).toBeVisible();
    }
  });

  test("a customer cannot view another customer's booking", async ({ page }) => {
    const other = await db.booking.findFirstOrThrow({ where: { customer: { email: { not: CUSTOMER.email } } } });
    const res = await page.goto(`/account/bookings/${other.id}`);
    expect(res?.status()).toBe(404);
  });
});

test.describe("owner handles the cancellation", () => {
  test.use({ storageState: STATE.owner });

  test("reject keeps the booking; approve without Razorpay keys fails safely and stays open", async ({ page }) => {
    await page.goto("/dashboard/tickets");
    const card = page.locator("[data-ticket]", { hasText: "Meeting moved online" }).first();
    await expect(card).toBeVisible();

    // Approve → refund call fails (fake keys) → clear error, ticket still open.
    await card.getByRole("button", { name: "Approve" }).click();
    await page.getByRole("button", { name: "Approve & refund" }).click();
    await expect(page.getByText(/Refund failed/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(card).toBeVisible();

    await card.getByRole("button", { name: "Reject" }).click();
    await page.getByLabel("Note to customer (optional)").fill("Sorry, too close to the date");
    await page.getByRole("button", { name: "Reject ticket" }).click();
    await expect(page.getByText(/Ticket rejected/)).toBeVisible();
    await expect(page.locator("[data-ticket]", { hasText: "Meeting moved online" })).toHaveCount(0);
  });
});
````

### `tests/e2e/owner.spec.ts`

````ts
import { expect, test } from "@playwright/test";
import { db, settle, STATE } from "./helpers";

test.use({ storageState: STATE.owner });

test.describe("owner dashboard", () => {
  test("overview shows KPIs, graphs and donut charts; range filter works", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Good (morning|afternoon|evening)/);
    for (const t of ["Net revenue", "Paid bookings per day", "Bookings by status", "Revenue by place"]) await expect(page.getByRole("heading", { name: t, exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "+ New place" })).toHaveCount(0);
    await expect(page.locator(".recharts-area-curve")).toBeVisible();
    await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();
    await expect(page.locator(".recharts-pie-sector").first()).toBeVisible();
    // Full place names in the legend (not truncated)
    await expect(page.getByText("Green Turf Arena - 5-a-side").first()).toBeVisible();
    // "View website" stays in the same tab
    await expect(page.getByRole("link", { name: "View website" })).not.toHaveAttribute("target", "_blank");
    await page.getByRole("radio", { name: "7 days" }).click();
    await expect(page.getByRole("radio", { name: "7 days" })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("button", { name: "Show table" }).click();
    await expect(page.getByRole("columnheader", { name: "Net revenue" })).toBeVisible();
  });

  test("create a place, set weekly hours and an off day", async ({ page }) => {
    const name = `E2E Court ${Date.now()}`;
    await page.goto("/dashboard/places/new");
    await page.getByLabel("Name").fill(name);
    await page.getByLabel("Category").click();
    await page.getByRole("option", { name: "Fitness" }).click();
    await page.getByLabel("Description").fill("Indoor court created by an automated test.");
    await page.getByLabel("Price per slot (₹)").fill("350");
    await page.getByLabel("Slot duration (minutes)").fill("45");
    await page.getByRole("button", { name: "Create place" }).click();
    await expect(page).toHaveURL(/\/dashboard\/places\/.+\?tab=hours/);

    await page.getByRole("switch", { name: "Sunday open" }).click();
    await page.getByRole("button", { name: "Save weekly hours" }).click();
    await expect(page.getByText("Weekly hours saved")).toBeVisible();

    await page.getByRole("button", { name: "Off days" }).click();
    // Styled date picker: open, go to next month, pick the 15th
    await page.getByLabel("Date", { exact: true }).click();
    const picker = page.getByRole("dialog");
    await picker.getByRole("button", { name: "Next month" }).click();
    await picker.locator("button[data-date$='-15']").click();
    await expect(picker).toBeHidden();
    await page.getByLabel("Reason (shown to customers)").fill("Test holiday");
    await page.getByRole("button", { name: "Block date" }).click();
    await expect(page.getByText("Test holiday")).toBeVisible();

    const place = await db.place.findFirstOrThrow({ where: { name }, include: { schedules: true, blockedDates: true } });
    expect(place).toMatchObject({ category: "Fitness", pricePaise: 35000, slotMinutes: 45 });
    expect(place.schedules.find((s) => s.weekday === 0)?.isOff).toBe(false);
    expect(place.blockedDates[0].reason).toBe("Test holiday");
    expect(place.blockedDates[0].date).toMatch(/^\d{4}-\d{2}-15$/);
  });

  test("place form rejects an unsafe image URL", async ({ page }) => {
    await page.goto("/dashboard/places/new");
    await page.getByLabel("Name").fill("Bad image");
    await page.getByLabel("Description").fill("Trying a javascript: image URL");
    await page.getByLabel("Image URL (optional)").fill("javascript:alert(document.cookie)");
    await page.getByRole("button", { name: "Create place" }).click();
    await expect(page.getByText(/https:\/\/ link/)).toBeVisible();
  });

  test("bookings: dropdown filters, search and date range", async ({ page }) => {
    await page.goto("/dashboard/bookings");
    await settle(page);
    await page.getByRole("button", { name: /^Status:/ }).click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await page.getByRole("option", { name: /Cancelled/i }).click();
    await expect(page).toHaveURL(/status=CANCELLED/);
    await expect(page.locator("tbody tr").first()).toContainText("Cancelled");
    await settle(page); // let the filter navigation finish before opening the next dropdown

    // keyboard navigation in the dropdown
    await page.getByRole("button", { name: /^Place:/ }).focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("listbox")).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/place=/);

    await page.getByRole("button", { name: "Clear filters" }).click();
    await page.getByLabel("Search").fill("BK-DEMO0001");
    await expect(page).toHaveURL(/q=BK-DEMO0001/);
    await expect(page.locator("tbody tr")).toHaveCount(1);

    // date pickers sit on their own row, aligned right, and work
    const search = await page.getByLabel("Search").boundingBox();
    const fromBtn = page.getByRole("button", { name: /^From date/ });
    const from = await fromBtn.boundingBox();
    expect(from!.y).toBeGreaterThan(search!.y + search!.height - 1);
    await fromBtn.click();
    await page.getByRole("dialog").getByRole("button", { name: "Today" }).click();
    await expect(page).toHaveURL(/from=\d{4}-\d{2}-\d{2}/);

    // table never scrolls sideways
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("tickets, payments, customers and messages pages show data", async ({ page }) => {
    await page.goto("/dashboard/tickets");
    await expect(page.getByRole("button", { name: "Approve" }).first()).toBeVisible();
    await page.getByRole("link", { name: "Resolved" }).click();
    await expect(page.getByText(/Approved|Rejected/).first()).toBeVisible();
    await page.goto("/dashboard/payments");
    await expect(page.getByText("Gross collected").first()).toBeVisible();
    await expect(page.locator("tbody tr").first()).toBeVisible();
    await page.goto("/dashboard/customers");
    // .first(): the mouse may rest over a truncated email, whose tooltip repeats the text
    await expect(page.getByText("customer@demo.local").first()).toBeVisible();
    await page.goto("/dashboard/messages");
    await page.getByRole("button", { name: /Parking at Green Turf/ }).click();
    await expect(page.getByText(/parking available near the turf/)).toBeVisible();
  });

  test("dashboard pages show a matching skeleton while loading; unknown place ids answer 404", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForLoadState("networkidle");
    await page.route(/[?&]_rsc=/, async (r) => { await new Promise((res) => setTimeout(res, 2500)); await r.continue(); });
    await page.getByRole("link", { name: /^Bookings/ }).first().click();
    await expect(page.getByRole("status", { name: /Loading bookings/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Bookings", level: 1 })).toBeVisible({ timeout: 15_000 });
    await page.unrouteAll({ behavior: "ignoreErrors" });
    expect((await page.goto("/dashboard/places/not-a-real-id"))?.status()).toBe(404);
  });
});
````

### `tests/e2e/public.spec.ts`

````ts
import { expect, test } from "@playwright/test";
import { settle, dateAhead } from "./helpers";

test.describe("public site", () => {
  const pages: [string, RegExp][] = [
    ["/", /Book your next appointment/i],
    ["/places", /Find a place/i],
    ["/about", /We make booking/i],
    ["/faq", /We.ve got answers/i],
    ["/contact", /hear from you/i],
    ["/legal/terms", /Terms & Conditions/i],
    ["/legal/privacy", /Privacy Policy/i],
    ["/legal/refund", /Refund & Cancellation/i],
    ["/login", /Welcome back/i],
    ["/register", /Create your account/i],
    ["/forgot-password", /Forgot password/i],
  ];
  for (const [path, heading] of pages) {
    test(`${path} renders`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 }).first()).toContainText(heading);
      expect(errors).toEqual([]);
    });
  }

  test("unknown pages show the 404 page", async ({ page }) => {
    const res = await page.goto("/does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(page.getByText("This page wandered off")).toBeVisible();
  });

  test("navbar links navigate and highlight", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation").getByRole("link", { name: "FAQ" }).click();
    await expect(page).toHaveURL(/\/faq$/);
    await page.getByRole("navigation").getByRole("link", { name: "Book", exact: true }).click();
    await expect(page).toHaveURL(/\/places$/);
  });

  test("theme toggle switches between light and dark and remembers it", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.goto("/");
    const html = page.locator("html");
    await expect(html).not.toHaveClass(/dark/);
    await page.getByRole("button", { name: /switch to dark mode/i }).click();
    await expect(html).toHaveClass(/dark/);
    await page.reload();
    await expect(html).toHaveClass(/dark/);
    await page.getByRole("button", { name: /switch to light mode/i }).click();
    await expect(html).not.toHaveClass(/dark/);
  });

  test("places: search and category filter", async ({ page }) => {
    await page.goto("/places");
    await settle(page);
    await expect(page.getByRole("heading", { name: /Green Turf Arena/ })).toBeVisible();
    await page.getByPlaceholder("Search places…").fill("podcast");
    await expect(page.getByRole("heading", { name: "Echo Podcast Studio" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Green Turf Arena/ })).toBeHidden();
    await page.getByPlaceholder("Search places…").fill("");
    await page.getByRole("button", { name: "Fitness" }).click();
    await expect(page.getByRole("heading", { name: "PowerFit Morning Yoga" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Echo Podcast Studio" })).toBeHidden();
    await page.getByPlaceholder("Search places…").fill("zzzz-nothing");
    await expect(page.getByText("No places found")).toBeVisible();
  });

  test("inactive places are hidden from customers", async ({ page }) => {
    await page.goto("/places");
    await expect(page.getByText(/Smile Dental/)).toHaveCount(0);
    expect((await page.goto("/places/smile-dental-checkup"))?.status()).toBe(404);
  });

  test("place page shows hours, closures and the slot picker", async ({ page }) => {
    await page.goto("/places/green-turf-arena");
    await expect(page.getByRole("heading", { name: /Green Turf Arena/ })).toBeVisible();
    await expect(page.getByText("Opening hours")).toBeVisible();
    await expect(page.getByText("Upcoming closures")).toBeVisible();
    await page.locator("button[data-date]:not([disabled])").nth(1).click();
    await expect(page.locator("button[data-slot]").first()).toBeVisible();
  });

  test("selecting slots without logging in sends you to login and back", async ({ page }) => {
    await page.route("https://checkout.razorpay.com/**", (r) => r.fulfill({ contentType: "application/javascript", body: "" }));
    await page.goto(`/places/green-turf-arena?date=${dateAhead(2)}`);
    await page.locator("button[data-slot]:not([disabled])").first().click();
    await page.getByRole("button", { name: /^Pay ₹/ }).click();
    await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fplaces%2Fgreen-turf-arena/);
  });

  test("the payment library loads only after a slot is picked (keeps the place page fast)", async ({ page }) => {
    const razorpay: string[] = [];
    await page.route("https://checkout.razorpay.com/**", (r) => {
      razorpay.push(r.request().url());
      return r.fulfill({ contentType: "application/javascript", body: "" });
    });
    await page.goto(`/places/green-turf-arena?date=${dateAhead(2)}`);
    await page.waitForLoadState("networkidle");
    expect(razorpay).toEqual([]);
    await page.locator("button[data-slot]:not([disabled])").first().click();
    await expect.poll(() => razorpay.length).toBe(1);
  });

  test("page headings are visible before JavaScript runs (no hidden hero)", async ({ browser, request }) => {
    // Static pages render completely without JavaScript (CSS-only entrance animations end fully visible).
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    for (const path of ["/about", "/faq", "/contact", "/login"]) {
      await page.goto(path);
      const h1 = page.getByRole("heading", { level: 1 }).first();
      await expect(h1).toBeVisible();
      await expect.poll(() => h1.evaluate((el) => {
        for (let n: Element | null = el; n; n = n.parentElement) if (Number(getComputedStyle(n).opacity) < 1) return false;
        return true;
      })).toBe(true);
    }
    await context.close();
    // Data pages stream a skeleton first and swap in the content with a tiny inline script;
    // the real heading is always in the HTML (for crawlers and link previews).
    for (const [path, text] of [["/", "Book your next appointment"], ["/places", "Find a place"], ["/places/green-turf-arena", "Green Turf Arena"]]) {
      const html = await (await request.get(path)).text();
      expect(html).toMatch(new RegExp(`<h1[^>]*>[\\s\\S]*?${text}`));
    }
  });

  test("a loading skeleton shows while a page is on its way", async ({ page }) => {
    await page.goto("/about");
    await page.waitForLoadState("networkidle"); // links in view are prefetched (with their skeleton)
    // Hold the page data so the skeleton stays on screen.
    await page.route(/[?&]_rsc=/, async (r) => { await new Promise((res) => setTimeout(res, 2500)); await r.continue(); });
    await page.getByRole("navigation").getByRole("link", { name: "Book", exact: true }).click();
    await expect(page.getByRole("status", { name: /Loading places/ })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/book it/i, { timeout: 15_000 });
    await expect(page.getByRole("status", { name: /Loading places/ })).toHaveCount(0);
  });

  test("missing and inactive places still answer 404 (checked before the skeleton streams)", async ({ page }) => {
    expect((await page.goto("/places/not-a-real-place"))?.status()).toBe(404);
    expect((await page.goto("/places/smile-dental-check-up"))?.status()).toBe(404);
  });

  test("back and scroll-to-top buttons", async ({ page }) => {
    await page.goto("/");
    await page.goto("/faq");
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/legal/terms");
    await page.mouse.wheel(0, 3000);
    const toTop = page.getByRole("button", { name: "Scroll to top" });
    await expect(toTop).toBeVisible();
    await toTop.click();
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeLessThan(50);
  });

  test("contact form sends a message", async ({ page }) => {
    await page.goto("/contact");
    await page.getByLabel("Name").fill("E2E Visitor");
    await page.getByLabel("Email").fill("visitor@e2e.test");
    await page.getByLabel("Subject").fill("Question about turf");
    await page.getByLabel("Message").fill("Do you rent out football boots?");
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText("Message sent!")).toBeVisible();
  });

  test("performance budget: key pages load quickly", async ({ page }) => {
    for (const path of ["/", "/places", "/places/green-turf-arena"]) {
      await page.goto(path, { waitUntil: "load" });
      const ms = await page.evaluate(() => {
        const n = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
        return n.loadEventEnd - n.startTime;
      });
      expect(ms, `${path} load time`).toBeLessThan(4000);
    }
  });
});
````

### `tests/e2e/responsive.spec.ts`

````ts
import { expect, test } from "@playwright/test";
import { dateAhead, db, expectNoHorizontalScroll, settle, STATE } from "./helpers";

/*
 * Runs in every device project of playwright.config.ts (small phone 320px, Pixel 7, landscape phone, iPad):
 * no page may scroll sideways or have content cut off at the screen edge.
 */
const PUBLIC = ["/", "/places", "/places/green-turf-arena", "/about", "/faq", "/contact", "/login", "/register", "/forgot-password", "/legal/terms", "/legal/refund"];
const CUSTOMER = ["/account/bookings", "/account/profile"];
const OWNER = ["/dashboard", "/dashboard/places", "/dashboard/places/new", "/dashboard/bookings", "/dashboard/tickets", "/dashboard/payments", "/dashboard/customers", "/dashboard/messages"];

test.use({ reducedMotion: "reduce" });

test.describe("public pages fit the screen", () => {
  for (const path of PUBLIC) {
    test(`${path}`, async ({ page }) => {
      await page.goto(path);
      await settle(page);
      await expectNoHorizontalScroll(page);
    });
  }

  test("mobile menu opens and navigates", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: "Toggle menu" });
    test.skip(!(await toggle.isVisible()), "desktop navigation is shown at this width");
    await toggle.click();
    await page.getByRole("link", { name: "Contact" }).last().click();
    await expect(page).toHaveURL(/\/contact$/);
  });
});

test.describe("customer pages fit the screen", () => {
  test.use({ storageState: STATE.customer });
  for (const path of CUSTOMER) {
    test(`${path}`, async ({ page }) => {
      await page.goto(path);
      await settle(page);
      await expectNoHorizontalScroll(page);
    });
  }

  test("booking detail fits, and its cancel dialog covers the whole screen", async ({ page }) => {
    const b = await db.booking.findFirstOrThrow({ where: { customer: { email: "customer@demo.local" }, status: "CONFIRMED", startAt: { gt: new Date(Date.now() + 86_400_000) } } });
    await page.goto(`/account/bookings/${b.id}`);
    await settle(page);
    await expectNoHorizontalScroll(page);
    await page.getByRole("button", { name: "Request cancellation" }).click();
    const box = await page.getByRole("dialog").boundingBox();
    const vp = page.viewportSize()!;
    expect(box && box.x >= 0 && box.x + box.width <= vp.width + 1 && box.y >= 0).toBe(true);
  });

  test("on phones the scroll-to-top button never covers the Pay button", async ({ page }) => {
    await page.goto(`/places/focus-meeting-room?date=${dateAhead(3, true)}`);
    await settle(page);
    await page.locator("button[data-slot]:not([disabled])").first().click();
    await page.mouse.wheel(0, 1200);
    await page.waitForTimeout(600);
    const pay = page.getByRole("button", { name: /^Pay ₹/ }).last();
    const top = page.getByRole("button", { name: "Scroll to top" });
    test.skip(!(await top.isVisible()), "no scroll-to-top button at this size");
    const [a, b] = [await pay.boundingBox(), await top.boundingBox()];
    const overlap = a && b && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    expect(overlap).toBeFalsy();
  });
});

test.describe("owner pages fit the screen", () => {
  test.use({ storageState: STATE.owner });
  for (const path of OWNER) {
    test(`${path}`, async ({ page }) => {
      await page.goto(path);
      await settle(page);
      await expectNoHorizontalScroll(page);
    });
  }

  test("place editor tabs fit (incl. weekly hours)", async ({ page }) => {
    const p = await db.place.findFirstOrThrow({ where: { isActive: true } });
    for (const tab of ["", "?tab=hours", "?tab=off"]) {
      await page.goto(`/dashboard/places/${p.id}${tab}`);
      await settle(page);
      await expectNoHorizontalScroll(page);
    }
  });

  test("dialogs sit above the sticky dashboard header", async ({ page }) => {
    await page.goto("/dashboard/tickets");
    await settle(page);
    await page.getByRole("button", { name: "Approve" }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    // The dialog's title must be the topmost element at its position (not hidden under the header).
    const covered = await dialog.evaluate((d) => {
      const h = d.querySelector("h3")!.getBoundingClientRect();
      const top = document.elementFromPoint(h.left + 4, h.top + h.height / 2);
      return !d.contains(top);
    });
    expect(covered).toBe(false);
  });
});
````

### `tests/e2e/security.spec.ts`

````ts
import { expect, test } from "@playwright/test";
import { db, STATE } from "./helpers";

test.describe("security", () => {
  test("security headers are set on pages and APIs", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["content-security-policy"]).toContain("object-src 'none'");
    expect(h["content-security-policy"]).not.toContain("unsafe-eval");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["strict-transport-security"]).toContain("max-age=");
    expect(h["x-powered-by"]).toBeUndefined();
    const api = await request.get("/api/places/x/slots?date=2030-01-01");
    expect(api.headers()["cache-control"]).toContain("no-store");
  });

  test("session cookie is HttpOnly and SameSite", async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: STATE.customer });
    const cookie = (await ctx.cookies()).find((c) => c.name.includes("session-token"));
    expect(cookie?.httpOnly).toBe(true);
    expect(cookie?.sameSite).toBe("Lax");
    await ctx.close();
  });

  test("cross-site POSTs to the API are blocked (CSRF)", async ({ request }) => {
    const res = await request.post("/api/contact", {
      headers: { origin: "https://evil.example" },
      data: { name: "Evil", email: "e@evil.example", subject: "spam spam", message: "cross-site request" },
    });
    expect(res.status()).toBe(403);
  });

  test("protected APIs reject anonymous callers", async ({ request }) => {
    const h = { origin: "http://localhost:3200" };
    expect((await request.post("/api/bookings", { headers: h, data: { placeId: "x", startAts: ["y"] } })).status()).toBe(401);
    expect((await request.post("/api/owner/places", { headers: h, data: {} })).status()).toBe(401);
    expect((await request.patch("/api/profile", { headers: h, data: { name: "x" } })).status()).toBe(401);
  });

  test.describe("as a customer", () => {
    test.use({ storageState: STATE.customer });
    test("owner APIs return 403", async ({ page }) => {
      await page.goto("/");
      const status = await page.evaluate(async () => (await fetch("/api/owner/places", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })).status);
      expect(status).toBe(403);
    });
  });

  test("user-supplied HTML is shown as text, never executed (stored XSS)", async ({ page, browser }) => {
    const payload = `<img src=x onerror="window.__xss=1">Hello`;
    await page.goto("/contact");
    await page.getByLabel("Name").fill("Xss Tester");
    await page.getByLabel("Email").fill("xss@e2e.test");
    await page.getByLabel("Subject").fill(payload);
    await page.getByLabel("Message").fill(`<script>window.__xss=1</script> message body`);
    await page.getByRole("button", { name: "Send message" }).click();
    await expect(page.getByText("Message sent!")).toBeVisible();

    const owner = await browser.newContext({ storageState: STATE.owner });
    const op = await owner.newPage();
    await op.goto("/dashboard/messages");
    await op.getByRole("button", { name: /onerror/ }).click();
    await expect(op.getByText("<script>window.__xss=1</script> message body")).toBeVisible();
    expect(await op.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
    await owner.close();
  });

  test("login is rate-limited after repeated failures", async ({ page }) => {
    const email = `brute${Date.now()}@e2e.test`;
    let blocked = false;
    for (let i = 0; i < 10 && !blocked; i++) {
      await page.goto("/login");
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password", { exact: true }).fill(`Guess${i}pass`);
      await page.getByRole("button", { name: "Log in" }).click();
      const toast = page.locator("[data-sonner-toast]").filter({ hasText: /Too many login attempts|Invalid email or password/ }).last();
      await expect(toast).toBeVisible();
      blocked = /Too many/.test((await toast.textContent()) ?? "");
    }
    expect(blocked).toBe(true);
  });

  test("reset-password rejects forged tokens", async ({ request }) => {
    const res = await request.post("/api/reset-password", { headers: { origin: "http://localhost:3200" }, data: { token: "a".repeat(64), password: "N3wpassword" } });
    expect(res.status()).toBe(400);
  });

  test("passwords are never stored in plain text", async () => {
    const users = await db.user.findMany({ select: { passwordHash: true } });
    for (const u of users) if (u.passwordHash) expect(u.passwordHash).toMatch(/^\$2[aby]\$/);
  });
});
````

