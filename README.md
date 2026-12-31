# SetuPay OFFNET UPI

Offline-first UPI helper companion app built with **Expo SDK 58** and **React Native 0.88** (Continuous Native Generation). It helps users initiate `*99#` USSD and 123PAY IVR payment flows, track transactions in a local SQLite journal, and export CSV/PDF statements without capturing UPI PINs, OTPs, or reading SMS automatically.

## Download APK

Download the latest installable Android APK directly from GitHub Releases:

- **[Download Latest APK](https://github.com/shivansh31414/OFF-UPI-/releases/latest)**

### How to install on Android

1. Open the [latest release page](https://github.com/shivansh31414/OFF-UPI-/releases/latest) on your Android device and download the `.apk` file (`setupay-offnet-upi-<version>.apk`).
2. Tap the downloaded file to start installation.
3. If prompted, allow your browser or file manager to **Install unknown apps** in Android Settings.
4. Confirm installation and launch **SetuPay OFFNET UPI**.

> **Note:** Until release keystore secrets are configured in GitHub Actions, published APKs are standalone release builds signed with the default Android debug keystore. If you later switch to a production signing key, uninstall the debug-signed version before installing the production-signed APK.

## Project Structure

- `index.ts` / `src/App.tsx` — App entry point and root shell
- `src/ui/` — Theme, navigation (`AppNavigator`), shared components, and 7 screens (`Onboarding`, `Home`, `HealthCheck`, `PayFlow`, `TransactionStatus`, `History`, `Settings`)
- `src/domain/` — Models, channel selector, SMS parser, transaction FSM, health check use case
- `src/data/` — SQLite database, DAOs, preferences store, and bank catalog repository
- `src/platform/` — Biometric gate, voice guide (EN/HI/PA), CSV/PDF exporter, telephony contracts, and mock SIM manager
- `src/state/` — Zustand app state (`useAppStore`)
- `src/i18n/` — Localization JSONs (`en`, `hi`, `pa`)
- `app.json` — Expo CNG configuration (Android package: `com.setupay.offnetupi`)

## Local Development

```bash
npm install
npm start          # Start Expo dev server
npm run typecheck  # Run TypeScript check
npm test           # Run Jest tests
```

## Automated Releases

Pushing a version tag matching `v*` (or running the **Release Android APK** workflow manually from the Actions tab) triggers `.github/workflows/release-apk.yml`, which generates the Android project via `npx expo prebuild`, builds the APK with Gradle, and publishes it to GitHub Releases.
