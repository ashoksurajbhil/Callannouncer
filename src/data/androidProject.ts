export interface AndroidProjectFile {
  id: string;
  path: string;
  filename: string;
  language: 'groovy' | 'xml' | 'java';
  description: string;
  content: string;
}

export const ANDROID_PROJECT_FILES: AndroidProjectFile[] = [
  {
    id: 'settings-gradle',
    path: 'settings.gradle',
    filename: 'settings.gradle',
    language: 'groovy',
    description: 'Gradle project name and repository configuration',
    content: `pluginManagement {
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
include ':app'`,
  },
  {
    id: 'root-build-gradle',
    path: 'build.gradle',
    filename: 'build.gradle',
    language: 'groovy',
    description: 'Root Android Gradle Plugin version declaration',
    content: `plugins {
    id 'com.android.application' version '8.2.2' apply false
}`,
  },
  {
    id: 'app-build-gradle',
    path: 'app/build.gradle',
    filename: 'app/build.gradle',
    language: 'groovy',
    description: 'App module SDK 34 configuration and Material 3 dependencies',
    content: `plugins {
    id 'com.android.application'
}

android {
    namespace 'com.example.callannouncer'
    compileSdk 34

    defaultConfig {
        applicationId "com.example.callannouncer"
        minSdk 26
        targetSdk 34
        versionCode 2
        versionName "1.1"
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
}`,
  },
  {
    id: 'manifest',
    path: 'app/src/main/AndroidManifest.xml',
    filename: 'AndroidManifest.xml',
    language: 'xml',
    description: 'Permissions, BroadcastReceiver, and Android 14 Foreground Service declaration',
    content: `<?xml version="1.0" encoding="utf-8"?>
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
</manifest>`,
  },
  {
    id: 'activity-main-xml',
    path: 'app/src/main/res/layout/activity_main.xml',
    filename: 'activity_main.xml',
    language: 'xml',
    description: 'Main Material 3 settings screen with bilingual Hindi & English labels',
    content: `<?xml version="1.0" encoding="utf-8"?>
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
            android:layout_marginBottom="16dp" />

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
                        android:textColor="#1A1C1E" />

                    <TextView
                        android:id="@+id/tvStatus"
                        android:layout_width="wrap_content"
                        android:layout_height="wrap_content"
                        android:text="Service is OFF"
                        android:textSize="14sp"
                        android:textColor="#555555" />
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
                    android:layout_marginBottom="8dp" />

                <Button
                    android:id="@+id/btnBasicPerms"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Allow Phone, Contacts &amp; Media"
                    android:layout_marginBottom="8dp" />

                <Button
                    android:id="@+id/btnOverlayPerm"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Allow Display Over Other Apps" />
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
                    android:layout_marginBottom="8dp" />

                <CheckBox
                    android:id="@+id/cbCustomRingtone"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Play Custom Ringtone on Call (कॉल पर कस्टम रिंगटोन बजाएं)"
                    android:checked="false" />

                <TextView
                    android:id="@+id/tvRingtoneName"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Selected: None (कोई रिंगटोन नहीं चुनी गई)"
                    android:textSize="13sp"
                    android:textColor="#555555"
                    android:layout_marginBottom="8dp" />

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
                        android:layout_marginEnd="8dp" />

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
                    android:layout_marginBottom="8dp" />

                <CheckBox
                    android:id="@+id/cbAnnounceName"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Speak Caller Name (कॉलर का नाम बोलें)"
                    android:checked="true" />

                <CheckBox
                    android:id="@+id/cbAnnounceNumber"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Speak Phone Number (फ़ोन नंबर भी बोलें)"
                    android:checked="true" />

                <CheckBox
                    android:id="@+id/cbShowOverlay"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Show Caller Photo &amp; Popup (फोटो और पॉपअप दिखाएं)"
                    android:checked="true" />

                <TextView
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"
                    android:text="Language (भाषा चुनें):"
                    android:textStyle="bold"
                    android:layout_marginTop="12dp" />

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
                        android:layout_marginEnd="16dp" />

                    <RadioButton
                        android:id="@+id/rbEnglish"
                        android:layout_width="wrap_content"
                        android:layout_height="wrap_content"
                        android:text="English" />
                </RadioGroup>

                <TextView
                    android:layout_width="wrap_content"
                    android:layout_height="wrap_content"
                    android:text="Voice Speed (बोलने की गति):"
                    android:textStyle="bold"
                    android:layout_marginTop="12dp" />

                <SeekBar
                    android:id="@+id/seekSpeechRate"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:max="15"
                    android:progress="5"
                    android:layout_marginVertical="8dp" />

                <Button
                    android:id="@+id/btnTestVoice"
                    style="@style/Widget.Material3.Button.OutlinedButton"
                    android:layout_width="match_parent"
                    android:layout_height="wrap_content"
                    android:text="Test Voice (आवाज़ चेक करें)"
                    android:layout_marginTop="8dp" />
            </LinearLayout>
        </com.google.android.material.card.MaterialCardView>
    </LinearLayout>
</ScrollView>`,
  },
  {
    id: 'overlay-caller-xml',
    path: 'app/src/main/res/layout/overlay_caller.xml',
    filename: 'overlay_caller.xml',
    language: 'xml',
    description: 'Floating caller photo and incoming call info overlay window',
    content: `<?xml version="1.0" encoding="utf-8"?>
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
            android:layout_marginTop="2dp" />

        <TextView
            android:id="@+id/tvOverlayNumber"
            android:layout_width="wrap_content"
            android:layout_height="wrap_content"
            android:text="+91 98765 43210"
            android:textColor="#CBD5E1"
            android:textSize="15sp"
            android:layout_marginTop="2dp" />
    </LinearLayout>

    <Button
        android:id="@+id/btnCloseOverlay"
        android:layout_width="38dp"
        android:layout_height="38dp"
        android:text="X"
        android:textColor="#FFFFFF"
        android:backgroundTint="#EF4444"
        android:padding="0dp" />
</LinearLayout>`,
  },
  {
    id: 'main-activity-java',
    path: 'app/src/main/java/com/example/callannouncer/MainActivity.java',
    filename: 'MainActivity.java',
    language: 'java',
    description: 'Completed MainActivity with permissions, audio picker, preferences, and TTS test',
    content: `package com.example.callannouncer;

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
import android.speech.tts.Voice;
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
import java.util.Set;

public class MainActivity extends AppCompatActivity {

    private static final int PERMISSION_REQUEST_CODE = 1001;
    private static final String[] HINDI_DIGITS = {
            "शून्य", "एक", "दो", "तीन", "चार",
            "पाँच", "छह", "सात", "आठ", "नौ"
    };

    private SharedPreferences prefs;
    private TextToSpeech testTts;
    private boolean testTtsReady = false;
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
                    } catch (Exception ignored) {
                    }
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
        tvRingtoneName = findViewById(R.id.tvRingtoneName);
        cbCustomRingtone = findViewById(R.id.cbCustomRingtone);

        Button btnBasicPerms = findViewById(R.id.btnBasicPerms);
        Button btnOverlayPerm = findViewById(R.id.btnOverlayPerm);
        Button btnPickRingtone = findViewById(R.id.btnPickRingtone);
        Button btnClearRingtone = findViewById(R.id.btnClearRingtone);
        Button btnTestVoice = findViewById(R.id.btnTestVoice);

        CheckBox cbAnnounceName = findViewById(R.id.cbAnnounceName);
        CheckBox cbAnnounceNumber = findViewById(R.id.cbAnnounceNumber);
        CheckBox cbShowOverlay = findViewById(R.id.cbShowOverlay);

        RadioGroup rgLanguage = findViewById(R.id.rgLanguage);
        RadioButton rbHindi = findViewById(R.id.rbHindi);
        RadioButton rbEnglish = findViewById(R.id.rbEnglish);
        SeekBar seekSpeechRate = findViewById(R.id.seekSpeechRate);

        // Restore saved preferences
        boolean isEnabled = prefs.getBoolean("service_enabled", false);
        switchMaster.setChecked(isEnabled);
        updateStatusLabel(isEnabled);

        cbCustomRingtone.setChecked(prefs.getBoolean("use_custom_ringtone", false));
        String savedRingtone = prefs.getString("custom_ringtone_name", "");
        tvRingtoneName.setText(savedRingtone.isEmpty()
                ? "Selected: None (कोई रिंगटोन नहीं चुनी गई)"
                : "Selected: " + savedRingtone);

        cbAnnounceName.setChecked(prefs.getBoolean("announce_name", true));
        cbAnnounceNumber.setChecked(prefs.getBoolean("announce_number", true));
        cbShowOverlay.setChecked(prefs.getBoolean("show_overlay", true));

        String lang = prefs.getString("language", "hi");
        if ("en".equals(lang)) {
            rbEnglish.setChecked(true);
        } else {
            rbHindi.setChecked(true);
        }

        int savedRateProgress = prefs.getInt("speech_rate_progress", 5);
        seekSpeechRate.setProgress(savedRateProgress);

        // Initialize preview TTS engine
        testTts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                testTtsReady = true;
                applyTtsLocale(prefs.getString("language", "hi"));
            }
        });

        // Master Service Toggle
        switchMaster.setOnCheckedChangeListener((buttonView, checked) -> {
            prefs.edit().putBoolean("service_enabled", checked).apply();
            updateStatusLabel(checked);
            if (checked) {
                startAnnouncerMonitorService();
            } else {
                stopService(new Intent(this, AnnouncerService.class));
            }
        });

        // Step 1: Permissions
        btnBasicPerms.setOnClickListener(v -> requestBasicPermissions());
        btnOverlayPerm.setOnClickListener(v -> {
            if (!Settings.canDrawOverlays(this)) {
                Intent intent = new Intent(
                        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:" + getPackageName())
                );
                startActivity(intent);
            } else {
                Toast.makeText(this, "Overlay permission already granted!", Toast.LENGTH_SHORT).show();
            }
        });

        // Step 2: Custom Ringtone
        cbCustomRingtone.setOnCheckedChangeListener((btn, checked) ->
                prefs.edit().putBoolean("use_custom_ringtone", checked).apply());

        btnPickRingtone.setOnClickListener(v ->
                audioPickerLauncher.launch(new String[]{"audio/*"}));

        btnClearRingtone.setOnClickListener(v -> {
            prefs.edit()
                    .remove("custom_ringtone_uri")
                    .remove("custom_ringtone_name")
                    .putBoolean("use_custom_ringtone", false)
                    .apply();
            cbCustomRingtone.setChecked(false);
            tvRingtoneName.setText("Selected: None (कोई रिंगटोन नहीं चुनी गई)");
            Toast.makeText(this, "Custom ringtone cleared", Toast.LENGTH_SHORT).show();
        });

        // Step 3: Announcement & Photo Settings
        cbAnnounceName.setOnCheckedChangeListener((btn, checked) ->
                prefs.edit().putBoolean("announce_name", checked).apply());

        cbAnnounceNumber.setOnCheckedChangeListener((btn, checked) ->
                prefs.edit().putBoolean("announce_number", checked).apply());

        cbShowOverlay.setOnCheckedChangeListener((btn, checked) ->
                prefs.edit().putBoolean("show_overlay", checked).apply());

        rgLanguage.setOnCheckedChangeListener((group, checkedId) -> {
            String selectedLang = (checkedId == R.id.rbEnglish) ? "en" : "hi";
            prefs.edit().putString("language", selectedLang).apply();
            applyTtsLocale(selectedLang);
        });

        seekSpeechRate.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
            @Override
            public void onProgressChanged(SeekBar seekBar, int progress, boolean fromUser) {
                prefs.edit().putInt("speech_rate_progress", progress).apply();
            }

            @Override
            public void onStartTrackingTouch(SeekBar seekBar) {}

            @Override
            public void onStopTrackingTouch(SeekBar seekBar) {}
        });

        btnTestVoice.setOnClickListener(v -> {
            if (!testTtsReady || testTts == null) {
                Toast.makeText(this, "Voice engine is still loading...", Toast.LENGTH_SHORT).show();
                return;
            }
            String selectedLang = prefs.getString("language", "hi");
            boolean speakName = prefs.getBoolean("announce_name", true);
            boolean speakNumber = prefs.getBoolean("announce_number", true);
            float rate = 0.5f + (prefs.getInt("speech_rate_progress", 5) * 0.1f);

            applyTtsLocale(selectedLang);
            testTts.setSpeechRate(rate);
            testTts.setPitch(1.0f);

            String sample = buildSampleAnnouncement("राहुल वर्मा", "Rahul Verma", "+91 98765 43210", speakName, speakNumber, selectedLang);
            testTts.speak(sample, TextToSpeech.QUEUE_FLUSH, null, "TEST_VOICE");
        });
    }

    private String buildSampleAnnouncement(String hindiName, String englishName, String number, boolean speakName, boolean speakNumber, String lang) {
        String spokenDigits = formatDigitsForSpeech(number, lang);
        if ("hi".equals(lang)) {
            StringBuilder sb = new StringBuilder();
            if (speakName) {
                sb.append(hindiName).append(" का कॉल आ रहा है");
            }
            if (speakNumber && !spokenDigits.isEmpty()) {
                if (sb.length() > 0) sb.append("। ");
                sb.append("नंबर है ").append(spokenDigits);
            }
            return sb.length() > 0 ? sb.toString() : "इनकमिंग कॉल आ रहा है";
        } else {
            StringBuilder sb = new StringBuilder();
            if (speakName) {
                sb.append("Incoming call from ").append(englishName);
            }
            if (speakNumber && !spokenDigits.isEmpty()) {
                if (sb.length() > 0) sb.append(". ");
                sb.append("Number ").append(spokenDigits);
            }
            return sb.length() > 0 ? sb.toString() : "Incoming call";
        }
    }

    private String formatDigitsForSpeech(String rawNumber, String lang) {
        String digits = rawNumber.replaceAll("[^0-9]", "");
        if (digits.length() == 12 && digits.startsWith("91")) {
            digits = digits.substring(2);
        }
        boolean isHindi = "hi".equals(lang);
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < digits.length(); i++) {
            int digitVal = digits.charAt(i) - '0';
            if (isHindi && digitVal >= 0 && digitVal <= 9) {
                out.append(HINDI_DIGITS[digitVal]);
            } else {
                out.append(digits.charAt(i));
            }
            if (i == 4 && i < digits.length() - 1) {
                out.append(isHindi ? "। " : ". ");
            } else if (i < digits.length() - 1) {
                out.append(", ");
            }
        }
        return out.toString();
    }

    private void updateStatusLabel(boolean enabled) {
        tvStatus.setText(enabled ? "Service is ON (Active)" : "Service is OFF");
    }

    private void applyTtsLocale(String lang) {
        if (testTts == null) return;
        Locale locale = "hi".equals(lang)
                ? Locale.forLanguageTag("hi-IN")
                : Locale.forLanguageTag("en-IN");
        testTts.setLanguage(locale);
        lockMatchingVoice(testTts, locale);
    }

    private void lockMatchingVoice(TextToSpeech engine, Locale targetLocale) {
        try {
            Set<Voice> voices = engine.getVoices();
            if (voices == null) return;
            Voice bestVoice = null;
            for (Voice v : voices) {
                if (v == null || v.getLocale() == null) continue;
                if (v.getLocale().getLanguage().equalsIgnoreCase(targetLocale.getLanguage())) {
                    if (v.getLocale().getCountry().equalsIgnoreCase(targetLocale.getCountry()) && !v.isNetworkConnectionRequired()) {
                        bestVoice = v;
                        break;
                    }
                    if (bestVoice == null) {
                        bestVoice = v;
                    }
                }
            }
            if (bestVoice != null) {
                engine.setVoice(bestVoice);
            }
        } catch (Exception ignored) {
        }
    }

    private void startAnnouncerMonitorService() {
        Intent serviceIntent = new Intent(this, AnnouncerService.class);
        serviceIntent.setAction(AnnouncerService.ACTION_START_MONITOR);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            ContextCompat.startForegroundService(this, serviceIntent);
        } else {
            startService(serviceIntent);
        }
    }

    private void requestBasicPermissions() {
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

        List<String> toRequest = new ArrayList<>();
        for (String p : perms) {
            if (ContextCompat.checkSelfPermission(this, p) != PackageManager.PERMISSION_GRANTED) {
                toRequest.add(p);
            }
        }

        if (toRequest.isEmpty()) {
            Toast.makeText(this, "All basic permissions already granted!", Toast.LENGTH_SHORT).show();
        } else {
            ActivityCompat.requestPermissions(this, toRequest.toArray(new String[0]), PERMISSION_REQUEST_CODE);
        }
    }

    private String getFileNameFromUri(Uri uri) {
        String result = "Custom Audio";
        try (Cursor cursor = getContentResolver().query(uri, null, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) {
                    result = cursor.getString(idx);
                }
            }
        } catch (Exception ignored) {
        }
        return result;
    }

    @Override
    protected void onDestroy() {
        if (testTts != null) {
            testTts.stop();
            testTts.shutdown();
        }
        super.onDestroy();
    }
}`,
  },
  {
    id: 'call-receiver-java',
    path: 'app/src/main/java/com/example/callannouncer/CallReceiver.java',
    filename: 'CallReceiver.java',
    language: 'java',
    description: 'BroadcastReceiver detecting PHONE_STATE changes and BOOT_COMPLETED',
    content: `package com.example.callannouncer;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.telephony.TelephonyManager;

import androidx.core.content.ContextCompat;

public class CallReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || intent.getAction() == null) return;

        SharedPreferences prefs = context.getSharedPreferences("CallAnnouncerPrefs", Context.MODE_PRIVATE);
        if (!prefs.getBoolean("service_enabled", false)) {
            return;
        }

        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action)) {
            Intent monitorIntent = new Intent(context, AnnouncerService.class);
            monitorIntent.setAction(AnnouncerService.ACTION_START_MONITOR);
            startServiceCompat(context, monitorIntent);
            return;
        }

        if (TelephonyManager.ACTION_PHONE_STATE_CHANGED.equals(action)) {
            String state = intent.getStringExtra(TelephonyManager.EXTRA_STATE);
            String incomingNumber = intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER);

            if (TelephonyManager.EXTRA_STATE_RINGING.equals(state)) {
                // On Android 9+, PHONE_STATE fires twice; ignore the first callback without number
                if (incomingNumber == null) return;

                Intent announceIntent = new Intent(context, AnnouncerService.class);
                announceIntent.setAction(AnnouncerService.ACTION_INCOMING_CALL);
                announceIntent.putExtra(AnnouncerService.EXTRA_PHONE_NUMBER, incomingNumber);
                startServiceCompat(context, announceIntent);
            } else if (TelephonyManager.EXTRA_STATE_OFFHOOK.equals(state)
                    || TelephonyManager.EXTRA_STATE_IDLE.equals(state)) {
                Intent stopIntent = new Intent(context, AnnouncerService.class);
                stopIntent.setAction(AnnouncerService.ACTION_STOP_ANNOUNCEMENT);
                startServiceCompat(context, stopIntent);
            }
        }
    }

    private void startServiceCompat(Context context, Intent intent) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            ContextCompat.startForegroundService(context, intent);
        } else {
            context.startService(intent);
        }
    }
}`,
  },
  {
    id: 'announcer-service-java',
    path: 'app/src/main/java/com/example/callannouncer/AnnouncerService.java',
    filename: 'AnnouncerService.java',
    language: 'java',
    description: 'ForegroundService handling TTS, Contacts photo lookup, overlay popup, and custom ringtone',
    content: `package com.example.callannouncer;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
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
import android.speech.tts.Voice;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.TextView;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

import java.io.InputStream;
import java.util.Locale;
import java.util.Set;

public class AnnouncerService extends Service {

    public static final String ACTION_START_MONITOR = "com.example.callannouncer.ACTION_START_MONITOR";
    public static final String ACTION_INCOMING_CALL = "com.example.callannouncer.ACTION_INCOMING_CALL";
    public static final String ACTION_STOP_ANNOUNCEMENT = "com.example.callannouncer.ACTION_STOP_ANNOUNCEMENT";
    public static final String EXTRA_PHONE_NUMBER = "extra_phone_number";

    private static final String CHANNEL_ID = "call_announcer_channel";
    private static final int NOTIFICATION_ID = 2001;
    private static final String UTTERANCE_ID = "CALL_ANNOUNCE";
    private static final long REPEAT_PAUSE_AFTER_FINISH_MS = 2000L;
    private static final String[] HINDI_DIGITS = {
            "शून्य", "एक", "दो", "तीन", "चार",
            "पाँच", "छह", "सात", "आठ", "नौ"
    };

    private SharedPreferences prefs;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private volatile boolean isRinging = false;
    private String activeAnnouncement = null;
    private String pendingAnnouncement = null;

    private MediaPlayer mediaPlayer;
    private WindowManager windowManager;
    private View overlayView;
    private final Handler repeatHandler = new Handler(Looper.getMainLooper());
    private Runnable repeatRunnable;

    @Override
    public void onCreate() {
        super.onCreate();
        prefs = getSharedPreferences("CallAnnouncerPrefs", MODE_PRIVATE);
        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);
        createNotificationChannel();
        startForeground(NOTIFICATION_ID, buildNotification("Call Announcer is active"));

        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true;
                attachUtteranceListener();
                if (pendingAnnouncement != null && isRinging) {
                    String toSpeak = pendingAnnouncement;
                    pendingAnnouncement = null;
                    speakAnnouncementOnce(toSpeak);
                }
            }
        });
    }

    private void attachUtteranceListener() {
        if (tts == null) return;
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String utteranceId) {
                if (UTTERANCE_ID.equals(utteranceId)) {
                    setRingtoneDucked(true);
                }
            }

            @Override
            public void onDone(String utteranceId) {
                if (!UTTERANCE_ID.equals(utteranceId)) return;
                setRingtoneDucked(false);
                // Schedule the next repeat ONLY after the entire caller name and all 10 digits finish speaking.
                repeatHandler.post(() -> {
                    if (isRinging && activeAnnouncement != null) {
                        scheduleNextRepeat(activeAnnouncement);
                    }
                });
            }

            @Override
            public void onError(String utteranceId) {
                setRingtoneDucked(false);
            }
        });
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || intent.getAction() == null) {
            return START_STICKY;
        }

        switch (intent.getAction()) {
            case ACTION_INCOMING_CALL:
                String number = intent.getStringExtra(EXTRA_PHONE_NUMBER);
                handleIncomingCall(number != null ? number : "");
                break;
            case ACTION_STOP_ANNOUNCEMENT:
                stopActiveCallFeedback();
                break;
            case ACTION_START_MONITOR:
            default:
                break;
        }
        return START_STICKY;
    }

    private void handleIncomingCall(String rawNumber) {
        stopActiveCallFeedback();
        isRinging = true;

        ContactInfo contact = lookupContact(rawNumber);
        boolean announceName = prefs.getBoolean("announce_name", true);
        boolean announceNumber = prefs.getBoolean("announce_number", true);
        boolean showOverlay = prefs.getBoolean("show_overlay", true);
        boolean useCustomRingtone = prefs.getBoolean("use_custom_ringtone", false);
        String lang = prefs.getString("language", "hi");

        if (showOverlay && Settings.canDrawOverlays(this)) {
            showCallerOverlay(contact.name, rawNumber, contact.photo);
        }

        if (useCustomRingtone) {
            String uriStr = prefs.getString("custom_ringtone_uri", "");
            if (!uriStr.isEmpty()) {
                playCustomRingtone(Uri.parse(uriStr));
            }
        }

        String announcement = buildAnnouncementText(contact.name, rawNumber, announceName, announceNumber, lang);
        activeAnnouncement = announcement;
        if (ttsReady) {
            speakAnnouncementOnce(announcement);
        } else {
            pendingAnnouncement = announcement;
        }
    }

    private String buildAnnouncementText(String name, String number, boolean speakName, boolean speakNumber, String lang) {
        String spokenDigits = formatDigitsForSpeech(number, lang);
        boolean isUnknown = name == null || name.trim().isEmpty() || "Unknown Caller".equals(name);

        if ("hi".equals(lang)) {
            StringBuilder sb = new StringBuilder();
            if (speakName) {
                sb.append(isUnknown ? "अज्ञात नंबर से कॉल आ रहा है" : name + " का कॉल आ रहा है");
            }
            if (speakNumber && !spokenDigits.isEmpty()) {
                if (sb.length() > 0) sb.append("। ");
                sb.append("नंबर है ").append(spokenDigits);
            }
            return sb.length() > 0 ? sb.toString() : "इनकमिंग कॉल आ रहा है";
        } else {
            StringBuilder sb = new StringBuilder();
            if (speakName) {
                sb.append(isUnknown ? "Incoming call from an unknown number" : "Incoming call from " + name);
            }
            if (speakNumber && !spokenDigits.isEmpty()) {
                if (sb.length() > 0) sb.append(". ");
                sb.append("Number ").append(spokenDigits);
            }
            return sb.length() > 0 ? sb.toString() : "Incoming call";
        }
    }

    /**
     * Converts digits to pure Hindi Devanagari words in Hindi mode so TTS never switches
     * into garbled English pronunciation, and inserts clean pauses between digit groups.
     */
    private String formatDigitsForSpeech(String rawNumber, String lang) {
        String digits = rawNumber.replaceAll("[^0-9]", "");
        if (digits.length() == 12 && digits.startsWith("91")) {
            digits = digits.substring(2);
        }
        boolean isHindi = "hi".equals(lang);
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < digits.length(); i++) {
            int digitVal = digits.charAt(i) - '0';
            if (isHindi && digitVal >= 0 && digitVal <= 9) {
                out.append(HINDI_DIGITS[digitVal]);
            } else {
                out.append(digits.charAt(i));
            }
            if (i == 4 && i < digits.length() - 1) {
                out.append(isHindi ? "। " : ". ");
            } else if (i < digits.length() - 1) {
                out.append(", ");
            }
        }
        return out.toString();
    }

    private void speakAnnouncementOnce(String text) {
        if (tts == null || !isRinging) return;
        String lang = prefs.getString("language", "hi");
        float rate = 0.5f + (prefs.getInt("speech_rate_progress", 5) * 0.1f);
        Locale locale = "hi".equals(lang)
                ? Locale.forLanguageTag("hi-IN")
                : Locale.forLanguageTag("en-IN");

        tts.setLanguage(locale);
        lockMatchingVoice(locale);
        tts.setSpeechRate(rate);
        tts.setPitch(1.0f);
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, UTTERANCE_ID);
    }

    private void scheduleNextRepeat(String text) {
        if (repeatRunnable != null) {
            repeatHandler.removeCallbacks(repeatRunnable);
        }
        repeatRunnable = () -> {
            if (isRinging && tts != null && !tts.isSpeaking()) {
                speakAnnouncementOnce(text);
            }
        };
        repeatHandler.postDelayed(repeatRunnable, REPEAT_PAUSE_AFTER_FINISH_MS);
    }

    private void lockMatchingVoice(Locale targetLocale) {
        if (tts == null) return;
        try {
            Set<Voice> voices = tts.getVoices();
            if (voices == null) return;
            Voice bestVoice = null;
            for (Voice v : voices) {
                if (v == null || v.getLocale() == null) continue;
                if (v.getLocale().getLanguage().equalsIgnoreCase(targetLocale.getLanguage())) {
                    if (v.getLocale().getCountry().equalsIgnoreCase(targetLocale.getCountry()) && !v.isNetworkConnectionRequired()) {
                        bestVoice = v;
                        break;
                    }
                    if (bestVoice == null) {
                        bestVoice = v;
                    }
                }
            }
            if (bestVoice != null) {
                tts.setVoice(bestVoice);
            }
        } catch (Exception ignored) {
        }
    }

    private void setRingtoneDucked(boolean ducked) {
        if (mediaPlayer != null) {
            try {
                float vol = ducked ? 0.20f : 0.70f;
                mediaPlayer.setVolume(vol, vol);
            } catch (Exception ignored) {
            }
        }
    }

    private void playCustomRingtone(Uri audioUri) {
        try {
            mediaPlayer = new MediaPlayer();
            mediaPlayer.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build());
            mediaPlayer.setDataSource(this, audioUri);
            mediaPlayer.setLooping(true);
            mediaPlayer.setVolume(0.65f, 0.65f);
            mediaPlayer.prepare();
            mediaPlayer.start();
        } catch (Exception ignored) {
            releaseMediaPlayer();
        }
    }

    private void showCallerOverlay(String name, String number, @Nullable Bitmap photo) {
        removeOverlay();
        overlayView = LayoutInflater.from(this).inflate(R.layout.overlay_caller, null);

        TextView tvName = overlayView.findViewById(R.id.tvOverlayName);
        TextView tvNumber = overlayView.findViewById(R.id.tvOverlayNumber);
        ImageView ivPhoto = overlayView.findViewById(R.id.ivOverlayPhoto);
        Button btnClose = overlayView.findViewById(R.id.btnCloseOverlay);

        tvName.setText(name);
        tvNumber.setText(number.isEmpty() ? "Private Number" : number);
        if (photo != null) {
            ivPhoto.setImageBitmap(photo);
        }

        btnClose.setOnClickListener(v -> removeOverlay());

        int layoutFlag = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                : WindowManager.LayoutParams.TYPE_PHONE;

        WindowManager.LayoutParams params = new WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.WRAP_CONTENT,
                layoutFlag,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                        | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                        | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON,
                PixelFormat.TRANSLUCENT
        );
        params.gravity = Gravity.TOP;
        params.y = 80;

        try {
            windowManager.addView(overlayView, params);
        } catch (Exception ignored) {
            overlayView = null;
        }
    }

    private void removeOverlay() {
        if (overlayView != null && windowManager != null) {
            try {
                windowManager.removeView(overlayView);
            } catch (Exception ignored) {
            }
            overlayView = null;
        }
    }

    private void releaseMediaPlayer() {
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) mediaPlayer.stop();
                mediaPlayer.release();
            } catch (Exception ignored) {
            }
            mediaPlayer = null;
        }
    }

    private void stopActiveCallFeedback() {
        isRinging = false;
        activeAnnouncement = null;
        pendingAnnouncement = null;
        if (repeatRunnable != null) {
            repeatHandler.removeCallbacks(repeatRunnable);
            repeatRunnable = null;
        }
        repeatHandler.removeCallbacksAndMessages(null);
        if (tts != null) {
            tts.stop();
        }
        releaseMediaPlayer();
        removeOverlay();
    }

    private ContactInfo lookupContact(String phoneNumber) {
        if (phoneNumber == null || phoneNumber.trim().isEmpty()) {
            return new ContactInfo("Unknown Caller", null);
        }
        Uri lookupUri = Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(phoneNumber));
        String[] projection = new String[]{
                ContactsContract.PhoneLookup._ID,
                ContactsContract.PhoneLookup.DISPLAY_NAME
        };

        try (Cursor cursor = getContentResolver().query(lookupUri, projection, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                long contactId = cursor.getLong(0);
                String name = cursor.getString(1);
                Bitmap photo = loadContactPhoto(contactId);
                return new ContactInfo(name != null ? name : "Unknown Caller", photo);
            }
        } catch (Exception ignored) {
        }
        return new ContactInfo("Unknown Caller", null);
    }

    @Nullable
    private Bitmap loadContactPhoto(long contactId) {
        Uri contactUri = ContentUris.withAppendedId(ContactsContract.Contacts.CONTENT_URI, contactId);
        try (InputStream is = ContactsContract.Contacts.openContactPhotoInputStream(getContentResolver(), contactUri, true)) {
            if (is != null) {
                return BitmapFactory.decodeStream(is);
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "Call Announcer Service",
                    NotificationManager.IMPORTANCE_LOW
            );
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) {
                nm.createNotificationChannel(channel);
            }
        }
    }

    private Notification buildNotification(String text) {
        return new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("Call Announcer")
                .setContentText(text)
                .setSmallIcon(android.R.drawable.sym_call_incoming)
                .setOngoing(true)
                .build();
    }

    @Override
    public void onDestroy() {
        stopActiveCallFeedback();
        if (tts != null) {
            tts.shutdown();
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private static class ContactInfo {
        final String name;
        @Nullable
        final Bitmap photo;

        ContactInfo(String name, @Nullable Bitmap photo) {
            this.name = name;
            this.photo = photo;
        }
    }
}`,
  },
];

/**
 * Generates a single self-contained, executable bash script that scaffolds the
 * complete Android Studio project cleanly without truncation.
 */
export function buildFullBashSetupScript(): string {
  const lines: string[] = [
    '#!/bin/bash',
    'set -e',
    '',
    'mkdir -p app/src/main/java/com/example/callannouncer',
    'mkdir -p app/src/main/res/layout',
    'mkdir -p app/src/main/res/values',
    '',
  ];

  ANDROID_PROJECT_FILES.forEach((file, idx) => {
    lines.push(`# ${idx + 1}. ${file.path}`);
    lines.push(`cat << 'EOF' > ${file.path}`);
    lines.push(file.content);
    lines.push('EOF');
    lines.push('');
  });

  lines.push('echo "CallAnnouncer Android project created successfully! Open this folder in Android Studio."');
  return lines.join('\n');
}
