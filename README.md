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
3. **Supabase → SQL Editor:** run `supabase/migrations/0001_init.sql`, then `0002_hardening.sql`, then `0003_admin.sql`, then `0004_rate_limit.sql`, then `0005_app_versions.sql`, in that order.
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

## Membership card and ledger
- The card is one SVG design (front and back, 85.6 x 54 mm like a CNIC). The same drawing is shown on screen and exported as PNG (2022 x 1276) and as an
  A4 print sheet PDF. The QR code opens the verify page.
- **Who gets a card:** members whose status is Active or Expired (Expired is printed on the card). New (Under process) and Banned members do not.
- **Remarks:** the member page has a "Remarks" box. Whatever is written there is printed on the card, so do not write private notes in it.
- **Signature:** upload it in Admin → Site settings → Authorized signature.
- **Donation ledger:** an A4 PDF statement (paginated, amount in words with lakh / crore). Available to the member after verifying, and to staff on the member page.
- The member's photo is read from the private bucket on the server and sent to the browser only for that member or for staff.
- **Rate limit:** verify, case tracking, registration and help requests are limited per CNIC and per IP address (`0004_rate_limit.sql`), so nobody can
  guess dates of birth to open someone else's card.

## Android app (Capacitor)
The app is a thin shell that opens the live website (`capacitor.config.ts`, address from `CAP_SERVER_URL`). Because of that,
**every website update reaches the app immediately** and a new APK is only needed to change the app itself (icon, name, Android settings).
It shows `android-www/offline.html` when the phone has no internet. Google may refuse a Play Store listing for a pure website shell,
so the APK is meant to be downloaded from this website (Play Store would need native features first).

**One-time: create the signing key** (on any computer with Java; keep the file and passwords safe, in two places).
If this key is lost, nobody can update the app; everyone would have to uninstall and reinstall.
```bash
keytool -genkeypair -v -keystore rhs.jks -alias rhs -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 rhs.jks      # on Windows PowerShell: [Convert]::ToBase64String([IO.File]::ReadAllBytes("rhs.jks"))
```
GitHub → Settings → Secrets and variables → Actions → add four secrets:
`ANDROID_KEYSTORE_BASE64` (the long text), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (rhs), `ANDROID_KEY_PASSWORD`.

**Every release:** GitHub → Actions → **Android build** → Run workflow (version name like 1.0.1). It builds a signed APK and AAB (about 5-10 minutes).
Open the finished run, download the artifact, then in the admin: **Android app → Publish a new version**, with the same version name and
**version code** shown in the run summary, and the APK file. The website's footer button, the home page band and the `/app` page switch to it at once.
The version code must always be higher than the last release.

## Status
Done: public site, English/Urdu, mobile friendly, admin with roles (members, donations, cashbook, rules, help, messages, banks, site settings, content editors with R2 uploads,
Android app releases), membership card (PNG/PDF), donation ledger (PDF), rate limiting, Android app project and build workflow.
