package com.example.callannouncer;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.provider.Telephony;
import android.telephony.SmsMessage;

import androidx.core.content.ContextCompat;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class SmsReceiver extends BroadcastReceiver {

    private static final Pattern BANK_KEYWORD_PATTERN = Pattern.compile(
            "\\b(credited|debited|received|paid|sent|upi|rs\\.?|inr|a/c|acct|account|imps|neft|rtgs|phonepe|gpay|google\\s*pay|paytm|bhim|bank|wallet|txn|transaction)\\b|₹",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern AMOUNT_CURRENCY_PATTERN = Pattern.compile(
            "(?:rs\\.?|inr|₹)\\s*([0-9,]+(?:\\.[0-9]{1,2})?)",
            Pattern.CASE_INSENSITIVE
    );

    private static final Pattern AMOUNT_ACTION_PATTERN = Pattern.compile(
            "([0-9,]+(?:\\.[0-9]{1,2})?)\\s*(?:rs\\.?|inr|rupees)?\\s*(?:has\\s+been\\s+|is\\s+)?(?:credited|debited|received|paid)",
            Pattern.CASE_INSENSITIVE
    );

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(intent.getAction())) {
            return;
        }

        SharedPreferences prefs = context.getSharedPreferences("CallAnnouncerPrefs", Context.MODE_PRIVATE);
        if (!prefs.getBoolean("service_enabled", false)) {
            return;
        }

        SmsMessage[] messages = Telephony.Sms.Intents.getMessagesFromIntent(intent);
        if (messages == null || messages.length == 0) {
            return;
        }

        String sender = "";
        StringBuilder bodyBuilder = new StringBuilder();
        for (SmsMessage sms : messages) {
            if (sms == null) continue;
            if (sender.isEmpty()) {
                String addr = sms.getDisplayOriginatingAddress();
                if (addr == null || addr.trim().isEmpty()) {
                    addr = sms.getOriginatingAddress();
                }
                if (addr != null) {
                    sender = addr.trim();
                }
            }
            String part = sms.getDisplayMessageBody();
            if (part == null) {
                part = sms.getMessageBody();
            }
            if (part != null) {
                bodyBuilder.append(part);
            }
        }

        String messageBody = bodyBuilder.toString().trim();
        if (sender.isEmpty() && messageBody.isEmpty()) {
            return;
        }

        boolean isBankOrUpi = isBankPaymentSms(sender, messageBody);
        if (isBankOrUpi) {
            if (!prefs.getBoolean("bank_sms_enabled", true)) {
                return;
            }
            String amount = extractAmount(messageBody);
            String paymentType = detectPaymentDirection(messageBody);

            Intent bankIntent = new Intent(context, AnnouncerService.class);
            bankIntent.setAction(AnnouncerService.ACTION_BANK_SMS_RECEIVED);
            bankIntent.putExtra(AnnouncerService.EXTRA_SMS_SENDER, sender);
            bankIntent.putExtra(AnnouncerService.EXTRA_SMS_BODY, messageBody);
            bankIntent.putExtra(AnnouncerService.EXTRA_PAYMENT_AMOUNT, amount);
            bankIntent.putExtra(AnnouncerService.EXTRA_PAYMENT_TYPE, paymentType);
            startServiceCompat(context, bankIntent);
        } else {
            if (!prefs.getBoolean("normal_sms_enabled", true)) {
                return;
            }
            Intent smsIntent = new Intent(context, AnnouncerService.class);
            smsIntent.setAction(AnnouncerService.ACTION_NORMAL_SMS_RECEIVED);
            smsIntent.putExtra(AnnouncerService.EXTRA_SMS_SENDER, sender);
            smsIntent.putExtra(AnnouncerService.EXTRA_SMS_BODY, messageBody);
            startServiceCompat(context, smsIntent);
        }
    }

    private boolean isBankPaymentSms(String sender, String body) {
        String combined = (sender + " " + body).toLowerCase(Locale.ROOT);
        // Ignore pure OTP messages unless they also mention an actual debit/credit amount
        boolean hasAmount = !extractAmount(body).isEmpty();
        boolean hasKeyword = BANK_KEYWORD_PATTERN.matcher(combined).find();
        boolean hasTransactionVerb = combined.contains("credited")
                || combined.contains("debited")
                || combined.contains("received")
                || combined.contains("paid")
                || combined.contains("sent")
                || combined.contains("upi")
                || combined.contains("imps")
                || combined.contains("neft");
        return hasKeyword && (hasAmount || hasTransactionVerb);
    }

    private String extractAmount(String body) {
        if (body == null) return "";
        Matcher m1 = AMOUNT_CURRENCY_PATTERN.matcher(body);
        if (m1.find() && m1.group(1) != null) {
            return m1.group(1).replace(",", "");
        }
        Matcher m2 = AMOUNT_ACTION_PATTERN.matcher(body);
        if (m2.find() && m2.group(1) != null) {
            return m2.group(1).replace(",", "");
        }
        return "";
    }

    private String detectPaymentDirection(String body) {
        String lower = body != null ? body.toLowerCase(Locale.ROOT) : "";
        if (lower.contains("credited") || lower.contains("received") || lower.contains("deposited")) {
            return "credited";
        }
        if (lower.contains("debited") || lower.contains("paid") || lower.contains("sent") || lower.contains("spent") || lower.contains("withdrawn")) {
            return "debited";
        }
        return "alert";
    }

    private void startServiceCompat(Context context, Intent intent) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            ContextCompat.startForegroundService(context, intent);
        } else {
            context.startService(intent);
        }
    }
}
