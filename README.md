# Rising Hope Society website

Next.js 16 · React 19 · TypeScript 7 · Tailwind CSS 4 · Supabase (PostgreSQL) · Zod · Cloudflare R2 · Vercel · Capacitor

## Run locally
```bash
npm install
cp .env.example .env.local   # fill in later; the site runs with built-in defaults without Supabase
npm run dev
```
Open http://localhost:3000 (it redirects to /en or /ur).

## How editing works
All page text lives in the `site_content` table (`key` + `data` jsonb), every text in English and Urdu.
`lib/content.ts` holds the defaults. When a row exists in Supabase it replaces the default.
Saving from the admin panel calls `revalidateTag("content:<key>")`, so the public page updates right away
while visitors are still served from cache (this is what keeps 10,000+ visitors/day cheap and fast).

## Set up the database
Supabase dashboard → SQL Editor → run `supabase/migrations/0001_init.sql`.
Then create your first user (Authentication → Users) and run:
```sql
update public.profiles set role = 'super_admin' where id = '<that user id>';
```

## Tests
```bash
npm test            # formatters, date rules, Zod schemas, image sniffing
```
`supabase/tests/rls_check.sql` is a script that checks numbering, the one-open-case rule and who can read/write what.
It was run against a local PostgreSQL 16 with stand-ins for Supabase's roles.

## Photos (Cloudflare R2)
Member photos are stored in a **private** R2 bucket (`R2_*` variables in `.env.example`). The database keeps only the object key.
Admins see a photo through a 5-minute signed link (`lib/r2.ts: signedUrl`). Public pages never show photos.

## Status
Done: design system, logo, English/Urdu (RTL), home, donate, contact, team, news, stories, work, privacy, terms,
members (registration with photo, verify by CNIC + date of birth), help (request + case tracking), schema + RLS (migrations 0001, 0002).
Next: admin panel, member card + ledger PDF, R2 uploads from admin, APK download + Capacitor.
