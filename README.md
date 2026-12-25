# PRICEWATCH AFRICA

**Know the price before you buy.**

An Android-first market-price intelligence platform for comparing market prices, tracking changes and contributing traceable observations.

## Repository structure
- `app/` — Expo Router screens
- `components/` — reusable UI components
- `constants/` — design tokens
- `lib/` — Supabase client and service helpers
- `supabase/migrations/` — database and storage migrations

## Run locally
1. Use Node.js 22 or later.
2. Install dependencies with the package manager configured for this repository.
3. Copy `.env.example` to `.env` and add the dedicated PRICEWATCH Supabase URL and publishable key.
4. Run `npx expo start` and open the project in Expo Go or an Android development build.

## Connected app workflows
- Email/password registration and sign-in are available at `/auth`.
- Auth sessions are persisted using Expo SecureStore, not a local database.
- Supabase creates a profile and assigns the default `consumer` role when a new account is registered.
- Market search reads current published observations from `price_observations`, including product variant, market, location, source type, observation date and verification status.
- The national geography directory includes all 36 states, the Federal Capital Territory and 774 local government / area council records. State and LGA selectors are database-driven.
- The account profile includes a Supabase-backed profession selector.
- Browse categories use representative product photography; catalogue growth is database-driven and does not fabricate products or prices.
- Order Services provides verified local shop and professional listings, order requests, delivery details and delivery-job records. Provider profiles and listings remain hidden until PRICEWATCH AFRICA verifies and activates them.
- Price reporting requires a signed-in user, an existing product variant and an active market. Reports are written to `price_reports` with `pending` status and are not displayed as published prices until approved.
- Optional report photographs are uploaded to the private `price-report-evidence` Supabase Storage bucket. Storage access is scoped to the authenticated user's own folder.
- The report form does not create sample products, markets or prices. If catalogue or market setup is incomplete, submission remains unavailable.

## Supabase configuration
Configure these variables in the local `.env` file and in the Expo EAS `preview` environment before creating a new preview APK:
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Use only the publishable key in the mobile app. Never put a Supabase secret/service-role key in the client or in GitHub.

The PRICEWATCH Supabase project is dedicated to this application. Keep all persistent application records and evidence in Supabase. Do not add IndexedDB, a local database or a silent local-storage fallback.

## Data integrity
- Never invent or seed sample market prices.
- Display only published current observations in market search.
- Preserve source, observation timestamp, market/location, product variant, quantity/unit and verification status.
- Asking prices and confirmed transaction prices are distinct.
- Expired or disputed observations must not be presented as current prices.
- Every successful report submission is confirmed only after Supabase confirms the database insert.

## Authentication and authorisation
- Auth sessions use SecureStore.
- Role assignments are protected by Row Level Security. Privileged roles must be assigned by an authorised platform administrator.
- Email confirmation behaviour is controlled by Supabase Auth project settings.
- Never trust client-supplied role or verification claims.

## Android builds
The EAS `preview` profile creates an installable internal-distribution APK. The `production` profile creates an Android App Bundle for Play Store distribution.

1. Sign in to Expo and confirm the project is linked.
2. Configure the two Supabase publishable environment variables in the EAS `preview` environment.
3. Run `eas build --platform android --profile preview`.
4. Install using the APK link from the completed EAS build page.

A successful cloud build is not release certification. Test safe-area layout, authentication, market search, photo permissions, report submission, and Supabase RLS on a physical Android device before distributing the app.

The first operational pilot is Benue State, Nigeria. The national directory is preloaded for all 36 states and the FCT, with 774 local government / area council entries. This is administrative coverage only; it does not mean that every town, market, shop, service provider or delivery route is operational yet. Expand market, settlement and merchant coverage through verified submissions.

## Order Services
- Customers can discover approved shops and professional service listings by category and location.
- Supported service categories include clothing and fashion, tailoring and garment making, technology and digital services, phones and computer repairs, books and educational materials, printing, professional services, home repairs, food and catering, transport, agriculture and more.
- Fixed-price orders are created through the transactional `place_service_order` database function. It records the order, item snapshot and delivery job together. Quote-based services use a separate `service_enquiries` workflow and are not represented as zero-value orders.
- Delivery fees and payment instructions are confirmed by operations before dispatch. The current order request workflow does not claim that a delivery has been assigned or completed.
- Provider registration is subject to review. Providers cannot self-verify or publish listings by changing client-side flags.
- No demo shops, fabricated product prices or fake reviews are seeded.


## Over-the-air updates
- The Android preview build is configured for the EAS Update `preview` channel.
- JavaScript, screen, styling and bundled asset changes can be delivered without downloading another APK.
- The installed app checks for updates on launch and downloads them in the background. A downloaded update is applied on the next app launch.
- Native Android changes, native dependency changes, permission changes and runtime-version changes still require a new APK.
- GitHub Actions publishes updates from pushes to `main`. Add an Expo access token as the GitHub Actions repository secret named `EXPO_TOKEN` before relying on automatic publishing.
- After enabling this setup, create and install one fresh preview APK so the installed app contains the Expo Updates native runtime and is subscribed to the preview channel.


## Account profile and device security

The Android account dashboard supports profile photo capture or gallery upload to the private user-owned path in the `profile-photos` Supabase Storage bucket, editable profile details, and on-device fingerprint or facial authentication where the device supports and has enrolled the relevant biometric. Biometric preferences are stored in `public.user_profiles`; biometric templates remain on the Android device and are never uploaded. The native biometric integration requires a fresh Android preview build (app version 0.1.4, version code 5); an OTA update alone cannot add native modules.

## Live GPS and market map
- The account profile includes an opt-in live location screen. GPS is requested only after the signed-in user taps Enable live location and grants Android foreground location permission.
- The app stores only the latest location in `public.user_location_shares`; row-level security limits read and write access to the authenticated owner. It is not published to other users.
- Location updates run while the location screen is open. Sharing stops when the app goes into the background or the user leaves the screen; the saved location is deleted when sharing is stopped or the screen closes.
- The map displays the user's current location and active markets only when market coordinates are present. No market coordinates are fabricated.
- Android map tiles require a Google Maps Android API key. Add a key restricted to the app package `com.pricewatchafrica.mobile` and the app signing certificate as the EAS environment variable `GOOGLE_MAPS_API_KEY`. The map remains disabled until that key is configured.
- GPS and native map dependencies require a fresh Android build before the feature can run in an installed APK. Background tracking is not enabled in this release.
- Active PRICEWATCH administrators can view only currently shared member locations through the restricted admin map. This visibility is disclosed on the member's location-sharing screen; location access is limited by RLS and expires when the member stops sharing or leaves the screen.


## Location-scoped discovery
- The home screen uses searchable, cascading State/FCT and Local Government selectors. Changing the state clears the previous LGA and reloads only that state's active local governments.
- The selected location is passed into market search, service discovery and price reporting. Market listings, current price observations, verified service listings and market choices are filtered in Supabase queries, not downloaded nationally and filtered only on the phone.
- Signed-in users' preferred state and LGA are saved to their `user_profiles` record; signed-out selections remain in the current app session.
- The product catalogue and category taxonomy remain shared national reference data because product definitions are not geographically owned. Location-sensitive availability and price records remain scoped to the selected geography.
- The selectors use icon-led cards, green selection surfaces, purple accents and searchable bottom-sheet pickers.
