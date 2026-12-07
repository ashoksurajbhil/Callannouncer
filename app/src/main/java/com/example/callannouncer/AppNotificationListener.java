package com.example.callannouncer;

import android.app.Notification;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import androidx.core.content.ContextCompat;

import java.util.Locale;

public class AppNotificationListener extends NotificationListenerService {

    private static final String PKG_WHATSAPP = "com.whatsapp";
    private static final String PKG_WHATSAPP_BUSINESS = "com.whatsapp.w4b";
    private static final long DEDUP_WINDOW_MS = 3000L;

    private String lastSignature = "";
    private long lastPostTimeMs = 0L;

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null || sbn.getNotification() == null) {
            return;
        }

        String pkg = sbn.getPackageName();
        if (!PKG_WHATSAPP.equals(pkg) && !PKG_WHATSAPP_BUSINESS.equals(pkg)) {
            return;
        }

        Notification notification = sbn.getNotification();
        int flags = notification.flags;

        // Ignore ongoing call/background notifications and group summary headers
        if ((flags & Notification.FLAG_ONGOING_EVENT) != 0
                || (flags & Notification.FLAG_GROUP_SUMMARY) != 0) {
            return;
        }

        SharedPreferences prefs = getSharedPreferences("CallAnnouncerPrefs", MODE_PRIVATE);
        if (!prefs.getBoolean("service_enabled", false)
                || !prefs.getBoolean("whatsapp_enabled", true)) {
            return;
        }

        Bundle extras = notification.extras;
        if (extras == null) {
            return;
        }

        CharSequence titleSeq = extras.getCharSequence(Notification.EXTRA_TITLE);
        CharSequence bigTextSeq = extras.getCharSequence(Notification.EXTRA_BIG_TEXT);
        CharSequence textSeq = extras.getCharSequence(Notification.EXTRA_TEXT);

        String sender = titleSeq != null ? titleSeq.toString().trim() : "";
        String message = bigTextSeq != null && bigTextSeq.length() > 0
                ? bigTextSeq.toString().trim()
                : (textSeq != null ? textSeq.toString().trim() : "");

        if (sender.isEmpty() || message.isEmpty()) {
            return;
        }

        if (isSystemNoiseNotification(sender, message)) {
            return;
        }

        // Deduplicate rapid duplicate notifications posted by WhatsApp for the same message
        long now = System.currentTimeMillis();
        String signature = pkg + "|" + sender + "|" + message;
        if (signature.equals(lastSignature) && (now - lastPostTimeMs) < DEDUP_WINDOW_MS) {
            return;
        }
        lastSignature = signature;
        lastPostTimeMs = now;

        Intent waIntent = new Intent(this, AnnouncerService.class);
        waIntent.setAction(AnnouncerService.ACTION_WHATSAPP_RECEIVED);
        waIntent.putExtra(AnnouncerService.EXTRA_WA_SENDER, sender);
        waIntent.putExtra(AnnouncerService.EXTRA_WA_BODY, message);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            ContextCompat.startForegroundService(this, waIntent);
        } else {
            startService(waIntent);
        }
    }

    private boolean isSystemNoiseNotification(String sender, String message) {
        String lowerSender = sender.toLowerCase(Locale.ROOT);
        String lowerMsg = message.toLowerCase(Locale.ROOT);

        if ("whatsapp".equals(lowerSender) || "whatsapp business".equals(lowerSender)) {
            if (lowerMsg.contains("new messages")
                    || lowerMsg.contains("checking for")
                    || lowerMsg.contains("backup")
                    || lowerMsg.contains("whatsapp web")) {
                return true;
            }
        }

        return lowerMsg.contains("checking for new messages")
                || lowerMsg.contains("incoming voice call")
                || lowerMsg.contains("incoming video call")
                || lowerMsg.contains("ongoing voice call")
                || lowerMsg.contains("ongoing video call")
                || lowerMsg.contains("ringing");
    }
}
