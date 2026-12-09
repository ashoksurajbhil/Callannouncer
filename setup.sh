#!/bin/bash
set -e

mkdir -p app/src/main/java/com/example/callannouncer
mkdir -p app/src/main/res/layout
mkdir -p app/src/main/res/drawable
mkdir -p app/src/main/res/values
mkdir -p .github/workflows

# 0. .github/workflows/build_apk.yml
cat << 'EOF' > .github/workflows/build_apk.yml
name: Build Call Announcer Signed Release APK

on:
  push:
    branches: [ "main" ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          java-version: '17'
          distribution: 'temurin'

      - name: Ensure App Icon & Owner Logo
        run: |
          mkdir -p app/src/main/res/drawable
          if [ -f app/src/main/res/drawable/app_icon.png ] || [ -f app/src/main/res/drawable/app_icon.jpg ]; then
            rm -f app/src/main/res/drawable/app_icon.xml
          fi
          if [ -f app/src/main/res/drawable/owner_logo.png ] || [ -f app/src/main/res/drawable/owner_logo.jpg ]; then
            rm -f app/src/main/res/drawable/owner_logo.xml
          fi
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

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.4'

      - name: Build Signed Release APK
        run: gradle assembleRelease

      - name: Upload Signed Release APK
        uses: actions/upload-artifact@v4
        with:
          name: CallAnnouncer-Signed-Release-APK
          path: app/build/outputs/apk/release/app-release.apk
EOF

# 1. gradle.properties
cat << 'EOF' > gradle.properties
org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
EOF

# 2. settings.gradle
cat << 'EOF' > settings.gradle
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "CallAnnouncer"
include ':app'
EOF

# 3. Root build.gradle
cat << 'EOF' > build.gradle
plugins {
    id 'com.android.application' version '8.2.2' apply false
}
EOF

# 4. app/proguard-rules.pro
cat << 'EOF' > app/proguard-rules.pro
-keep class com.example.callannouncer.** { *; }
-keepclassmembers class * extends android.app.Service { *; }
-keepclassmembers class * extends android.content.BroadcastReceiver { *; }
EOF

# 5. app/build.gradle
cat << 'EOF' > app/build.gradle
plugins {
    id 'com.android.application'
}

android {
    namespace 'com.example.callannouncer'
    compileSdk 34

    defaultConfig {
        applicationId "com.example.callannouncer"
        minSdk 26
        targetSdk 34
        versionCode 8
        versionName "2.3"
    }

    signingConfigs {
        release {
            storeFile file("release.jks")
            storePassword "android123"
            keyAlias "callannouncer"
            keyPassword "android123"
        }
    }

    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled false
            shrinkResources false
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
    }

    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
}

dependencies {
    implementation 'androidx.appcompat:appcompat:1.6.1'
    implementation 'com.google.android.material:material:1.11.0'
    implementation 'androidx.recyclerview:recyclerview:1.3.2'
}
EOF

# 6. app/src/main/res/drawable/ic_owner_fallback.xml
cat << 'EOF' > app/src/main/res/drawable/ic_owner_fallback.xml
<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="160dp"
    android:height="160dp"
    android:viewportWidth="160"
    android:viewportHeight="160">
    <path
        android:fillColor="#0F294A"
        android:pathData="M80,80m-78,0a78,78 0,1,0 156,0a78,78 0,1,0 -156,0" />
    <path
        android:fillColor="#00000000"
        android:strokeColor="#FBBF24"
        android:strokeWidth="5"
        android:pathData="M80,80m-73,0a73,73 0,1,0 146,0a73,73 0,1,0 -146,0" />
    <path
        android:fillColor="#FBBF24"
        android:pathData="M80,42c-11,0 -20,9 -20,20s9,20 20,20s20,-9 20,-20S91,42 80,42zM80,90c-18,0 -34,9 -34,22v8h68v-8C114,99 98,90 80,90z" />
    <path
        android:fillColor="#38BDF8"
        android:pathData="M108,28l10,10 -6,6 -10,-10zM122,22l8,8 -5,5 -8,-8z" />
</vector>
EOF

# 7. app/src/main/AndroidManifest.xml
cat << 'EOF' > app/src/main/AndroidManifest.xml
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.READ_PHONE_STATE" />
    <uses-permission android:name="android.permission.READ_CALL_LOG" />
    <uses-permission android:name="android.permission.READ_CONTACTS" />
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
    <uses-permission android:name="android.permission.READ_MEDIA_AUDIO" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
    <uses-permission android:name="android.permission.RECEIVE_SMS" />
    <uses-permission android:name="android.permission.READ_SMS" />

    <application
        android:allowBackup="true"
        android:icon="@drawable/app_icon"
        android:roundIcon="@drawable/app_icon"
        android:label="Call Announcer AI"
        android:supportsRtl="true"
        android:theme="@style/Theme.Material3.DayNight.NoActionBar">

        <activity
            android:name=".SplashActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <activity
            android:name=".MainActivity"
            android:exported="false" />

        <receiver
            android:name=".CallReceiver"
            android:enabled="true"
            android:exported="true">
            <intent-filter android:priority="999">
                <action android:name="android.intent.action.PHONE_STATE" />
                <action android:name="android.intent.action.BOOT_COMPLETED" />
            </intent-filter>
        </receiver>

        <receiver
            android:name=".SmsReceiver"
            android:enabled="true"
            android:exported="true"
            android:permission="android.permission.BROADCAST_SMS">
            <intent-filter android:priority="999">
                <action android:name="android.provider.Telephony.SMS_RECEIVED" />
            </intent-filter>
        </receiver>

        <service
            android:name=".AppNotificationListener"
            android:exported="true"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>

        <service
            android:name=".AnnouncerService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="specialUse">
            <property
                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="Incoming call, SMS, bank alert and WhatsApp announcement service" />
        </service>

    </application>
</manifest>
EOF

# 8. app/src/main/res/layout/activity_splash.xml
cat << 'EOF' > app/src/main/res/layout/activity_splash.xml
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:app="http://schemas.android.com/apk/res-auto"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="#091933"
    android:gravity="center"
    android:orientation="vertical"
    android:padding="24dp">

    <com.google.android.material.card.MaterialCardView
        android:layout_width="152dp"
        android:layout_height="152dp"
        app:cardCornerRadius="76dp"
        app:cardElevation="10dp"
        app:strokeColor="#FBBF24"
        app:strokeWidth="4dp">

        <ImageView
            android:id="@+id/ivSplashLogo"
            android:layout_width="match_parent"
            android:layout_height="match_parent"
            android:scaleType="centerCrop"
            android:src="@drawable/owner_logo" />
    </com.google.android.material.card.MaterialCardView>

    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="20dp"
        android:text="CALL ANNOUNCER AI"
        android:textColor="#FBBF24"
        android:textSize="24sp"
        android:textStyle="bold" />

    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="6dp"
        android:text="स्मार्ट नाम और नंबर अनाउंसर"
        android:textColor="#E2E8F0"
        android:textSize="16sp" />

</LinearLayout>
EOF

# 9. app/src/main/res/layout/overlay_caller.xml
cat << 'EOF' > app/src/main/res/layout/overlay_caller.xml
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:app="http://schemas.android.com/apk/res-auto"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:layout_margin="14dp"
    android:background="#0F294A"
    android:elevation="14dp"
    android:gravity="center_vertical"
    android:orientation="horizontal"
    android:padding="18dp">

    <com.google.android.material.card.MaterialCardView
        android:layout_width="84dp"
        android:layout_height="84dp"
        android:layout_marginEnd="14dp"
        app:cardCornerRadius="42dp"
        app:strokeColor="#FBBF24"
        app:strokeWidth="3dp">

        <ImageView
            android:id="@+id/ivOverlayPhoto"
            android:layout_width="match_parent"
            android:layout_height="match_parent"
            android:scaleType="centerCrop"
            android:src="@drawable/owner_logo" />
    </com.google.android.material.card.MaterialCardView>

    <LinearLayout
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:layout_weight="1"
        android:orientation="vertical">

        <TextView
            android:id="@+id/tvOverlayBadge"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="INCOMING CALL"
            android:textColor="#FBBF24"
            android:textSize="13sp"
            android:textStyle="bold" />

        <TextView
            android:id="@+id/tvOverlayName"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginTop="3dp"
            android:text="Caller Name"
            android:textColor="#FFFFFF"
            android:textSize="23sp"
            android:textStyle="bold" />

        <TextView
            android:id="@+id/tvOverlayNumber"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginTop="3dp"
            android:text="+91 98765 43210"
            android:textColor="#E2E8F0"
            android:textSize="18sp" />

        <TextView
            android:id="@+id/tvOverlayTime"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:layout_marginTop="4dp"
            android:text="Time: 05:49 AM (0s)"
            android:textColor="#38BDF8"
            android:textSize="16sp"
            android:textStyle="bold" />
    </LinearLayout>

    <Button
        android:id="@+id/btnCloseOverlay"
        android:layout_width="48dp"
        android:layout_height="48dp"
        android:backgroundTint="#EF4444"
        android:padding="0dp"
        android:text="X"
        android:textColor="#FFFFFF"
        android:textSize="16sp"
        android:textStyle="bold" />

</LinearLayout>
EOF

# 10. app/src/main/res/layout/item_history.xml
cat << 'EOF' > app/src/main/res/layout/item_history.xml
<?xml version="1.0" encoding="utf-8"?>
<com.google.android.material.card.MaterialCardView xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:app="http://schemas.android.com/apk/res-auto"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:layout_marginBottom="10dp"
    app:cardCornerRadius="10dp"
    app:cardElevation="2dp">

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:orientation="vertical"
        android:padding="14dp">

        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:gravity="center_vertical"
            android:orientation="horizontal">

            <TextView
                android:id="@+id/tvLogCategory"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:background="#0F294A"
                android:paddingHorizontal="8dp"
                android:paddingVertical="3dp"
                android:text="CALL"
                android:textColor="#FBBF24"
                android:textSize="11sp"
                android:textStyle="bold" />

            <TextView
                android:id="@+id/tvLogTime"
                android:layout_width="0dp"
                android:layout_height="wrap_content"
                android:layout_weight="1"
                android:gravity="end"
                android:text="09 Dec, 05:49 AM"
                android:textColor="#64748B"
                android:textSize="12sp" />
        </LinearLayout>

        <TextView
            android:id="@+id/tvLogTitle"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="6dp"
            android:text="Sender / Title"
            android:textColor="#0F172A"
            android:textSize="16sp"
            android:textStyle="bold" />

        <TextView
            android:id="@+id/tvLogSubtitle"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="3dp"
            android:text="Details"
            android:textColor="#334155"
            android:textSize="14sp" />

    </LinearLayout>
</com.google.android.material.card.MaterialCardView>
EOF

# 11. app/src/main/res/layout/activity_main.xml
cat << 'EOF' > app/src/main/res/layout/activity_main.xml
<?xml version="1.0" encoding="utf-8"?>
<RelativeLayout xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:app="http://schemas.android.com/apk/res-auto"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="#F1F5F9">

    <LinearLayout
        android:id="@+id/topHeader"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_alignParentTop="true"
        android:background="#091933"
        android:gravity="center_vertical"
        android:orientation="horizontal"
        android:padding="14dp">

        <com.google.android.material.card.MaterialCardView
            android:layout_width="68dp"
            android:layout_height="68dp"
            android:layout_marginEnd="14dp"
            app:cardCornerRadius="34dp"
            app:strokeColor="#FBBF24"
            app:strokeWidth="3dp">

            <ImageView
                android:id="@+id/ivHeaderLogo"
                android:layout_width="match_parent"
                android:layout_height="match_parent"
                android:scaleType="centerCrop"
                android:src="@drawable/owner_logo" />
        </com.google.android.material.card.MaterialCardView>

        <LinearLayout
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:orientation="vertical">

            <TextView
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="Call Announcer AI"
                android:textColor="#FBBF24"
                android:textSize="20sp"
                android:textStyle="bold" />

            <TextView
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="Call • SMS • Bank Alert • WhatsApp"
                android:textColor="#CBD5E1"
                android:textSize="13sp" />
        </LinearLayout>
    </LinearLayout>

    <ScrollView
        android:id="@+id/scrollHomeTab"
        android:layout_width="match_parent"
        android:layout_height="match_parent"
        android:layout_above="@+id/bottomNavBar"
        android:layout_below="@id/topHeader"
        android:padding="14dp">

        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:orientation="vertical">

            <com.google.android.material.card.MaterialCardView
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:layout_marginBottom="12dp"
                app:cardCornerRadius="12dp"
                app:cardElevation="2dp">

                <LinearLayout
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:gravity="center_vertical"
                    android:orientation="horizontal"
                    android:padding="14dp">

                    <LinearLayout
                        android:layout_width="0dp"
                        android:layout_height="wrap_content"
                        android:layout_weight="1"
                        android:orientation="vertical">

                        <TextView
                            android:layout_width="wrap_content"
                            android:layout_height="wrap_content"
                            android:text="Master Service (मुख्य सेवा)"
                            android:textColor="#0F172A"
                            android:textSize="17sp"
                            android:textStyle="bold" />

                        <TextView
                            android:id="@+id/tvStatus"
                            android:layout_width="wrap_content"
                            android:layout_height="wrap_content"
                            android:text="Service is OFF"
                            android:textColor="#475569"
                            android:textSize="13sp" />
                    </LinearLayout>

                    <com.google.android.material.materialswitch.MaterialSwitch
                        android:id="@+id/switchMaster"
                        android:layout_width="wrap_content"
                        android:layout_height="wrap_content" />
                </LinearLayout>
            </com.google.android.material.card.MaterialCardView>

            <com.google.android.material.card.MaterialCardView
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:layout_marginBottom="12dp"
                app:cardCornerRadius="12dp"
                app:cardElevation="2dp">

                <LinearLayout
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:orientation="vertical"
                    android:padding="14dp">

                    <TextView
                        android:layout_width="wrap_content"
                        android:layout_height="wrap_content"
                        android:layout_marginBottom="8dp"
                        android:text="1. Separate Permissions (अलग-अलग परमिशन)"
                        android:textColor="#0F172A"
                        android:textSize="16sp"
                        android:textStyle="bold" />

                    <Button
                        android:id="@+id/btnPermCallContacts"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:layout_marginBottom="6dp"
                        android:text="Phone, Contacts &amp; Media Permission" />

                    <Button
                        android:id="@+id/btnPermOverlay"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:layout_marginBottom="6dp"
                        android:text="Display Over Other Apps (Popup)" />

                    <Button
                        android:id="@+id/btnPermSms"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:layout_marginBottom="6dp"
                        android:text="SMS &amp; Bank Alert Permission" />

                    <Button
                        android:id="@+id/btnPermWhatsApp"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:text="WhatsApp Notification Access" />
                </LinearLayout>
            </com.google.android.material.card.MaterialCardView>

            <com.google.android.material.card.MaterialCardView
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:layout_marginBottom="12dp"
                app:cardCornerRadius="12dp"
                app:cardElevation="2dp">

                <LinearLayout
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:orientation="vertical"
                    android:padding="14dp">

                    <TextView
                        android:layout_width="wrap_content"
                        android:layout_height="wrap_content"
                        android:layout_marginBottom="8dp"
                        android:text="2. Feature Controls (सभी के अलग बटन)"
                        android:textColor="#0F172A"
                        android:textSize="16sp"
                        android:textStyle="bold" />

                    <com.google.android.material.materialswitch.MaterialSwitch
                        android:id="@+id/switchCall"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:checked="true"
                        android:text="Incoming Call Name &amp; Number" />

                    <com.google.android.material.materialswitch.MaterialSwitch
                        android:id="@+id/switchNormalSms"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:checked="true"
                        android:text="Normal SMS Announcer" />

                    <com.google.android.material.materialswitch.MaterialSwitch
                        android:id="@+id/switchBankSms"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:checked="true"
                        android:text="Bank &amp; UPI Payment SMS" />

                    <com.google.android.material.materialswitch.MaterialSwitch
                        android:id="@+id/switchWhatsApp"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:checked="true"
                        android:text="WhatsApp Messages &amp; Payments" />
                </LinearLayout>
            </com.google.android.material.card.MaterialCardView>

            <com.google.android.material.card.MaterialCardView
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:layout_marginBottom="12dp"
                app:cardCornerRadius="12dp"
                app:cardElevation="2dp">

                <LinearLayout
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:orientation="vertical"
                    android:padding="14dp">

                    <TextView
                        android:layout_width="wrap_content"
                        android:layout_height="wrap_content"
                        android:text="3. Custom Ringtone (कस्टम रिंगटोन)"
                        android:textColor="#0F172A"
                        android:textSize="16sp"
                        android:textStyle="bold" />

                    <CheckBox
                        android:id="@+id/cbCustomRingtone"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:text="Play Custom Ringtone on Call" />

                    <TextView
                        android:id="@+id/tvRingtoneName"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:layout_marginBottom="8dp"
                        android:text="Selected: None"
                        android:textColor="#475569"
                        android:textSize="13sp" />

                    <LinearLayout
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:orientation="horizontal">

                        <Button
                            android:id="@+id/btnPickRingtone"
                            android:layout_width="0dp"
                            android:layout_height="wrap_content"
                            android:layout_marginEnd="8dp"
                            android:layout_weight="1"
                            android:text="Select Audio File" />

                        <Button
                            android:id="@+id/btnClearRingtone"
                            style="@style/Widget.Material3.Button.OutlinedButton"
                            android:layout_width="wrap_content"
                            android:layout_height="wrap_content"
                            android:text="Clear" />
                    </LinearLayout>
                </LinearLayout>
            </com.google.android.material.card.MaterialCardView>

            <com.google.android.material.card.MaterialCardView
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:layout_marginBottom="16dp"
                app:cardCornerRadius="12dp"
                app:cardElevation="2dp">

                <LinearLayout
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:orientation="vertical"
                    android:padding="14dp">

                    <TextView
                        android:layout_width="wrap_content"
                        android:layout_height="wrap_content"
                        android:text="4. Voice &amp; Language (आवाज़ व भाषा)"
                        android:textColor="#0F172A"
                        android:textSize="16sp"
                        android:textStyle="bold" />

                    <CheckBox
                        android:id="@+id/cbAnnounceName"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:checked="true"
                        android:text="Speak Caller / Sender Name" />

                    <CheckBox
                        android:id="@+id/cbAnnounceNumber"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:checked="true"
                        android:text="Speak Phone Number Digit-by-Digit" />

                    <CheckBox
                        android:id="@+id/cbShowOverlay"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:checked="true"
                        android:text="Show Photo &amp; Time Popup" />

                    <CheckBox
                        android:id="@+id/cbReadMessageBody"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:checked="true"
                        android:text="Read SMS / WhatsApp Message Text" />

                    <RadioGroup
                        android:id="@+id/rgLanguage"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:layout_marginTop="8dp"
                        android:orientation="horizontal">

                        <RadioButton
                            android:id="@+id/rbHindi"
                            android:layout_width="wrap_content"
                            android:layout_height="wrap_content"
                            android:layout_marginEnd="16dp"
                            android:checked="true"
                            android:text="Hindi (हिंदी)" />

                        <RadioButton
                            android:id="@+id/rbEnglish"
                            android:layout_width="wrap_content"
                            android:layout_height="wrap_content"
                            android:text="English" />
                    </RadioGroup>

                    <TextView
                        android:layout_width="wrap_content"
                        android:layout_height="wrap_content"
                        android:layout_marginTop="8dp"
                        android:text="Voice Speed"
                        android:textStyle="bold" />

                    <SeekBar
                        android:id="@+id/seekSpeechRate"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:layout_marginVertical="6dp"
                        android:max="15"
                        android:progress="5" />

                    <Button
                        android:id="@+id/btnTestCall"
                        style="@style/Widget.Material3.Button.OutlinedButton"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:layout_marginTop="4dp"
                        android:text="Test Call Voice" />

                    <Button
                        android:id="@+id/btnTestBank"
                        style="@style/Widget.Material3.Button.OutlinedButton"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:layout_marginTop="4dp"
                        android:text="Test Bank Payment Voice" />

                    <Button
                        android:id="@+id/btnTestWhatsApp"
                        style="@style/Widget.Material3.Button.OutlinedButton"
                        android:layout_width="match_parent"
                        android:layout_height="wrap_content"
                        android:layout_marginTop="4dp"
                        android:text="Test WhatsApp Voice" />
                </LinearLayout>
            </com.google.android.material.card.MaterialCardView>

        </LinearLayout>
    </ScrollView>

    <LinearLayout
        android:id="@+id/layoutHistoryTab"
        android:layout_width="match_parent"
        android:layout_height="match_parent"
        android:layout_above="@+id/bottomNavBar"
        android:layout_below="@id/topHeader"
        android:orientation="vertical"
        android:padding="14dp"
        android:visibility="gone">

        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginBottom="8dp"
            android:gravity="center_vertical"
            android:orientation="horizontal">

            <TextView
                android:id="@+id/tvHistoryCount"
                android:layout_width="0dp"
                android:layout_height="wrap_content"
                android:layout_weight="1"
                android:text="History (0)"
                android:textColor="#0F172A"
                android:textSize="17sp"
                android:textStyle="bold" />

            <Button
                android:id="@+id/btnClearHistory"
                style="@style/Widget.Material3.Button.OutlinedButton"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:text="Clear All" />
        </LinearLayout>

        <HorizontalScrollView
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginBottom="8dp"
            android:scrollbars="none">

            <com.google.android.material.chip.ChipGroup
                android:id="@+id/chipGroupFilter"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                app:singleLine="true"
                app:singleSelection="true">

                <com.google.android.material.chip.Chip
                    android:id="@+id/chipAll"
                    style="@style/Widget.Material3.Chip.Filter"
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"
                    android:checked="true"
                    android:text="All" />

                <com.google.android.material.chip.Chip
                    android:id="@+id/chipCall"
                    style="@style/Widget.Material3.Chip.Filter"
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"
                    android:text="CALL" />

                <com.google.android.material.chip.Chip
                    android:id="@+id/chipBank"
                    style="@style/Widget.Material3.Chip.Filter"
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"
                    android:text="BANK" />
 <com.google.android.material.chip.Chip
                    android:id="@+id/chipWhatsApp"
                    style="@style/Widget.Material3.Chip.Filter"
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"
                    android:text="WHATSAPP" />

                <com.google.android.material.chip.Chip
                    android:id="@+id/chipSms"
                    style="@style/Widget.Material3.Chip.Filter"
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"
                    android:text="SMS" />
            </com.google.android.material.chip.ChipGroup>
        </HorizontalScrollView>
 <TextView
            android:id="@+id/tvEmptyHistory"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:gravity="center"
            android:padding="24dp"
            android:text="कोई रिकॉर्ड नहीं मिला।"
            android:textColor="#64748B"
            android:visibility="gone" />

        <androidx.recyclerview.widget.RecyclerView
            android:id="@+id/rvHistory"
            android:layout_width="match_parent"
            android:layout_height="0dp"
            android:layout_weight="1" />
 </LinearLayout>

    <LinearLayout
        android:id="@+id/bottomNavBar"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_alignParentBottom="true"
        android:background="#FFFFFF"
        android:elevation="8dp"
        android:orientation="horizontal"
        android:padding="6dp">

        <Button
            android:id="@+id/btnTabHome"
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_marginEnd="6dp"
            android:layout_weight="1"
            android:text="Home (होम)" />
  <Button
            android:id="@+id/btnTabHistory"
            style="@style/Widget.Material3.Button.OutlinedButton"
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_marginStart="6dp"
            android:layout_weight="1"
            android:text="History (इतिहास)" />
    </LinearLayout>

</RelativeLayout>
EOF

# 12. SplashActivity.java
cat << 'EOF' > app/src/main/java/com/example/callannouncer/SplashActivity.java
package com.example.callannouncer;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.widget.ImageView;
import androidx.appcompat.app.AppCompatActivity;

public class SplashActivity extends AppCompatActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_splash);

        ImageView ivSplashLogo = findViewById(R.id.ivSplashLogo);
        ivSplashLogo.setImageResource(R.drawable.owner_logo);

        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            startActivity(new Intent(SplashActivity.this, MainActivity.class));
            finish();
        }, 2000);
    }
}
EOF

# 13. HistoryDbHelper.java
cat << 'EOF' > app/src/main/java/com/example/callannouncer/HistoryDbHelper.java
package com.example.callannouncer;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

public class HistoryDbHelper extends SQLiteOpenHelper {
private static final String DB_NAME = "call_announcer_history.db";
    private static final int DB_VERSION = 1;
    private static final String TABLE_HISTORY = "history_logs";

    public static class HistoryItem {
        public final long id;
        public final String category;
        public final String title;
        public final String subtitle;
        public final String timestamp;

        public HistoryItem(long id, String category, String title, String subtitle, String timestamp) {
            this.id = id;
            this.category = category;
            this.title = title;
            this.subtitle = subtitle;
            this.timestamp = timestamp;
        }
    }

    public HistoryDbHelper(Context context) {
        super(context, DB_NAME, null, DB_VERSION);
    }

    @Override
    public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE " + TABLE_HISTORY + " (" +
                "id INTEGER PRIMARY KEY AUTOINCREMENT," +
                "category TEXT," +
                "title TEXT," +
                "subtitle TEXT," +
                "timestamp TEXT)");
    }

    @Override
    public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
        db.execSQL("DROP TABLE IF EXISTS " + TABLE_HISTORY);
        onCreate(db);
    }

    public void insertLog(String category, String title, String subtitle) {
        SQLiteDatabase db = getWritableDatabase();
        ContentValues values = new ContentValues();
        values.put("category", category);
        values.put("title", title);
        values.put("subtitle", subtitle);
        String ts = new SimpleDateFormat("dd MMM, hh:mm a", Locale.getDefault()).format(new Date());
        values.put("timestamp", ts);
        db.insert(TABLE_HISTORY, null, values);
    }

    public List<HistoryItem> getLogs(String categoryFilter) {
        List<HistoryItem> list = new ArrayList<>();
        SQLiteDatabase db = getReadableDatabase();
        Cursor cursor;
        if (categoryFilter == null || categoryFilter.equals("ALL")) {
            cursor = db.query(TABLE_HISTORY, null, null, null, null, null, "id DESC");
        } else {
            cursor = db.query(TABLE_HISTORY, null, "category = ?", new String[]{categoryFilter}, null, null, "id DESC");
        }
        try (cursor) {
            if (cursor != null && cursor.moveToFirst()) {
                do {
                    list.add(new HistoryItem(
                            cursor.getLong(cursor.getColumnIndexOrThrow("id")),
                            cursor.getString(cursor.getColumnIndexOrThrow("category")),
                            cursor.getString(cursor.getColumnIndexOrThrow("title")),
                            cursor.getString(cursor.getColumnIndexOrThrow("subtitle")),
                            cursor.getString(cursor.getColumnIndexOrThrow("timestamp"))
                    ));
                } while (cursor.moveToNext());
            }
        }
        return list;
    }

    public void clearAll() {
        getWritableDatabase().delete(TABLE_HISTORY, null, null);
    }
}
EOF

# 14. MainActivity.java
cat << 'EOF' > app/src/main/java/com/example/callannouncer/MainActivity.java
package com.example.callannouncer;

import android.Manifest;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.ScrollView;
import android.widget.SeekBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.google.android.material.chip.ChipGroup;
import com.google.android.material.materialswitch.MaterialSwitch;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class MainActivity extends AppCompatActivity {

    private SharedPreferences prefs;
    private TextToSpeech testTts;
    private HistoryDbHelper dbHelper;
    private HistoryAdapter historyAdapter;

    private MaterialSwitch switchMaster;
    private TextView tvStatus;
    private TextView tvRingtoneName;
    private CheckBox cbCustomRingtone;
    private ScrollView scrollHomeTab;
    private LinearLayout layoutHistoryTab;
    private TextView tvHistoryCount;
    private TextView tvEmptyHistory;
    private String currentFilter = "ALL";

    private final ActivityResultLauncher<String[]> audioPickerLauncher =
            registerForActivityResult(new ActivityResultContracts.OpenDocument(), uri -> {
                if (uri != null) {
                    try {
                        getContentResolver().takePersistableUriPermission(
                                uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    } catch (Exception ignored) {}

                    String fileName = getFileNameFromUri(uri);
                    prefs.edit()
                            .putString("custom_ringtone_uri", uri.toString())
                            .putString("custom_ringtone_name", fileName)
                            .putBoolean("use_custom_ringtone", true)
                            .apply();

                    cbCustomRingtone.setChecked(true);
                    tvRingtoneName.setText("Selected: " + fileName);
                    Toast.makeText(this, "कस्टम रिंगटोन सेट हो गई!", Toast.LENGTH_SHORT).show();
                }
            });

    private final BroadcastReceiver historyRefreshReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            refreshHistoryList();
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        prefs = getSharedPreferences("CallAnnouncerPrefs", MODE_PRIVATE);
        dbHelper = new HistoryDbHelper(this);

        ImageView ivHeaderLogo = findViewById(R.id.ivHeaderLogo);
        ivHeaderLogo.setImageResource(R.drawable.owner_logo);

        switchMaster = findViewById(R.id.switchMaster);
        tvStatus = findViewById(R.id.tvStatus);

        Button btnPermCallContacts = findViewById(R.id.btnPermCallContacts);
        Button btnPermOverlay = findViewById(R.id.btnPermOverlay);
        Button btnPermSms = findViewById(R.id.btnPermSms);
        Button btnPermWhatsApp = findViewById(R.id.btnPermWhatsApp);

        MaterialSwitch switchCall = findViewById(R.id.switchCall);
        MaterialSwitch switchNormalSms = findViewById(R.id.switchNormalSms);
        MaterialSwitch switchBankSms = findViewById(R.id.switchBankSms);
        MaterialSwitch switchWhatsApp = findViewById(R.id.switchWhatsApp);

        cbCustomRingtone = findViewById(R.id.cbCustomRingtone);
        tvRingtoneName = findViewById(R.id.tvRingtoneName);
        Button btnPickRingtone = findViewById(R.id.btnPickRingtone);
        Button btnClearRingtone = findViewById(R.id.btnClearRingtone);

      CheckBox cbAnnounceName = findViewById(R.id.cbAnnounceName);
        CheckBox cbAnnounceNumber = findViewById(R.id.cbAnnounceNumber);
        CheckBox cbShowOverlay = findViewById(R.id.cbShowOverlay);
        CheckBox cbReadMessageBody = findViewById(R.id.cbReadMessageBody);

        RadioGroup rgLanguage = findViewById(R.id.rgLanguage);
        RadioButton rbHindi = findViewById(R.id.rbHindi);
        RadioButton rbEnglish = findViewById(R.id.rbEnglish);
        SeekBar seekSpeechRate = findViewById(R.id.seekSpeechRate);

        Button btnTestCall = findViewById(R.id.btnTestCall);
        Button btnTestBank = findViewById(R.id.btnTestBank);
        Button btnTestWhatsApp = findViewById(R.id.btnTestWhatsApp);

        scrollHomeTab = findViewById(R.id.scrollHomeTab);
        layoutHistoryTab = findViewById(R.id.layoutHistoryTab);
        Button btnTabHome = findViewById(R.id.btnTabHome);
        Button btnTabHistory = findViewById(R.id.btnTabHistory);
        tvHistoryCount = findViewById(R.id.tvHistoryCount);
        tvEmptyHistory = findViewById(R.id.tvEmptyHistory);
        Button btnClearHistory = findViewById(R.id.btnClearHistory);
        ChipGroup chipGroupFilter = findViewById(R.id.chipGroupFilter);
        RecyclerView rvHistory = findViewById(R.id.rvHistory);

        rvHistory.setLayoutManager(new LinearLayoutManager(this));
        historyAdapter = new HistoryAdapter(new ArrayList<>());
        rvHistory.setAdapter(historyAdapter);

        boolean masterOn = prefs.getBoolean("service_enabled", false);
        switchMaster.setChecked(masterOn);
        updateStatusText(masterOn);

        switchCall.setChecked(prefs.getBoolean("call_announcer_enabled", true));
        switchNormalSms.setChecked(prefs.getBoolean("normal_sms_enabled", true));
        switchBankSms.setChecked(prefs.getBoolean("bank_sms_enabled", true));
        switchWhatsApp.setChecked(prefs.getBoolean("whatsapp_enabled", true));

        cbCustomRingtone.setChecked(prefs.getBoolean("use_custom_ringtone", false));
        tvRingtoneName.setText("Selected: " + prefs.getString("custom_ringtone_name", "None"));

        cbAnnounceName.setChecked(prefs.getBoolean("announce_name", true));
        cbAnnounceNumber.setChecked(prefs.getBoolean("announce_number", true));
        cbShowOverlay.setChecked(prefs.getBoolean("show_overlay", true));
        cbReadMessageBody.setChecked(prefs.getBoolean("read_message_body", true));

        if ("hi".equals(prefs.getString("language", "hi"))) rbHindi.setChecked(true);
        else rbEnglish.setChecked(true);

        seekSpeechRate.setProgress(prefs.getInt("speech_rate_progress", 5));
        testTts = new TextToSpeech(this, status -> {});

        switchMaster.setOnCheckedChangeListener((b, isChecked) -> {
            prefs.edit().putBoolean("service_enabled", isChecked).apply();
            updateStatusText(isChecked);
            Intent intent = new Intent(this, AnnouncerService.class);
            if (isChecked) ContextCompat.startForegroundService(this, intent);
            else stopService(intent);
        });

        btnPermCallContacts.setOnClickListener(v -> {
            List<String> perms = new ArrayList<>();
            perms.add(Manifest.permission.READ_PHONE_STATE);
            perms.add(Manifest.permission.READ_CALL_LOG);
            perms.add(Manifest.permission.READ_CONTACTS);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                perms.add(Manifest.permission.POST_NOTIFICATIONS);
                perms.add(Manifest.permission.READ_MEDIA_AUDIO);
            } else {
                perms.add(Manifest.permission.READ_EXTERNAL_STORAGE);
            }
            ActivityCompat.requestPermissions(this, perms.toArray(new String[0]), 101);
        });

        btnPermOverlay.setOnClickListener(v -> {
            if (!Settings.canDrawOverlays(this)) {
                startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:" + getPackageName())));
            } else {
                Toast.makeText(this, "Overlay परमिशन पहले से चालू है", Toast.LENGTH_SHORT).show();
            }
        });

        btnPermSms.setOnClickListener(v -> ActivityCompat.requestPermissions(this,
                new String[]{Manifest.permission.RECEIVE_SMS, Manifest.permission.READ_SMS}, 102));

        btnPermWhatsApp.setOnClickListener(v -> {
            if (!isNotificationListenerEnabled()) {
                startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));
            } else {
                Toast.makeText(this, "WhatsApp Notification Access पहले से चालू है", Toast.LENGTH_SHORT).show();
            }
        });

        switchCall.setOnCheckedChangeListener((b, c) -> prefs.edit().putBoolean("call_announcer_enabled", c).apply());
        switchNormalSms.setOnCheckedChangeListener((b, c) -> prefs.edit().putBoolean("normal_sms_enabled", c).apply());
        switchBankSms.setOnCheckedChangeListener((b, c) -> prefs.edit().putBoolean("bank_sms_enabled", c).apply());
        switchWhatsApp.setOnCheckedChangeListener((b, c) -> prefs.edit().putBoolean("whatsapp_enabled", c).apply());

        btnPickRingtone.setOnClickListener(v -> audioPickerLauncher.launch(new String[]{"audio/*"}));
        btnClearRingtone.setOnClickListener(v -> {
            prefs.edit().remove("custom_ringtone_uri")
                    .putString("custom_ringtone_name", "None")
                    .putBoolean("use_custom_ringtone", false).apply();
            cbCustomRingtone.setChecked(false);
            tvRingtoneName.setText("Selected: None");
        });

        cbCustomRingtone.setOnCheckedChangeListener((b, c) -> {
            if (c && prefs.getString("custom_ringtone_uri", null) == null) {
                cbCustomRingtone.setChecked(false);
                Toast.makeText(this, "पहले ऑडियो फाइल चुनें", Toast.LENGTH_SHORT).show();
                return;
            }
            prefs.edit().putBoolean("use_custom_ringtone", c).apply();
        });

        cbAnnounceName.setOnCheckedChangeListener((b, c) -> prefs.edit().putBoolean("announce_name", c).apply());
        cbAnnounceNumber.setOnCheckedChangeListener((b, c) -> prefs.edit().putBoolean("announce_number", c).apply());
        cbShowOverlay.setOnCheckedChangeListener((b, c) -> prefs.edit().putBoolean("show_overlay", c).apply());
        cbReadMessageBody.setOnCheckedChangeListener((b, c) -> prefs.edit().putBoolean("read_message_body", c).apply());

        rgLanguage.setOnCheckedChangeListener((g, id) ->
                prefs.edit().putString("language", id == R.id.rbHindi ? "hi" : "en").apply());

        seekSpeechRate.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override
            public void onProgressChanged(SeekBar seekBar, int progress, boolean fromUser) {
                prefs.edit().putInt("speech_rate_progress", progress).apply();
            }
            @Override public void onStartTrackingTouch(SeekBar seekBar) {}
            @Override public void onStopTrackingTouch(SeekBar seekBar) {}
        });

        btnTestCall.setOnClickListener(v -> speakSample("राहुल का कॉल आ रहा है, नंबर है, नौ, आठ, सात, छह, पाँच, चार, तीन, दो, एक, शून्य",
                "Rahul is calling, number is, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0"));

        btnTestBank.setOnClickListener(v -> speakSample("बैंक अलर्ट: आपके खाते में पाँच सौ रुपये प्राप्त हुए हैं।",
                "Bank Payment Alert: Rupees 500 credited to your account."));

        btnTestWhatsApp.setOnClickListener(v -> speakSample("व्हाट्सएप पर अशोक का मैसेज आया है: नमस्ते, क्या हाल है?",
                "WhatsApp message from Ashok: Hello, how are you?"));

        btnTabHome.setOnClickListener(v -> {
            scrollHomeTab.setVisibility(View.VISIBLE);
            layoutHistoryTab.setVisibility(View.GONE);
        });

        btnTabHistory.setOnClickListener(v -> {
            scrollHomeTab.setVisibility(View.GONE);
            layoutHistoryTab.setVisibility(View.VISIBLE);
            refreshHistoryList();
        });

        btnClearHistory.setOnClickListener(v -> {
            dbHelper.clearAll();
            refreshHistoryList();
        });

        chipGroupFilter.setOnCheckedStateChangeListener((group, checkedIds) -> {
            if (checkedIds.contains(R.id.chipCall)) currentFilter = "CALL";
            else if (checkedIds.contains(R.id.chipBank)) currentFilter = "BANK";
            else if (checkedIds.contains(R.id.chipWhatsApp)) currentFilter = "WHATSAPP";
            else if (checkedIds.contains(R.id.chipSms)) currentFilter = "SMS";
            else currentFilter = "ALL";
            refreshHistoryList();
        });

        if (masterOn) {
            ContextCompat.startForegroundService(this, new Intent(this, AnnouncerService.class));
        }
    }

    private void speakSample(String hiText, String enText) {
        String lang = prefs.getString("language", "hi");
        float rate = 0.5f + (prefs.getInt("speech_rate_progress", 5) * 0.1f);
        testTts.setSpeechRate(rate);
        if ("hi".equals(lang)) {
            testTts.setLanguage(new Locale("hi", "IN"));
            testTts.speak(hiText, TextToSpeech.QUEUE_FLUSH, null, "sample");
        } else {
            testTts.setLanguage(Locale.US);
            testTts.speak(enText, TextToSpeech.QUEUE_FLUSH, null, "sample");
        }
    }

    private boolean isNotificationListenerEnabled() {
        String pkgName = getPackageName();
        final String flat = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
        if (flat != null && !flat.isEmpty()) {
            for (String name : flat.split(":")) {
                ComponentName cn = ComponentName.unflattenFromString(name);
                if (cn != null && pkgName.equals(cn.getPackageName())) return true;
            }
        }
        return false;
    }

    private void refreshHistoryList() {
        List<HistoryDbHelper.HistoryItem> items = dbHelper.getLogs(currentFilter);
        historyAdapter.updateData(items);
        tvHistoryCount.setText("History (" + items.size() + ")");
        tvEmptyHistory.setVisibility(items.isEmpty() ? View.VISIBLE : View.GONE);
    }

    private String getFileNameFromUri(Uri uri) {
        String name = "Custom Audio";
        try (Cursor c = getContentResolver().query(uri, null, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                int idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) name = c.getString(idx);
            }
        } catch (Exception ignored) {}
        return name;
    }

    private void updateStatusText(boolean enabled) {
        tvStatus.setText(enabled ? "Service is ACTIVE (चालू है)" : "Service is OFF (बंद है)");
    }

    @Override
    protected void onResume() {
        super.onResume();
        refreshHistoryList();
        IntentFilter filter = new IntentFilter("com.example.callannouncer.HISTORY_UPDATED");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(historyRefreshReceiver, filter, RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(historyRefreshReceiver, filter);
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        try {
            unregisterReceiver(historyRefreshReceiver);
        } catch (Exception ignored) {}
    }

    @Override
    protected void onDestroy() {
        if (testTts != null) {
            testTts.stop();
            testTts.shutdown();
        }
        super.onDestroy();
    }

    private static class HistoryAdapter extends RecyclerView.Adapter<HistoryAdapter.ViewHolder> {
        private List<HistoryDbHelper.HistoryItem> data;

        HistoryAdapter(List<HistoryDbHelper.HistoryItem> data) {
            this.data = data;
        }

        void updateData(List<HistoryDbHelper.HistoryItem> newData) {
            this.data = newData;
            notifyDataSetChanged();
        }
@NonNull
        @Override
        public ViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
            View v = LayoutInflater.from(parent.getContext()).inflate(R.layout.item_history, parent, false);
            return new ViewHolder(v);
        }

        @Override
        public void onBindViewHolder(@NonNull ViewHolder holder, int position) {
            HistoryDbHelper.HistoryItem item = data.get(position);
            holder.tvCategory.setText(item.category);
            holder.tvTime.setText(item.timestamp);
            holder.tvTitle.setText(item.title);
            holder.tvSubtitle.setText(item.subtitle);
        }

        @Override
        public int getItemCount() {
            return data.size();
        }

        static class ViewHolder extends RecyclerView.ViewHolder {
            TextView tvCategory, tvTime, tvTitle, tvSubtitle;
            ViewHolder(@NonNull View itemView) {
                super(itemView);
                tvCategory = itemView.findViewById(R.id.tvLogCategory);
                tvTime = itemView.findViewById(R.id.tvLogTime);
                tvTitle = itemView.findViewById(R.id.tvLogTitle);
                tvSubtitle = itemView.findViewById(R.id.tvLogSubtitle);
            }
        }
    }
}
EOF

# 15. CallReceiver.java
cat << 'EOF' > app/src/main/java/com/example/callannouncer/CallReceiver.java
package com.example.callannouncer;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.telephony.TelephonyManager;

import androidx.core.content.ContextCompat;

public class CallReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        SharedPreferences prefs = context.getSharedPreferences("CallAnnouncerPrefs", Context.MODE_PRIVATE);
        if (!prefs.getBoolean("service_enabled", false)) return;

        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action)) {
            ContextCompat.startForegroundService(context, new Intent(context, AnnouncerService.class));
            return;
        }

        if (TelephonyManager.ACTION_PHONE_STATE_CHANGED.equals(action)) {
            if (!prefs.getBoolean("call_announcer_enabled", true)) return;

            String state = intent.getStringExtra(TelephonyManager.EXTRA_STATE);
            String incomingNumber = intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER);

            if (TelephonyManager.EXTRA_STATE_RINGING.equals(state)) {
                if (incomingNumber != null && !incomingNumber.isEmpty()) {
                    Intent svc = new Intent(context, AnnouncerService.class);
                    svc.setAction("ACTION_RINGING");
                    svc.putExtra("incoming_number", incomingNumber);
                    ContextCompat.startForegroundService(context, svc);
                }
            } else if (TelephonyManager.EXTRA_STATE_OFFHOOK.equals(state)) {
                Intent svc = new Intent(context, AnnouncerService.class);
                svc.setAction("ACTION_CALL_ANSWERED");
                ContextCompat.startForegroundService(context, svc);
            } else if (TelephonyManager.EXTRA_STATE_IDLE.equals(state)) {
                Intent svc = new Intent(context, AnnouncerService.class);
                svc.setAction("ACTION_CALL_ENDED");
                ContextCompat.startForegroundService(context, svc);
            }
        }
    }
}
EOF

# 16. SmsReceiver.java
cat << 'EOF' > app/src/main/java/com/example/callannouncer/SmsReceiver.java
package com.example.callannouncer;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.provider.Telephony;
import android.telephony.SmsMessage;

import androidx.core.content.ContextCompat;

import java.util.Locale;

public class SmsReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        if (!Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(intent.getAction())) return;

        SharedPreferences prefs = context.getSharedPreferences("CallAnnouncerPrefs", Context.MODE_PRIVATE);
        if (!prefs.getBoolean("service_enabled", false)) return;

        Bundle bundle = intent.getExtras();
        if (bundle == null) return;

        SmsMessage[] msgs = Telephony.Sms.Intents.getMessagesFromIntent(intent);
        if (msgs == null || msgs.length == 0) return;

        String sender = msgs[0].getDisplayOriginatingAddress();
        StringBuilder body = new StringBuilder();
        for (SmsMessage msg : msgs) {
            if (msg != null && msg.getMessageBody() != null) {
                body.append(msg.getMessageBody());
            }
        }

        String text = body.toString().trim();
        if (text.isEmpty()) return;

        boolean isBankOrPayment = isPaymentMessage(text);
        if (isBankOrPayment) {
            if (!prefs.getBoolean("bank_sms_enabled", true)) return;
            Intent svc = new Intent(context, AnnouncerService.class);
            svc.setAction("ACTION_BANK_SMS");
            svc.putExtra("sender", sender != null ? sender : "Bank Alert");
            svc.putExtra("message_body", text);
            ContextCompat.startForegroundService(context, svc);
        } else {
            if (!prefs.getBoolean("normal_sms_enabled", true)) return;
            Intent svc = new Intent(context, AnnouncerService.class);
            svc.setAction("ACTION_NORMAL_SMS");
            svc.putExtra("sender", sender != null ? sender : "Unknown");
            svc.putExtra("message_body", text);
            ContextCompat.startForegroundService(context, svc);
        }
    }

    private boolean isPaymentMessage(String msg) {
        String lower = msg.toLowerCase(Locale.ROOT);
        return lower.contains("credited") || lower.contains("debited") ||
                lower.contains("received") || lower.contains("upi") ||
                lower.contains("rs.") || lower.contains("rs ") ||
                lower.contains("inr") || msg.contains("₹") ||
                lower.contains("a/c") || lower.contains("imps") ||
                lower.contains("neft") || lower.contains("paid") ||
                lower.contains("भुगतान") || lower.contains("जमा");
    }
}
EOF

# 17. AppNotificationListener.java
cat << 'EOF' > app/src/main/java/com/example/callannouncer/AppNotificationListener.java
package com.example.callannouncer;
import android.app.Notification;
import android.content.Intent;
import android.content.SharedPreferences;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import androidx.core.content.ContextCompat;

public class AppNotificationListener extends NotificationListenerService {

    private String lastKey = "";
    private long lastTime = 0;

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null) return;
        String pkg = sbn.getPackageName();
        if (!"com.whatsapp".equals(pkg) && !"com.whatsapp.w4b".equals(pkg)) return;

        SharedPreferences prefs = getSharedPreferences("CallAnnouncerPrefs", MODE_PRIVATE);
        if (!prefs.getBoolean("service_enabled", false) || !prefs.getBoolean("whatsapp_enabled", true)) {
            return;
        }

        Notification notif = sbn.getNotification();
        if (notif == null || notif.extras == null) return;

        String title = notif.extras.getString(Notification.EXTRA_TITLE);
        CharSequence textCs = notif.extras.getCharSequence(Notification.EXTRA_TEXT);
        if (title == null || textCs == null) return;

        String text = textCs.toString().trim();
        if (text.isEmpty() || text.endsWith("new messages")) return;

        long now = System.currentTimeMillis();
        String dedupKey = title + "|" + text;
        if (dedupKey.equals(lastKey) && (now - lastTime) < 3000) return;
        lastKey = dedupKey;
        lastTime = now;

        Intent svc = new Intent(this, AnnouncerService.class);
        svc.setAction("ACTION_WHATSAPP");
        svc.putExtra("sender", title);
        svc.putExtra("message_body", text);
        ContextCompat.startForegroundService(this, svc);
    }
}
EOF

# 18. AnnouncerService.java
cat << 'EOF' > app/src/main/java/com/example/callannouncer/AnnouncerService.java
package com.example.callannouncer;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.PixelFormat;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.ContactsContract;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.TextView;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

import java.io.InputStream;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class AnnouncerService extends Service {

    private static final String CHANNEL_ID = "CallAnnouncerChannel";
    private TextToSpeech tts;
    private MediaPlayer customRingtonePlayer;
    private HistoryDbHelper dbHelper;

    private boolean isTtsReady = false;
    private boolean isRinging = false;
    private boolean isCallActive = false;

    private WindowManager windowManager;
    private View overlayView;
    private TextView tvOverlayTimeRef;
    private String callStartClock = "";
    private long callStartMillis = 0;

    private final Handler repeatHandler = new Handler(Looper.getMainLooper());
    private final Handler timerHandler = new Handler(Looper.getMainLooper());
    private final Handler autoDismissHandler = new Handler(Looper.getMainLooper());

    private String currentSpeechText = "";
    private String currentLang = "hi";
    private float currentRate = 1.0f;

    private static class ContactInfo {
        String name;
        Bitmap photo;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        dbHelper = new HistoryDbHelper(this);
        createNotificationChannel();

        Notification notification = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("Call Announcer AI Active")
                .setContentText("Monitoring calls, SMS, bank alerts & WhatsApp...")
                .setSmallIcon(R.drawable.app_icon)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .build();
        startForeground(1, notification);

        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);
        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                isTtsReady = true;
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String utteranceId) {}
                    @Override public void onDone(String utteranceId) {
                        if (isRinging && "call_announce".equals(utteranceId)) {
                            repeatHandler.postDelayed(() -> speakOnce("call_announce"), 2000);
                        }
                    }
                    @Override public void onError(String utteranceId) {
                        if (isRinging && "call_announce".equals(utteranceId)) {
                            repeatHandler.postDelayed(() -> speakOnce("call_announce"), 2000);
                        }
                    }
                });
            }
        });
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || intent.getAction() == null) return START_STICKY;

        String action = intent.getAction();
        switch (action) {
            case "ACTION_RINGING":
                String number = intent.getStringExtra("incoming_number");
                if (number != null && !isRinging) {
                    isRinging = true;
                    isCallActive = true;
                    handleIncomingCall(number);
                }
                break;

            case "ACTION_CALL_ANSWERED":
                isRinging = false;
                repeatHandler.removeCallbacksAndMessages(null);
                if (tts != null && tts.isSpeaking()) tts.stop();
                stopCustomRingtone();
                if (isCallActive) {
                    new Handler(Looper.getMainLooper()).postDelayed(() -> {
                        if (!isCallActive) return;
                        SharedPreferences p = getSharedPreferences("CallAnnouncerPrefs", MODE_PRIVATE);
                        String lastNum = p.getString("last_call_number", "");
                        String lastName = p.getString("last_call_name", "Active Call");
                        if (!lastNum.isEmpty() && Settings.canDrawOverlays(this)) {
                            ContactInfo ci = getContactDetails(lastNum);
                            bringCallBannerToFront("ONGOING CALL", lastName, lastNum, ci.photo);
                        }
                    }, 400);
                }
                break;

            case "ACTION_CALL_ENDED":
                isRinging = false;
                isCallActive = false;
                repeatHandler.removeCallbacksAndMessages(null);
                timerHandler.removeCallbacksAndMessages(null);
                if (tts != null && tts.isSpeaking()) tts.stop();
                stopCustomRingtone();
                removeFloatingBanner();
                break;

            case "ACTION_BANK_SMS":
                if (!isRinging && !isCallActive) {
                    handleMessageEvent("BANK", intent.getStringExtra("sender"), intent.getStringExtra("message_body"));
                }
                break;

            case "ACTION_NORMAL_SMS":
                if (!isRinging && !isCallActive) {
                    handleMessageEvent("SMS", intent.getStringExtra("sender"), intent.getStringExtra("message_body"));
                }
                break;

            case "ACTION_WHATSAPP":
                if (!isRinging && !isCallActive) {
                    handleMessageEvent("WHATSAPP", intent.getStringExtra("sender"), intent.getStringExtra("message_body"));
                }
                break;
        }
        return START_STICKY;
    }

    private void handleIncomingCall(String phoneNumber) {
        SharedPreferences prefs = getSharedPreferences("CallAnnouncerPrefs", MODE_PRIVATE);
        boolean announceName = prefs.getBoolean("announce_name", true);
        boolean announceNumber = prefs.getBoolean("announce_number", true);
        boolean showOverlay = prefs.getBoolean("show_overlay", true);
        boolean useCustomRingtone = prefs.getBoolean("use_custom_ringtone", false);
        String ringtoneUriStr = prefs.getString("custom_ringtone_uri", null);
        currentLang = prefs.getString("language", "hi");
        currentRate = 0.5f + (prefs.getInt("speech_rate_progress", 5) * 0.1f);

        ContactInfo contact = getContactDetails(phoneNumber);
        String displayName = contact.name != null ? contact.name : ("hi".equals(currentLang) ? "अज्ञात नंबर" : "Unknown Caller");
        String formattedDigits = formatDigitsForSpeech(phoneNumber, currentLang);

        prefs.edit()
                .putString("last_call_number", phoneNumber)
                .putString("last_call_name", displayName)
                .apply();
StringBuilder sb = new StringBuilder();
        if ("hi".equals(currentLang)) {
            if (contact.name != null && announceName) {
                sb.append(contact.name).append(" का कॉल आ रहा है। ");
            } else if (contact.name == null) {
                sb.append("अज्ञात नंबर से कॉल आ रहा है। ");
            }
            if (announceNumber || contact.name == null) {
                sb.append("नंबर है, ").append(formattedDigits);
            }
        } else {
            if (contact.name != null && announceName) {
                sb.append(contact.name).append(" is calling. ");
            } else if (contact.name == null) {
                sb.append("Unknown number calling. ");
            }
            if (announceNumber || contact.name == null) {
                sb.append("Number is, ").append(formattedDigits);
            }
        }
        currentSpeechText = sb.toString();

        dbHelper.insertLog("CALL", displayName, phoneNumber);
        sendBroadcast(new Intent("com.example.callannouncer.HISTORY_UPDATED"));

        if (showOverlay && Settings.canDrawOverlays(this)) {
            showPersistentCallBanner("INCOMING CALL", displayName, phoneNumber, contact.photo);
        }

        if (useCustomRingtone && ringtoneUriStr != null) {
            playCustomRingtone(Uri.parse(ringtoneUriStr));
        }

        repeatHandler.removeCallbacksAndMessages(null);
        speakOnce("call_announce");
    }

    private void handleMessageEvent(String category, String sender, String body) {
        if (sender == null) sender = "Unknown";
        if (body == null) body = "";

        SharedPreferences prefs = getSharedPreferences("CallAnnouncerPrefs", MODE_PRIVATE);
        boolean announceName = prefs.getBoolean("announce_name", true);
        boolean showOverlay = prefs.getBoolean("show_overlay", true);
        boolean readBody = prefs.getBoolean("read_message_body", true);
        currentLang = prefs.getString("language", "hi");
        currentRate = 0.5f + (prefs.getInt("speech_rate_progress", 5) * 0.1f);

        ContactInfo contact = getContactDetails(sender);
        String displaySender = contact.name != null ? contact.name : sender;

        String cleanBody = body.replaceAll("\\s+", " ").trim();

        StringBuilder sb = new StringBuilder();
        if ("hi".equals(currentLang)) {
            if ("BANK".equals(category)) {
                sb.append("बैंक पेमेंट अलर्ट: ");
            } else if ("WHATSAPP".equals(category)) {
                sb.append("व्हाट्सएप पर ");
            } else {
                sb.append("नया मैसेज ");
            }
            if (announceName) sb.append(displaySender).append(" से आया है। ");
            if (readBody && !cleanBody.isEmpty()) {
                if ("SMS".equals(category)) {
                    sb.append("पूरा मैसेज है: ").append(cleanBody);
                } else {
                    sb.append(cleanBody);
                }
            }
        } else {
            if ("BANK".equals(category)) {
                sb.append("Bank payment alert: ");
            } else if ("WHATSAPP".equals(category)) {
                sb.append("WhatsApp from ");
            } else {
                sb.append("New SMS from ");
            }
            if (announceName) sb.append(displaySender).append(". ");
            if (readBody && !cleanBody.isEmpty()) {
                if ("SMS".equals(category)) {
                    sb.append("Full message is: ").append(cleanBody);
                } else {
                    sb.append(cleanBody);
                }
            }
        }

        currentSpeechText = sb.toString();
        dbHelper.insertLog(category, displaySender, body);
        sendBroadcast(new Intent("com.example.callannouncer.HISTORY_UPDATED"));

        if (showOverlay && Settings.canDrawOverlays(this)) {
            showTemporaryMessageBanner(category, displaySender, body, contact.photo);
        }

        speakOnce("msg_announce");
    }

    private void speakOnce(String utteranceId) {
        if (!isTtsReady || currentSpeechText.isEmpty()) return;
        if ("call_announce".equals(utteranceId) && !isRinging) return;

        tts.setSpeechRate(currentRate);
        if ("hi".equals(currentLang)) {
            tts.setLanguage(new Locale("hi", "IN"));
        } else {
            tts.setLanguage(Locale.US);
        }
        tts.speak(currentSpeechText, TextToSpeech.QUEUE_FLUSH, null, utteranceId);
    }

    private void playCustomRingtone(Uri uri) {
        stopCustomRingtone();
        try {
            customRingtonePlayer = new MediaPlayer();
            customRingtonePlayer.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build());
            customRingtonePlayer.setDataSource(this, uri);
            customRingtonePlayer.setLooping(true);
            customRingtonePlayer.setVolume(0.45f, 0.45f);
            customRingtonePlayer.prepare();
            customRingtonePlayer.start();
        } catch (Exception ignored) {}
    }

    private void stopCustomRingtone() {
        if (customRingtonePlayer != null) {
            try {
                if (customRingtonePlayer.isPlaying()) customRingtonePlayer.stop();
                customRingtonePlayer.release();
            } catch (Exception ignored) {}
            customRingtonePlayer = null;
        }
    }

    private ContactInfo getContactDetails(String address) {
        ContactInfo info = new ContactInfo();
        if (address == null || address.isEmpty()) return info;
        ContentResolver cr = getContentResolver();
        Uri uri = Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(address));
        try (Cursor cursor = cr.query(uri, new String[]{
                ContactsContract.PhoneLookup.DISPLAY_NAME,
                ContactsContract.PhoneLookup._ID
        }, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                info.name = cursor.getString(0);
                long contactId = cursor.getLong(1);
                Uri contactUri = ContentUris.withAppendedId(ContactsContract.Contacts.CONTENT_URI, contactId);
                try (InputStream is = ContactsContract.Contacts.openContactPhotoInputStream(cr, contactUri, true)) {
                    if (is != null) info.photo = BitmapFactory.decodeStream(is);
                }
            }
        } catch (Exception ignored) {}
        return info;
    }

    private String formatDigitsForSpeech(String number, String lang) {
        String clean = number.replaceAll("[^0-9]", "");
        if (clean.length() > 10) clean = clean.substring(clean.length() - 10);
        String[] hi = {"शून्य", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ"};
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < clean.length(); i++) {
            char c = clean.charAt(i);
            int d = c - '0';
            sb.append(("hi".equals(lang) && d >= 0 && d <= 9) ? hi[d] : c);
            if (i < clean.length() - 1) sb.append(", ");
        }
        return sb.toString();
    }

    private void showPersistentCallBanner(String badge, String name, String number, Bitmap photo) {
        removeFloatingBanner();
        autoDismissHandler.removeCallbacksAndMessages(null);
        timerHandler.removeCallbacksAndMessages(null);

        callStartClock = new SimpleDateFormat("hh:mm a", Locale.getDefault()).format(new Date());
        callStartMillis = System.currentTimeMillis();

        inflateOverlay(badge, name, number, callStartClock + " (0s)", photo, true);
        startCallTimer();
    }

    private void bringCallBannerToFront(String badge, String name, String number, Bitmap photo) {
        if (callStartClock.isEmpty()) {
            callStartClock = new SimpleDateFormat("hh:mm a", Locale.getDefault()).format(new Date());
            callStartMillis = System.currentTimeMillis();
        }
        removeFloatingBanner();
        long sec = (System.currentTimeMillis() - callStartMillis) / 1000;
        inflateOverlay(badge, name, number, callStartClock + " (" + sec + "s)", photo, true);
        startCallTimer();
    }

    private void startCallTimer() {
        timerHandler.removeCallbacksAndMessages(null);
        timerHandler.post(new Runnable() {
            @Override
            public void run() {
                if (!isCallActive || tvOverlayTimeRef == null) return;
                long sec = (System.currentTimeMillis() - callStartMillis) / 1000;
                tvOverlayTimeRef.setText(callStartClock + " (" + sec + "s)");
                timerHandler.postDelayed(this, 1000);
            }
        });
    }
private void showTemporaryMessageBanner(String badge, String sender, String body, Bitmap photo) {
        if (isCallActive) return;
        removeFloatingBanner();
        autoDismissHandler.removeCallbacksAndMessages(null);

        String nowClock = new SimpleDateFormat("hh:mm a", Locale.getDefault()).format(new Date());
        String preview = body.length() > 70 ? body.substring(0, 70) + "..." : body;
        inflateOverlay(badge, sender, preview, nowClock, photo, false);

        autoDismissHandler.postDelayed(this::removeFloatingBanner, 6000);
    }

    private void inflateOverlay(String badge, String title, String sub, String timeText, Bitmap photo, boolean isCall) {
        overlayView = LayoutInflater.from(this).inflate(R.layout.overlay_caller, null);
        TextView tvBadge = overlayView.findViewById(R.id.tvOverlayBadge);
        TextView tvName = overlayView.findViewById(R.id.tvOverlayName);
        TextView tvNumber = overlayView.findViewById(R.id.tvOverlayNumber);
        tvOverlayTimeRef = overlayView.findViewById(R.id.tvOverlayTime);
        ImageView ivPhoto = overlayView.findViewById(R.id.ivOverlayPhoto);
        Button btnClose = overlayView.findViewById(R.id.btnCloseOverlay);

        tvBadge.setText(badge);
        tvName.setText(title);
        tvNumber.setText(sub);
        tvOverlayTimeRef.setText(timeText);

        if (photo != null) {
            ivPhoto.setImageBitmap(photo);
        } else {
            ivPhoto.setImageResource(R.drawable.owner_logo);
        }

        btnClose.setOnClickListener(v -> {
            if (isCall) timerHandler.removeCallbacksAndMessages(null);
            removeFloatingBanner();
        });

        int flag = (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;

        WindowManager.LayoutParams params = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                flag,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                        | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED,
                PixelFormat.TRANSLUCENT
        );
        params.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
        params.y = 80;

        overlayView.setOnTouchListener(new View.OnTouchListener() {
            private int initialY;
            private float initialTouchY;
            @Override
            public boolean onTouch(View v, MotionEvent event) {
                if (event.getAction() == MotionEvent.ACTION_DOWN) {
                    initialY = params.y;
                    initialTouchY = event.getRawY();
                    return true;
                } else if (event.getAction() == MotionEvent.ACTION_MOVE) {
                    int deltaY = (int) (event.getRawY() - initialTouchY);
                    params.y = Math.max(0, initialY - deltaY);
                    windowManager.updateViewLayout(overlayView, params);
                    return true;
                }
                return false;
            }
        });

        windowManager.addView(overlayView, params);
    }

    private void removeFloatingBanner() {
        if (overlayView != null && windowManager != null) {
            try {
                windowManager.removeView(overlayView);
            } catch (Exception ignored) {}
            overlayView = null;
            tvOverlayTimeRef = null;
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL_ID, "Call Announcer AI", NotificationManager.IMPORTANCE_LOW);
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }

    @Override
    public void onDestroy() {
        isRinging = false;
        isCallActive = false;
        repeatHandler.removeCallbacksAndMessages(null);
        timerHandler.removeCallbacksAndMessages(null);
        autoDismissHandler.removeCallbacksAndMessages(null);
        stopCustomRingtone();
        removeFloatingBanner();
        if (tts != null) {
            tts.stop();
            tts.shutdown();
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
EOF
echo "All files generated successfully!"
