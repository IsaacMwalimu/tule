# Tule

**Tule nini leo?** A mobile app that suggests what to eat, for people in Kenya. Pick a meal by mood, budget, cooking time or what you already have at home, plan a whole week or month with a shopping list, keep an eye on your week across the five Kenyan food groups, or let the app pick for you.

Built with Expo (SDK 58), TypeScript and Expo Router. Runs in Expo Go on Android and iPhone.

`tule-prototype.html` is the HTML prototype the app was built from. Open it in any browser.

---

## Run it on your phone

You need [Node.js](https://nodejs.org) (version 20 or newer) on your computer and the **Expo Go** app on your phone ([Android](https://play.google.com/store/apps/details?id=host.exp.exponent), [iPhone](https://apps.apple.com/app/expo-go/id982107779)).

```bash
npm install
npx expo start
```

A QR code appears in the terminal.

- **Android:** open Expo Go and tap **Scan QR code**.
- **iPhone:** open the Camera app, point it at the QR code and tap the banner.

Your phone and computer must be on the same Wi-Fi. If the phone cannot connect (common on office or public Wi-Fi), run `npx expo start --tunnel` instead.

## Run it on your laptop

In a web browser (quickest):

```bash
npx expo start --web
```

This opens the app at http://localhost:8081. Narrow the window, or open your browser's device toolbar (F12, then Ctrl+Shift+M) to see it at phone size. The web version is for trying the app out. Some details differ from a real phone, such as the animations and the switch style.

As a real Android phone on screen: install [Android Studio](https://developer.android.com/studio), create a virtual device in its Device Manager and start it, then run `npx expo start` and press `a`. Expo installs Expo Go on the emulator and opens the app.

## Checks

```bash
npx tsc --noEmit     # typecheck
npx expo-doctor      # dependency and config checks
```

## Project layout

```
src/
  app/                 Screens (Expo Router, file-based)
    _layout.tsx        Fonts, splash, onboarding guard, toast
    onboarding.tsx     First launch: diet and Kenyan-first
    (tabs)/            Home, Find, Week, Pick, Saved
    results.tsx        Ranked list
    meal/[id].tsx      Meal detail and "I ate this"
    plan.tsx           Week or month meal plan (setup and plan view)
    shopping.tsx       Shopping list for one week of the plan
  components/          Plate, Chip, Segmented, Button, MealRow, LogSheet, ...
  data/
    meals.ts           All 175 meals (154 everyday + 21 treats)
    photos.ts          Meal photo map and photo credits (generated)
    constants.ts       Colours, fonts, moods, diets, budgets, times, food groups, dish of the day
    types.ts
  lib/
    match.ts           fits(), score(), rank(), week balance
    planner.ts         Week and month plan generator, swaps, shopping list
    plate.ts           Enamel plate SVG generator
    store.ts           zustand stores (persisted settings, saved, log)
    dates.ts           Local dates, greeting, default meal type
    dishOfTheDay.ts    "Kenya is eating today" (sample data, swap for real data here)
assets/meals/          Meal photos, 800x600 WebP, from Wikimedia Commons
store/                 Google Play icon and feature graphic, listing copy
PRIVACY.md             Privacy policy (host it before publishing)
```

## Things to review before launch

- **Food group targets** in `src/data/constants.ts` follow the frequencies in Kenya's 2017 National Guidelines for Healthy Diets and Physical Activity. A qualified nutritionist should still sign them off.
- **Meal costs** in `src/data/meals.ts` are rough KSh estimates per person. Users can set their own staple prices (My prices), and costs follow them. Check the default prices in `src/data/food.ts`, and the per-person amounts used for shopping lists.
- **Kiswahili** text in `src/data/sw.ts` should be checked by a native speaker. Recipe steps and meal names are still in English.
- **Seasons** in `src/data/seasons.ts`: mango and avocado months are sourced; maize and greens are approximate.
- **Meal photos** were matched by eye from Wikimedia Commons, and each one was checked against its meal's name, description and ingredients. A photo is only used when it shows the whole meal as described. Anything partial uses the drawing. Look through them once, and swap any that don't look like the dish as people make it in Kenya.
- **"Kenya is eating today"** shows sample percentages, labelled as such in the app. Replace `getDishOfTheDay()` in `src/lib/dishOfTheDay.ts` once you collect real logs.

## Features added in v1.1

| Feature | Where | Code |
|---|---|---|
| Household size and shopping amounts | Onboarding, Settings, Shopping list | `src/data/food.ts` (amounts), `src/lib/quantity.ts` |
| Your own prices | Settings → My prices | `src/data/food.ts` (staples), `src/lib/cost.ts` |
| Weekly household budget | Plan setup | `dailyMax()` and `cheapestWeek()` in `src/lib/planner.ts` |
| Share shopping list | Shopping list → Share | React Native `Share` |
| Kiswahili | Settings → Language, onboarding | `src/lib/i18n.ts`, `src/data/sw.ts` |
| Daily reminder | Settings → Daily reminder | `src/lib/reminders.ts` (local notification, not on web) |
| Send today's meals on WhatsApp | Home, Plan, and the reminder's "Send on WhatsApp" button | `src/lib/shareToday.ts` (opens WhatsApp with the message ready; no server) |
| Cook once, eat twice | Plan setup, meal page tip | `src/data/leftovers.ts`, planner |
| Pantry memory | Find → What do you have at home | `useUiStore` persists `have` |
| Nutrition guidance | Week tab, About | `FOOD_GROUPS` in `src/data/constants.ts` |
| In season now | Home | `src/data/seasons.ts` |
| My recipes, with photo | Saved tab, Settings | `src/app/recipe.tsx`, `src/lib/photos.ts` |

To translate a new string, wrap it in `t('...')` and add the Kiswahili to `src/data/sw.ts`. Missing translations show in English.

## Account and backup (optional, Firebase)

Tule works fully offline. Signing in is optional and only backs up and restores data
(settings, prices, saved meals, logged meals, plan and own recipes; recipe photos stay on the phone).
Without the Firebase values below, the app shows no account features at all.

Code: `src/lib/firebase.ts` (setup), `src/lib/account.ts` (sign-in, merge and sync),
`src/app/account.tsx` (screen). Data lives in Firestore at `users/{uid}` as one JSON string.

1. Create a project at https://console.firebase.google.com and add a **Web app**.
2. **Authentication → Sign-in method:** enable Email/Password, Google and Apple.
3. **Firestore Database:** create it, then paste `firestore.rules` into the Rules tab and publish.
4. Copy `.env.example` to `.env.local` and fill in the web app's config values.
   Restart `npx expo start`. Email sign-in now works, including in Expo Go.
5. **Google and Apple sign-in need an installed build** (`eas build --profile development`); they are hidden in Expo Go.
   - Google: add an iOS app (bundle ID `com.tulenini.app`) and an Android app (package `com.tulenini.app`,
     with the SHA-1 from `eas credentials`) to the Firebase project. Set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`,
     and from the iOS app's `GoogleService-Info.plist` set `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` (CLIENT_ID)
     and `EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME` (REVERSED_CLIENT_ID).
   - Apple: needs a paid Apple Developer account. `app.json` already turns on the Sign in with Apple capability.
6. EAS builds do not read `.env.local`. Add the same variables with `npx eas-cli@latest env:create`
   (or the Environment variables page on expo.dev) for each build environment.

App Store and Play Store notes: the in-app **Delete account** button (required by both stores) removes the
account and its backup. `PRIVACY.md` describes the backup; update the stores' privacy forms to match
(email address and user content, linked to the user, not used for tracking).

## Meal photos

Most meals have a real photo in `assets/meals/<meal id>.webp`. Meals without one fall back to the drawn plate. Every photo comes from Wikimedia Commons under an open licence (CC0, public domain, CC BY or CC BY-SA). The photographer and licence are listed in `src/data/photos.ts` and shown under the photo on the meal page, and tapping that line opens the original. **Keep the credit line.** It is what the licences require.

To add or swap a photo:
1. Save an 800x600 WebP as `assets/meals/<meal id>.webp`.
2. Add a line for it in `src/data/photos.ts` with the author, licence and source page. Your own photos need a credit too, for example `author: "Tule"`, `license: "All rights reserved"`.

Meals that still use the drawing (39): Fried eggs and toast, Sweet potatoes and chai, Spanish omelette and avocado, Mahamri and chai, Chapati and ndengu, Cabbage, potato and rice, Kamande and rice, Matumbo fry and ugali, Maharagwe ya nazi and chapati, Ugali, sukuma and egg, Bean and avocado bowl, Mango with chilli and salt, Smokie pasua, Chapati and chai, Rolex, Egg and tomato sandwich, Ugali and mala, Mrenda and ugali, Wali wa nazi and beans, Fried liver and ugali, Banana and groundnuts, Sweet potatoes and boiled eggs, Arrowroots and avocado, Scrambled eggs and chapati, Mahamri and mbaazi, Terere and ugali, Saga and ugali, Pumpkin leaves and ugali, Chicken wet fry and ugali, Matoke and beef stew, Vegetable spaghetti, Nile perch, potatoes and greens, Beans and sweet potatoes, Cabbage, egg and rice, Yoghurt and banana, Sweet potatoes and avocado, Morning fruit bowl, Oats with banana and peanut butter, Githeri fry. These are good candidates for your own photos.

## Publishing to Google Play

The short version is below. `store/PLAY_STORE.md` has the full checklist, the listing text and the Data safety answers.

1. **Choose your package name.** `app.json` uses `com.tulenini.app`. Change `android.package` (and `ios.bundleIdentifier`) to a name you own **before the first upload**. It can never be changed afterwards.
2. **Create accounts:** a free [Expo account](https://expo.dev/signup) and a [Google Play developer account](https://play.google.com/console/signup) (one-off USD 25 fee).
3. **Link the project to Expo:**
   ```bash
   npx eas-cli@latest login
   npx eas-cli@latest init
   ```
4. **Test build (APK you can install directly):**
   ```bash
   npx eas-cli@latest build --platform android --profile preview
   ```
5. **Store build (AAB for Google Play):**
   ```bash
   npx eas-cli@latest build --platform android --profile production
   ```
   Expo creates and stores the signing key for you. The version code goes up by one with every production build.
6. **Upload:** in Play Console, create the app, then upload the `.aab` to **Testing → Internal testing**. After that, `npx eas-cli@latest submit --platform android` can upload future builds for you (it needs a Google service account key; see `store/PLAY_STORE.md`).

New personal developer accounts must run a **closed test with at least 12 testers for 14 days** before Google lets them publish to production.
