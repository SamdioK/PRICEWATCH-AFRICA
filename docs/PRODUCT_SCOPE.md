# PRICEWATCH AFRICA — Product Scope

## Vision
Make reliable market-price information accessible to consumers and businesses across Africa.

## Initial pilot
Benue State, Nigeria, with an initial focus on Makurdi, Gboko, Katsina-Ala, Otukpo and Vandeikya. These are proposed pilot locations and must be confirmed operationally before launch.

## Core user journeys
1. Browse and search standardised products.
2. Compare recent observations by market and location.
3. Inspect source, observation time, unit, product variant and verification status.
4. Submit a real price observation with optional evidence.
5. Follow products and create target-price alerts.
6. Review market trends built from verified historical records.

## Data integrity rules
- Never fabricate current prices, market coverage, merchant identities or verification badges.
- Preserve provenance: reporter/source, location, timestamp, product variant, quantity and unit.
- Do not compare non-equivalent product variants or measurement units.
- Keep disputed and expired observations visible as historical records, not current prices.
- Clearly distinguish asking prices from confirmed transaction prices.
- A verification status describes the checks performed; it is not a universal price guarantee.

## Initial verification states
Unverified, community corroborated, reporter verified, merchant confirmed, disputed and expired.

## Suggested data model domains
Identity and roles; geography and markets; product catalogue and variants; price observations and evidence; verification events and disputes; alerts and watchlists; subscriptions and payments; reporter reputation; audit and analytics.

## Technical direction
Expo + React Native + TypeScript mobile client; Supabase Postgres/Auth/Storage/Edge Functions; strict row-level security; server-side validation; auditable moderation. No service-role key in the client.

## Persistence requirement
Persistent application data and evidence belong in the dedicated Supabase project. Do not use IndexedDB or a local database as the source of truth, and do not silently save locally when Supabase is unavailable. Report a save as successful only after server confirmation.

## Current status
The repository contains an early mobile scaffold. Authentication, database migrations, secure report submission, image uploads, live search, alerts, analytics and release testing remain to be implemented.