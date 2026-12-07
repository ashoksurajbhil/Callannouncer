package com.example.callannouncer;

import android.Manifest;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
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
import androidx.annotation.NonNull;
import androidx.appcompat.app.AlertDialog;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.recyclerview.widget.LinearLayoutManager;
import androidx.recyclerview.widget.RecyclerView;

import com.google.android.material.card.MaterialCardView;
import com.google.android.material.chip.ChipGroup;
import com.google.android.material.materialswitch.MaterialSwitch;
import com.google.android.material.tabs.TabLayout;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

public class MainActivity extends AppCompatActivity {

    private static final int PERMISSION_REQUEST_BASIC = 1001;
    private static final int PERMISSION_REQUEST_SMS = 1002;
    private static final String[] HINDI_DIGITS = {
            "शून्य", "एक", "दो", "तीन", "चार",
            "पाँच", "छह", "सात", "आठ", "नौ"
    };

    private SharedPreferences prefs;
    private HistoryDbHelper historyDb;
    private HistoryAdapter historyAdapter;
    private String selectedHistoryCategory = "ALL";

    private TextToSpeech testTts;
    private boolean testTtsReady = false;

    private View viewHomeTab;
    private View viewHistoryTab;
    private TextView tvTodayCount;
    private TextView tvTotalCount;
    private RecyclerView rvHistory;
    private View layoutHistoryEmpty;

    private ImageView ivOwnerPhoto;
    private MaterialSwitch switchMaster;
    private TextView tvStatus;
    private TextView tvNotifAccessStatus;
    private TextView tvRingtoneName;
    private CheckBox cbCustomRingtone;

    private final BroadcastReceiver historyUpdateReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (intent != null && AnnouncerService.ACTION_HISTORY_UPDATED.equals(intent.getAction())) {
                refreshHistoryList();
            }
        }
    };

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
        historyDb = new HistoryDbHelper(this);

        // Tabs & Containers
        TabLayout tabLayout = findViewById(R.id.tabLayout);
        viewHomeTab = findViewById(R.id.viewHomeTab);
        viewHistoryTab = findViewById(R.id.viewHistoryTab);

        // History Tab Views
        tvTodayCount = findViewById(R.id.tvTodayCount);
        tvTotalCount = findViewById(R.id.tvTotalCount);
        Button btnClearHistory = findViewById(R.id.btnClearHistory);
        ChipGroup chipGroupFilter = findViewById(R.id.chipGroupFilter);
        rvHistory = findViewById(R.id.rvHistory);
        layoutHistoryEmpty = findViewById(R.id.layoutHistoryEmpty);

        historyAdapter = new HistoryAdapter();
        rvHistory.setLayoutManager(new LinearLayoutManager(this));
        rvHistory.setAdapter(historyAdapter);

        tabLayout.addOnTabSelectedListener(new TabLayout.OnTabSelectedListener() {
            @Override
            public void onTabSelected(TabLayout.Tab tab) {
                if (tab.getPosition() == 0) {
                    viewHomeTab.setVisibility(View.VISIBLE);
                    viewHistoryTab.setVisibility(View.GONE);
                } else {
                    viewHomeTab.setVisibility(View.GONE);
                    viewHistoryTab.setVisibility(View.VISIBLE);
                    refreshHistoryList();
                }
            }

            @Override
            public void onTabUnselected(TabLayout.Tab tab) {
            }

            @Override
            public void onTabReselected(TabLayout.Tab tab) {
                if (tab.getPosition() == 1) {
                    refreshHistoryList();
                }
            }
        });

        chipGroupFilter.setOnCheckedStateChangeListener((group, checkedIds) -> {
            if (checkedIds == null || checkedIds.isEmpty()) {
                selectedHistoryCategory = "ALL";
            } else {
                int checkedId = checkedIds.get(0);
                if (checkedId == R.id.chipCalls) {
                    selectedHistoryCategory = HistoryDbHelper.CATEGORY_CALL;
                } else if (checkedId == R.id.chipBank) {
                    selectedHistoryCategory = HistoryDbHelper.CATEGORY_BANK;
                } else if (checkedId == R.id.chipWhatsapp) {
                    selectedHistoryCategory = HistoryDbHelper.CATEGORY_WHATSAPP;
                } else if (checkedId == R.id.chipSms) {
                    selectedHistoryCategory = HistoryDbHelper.CATEGORY_SMS;
                } else {
                    selectedHistoryCategory = "ALL";
                }
            }
            refreshHistoryList();
        });

        btnClearHistory.setOnClickListener(v -> confirmClearHistory());

        // Home Tab Views
        ivOwnerPhoto = findViewById(R.id.ivOwnerPhoto);
        switchMaster = findViewById(R.id.switchMaster);
        tvStatus = findViewById(R.id.tvStatus);
        tvNotifAccessStatus = findViewById(R.id.tvNotifAccessStatus);
        tvRingtoneName = findViewById(R.id.tvRingtoneName);
        cbCustomRingtone = findViewById(R.id.cbCustomRingtone);

        Button btnChangePhoto = findViewById(R.id.btnChangePhoto);
        Button btnBasicPerms = findViewById(R.id.btnBasicPerms);
        Button btnOverlayPerm = findViewById(R.id.btnOverlayPerm);
        Button btnSmsPerm = findViewById(R.id.btnSmsPerm);
        Button btnNotifAccessPerm = findViewById(R.id.btnNotifAccessPerm);

        MaterialSwitch switchCallAnnouncer = findViewById(R.id.switchCallAnnouncer);
        MaterialSwitch switchNormalSms = findViewById(R.id.switchNormalSms);
        MaterialSwitch switchBankSms = findViewById(R.id.switchBankSms);
        MaterialSwitch switchWhatsapp = findViewById(R.id.switchWhatsapp);

        Button btnPickRingtone = findViewById(R.id.btnPickRingtone);
        Button btnClearRingtone = findViewById(R.id.btnClearRingtone);

        CheckBox cbAnnounceName = findViewById(R.id.cbAnnounceName);
        CheckBox cbAnnounceNumber = findViewById(R.id.cbAnnounceNumber);
        CheckBox cbShowOverlay = findViewById(R.id.cbShowOverlay);
        CheckBox cbReadFullBody = findViewById(R.id.cbReadFullBody);

        RadioGroup rgLanguage = findViewById(R.id.rgLanguage);
        RadioButton rbHindi = findViewById(R.id.rbHindi);
        RadioButton rbEnglish = findViewById(R.id.rbEnglish);
        SeekBar seekSpeechRate = findViewById(R.id.seekSpeechRate);

        Button btnTestCallVoice = findViewById(R.id.btnTestCallVoice);
        Button btnTestBankVoice = findViewById(R.id.btnTestBankVoice);
        Button btnTestWhatsappVoice = findViewById(R.id.btnTestWhatsappVoice);

        // Owner Profile Photo Header
        loadOwnerProfilePhoto();
        btnChangePhoto.setOnClickListener(v ->
                photoPickerLauncher.launch(new String[]{"image/*"}));

        // Restore saved preferences
        boolean isEnabled = prefs.getBoolean("service_enabled", false);
        switchMaster.setChecked(isEnabled);
        updateStatusLabel(isEnabled);

        switchCallAnnouncer.setChecked(prefs.getBoolean("call_announcer_enabled", true));
        switchNormalSms.setChecked(prefs.getBoolean("normal_sms_enabled", true));
        switchBankSms.setChecked(prefs.getBoolean("bank_sms_enabled", true));
        switchWhatsapp.setChecked(prefs.getBoolean("whatsapp_enabled", true));

        cbCustomRingtone.setChecked(prefs.getBoolean("use_custom_ringtone", false));
        String savedRingtone = prefs.getString("custom_ringtone_name", "");
        tvRingtoneName.setText(savedRingtone.isEmpty()
                ? "Selected: None (कोई रिंगटोन नहीं चुनी गई)"
                : "Selected: " + savedRingtone);

        cbAnnounceName.setChecked(prefs.getBoolean("announce_name", true));
        cbAnnounceNumber.setChecked(prefs.getBoolean("announce_number", true));
        cbShowOverlay.setChecked(prefs.getBoolean("show_overlay", true));
        cbReadFullBody.setChecked(prefs.getBoolean("read_full_body", true));

        String lang = prefs.getString("language", "hi");
        if ("en".equals(lang)) {
            rbEnglish.setChecked(true);
        } else {
            rbHindi.setChecked(true);
        }

        int savedRateProgress = prefs.getInt("speech_rate_progress", 5);
        seekSpeechRate.setProgress(savedRateProgress);

        updateNotificationAccessStatus();
        refreshHistoryList();

        // Initialize TTS engine for testing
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

        // Step 1: 4 Separate Permission Buttons
        btnBasicPerms.setOnClickListener(v -> requestBasicPhoneMediaPermissions());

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

        btnSmsPerm.setOnClickListener(v -> requestSmsPermissions());

        btnNotifAccessPerm.setOnClickListener(v -> {
            Intent intent = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            startActivity(intent);
        });

        // Step 2: 4 Separate Feature Control Switches
        switchCallAnnouncer.setOnCheckedChangeListener((btn, checked) ->
                prefs.edit().putBoolean("call_announcer_enabled", checked).apply());

        switchNormalSms.setOnCheckedChangeListener((btn, checked) ->
                prefs.edit().putBoolean("normal_sms_enabled", checked).apply());

        switchBankSms.setOnCheckedChangeListener((btn, checked) ->
                prefs.edit().putBoolean("bank_sms_enabled", checked).apply());

        switchWhatsapp.setOnCheckedChangeListener((btn, checked) ->
                prefs.edit().putBoolean("whatsapp_enabled", checked).apply());

        // Step 3: Custom Ringtone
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

        // Step 4: Voice, Photo & Language Settings
        cbAnnounceName.setOnCheckedChangeListener((btn, checked) ->
                prefs.edit().putBoolean("announce_name", checked).apply());

        cbAnnounceNumber.setOnCheckedChangeListener((btn, checked) ->
                prefs.edit().putBoolean("announce_number", checked).apply());

        cbShowOverlay.setOnCheckedChangeListener((btn, checked) ->
                prefs.edit().putBoolean("show_overlay", checked).apply());

        cbReadFullBody.setOnCheckedChangeListener((btn, checked) ->
                prefs.edit().putBoolean("read_full_body", checked).apply());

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

        // 3 Separate Test Voice Buttons
        btnTestCallVoice.setOnClickListener(v -> {
            String selectedLang = prefs.getString("language", "hi");
            boolean speakName = prefs.getBoolean("announce_name", true);
            boolean speakNumber = prefs.getBoolean("announce_number", true);
            String sample = buildSampleCallAnnouncement(
                    "राहुल वर्मा",
                    "Rahul Verma",
                    "+91 98765 43210",
                    speakName,
                    speakNumber,
                    selectedLang
            );
            speakTestSample(sample, selectedLang, "TEST_CALL_VOICE");
        });

        btnTestBankVoice.setOnClickListener(v -> {
            String selectedLang = prefs.getString("language", "hi");
            boolean readBody = prefs.getBoolean("read_full_body", true);
            String sample;
            if ("hi".equals(selectedLang)) {
                sample = readBody
                        ? "बैंक अलर्ट: 500 रुपये यूपीआई द्वारा प्राप्त हुए। संदेश है: आपके खाते में 500 रुपये क्रेडिट हो गए हैं।"
                        : "बैंक अलर्ट: 500 रुपये प्राप्त हुए।";
            } else {
                sample = readBody
                        ? "Bank Payment Alert: Rupees 500 credited via UPI. Message says: Rupees 500 has been credited to your account."
                        : "Bank Payment Alert: Rupees 500 credited.";
            }
            speakTestSample(sample, selectedLang, "TEST_BANK_VOICE");
        });

        btnTestWhatsappVoice.setOnClickListener(v -> {
            String selectedLang = prefs.getString("language", "hi");
            boolean readBody = prefs.getBoolean("read_full_body", true);
            String sample;
            if ("hi".equals(selectedLang)) {
                sample = readBody
                        ? "व्हाट्सएप पर राहुल वर्मा का मैसेज आया है: मैंने 500 रुपये भेज दिए हैं।"
                        : "व्हाट्सएप पर राहुल वर्मा का नया मैसेज आया है।";
            } else {
                sample = readBody
                        ? "WhatsApp message from Rahul Verma: I have sent 500 rupees."
                        : "New WhatsApp message from Rahul Verma.";
            }
            speakTestSample(sample, selectedLang, "TEST_WA_VOICE");
        });
    }

    @Override
    protected void onStart() {
        super.onStart();
        IntentFilter filter = new IntentFilter(AnnouncerService.ACTION_HISTORY_UPDATED);
        ContextCompat.registerReceiver(this, historyUpdateReceiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED);
    }

    @Override
    protected void onResume() {
        super.onResume();
        updateNotificationAccessStatus();
        refreshHistoryList();
    }

    @Override
    protected void onStop() {
        try {
            unregisterReceiver(historyUpdateReceiver);
        } catch (Exception ignored) {
        }
        super.onStop();
    }

    private void refreshHistoryList() {
        if (historyDb == null || historyAdapter == null) return;

        int todayCount = historyDb.getTodayCount();
        List<HistoryDbHelper.HistoryItem> allLogs = historyDb.getAllLogs();
        List<HistoryDbHelper.HistoryItem> filteredLogs = "ALL".equals(selectedHistoryCategory)
                ? allLogs
                : historyDb.getLogsByCategory(selectedHistoryCategory);

        if (tvTodayCount != null) {
            tvTodayCount.setText("Today's Announcements: " + todayCount);
        }
        if (tvTotalCount != null) {
            tvTotalCount.setText("Total Saved Logs: " + allLogs.size());
        }

        historyAdapter.setItems(filteredLogs);
        if (filteredLogs.isEmpty()) {
            rvHistory.setVisibility(View.GONE);
            layoutHistoryEmpty.setVisibility(View.VISIBLE);
        } else {
            rvHistory.setVisibility(View.VISIBLE);
            layoutHistoryEmpty.setVisibility(View.GONE);
        }
    }

    private void confirmClearHistory() {
        new AlertDialog.Builder(this)
                .setTitle("Clear Announcement History")
                .setMessage("Are you sure you want to delete all saved call, bank payment, WhatsApp, and SMS history logs?")
                .setPositiveButton("Clear All", (dialog, which) -> {
                    if (historyDb != null) {
                        historyDb.clearAllLogs();
                    }
                    refreshHistoryList();
                    Toast.makeText(this, "History cleared!", Toast.LENGTH_SHORT).show();
                })
                .setNegativeButton("Cancel", null)
                .show();
    }

    private void speakTestSample(String text, String lang, String utteranceId) {
        if (!testTtsReady || testTts == null) {
            Toast.makeText(this, "Voice engine is still loading...", Toast.LENGTH_SHORT).show();
            return;
        }
        float rate = 0.5f + (prefs.getInt("speech_rate_progress", 5) * 0.1f);
        applyTtsLocale(lang);
        testTts.setSpeechRate(rate);
        testTts.setPitch(1.0f);
        testTts.speak(text, TextToSpeech.QUEUE_FLUSH, null, utteranceId);
    }

    private void updateNotificationAccessStatus() {
        if (tvNotifAccessStatus == null) return;
        boolean enabled = isNotificationListenerEnabled();
        if (enabled) {
            tvNotifAccessStatus.setText("WhatsApp Notification Access: Enabled (Active)");
            tvNotifAccessStatus.setTextColor(Color.parseColor("#047857"));
        } else {
            tvNotifAccessStatus.setText("WhatsApp Notification Access: Not Enabled (Tap button 4 above)");
            tvNotifAccessStatus.setTextColor(Color.parseColor("#B45309"));
        }
    }

    private boolean isNotificationListenerEnabled() {
        String flat = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
        if (flat == null || flat.isEmpty()) return false;
        ComponentName cn = new ComponentName(this, AppNotificationListener.class);
        String target = cn.flattenToString();
        String[] parts = flat.split(":");
        for (String part : parts) {
            if (target.equalsIgnoreCase(part) || part.contains(getPackageName() + "/")) {
                return true;
            }
        }
        return false;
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

    private String buildSampleCallAnnouncement(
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

    private void requestBasicPhoneMediaPermissions() {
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

        requestMissingPermissions(perms, PERMISSION_REQUEST_BASIC, "Phone, Contacts & Media permissions already granted!");
    }

    private void requestSmsPermissions() {
        List<String> perms = new ArrayList<>();
        perms.add(Manifest.permission.RECEIVE_SMS);
        perms.add(Manifest.permission.READ_SMS);
        requestMissingPermissions(perms, PERMISSION_REQUEST_SMS, "SMS permissions already granted!");
    }

    private void requestMissingPermissions(List<String> perms, int requestCode, String alreadyGrantedMsg) {
        List<String> toRequest = new ArrayList<>();
        for (String p : perms) {
            if (ContextCompat.checkSelfPermission(this, p) != PackageManager.PERMISSION_GRANTED) {
                toRequest.add(p);
            }
        }

        if (toRequest.isEmpty()) {
            Toast.makeText(this, alreadyGrantedMsg, Toast.LENGTH_SHORT).show();
        } else {
            ActivityCompat.requestPermissions(this, toRequest.toArray(new String[0]), requestCode);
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
        if (historyDb != null) {
            historyDb.close();
        }
        super.onDestroy();
    }

    private static class HistoryAdapter extends RecyclerView.Adapter<HistoryAdapter.HistoryViewHolder> {

        private final List<HistoryDbHelper.HistoryItem> items = new ArrayList<>();

        void setItems(List<HistoryDbHelper.HistoryItem> newItems) {
            items.clear();
            if (newItems != null) {
                items.addAll(newItems);
            }
            notifyDataSetChanged();
        }

        @NonNull
        @Override
        public HistoryViewHolder onCreateViewHolder(@NonNull ViewGroup parent, int viewType) {
            View view = LayoutInflater.from(parent.getContext())
                    .inflate(R.layout.item_history, parent, false);
            return new HistoryViewHolder(view);
        }

        @Override
        public void onBindViewHolder(@NonNull HistoryViewHolder holder, int position) {
            HistoryDbHelper.HistoryItem item = items.get(position);
            String category = item.category != null ? item.category : HistoryDbHelper.CATEGORY_SMS;

            String badgeLabel;
            int badgeColor;
            switch (category) {
                case HistoryDbHelper.CATEGORY_CALL:
                    badgeLabel = "CALL";
                    badgeColor = Color.parseColor("#2563EB");
                    break;
                case HistoryDbHelper.CATEGORY_BANK:
                    badgeLabel = "BANK / UPI";
                    badgeColor = Color.parseColor("#059669");
                    break;
                case HistoryDbHelper.CATEGORY_WHATSAPP:
                    badgeLabel = "WHATSAPP";
                    badgeColor = Color.parseColor("#0D9488");
                    break;
                case HistoryDbHelper.CATEGORY_SMS:
                default:
                    badgeLabel = "SMS";
                    badgeColor = Color.parseColor("#D97706");
                    break;
            }

            holder.cardBadge.setCardBackgroundColor(badgeColor);
            holder.tvBadge.setText(badgeLabel);
            holder.tvTimestamp.setText(item.timestamp);
            holder.tvTitle.setText(item.title);

            if (item.subtitle != null && !item.subtitle.trim().isEmpty()) {
                holder.tvSubtitle.setText(item.subtitle);
                holder.tvSubtitle.setVisibility(View.VISIBLE);
            } else {
                holder.tvSubtitle.setVisibility(View.GONE);
            }
        }

        @Override
        public int getItemCount() {
            return items.size();
        }

        static class HistoryViewHolder extends RecyclerView.ViewHolder {
            final MaterialCardView cardBadge;
            final TextView tvBadge;
            final TextView tvTimestamp;
            final TextView tvTitle;
            final TextView tvSubtitle;

            HistoryViewHolder(@NonNull View itemView) {
                super(itemView);
                cardBadge = itemView.findViewById(R.id.cardHistoryBadge);
                tvBadge = itemView.findViewById(R.id.tvHistoryBadge);
                tvTimestamp = itemView.findViewById(R.id.tvHistoryTimestamp);
                tvTitle = itemView.findViewById(R.id.tvHistoryTitle);
                tvSubtitle = itemView.findViewById(R.id.tvHistorySubtitle);
            }
        }
    }
}
