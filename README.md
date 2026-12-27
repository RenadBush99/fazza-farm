# مزرعة فزعة · Fazaa Farm

**ازرع أثرًا، وأهدِه لمن تحب.**

An illustrated farm that introduces the giving opportunities of جمعية التطوع الأهلية (فزعة). Every fruit on the tree and every card stands for one real opportunity and opens its page in the [association's store](https://store.fazzah.org.sa/) in a new tab. Donating and gifting happen there. This site takes no money, has no accounts and collects no data.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

There is nothing to configure. `NEXT_PUBLIC_SITE_URL` is optional and only affects link previews.

## The opportunities

They live in one file, `src/content/opportunities.ts`: title, short description, store address, picture, and where the fruit hangs. The descriptions are shortened from the store's own pages.

```bash
npm run check:links   # opens every store address and compares titles; run it before a release
```

Amounts raised are not shown, because they change in the store and would go stale here.

The store's gift form (sender, recipient, phone, message) is on the cards of its section pages and of "جميع الفرص", not on an opportunity's own page. That is why the "أهدِ" links go to those pages.

## The pictures

All of them are original and drawn by code: no stock art, no downloads.

```
scripts/art/brush.mjs    leaves, limbs, palms, fruit, paper grain
scripts/art/farm.mjs     the valley, the tree, the closing grove
scripts/art/cards.mjs    one picture per opportunity
npm run render:art       paints them all into public/art
```

## Checks

```bash
npm run typecheck
npm run build && npm start
BASE_URL=http://localhost:3000 npm run test:e2e   # five screen sizes; SHOTS=dir saves pictures
```

`test:e2e` and `render:art` need Playwright with Chromium. All scripts need Node 22.18 or later.

## Deploying

Import the repository in Vercel with the root directory left empty. Set the production branch under Settings → Environments → Production → Branch Tracking.

Earlier versions let people open personal farms and plant trees with dedications. That is gone; its addresses (`/f/…`, `/create`, `/login`) redirect to the home page, and the code is in the git history.

Fonts: Aref Ruqaa and IBM Plex Sans Arabic, both under the SIL Open Font License.
