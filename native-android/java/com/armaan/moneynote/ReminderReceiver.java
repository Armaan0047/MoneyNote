package com.armaan.moneynote;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;

public class ReminderReceiver extends BroadcastReceiver {

    public static final String CHANNEL_NIGHTLY = "moneynote_nightly_channel";
    public static final String CHANNEL_INTERVAL = "moneynote_interval_channel";

    @Override
    public void onReceive(Context context, Intent intent) {
        String type = intent != null ? intent.getStringExtra("reminder_type") : "interval";
        if (type == null) type = "interval";
        boolean isTest = intent != null && intent.getBooleanExtra("is_test", false);

        if (!isTest && !ReminderScheduler.areRemindersEnabled(context)) {
            return;
        }

        showAndroidNotification(context, type);

        if (!isTest && ReminderScheduler.areRemindersEnabled(context)) {
            if ("nightly".equals(type)) {
                ReminderScheduler.scheduleNightly(context);
            } else {
                ReminderScheduler.scheduleNextInterval(context);
            }
        }
    }

    public static void showAndroidNotification(Context context, String type) {
        ensureChannels(context);
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        SharedPreferences prefs = context.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE);
        String spent = prefs.getString("spent", "₹0");
        String remaining = prefs.getString("remaining", "₹0");

        boolean isNightly = "nightly".equals(type);
        String channelId = isNightly ? CHANNEL_NIGHTLY : CHANNEL_INTERVAL;

        String title = isNightly
            ? "MoneyNote · 10 PM Daily Hisab"
            : "MoneyNote · Quick Spend Reminder";

        String shortText = isNightly
            ? "Raat ke 10 baj gaye! Aaj ka hisab abhi add ya scan kar lo."
            : "Pichle 6 ghante me koi kharcha kiya ho toh abhi log kar lo.";

        String bigText = isNightly
            ? "Raat ke 10 baj gaye! Aaj ka poora hisab 30 sec me add ya paper photo se scan kar lo.\nSpent: " + spent + "  |  Left: " + remaining
            : "Koi chhota ya bada kharcha kiya ho toh abhi add kar lo.\nMonth Spent: " + spent + "  |  Left: " + remaining;

        PendingIntent openAppPi = buildActionIntent(context, null, 300);
        PendingIntent addPi = buildActionIntent(context, "add", 301);
        PendingIntent scanPi = buildActionIntent(context, "scan", 302);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_stat_moneynote)
            .setContentTitle(title)
            .setContentText(shortText)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(bigText).setBigContentTitle(title))
            .setColor(0xFF00A19B)
            .setAutoCancel(true)
            .setContentIntent(openAppPi)
            .setPriority(isNightly ? NotificationCompat.PRIORITY_HIGH : NotificationCompat.PRIORITY_DEFAULT)
            .addAction(0, "+ Add Expense", addPi)
            .addAction(0, "Scan Hisab", scanPi);

        int notifId = isNightly ? 1001 : 1002;
        nm.notify(notifId, builder.build());
    }

    private static PendingIntent buildActionIntent(Context context, String action, int reqCode) {
        Intent launch = new Intent(context, MainActivity.class);
        launch.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (action != null) {
            launch.putExtra("widget_action", action);
        }
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getActivity(context, reqCode, launch, flags);
    }

    private static void ensureChannels(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;

        NotificationChannel nightly = new NotificationChannel(
            CHANNEL_NIGHTLY,
            "10 PM Daily Hisab Card",
            NotificationManager.IMPORTANCE_HIGH
        );
        nightly.setDescription("Daily 10:00 PM reminder to log or scan today's expenses");
        nm.createNotificationChannel(nightly);

        NotificationChannel interval = new NotificationChannel(
            CHANNEL_INTERVAL,
            "6-Hour Spend Reminders",
            NotificationManager.IMPORTANCE_DEFAULT
        );
        interval.setDescription("Regular 6-hour expense tracking reminder");
        nm.createNotificationChannel(interval);
    }
}
