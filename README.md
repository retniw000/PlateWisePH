<!--
  MMDA Coding DFA Parser — COSC 302 Automata and Language Theory
  Group 12
-->
# PlateWise PH — MMDA Coding DFA Parser (React Native + Expo, Android)

## Download (Android)
1. On your Android phone, open the latest release:
   **https://github.com/retniw000/PlateWisePH/releases/latest**
2. Under **Assets**, tap `PlateWisePH-vX.Y.apk` to download it.
3. Open the downloaded file. If Android asks, allow your browser or file manager to
   **Install unknown apps** (Settings → Apps → Special app access → Install unknown apps).
4. Tap **Install**, then open PlateWise PH.

> **Updating from v1.0:** uninstall the old PlateWise PH first. v1.0 was signed with a
> different key, so Android won't install v1.1 over it ("App not installed").
> Saved cars and flags are stored on the phone and are removed with the old app.

Requires Android 7.0 or newer. Plate scanning runs fully offline on the phone.

## How to use
The app has four tabs at the bottom: **Check plate**, **My cars**, **Schedule** and **Guide**.
On first launch, tap **Get started**.

<table><tr>
<td align="center" valign="top"><img src="docs/screenshots/onboarding.png" width="230" alt="Welcome screen"><br><sub>First launch</sub></td>
<td align="center" valign="top"><img src="docs/screenshots/check-plate.png" width="230" alt="Check plate tab"><br><sub>Check plate tab</sub></td>
<td align="center" valign="top"><img src="docs/screenshots/dark-home.png" width="230" alt="Check plate in dark mode"><br><sub>Dark mode</sub></td>
</tr></table>

### 1. Check a plate right now (Check plate tab)
1. Type the plate under **Plate number** (for example `NCA 1231`), or tap **Scan your plate**
   to read it with the camera (see step 2).
2. Under **Check location**, pick the city you will drive in. Makati codes from 7:00 AM to
   7:00 PM with no window hours; the other cities follow the MMDA schedule
   (7:00–10:00 AM and 5:00–8:00 PM).
3. Tap **Check restrictions**. The check uses today's date and the current time:
   - **Restricted**: the plate is in coding right now. The card shows the restricted hours.
   - **Allowed**: the plate can be driven now (not its coding day, a window hour, a weekend
     or a holiday).
   - **Plate not recognized**: the plate is not 3 letters + 4 digits.
4. Tap **Know why?** to see the reason, **Save this plate** to add it to My cars, or
   **Check another plate** to start over.

<table><tr>
<td align="center" valign="top"><img src="docs/screenshots/city-picker.png" width="190" alt="City picker"><br><sub>Pick the city</sub></td>
<td align="center" valign="top"><img src="docs/screenshots/result-restricted.png" width="190" alt="Restricted result"><br><sub>In coding now</sub></td>
<td align="center" valign="top"><img src="docs/screenshots/result-know-why.png" width="190" alt="Know why? expanded"><br><sub>Know why?</sub></td>
<td align="center" valign="top"><img src="docs/screenshots/result-allowed.png" width="190" alt="Allowed result"><br><sub>Allowed</sub></td>
</tr></table>

### 2. Scan a plate with the camera
1. Tap **Scan your plate** and tap **Allow camera** the first time. Scanning only works in
   the installed APK, not in Expo Go.
2. Fit the plate inside the frame and tap the round capture button. The app takes 3 quick
   photos and reads them on the phone; nothing is uploaded. The lightning button turns on
   the flash.
3. Check the plate under **Confirm plate**, fix it if needed, then tap **Confirm & check**.
   If the plate was not read, tap **Scan again**, or **Use a photo instead** to pick a photo
   from the gallery.

<table><tr>
<td align="center" valign="top"><img src="docs/screenshots/scan-aim.png" width="230" alt="Camera with scan frame"><br><sub>Fit the plate in the frame</sub></td>
<td align="center" valign="top"><img src="docs/screenshots/scan-detected.png" width="230" alt="Plate detected"><br><sub>Plate detected → Confirm & check</sub></td>
</tr></table>

### 3. My cars
- Tap **Add a car**, enter a **Car name** and **Plate number** (a photo is optional), then
  **Save car**. You can also tap **Save this plate** on any result.
- Each car shows its status for today: **In coding now** (with the end time), **Coding day**
  (when coding starts again), **No coding today** (with its coding day) or **No coding**
  on a holiday. The list updates every 30 seconds, and a banner at the top warns you when
  any saved car is in coding.
- Tap **Details** for the full result, the pencil to rename, or the trash icon to remove.
  Cars are saved on this phone only.

<table><tr>
<td align="center" valign="top"><img src="docs/screenshots/save-car.png" width="230" alt="Save this car sheet"><br><sub>Save a car</sub></td>
<td align="center" valign="top"><img src="docs/screenshots/my-cars.png" width="230" alt="My cars list"><br><sub>My cars</sub></td>
<td align="center" valign="top"><img src="docs/screenshots/dark-my-cars.png" width="230" alt="My cars in dark mode"><br><sub>My cars (dark)</sub></td>
</tr></table>

### 4. Schedule (plan ahead)
1. Type a plate or tap one of your saved cars.
2. **Your coding week** shows which weekday the plate is coded and marks days when coding
   is lifted for a holiday.
3. Under **Check a specific time**, pick a **Day**, set the **Time** (or tap a preset such as
   `10:01 AM`), choose **AM** or **PM**, then tap **Check this time**.

National holidays for 2026–2027 are applied automatically. For Eid'l Fitr, Eid'l Adha or a
local holiday, turn on **Today is a holiday** on the Schedule tab; live checks and My cars
then treat today as a holiday too.

<table><tr>
<td align="center" valign="top"><img src="docs/screenshots/schedule-week.png" width="230" alt="Coding week"><br><sub>Your coding week</sub></td>
<td align="center" valign="top"><img src="docs/screenshots/schedule-time.png" width="230" alt="Check a specific time"><br><sub>Pick a day and time</sub></td>
<td align="center" valign="top"><img src="docs/screenshots/schedule-result.png" width="230" alt="Scheduled result"><br><sub>Scheduled result</sub></td>
</tr></table>

### 5. Flagged violations
Every live check that ends in **Restricted** is logged for review, at most once per plate
per coding window. Tap **View** on the result, or the flag button at the top of Check plate,
to open **Flagged violations**. Filter by **Pending**, **Reviewed** or **Dismissed**, and use
**Mark reviewed**, **Dismiss**, **Move back to pending**, the trash icon or **Clear all**.

### 6. Guide and settings
- The moon/sun button at the top switches between light and dark mode; **Guide → Appearance**
  also offers **System**, **Light** and **Dark**.
- The **?** button and the **Guide** tab explain how number coding works and which digits
  are coded on which day.
- If the app ever closes unexpectedly, the next launch shows which step it was on. Send that
  message to the developers.

<table><tr>
<td align="center" valign="top"><img src="docs/screenshots/flagged.png" width="230" alt="Flagged violations"><br><sub>Flagged violations</sub></td>
<td align="center" valign="top"><img src="docs/screenshots/guide.png" width="230" alt="Guide tab"><br><sub>Guide</sub></td>
</tr></table>

<sub>Screenshots are from a browser build of the app at phone size, with the clock set to Monday, 7 Dec 2026, 8:30 AM. The scan screenshots use a sample plate image.</sub>

New releases are built by GitHub Actions (`.github/workflows/release-apk.yml`) whenever a
version tag is pushed: bump `version` in `app.json`, then `git tag v1.2 && git push origin v1.2`.

| File | Role |
|---|---|
| `DFAEngine.js` | Pure automaton M = (Q, Σ, δ, S0, F). No UI. `runDFA(symbols)` returns `accepted`, `finalState`, `verdict`, `path` and `codingDay`. |
| `CodingRules.js` | Preprocessing tables: each city's coding hours (Time symbol `p`/`o`) and the 2026–2027 national holiday calendar (Day symbol `Hol`). |
| `ApprehensionLog.js` | Rule Compliance Engine (Methodology step 4). No UI. When a live check ends in S_Coding, `addFlag()` logs an Apprehension Flag in AsyncStorage (`platewise.flags.v1`) for ticketing review, at most one per plate per date per coding window. Also `getFlags`, `setFlagStatus`, `deleteFlag`, `clearFlags`. Reviewed on the Flagged screen (flag button on Check plate). |
| `PlateOCR.js` | Main OCR: Google ML Kit text recognition on the phone. Crops the photo to the scan frame first. |
| `modules/plate-text-recognizer/` | Local Expo module (Kotlin) wrapping ML Kit's bundled Latin text recognizer. |
| `App.js` | App shell: state, bottom tabs, `runLive()` / `runScheduled()` (where live checks call `addFlag()`), and the root component. |
| `src/preprocessing.js` | Preprocessing layer: `standardizeInput()`, look-alike correction, `buildCheck()` (plate + day + time → symbol string → `runDFA()`), `carStatus()`. |
| `src/screens/` | One file per screen: Onboarding, Home (Check plate), Scan, Result, Flagged, Schedule, My cars, Guide. |
| `src/components/` | Shared UI and animations (`ui.js`), the notched `TabBar`, and the `ErrorBoundary`. |
| `src/theme.js`, `src/storage.js`, `src/assets.js` | Light/dark palette and styles; AsyncStorage keys, crash note and car photos; logo images. |
| My cars | Named cars saved on the phone (AsyncStorage). The My cars tab shows each car's live coding status (DFA run every 30 s); add, rename, remove. Saved cars also appear as chips on Check plate / Schedule. |
| `assets/` | PlateWise logo: app icon, adaptive icon, splash, header mark. |

## Try it on your phone right away (Expo Go)
```bash
npm install
npm start          # scan the QR code with the Expo Go app (same Wi-Fi)
```

## Installable APK
```bash
npx eas-cli@latest login
npm run build:apk  # open the link/QR it prints on your phone, then install
```

In the APK, plates are read by ML Kit on the phone (offline; the model ships inside the APK).
Plate scanning only works in the installed APK (ML Kit isn't in Expo Go); in Expo Go you can still type plates.

## Input string
`L L L D D D D Day Time` → e.g. `[N, A, B, 1, 2, 3, 2, Mon, p]` → S0 S1 S2 S3 S4 S5 S6 G1 SR **SC**
