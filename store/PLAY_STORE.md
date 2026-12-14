# Google Play launch kit

Everything needed to publish Tule on Google Play: the release steps, the listing copy, the graphics, and answers for the Play Console forms.

## 1. Before the first upload

- [ ] **Package name.** Set `android.package` in `app.json` to a name you own, for example `ke.co.yourcompany.tule` or `com.yourname.tule`. It can never be changed after the first upload. It is currently `com.tulenini.app`.
- [ ] **Support email.** Replace `[your support email]` in `PRIVACY.md`.
- [ ] **Host the privacy policy.** Play needs a public URL. Free options: GitHub Pages, Google Sites or Notion. Paste the text of `PRIVACY.md`.
- [ ] **Nutrition review.** A nutritionist reviews the food group targets in `src/data/constants.ts`.
- [ ] **Prices.** Check the KSh costs in `src/data/meals.ts`.
- [ ] **Photo check.** Look through `assets/meals/` and swap any photo that doesn't match the dish. Keep the credit line on the meal page, because the photo licences require it.
- [ ] **Test on a real phone** with the preview APK (`npx eas-cli@latest build -p android --profile preview`).

## 2. Build and upload

```bash
npx eas-cli@latest login
npx eas-cli@latest init                                   # once: links the project to your Expo account
npx eas-cli@latest build -p android --profile production  # makes the .aab
```

In [Play Console](https://play.google.com/console):

1. **Create app**: name *Tule*, default language English (United Kingdom), *App*, *Free*.
2. Complete **Set up your app** (the forms below).
3. **Testing → Internal testing → Create new release**, upload the `.aab`, and add yourself as a tester.
4. New personal accounts: run **Closed testing** with at least 12 testers for 14 days, then apply for production access.
5. **Production → Create new release** when you're ready.

Optional, automatic uploads: create a Google Cloud service account with access to your Play app, download its JSON key, then run `npx eas-cli@latest submit -p android` (the `eas.json` submit profile uploads to the internal track as a draft). Never commit the key; `*.json` keys belong outside the repo.

## 3. Store listing

**App name** (max 30): `Tule: what to eat today`

**Short description** (max 80):
`Meal ideas and weekly or monthly meal plans for Kenya, on any budget.`

**Full description** (max 4000):

```
Tule nini leo? Stop asking and start cooking.

Tule suggests what to eat, made for Kenya. Tell it how you feel, what you can spend, how much time you have, or what is already in the kitchen, and it ranks over 140 meals for you, from ugali and sukuma to pilau, githeri, matoke and a Saturday nyama choma.

FIND A MEAL
• Breakfast, lunch, dinner or a snack
• By mood: comforting, light, spicy, hearty, quick, fresh, or treat yourself
• By budget: from under KSh 100
• By time: from under 15 minutes
• Type what you have at home and see what you can make, plus what to buy

PLAN YOUR WEEK OR MONTH
• Get a balanced meal plan for 7 or 30 days in one tap
• Set a daily budget, or one weekly budget for the whole household
• Cook once, eat twice: big dinners become tomorrow's lunch
• Swap any meal you don't fancy
• A shopping list with real amounts for your household, ticks as you buy, and one tap to share on WhatsApp or SMS
• One Saturday treat, if you like

YOUR PRICES, YOUR KITCHEN
• Enter what unga, sukuma, tomatoes, beef and other staples cost where you shop, and every meal cost follows
• Tule remembers what you have at home and suggests meals that use it
• Add your own family recipes, with a photo
• See what is in season this month
• English or Kiswahili
• An optional daily "Tule nini leo?" reminder

BALANCE YOUR WEEK
• Log what you ate with one tap
• See your week across the five Kenyan food groups: starches, proteins, vegetables, fruit, milk and dairy
• Get meals that fill the gaps, without repeating yesterday

CAN'T DECIDE?
• Tap Pick for me and Tule chooses for you

MADE FOR YOU
• Vegetarian, vegan, gluten-free and halal settings
• Kenyan dishes first, if you like
• Clear steps and an ingredient list for every meal
• Save your favourites

PRIVATE BY DESIGN
No account, no ads, no tracking. Everything stays on your phone.

Tule is a guide, not medical advice. It does not count calories.
```

**Category:** Food & Drink
**Tags:** Recipes, Meal planning
**Contact email:** your support email
**Privacy policy:** the URL where you host `PRIVACY.md`

## 4. Graphics

| Asset | Requirement | File |
|---|---|---|
| App icon | 512 × 512 PNG | `store/play-icon-512.png` |
| Feature graphic | 1024 × 500 PNG/JPG | `store/feature-graphic-1024x500.png` |
| Phone screenshots | 2 to 8, 16:9 or 9:16, at least 1080 px on the short side recommended | Take them on a phone running the preview build: Home, Find, Results, Meal, Week, Pick |

## 5. App content forms

**Privacy policy:** your hosted URL.

**Ads:** No, the app does not contain ads.

**App access:** All functionality is available without special access.

**Content rating questionnaire:** Category *Reference, News, or Educational* (or *All other app types*). Answer **No** to violence, sexual content, language, controlled substances, gambling and user interaction. There is no user-generated content, chat or sharing. The expected rating is *Everyone / PEGI 3*.

**Target audience:** 18 and over (or 13 and over). Choosing ages under 13 brings in the Families policy, which isn't needed here.

**News app:** No.

**Health apps declaration:** if asked, choose *Nutrition and weight management* only if Play requires a selection for food logging. Tule does not track calories or weight, so *None* is usually correct.

**Government app:** No. **Financial features:** None.

**Data safety:**

- Does your app collect or share any of the required user data types? **No.**
  This stays true with v1.1: household size, prices, pantry, custom recipes and recipe photos are all stored on the device only, and the daily reminder is a local notification.
  (Everything is stored on the device only. Google's definition of "collect" means sent off the device, so on-device storage does not count.)
- Is all user data encrypted in transit? Not applicable, because no data is transmitted.
- Do you provide a way for users to request that their data be deleted? Data lives only on the device and is removed by uninstalling or clearing app storage.

**Permissions in v1.1:** `POST_NOTIFICATIONS` (asked only when the user turns on the daily reminder). Photo, video, audio, camera and microphone permissions are blocked in `app.json` (`android.blockedPermissions`), because recipe photos use the system photo picker, which needs no permission. This avoids Google Play's Photo and Video Permissions declaration.

If you later add real "Kenya is eating today" data from user logs, update the Data safety form and `PRIVACY.md` **before** shipping that version.

## 6. Every new release

1. Make changes, run `npx tsc --noEmit` and `npx expo-doctor`.
2. Bump `version` in `app.json` (for example 1.0.0 → 1.1.0). The Android version code increases automatically.
3. `npx eas-cli@latest build -p android --profile production`
4. Upload to a testing track, check it, then promote to production.
