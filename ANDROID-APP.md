# DE' Immaculate Model Academy Android app

Native Android application ID: `com.dima.academy` (debug build uses `com.dima.academy.debug`). Minimum Android 6.0 / API 23.

## Current native capabilities
- Branded native launch screen and launcher icon.
- Native sign-in and student registration forms connected to the existing Academy Cloudflare Worker.
- Account approval is enforced; pending users are not admitted to the student workspace.
- Native student workspace with links to the Academy's existing learning modules.
- The public Academy website and existing LMS remain available at https://dvoltty.github.io/-DE-Immaculate-Model-Academy/.

## Build
GitHub Actions workflow: **Build DE Immaculate Academy Android APK**. Run it from Actions or push changes under `android-app/`. Download artifact `dima-academy-android-debug-apk`. Latest release asset is `DIMA-ACADEMY.apk`.

Local build: `cd android-app && gradle assembleDebug`.

This is a debug APK, not a Play Store-signed release. The app uses the Academy authentication Worker. Student learning modules that are currently website/browser-based continue to open the existing site; they are not represented as fully offline native modules. Backend approval and availability remain required.
