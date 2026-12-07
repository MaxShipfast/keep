# Keep — App Store submission pack

Everything App Store Connect asks for, in the order you meet it. Copy each field verbatim; every
length was checked against Apple's limits on 28 Sep 2026, and again for the 1.1.0 copy on 2 Oct 2026
and the 1.1.1 copy on 3 Dec 2026.

## 1. App Information (App Store Connect → your app → General → App Information)

| Field | Value |
|---|---|
| Name (2–30 chars) | `Keep: GLP-1 Protein Tracker` (27) |
| Subtitle (≤30) | `Muscle, meal scan & shot log` (28; 1.1.0 had `Shot log, strength & meal scan`) |
| Primary category | Health & Fitness |
| Secondary category | Food & Drink |
| Content rights | Does not contain, show, or access third-party content |
| Age rating | 13+ (answers in section 8) |
| Regulated medical device | **No** (required for new Health & Fitness apps in the US, UK and EEA since 26 Mar 2026) |

App Store Connect already shows this name. It can only change while a version is being prepared.

**Sections 1, 2 and the 1.1 review notes are pushed by EAS.** Edit the text in this file, then run
`node scripts/store-config.mjs` (it checks every limit and writes `store.config.json`) and
`eas metadata:push --non-interactive`. EAS signs in with the App Store Connect API key it stores, so
no Apple login is needed. App Privacy (section 11) and the review attachment can't be set through
the API, so they stay manual.

## 2. Version page (Distribution → iOS App → 1.1.1)

### Promotional text (≤170, editable any time without review)

```
Up to 40% of weight lost on a GLP-1 can be lean mass. Keep Pro helps protect yours with a protein plan, meal scans and strength workouts. Subscription required.
```

### Keywords (≤100 bytes, each keyword longer than two characters)

```
semaglutide,tirzepatide,glp1,weight,loss,injection,strength,women,workout,food,diet,pill,fat
```

92 bytes, from the 1.1.1 research (`keep-launch/research/apple-ads-aso.md`, section 7). `muscle` moved
into the subtitle, and `calorie`, `lean` and `nausea` made room for `strength`, `women` and `fat`.
`dose` stays out: the guideline 1.4.2 rejection was about doses, and its fix removed the word.
No word repeats the name or subtitle (Apple already indexes those). Drug brand names
(Ozempic, Wegovy, Mounjaro, Zepbound) are deliberately left out: they are trademarks, and Apple
forbids trademarked terms and other companies' names in keywords (guideline 2.3.7). They appear
only descriptively in the description, with ® and an attribution line.

### Description (≤4,000, plain text)

```
Up to 40% of the weight lost on GLP-1 medication can be lean mass, including muscle. Keep is the companion app for people taking semaglutide or tirzepatide, including Ozempic®, Wegovy®, Mounjaro® and Zepbound®. It helps you protect the muscle behind your strength and metabolism while the weight comes off.

A Keep Pro subscription is required to use Keep. Every feature below is part of Keep Pro.

A PLAN BUILT AROUND YOU
Answer seven quick questions about your medication, your shot day or pill time, your body and your training. Keep sets a daily protein goal from published nutrition guidance, based on your weight, height and training, a calorie target that never drops below recommended minimums, and a protein amount per meal sized for a smaller appetite.

SNAP ANY MEAL
Point your camera at your plate or pick a photo. Keep estimates protein, calories and carbs in seconds and shows how far the meal gets you toward today's goal. Adjust the portion, edit the numbers, and save favorites to My foods for one-tap logging.

STRENGTH PLANS FOR GLP-1 USERS
Pick home or gym and one of three levels. Two short full-body workouts alternate through the week, guided set by set with rest timers and easier versions of every move.

A MONTHLY MUSCLE CHECK
Every four weeks, a 30-second chair stand, push-ups and an optional waist measure show if your strength is holding while the scale goes down.

SHOTS, PILLS AND SIDE EFFECTS
Log each shot or pill in a tap. A body map shows where recent shots went, so you can rotate. On the Wegovy® pill, a timer counts down the wait before you eat. A quick daily check-in tracks nausea, constipation, tiredness and more, shows when symptoms tend to follow your shot, and suggests gentle, protein-rich foods for queasy days.

READY FOR YOUR DOCTOR
Make a one-page PDF of your doses, weight, side effects, protein and strength checks, plus your questions, to share by email, AirDrop or print.

MUSCLE GUARD SCORE AND STREAKS
One weekly score built from your protein, strength sessions and pace of weight loss. Build a daily protein streak and earn Bronze, Silver and Gold shields. Your streak never breaks on shot day, when appetite often dips.

WHEN YOU STOP OR TAPER
Maintenance mode moves your calories to maintenance, keeps protein and strength going, and flags it early if your weight starts to climb.

PRIVATE BY DESIGN
Create an account with Apple, Google or email: your plan and logs are backed up and come back on any new phone. With your permission, meal photos are sent securely to OpenAI for analysis. Keep doesn't store your photos, and they aren't used to train AI models.

Keep provides general nutrition and fitness tracking and is not medical advice. It never calculates or suggests a medication dose. Always follow your prescriber's instructions for your medication, diet and exercise.

KEEP PRO SUBSCRIPTION (REQUIRED)
Keep requires a Keep Pro subscription: yearly with a free trial, monthly or weekly. Prices are shown in the app before you buy and may vary by country.
- Payment is charged to your Apple ID account at confirmation of purchase, or when a free trial ends.
- Subscriptions renew automatically unless cancelled at least 24 hours before the end of the current period. Your account is charged for renewal within 24 hours before the end of the current period.
- Manage or cancel anytime in your Apple ID account settings (Settings > your name > Subscriptions). Any unused portion of a free trial is forfeited when you purchase a subscription.

Terms of Use (EULA): https://keep-scan.shipfastvc.workers.dev/terms
Privacy Policy: https://keep-scan.shipfastvc.workers.dev/privacy
Support: https://keep-scan.shipfastvc.workers.dev/support

Ozempic® and Wegovy® are registered trademarks of Novo Nordisk A/S. Mounjaro® and Zepbound® are registered trademarks of Eli Lilly and Company. Keep is not affiliated with or endorsed by either company.
```

### URLs

| Field | Value |
|---|---|
| Support URL | `https://keep-scan.shipfastvc.workers.dev/support` |
| Marketing URL | leave empty |
| Privacy Policy URL (App Privacy section) | `https://keep-scan.shipfastvc.workers.dev/privacy` |

### Other version fields

| Field | Value |
|---|---|
| Copyright | `2026 Shipfast VC` (as already set in App Store Connect) |
| What's New | the 1.1.1 text below (`store-config.mjs` sends it) |
| Build | the newest 1.1.1 build |
| Version release | Manually release (recommended, so you pick launch day) |

### What's New (1.1.1)

```
- Got an offer code? Tap "Have a code?" on the Keep Pro screen to redeem it. Keep Pro now unlocks as soon as the code is redeemed, with no need to restore.
- You can now rate Keep from Settings.
- Small fixes and improvements.
```

### What's New (1.1.0)

```
Keep 1.1 is our biggest update yet.
- A fresh, lighter look and a new app icon.
- Strength plans for home or gym, with a guided workout player. The screen stays on, and timers keep time even if your phone locks.
- A monthly muscle check: chair stands, push-ups and waist, next to your weight.
- Log shots and pills, with a body map of your recent injection sites.
- Daily side-effect check-ins that spot patterns, plus gentle meal ideas for queasy days.
- A one-page doctor visit report you can share as a PDF.
- Maintenance mode for when you stop or taper.
- Scan from your photo library, adjust portions and save foods for one-tap logging.
- An optional account with Sign in with Apple or Google, to back up your plan.
- A shareable progress card that never uses body photos.
```

### Screenshots (one iPhone set is enough)

`eas metadata:push` uploads both sets in this order and replaces the screenshots already on the
listing (they're listed in `store.config.json`):

- **iPhone 6.9" Display** (`APP_IPHONE_67`): `store-screenshots/01…08.png` (1320×2868)
- **iPhone 6.5" Display** (`APP_IPHONE_65`): `store-screenshots/6.5-inch/01…08.png` (1284×2778).
  The 6.5" slot rejects 6.9" files with a "dimensions are wrong" error.

All are opaque RGB PNGs made from real screens of the app (light theme, a sample user; see
`store-screenshots/generator/README.md`). The 1.1.1 captures of Today, the meal scan, the muscle
check and the doctor report come from the web preview laid out as an iPhone 17
(`capture-web.mjs`), because this Mac has no iOS simulator runtime. The other screens are iPhone 17
simulator captures from 1.1.0. App Store Connect scales them down for every smaller iPhone. No iPad
set is needed (`supportsTablet: false`).

| # | Caption | Screen shown |
|---|---|---|
| 1 | GLP-1 Protein Tracker | Today: protein ring (84/106g), with the shot-logged and strength cards enlarged |
| 2 | Works with any GLP-1. | Semaglutide, tirzepatide, orforglipron or "Something else", over the Meds tab |
| 3 | Help protect your muscle. | Choose your plan (home or gym, three levels), with today's protein ring enlarged |
| 4 | See the protein in any meal. | Scan of a salmon poke bowl, with the macros and "Goal hit" enlarged |
| 5 | Track strength, not just weight. | Monthly muscle check: chair stands 12 → 15 next to weight |
| 6 | Get ahead of queasy days. | Gentle protein for a nausea day, with the week's check-ins and pattern |
| 7 | Walk in prepared. | The one-page doctor visit report beside the report screen |
| 8 | Every win, in one place. | Progress: weight, muscle check, Muscle Guard 83, streak |

This is the 1.1.1 order from `keep-launch/research/apple-ads-aso.md` §7.4. Search results show only
the first three, so 1–3 say what Keep is, that it fits any GLP-1, and that it helps protect muscle.
1.1.0's slide 5 ("Never guess your next site") left the listing on 16 Nov 2026: it showed the
suggested next site, which went in the guideline 1.4.2 fix.
Only the light look is current. The bold blue set in the generator is still 1.1.0's, so run
`node benefit.mjs bold` before `node export.mjs final-bold`. Drug brand names never appear: the
Meds screens and the report use a generic medication name ("Tirzepatide"), and slide 2 names each
GLP-1 by what it contains.
The exercise pictures (RepDB) are kept out of the screenshots: RepDB's free licence covers use
inside the app, so ask support@repdb.co before showing them in store marketing.

## 3. App Review Information

For version 1.1.0, use the review notes in section 11; the text below was for 1.0.1.

Sign-in required: **Yes** for 1.1.0 (Keep needs an account): create a demo account in the app with an email and password, and type both into Sign-In Information. Contact: your name, phone, and `info@shipfast.agency`.

Apple asked (29 Sep 2026) for a screen recording plus the six answers below, both in a reply and
in the **Notes** field for every future submission. Keep this text in Notes (3346 of 4,000
characters) and attach the recording under App Review Information → Attachment.

```
Hello, and thank you for reviewing Keep. Here is the information you requested. We have also added it to the App Review Notes.

1. Screen recording
Attached is a screen recording from an iPhone running the latest iOS, using the submitted build (1.0.1, build 6). It starts at app launch and shows onboarding, the Keep Pro subscription purchase, meal scanning and logging, the Muscle Guard score, streaks, and Settings. Keep has no account registration or login and no user-generated content, so there are no account, deletion, or reporting flows to show.

2. Purpose and audience
Keep is a nutrition tracker for adults taking GLP-1 weight-loss medications (semaglutide or tirzepatide). These medications suppress appetite, and studies report that up to 40% of the weight lost can be lean mass. Keep helps users eat enough protein to protect muscle: it sets a personal daily protein target from published guidance (1.4 g per kg of body weight), estimates the protein in a meal from a photo, and sums up weekly habits (protein, strength training, rate of weight loss) in one score. It is informational only. It does not diagnose, treat, or give medication or dosing advice, and it reminds users to follow their prescriber.

3. How to review (no login needed)
- Launch the app and answer the five setup questions (any answers work).
- After the plan and the 12-week projection, the Keep Pro paywall appears. Subscribe with a Sandbox account: keep_pro_yearly has a 3-day free trial, keep_pro_weekly has none. "Restore purchase" is on the same screen.
- On the home screen, tap "Scan a meal" and allow camera access. The first time you tap the shutter, Keep asks permission to send the photo to OpenAI for analysis; tap Allow. Point the camera at any food (a photo of food on another screen also works). Without food, tap "Type it instead" to log a meal by hand.
- Tap the Muscle Guard card for the score breakdown, and the streak card for streaks.
- Settings has subscription management, the privacy policy, and the terms of use.
No credentials or sample files are needed.

4. External services
- Apple In-App Purchase (StoreKit): payment for the Keep Pro subscription.
- RevenueCat: manages subscription status.
- OpenAI API: estimates nutrition from meal photos. After the user allows it, the photo goes from the app to our own server and then to OpenAI. We don't store photos, and they aren't used to train AI models.
- Cloudflare Workers: our server for scan requests, and hosting for the privacy policy, terms, and support pages.
Keep has no accounts, analytics, or advertising SDKs. All other data stays on the device.

5. Regional differences
The app works the same in every region. It is English only. The weight unit defaults to pounds or kilograms based on the device region, and users can pick either during setup. Apple sets subscription prices per storefront.

6. Regulated industry and third-party material
Keep is a consumer nutrition-tracking app, not a healthcare service. It is not a medical device (declared in App Store Connect), and it does not provide diagnosis, treatment, prescriptions, or dosing guidance, or sell or supply medication. Medication names appear only so users can say which medication they take. Keep is not affiliated with Novo Nordisk or Eli Lilly and uses no third-party logos or licensed content.

Thank you.
```

Recording checklist (physical iPhone on the latest iOS, the same build as the submission):
delete the app, reinstall it from TestFlight, start Screen Recording, then launch Keep. Show the
setup questions, plan, projection, paywall, the sandbox purchase, a meal scan (camera permission,
the "Scan with AI?" prompt, the result, logging it), the Muscle Guard and streak screens, and
Settings.

## 4. In-app purchases (Monetization → Subscriptions → "Keep Pro" group)

| | Yearly | Yearly, 7-day trial (1.1.0) | Monthly (1.1.0) | Weekly |
|---|---|---|---|---|
| Product ID | `keep_pro_yearly` | `keep_pro_yearly_7d` | `keep_pro_monthly` | `keep_pro_weekly` |
| Reference name | Keep Pro Yearly | Keep Pro Yearly 7-day trial | Keep Pro Monthly | Keep Pro Weekly |
| Duration | 1 year | 1 year | 1 month | 1 week |
| Price | $49.99 | $49.99 | $14.99 | $6.99 |
| Introductory offer | Free trial, 3 days, new subscribers | Free trial, 1 week, new subscribers | none | none |
| Display name | `Keep Pro Yearly` | `Keep Pro Yearly` | `Keep Pro Monthly` | `Keep Pro Weekly` |
| Description | `Full access: scans, score, streaks` | `Full access: scans, score, streaks` | `Full access: scans, score, streaks` | `Full access: scans, score, streaks` |
| Review screenshot | `review-shot-yearly.png` (640×920) | `store-screenshots/review/review-shot-yearly-7d.png` | `store-screenshots/review/review-shot-monthly.png` | `review-shot-weekly.png` (640×920) |

Subscription group display name: `Keep Pro`. All four go in this one group; put them on the same
subscription level, since they unlock the same Keep Pro and only differ in length. Each must show
**Ready to Submit** and be added to the version you submit (the "In-App Purchases and Subscriptions"
box on the version page). A first subscription can only be approved together with an app version.

**State on 2 Oct 2026:** Weekly ($6.99, level 1), Yearly ($49.99, 3-day free trial, level 2) and
Monthly ($14.99, no trial, level 3; created through the App Store Connect API with Apple's equalized
prices in the same 175 countries) are Ready to Submit, and 1.1.0 goes to review with all three. The
7-day Yearly waits for the trial test: a product that only sits in a test offering can't be found by
App Review, so create it and run `node scripts/revenuecat-setup.mjs --trial-test --apply` after 1.1.0
is approved.

`keep_pro_yearly_7d` is only sold through the RevenueCat offering `trial_7d`, the test side of the
3-day vs 7-day trial experiment. `scripts/revenuecat-setup.mjs` adds both new products, the Monthly
package and that offering in RevenueCat. Start the experiment only after both products are approved
and 1.1.0 is live, because older builds don't know the Monthly plan.

## 5. Pricing and availability

Price: **Free** (revenue comes from the subscription). Availability: all countries and regions.
The app is English-only, which is fine.

## 6. App Privacy (the "nutrition label")

Privacy Policy URL: `https://keep-scan.shipfastvc.workers.dev/privacy`

"Do you or your third-party partners collect data from this app?" → **Yes**. Declare exactly two
data types:

| Data type | Collected because | Purposes | Linked to the user? | Used for tracking? |
|---|---|---|---|---|
| Photos or Videos | Meal photos go to OpenAI, which may keep API inputs up to 30 days for abuse monitoring, so they don't qualify as "transient" | App Functionality | No | No |
| Purchases → Purchase History | RevenueCat records subscription state under an anonymous ID | App Functionality, Analytics (RevenueCat's own guidance) | No | No |

Everything else is **not collected**:
- Health & Fitness: weight, meals, lifts and scores never leave the phone, and the scan request
  contains only the photo.
- Contact info and identifiers: there are no accounts, and RevenueCat uses its anonymous ID.
- Usage data and diagnostics: the production build ships without the PostHog key, so no analytics
  SDK runs.

The label will read "Data Not Linked to You: Photos or Videos, Purchases". If you later turn on
PostHog or account sync, update this label and the privacy policy first.

## 7. Content rights and export compliance

- Content rights: the app doesn't show third-party content.
- Encryption: standard HTTPS only, which is exempt. If asked, answer "None of the algorithms
  mentioned above".

## 8. Age rating answers (App Information → Age Rating → Edit)

| Question | Answer |
|---|---|
| Parental controls / age assurance | No / No |
| Unrestricted web access | No (links open in Safari, not an in-app browser) |
| User-generated content, messaging, social media features | No |
| Advertising | No |
| Profanity, horror, violence, sexual content, gambling, contests | None |
| Alcohol, tobacco, or drug use or references | None (prescription medication is covered by the medical question below) |
| Medical or treatment information | **Infrequent** (shot-day appetite tips around a prescription medication) |
| Health or wellness topics | **Yes** (protein tracking and nutrition) |

Result: **13+**. The honest reading of "infrequent medical information" costs nothing here, since
everyone on a GLP-1 prescription is an adult. Don't pick "Frequent": that means 16+, and Keep
doesn't give treatment guidance. The Terms of Use set no minimum age, so no override is needed.

## 9. Before you press Submit

For 1.1.1:

1. Build when you can test it the same day: `eas build -p ios --profile production --auto-submit`
   (no `--what-to-test`). It lands in TestFlight.
2. Run the TestFlight checks below.
3. Do the section 12 steps: App Privacy, the privacy policy sentences with a backend deploy, and
   RevenueCat → Integrations → Apple Search Ads.
4. `node scripts/store-config.mjs`, then `eas metadata:push --non-interactive`: subtitle, keywords,
   What's New, review notes and the eight screenshots.
5. Select the 1.1.1 build on the version page and submit for review.

TestFlight checks for 1.1.1 (about 15 minutes):

- **Where did you hear about Keep?** Settings → Sign out (this clears the phone). Answer the setup
  questions at about 60 kg / 176 cm, where the goal slider used to stick, and create a test account
  with email. The question comes before your plan: try the Other box (type a few words), then tap
  Skip. Go on to the paywall, then Settings → Delete account.
- **Have a code?** The link on the paywall opens Apple's code sheet; close it and the paywall still
  works. A redeemed code should unlock Keep Pro without Restore. TestFlight purchases use Apple's
  sandbox, so if a real code won't redeem there, check it on the App Store build after release
  (`keep-launch/tracking/owner-steps.md` §5 has the steps).
- **Rate Keep:** Settings → Feedback → Rate Keep opens Keep's "Write a Review" page in the App Store.
- **Review prompt:** nothing to test. Apple never shows it in TestFlight.
- **Updates in the first session:** nothing to tap now. Once 1.1.1 has a published update
  (`node scripts/ota-update.mjs`, never a plain `eas update`), a fresh install holds the splash
  screen for up to 4 seconds on first launch and starts on that update.

For 1.1.0 (the rejected "1.0" version was renamed to 1.1.0 by the metadata push):

1. Build and upload: `eas build -p ios --profile production --auto-submit --non-interactive`.
2. Push the listing: `eas metadata:push --non-interactive` (text, screenshots, age rating and
   review notes from `store.config.json`).
3. Select the new build on the 1.1.0 version page.
4. Update App Privacy (section 11). Record the review video and attach it under App Review
   Information → Attachment.
5. In "In-App Purchases and Subscriptions" on the version page, select both subscriptions.
6. Reply to App Review's information request (the section 11 text) and submit for review.

## 10. Watch-outs

- **Individual developer account.** Guideline 5.1.1(ix) says apps in highly regulated fields such as
  healthcare should come from a legal entity. Keep is a consumer nutrition tracker, not a
  healthcare service, and the review notes say so up front. If a reviewer cites 5.1.1(ix) anyway,
  the fix is an Organization developer account (needs a D-U-N-S number) and an app transfer.
- **Trademarks.** Brand drug names stay out of the name, subtitle, keywords and screenshots. They
  appear only in the description, with ® and the attribution line.
- **"Muscle Guard."** Noom markets a GLP-1 feature called "Muscle Defense™". "Muscle Guard" is a
  different mark and low risk, but don't drift toward "Defense" wording.
- **Health claims.** Keep the "can be" hedge on the 40% lean-mass figure, and never show results or
  ratings you can't verify. Screenshots use a sample user, and their captions describe features, not
  outcomes.

## 11. When accounts ship (version 1.1)

Accounts live on the `accounts` branch. Before submitting a build that includes them:

- **App Privacy:** add five data types, all **linked to the user** and **not used for tracking**:

  | Data type | Purposes |
  |---|---|
  | Contact Info → Email Address | App Functionality (no marketing email: the opt-in was removed) |
  | Contact Info → Name (first name, when Apple or Google shares it) | App Functionality |
  | Health & Fitness → Fitness (weight, meals and lifts in the cloud backup) | App Functionality |
  | Health & Fitness → Health (logged shots, doses, injection sites and side effects in the cloud backup) | App Functionality |
  | Identifiers → User ID | App Functionality |

  Also change Purchases → Purchase History to **linked**, because RevenueCat now uses the account ID.
- **Privacy policy:** the accounts version is live (deployed 2 Oct 2026 from the backend's
  `accounts` branch, worker version `9e0289db`).
- **Review notes and Apple's information request:** use this 1.1 text (3,958 of 4,000
  characters). The recording must now also show creating an account and deleting it.

```
Thank you for reviewing Keep. Here is the information you requested, which is also in the App Review Notes.

1. Screen recording
Attached is a screen recording from an iPhone running the latest iOS, using the submitted build (1.1.0). It starts at app launch and shows onboarding, creating an account, the Keep Pro purchase, meal scanning, the main tabs, reminders, and deleting the account in Settings. Keep has no user-generated content.

2. Purpose and audience
Keep is a nutrition and strength tracker for adults taking GLP-1 weight-loss medications (semaglutide, tirzepatide or orforglipron). These medications suppress appetite, and studies report that up to 40% of the weight lost can be lean mass. Keep helps users protect muscle: it sets a daily protein goal from published nutrition guidance, estimates the protein in a meal from a photo, offers strength workouts and a monthly strength check, and sums up weekly habits in one score. It is informational only. It does not diagnose, treat, or give medication or dosing advice, and it reminds users to follow their prescriber.

3. How to review
- Launch the app and answer the seven setup questions (any answers work).
- Keep needs an account: every plan and log is backed up to it and restored on any new phone. After the questions you create one with Sign in with Apple, Google, or an email and password. To skip that, log in with the demo account in Sign-In Information. There is one account type; Keep Pro comes from the subscription.
- After the plan and projection, an optional 30-second strength check appears ("Skip for now" skips it), then the Keep Pro paywall. Subscribe with a Sandbox account: the yearly plan has a 3-day free trial; monthly and weekly have none. "Restore purchase" is on the same screen.
- Tap the round Scan button in the middle of the tab bar and allow camera access. The first scan asks permission to send the photo to OpenAI for analysis; tap Allow. Point the camera at any food, pick a photo, or tap "Type it instead".
- Progress: weight trend, Muscle Guard score and streaks. Strength: a plan for home or gym (three levels) and a guided workout player. Meds: a shot or pill log (dose and site are optional, typed by the user), daily check-ins with general comfort tips and when to get medical help, and a one-page PDF for the prescriber.
- Settings (the gear on Today) has reminders, subscription management, the privacy policy and terms, and "Delete account", which permanently deletes the account and its cloud backup.
No sample files are needed.

4. External services
- Apple In-App Purchase (StoreKit): payment for Keep Pro.
- RevenueCat: manages subscription status.
- Supabase: optional accounts and their cloud backup.
- Sign in with Apple and Google Sign-In: optional sign-in.
- OpenAI API: estimates nutrition from meal photos, only after the user allows it. Photos are not stored or used to train AI models.
- Cloudflare Workers: our scan server and the privacy policy, terms and support pages.
The only analytics is one optional question: where the user heard of Keep. No advertising SDKs. Reminders are scheduled on the device.

5. Regional differences
The app works the same in every region. It is English only. The weight unit defaults to pounds or kilograms based on the device region.

6. Regulated industry and third-party material
Keep is a consumer nutrition and fitness app, not a healthcare service. It is not a medical device (declared in App Store Connect), and it does not provide diagnosis, treatment, prescriptions or dosing guidance, or sell or supply medication. Medication names appear only so users can say what they take. Keep has no dosage calculator: it never calculates, suggests or changes a dose, and only shows users the doses they typed. Keep is not affiliated with Novo Nordisk or Eli Lilly. Exercise images are licensed from RepDB (credited in Settings), and the Google button follows Google's branding guidelines.

Thank you.
```

## 12. When "Where did you hear about Keep?" ships (1.1.1)

The question sits between creating the account and seeing the plan. The answer goes into the
account's cloud backup (`profile.heardFrom`, plus `heardFromOther` for typed text) and onto the
RevenueCat customer (`heard_from` and `heard_from_channel` attributes; not the media source, which
RevenueCat's Apple Ads integration fills in). So before submitting that build:

- **App Privacy:** add Other Data → **Other Data Types**, purpose **Analytics**, **linked** to the
  user, **not** used for tracking.
- **Privacy policy:** add to the Analytics section, then deploy the backend: "Keep asks once where
  you heard about it. The question is optional. If you answer, your answer is saved with your
  account and added to your RevenueCat record, so we can see which channels bring people to Keep."
- **Review notes:** done in the section 11 text, which now says the only analytics is that one
  optional question.
- **Apple Ads attribution (also 1.1.1):** RevenueCat now collects Apple's AdServices token, which
  matches trials and purchases to the Apple Ads campaign and keyword. No tracking prompt, no IDFA.
  Turn on RevenueCat → Integrations → Apple Search Ads, add Usage Data → **Advertising Data**
  (linked, not tracking, purpose Analytics) to App Privacy, and add the Apple Ads sentence from
  `keep-launch/tracking/owner-steps.md` §4 to the privacy policy.
- Read the answers with `keep-ops/heard-from.sh` (accounts per answer, how many saw the paywall,
  how many are Pro, and the words typed after "Other").
- **Over-the-air updates are on since 1.1.0** (expo-updates, EAS Update channel `production`,
  runtime policy "appVersion", so an update reaches only the app version it was published for).
  If the privacy policy doesn't list Expo yet, add it to the service providers ("delivers app
  updates; receives the app version and device type"). Publish JavaScript-only fixes with
  `node scripts/ota-update.mjs "message"` (run `--check` first), never a plain `eas update`, which
  would bundle this Mac's development .env. New native modules, permissions or plugins still need
  a normal build and review: 1.1.1 adds one (expo-store-review, for the review prompt).
