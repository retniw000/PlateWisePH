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

New releases are built by GitHub Actions (`.github/workflows/release-apk.yml`) whenever a
version tag is pushed: bump `version` in `app.json`, then `git tag v1.2 && git push origin v1.2`.

| File | Role |
|---|---|
| `DFAEngine.js` | Pure automaton M = (Q, Σ, δ, S0, F). No UI. `runDFA(symbols)` returns final state, verdict, path and trace. |
| `CodingRules.js` | Preprocessing tables: each city's coding hours (Time symbol `p`/`o`) and the 2026–2027 national holiday calendar (Day symbol `Hol`). |
| `ApprehensionLog.js` | Rule Compliance Engine (Methodology step 4). No UI. When a live check ends in S_Coding, `addFlag()` logs an Apprehension Flag in AsyncStorage (`platewise.flags.v1`) for ticketing review, at most one per plate per date per coding window. Also `getFlags`, `setFlagStatus`, `deleteFlag`, `clearFlags`. Reviewed on the Flagged screen (flag button on Check plate). |
| `PlateOCR.js` | Main OCR: Google ML Kit text recognition on the phone. Crops the photo to the scan frame first. |
| `modules/plate-text-recognizer/` | Local Expo module (Kotlin) wrapping ML Kit's bundled Latin text recognizer. |
| `App.js` | PlateWise UI (splash, onboarding, check plate, scan, result, flagged violations, schedule, guide) and the preprocessing layer: `standardizeInput()`, day/time → symbol. |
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
