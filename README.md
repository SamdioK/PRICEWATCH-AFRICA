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
3. Copy `.env.example` to `.env` and add the dedicated PRICEWATCH Supabase URL and publishable key.
4. Run `npx expo start` and open the project in Expo Go or an Android development build.

## Authentication foundation
- Email/password registration and sign-in screens are available at `/auth`.
- Auth sessions are persisted using Expo SecureStore, not a local database.
- Supabase creates a profile and assigns the default `consumer` role when a new account is registered.
- Role assignments are protected by Row Level Security. Privileged roles must be assigned by an authorised platform administrator.
- Email confirmation behaviour is controlled by the Supabase Auth project settings.

## Important
This is an early development build, not a production release. Do not enter real market reports yet. Price reporting and verification workflows are not fully wired to the mobile app. No sample prices are presented as live market data.

## Security and data integrity
- Never put a Supabase secret/service-role key in the mobile app.
- Persistent records and evidence must be stored in Supabase and confirmed by the server.
- No IndexedDB/local database persistence or silent local fallback.
- Show provenance, timestamp, location, unit and verification status for observations.

The first operational pilot is Benue State, Nigeria. The database geography model supports expansion across Nigeria and other African countries.
