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

## Build an Android APK with Expo EAS

The repository includes an EAS preview profile that produces an installable Android APK.

1. Create or sign in to an Expo account at https://expo.dev/.
2. On a computer with Node.js 20+, install dependencies with `npm install`.
3. Install EAS CLI with `npm install --global eas-cli`, then sign in using `eas login`.
4. Run `eas build:configure` and follow the prompts to link this app to your Expo project. Commit the generated Expo project ID in `app.json`.
5. In the Expo project environment settings, create the preview variables `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` using the dedicated PRICEWATCH Supabase project values. Use only the publishable key; never use a secret or service-role key.
6. Run `eas build --platform android --profile preview`.
7. When the cloud build completes, open the build page or its APK link on your Android phone to install it.

The `preview` profile creates an APK for direct device installation. The `production` profile creates an Android App Bundle for Play Store distribution. A build is not a release certification: test sign-in, navigation, permissions and Supabase connectivity before sharing the app.

