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

## Deploy (Vercel + Supabase)
1. **GitHub:** the files of this folder must sit at the **root** of the repository (`package.json` next to `app/`), not inside an extra folder.
   If you used an extra folder, set Vercel → Project → Settings → General → **Root Directory** to that folder.
2. **Vercel:** Framework Preset must be **Next.js** (`vercel.json` forces it). Clear any *Output Directory* override. An old static-site project that is
   still on "Other" serves only `public/` and answers `404 NOT_FOUND` for every page.
3. **Supabase → SQL Editor:** run `supabase/migrations/0001_init.sql`, then `0002_hardening.sql`, then `0003_admin.sql`, in that order.
4. **Supabase → Authentication → Sign In / Providers:** turn **off** "Allow new users to sign up". Create each staff user yourself (Authentication → Users → Add user).
   A new account has *no role* and sees nothing until you give it one:
   ```sql
   update public.profiles set role = 'super_admin' where id = '<user id>';   -- or finance / editor / viewer
   ```
5. **Vercel → Environment Variables:** copy every name from `.env.example` (at least the three Supabase keys). Redeploy after adding them.
6. Open `/admin` and sign in.

Roles: **super_admin** everything · **finance** members, donations, rules, help requests, banks · **editor** site content, messages · **viewer** read-only.

## Tests
```bash
npm test            # formatters, date rules, Zod schemas, image sniffing
```
`supabase/tests/rls_check.sql` is a script that checks numbering, the one-open-case rule and who can read/write what.
It was run against a local PostgreSQL 16 with stand-ins for Supabase's roles.

## Cloudflare R2 (two buckets)
1. **Private bucket** (`R2_BUCKET`): member photos. Never made public. Admins see a photo through a 5-minute signed link.
2. **Public bucket** (`R2_PUBLIC_BUCKET`, `R2_PUBLIC_URL`): website photos and videos uploaded from the admin. Give it a public domain
   (e.g. `media.yourdomain.org`) and set `NEXT_PUBLIC_MEDIA_HOST` to that host name so Next.js may show the photos.
3. **CORS on the public bucket** (R2 → bucket → Settings → CORS), so the admin page can upload straight from the browser:
   ```json
   [{ "AllowedOrigins": ["https://YOUR-SITE"], "AllowedMethods": ["PUT"], "AllowedHeaders": ["content-type", "content-length"], "MaxAgeSeconds": 3600 }]
   ```
4. Create an R2 API token with *Object Read & Write* on both buckets and put it in `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY`.

Uploads: only JPG, PNG, WebP (up to 10 MB) and MP4/WebM (up to 60 MB). SVG and HTML are refused on purpose. The server picks the file name and locks the
file type in the upload link.

## Status
Done: public site (home, donate, contact, team, news, stories, work, privacy, terms, members, help), English/Urdu (RTL), mobile friendly.
Admin (`/admin`, mobile friendly): sign-in with roles, dashboard, members (review, photo, status), donations (atomic: donation + validity + cashbook),
donation rules, help requests, messages, bank accounts, site settings. Every change is written to an audit log.
Content editing from the admin: Home page, News, Stories, Team, Our work (photos and videos upload straight to R2).
Next: member card + ledger PDF, cashbook screen, APK build (Capacitor).
