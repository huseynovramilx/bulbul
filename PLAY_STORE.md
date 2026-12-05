# Bülbül — Google Play Store Release Guide

Bülbül is packaged for Google Play using **Capacitor 8** targeting **Android 16 (API 36)** with full offline support, native Android Text-to-Speech fallback, haptics, native PNG streak-card sharing, Android 16 edge-to-edge safe areas, and hardware back-button lesson exit confirmation.

## Permanent Identifiers & Public URLs

- **Application ID:** `az.bulbul.app`
- **App Name:** `Bülbül`
- **Target SDK:** Android 16 (API 36) • **Min SDK:** Android 7.0 (API 24)
- **Privacy Policy URL:** `https://huseynovramilx.github.io/bulbul/privacy/`
- **Account Deletion URL:** `https://huseynovramilx.github.io/bulbul/delete-account/`
- **OAuth PKCE Deep Link (for v1.1 Cloud Sync):** `az.bulbul.app://auth-callback`

---

## 1. Local Mobile Build Commands

```bash
# 1. Run tests, curriculum validator, and ESLint
npm test
npm run validate:curriculum
npm run lint

# 2. Build static ./out (root base path) and sync into android/
npm run build:mobile

# 3. Build a debug APK for testing on a connected Android device
npm run android:apk
# Output: android/app/build/outputs/apk/debug/app-debug.apk

# 4. Build a Google Play App Bundle (.aab)
npm run android:bundle
# Output: android/app/build/outputs/bundle/release/app-release.aab
```

> **Optional High-Quality Static MP3 Audio:** To bundle all 542 pre-generated English MP3s (~$0.15 OpenAI TTS cost) instead of relying on the Android device's built-in TTS engine, run `OPENAI_API_KEY=... npm run generate:tts` before `npm run build:mobile`.

---

## 2. Generate Your Upload Keystore (One-Time Setup)

Google Play uses **Play App Signing**. You create an **Upload Key** locally (never commit `.jks` or passwords to Git!) and back it up in a password manager:

```bash
keytool -genkey -v \
  -keystore bulbul-upload.jks \
  -keyalg RSA -keysize 2048 \
  -validity 10000 \
  -alias bulbul-upload
```

### Option A — Sign Locally via `android/key.properties` (gitignored)

Create `android/key.properties`:

```properties
storeFile=bulbul-upload.jks
storePassword=YOUR_KEYSTORE_PASSWORD
keyAlias=bulbul-upload
keyPassword=YOUR_KEY_PASSWORD
```

Place `bulbul-upload.jks` in `android/bulbul-upload.jks` (gitignored), then run `npm run android:bundle`.

### Option B — Sign Automatically in GitHub Actions (`.github/workflows/android-release.yml`)

Encode the keystore to Base64:

```bash
base64 -w 0 bulbul-upload.jks
```

Add these **Repository Secrets** in GitHub (`Settings → Secrets and variables → Actions`):
- `ANDROID_KEYSTORE_BASE64` — Base64 output above
- `ANDROID_KEYSTORE_PASSWORD` — Keystore password
- `ANDROID_KEY_ALIAS` — `bulbul-upload`
- `ANDROID_KEY_PASSWORD` — Key password

Push a version tag (e.g., `git tag v1.0.0 && git push origin v1.0.0`) or trigger **Build Android Release (.aab) for Google Play** manually from the Actions tab to download your signed `.aab`.

---

## 3. Google Play Console Checklist (v1.0 Guest-Only Release)

1. **Create App:** Name `Bülbül: İngilis Dili Öyrən`, Default language `Azerbaijani (az-AZ)`, App, Free.
2. **Store Listing Assets:**
   - **App Icon (512×512 PNG):** `public/icon-512.png`
   - **Feature Graphic (1024×500 PNG):** `store-assets/feature-graphic-1024x500.png`
   - **Phone Screenshots (4–8 portrait 1080×1920):** Onboarding, Journey Timeline (`/learn`), Listening / Word Bank exercise, Grammar Tip Drawer, Vocabulary & SM-2 Practice, Streak Share Card
3. **App Content Declarations:**
   - **Privacy Policy:** `https://huseynovramilx.github.io/bulbul/privacy/`
   - **App Access:** All functionality available without special access (Guest mode works out-of-the-box)
   - **Ads:** No, my app does not contain ads
   - **Content Rating (IARC):** Education, no violence/UGC/gambling → Everyone / PEGI 3
   - **Target Audience:** 13+, 16+, 18+ (general audience; avoids Designed for Families restrictions)
   - **Data Safety (v1.0 Guest-only, Supabase & PostHog unset):**
     - Does your app collect or share any of the required user data types? → **No**
     - Account creation → **No** (when enabling Supabase in v1.1, switch to Yes and enter `https://huseynovramilx.github.io/bulbul/delete-account/`)
4. **Testing & Rollout (Personal Developer Accounts):**
   - Upload signed `.aab` to **Internal Testing** first and inspect the Play Pre-Launch Report.
   - Promote to **Closed Testing** with **15–20 opted-in testers** (buffer above Google's **12-tester / 14 continuous days** requirement).
   - Ship at least one polish build during the 14-day window based on tester feedback, then apply for **Production Access**.

---

## 4. Enabling Cloud Sync in v1.1 (Supabase Ready)

All client-side code and SQL migrations are already wired for v1.1:
1. Run `supabase/migrations/001_initial_schema.sql`, `002_expand_unlocked_unit.sql`, and `003_account_deletion.sql` in your Supabase project.
2. Add `az.bulbul.app://auth-callback` to Supabase Dashboard → **Authentication → URL Configuration → Redirect URLs**.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in GitHub Actions Secrets.
4. Update the Play Console Data Safety form to declare Email + App Activity (encrypted in transit) and link `https://huseynovramilx.github.io/bulbul/delete-account/`.
