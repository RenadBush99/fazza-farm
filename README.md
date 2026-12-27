# مزرعة فزعة · Fazaa Farm

**ازرع أثرًا.. واترك هدية تنمو.**

A virtual garden for every person. Friends open your link, choose a tree, write a dedication, and plant it in your farm. The tree stays there with their name on it and grows to full size over its first month.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

With no configuration the app uses a **local development store**: one JSON file in `.data/` on your machine. It has the same rules as production, but it is not a database, and the interface says so wherever something is saved.

## Production: Supabase and Vercel

1. Create a Supabase project and run `supabase/migrations/20261227000000_fazaa_farm.sql` in the SQL editor (or `supabase link && supabase db push`).
2. In Supabase → Authentication → URL Configuration, set the Site URL to your domain and add `https://your-domain/auth/callback` to the redirect URLs.
3. Email confirmation works either way. If you keep it on, set up your own SMTP sender; Supabase's built-in one allows only a few emails per hour.
4. Import the repository in Vercel and set the variables from `.env.example`.
   - **Root Directory:** leave it empty (the repository root).
   - **Production Branch** (Settings → Environments → Production → Branch Tracking): choose the branch that holds the app. `No Next.js version detected` means Vercel built a branch without `package.json`, such as a `main` the app has not been merged into yet.

| Variable | Where it comes from |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the anon / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | the service role / secret key. **Server only, never expose it** |
| `NEXT_PUBLIC_SITE_URL` | your public address, e.g. `https://fazaa.farm` (used in link previews and emails) |

If Supabase is missing or half configured on Vercel, creating farms and gifting are refused with a clear message. Nothing is ever "saved" to a disk that will be thrown away.

## How it is put together

```
src/garden/          the world, all procedural: no downloaded 3D models
  plan.ts            paths, water, planting spots (shared by browser and server)
  sculptor.ts        builds leaves, limbs, fruit and stone into single meshes
  trees/             five hand-designed species
  materials.ts       shaders: foliage, ground, grass, water, sky
  scene/             React Three Fiber components, camera, planting animation
  store.ts           what the garden is showing; pages steer the 3D through it
src/components/      the paper interface: gift flow, dedications, sharing
src/server/          storage (Supabase or local), gift rules, configuration
supabase/migrations  tables, row level security, functions
```

The 3D canvas lives in the layout, so moving between pages flies the camera instead of reloading the world.

### Quality on phones

The device picks a tier (`high`, `medium`, `low`), then the frame rate is watched and resolution and grass are reduced if it drops. Shadows are drawn once and reused. Add `?quality=low` to force a tier. Where WebGL is unavailable a still of the sample garden is shown, and gifting and reading dedications still work. `prefers-reduced-motion` is respected.

### Who may do what

| | Read | Gift | Rename farm, remove a tree |
| --- | --- | --- | --- |
| Visitor | yes | yes, through the server only | no |
| Owner | yes | yes | their own farm only |

- Trees can only be inserted by `plant_tree()`, which the public keys cannot call. Dedications cannot be edited by anyone, owner included.
- Limits per visitor: 5 gifts in 10 minutes and 25 a day. Per farm: 60 an hour. The same words from the same visitor to the same farm are refused for a day.
- The form also needs a signed, short-lived token, has a honeypot field, and refuses links.
- Addresses are stored only as keyed hashes, for two days. This relies on the host setting `x-real-ip` / `x-forwarded-for` itself, as Vercel does.
- A removed tree is hidden, not erased (`removed_at`), so a mistake can be undone in the database.

A farm holds about 300 trees. After that visitors are told it is full.

## Checks

```bash
npm run typecheck
BASE_URL=http://localhost:3000 npm run test:e2e   # the whole story, plus attempts to break the rules
NO_WEBGL=1 npm run test:e2e                        # the same on a device without 3D
npm run render:assets                              # re-photograph posters and tree portraits (dev server running)
```

The last two need Playwright (`npm i -D playwright && npx playwright install chromium`). Run e2e against a development or staging project: it creates accounts and farms.

Fonts: Rakkas, Aref Ruqaa and IBM Plex Sans Arabic, all under the SIL Open Font License.
