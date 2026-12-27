# Kinwell

React Native with Expo SDK 54 for Android and iOS, plus a NestJS API. This adult and senior prototype is for synthetic test data only. It provides no medical advice or emergency monitoring.

## Development

Use Node 24 and npm. Run from the repository root.

```sh
npm ci
(cd mobile && npm ci)
npm test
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
EXPO_OFFLINE=1 HOME=/tmp CI=1 EXPO_NO_TELEMETRY=1 npm start -- --localhost --max-workers 2
```

Check /status on Metro port 8081 for `packager-status:running`. A JSON POST of {} to /api/me on port 3000 should return 401 without a session.

## Device test checklist

- Use a test birth date under 18. Verify registration stops before sending the date and cannot restart in the same app session.
- Restart and create a fictional adult account with a password of at least ten characters. Try all three languages and large text. Repeat with a senior birthday.
- Pick a goal and duration. Start, pause, resume and finish a card. Restart offline with a cached session. Only activity preferences should be available and offline changes are temporary.
- Log a mood of 1 to see India support numbers. Avoid placing test calls. Check that leaving the app locks the journal and that journal exports require device authentication.
- Allow alerts and schedule a test reminder. Check delivery while offline, after changing time zones and after restarting. Re-enable reminders on a new device. Check sign-out cancels local alerts.
- Use two accounts to test the single-use invite, private default, sharing, refresh and removal. Only share codes privately. All members see the opted-in date. Removing access prevents future reads but cannot erase what others have seen.
- Export only to a trusted destination. Exports are plaintext profile JSON and exclude membership metadata. Deletion removes the server profile and sessions. Previously shared copies remain.

## Release gaps

SQLite and the local encryption key live together under .data for development. Sessions expire after 24 hours. The API accepts a whole profile per save with a 256 KiB request limit. Before using real data, implement managed keys, validation and retention, pagination, production hosting and TLS, verified identities, abuse controls, consent and security review. The journal lock is a local UI control. The server decrypts the profile for authenticated clients.

Pending product work includes OTP and social login, granular caregiver permissions and missed alerts, native health sync, reviewed audio and video, voice notes, subscription billing, staff review tools and later minor experiences. Content, translations and helplines need review. Device accessibility, biometric behavior, notification reliability and store readiness require separate validation.
