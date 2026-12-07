package com.example.callannouncer;

import android.Manifest;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.ImageView;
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

import java.io.InputStream;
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
    private ImageView ivOwnerPhoto;
    private MaterialSwitch switchMaster;
    private TextView tvStatus;
    private TextView tvRingtoneName;
    private CheckBox cbCustomRingtone;

    private final ActivityResultLauncher<String[]> photoPickerLauncher =
            registerForActivityResult(new ActivityResultContracts.OpenDocument(), uri -> {
                if (uri != null) {
                    try {
                        getContentResolver().takePersistableUriPermission(
                                uri, Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    } catch (Exception ignored) {
                    }
                    prefs.edit()
                            .putString("owner_profile_photo_uri", uri.toString())
                            .apply();
                    loadOwnerProfilePhoto();
                    Toast.makeText(this, "प्रोफाइल फोटो अपडेट हो गई!", Toast.LENGTH_SHORT).show();
                }
            });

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

        ivOwnerPhoto = findViewById(R.id.ivOwnerPhoto);
        switchMaster = findViewById(R.id.switchMaster);
        tvStatus = findViewById(R.id.tvStatus);
        tvRingtoneName = findViewById(R.id.tvRingtoneName);
        cbCustomRingtone = findViewById(R.id.cbCustomRingtone);

        Button btnChangePhoto = findViewById(R.id.btnChangePhoto);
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

        // Load Owner Profile Photo in Header Banner
        loadOwnerProfilePhoto();
        btnChangePhoto.setOnClickListener(v ->
                photoPickerLauncher.launch(new String[]{"image/*"}));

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

        // Initialize TTS engine for voice testing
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
            public void onStartTrackingTouch(SeekBar seekBar) {
            }

            @Override
            public void onStopTrackingTouch(SeekBar seekBar) {
            }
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

            String sample = buildSampleAnnouncement(
                    "राहुल वर्मा",
                    "Rahul Verma",
                    "+91 98765 43210",
                    speakName,
                    speakNumber,
                    selectedLang
            );
            testTts.speak(sample, TextToSpeech.QUEUE_FLUSH, null, "TEST_VOICE");
        });
    }

    private void loadOwnerProfilePhoto() {
        if (ivOwnerPhoto == null) return;
        String photoUriStr = prefs.getString("owner_profile_photo_uri", "");
        if (photoUriStr != null && !photoUriStr.isEmpty()) {
            try (InputStream is = getContentResolver().openInputStream(Uri.parse(photoUriStr))) {
                if (is != null) {
                    Bitmap bitmap = BitmapFactory.decodeStream(is);
                    if (bitmap != null) {
                        ivOwnerPhoto.setImageBitmap(bitmap);
                        return;
                    }
                }
            } catch (Exception ignored) {
            }
        }
        ivOwnerPhoto.setImageResource(R.drawable.ic_profile_logo);
    }

    private String buildSampleAnnouncement(
            String hindiName,
            String englishName,
            String number,
            boolean speakName,
            boolean speakNumber,
            String lang
    ) {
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

    private String normalizeToTenDigits(String rawNumber) {
        if (rawNumber == null) return "";
        String digits = rawNumber.replaceAll("[^0-9]", "");
        while (digits.length() > 10 && digits.startsWith("0")) {
            digits = digits.substring(1);
        }
        if (digits.length() == 12 && digits.startsWith("91")) {
            digits = digits.substring(2);
        }
        while (digits.length() > 10 && digits.startsWith("0")) {
            digits = digits.substring(1);
        }
        return digits;
    }

    private String formatDigitsForSpeech(String rawNumber, String lang) {
        String digits = normalizeToTenDigits(rawNumber);
        if (digits.isEmpty()) return "";

        boolean isHindi = "hi".equals(lang);
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < digits.length(); i++) {
            int digitVal = digits.charAt(i) - '0';
            if (isHindi && digitVal >= 0 && digitVal <= 9) {
                out.append(HINDI_DIGITS[digitVal]);
            } else {
                out.append(digits.charAt(i));
            }
            if (i < digits.length() - 1) {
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
        Locale locale = "hi".equals(lang) ? new Locale("hi", "IN") : new Locale("en", "IN");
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
                    if (v.getLocale().getCountry().equalsIgnoreCase(targetLocale.getCountry())
                            && !v.isNetworkConnectionRequired()) {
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
            perms.add(Manifest.permission.READ_MEDIA_IMAGES);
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
}
