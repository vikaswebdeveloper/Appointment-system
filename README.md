# Slotly - appointment booking system

Next.js 15 + Prisma (SQLite) + NextAuth + Razorpay. Specification: `FEATURE_PROMPT.md` and `DESIGN_PROMPT (1).md`.

## Setup (Windows, PowerShell)

```powershell
npm install
Copy-Item .env.example .env      # then fill NEXTAUTH_SECRET, OWNER_EMAIL, OWNER_PASSWORD, Razorpay keys
npx prisma migrate deploy
npm run db:seed                  # creates the owner account
npm run db:seed:demo             # optional demo data (customer@demo.local / Demo@1234)
npm run dev                      # http://localhost:3000
```

Stop the dev server before running Prisma commands (Windows locks the query engine DLL).

## Scripts

`npm run typecheck`, `npm run lint`, `npm test` (unit + integration), `npm run test:e2e` (Playwright in Chrome), `npm run test:all`.
