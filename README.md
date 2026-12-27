# Kinwell

React Native with Expo SDK 54 for Android and iOS, plus a NestJS API. This adult and senior prototype is for synthetic test data only. It provides no medical advice or emergency monitoring.

## Development

Use Node 24 and npm. Run from the repository root.

```sh
npm ci
(cd mobile && npm ci)
npm run verify
npm start
```

In a second terminal run the following.

```sh
cd mobile
npm start
```

The API listens on loopback port 3000. The Android emulator uses 10.0.2.2 and the iOS simulator uses 127.0.0.1 when running on the same host. Use a compatible Expo development build for device features. For a phone, set EXPO_PUBLIC_API_URL to an HTTPS origin reachable from that phone before starting Metro. Never put secrets in public Expo variables. Cloud loopback addresses cannot be used directly by a separate phone.

Run `npm run bundle` inside mobile to export Hermes bundles for both platforms. This does not compile or sign native binaries. In the cloud, use the following noninteractive Metro command inside mobile.

```sh
EXPO_OFFLINE=1 HOME=/tmp CI=1 EXPO_NO_TELEMETRY=1 npm start -- --localhost --port 8091 --max-workers 2
```

Check /status on Metro port 8091 for `packager-status:running`. A JSON POST of {} to /api/me on port 3000 should return 401 without a session.

## Native verification

Run `npm run verify` at the root for the Node API and logic tests, React Native screen tests, and both platform bundles. The screen suite mocks native modules. External identity, push, health and purchase tests use simulated responses.

Use a native build for health, purchases, remote push and biometrics. From mobile, use `npx expo run:android` with an Android SDK and JDK 17, or `npx expo run:ios` with macOS and Xcode. Expo generates native projects from app.json and withSteps.js. Android targets devices running Android 9 or later. Enable HealthKit in the Apple signing profile and configure Android Health Connect access and privacy disclosures before distribution.

## Integration settings

Provide secrets to the API process through protected runtime settings. Expo embeds all EXPO_PUBLIC values in the app. Rebuild after changing those values. Use synthetic accounts only.

| Capability | API process | Mobile build |
| --- | --- | --- |
| Phone, Google and Apple | SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY | EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY |
| Caregiver push | EXPO_ACCESS_TOKEN | EXPO_PUBLIC_PROJECT_ID and EAS push credentials |
| Store subscriptions | REVENUECAT_SECRET with subscriber read access | EXPO_PUBLIC_RC_IOS, EXPO_PUBLIC_RC_ANDROID |
| Staff roles | KINWELL_STAFF | Me displays the signed-in user's random staff reference |

- Configure Supabase Auth on the same dedicated project on both sides. Use the HTTPS project origin without a trailing slash. Allow the redirect `com.evernest.kinwell://signin`, configure SMS and both OAuth providers, and protect the service role key used for deletion. The phone and OAuth controls follow the date-of-birth check. Local email/password accounts remain distinct. Deletion of a linked account requires the provider admin API.
- Configure Expo push credentials and access-token security. A recipient must explicitly allow a caregiver to receive check-in alerts. The caregiver enables alerts in Family. A running API checks every five minutes from 20:00 India time until midnight. It submits a generic notification once per registered session per day if any linked check-in is missing. Delivery requires network connectivity and an unexpired session. Opening Family or refreshing shows the current status. This is not emergency monitoring.
- Configure RevenueCat entitlements `premium` and `family` and current offering packages `$rc_monthly`, `$rc_annual` and `family_annual`. Set local prices and eligible annual trial terms in the stores. The app displays the store price. Trial reminders require notification permission and are cancelled on logout. Purchase or restore on the purchaser account before testing sharing. Removing membership revokes shared library access on the next server fetch. Deleting an account does not cancel a store subscription.
- For content review, independently verify the staff member and their reference. Set KINWELL_STAFF to a JSON object keyed by the separate author and reviewer references and restart the API. Each value contains a `role` of `author` or `expert` and a `name`. Authors submit English, Hindi and Gujarati content from Me. A different qualified expert approves, rejects or withdraws entries. Explore fetches published guides. Decisions are recorded in SQLite. Bundled sample content still needs external expert review.

## Device acceptance checklist

1. Test an underage birth date without submitting identifying data. Verify registration stays blocked for the session. Repeat with adult and senior test accounts. Check TalkBack, VoiceOver, large text and contrast in every language.
2. Select a goal and time, run an activity and restart offline. Only plan preferences are cached. Offline changes are temporary. Test narration with and without installed language voices, the bedtime routine, wave playback and its timer.
3. Use fictional mood entries. Confirm low mood and supported safety phrases open the support card even when saving fails. Verify the India contact numbers independently before release. Avoid test calls to emergency lines. The short phrase list cannot identify every crisis.
4. Unlock the journal, record and replay a short voice note, then switch apps and confirm relocking. Test denied permissions and audio interruption. The export includes unencrypted profile data, caregiver grants and base64 audio. Share it only with a trusted destination. Test deletion and session invalidation. Previously shared files remain outside app control.
5. Verify local reminders across reboot, offline use, time zones and daylight saving. A medicine with no log for an hour is marked missed in the recent seven-day view. Check caregiver-created reminders by refreshing Family and enabling the reminder on the recipient device. Revocation prevents new additions. Earlier reminders remain under recipient control.
6. Check step import with denied and granted permissions using real HealthKit and Health Connect data. Import reads today's total on demand. Test the six-member cap, caregiver revocation, late alerts, provider login, subscription purchase, restoration, expiration and family removal against sandbox services.

## Before release

The development server stores SQLite and its encryption key together under .data. Sessions last 24 hours. Profiles are saved as whole records with a 256 KiB request limit. The journal lock protects the local interface. Authenticated clients receive decrypted profile data. Move to managed keys, production hosting with TLS, stronger validation, abuse prevention, consent and retention controls, and independently reviewed security and privacy practices before using real health data. Native performance, accessibility, notification reliability, translations, content safety and store approval need separate validation.
