#!/bin/bash
set -e

mkdir -p app/src/main/java/com/example/callannouncer
mkdir -p app/src/main/res/layout
mkdir -p app/src/main/res/values
# 0. gradle.properties
cat << 'EOF' > gradle.properties
org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
android.nonTransitiveRClass=true
EOF

touch app/proguard-rules.pro

# 1. settings.gradle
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

# 2. Root build.gradle
cat << 'EOF' > build.gradle
plugins {
    id 'com.android.application' version '8.2.2' apply false
}
EOF

# 3. app/build.gradle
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
        versionCode 3
        versionName "1.2"
    }

    buildTypes {
        release {
            minifyEnabled false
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
}
EOF

# 4. AndroidManifest.xml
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

    <application
        android:allowBackup="true"
        android:label="Call Announcer"
        android:supportsRtl="true"
        android:theme="@style/Theme.Material3.DayNight.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <receiver
            android:name=".CallReceiver"
            android:enabled="true"
            android:exported="true">
            <intent-filter android:priority="999">
                <action android:name="android.intent.action.PHONE_STATE" />
                <action android:name="android.intent.action.BOOT_COMPLETED" />
            </intent-filter>
        </receiver>

        <service
            android:name=".AnnouncerService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="specialUse">
            <property
                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="Incoming call voice announcement, caller photo overlay and custom ringtone" />
        </service>

    </application>
</manifest>
EOF

# 5. activity_main.xml
cat << 'EOF' > app/src/main/res/layout/activity_main.xml
<?xml version="1.0" encoding="utf-8"?>
<ScrollView xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:app="http://schemas.android.com/apk/res-auto"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="#F5F7FA"
    android:padding="16dp">

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:orientation="vertical">

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="Call Name &amp; Number Announcer"
            android:textSize="22sp"
            android:textStyle="bold"
            android:textColor="#1A1C1E"
            android:layout_marginBottom="16dp"/>

        <com.google.android.material.card.MaterialCardView
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            app:cardCornerRadius="12dp"
            app:cardElevation="2dp"
            android:layout_marginBottom="16dp">

            <LinearLayout
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:orientation="horizontal"
                android:padding="16dp"
                android:gravity="center_vertical">

                <LinearLayout
                    android:layout_width="0dp"
                    android:layout_height="wrap_content"
                    android:layout_weight="1"
                    android:orientation="vertical">

                    <TextView
                        android:layout_width="wrap_content"
                        android:layout_height="wrap_content"
                        android:text="Announcer Service"
                        android:textSize="18sp"
                        android:textStyle="bold"
                        android:textColor="#1A1C1E"/>

                    <TextView
                        android:id="@+id/tvStatus"
                        android:layout_width="wrap_content"
                        android:layout_height="wrap_content"
                        android:text="Service is OFF"
                        android:textSize="14sp"
                        android:textColor="#555555"/>
                </LinearLayout>

                <com.google.android.material.materialswitch.MaterialSwitch
                    android:id="@+id/switchMaster"
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"/>
            </LinearLayout>
        </com.google.android.material.card.MaterialCardView>

        <com.google.android.material.card.MaterialCardView
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            app:cardCornerRadius="12dp"
            app:cardElevation="2dp"
            android:layout_marginBottom="16dp">

            <LinearLayout
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:orientation="vertical"
                android:padding="16dp">

                <TextView
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"
                    android:text="Step 1: Required Permissions"
                    android:textSize="16sp"
                    android:textStyle="bold"
                    android:textColor="#1A1C1E"
                    android:layout_marginBottom="8dp"/>

                <Button
                    android:id="@+id/btnBasicPerms"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Allow Phone, Contacts &amp; Media"
                    android:layout_marginBottom="8dp"/>

                <Button
                    android:id="@+id/btnOverlayPerm"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Allow Display Over Other Apps"/>
            </LinearLayout>
        </com.google.android.material.card.MaterialCardView>

        <com.google.android.material.card.MaterialCardView
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            app:cardCornerRadius="12dp"
            app:cardElevation="2dp"
            android:layout_marginBottom="16dp">

            <LinearLayout
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:orientation="vertical"
                android:padding="16dp">

                <TextView
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"
                    android:text="Step 2: Custom Ringtone (कस्टम रिंगटोन)"
                    android:textSize="16sp"
                    android:textStyle="bold"
                    android:textColor="#1A1C1E"
                    android:layout_marginBottom="8dp"/>

                <CheckBox
                    android:id="@+id/cbCustomRingtone"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Play Custom Ringtone on Call (कॉल पर कस्टम रिंगटोन बजाएं)"
                    android:checked="false"/>

                <TextView
                    android:id="@+id/tvRingtoneName"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Selected: None (कोई रिंगटोन नहीं चुनी गई)"
                    android:textSize="13sp"
                    android:textColor="#555555"
                    android:layout_marginBottom="8dp"/>

                <LinearLayout
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:orientation="horizontal">

                    <Button
                        android:id="@+id/btnPickRingtone"
                        android:layout_width="0dp"
                        android:layout_height="wrap_content"
                        android:layout_weight="1"
                        android:text="Select Audio File"
                        android:layout_marginEnd="8dp"/>

                    <Button
                        android:id="@+id/btnClearRingtone"
                        style="@style/Widget.Material3.Button.OutlinedButton"
                        android:layout_width="wrap_content"
                        android:layout_height="wrap_content"
                        android:text="Clear"/>
                </LinearLayout>
            </LinearLayout>
        </com.google.android.material.card.MaterialCardView>

        <com.google.android.material.card.MaterialCardView
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            app:cardCornerRadius="12dp"
            app:cardElevation="2dp"
            android:layout_marginBottom="16dp">

            <LinearLayout
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:orientation="vertical"
                android:padding="16dp">

                <TextView
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"
                    android:text="Step 3: Announcement &amp; Photo Settings"
                    android:textSize="16sp"
                    android:textStyle="bold"
                    android:textColor="#1A1C1E"
                    android:layout_marginBottom="8dp"/>

                <CheckBox
                    android:id="@+id/cbAnnounceName"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Speak Caller Name (कॉलर का नाम बोलें)"
                    android:checked="true"/>

                <CheckBox
                    android:id="@+id/cbAnnounceNumber"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Speak Phone Number (फ़ोन नंबर भी बोलें)"
                    android:checked="true"/>

                <CheckBox
                    android:id="@+id/cbShowOverlay"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Show Caller Photo &amp; Popup (फोटो और पॉपअप दिखाएं)"
                    android:checked="true"/>

                <TextView
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"
                    android:text="Language (भाषा चुनें):"
                    android:textStyle="bold"
                    android:layout_marginTop="12dp"/>

                <RadioGroup
                    android:id="@+id/rgLanguage"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:orientation="horizontal">

                    <RadioButton
                        android:id="@+id/rbHindi"
                        android:layout_width="wrap_content"
                        android:layout_height="wrap_content"
                        android:text="Hindi (हिंदी)"
                        android:checked="true"
                        android:layout_marginEnd="16dp"/>

                    <RadioButton
                        android:id="@+id/rbEnglish"
                        android:layout_width="wrap_content"
                        android:layout_height="wrap_content"
                        android:text="English"/>
                </RadioGroup>

                <TextView
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"
                    android:text="Voice Speed (बोलने की गति):"
                    android:textStyle="bold"
                    android:layout_marginTop="12dp"/>

                <SeekBar
                    android:id="@+id/seekSpeechRate"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:max="15"
                    android:progress="5"
                    android:layout_marginVertical="8dp"/>

                <Button
                    android:id="@+id/btnTestVoice"
                    style="@style/Widget.Material3.Button.OutlinedButton"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Test Voice (आवाज़ चेक करें)"
                    android:layout_marginTop="8dp"/>
            </LinearLayout>
        </com.google.android.material.card.MaterialCardView>

    </LinearLayout>
</ScrollView>
EOF

# 6. overlay_caller.xml
cat << 'EOF' > app/src/main/res/layout/overlay_caller.xml
<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:layout_margin="12dp"
    android:background="#1E293B"
    android:elevation="10dp"
    android:orientation="horizontal"
    android:padding="14dp"
    android:gravity="center_vertical">

    <ImageView
        android:id="@+id/ivOverlayPhoto"
        android:layout_width="58dp"
        android:layout_height="58dp"
        android:layout_marginEnd="12dp"
        android:scaleType="centerCrop"
        android:background="#334155"
        android:padding="4dp"
        android:src="@android:drawable/sym_def_app_icon" />

    <LinearLayout
        android:layout_width="0dp"
        android:layout_height="wrap_content"
        android:layout_weight="1"
        android:orientation="vertical">

        <TextView
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="INCOMING CALL"
            android:textColor="#38BDF8"
            android:textSize="11sp"
            android:textStyle="bold" />

        <TextView
            android:id="@+id/tvOverlayName"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="Caller Name"
            android:textColor="#FFFFFF"
            android:textSize="19sp"
            android:textStyle="bold"
            android:layout_marginTop="2dp"/>

        <TextView
            android:id="@+id/tvOverlayNumber"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="+91 98765 43210"
            android:textColor="#CBD5E1"
            android:textSize="15sp"
            android:layout_marginTop="2dp"/>
    </LinearLayout>

    <Button
        android:id="@+id/btnCloseOverlay"
        android:layout_width="38dp"
        android:layout_height="38dp"
        android:text="X"
        android:textColor="#FFFFFF"
        android:backgroundTint="#EF4444"
        android:padding="0dp"/>

</LinearLayout>
EOF

# 7. MainActivity.java
cat << 'EOF' > app/src/main/java/com/example/callannouncer/MainActivity.java
package com.example.callannouncer;

import android.Manifest;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.SeekBar;
import android.widget.TextView;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.google.android.material.materialswitch.MaterialSwitch;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class MainActivity extends AppCompatActivity {

    private SharedPreferences prefs;
    private TextToSpeech testTts;
    private MaterialSwitch switchMaster;
    private TextView tvStatus;
    private TextView tvRingtoneName;
    private CheckBox cbCustomRingtone;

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

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        prefs = getSharedPreferences("CallAnnouncerPrefs", MODE_PRIVATE);

        switchMaster = findViewById(R.id.switchMaster);
        tvStatus = findViewById(R.id.tvStatus);
        Button
