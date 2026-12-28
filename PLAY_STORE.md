# Bülbül — Google Play Store Release & Dashboard Guide

Bülbül is packaged for Google Play using **Capacitor 8** targeting **Android 16 (API 36)** with full offline support, native Android Text-to-Speech fallback, haptics, native PNG streak-card sharing, Android 16 edge-to-edge safe areas, and hardware back-button lesson exit confirmation.

## App Identity, Create-App Properties & Public URLs

Use these exact values when clicking **Create app** in Google Play Console (and filling out **Store settings** right after):

| Play Console Field | Value | Notes |
|---|---|---|
| **App name** (Play Store title, ≤ 30 chars) | `Bülbül: İngilis Dili Öyrən` | 26 chars; editable later. Device launcher label is `Bülbül`. |
| **Package name (Application ID)** | `az.bulbul.app` | **Permanent** — cannot be changed, deleted, or reused after creation. |
| **Default language** | `Azerbaijani – az-AZ` | Officially supported by Play Console (optionally add `English – en-US` translation later). |
| **App or game** | `App` | Editable later under Store settings. |
| **Free or paid** | `Free` | **Permanent once published** — Free apps cannot be switched to Paid later. |
| **Contact email address** | *(Your developer support email)* | Publicly visible to Google Play users. |
| **Declarations** | Check **Developer Program Policies**, **US export laws**, and accept **Play App Signing Terms of Service** | Required to create the app entry. |
| **Category** *(Store settings)* | `Education` | — |
| **Tags** *(Store settings, up to 5)* | `Language learning`, `Education` | Pick closest matching Play Console tags. |
| **Website** *(Store settings, optional)* | `https://huseynovramilx.github.io/bulbul/` | Live PWA landing page. |
| **External marketing** *(Store settings)* | Enabled (checked) | Recommended; allows Google Play to promote the app outside Play. |
| **Target SDK / Min SDK** | Android 16 (`API 36`) / Android 7.0 (`API 24`) | Meets Google Play's Aug 31, 2026 API 36 requirement; 0 `.so` libs (16 KB page compliant). |
| **Privacy Policy URL** | `https://huseynovramilx.github.io/bulbul/privacy/` | Required in Play Console & linked in-app. |
| **Account Deletion URL** | `https://huseynovramilx.github.io/bulbul/delete-account/` | Ready for v1.1 when Supabase cloud accounts are enabled. |
| **OAuth PKCE Deep Link** *(v1.1)* | `az.bulbul.app://auth-callback` | Registered in `AndroidManifest.xml` for Chrome Custom Tabs OAuth. |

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

## 2. Generate Your Upload Keystore & Signed `.aab` (One-Time Setup)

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
# Optional on modern Java (PKCS12) — defaults to storePassword if omitted
keyPassword=YOUR_KEYSTORE_PASSWORD
```

Place `bulbul-upload.jks` in `android/bulbul-upload.jks` (gitignored), then run `npm run android:bundle`.

### Option B — Sign Automatically in GitHub Actions (`.github/workflows/android-release.yml`)

Encode the keystore to Base64:

```bash
base64 -w 0 bulbul-upload.jks
```

Add these **Repository Secrets** in GitHub (`Settings → Secrets and variables → Actions`):
- `ANDROID_KEYSTORE_BASE64` — Base64 output above
- `ANDROID_KEYSTORE_PASSWORD` — The keystore password you entered in `keytool`
- `ANDROID_KEY_ALIAS` — `bulbul-upload`
- `ANDROID_KEY_PASSWORD` *(optional)* — Modern Java (`JDK 11+` / `21`) generates **PKCS12** keystores which only prompt for **one** password and reuse it for the key automatically. You can either enter the **same password** as `ANDROID_KEYSTORE_PASSWORD` or omit this secret (`android/app/build.gradle` automatically falls back to `ANDROID_KEYSTORE_PASSWORD`).

Push a version tag (e.g., `git tag v1.0.0 && git push origin v1.0.0`) or run **Actions → Build Android Release (.aab) for Google Play → Run workflow** to download your signed `.aab` artifact.

---

## 3. Play Console Dashboard Step-by-Step Guide (All 4 Stages)

Your Play Console **Dashboard** shows 4 stages in order. Follow them top to bottom:

```
Stage 1: Internal testing (optional, ~15 min — sanity-check .aab on your phone)
   ↓
Stage 2: Finish setting up your app (required before Closed testing — ~45 min)
   ↓
Stage 3: Closed testing (required for Personal accounts — 12+ testers × 14 continuous days)
   ↓
Stage 4: Production (Apply for production access → review → roll out to Google Play)
```

---

### Stage 1: Internal testing *(Optional, Recommended First Sanity Check)*

Internal testing lets you upload your signed `.aab` and install Bülbül via Google Play on your own Android device within seconds — **even before completing Stage 2**.

1. Go to **Dashboard → Internal testing** (or **Test and release → Testing → Internal testing**).
2. Under **Testers**:
   - Click **Create email list**, name it `Internal QA`, and add your own Gmail address (plus 1–2 trusted phones if desired). Click **Save changes**.
   - Check the checkbox next to `Internal QA` and click **Save**.
3. Under **Releases**, click **Create new release**:
   - If prompted for **App signing**, keep the default **Use Google-generated key (Play App Signing)**.
   - Drag and drop your signed `app-release.aab` (from Section 2).
   - **Release name:** `1.1.0` *(or keep Play Console's auto-filled `4 (1.1.0)`)*
   - **Release notes (`az-AZ`, ≤ 500 chars):**
     ```text
     <az-AZ>
     Bülbül 1.1.0 — Böyük lüğət, IELTS məşqi və səviyyə yeniləməsi!
     • 41 tematik və bonus lüğət paketi (cəmi 3 011 söz + SM-2 ağıllı təkrar)
     • Dəqiq CEFR (A1–B2) və IELTS (< 4.0 → 6.0) səviyyə izləmə şkalası
     • 12 qısa IELTS Oxu & Dinləmə mətni (True/False/Not Given və parafraz)
     • 12 IELTS Writing Task 2 və Speaking Part 2–3 məşqi (taymer + səsli nümunə)
     • 32 CEFR A1–B2 bölməsi (160 dərs) üzrə tələffüz və cavab yoxlayıcısı təkmilləşdirildi
     </az-AZ>
     ```
   - Click **Next → Save → Start rollout to Internal testing**.
4. Go back to **Testers → How testers join your test**, copy the **Copy link** URL, open it on your Android phone, tap **Accept invite**, and install Bülbül from Google Play.
5. **Quick On-Device Smoke Test (5 min):**
   - Turn on **Airplane Mode** and launch Bülbül.
   - Complete Lesson 1.1: verify English TTS audio (`1.0x` and `0.72x` slow button), SFX/haptics, Azerbaijani diacritic tap bar (`ə ı ö ü ğ ş ç`) above the soft keyboard, status bar clearance, hardware back-button exit modal, and Profile → Share Streak Card to WhatsApp/Telegram.
   - Check **Test and release → Testing → Pre-launch report** in Play Console (populates automatically within ~30–60 min) to confirm 0 crashes and 0 ANRs.

> **Important:** Testers in **Internal testing** do **not** count toward Stage 3's 12-tester Closed testing quota. Make sure closed testers opt into the **Closed testing** link in Stage 3.

---

### Stage 2: Finish setting up your app *(Required Before Closed Testing)*

Open **Dashboard → Finish setting up your app → View tasks** and complete every item below for the **Guest-only** release:

#### A. App Content Declarations

| Play Console Task | Exact Answer for Bülbül |
|---|---|
| **Privacy policy** | `https://huseynovramilx.github.io/bulbul/privacy/` |
| **App access** | **All functionality in my app is available without any access restrictions** *(Guest mode works immediately with no login).* |
| **Ads** | **No, my app does not contain ads.** |
| **Content rating (IARC)** | Enter your email → Category: **Reference, News, or Educational** (or **All Other App Types**) → Answer **No** to violence, sexuality, profanity, drugs, gambling, public UGC, location sharing, and digital purchases → Save & Submit *(expected rating: Everyone / PEGI 3).* |
| **Target audience** | Select **13–15**, **16–17**, and **18 and over** *(do NOT select under-13 unless doing Designed for Families certification)*. For *"Could your store listing unintentionally appeal to children?"*, select **No**. |
| **News apps** | **No.** |
| **COVID-19 contact tracing / status** *(if shown)* | **My app is not a publicly available COVID-19 contact tracing or status app.** |
| **Data safety** | *"Does your app collect or share any of the required user data types?"* → **No** *(Guest-only build has Supabase & PostHog unset; progress lives only in local IndexedDB)*. Confirm **"My app does not allow users to create an account"** if prompted. |
| **Government apps** | **No.** |
| **Financial features** | **My app doesn't provide any financial features.** |
| **Health apps** | **My app does not have any health features.** |
| **Advertising ID** | **No** *(Bülbül has no ad SDKs and does not declare `AD_ID`).* |

#### B. Store Settings (`Grow users → Store presence → Store settings`)

- **App or game:** `App`
- **Category:** `Education`
- **Tags:** `Language learning`, `Education`
- **Email address:** Your public support email
- **Website:** `https://huseynovramilx.github.io/bulbul/`
- **External marketing:** Checked

#### C. Main Store Listing (`Grow users → Store presence → Main store listing`)

**Copy-Paste Metadata (`Azerbaijani – az-AZ`):**

- **App name (≤ 30 chars):**
  ```text
  Bülbül: İngilis Dili Öyrən
  ```
- **Short description (≤ 80 chars):**
  ```text
  Öz ana dilində, gündə 5 dəqiqəyə sıfırdan İngilis dili öyrən — 100% pulsuz!
  ```
- **Full description (≤ 4,000 chars):**
  ```text
  İngiliscə bülbül kimi danış! Bülbül ana dili Azərbaycan dili olan öyrəncilər üçün sıfırdan hazırlanmış pulsuz və 100% oflayn işləyən İngilis dili öyrənmə tətbiqidir.

  NİYƏ MƏHZ BÜLBÜL?
  • 100% Təbii Azərbaycan Dili: Bütün izahlar, qrammatika ipucları və tapşırıqlar Azərbaycan dilinin məntiqinə uyğun hazırlanıb.
  • Azərbaycanca → İngiliscə Dil Körpüləri:
    – SOV → SVO söz sırası («Mən alma yeyirəm» → «I eat an apple»)
    – Mütləq xəbər bağlayıcısı (am / is / are)
    – Cins əvəzlikləri («o / onun» vs. he / she / it, his / her)
    – Artikllar («alma» — an apple vs. «almanı» — the apple)
    – Fonetik körpülər (bizim «ə» səsimizlə /æ/ tələffüzü və th, w/v qeydləri)
  • 32 Tam CEFR A1–B2 Bölməsi (160 Dərs, 1 873 Tapşırıq) + 41 Tematik və Bonus Lüğət Paketi (3 011 Söz): 32 suallıq səviyyə yoxlaması, söz bankı, dinlə və qur (1.0x və 0.72x yavaş sürət), cütləri uyğunlaşdır, boşluğu doldur və klaviatura ilə yazma (ekranüstü ə, ı, ö, ü, ğ, ş, ç düymələri ilə).
  • CEFR (A1–B2) və IELTS (< 4.0 → 6.0) Hazırlıq Məşqləri: 12 qısa IELTS Oxu & Dinləmə mətni (True/False/Not Given və parafraz) və 12 IELTS Writing Task 2 & Speaking Part 2–3 məşqi (struktur planı, taymer, səsli nümunə cavab və özünüqiymətləndirmə).
  • Ağıllı SM-2 Təkrar Sistemi: Çətinlik çəkdiyin sözlər elmi aralıqlı təkrar alqoritmi ilə vaxtında qarşına çıxır.
  • Cəzasız, Fasiləsiz Öyrənmə: Səhv cavablar səni bloklamır (can/limit yoxdur) — dərsin sonunda yenidən qarşına çıxır ki, 100% mənimsəyəsən.
  • 100% Oflayn və Qeydiyyatsız: İnternet olmadan metroda, yolda və istənilən yerdə gündə cəmi 5 dəqiqə məşq et.

  Gündəlik hədəfini seç, seriyanı qoru və İngilis dilini sevərək öyrən!
  ```

**Graphics to Upload:**

| Asset | File / How to Prepare | Play Console Spec |
|---|---|---|
| **App icon** | **`public/icon-maskable-512.png`** *(use the maskable square PNG, NOT `icon-512.png` — Play Store applies its own rounded mask and expects a full-bleed square with no transparent corners)* | `512 × 512 px`, PNG, ≤ 1 MB |
| **Feature graphic** | **`store-assets/feature-graphic-1024x500.png`** *(already generated & verified)* | `1024 × 500 px`, 24-bit RGB PNG |
| **Phone screenshots** | Capture **4–8 portrait screenshots** (`1080 × 1920 px`) from your Android phone (or Chrome DevTools at `360 × 640`, DPR `3`):<br>1. Onboarding / Home screen (`/`)<br>2. Journey Timeline (`/learn`)<br>3. Active Exercise (`word_bank` or `listen_and_build`)<br>4. Grammar Tip Drawer open<br>5. Vocabulary / SM-2 Practice (`/vocabulary` or `/practice`)<br>6. Streak Share Card modal | Min 2 screenshots, 9:16 portrait, PNG/JPEG |
| **Tablet screenshots** *(optional, recommended)* | Capture 2 screenshots on a 7" / 10" emulator or DevTools (`800 × 1280`) | Improves Education tablet discovery |

Click **Save** on Main Store Listing. Return to **Dashboard** — **Finish setting up your app** should now show **Completed**, unlocking Stage 3!

---

### Stage 3: Closed testing *(12+ Opted-In Testers for 14 Continuous Days)*

This is the mandatory gate for Personal Developer Accounts created after November 13, 2023.

#### Step 3.1 — Configure & Publish the Closed Testing Release
1. Go to **Dashboard → Closed testing** (or **Test and release → Testing → Closed testing → Manage track** for **Closed testing - Alpha**).
2. **Countries / regions tab:** Click **Add countries/regions** → select **All countries/regions** (or Azerbaijan + countries where your testers live) → **Save**.
3. **Testers tab:**
   - Choose **Email lists** (or a **Google Group** — a Google Group is easiest if adding testers over time; anyone joining the group automatically qualifies!).
   - Add **16–20 real Android testers' Gmail addresses** *(always keep a 4–8 tester buffer above the 12 minimum so a single dropout never resets your 14-day clock)*.
   - **Feedback URL or email address:** Enter your email or a short Google Form link for tester feedback.
   - Click **Save changes**.
4. **Releases tab:** Click **Create new release**:
   - Either click **Add from library** (select your already-uploaded `.aab` from Internal testing) OR upload your signed `app-release.aab`.
   - Add release notes (`az-AZ`), click **Next → Save**.
5. Go to **Publishing overview** (left menu) → click **Send changes for review**.
   - Google reviews your first Closed Testing release (typically **1–3 days**).

#### Step 3.2 — Onboard Your 12+ Testers Properly
Once Play Console shows the Closed Testing release is **Available to testers**:
1. Go to **Closed testing → Manage track → Testers → How testers join your test** and copy the **Join on Android** (or **Join on the web**) link.
2. Send each tester the link with these exact 3 steps (they must use the **same Gmail account** logged into Google Play on their Android phone):
   - **Step 1:** Open the invite link and tap **"Become a tester"** (opt-in).
   - **Step 2:** Tap **"Download it on Google Play"** and install Bülbül.
   - **Step 3:** Open Bülbül every few days over the next **14 days** — complete a few lessons, test listening exercises, try the placement test, and keep the app installed & opted-in until Production is approved!
3. Watch the Dashboard counter: **"Have at least 12 testers opted-in"** → once it hits **12+**, the **14-day countdown** starts automatically.

#### Step 3.3 — Collect Real Feedback & Ship ≥ 1 Update (Crucial for Approval!)
Google frequently denies Production Access with *"More testing required"* when there is no evidence of real engagement or iteration. During the 14 days:
- Create a small WhatsApp / Telegram group or Google Form with your testers and ask them 3 concrete questions:
  1. Did English audio (`1.0x` and `0.72x` turtle speed) work clearly on your phone?
  2. Were any Azerbaijani explanations, translations, or diacritic keyboard taps awkward?
  3. Did any screen look clipped, slow, or confusing?
- Around **Day 7–10**, fix 2–4 real items from their feedback (e.g., phrasing tweak, UI spacing, audio polish, or adding static MP3s), bump `versionCode` (e.g., `2` via `-PversionCode=2` or GitHub Actions `workflow_dispatch`), and publish an update to **Closed testing**.
- Keep at least **12 testers continuously opted-in** all the way through Day 14 **and** during the Production review window.

> **Common Pitfalls That Reset or Block the 14-Day Clock:**
> - Counting testers who only joined **Internal testing** instead of **Closed testing**.
> - Having exactly 12 testers and 1 person leaves the test on Day 11 (always keep 15–20 opted in).
> - Testers opting in on the web but never installing or opening the app on Android.

---

### Stage 4: Production *(Apply for Production Access & Launch)*

Once **12+ testers have been continuously opted-in for 14 full days**, the **Apply for production** button activates on your Play Console **Dashboard**.

1. Click **Apply for production**.
2. Complete all 3 sections of the questionnaire with **specific, honest details** from your actual closed test (avoid generic answers like *"Testers liked it, no bugs found"*). Use the Bülbül templates below and fill in the `[bracketed]` specifics from your real test:

#### Part 1: About your closed test
- **How did you recruit testers / how easy was it?**
  > *Select the honest difficulty option, then explain:* We recruited `[e.g., 18]` native Azerbaijani-speaking Android users from friends, university classmates, and Azerbaijani language-learning community groups on Telegram/WhatsApp who actively want to learn beginner English.
- **Describe tester engagement (did they use all features / match production usage?):**
  > Testers used all core flows across the 14-day period on Android `[e.g., 10–16]` devices: onboarding and daily goal selection, the 32-question stratified placement check, Units 1–32 (CEFR A1–B2) interactive lessons (word bank, listening at 1.0x and 0.72x slow speed, match pairs, fill-in-the-blank, and typed input with Azerbaijani diacritics), Grammar Tip drawers, SM-2 spaced-repetition practice, vocabulary browser, offline airplane-mode usage, and native streak-card sharing. Usage closely matched expected daily 5–10 minute production sessions, though testers explored the placement check and settings screens slightly more heavily to verify edge cases.
- **Summary of feedback received and how you collected it:**
  > Feedback was collected via `[e.g., a dedicated Telegram tester group, Google Play private feedback, and the in-app answer report feature]`. Key findings included: `[list 2–4 real items you actually heard, e.g., (1) requests to clarify a specific Azerbaijani grammar tip in Unit 2, (2) TTS voice speed feedback on Samsung/Xiaomi devices, (3) minor keyboard scroll behavior on small screens]`.

#### Part 2: About your app / game
- **Who is the intended target audience?**
  > Native Azerbaijani speakers aged 13+ (students, young professionals, and adult self-learners in Azerbaijan and the global Azerbaijani diaspora) learning beginner through upper-intermediate English (CEFR A1–B2) from scratch in short daily 5–15 minute sessions.
- **How does your app provide value to users?**
  > Unlike generic English apps that lack native Azerbaijani instruction, Bülbül teaches CEFR A1–B2 English (32 units, 160 lessons, 961 lexemes, 1,873 exercises) entirely through Azerbaijani linguistic bridges—explicitly addressing SOV-to-SVO word order, mandatory `am/is/are`, gendered pronouns (`he/she/it` vs. `o`), articles (`a/an/the`), tenses, passive/causative voice, reported speech, phrasal verbs, modals, conditionals, inversion, and Azerbaijani phonetic equivalents. It works 100% offline with heart-free progression, an Azerbaijani diacritic tap bar, and SM-2 spaced repetition at zero cost and without ads.
- **How many installs do you expect in the first year?**
  > Choose a realistic range (e.g., `1,000 – 10,000` or `500 – 1,000` depending on your promotion plan).

#### Part 3: About your production readiness
- **What changes did you make based on what you learned during closed testing?**
  > Based on tester feedback, we shipped `[e.g., 2]` closed-testing updates (`versionCode 2` and `3`): `[list the real concrete fixes you made during Days 1–14, e.g., refined grammar explanations in Lesson X, improved keyboard scrolling on small displays, expanded accepted grader synonyms reported by testers, and verified audio playback across devices]`.
- **How did you decide that your app is ready for production?**
  > We verified readiness against four criteria: (1) all bugs and UX issues raised by our `[18]` closed testers were fixed and re-tested on the latest closed-testing build; (2) Google Play's Pre-launch report and Android Vitals showed 0 crashes and 0 ANRs across tested devices; (3) offline airplane-mode persistence, Android 16 (API 36) edge-to-edge layout, and hardware back-button handling were verified on physical devices; and (4) no new critical issues were reported during the final days of closed testing.

3. Click **Apply** and wait for Google's decision (usually **2–7 days** via email).
4. **Once Production Access is Approved — Launch!**
   - Go to **Test and release → Production → Countries/regions** → select **All countries/regions** (or Azerbaijan + key diaspora regions) → **Save**.
   - Click **Closed testing → Manage track → Promote release → Production** (promotes your verified `.aab` directly with zero re-upload!).
   - Choose a **Staged rollout** (e.g., **20%** → monitor Android Vitals for 48h → **50%** → **100%**).
   - Go to **Publishing overview → Send changes for review**. Once approved, **Bülbül** is live on Google Play!

---

## 4. Enabling Cloud Sync in v1.1 (Supabase Ready)

All client-side code and SQL migrations are already wired for v1.1:
1. Run `supabase/migrations/001_initial_schema.sql`, `002_expand_unlocked_unit.sql`, and `003_account_deletion.sql` in your Supabase project.
2. Add `az.bulbul.app://auth-callback` to Supabase Dashboard → **Authentication → URL Configuration → Redirect URLs**.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in GitHub Actions Secrets.
4. Update the Play Console Data Safety form to declare Email + App Activity (encrypted in transit) and link `https://huseynovramilx.github.io/bulbul/delete-account/`.
