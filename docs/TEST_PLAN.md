# Test plan: Team, Our Work, News, Stories, Contact and the admin panel

Run `npm run typecheck && npm test` first (28 tests). Then check by hand, in English (`/en`) and Urdu (`/ur`).

## Public pages (each one with data, then with no data)
| Page | With data | With no data |
|---|---|---|
| `/team` | 4 / 2 / 1 columns on desktop / tablet / phone, square photos, role in the accent colour, smaller `sort_order` first | "Team members will appear here." |
| `/work` | tall cards, newest `happened_on` first, undated last; card opens `/work/<id>` | "Our work will appear here soon." |
| `/work/<id>` | back link (arrow flips in Urdu), images 4:3, videos with controls | bad id such as `/en/work/abc` or an unpublished id gives the 404 page |
| `/news` | date column + title + image + "Read more" that expands and then hides itself | "No news yet. Check back soon." |
| `/stories` | newest story is the wide featured block, others are cards, "Read the story" expands | "No stories yet. Check back soon." |
| `/contact` | form on the left, four contact items on the right; an item with an empty value is hidden (also the address) | form still works |

## Urdu / RTL
Open each page under `/ur`: text is right to left, arrows are mirrored, phone and email stay left to right, the date shows in Urdu.

## Unpublished rows
In the admin switch "Show on the website" off for one row of each kind. It disappears from the public page after saving, and from `/sitemap.xml` for works.

## Contact form
1. Empty submit shows the three field errors in the page language.
2. A bad email shows the email error; an empty email is accepted.
3. Honeypot: in dev tools fill the hidden `website` field and send. The form says "sent", but nothing appears in `/admin/messages`.
4. Turnstile: with `TURNSTILE_SECRET_KEY` set, a send without the widget token is refused.
5. Rate limit: send 6 messages within an hour from one network. The 6th is refused with the "too many messages" note.
6. Success shows the green note; the message appears in `/admin/messages` (unread, highlighted).

## Admin: cache refresh
Edit a news title in `/admin/content/news`, save, then reload `/en/news` at once: the new title shows without waiting 5 minutes. Repeat for team, work (list and detail) and stories.

## Admin editor
- Photo: upload from the phone gallery, and also paste an `https://` link. A link such as `javascript:...` or `http://...` is refused.
- Photos and videos (Our Work): add several files, move one earlier and later with the arrow buttons, remove one, save, and check the public order.
- Delete asks "Are you sure?" and does nothing if you cancel.
- A `viewer` or `finance` user opening `/admin/content/team` is sent back with "Your role cannot open that page."

## Admin on a phone (test at 320, 375 and 430 px wide, and on a real phone)
- The top bar shows the current section; the menu button opens a full-height drawer that closes by itself after you tap a link, when you tap outside it, or press Escape. The page behind does not scroll while it is open.
- Sign out is inside the drawer.
- No page scrolls sideways. Tables turn into cards (label on the left, value on the right; long text such as messages sits under its label).
- Edit buttons and Delete buttons are at least 44 px high and fit side by side.
- On every edit form and on Site settings the Save button stays pinned to the bottom of the screen.
- Member and help filters scroll sideways inside their own row; the search box and its button stay on one line.
- On a phone with a notch the bar and the Save row stay clear of the camera and the home bar.
- Tapping a menu item shows a spinner on that item and the loading screen.
