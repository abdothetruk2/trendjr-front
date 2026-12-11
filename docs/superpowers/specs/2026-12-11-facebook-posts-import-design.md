# Facebook posts → products (bulk) + link fixes — design

Date: 2026-12-11 · Status: waiting for approval

## Why

The store resells products that suppliers post on their own Facebook pages. Typing each post
into the product form (name, text, price, every photo) is slow. The owner wants to pull many
posts at once from those pages, check them quickly, and create the products in one go.

Separately, the link tools in the product form fail on Facebook links ("error 400" in the
server log on Dec 8 and Dec 10, for both "copy a photo from a link" and "Fill from a product
page"), and AliExpress links come back with "No product details were found".

## Goals

1. Paste one or more supplier Facebook **page** links (or single **post** links), choose how
   many recent posts to get, and the store fetches them through the owner's Apify account.
2. A review list: one card per post with its photos, a proposed name, description and price,
   a category, and a tick box. Everything can be edited before creating.
3. "Create N products" makes all ticked posts into products at once. Photos are copied into
   the store (`backend/uploads/`), never linked to Facebook, because Facebook photo links
   expire after a few days.
4. Posts already turned into products are recognised when the page is fetched again: shown as
   "already added" with a link to the product, and unticked.
5. The three link fixes below.

## Non-goals

- No automatic or scheduled syncing: the owner starts every fetch.
- No updating of products when the supplier edits a post later.
- No comments, likes or reactions are read or stored.
- Personal profiles: Apify's tool reads Pages only.
- The store's own server never reads facebook.com itself (Facebook refuses it with error 400,
  and pretending to be a browser or crawler to get around that is ruled out).

## Anti-goals (would be a failure even if it "works")

- Products going live with a wrong or missing price → products are created **hidden** by
  default, and a post can't be created without a price.
- The supplier's phone numbers, WhatsApp links or "order here" lines showing on the store
  → removed from the description by default (a tick box turns this off).
- Surprise Apify bills → the screen shows the estimated cost before fetching, and a fetch is
  capped (100 posts per page, 300 per fetch).

## Approaches considered

| | How | Trade-off | |
|---|---|---|---|
| A. Paste posts | Admin pastes each post's text and photos by hand | Works on any page, nothing can block it; ~20 s per post | Not picked |
| B. Browser bookmark | A bookmark collects the posts visible on screen | Free and fast; misses hidden "+3" photos; breaks when Facebook changes its layout | Not picked |
| **C. Apify** | The store runs Apify's "Facebook Posts Scraper" on the page links | Most automatic; paid per post (~$5 per 1,000 posts, +$2 per 1,000 with a date filter); Pages only | **Picked by the owner** (they already have an Apify account) |

Also ruled out: Facebook's official Graph API (it only gives posts of pages you manage;
other pages need Meta's "Page Public Content Access" review, which small shops rarely get),
and the store's own server reading Facebook (blocked, see above).

## What the owner decided

- The posts come from **other people's (supplier) pages**.
- They come in through **Apify**, using the owner's Apify account.

## Design

### Apify key

- A new secret field **Apify API token** in Admin > Sign-in & services (next to the Google
  search key), stored as `settings.integrations.apifyToken`; `.env` fallback `APIFY_TOKEN`.
  The token never reaches the browser (as `googleSearchKey` today), with a **Test** button
  (Apify's `GET /v2/users/me`).
- The owner pastes the token there themselves, not in chat.

### Fetching (backend)

- Actor `apify/facebook-posts-scraper` (API id `apify~facebook-posts-scraper`), input:
  `{ startUrls: [{ url }], resultsLimit, onlyPostsNewerThan? }`.
- Runs take from under a minute to several minutes, longer than an HTTP request may wait,
  so the run is started and then checked:
  - `POST /api/admin/facebook/fetch { pages: [url…], perPage, since? }` → starts an Apify run
    (`POST https://api.apify.com/v2/acts/apify~facebook-posts-scraper/runs`) → `{ runId }`.
  - `GET /api/admin/facebook/runs/:runId` → `{ status, posts? }`: while running, the status;
    when done, the posts read from the run's dataset, already turned into product proposals
    (below) and marked if already added.
- Links are checked first: facebook.com page or post links only (also `fb.com`, `m.`,
  `web.`, `l.facebook.com` unwrapped); at most 10 pages, `perPage` 1–100, total ≤ 300.
- The admin route is rate-limited (e.g. 20 fetches an hour).
- Apify keeps a run's results for days, so re-reading a finished run costs nothing. The
  review screen remembers its last run id in the browser, so a page reload doesn't spend
  credits again.

### Turning a post into a product proposal

From each Apify item (`postId`, `url`, `pageName`, `time`, `text`, `media[]`):

- **Photos**: `media[].photo_image.uri` (full size; `thumbnail` as fallback), in order; the first
  is the main photo, the rest the gallery (max 12, as the product form). Video-only posts
  show the video's still image and say "video: not copied". Posts without any photo are
  listed but unticked.
- **Language**: Arabic letters → `ar`; otherwise the language picked for the fetch (store
  languages en/de/ar/fr/es; default en).
- **Name**: the first line with real words (emojis, hashtags and decorative characters
  removed); if that line is only a price or a word like "جديد / new / neu", the next line.
  At most 120 characters.
- **Price**: a number next to a price word or currency mark: `€ EUR euro يورو $ USD دولار
  جنيه ج.م EGP LE ريال SAR درهم AED Preis price السعر سعر`. Arabic-Indic digits (٠–٩) are
  read too, and "1.299,00" or "1,299.00" are both understood. With two prices, a word like
  "بدلا من / instead of / statt / was" marks the old price. A number without a currency mark
  uses the fetch's **"currency of the posts"** setting. The price is converted to the store's
  base currency (EUR) at today's rate (`utils/exchangeRates.rateFor`), and the card shows
  both amounts.
- **Markup**: an optional **"add % to supplier prices"** for the fetch (default 0).
- **Description**: the post text without the name line and price lines; with "remove contact
  details" ticked (default), lines with phone numbers, WhatsApp/Messenger links, "للطلب",
  "inbox", "DM" and similar are removed. Hashtags are dropped.
- **Category**: one for the fetch (dropdown), changeable per card.
- **Other languages**: if the store's translation service is set up (as in the product form),
  the name and description are translated into the other store languages when the products
  are created; otherwise they stay empty and the store falls back as it does today.

### Creating the products

- `POST /api/admin/facebook/import { items: [{ postId, url, name, description, lang, price,
  old_price, category, photos: [url…] }], hidden }` → creates one product per item, reusing
  the existing import's product code (`cleanProductInput`, `uniqueSlug`, ids,
  `product:beforeSave` hooks, events) so the products behave like any other.
- Photos are copied with the existing safe downloader (`utils/remoteMedia.fetchRemoteMedia`
  → `saveMedia`, optimised and WebP copies as usual). A photo that fails is reported on its
  card. The product is still created if at least one photo copied.
- A new admin-only product field `source: { kind: "facebook", id: postId, url }`, kept out of
  the store's JSON like `imageTags`, records where it came from, and is what "already added"
  is checked against.
- **Hidden by default** ("Create as hidden, so you can check them first"), with a switch to
  create them visible.
- The answer lists every card: created (with a link), skipped (already added), or failed
  (with the reason).

### Screen

Admin > Import gets a second tab, **"From Facebook"**:

```
[ From a file ]  [ From Facebook ]

Facebook page links (one per line)
┌──────────────────────────────────────────────┐
│ https://www.facebook.com/supplier.one        │
│ https://www.facebook.com/profile.php?id=…    │
└──────────────────────────────────────────────┘
Posts per page [20]   Only posts since [ — ]   Currency of the posts [EGP ▾]
Add to prices [0] %   Language of the posts [auto ▾]   Category [Gadgets ▾]
☑ Remove phone numbers and contact lines

Up to 40 posts · about $0.20 on Apify            [ Get posts ]

— after fetching —
☑ [photo][photo][+2]  Wireless earbuds Pro 5      Price 450 EGP → 8.60 €
                      description…                Category [Gadgets ▾]
☐ [photo]             (no price found)            Price [____] €
◻ already added → product #57

[ Create 18 products (hidden) ]
```

Without an Apify token, the tab explains where to add one (link to Sign-in & services).

## Link fixes

1. **"Fill from a product page" with a Facebook post link**: with an Apify token, the one
   post is read through Apify (same proposal rules) and fills the form; the screen says it
   may take up to a minute. Without a token: "Facebook doesn't let other websites read its
   pages. Add an Apify token in Sign-in & services, or copy the text and photos by hand."
2. **"Copy a photo from a link" with a Facebook page/photo link** (`facebook.com/photo…`,
   `/posts/…`, `/share/…`): instead of "error 400", "This is a Facebook page, not a photo.
   Right-click the photo → Copy image address, and paste that." Photo addresses from
   Facebook (`scontent….fbcdn.net`) are copied as usual; an expired one (Facebook answers
   403) says "This Facebook photo link has expired. Copy it again from the post."
3. **AliExpress**: the server gets an empty page from AliExpress (title, photos and data all
   blank). That page is recognised and the dashboard says "AliExpress hid this product from
   the store's reader. Use 'Paste the page code' below" instead of "No product details were
   found".

## Testing

- Offline tests (`node --test`, no network, no database), next to `scripts/page-reader-test.js`:
  post → proposal rules on sample posts in Arabic, German and English (prices with Arabic-Indic
  digits, old/new price, no currency, contact lines, emoji-only first line, photo-only post),
  Facebook link checks, the AliExpress empty-page check, the Facebook link messages.
- One live check with the owner's OK: a run with 3 posts from a page they name (about
  $0.02), to confirm the real field names and whether multi-photo posts include every photo.
- Build into a scratch folder. The owner restarts the API (`pm2 restart server`) and copies the
  build into `dist/` (auto mode refuses both).

## Left to the builder

- Exact layout inside the existing Import page's style; how often the screen checks a run.
- Code layout (e.g. `utils/apify.js`, `utils/facebookPost.js`, `controllers/facebookImportController.js`).
- Dashboard texts in all five dashboard languages, as the rest of the admin.
- If the live check shows Apify returns only some photos of a multi-photo post, the card shows
  "+N more on Facebook" with a link to the post.
