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

      - name: Ensure App Icon, Permanent Logo & Generate Keystore
        run: |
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
            android:text="Time: 06:42 AM (0s)"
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
                android:text="08 Dec, 06:36 AM"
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
    
