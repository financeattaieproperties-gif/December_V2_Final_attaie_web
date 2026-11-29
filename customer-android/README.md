# Attaie Properties V2 Customer Android

This independent Kotlin and Jetpack Compose application contains the original 24 customer screens in English and Dari. Open `customer-android/` in Android Studio with JDK 17 and Android SDK 35. The checked-in Gradle 8.9 wrapper supports Windows and Unix shells.

## Configure the V2 test app

The build defaults to `https://website.attaieproperties.com/customer-api/v1` and reads the public Firebase `apiKey` and `projectId` fields from `../firebase-applet-config.json`. In an isolated checkout, set these Gradle properties or matching environment variables for the same V2 environment:

- `ATTAIE_CUSTOMER_API_BASE_URL`
- `ATTAIE_FIREBASE_WEB_API_KEY`
- `ATTAIE_FIREBASE_PROJECT_ID`

Enable Firebase Email/Password authentication and configure Firebase's verification and recovery emails. The APK contains public Firebase client configuration. Keep service-account credentials, passwords, database connection details, and release signing material private. The matching V2 customer API must be reachable over HTTPS and use the same Firebase project. See [Customer API v1](../docs/api/customer-v1.md) and the [production handoff](docs/production-handoff.md).

## Run and verify

```powershell
.\gradlew.bat :app:testDebugUnitTest :app:assembleDebug :app:lintDebug
.\gradlew.bat :app:connectedDebugAndroidTest
adb install -r app\build\outputs\apk\debug\app-debug.apk
```

Run the connected test with an emulator or test device attached. The test renders all 24 routes in English and Dari with fictional fixtures. It checks a visible screen element and saves each PNG under the app cache. Gradle may uninstall the test application after the run, removing that cache. To retain the screenshots, install the already built APKs and run the same instrumentation suites directly before extracting the cache:

```powershell
adb install -r app\build\outputs\apk\debug\app-debug.apk
adb install -r -t app\build\outputs\apk\androidTest\debug\app-debug-androidTest.apk
adb shell am instrument -w -e class com.attaieproperties.v2.CustomerScreenCoverageTest com.attaieproperties.v2.test/androidx.test.runner.AndroidJUnitRunner
cmd /c "adb exec-out run-as com.attaieproperties.v2 tar -cf - -C cache test-screens > customer-test-screens.tar"
tar -xf customer-test-screens.tar
```

The Android 17 emulator requires the Espresso 3.7.0 input manager compatibility fix. The version is pinned for instrumentation tests. [AndroidX Test release notes](https://developer.android.com/jetpack/androidx/releases/test#espresso-3.7.0)

The screen fixtures exercise Compose rendering and navigation. Hosted end-to-end testing uses disposable Firebase accounts and the approved V2 test backend. Check email verification and recovery, cross-device preferences and favorites, listing media and review, agency evidence, inquiries, and notification read state on that deployment.

## Customer workflows

- Sign in with email and password. Verification and recovery use Firebase email links. A remembered session is encrypted with Android Keystore and can refresh its Firebase ID token. Log out clears the local session.
- Browse customer-owned published listings. **Browse Attaie website listings** opens the independent company catalog in the browser. Customer saves and inquiries use customer record IDs and the customer API.
- Save and resume listing drafts. The app uploads the selected image bytes, uses server IDs and revisions, submits changes for moderation, and supports the owner transitions allowed by the API.
- Submit separate Tazkira, portrait, and licence files for agency review. An independent business registration file is optional.
- Manage buyer conversations and seller replies, in-app notifications, contact profile, and English/Dari preferences. The V2 API returns the review and notification records.
