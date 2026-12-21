# Rising Hope Society website

Next.js 16 · React 19 · TypeScript 7 · Tailwind CSS 4 · Supabase (PostgreSQL) · Zod · Cloudinary · Vercel · Capacitor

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
3. **Supabase → SQL Editor:** run `supabase/migrations/0001_init.sql`, then `0002_hardening.sql`, then `0003_admin.sql`, then `0004_rate_limit.sql`, then `0005_app_versions.sql`, then `0006_cloudinary_note.sql`, then `0007_contact_upgrade.sql`, then `0008_old_site_pages.sql`, in that order.
4. **Supabase → Authentication → Sign In / Providers:** turn **off** "Allow new users to sign up". Create each staff user yourself (Authentication → Users → Add user).
   A new account has *no role* and sees nothing until you give it one:
   ```sql
   update public.profiles set role = 'super_admin' where id = '<user id>';   -- or finance / editor / viewer
   ```
5. **Vercel → Environment Variables:** copy every name from `.env.example` (at least the three Supabase keys). Redeploy after adding them.
6. Open `/admin` and sign in.

Roles: **super_admin** everything · **finance** members, donations, rules, help requests, banks · **editor** site content, messages · **viewer** read-only.

## First sign-in and System check
1. Supabase → Authentication → Users → **Add user** (your email and a strong password, tick auto-confirm).
2. Supabase → SQL Editor, give that user the top role (replace the email):
   ```sql
   insert into public.profiles (id, role)
   select id, 'super_admin' from auth.users where email = 'you@example.com'
   on conflict (id) do update set role = 'super_admin';
   ```
3. Open `/admin`, sign in, then open **System check** in the menu. It lists every Vercel variable (by name, never the value), every table and function
   the migrations should have created, and runs a real Cloudinary test. Fix the items marked ✕ from the top down.
4. If a public form shows "Something went wrong on our side", open Vercel → your project → **Logs** and search for `[rhs]`. The line says exactly which step failed.

## Tests
```bash
npm test            # formatters, date rules, Zod schemas, image sniffing
```
`supabase/tests/rls_check.sql` is a script that checks numbering, the one-open-case rule and who can read/write what.
It was run against a local PostgreSQL 16 with stand-ins for Supabase's roles.

## Files on Cloudinary
Everything uploaded lives on [Cloudinary](https://cloudinary.com): website photos and videos, the authorized signature, the Android app file, and member photos.
1. Create a free Cloudinary account. In the dashboard open **Settings → API Keys** and copy the *cloud name*, *API key* and *API secret*.
2. Put them in Vercel → Environment Variables as `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, then redeploy.
3. Nothing else to set up: no buckets, no CORS.

How it is used:
- **Photos and videos** go from the admin's browser straight to Cloudinary with a one-time signature made by our server (the secret never reaches the browser).
  Cloudinary itself only accepts JPG/PNG/WebP and MP4/WebM, so SVG and HTML files are refused. Pictures are shown through `f_auto,q_auto`, so phones download small WebP/AVIF files.
- **Member photos** are stored as *private* ("authenticated") files. Only our server can build a working link, and it never hands that link to a browser:
  staff see a photo through `/admin/api/photo/<member>` after the login check, and the card embeds it on the server.
- **Free plan limits** (check your plan): 10 MB per photo or file, 100 MB per video. The Android app file is only a few MB.
- If Cloudinary refuses to deliver the APK (some accounts block "ZIP" style downloads): Settings → Security → turn on delivery of PDF and ZIP files, or host the APK on GitHub Releases and paste its link in Admin → Android app (super admin only).


## Membership card and ledger
- The card is one SVG design (front and back, 85.6 x 54 mm like a CNIC). The same drawing is shown on screen and exported as PNG (2022 x 1276) and as an
  A4 print sheet PDF. The QR code opens the verify page.
- **Who gets a card:** members whose status is Active or Expired (Expired is printed on the card). New (Under process) and Banned members do not.
- **Remarks:** the member page has a "Remarks" box. Whatever is written there is printed on the card, so do not write private notes in it.
- **Signature:** upload it in Admin → Site settings → Authorized signature.
- **Donation ledger:** an A4 PDF statement (paginated, amount in words with lakh / crore). Available to the member after verifying, and to staff on the member page.
- The member's photo is read from Cloudinary on the server and sent to the browser only for that member or for staff.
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
Done: public site, English/Urdu, mobile friendly, admin with roles (members, donations, cashbook, rules, help, messages, banks, site settings, content editors with Cloudinary uploads,
Android app releases), membership card (PNG/PDF), donation ledger (PDF), rate limiting, Android app project and build workflow.


## Staff users and tasks (v7)

Admin menu: **Users** (Create user · User list), **Verifications**, Members, **Charity entry & cash book**, **Charity help** (Case assigned · Charity help maintain), Messages, Setup (banks moved here).

- Run `supabase/migrations/0009_staff_users.sql` once (adds `profiles.phone`, `profiles.is_active`, `grant_requests.assigned_user`).
- Create user / User list / edit need `SUPABASE_SERVICE_ROLE_KEY` on the server. Only a super admin can use them. A super admin cannot remove their own role or switch themselves off, and the last active super admin is protected.
- Switching an account off bans the login and removes all access.
- A charity case can be assigned to a staff member (their name and phone are shown to the applicant) or to any typed name. **Task assigned** lists the open cases per person; everyone except a super admin sees only their own.

## Who sees what (v9)

- **Super admin** sees and does everything.
- **Every other user** (Finance, Editor, Staff member) sees only the Dashboard and **My tasks**: the charity cases assigned to them. On their own case they can verify it (approve or reject with comments), save progress, add the daily costs (these also go to the cash book) and complete it. They cannot open any other page or case.
- Assigning a case, reopening it and putting it on the website (On air) stay with the super admin.
- Run migration `0011_assignee_costs.sql` so an assigned user can add case costs.
- The PDF report on the Our Work page now includes the project photos (cover first, up to six).

## Giving staff their parts of the office (v11)

- **Users → Create user / Edit**: tick the parts a staff member works in: Members, Charity entry, Cash book, Charity help, Messages, Setup. They see only those in their menu (and can open only those pages), plus the Dashboard and **My tasks** (cases assigned to them).
- Users and "Correct member details" stay with the super admin. A super admin always has every part.
- "Charity help" means all cases (assign, approve or reject, costs, put on the website). Without it, a person still works on the cases assigned to them.
- Run migration `0012_staff_modules.sql`. It also lets the database treat the ticked parts as the access that part needs.

## One person, one job (v12)

- **Users**: each staff member gets one part (Members, Charity entry, Cash book, Charity help, Messages, Setup) or only their assigned cases.
- **Members staff** can look and manage status, but a correction to a member's data is sent as a request. The super admin approves it (the change is applied) or rejects it: *Members → Correction requests*.
- **Charity help** has a history on every case (who did what, when). The super admin's Dashboard shows "Case activity" and "Needs your attention".
- **Charity entry**: the list opens on a button or a search. After saving a member's donation, the thank-you page offers WhatsApp, email and a letter (PDF).
- **Cash book** opens only when a month is chosen. **Members list** is a list with a small photo.
- Run migration `0013_approvals_and_activity.sql`.

## Our Team card (v13)
Run `supabase/migrations/0014_team_contacts.sql` once. Then in Admin → Content → Team each member can have Phone, WhatsApp, Email, Facebook/Instagram/YouTube links, "With RHS since" year, Area, Qualification and "What this person looks after". The public card shows the photo in an arch with round contact buttons on its lower edge; the other details are listed underneath. Empty fields are simply not shown. Until the migration is run the page still works with the old basic fields.

## Verifications (v14)
"Task assigned" / "My tasks" are replaced by one menu, **Verifications**, with tabs **All · Pending · Verified**.
- A case is given to a member who lives near the applicant. The member opens it, sees the applicant (name, CNIC, mobile, address), visits, and sends **one report**: deserving or not deserving, with comments. After that the member has nothing more to do on the case.
- The member cannot add costs, save progress or close a case, and cannot open the full case page.
- The report does not move the case. The super admin sees it on the case (filled into the verification form), adds the approved amount and decides.
- The super admin (and anyone with the Charity help part) sees every case in Verifications; everyone else sees only the cases given to them.
- No new migration for this version (Team contacts still need 0014).

## Users page and click feedback (v15)
- **Users** is one menu item with no drop-down. The page has the **Add user** form on top and the **User list** below, each person with **View · Edit · Delete**. Delete is refused while the person still has open cases and is replaced by "switch off" when old work points to the account.
- Every link tapped in the staff panel (dashboard tiles, tabs, lists) shows a moving bar at the top at once, so a slow page no longer looks stuck. The staff lookup is also cached per request and its queries run together, so pages open faster.

## Charity help as one menu (v16)
**Charity help** is one menu item without a drop-down. It opens a list with seven tabs: All · New · Assigned · Approved · Rejected · Under process · Completed / Closed, and a search box (case number, name, CNIC, mobile) that keeps the chosen tab. "Approved" means every case the verification approved, including ones already under process or finished. The old "Case assigned" page now opens the New tab.

## Cash book with vouchers (v17)
Run `supabase/migrations/0015_vouchers.sql` once (after 0008-0014).

**Cash book menu** (a group): Cash book · Charity Fund Received · Charity Fund Issue · Charity Transfer · Admin expenses.
- **Charity Fund Received**: the donation page. Each donation now issues a **receipt voucher (RV-)**.
- **Charity Fund Issue**: choose an approved case that is under process, write what the money is for, the amount and the account. A **payment voucher (PV-)** is issued, the cash book gets a credit and the case cost ledger a debit.
- **Charity Transfer**: move money between your own accounts (cash in hand, bank, wallet). A **transfer voucher (TV-)** posts one row out of each account. Transfers are not counted as money in or out. A new account starts at zero; fill it with a transfer.
- **Admin expenses**: expense heads (Transportation, Stationery Expenses and more, you can add your own) and expense vouchers paid from the cash book. Open the ledger by month and head, with a by-head summary.
- Every voucher has a page with a printable A4 PDF (signature, stamp, amount in words).
- **A saved voucher is locked.** Staff with the Cash book part send a change or cancel request with a reason; only the super admin changes or cancels (also with a reason). Nothing is erased: a change keeps the old values in the voucher history, a cancel adds opposite cash book entries (and a refund line on the case ledger). Receipts are corrected from the donation record.
- A payment cannot take an account below zero.
- Cash book page: account balances, an account filter, links from each line to its voucher, and "Voucher requests" for the super admin.
- Costs added on a case page also get a voucher number now.

## Voucher screens (v18)
Run `supabase/migrations/0016_voucher_lines.sql` after 0015.
- **Debit Voucher** (`/admin/cashbook/issue`): voucher no, date, account + balance, party, grid of lines (case or expense head, narration, amount, "Add line"), Urdu narration, currency-notes counter, Save / Clear / Print last / Close. One voucher can carry many lines.
- **Credit Voucher** (`/admin/donations`): same layout for receipts (donations).
- **Journal Voucher** (`/admin/cashbook/transfer`): account to account.
- "Open voucher" box on top opens any voucher by number (PV / RV / TV).
- Multi-line debit vouchers cannot be edited; the super admin can only cancel them (reversal entries are posted).

## Simple dashboard and menu numbers (v19)
- Dashboard starts with "What needs you now" (counts with an Open button), then big "What do you want to do?" cards (only those the user may use), then money and latest case activity.
- Menu items show a red number like Messages did: new messages, members waiting (+ member edits), new charity cases, cases to verify (for the assigned member), voucher change requests (super admin). On phones the total shows on the menu button. No new migration.

## Easier and safer (v20)
- Voucher Save asks "Is this right?" with date, total and account first; a debit voucher with no line, or a zero amount, is stopped with a plain message.
- Search bar on top of every admin page, and `/admin/search`: members, charity cases, vouchers (each group only if the user has that module).
- "Send on WhatsApp" on a voucher page (opens WhatsApp with a short text; the user picks the contact).
- "How to fill this page" help box on Debit / Credit / Journal voucher.
- Not built yet (planned): Urdu/English switch, day close / month lock, activity-log page. No new migration in v20.

## Open, Edit and Remove vouchers (v21)
Run `supabase/migrations/0017_voucher_edit_all.sql` after 0016.
- **Open** (button on the Debit / Credit / Journal screens) shows the saved vouchers of that kind in a list (voucher no., date range, Refresh). Pick one to see it.
- On a voucher the super admin can **Edit** and **Remove** (reason always required, old values kept in History, nothing erased from the cash book):
  - Debit voucher with any number of lines: date, party, narration and amount of each line (cash book and case ledger follow).
  - Credit voucher (receipt): date, amount, details; the donation record follows. The member's validity date is NOT recalculated.
  - Journal voucher: as before.
  - Remove adds the opposite cash entry. A removed receipt also leaves the donation lists; a receipt whose money was already spent cannot be removed.
- Staff with the cash book module send a change or remove request; the super admin approves.

### v22 changes
- "Find entries" and the donation list are removed from the Credit Voucher screen: use **Open** instead.
- A voucher picked from **Open** (or from search, the cash book or an old link) now opens on the same screen it was entered on (`?v=<id>` on Debit / Credit / Journal), with Print, Edit, Remove and (for member receipts) Thank you. "New voucher" returns to the empty form. No new migration.

### v24: simpler voucher screens
Debit and Credit vouchers always use the main account ("Cash in hand"); the account choice, "Paid to", voucher narration, Urdu narration, currency notes and the "saved voucher cannot be edited" note are removed from the entry screens. Journal Voucher keeps To / From account (that is its purpose). Old vouchers that already have these values still show them. No new migration.

## Jobs and verification evidence (v25)
Run `supabase/migrations/0018_verification_evidence_and_jobs.sql` after 0017.
- **Five jobs** (a staff member gets one): Membership management, Charity case management, Cash book / Accountant (includes charity received / Credit Voucher), Messages and complaints, Setup. Dashboard and Verifications are for everyone. Field verification is done only by the member the case is given to.
- "Charity entry" is joined into Cash book: a user with the Cash book job can now open Credit Voucher. Old accounts that had "Charity entry" are moved to Cash book by the migration.
- Verification report: the member can add up to 5 photos (shrunk on the phone, stored privately in Cloudinary, seen only by the super admin, Charity case management and the assigned member) and an optional Google Maps location (paste a link or "Use my current location"). Shown on the verification page and on the case page.
- Photo upload needs the Cloudinary keys that member photos already use. next.config allows 4 MB for server-action uploads.

## Progress report, verification evidence and project completion (v26)
Run `supabase/migrations/0019_public_verification_evidence.sql` after 0018.
- The case page of a finished case now has two parts: **1. Verification** (the member's photos and Google Maps place, with two tick boxes: show photos / show place on Our Work and in the PDF; both OFF by default because they show the applicant's home) and **2. Project completion** (title, details, photos, videos) plus On air / Show cost ledger.
- The public case report on Our Work is in parts: 1 Case summary, 2 Step by step timeline (dates only), 3 Field verification, 4 Funds and costs. The project completion details and photos are shown as their own sections on the page.
- The PDF is now a **Case Progress Report** for official records: contents list, Part 1 Case summary, Part 2 Timeline, Part 3 Field verification (member, result, comments, optional photos and map link), Part 4 Funds and costs (with the ledger when allowed), Part 5 Project completion, Part 6 Authorisation with signature and stamp.
- Verification photos stay private; a public route serves them only when the case is on air and the photos switch is ticked.

### v27
- Run `supabase/migrations/0020_verification_evidence_shown_by_default.sql` after 0019. Verification photos and the Google Maps place are now **shown by default** on Our Work and in the PDF (the super admin can untick either on the case page). Before 0019/0020 are run they are shown too.
- "Back to Home Page" link on the staff login page (and "Home Page" on the forgot-password page).
- PDF verification photos are converted to JPEG on the server (PNG/WebP photos work).

## v28 / v29 (Our Team round cards, Finance Management, simple vouchers)
- **Our Team**: round portrait with a ring, name and role, round contact buttons below the photo, "Since" pill, then the details (`components/TeamCard.tsx`).
- **"Cash book" is now "Finance Management"** in the menu, the job list and the dashboard. Menu: Account book, Money In (Credit), Money Out (Debit), Move Money (Journal), Office expenses, Change requests. URLs are unchanged.
- **Vouchers made simple**: each screen shows 3 numbered steps. Debit: choose a case or an office expense and write the amount; the line is added by itself, "Add another" is only for more lines, and "What is it for?" is optional. Credit: payment method is a list (Cash, Bank, JazzCash, EasyPaisa, Cheque, Other); slip number and note are under "More details". Journal: "Money goes to / comes from". "Open" is now "Old vouchers".
- **Dashboard**: "Waiting for you" is one compact list with a total; "At a glance" has six plain tiles; recent case work is folded away.
- No new migration.

## v30 (audit fixes)
- Security headers on every page (nosniff, frame protection, referrer policy, permissions policy, HSTS).
- Admin login: 8 tries per email and 30 per address in 15 minutes ("Too many tries"). If the limiter cannot answer, login still works.
- Footer links, hero dots and phone links have bigger tap areas on mobile; one unlabeled note box labelled.
- Every admin page now has its own browser-tab title.
- Added `.gitignore` and `.env.example`; removed a stray `.whl` file and `tsconfig.tsbuildinfo`.
- No new migration.
