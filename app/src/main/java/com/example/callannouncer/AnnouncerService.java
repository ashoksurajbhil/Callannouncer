package com.example.callannouncer;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.ContentUris;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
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
import java.util.Set;

public class AnnouncerService extends Service {

    public static final String ACTION_START_MONITOR = "com.example.callannouncer.ACTION_START_MONITOR";
    public static final String ACTION_RINGING = "com.example.callannouncer.ACTION_RINGING";
    public static final String ACTION_CALL_ANSWERED = "com.example.callannouncer.ACTION_CALL_ANSWERED";
    public static final String ACTION_CALL_ENDED = "com.example.callannouncer.ACTION_CALL_ENDED";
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
    private volatile boolean isCallAnswered = false;
    private String activeAnnouncement = null;
    private String pendingAnnouncement = null;

    private MediaPlayer mediaPlayer;
    private WindowManager windowManager;
    private View overlayView;
    private TextView tvOverlayStatus;
    private TextView tvOverlayTime;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private Runnable repeatRunnable;
    private Runnable timerRunnable;
    private long phaseStartTimeMs = 0L;
    private final SimpleDateFormat clockFormat = new SimpleDateFormat("hh:mm a", Locale.getDefault());

    @Override
    public void onCreate() {
        super.onCreate();
        prefs = getSharedPreferences("CallAnnouncerPrefs", MODE_PRIVATE);
        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);
        createNotificationChannel();

        Notification notification = buildNotification("Call Announcer is active");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }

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
                // Wait 2 seconds AFTER the full sentence finishes speaking before repeating.
                mainHandler.post(() -> {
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
            case ACTION_RINGING:
                String number = intent.getStringExtra(EXTRA_PHONE_NUMBER);
                handleIncomingCallRinging(number != null ? number : "");
                break;
            case ACTION_CALL_ANSWERED:
                handleCallAnswered();
                break;
            case ACTION_CALL_ENDED:
                handleCallEnded();
                break;
            case ACTION_START_MONITOR:
            default:
                break;
        }
        return START_STICKY;
    }

    private void handleIncomingCallRinging(String rawNumber) {
        handleCallEnded();
        isRinging = true;
        isCallAnswered = false;
        phaseStartTimeMs = System.currentTimeMillis();

        ContactInfo contact = lookupContact(rawNumber);
        boolean announceName = prefs.getBoolean("announce_name", true);
        boolean announceNumber = prefs.getBoolean("announce_number", true);
        boolean showOverlay = prefs.getBoolean("show_overlay", true);
        boolean useCustomRingtone = prefs.getBoolean("use_custom_ringtone", false);
        String lang = prefs.getString("language", "hi");

        if (showOverlay && Settings.canDrawOverlays(this)) {
            showCallerOverlay(contact.name, rawNumber, contact.photo);
            startLiveTimerTicker();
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

    /**
     * Triggered on OFFHOOK (call answered):
     * Immediately stops TTS voice and custom ringtone, while KEEPING the caller overlay popup
     * visible on screen with a live active call timer until IDLE or manual X close.
     */
    private void handleCallAnswered() {
        isRinging = false;
        isCallAnswered = true;
        stopVoiceAndRingtoneOnly();

        if (overlayView != null) {
            phaseStartTimeMs = System.currentTimeMillis();
            if (tvOverlayStatus != null) {
                tvOverlayStatus.setText("CALL IN PROGRESS");
                tvOverlayStatus.setTextColor(Color.parseColor("#34D399"));
            }
            updateOverlayTimeText();
            startLiveTimerTicker();
        }
    }

    /**
     * Triggered on IDLE (call disconnected/cut):
     * Stops TTS, custom ringtone, live timer, and dismisses the floating overlay popup.
     */
    private void handleCallEnded() {
        isRinging = false;
        isCallAnswered = false;
        stopVoiceAndRingtoneOnly();
        stopLiveTimerTicker();
        removeOverlay();
    }

    private void stopVoiceAndRingtoneOnly() {
        activeAnnouncement = null;
        pendingAnnouncement = null;
        if (repeatRunnable != null) {
            mainHandler.removeCallbacks(repeatRunnable);
            repeatRunnable = null;
        }
        if (tts != null) {
            tts.stop();
        }
        releaseMediaPlayer();
    }

    private String buildAnnouncementText(
            String name,
            String number,
            boolean speakName,
            boolean speakNumber,
            String lang
    ) {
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
     * Strips +91 and leading 0 prefixes to yield clean 10-digit numbers.
     */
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

    /**
     * Maps every digit 0-9 to explicit Hindi Devanagari words separated by commas in Hindi mode
     * so Hindi TTS never switches to garbled English pronunciation.
     */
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

    private void speakAnnouncementOnce(String text) {
        if (tts == null || !isRinging) return;
        String lang = prefs.getString("language", "hi");
        float rate = 0.5f + (prefs.getInt("speech_rate_progress", 5) * 0.1f);
        Locale locale = "hi".equals(lang) ? new Locale("hi", "IN") : new Locale("en", "IN");

        tts.setLanguage(locale);
        lockMatchingVoice(locale);
        tts.setSpeechRate(rate);
        tts.setPitch(1.0f);
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, UTTERANCE_ID);
    }

    private void scheduleNextRepeat(String text) {
        if (repeatRunnable != null) {
            mainHandler.removeCallbacks(repeatRunnable);
        }
        repeatRunnable = () -> {
            if (isRinging && tts != null && !tts.isSpeaking()) {
                speakAnnouncementOnce(text);
            }
        };
        mainHandler.postDelayed(repeatRunnable, REPEAT_PAUSE_AFTER_FINISH_MS);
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
                tts.setVoice(bestVoice);
            }
        } catch (Exception ignored) {
        }
    }

    private void setRingtoneDucked(boolean ducked) {
        if (mediaPlayer != null) {
            try {
                float vol = ducked ? 0.22f : 0.70f;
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
            mediaPlayer.setVolume(0.70f, 0.70f);
            mediaPlayer.prepare();
            mediaPlayer.start();
        } catch (Exception ignored) {
            releaseMediaPlayer();
        }
    }

    private void showCallerOverlay(String name, String number, @Nullable Bitmap photo) {
        removeOverlay();
        overlayView = LayoutInflater.from(this).inflate(R.layout.overlay_caller, null);

        tvOverlayStatus = overlayView.findViewById(R.id.tvOverlayStatus);
        tvOverlayTime = overlayView.findViewById(R.id.tvOverlayTime);
        TextView tvName = overlayView.findViewById(R.id.tvOverlayName);
        TextView tvNumber = overlayView.findViewById(R.id.tvOverlayNumber);
        ImageView ivPhoto = overlayView.findViewById(R.id.ivOverlayPhoto);
        Button btnClose = overlayView.findViewById(R.id.btnCloseOverlay);

        tvOverlayStatus.setText("INCOMING CALL");
        tvOverlayStatus.setTextColor(Color.parseColor("#38BDF8"));
        tvName.setText(name);
        tvNumber.setText(number.isEmpty() ? "Private Number" : number);

        if (photo != null) {
            ivPhoto.setImageBitmap(photo);
        } else {
            ivPhoto.setImageResource(R.drawable.ic_default_caller);
        }

        updateOverlayTimeText();

        btnClose.setOnClickListener(v -> {
            stopLiveTimerTicker();
            removeOverlay();
        });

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
        params.gravity = Gravity.TOP | Gravity.START;
        params.x = 0;
        params.y = 80;

        // Allow dragging the floating caller banner smoothly anywhere on screen.
        overlayView.setOnTouchListener(new View.OnTouchListener() {
            private int initialX;
            private int initialY;
            private float initialTouchX;
            private float initialTouchY;

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                switch (event.getAction()) {
                    case MotionEvent.ACTION_DOWN:
                        initialX = params.x;
                        initialY = params.y;
                        initialTouchX = event.getRawX();
                        initialTouchY = event.getRawY();
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        params.x = initialX + Math.round(event.getRawX() - initialTouchX);
                        params.y = initialY + Math.round(event.getRawY() - initialTouchY);
                        if (overlayView != null && windowManager != null) {
                            try {
                                windowManager.updateViewLayout(overlayView, params);
                            } catch (Exception ignored) {
                            }
                        }
                        return true;
                    default:
                        return false;
                }
            }
        });

        try {
            windowManager.addView(overlayView, params);
        } catch (Exception ignored) {
            overlayView = null;
            tvOverlayStatus = null;
            tvOverlayTime = null;
        }
    }

    private void startLiveTimerTicker() {
        stopLiveTimerTicker();
        timerRunnable = new Runnable() {
            @Override
            public void run() {
                if (overlayView != null && (isRinging || isCallAnswered)) {
                    updateOverlayTimeText();
                    mainHandler.postDelayed(this, 1000L);
                }
            }
        };
        mainHandler.postDelayed(timerRunnable, 1000L);
    }

    private void stopLiveTimerTicker() {
        if (timerRunnable != null) {
            mainHandler.removeCallbacks(timerRunnable);
            timerRunnable = null;
        }
    }

    private void updateOverlayTimeText() {
        if (tvOverlayTime == null) return;
        long elapsedSec = Math.max(0L, (System.currentTimeMillis() - phaseStartTimeMs) / 1000L);
        long minutes = elapsedSec / 60L;
        long seconds = elapsedSec % 60L;
        String duration = String.format(Locale.getDefault(), "%02d:%02d", minutes, seconds);
        String currentClock = clockFormat.format(new Date());
        String phaseLabel = isCallAnswered ? "On Call" : "Ringing";
        tvOverlayTime.setText(currentClock + " · " + phaseLabel + " " + duration);
    }

    private void removeOverlay() {
        if (overlayView != null && windowManager != null) {
            try {
                windowManager.removeView(overlayView);
            } catch (Exception ignored) {
            }
            overlayView = null;
            tvOverlayStatus = null;
            tvOverlayTime = null;
        }
    }

    private void releaseMediaPlayer() {
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) {
                    mediaPlayer.stop();
                }
                mediaPlayer.release();
            } catch (Exception ignored) {
            }
            mediaPlayer = null;
        }
    }

    private ContactInfo lookupContact(String phoneNumber) {
        if (phoneNumber == null || phoneNumber.trim().isEmpty()) {
            return new ContactInfo("Unknown Caller", null);
        }
        Uri lookupUri = Uri.withAppendedPath(
                ContactsContract.PhoneLookup.CONTENT_FILTER_URI,
                Uri.encode(phoneNumber)
        );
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
        try (InputStream is = ContactsContract.Contacts.openContactPhotoInputStream(
                getContentResolver(), contactUri, true)) {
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
        handleCallEnded();
        mainHandler.removeCallbacksAndMessages(null);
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
}
