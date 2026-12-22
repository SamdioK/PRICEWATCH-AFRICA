# PRICEWATCH AFRICA

**Know the price before you buy.**

An Android-first market-price intelligence platform for comparing market prices, tracking changes and contributing traceable observations.

## Repository structure
- `app/` — Expo Router screens
- `components/` — reusable UI components
- `constants/` — design tokens
- `lib/` — service clients
- `docs/` — product and implementation notes

## Run locally
1. Install Node.js 20+ and npm.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and add the dedicated PRICEWATCH Supabase URL and anon/publishable key.
4. Run `npx expo start` and open the project in Expo Go or an Android development build.

## Important
This is an early development scaffold, not a production release. Do not enter real user data yet. Price reports are not submitted to a backend at this stage. No sample prices are presented as live market data.

## Security and data integrity
- Never put a Supabase service-role key in the mobile app.
- Persistent records and evidence must be stored in Supabase and confirmed by the server.
- No IndexedDB/local database persistence or silent local fallback.
- Show provenance, timestamp, location, unit and verification status for observations.

See [Product Scope](docs/PRODUCT_SCOPE.md) for the planned pilot and data rules.