package com.example.callannouncer;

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
        if (intent == null || intent.getAction() == null) {
            return;
        }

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

        if (!prefs.getBoolean("call_announcer_enabled", true)) {
            return;
        }

        if (TelephonyManager.ACTION_PHONE_STATE_CHANGED.equals(action)) {
            String state = intent.getStringExtra(TelephonyManager.EXTRA_STATE);

            if (TelephonyManager.EXTRA_STATE_RINGING.equals(state)) {
                // On Android 9+, PHONE_STATE fires twice; ignore the first duplicate broadcast without EXTRA_INCOMING_NUMBER.
                if (!intent.hasExtra(TelephonyManager.EXTRA_INCOMING_NUMBER)) {
                    return;
                }
                String incomingNumber = intent.getStringExtra(TelephonyManager.EXTRA_INCOMING_NUMBER);

                Intent ringingIntent = new Intent(context, AnnouncerService.class);
                ringingIntent.setAction(AnnouncerService.ACTION_RINGING);
                ringingIntent.putExtra(
                        AnnouncerService.EXTRA_PHONE_NUMBER,
                        incomingNumber != null ? incomingNumber : ""
                );
                startServiceCompat(context, ringingIntent);
            } else if (TelephonyManager.EXTRA_STATE_OFFHOOK.equals(state)) {
                // Call answered: stop voice and ringtone immediately, but keep the floating popup visible on screen.
                Intent answeredIntent = new Intent(context, AnnouncerService.class);
                answeredIntent.setAction(AnnouncerService.ACTION_CALL_ANSWERED);
                startServiceCompat(context, answeredIntent);
            } else if (TelephonyManager.EXTRA_STATE_IDLE.equals(state)) {
                // Call disconnected/cut: dismiss the floating popup and stop all active feedback.
                Intent endedIntent = new Intent(context, AnnouncerService.class);
                endedIntent.setAction(AnnouncerService.ACTION_CALL_ENDED);
                startServiceCompat(context, endedIntent);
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
}
