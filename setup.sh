Update the COMPLETE native Android Java project files AND the GitHub Actions workflow in this workspace in ONE single pass with ZERO placeholders, ZERO truncation, and ZERO missing files.

Keep ALL existing features intact and apply these exact details:

1. `.github/workflows/build_apk.yml`:
   - Trigger on `push` to `main` and `workflow_dispatch`.
   - Run on `ubuntu-latest` with `actions/checkout@v4`, `actions/setup-java@v4` (JDK 17, `temurin`), and `gradle/actions/setup-gradle@v4` (`gradle-version: '8.4'`).
   - Add a step **"Ensure App Icon, Permanent Logo & Generate Keystore"** right before building:
     ```bash
     mkdir -p app/src/main/res/drawable
     if [ ! -f app/src/main/res/drawable/owner_logo.png ] && [ ! -f app/src/main/res/drawable/owner_logo.jpg ] && [ ! -f app/src/main/res/drawable/owner_logo.xml ]; then
       cp app/src/main/res/drawable/ic_owner_fallback.xml app/src/main/res/drawable/owner_logo.xml
     fi
     if [ ! -f app/src/main/res/drawable/app_icon.png ] && [ ! -f app/src/main/res/drawable/app_icon.jpg ] && [ ! -f app/src/main/res/drawable/app_icon.xml ]; then
       if [ -f app/src/main/res/drawable/owner_logo.png ]; then
         cp app/src/main/res/drawable/owner_logo.png app/src/main/res/drawable/app_icon.png
       elif [ -f app/src/main/res/drawable/owner_logo.jpg ]; then
         cp app/src/main/res/drawable/owner_logo.jpg app/src/main/res/drawable/app_icon.jpg
       else
         cp app/src/main/res/drawable/ic_owner_fallback.xml app/src/main/res/drawable/app_icon.xml
       fi
     fi
     keytool -genkeypair -v -keystore app/release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias callannouncer -storepass android123 -keypass android123 -dname "CN=Ashok, OU=App, O=CallAnnouncer, L=Kota, S=Rajasthan, C=IN"
     ```
   - Run `gradle assembleRelease` and upload `app/build/outputs/apk/release/app-release.apk` as `CallAnnouncer-Signed-Release-APK` via `actions/upload-artifact@v4`. (Do NOT use `android-actions/setup-android`).

2. Gradle & Manifest:
   - `gradle.properties`: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8`, `android.useAndroidX=true`, `android.nonTransitiveRClass=true`.
   - `settings.gradle`, `build.gradle` (AGP `8.2.2`), `app/proguard-rules.pro`.
   - `app/build.gradle`: `namespace 'com.example.callannouncer'`, `compileSdk 34`, `minSdk 26`, `targetSdk 34`, `versionCode 8`, `versionName "2.3"`, `signingConfigs.release` with `app/release.jks`, dependencies `androidx.appcompat:appcompat:1.6.1`, `com.google.android.material:material:1.11.0`, `androidx.recyclerview:recyclerview:1.3.2`.
   - `app/src/main/res/drawable/ic_owner_fallback.xml`: Royal Blue & Gold circular vector fallback.
   - `app/src/main/AndroidManifest.xml`: `android:icon="@drawable/app_icon"`, `android:roundIcon="@drawable/app_icon"`, permissions (`READ_PHONE_STATE`, `READ_CALL_LOG`, `READ_CONTACTS`, `SYSTEM_ALERT_WINDOW`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_SPECIAL_USE`, `POST_NOTIFICATIONS`, `RECEIVE_BOOT_COMPLETED`, `READ_MEDIA_AUDIO`, `READ_EXTERNAL_STORAGE` maxSdkVersion 32, `RECEIVE_SMS`, `READ_SMS`), and declare `SplashActivity` (`MAIN`/`LAUNCHER`), `MainActivity`, `CallReceiver`, `SmsReceiver`, `AppNotificationListener`, and `AnnouncerService`.

3. Layouts (`activity_splash.xml`, `overlay_caller.xml`, `item_history.xml`, `activity_main.xml`):
   - `activity_splash.xml`: Dark blue & gold splash screen showing circular `@drawable/owner_logo` (`152dp x 152dp`), `"CALL ANNOUNCER AI"`, and `"स्मार्ट नाम और नंबर अनाउंसर"` for 2000ms.
   - `overlay_caller.xml` (Large size): Larger card (`padding="18dp"`, `elevation="14dp"`) with circular photo (`84dp x 84dp` with gold border), badge (`13sp` bold), bold caller/sender name (`23sp`), phone number or message preview (`18sp`), live clock & call duration (`16sp` bold), and `48dp x 48dp` close (`X`) button.
   - `item_history.xml`: History log row card with category badge (`CALL`, `BANK`, `WHATSAPP`, `SMS`), timestamp, title, and subtitle.
   - `activity_main.xml`: Permanent top header with circular `@drawable/owner_logo` (`68dp x 68dp`) and NO "Change My Photo" button. Home tab with Master Switch, 4 separate Permission buttons, 4 separate Feature switches (`Incoming Call Name & Number`, `Normal SMS Announcer`, `Bank & UPI Payment SMS`, `WhatsApp Messages & Payments`), Custom Ringtone picker/clear, Checkboxes (`Speak Caller / Sender Name`, `Speak Phone Number Digit-by-Digit`, `Show Photo & Time Popup`, `Read SMS / WhatsApp Message Text`), Hindi/English radio buttons, Voice Speed seekbar, 3 test buttons (`Test Call Voice`, `Test Bank Payment Voice`, `Test WhatsApp Voice`), History tab with filter chips + Clear All button, and bottom tab buttons (`Home` / `History`).

4. Java Classes under `app/src/main/java/com/example/callannouncer/`:
   - `SplashActivity.java` & `MainActivity.java`: Lock `@drawable/owner_logo` with no gallery photo picker; manage all switches, permissions, custom ringtone, voice tests, and SQLite History tab.
   - `HistoryDbHelper.java`: SQLite storage for `CALL`, `BANK`, `SMS`, and `WHATSAPP` logs.
   - `CallReceiver.java`: Handle `RINGING`, `OFFHOOK` (`ACTION_CALL_ANSWERED`), and `IDLE` (`ACTION_CALL_ENDED`).
   - `SmsReceiver.java`: Separate Bank/UPI payment SMS (`ACTION_BANK_SMS`) from Normal SMS (`ACTION_NORMAL_SMS`).
   - `AppNotificationListener.java`: Capture WhatsApp (`com.whatsapp`, `com.whatsapp.w4b`) notifications (`ACTION_WHATSAPP`).
   - `AnnouncerService.java`:
     * Keep call popup visible during `RINGING` and `OFFHOOK` (`bringCallBannerToFront` on answer), positioned at `Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL` (`y = 80`) so top call bars do not cover it, and remove only on `IDLE` (`ACTION_CALL_ENDED`) or `X`.
     * Strip `+91`/leading `0` to 10 digits and map `0-9` to Hindi words (`शून्य, एक, दो, तीन, चार, पाँच, छह, सात, आठ, नौ`) separated by commas with `Locale("hi", "IN")`. Use `UtteranceProgressListener` with a 2-second pause after speech finishes before repeating while ringing.
     * Play custom ringtone during ringing when enabled, log announced events to SQLite, and broadcast `com.example.callannouncer.HISTORY_UPDATED`.
