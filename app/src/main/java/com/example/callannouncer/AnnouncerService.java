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
    public static final String ACTION_NORMAL_SMS_RECEIVED = "com.example.callannouncer.ACTION_NORMAL_SMS_RECEIVED";
    public static final String ACTION_BANK_SMS_RECEIVED = "com.example.callannouncer.ACTION_BANK_SMS_RECEIVED";
    public static final String ACTION_WHATSAPP_RECEIVED = "com.example.callannouncer.ACTION_WHATSAPP_RECEIVED";
    public static final String ACTION_HISTORY_UPDATED = "com.example.callannouncer.ACTION_HISTORY_UPDATED";

    public static final String EXTRA_PHONE_NUMBER = "extra_phone_number";
    public static final String EXTRA_SMS_SENDER = "extra_sms_sender";
    public static final String EXTRA_SMS_BODY = "extra_sms_body";
    public static final String EXTRA_PAYMENT_AMOUNT = "extra_payment_amount";
    public static final String EXTRA_PAYMENT_TYPE = "extra_payment_type";
    public static final String EXTRA_WA_SENDER = "extra_wa_sender";
    public static final String EXTRA_WA_BODY = "extra_wa_body";

    private static final String CHANNEL_ID = "call_announcer_channel";
    private static final int NOTIFICATION_ID = 2001;
    private static final String UTTERANCE_ID_CALL = "CALL_ANNOUNCE";
    private static final String UTTERANCE_ID_ALERT = "ALERT_ANNOUNCE";
    private static final long REPEAT_PAUSE_AFTER_FINISH_MS = 2000L;
    private static final long NORMAL_POPUP_DURATION_MS = 6000L;
    private static final long BANK_POPUP_DURATION_MS = 8000L;
    private static final String[] HINDI_DIGITS = {
            "शून्य", "एक", "दो", "तीन", "चार",
            "पाँच", "छह", "सात", "आठ", "नौ"
    };

    private SharedPreferences prefs;
    private HistoryDbHelper historyDb;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private volatile boolean isRinging = false;
    private volatile boolean isCallActive = false;
    private String activeAnnouncement = null;
    private String pendingCallAnnouncement = null;
    private String pendingAlertAnnouncement = null;

    private MediaPlayer mediaPlayer;
    private WindowManager windowManager;
    private View overlayView;
    private TextView tvOverlayStatus;
    private TextView tvOverlayTime;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private Runnable repeatRunnable;
    private Runnable timerRunnable;
    private Runnable alertAutoDismissRunnable;
    private long phaseStartTimeMs = 0L;
    private final SimpleDateFormat clockFormat = new SimpleDateFormat("hh:mm a", Locale.getDefault());

    @Override
    public void onCreate() {
        super.onCreate();
        prefs = getSharedPreferences("CallAnnouncerPrefs", MODE_PRIVATE);
        historyDb = new HistoryDbHelper(this);
        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);
        createNotificationChannel();

        Notification notification = buildNotification("Call, SMS, Bank & WhatsApp Announcer active");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }

        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true;
                attachUtteranceListener();
                if (pendingCallAnnouncement != null && isRinging) {
                    String toSpeak = pendingCallAnnouncement;
                    pendingCallAnnouncement = null;
                    speakCallAnnouncementOnce(toSpeak);
                } else if (pendingAlertAnnouncement != null && !isRinging && !isCallActive) {
                    String alertToSpeak = pendingAlertAnnouncement;
                    pendingAlertAnnouncement = null;
                    speakOneShotAlert(alertToSpeak);
                }
            }
        });
    }

    private void attachUtteranceListener() {
        if (tts == null) return;
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override
            public void onStart(String utteranceId) {
                if (UTTERANCE_ID_CALL.equals(utteranceId)) {
                    setRingtoneDucked(true);
                }
            }

            @Override
            public void onDone(String utteranceId) {
                if (!UTTERANCE_ID_CALL.equals(utteranceId)) return;
                setRingtoneDucked(false);
                // Wait 2 seconds AFTER the full call sentence finishes speaking before repeating.
                mainHandler.post(() -> {
                    if (isRinging && activeAnnouncement != null) {
                        scheduleNextCallRepeat(activeAnnouncement);
                    }
                });
            }

            @Override
            public void onError(String utteranceId) {
                if (UTTERANCE_ID_CALL.equals(utteranceId)) {
                    setRingtoneDucked(false);
                }
            }
        });
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || intent.getAction() == null) {
            return START_STICKY;
        }

        switch (intent.getAction()) {
            case ACTION_RINGING: {
                String number = intent.getStringExtra(EXTRA_PHONE_NUMBER);
                handleIncomingCallRinging(number != null ? number : "");
                break;
            }
            case ACTION_CALL_ANSWERED:
                handleCallAnswered();
                break;
            case ACTION_CALL_ENDED:
                handleCallEnded();
                break;
            case ACTION_BANK_SMS_RECEIVED: {
                String sender = intent.getStringExtra(EXTRA_SMS_SENDER);
                String body = intent.getStringExtra(EXTRA_SMS_BODY);
                String amount = intent.getStringExtra(EXTRA_PAYMENT_AMOUNT);
                String payType = intent.getStringExtra(EXTRA_PAYMENT_TYPE);
                handleBankPaymentSms(
                        sender != null ? sender : "",
                        body != null ? body : "",
                        amount != null ? amount : "",
                        payType != null ? payType : "alert"
                );
                break;
            }
            case ACTION_NORMAL_SMS_RECEIVED: {
                String sender = intent.getStringExtra(EXTRA_SMS_SENDER);
                String body = intent.getStringExtra(EXTRA_SMS_BODY);
                handleNormalSms(sender != null ? sender : "", body != null ? body : "");
                break;
            }
            case ACTION_WHATSAPP_RECEIVED: {
                String sender = intent.getStringExtra(EXTRA_WA_SENDER);
                String body = intent.getStringExtra(EXTRA_WA_BODY);
                handleWhatsappMessage(sender != null ? sender : "", body != null ? body : "");
                break;
            }
            case ACTION_START_MONITOR:
            default:
                break;
        }
        return START_STICKY;
    }

    private void handleIncomingCallRinging(String rawNumber) {
        cancelAlertAutoDismiss();
        handleCallEnded();
        isRinging = true;
        isCallActive = false;
        phaseStartTimeMs = System.currentTimeMillis();

        ContactInfo contact = lookupContactByNumber(rawNumber);
        boolean announceName = prefs.getBoolean("announce_name", true);
        boolean announceNumber = prefs.getBoolean("announce_number", true);
        boolean showOverlay = prefs.getBoolean("show_overlay", true);
        boolean useCustomRingtone = prefs.getBoolean("use_custom_ringtone", false);
        String lang = prefs.getString("language", "hi");

        if (showOverlay && Settings.canDrawOverlays(this)) {
            showCallOverlay(contact.name, rawNumber, contact.photo);
            startLiveTimerTicker();
        }

        if (useCustomRingtone) {
            String uriStr = prefs.getString("custom_ringtone_uri", "");
            if (!uriStr.isEmpty()) {
                playCustomRingtone(Uri.parse(uriStr));
            }
        }

        logAndNotifyHistory(
                HistoryDbHelper.CATEGORY_CALL,
                contact.name,
                rawNumber.isEmpty() ? "Private Number" : rawNumber
        );

        String announcement = buildCallAnnouncementText(contact.name, rawNumber, announceName, announceNumber, lang);
        activeAnnouncement = announcement;
        if (ttsReady) {
            speakCallAnnouncementOnce(announcement);
        } else {
            pendingCallAnnouncement = announcement;
        }
    }

    /**
     * Triggered on OFFHOOK (call answered):
     * Immediately stops TTS voice and custom ringtone, while KEEPING the caller overlay popup
     * visible on screen with a live active call timer until IDLE or manual X close.
     */
    private void handleCallAnswered() {
        isRinging = false;
        isCallActive = true;
        stopVoiceAndRingtoneOnly();

        if (overlayView != null) {
            phaseStartTimeMs = System.currentTimeMillis();
            if (tvOverlayStatus != null) {
                tvOverlayStatus.setText("CALL IN PROGRESS");
                tvOverlayStatus.setTextColor(Color.parseColor("#34D399"));
            }
            updateCallOverlayTimeText();
            startLiveTimerTicker();
        }
    }

    /**
     * Triggered on IDLE (call disconnected/cut):
     * Stops TTS, custom ringtone, live timer, and dismisses the floating overlay popup.
     */
    private void handleCallEnded() {
        isRinging = false;
        isCallActive = false;
        stopVoiceAndRingtoneOnly();
        stopLiveTimerTicker();
        cancelAlertAutoDismiss();
        removeOverlay();
    }

    /**
     * Handles Bank & UPI Payment SMS with green-accented 8-second popup and clear amount readout.
     * Priority Rule: Never interrupts an active incoming or ongoing phone call.
     */
    private void handleBankPaymentSms(String rawSender, String rawBody, String amount, String paymentType) {
        if (isRinging || isCallActive) {
            return;
        }
        if (!prefs.getBoolean("service_enabled", false) || !prefs.getBoolean("bank_sms_enabled", true)) {
            return;
        }

        boolean readFullBody = prefs.getBoolean("read_full_body", true);
        boolean showOverlay = prefs.getBoolean("show_overlay", true);
        String lang = prefs.getString("language", "hi");

        String bankTitle = rawSender.isEmpty() ? "Bank / UPI Alert" : rawSender;
        String amountBadge = buildPaymentBadge(amount, paymentType);
        String spokenText = buildBankPaymentSpeech(amount, paymentType, rawBody, readFullBody, lang);

        if (showOverlay && Settings.canDrawOverlays(this)) {
            showAlertOverlay(
                    "BANK PAYMENT",
                    Color.parseColor("#34D399"),
                    Color.parseColor("#064E3B"),
                    bankTitle,
                    amountBadge,
                    rawBody,
                    null,
                    clockFormat.format(new Date()) + " · Bank / UPI",
                    BANK_POPUP_DURATION_MS
            );
        }

        String historyDetail = rawBody.trim().isEmpty()
                ? amountBadge
                : amountBadge + " · " + rawBody.trim();
        logAndNotifyHistory(HistoryDbHelper.CATEGORY_BANK, bankTitle, historyDetail);

        if (ttsReady) {
            speakOneShotAlert(spokenText);
        } else {
            pendingAlertAnnouncement = spokenText;
        }
    }

    private String buildPaymentBadge(String amount, String paymentType) {
        String label = "credited".equals(paymentType)
                ? "Credited"
                : ("debited".equals(paymentType) ? "Debited" : "UPI / Bank Alert");
        if (amount != null && !amount.isEmpty()) {
            return "₹" + amount + " " + label;
        }
        return label;
    }

    private String buildBankPaymentSpeech(
            String amount,
            String paymentType,
            String body,
            boolean readFullBody,
            String lang
    ) {
        String cleanBody = body != null ? body.trim() : "";
        boolean hasAmount = amount != null && !amount.isEmpty();

        if ("hi".equals(lang)) {
            StringBuilder sb = new StringBuilder();
            if (hasAmount) {
                if ("credited".equals(paymentType)) {
                    sb.append("बैंक अलर्ट: ").append(amount).append(" रुपये प्राप्त हुए");
                } else if ("debited".equals(paymentType)) {
                    sb.append("बैंक अलर्ट: ").append(amount).append(" रुपये डेबिट हुए");
                } else {
                    sb.append("बैंक अलर्ट: ").append(amount).append(" रुपये का ट्रांजेक्शन हुआ");
                }
            } else {
                sb.append("नया बैंक या यूपीआई पेमेंट अलर्ट आया है");
            }
            if (readFullBody && !cleanBody.isEmpty()) {
                sb.append("। संदेश है: ").append(cleanBody);
            }
            return sb.toString();
        } else {
            StringBuilder sb = new StringBuilder();
            if (hasAmount) {
                if ("credited".equals(paymentType)) {
                    sb.append("Bank Payment Alert: Rupees ").append(amount).append(" credited");
                } else if ("debited".equals(paymentType)) {
                    sb.append("Bank Payment Alert: Rupees ").append(amount).append(" debited");
                } else {
                    sb.append("Bank Payment Alert: Rupees ").append(amount).append(" transaction");
                }
            } else {
                sb.append("Bank or UPI payment alert received");
            }
            if (readFullBody && !cleanBody.isEmpty()) {
                sb.append(". ").append(cleanBody);
            }
            return sb.toString();
        }
    }

    /**
     * Handles Normal SMS announcements.
     * Priority Rule: Never interrupts an active incoming or ongoing phone call.
     */
    private void handleNormalSms(String rawSender, String rawBody) {
        if (isRinging || isCallActive) {
            return;
        }
        if (!prefs.getBoolean("service_enabled", false) || !prefs.getBoolean("normal_sms_enabled", true)) {
            return;
        }

        boolean readFullBody = prefs.getBoolean("read_full_body", true);
        boolean showOverlay = prefs.getBoolean("show_overlay", true);
        String lang = prefs.getString("language", "hi");

        ContactInfo contact = lookupContactByNumber(rawSender);
        String displayTitle = contact.foundInContacts
                ? contact.name
                : (rawSender.isEmpty() ? "Unknown Sender" : rawSender);
        String subtitleNumber = (contact.foundInContacts && !rawSender.isEmpty()) ? rawSender : "";
        String spokenSender = buildSpokenSender(contact, rawSender, lang);
        String cleanBody = rawBody != null ? rawBody.trim() : "";

        String spokenText;
        if ("hi".equals(lang)) {
            spokenText = readFullBody && !cleanBody.isEmpty()
                    ? spokenSender + " का नया मैसेज आया है। मैसेज है: " + cleanBody
                    : spokenSender + " का नया मैसेज आया है";
        } else {
            spokenText = readFullBody && !cleanBody.isEmpty()
                    ? "New SMS from " + spokenSender + ". Message says: " + cleanBody
                    : "New SMS from " + spokenSender;
        }

        if (showOverlay && Settings.canDrawOverlays(this)) {
            showAlertOverlay(
                    "NEW SMS",
                    Color.parseColor("#FBBF24"),
                    Color.parseColor("#1E293B"),
                    displayTitle,
                    subtitleNumber,
                    cleanBody,
                    contact.photo,
                    clockFormat.format(new Date()) + " · SMS Received",
                    NORMAL_POPUP_DURATION_MS
            );
        }

        String smsHistoryDetail = !cleanBody.isEmpty()
                ? cleanBody
                : (subtitleNumber.isEmpty() ? "New SMS received" : subtitleNumber);
        logAndNotifyHistory(HistoryDbHelper.CATEGORY_SMS, displayTitle, smsHistoryDetail);

        if (ttsReady) {
            speakOneShotAlert(spokenText);
        } else {
            pendingAlertAnnouncement = spokenText;
        }
    }

    /**
     * Handles WhatsApp Messages & Payment notifications forwarded by AppNotificationListener.
     * Priority Rule: Never interrupts an active incoming or ongoing phone call.
     */
    private void handleWhatsappMessage(String rawSender, String rawBody) {
        if (isRinging || isCallActive) {
            return;
        }
        if (!prefs.getBoolean("service_enabled", false) || !prefs.getBoolean("whatsapp_enabled", true)) {
            return;
        }

        boolean readFullBody = prefs.getBoolean("read_full_body", true);
        boolean showOverlay = prefs.getBoolean("show_overlay", true);
        String lang = prefs.getString("language", "hi");

        String senderName = rawSender.isEmpty() ? "WhatsApp" : rawSender;
        String cleanBody = rawBody != null ? rawBody.trim() : "";
        Bitmap senderPhoto = lookupContactPhotoByName(senderName);

        boolean looksLikePayment = cleanBody.contains("₹")
                || cleanBody.toLowerCase(Locale.ROOT).contains("paid")
                || cleanBody.toLowerCase(Locale.ROOT).contains("sent you")
                || cleanBody.toLowerCase(Locale.ROOT).contains("payment");

        String spokenText;
        if ("hi".equals(lang)) {
            if (looksLikePayment) {
                spokenText = readFullBody && !cleanBody.isEmpty()
                        ? "व्हाट्सएप पेमेंट अलर्ट, " + senderName + ": " + cleanBody
                        : "व्हाट्सएप पर " + senderName + " का पेमेंट अलर्ट आया है";
            } else {
                spokenText = readFullBody && !cleanBody.isEmpty()
                        ? "व्हाट्सएप पर " + senderName + " का मैसेज आया है: " + cleanBody
                        : "व्हाट्सएप पर " + senderName + " का नया मैसेज आया है";
            }
        } else {
            if (looksLikePayment) {
                spokenText = readFullBody && !cleanBody.isEmpty()
                        ? "WhatsApp payment alert from " + senderName + ": " + cleanBody
                        : "WhatsApp payment alert from " + senderName;
            } else {
                spokenText = readFullBody && !cleanBody.isEmpty()
                        ? "WhatsApp message from " + senderName + ": " + cleanBody
                        : "New WhatsApp message from " + senderName;
            }
        }

        if (showOverlay && Settings.canDrawOverlays(this)) {
            showAlertOverlay(
                    looksLikePayment ? "WHATSAPP PAYMENT" : "WHATSAPP",
                    Color.parseColor("#4ADE80"),
                    Color.parseColor("#134E4A"),
                    senderName,
                    looksLikePayment ? "WhatsApp Pay" : "",
                    cleanBody,
                    senderPhoto,
                    clockFormat.format(new Date()) + " · WhatsApp",
                    NORMAL_POPUP_DURATION_MS
            );
        }

        String waHistoryDetail = !cleanBody.isEmpty()
                ? cleanBody
                : (looksLikePayment ? "WhatsApp Payment Alert" : "New WhatsApp Message");
        logAndNotifyHistory(HistoryDbHelper.CATEGORY_WHATSAPP, senderName, waHistoryDetail);

        if (ttsReady) {
            speakOneShotAlert(spokenText);
        } else {
            pendingAlertAnnouncement = spokenText;
        }
    }

    private void logAndNotifyHistory(String category, String title, String subtitle) {
        try {
            if (historyDb != null) {
                historyDb.insertLog(category, title, subtitle);
            }
            Intent updateIntent = new Intent(ACTION_HISTORY_UPDATED);
            updateIntent.setPackage(getPackageName());
            sendBroadcast(updateIntent);
        } catch (Exception ignored) {
        }
    }

    private String buildSpokenSender(ContactInfo contact, String rawSender, String lang) {
        if (contact.foundInContacts && contact.name != null && !contact.name.trim().isEmpty()) {
            return contact.name.trim();
        }
        if (rawSender == null || rawSender.trim().isEmpty()) {
            return "hi".equals(lang) ? "अज्ञात नंबर" : "an unknown sender";
        }
        String trimmed = rawSender.trim();
        boolean hasLetters = trimmed.matches(".*[a-zA-Z].*");
        if (!hasLetters) {
            String spokenDigits = formatDigitsForSpeech(trimmed, lang);
            if (!spokenDigits.isEmpty()) {
                return spokenDigits;
            }
        }
        return trimmed;
    }

    private void speakOneShotAlert(String text) {
        if (tts == null || isRinging || isCallActive) return;
        String lang = prefs.getString("language", "hi");
        float rate = 0.5f + (prefs.getInt("speech_rate_progress", 5) * 0.1f);
        Locale locale = "hi".equals(lang) ? new Locale("hi", "IN") : new Locale("en", "IN");

        tts.setLanguage(locale);
        lockMatchingVoice(locale);
        tts.setSpeechRate(rate);
        tts.setPitch(1.0f);

        int queueMode = tts.isSpeaking() ? TextToSpeech.QUEUE_ADD : TextToSpeech.QUEUE_FLUSH;
        tts.speak(text, queueMode, null, UTTERANCE_ID_ALERT);
    }

    private void stopVoiceAndRingtoneOnly() {
        activeAnnouncement = null;
        pendingCallAnnouncement = null;
        if (repeatRunnable != null) {
            mainHandler.removeCallbacks(repeatRunnable);
            repeatRunnable = null;
        }
        if (tts != null) {
            tts.stop();
        }
        releaseMediaPlayer();
    }

    private String buildCallAnnouncementText(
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

    private void speakCallAnnouncementOnce(String text) {
        if (tts == null || !isRinging) return;
        String lang = prefs.getString("language", "hi");
        float rate = 0.5f + (prefs.getInt("speech_rate_progress", 5) * 0.1f);
        Locale locale = "hi".equals(lang) ? new Locale("hi", "IN") : new Locale("en", "IN");

        tts.setLanguage(locale);
        lockMatchingVoice(locale);
        tts.setSpeechRate(rate);
        tts.setPitch(1.0f);
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, UTTERANCE_ID_CALL);
    }

    private void scheduleNextCallRepeat(String text) {
        if (repeatRunnable != null) {
            mainHandler.removeCallbacks(repeatRunnable);
        }
        repeatRunnable = () -> {
            if (isRinging && tts != null && !tts.isSpeaking()) {
                speakCallAnnouncementOnce(text);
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

    private void showCallOverlay(String name, String number, @Nullable Bitmap photo) {
        cancelAlertAutoDismiss();
        inflateAndAttachOverlay(
                "INCOMING CALL",
                Color.parseColor("#38BDF8"),
                Color.parseColor("#1E293B"),
                name,
                number.isEmpty() ? "Private Number" : number,
                null,
                photo
        );
        updateCallOverlayTimeText();
    }

    private void showAlertOverlay(
            String badgeLabel,
            int badgeColor,
            int backgroundColor,
            String title,
            String subtitle,
            @Nullable String messageBody,
            @Nullable Bitmap photo,
            String timeLine,
            long autoDismissMs
    ) {
        stopLiveTimerTicker();
        cancelAlertAutoDismiss();

        inflateAndAttachOverlay(
                badgeLabel,
                badgeColor,
                backgroundColor,
                title,
                subtitle,
                messageBody,
                photo
        );

        if (tvOverlayTime != null) {
            tvOverlayTime.setText(timeLine);
        }

        alertAutoDismissRunnable = () -> {
            if (!isRinging && !isCallActive) {
                removeOverlay();
            }
        };
        mainHandler.postDelayed(alertAutoDismissRunnable, autoDismissMs);
    }

    private void inflateAndAttachOverlay(
            String statusLabel,
            int statusColor,
            int cardBgColor,
            String titleName,
            String numberText,
            @Nullable String messageBodyText,
            @Nullable Bitmap photo
    ) {
        removeOverlay();
        overlayView = LayoutInflater.from(this).inflate(R.layout.overlay_caller, null);

        View rootView = overlayView.findViewById(R.id.overlayRoot);
        if (rootView != null) {
            rootView.setBackgroundColor(cardBgColor);
        }

        tvOverlayStatus = overlayView.findViewById(R.id.tvOverlayStatus);
        tvOverlayTime = overlayView.findViewById(R.id.tvOverlayTime);
        TextView tvName = overlayView.findViewById(R.id.tvOverlayName);
        TextView tvNumber = overlayView.findViewById(R.id.tvOverlayNumber);
        TextView tvMessage = overlayView.findViewById(R.id.tvOverlayMessage);
        ImageView ivPhoto = overlayView.findViewById(R.id.ivOverlayPhoto);
        Button btnClose = overlayView.findViewById(R.id.btnCloseOverlay);

        tvOverlayStatus.setText(statusLabel);
        tvOverlayStatus.setTextColor(statusColor);
        tvName.setText(titleName);

        if (numberText != null && !numberText.isEmpty()) {
            tvNumber.setText(numberText);
            tvNumber.setVisibility(View.VISIBLE);
        } else {
            tvNumber.setVisibility(View.GONE);
        }

        if (messageBodyText != null && !messageBodyText.trim().isEmpty()) {
            tvMessage.setText(messageBodyText.trim());
            tvMessage.setVisibility(View.VISIBLE);
        } else {
            tvMessage.setVisibility(View.GONE);
        }

        if (photo != null) {
            ivPhoto.setImageBitmap(photo);
        } else {
            ivPhoto.setImageResource(R.drawable.ic_default_caller);
        }

        btnClose.setOnClickListener(v -> {
            stopLiveTimerTicker();
            cancelAlertAutoDismiss();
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

        // Allow dragging the floating popup smoothly anywhere on screen.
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
                if (overlayView != null && (isRinging || isCallActive)) {
                    updateCallOverlayTimeText();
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

    private void cancelAlertAutoDismiss() {
        if (alertAutoDismissRunnable != null) {
            mainHandler.removeCallbacks(alertAutoDismissRunnable);
            alertAutoDismissRunnable = null;
        }
    }

    private void updateCallOverlayTimeText() {
        if (tvOverlayTime == null) return;
        long elapsedSec = Math.max(0L, (System.currentTimeMillis() - phaseStartTimeMs) / 1000L);
        long minutes = elapsedSec / 60L;
        long seconds = elapsedSec % 60L;
        String duration = String.format(Locale.getDefault(), "%02d:%02d", minutes, seconds);
        String currentClock = clockFormat.format(new Date());
        String phaseLabel = isCallActive ? "On Call" : "Ringing";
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

    private ContactInfo lookupContactByNumber(String phoneNumber) {
        if (phoneNumber == null || phoneNumber.trim().isEmpty()) {
            return new ContactInfo("Unknown Caller", null, false);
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
                if (name != null && !name.trim().isEmpty()) {
                    return new ContactInfo(name, photo, true);
                }
            }
        } catch (Exception ignored) {
        }
        return new ContactInfo("Unknown Caller", null, false);
    }

    @Nullable
    private Bitmap lookupContactPhotoByName(String displayName) {
        if (displayName == null || displayName.trim().isEmpty()) return null;
        String[] projection = new String[]{ContactsContract.Contacts._ID};
        String selection = ContactsContract.Contacts.DISPLAY_NAME_PRIMARY + " = ?";
        String[] args = new String[]{displayName.trim()};

        try (Cursor cursor = getContentResolver().query(
                ContactsContract.Contacts.CONTENT_URI, projection, selection, args, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                long contactId = cursor.getLong(0);
                return loadContactPhoto(contactId);
            }
        } catch (Exception ignored) {
        }
        return null;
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
                    "Call, SMS & WhatsApp Announcer",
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
        if (historyDb != null) {
            historyDb.close();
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
        final boolean foundInContacts;

        ContactInfo(String name, @Nullable Bitmap photo, boolean foundInContacts) {
            this.name = name;
            this.photo = photo;
            this.foundInContacts = foundInContacts;
        }
    }
}
