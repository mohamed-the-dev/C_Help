# C_Help

**Live demo:** https://c-help-mohamed-ayman1.vercel.app

A beach-safety PWA with a citizen app and a command center.

C_Help shows live safety flags from a buoy simulator, helps families find suitable beaches, issues QR spot tickets, collects ratings and Eco-Guardian reports, and tracks points/rewards and impact.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Pages

- `/` — coast map, live flags, family filter, Eco-GPS routing
- `/demo` — virtual buoy simulator (posts to `/api/ingest` every 8s when started)
- `/tickets` — reserve a spot and generate a scannable QR ticket
- `/rating` — cleanliness, safety and data-accuracy ratings
- `/reports` — Eco-Guardian reports routed to the responsible authority
- `/rewards` — points ledger and rewards
- `/command` — command center, alerts, verification and CSV export

## Modes

The app runs in local demo mode by default. Add `?demo=1` to any page to force the local demo store even when Supabase is configured.

Cloud mode requires:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
```

## Checks

```bash
npx vitest run
npx tsc --noEmit
npm run lint
npm run build
```
