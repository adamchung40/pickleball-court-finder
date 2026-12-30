# Pickleball Court Finder

A map of pickleball courts around Atlanta that you can filter by indoor/outdoor, lights and free/paid, and sort by distance from you.

**Stack:** Vite · React 19 · TypeScript · Leaflet (OpenStreetMap, no API key) · Supabase (Postgres + Auth) · TanStack Query · React Router · zod · Vitest · Vercel.

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # Vitest in watch mode
npm run build    # type-check + production build
npm run lint
```

## What already works

- Map with a marker for each court. Click a marker or a list card to select that court.
- Search by name or area, plus filters for indoor/outdoor, lights and free.
- **Near me** button: uses browser geolocation and sorts courts by distance (haversine formula).
- Responsive layout: sidebar next to the map on desktop, stacked on phones.
- Courts load from Supabase (cached with TanStack Query); filters live in the URL so views can be shared.
- Court detail page at `/courts/:id` with a Google Maps "Directions" link.
- Sign in with Google (Supabase Auth).
- Signed-in users can **add a court**: click the map to place it, fill in a zod-validated form, and it's saved with `approved = false`.
- Admins review submissions at `/admin` and approve or reject them.
- Unit tests for filtering, distance, URL filters and court-form validation.

## Setup notes

- `.env.local` (git-ignored) needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Set the same two in Vercel.
- Run `supabase/schema.sql` in the Supabase SQL Editor.
- Google sign-in: create an OAuth web client in Google Cloud with redirect URI `https://<project>.supabase.co/auth/v1/callback`, enable the Google provider in Supabase, and add `http://localhost:5173/**` and your Vercel URL `/**` under Authentication → URL Configuration.
- Make yourself an admin: `insert into admins (user_id) values ('<your auth.users id>');`
- `vercel.json` rewrites every path to `index.html` so routes like `/admin` work on refresh.

## Project structure

```
src/
  types.ts                   # Court, Filters, LatLng types
  main.tsx                   # router + TanStack Query provider
  App.tsx                    # map page: filters, list, add-court mode
  CourtDetailPage.tsx        # /courts/:courtId
  AdminPage.tsx              # /admin: review pending submissions
  data/courts.ts             # original sample data (no longer loaded)
  lib/api.ts                 # Supabase client + fetch/submit/approve/reject
  lib/geo.ts                 # distanceMiles(), formatMiles()
  lib/filters.ts             # matchesFilters(), applyFilters(): pure, tested
  lib/filterUrl.ts           # filters <-> URL query string: pure, tested
  lib/courtSubmission.ts     # zod validation for the add-court form: pure, tested
  hooks/useGeolocation.ts    # browser location with loading/error state
  hooks/useSupabaseAuth.ts   # session, Google sign-in/out
  hooks/useIsAdmin.ts        # checks the admins table
  components/
    AuthControl.tsx
    AddCourtForm.tsx
    FilterBar.tsx
    CourtList.tsx
    CourtMap.tsx             # react-leaflet map, markers, fly-to, location picking
supabase/schema.sql          # tables, row-level security, admins + is_admin()
vercel.json                  # SPA rewrite for client-side routes
```

**Design rule:** keep logic in `lib/` as pure functions with tests, and keep components thin.

## Roadmap

### Phase 1: Local MVP ✅
- [X] Run it, read every file, and change something small (colors, a new filter) to learn how the pieces fit together.
- [X] Replace the sample data with 10–15 real Atlanta courts you've checked.
- [X] Push to GitHub and deploy to Vercel (import repo → Framework: Vite → Deploy).

### Phase 2: Real data (Supabase) ✅
- [X] Create a free Supabase project and run `supabase/schema.sql`.
- [X] `npm i @supabase/supabase-js`. Add `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` to `.env.local` (git-ignored).
- [X] Write `src/lib/api.ts` → `fetchCourts()`. In `App.tsx`, swap `SAMPLE_COURTS` for fetched data and add loading/error states.
- [X] Optional: add TanStack Query for caching.

### Phase 3: Court detail and routing ✅
- [X] `npm i react-router-dom`. Add a `/courts/:id` page showing details, notes and a "Directions" link (`https://www.google.com/maps/dir/?api=1&destination=LAT,LNG`).
- [X] Put the filters in the URL query string so filtered views can be shared.

### Phase 4: User submissions ✅
- [X] Supabase Auth (Google).
- [X] "Add a court" form: click the map to set lat/lng, validate the form (try `zod`), and insert with `approved = false`.
- [X] Simple admin view to approve submissions.

### Phase 5: "Who's playing now" (you are here)
- [ ] Check-in button on a court. It inserts into `check_ins` and expires after 2 hours.
- [ ] Show live counts on markers using Supabase Realtime subscriptions.

### Phase 6: Polish for your portfolio
- [ ] Marker clustering (`react-leaflet-cluster`) once there are many courts.
- [ ] Make it a PWA so it's installable on your phone at the courts.
- [ ] Accessibility pass (keyboard navigation, labels, contrast) and Lighthouse score.
- [ ] React Testing Library component tests and a GitHub Actions CI job running `npm test` + `npm run build`.
- [ ] README screenshots/GIF and a live demo link.

## Interview talking points
- Why distance logic lives in pure, tested functions (haversine).
- Row-level security in Postgres rather than trusting the client.
- Trade-offs between OpenStreetMap/Leaflet and Google Maps (cost, API keys, features).
- How check-ins expire, and real-time updates.
