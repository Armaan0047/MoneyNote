package com.armaan.moneynote;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.util.Calendar;

public final class ReminderScheduler {

    public static final String PREFS_NAME = "MoneyNotePrefs";
    public static final String KEY_REMINDERS_ENABLED = "remindersEnabled";
    public static final long SIX_HOURS_MS = 6L * 60L * 60L * 1000L;

    private static final int REQ_NIGHTLY = 2200;
    private static final int REQ_INTERVAL = 600;

    private ReminderScheduler() {}

    public static boolean areRemindersEnabled(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getBoolean(KEY_REMINDERS_ENABLED, true);
    }

    public static void setRemindersEnabled(Context context, boolean enabled) {
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(KEY_REMINDERS_ENABLED, enabled)
            .apply();

        if (enabled) {
            scheduleAll(context);
        } else {
            cancelAll(context);
        }
    }

    public static void scheduleAll(Context context) {
        scheduleNightly(context);
        scheduleNextInterval(context);
    }

    public static void scheduleNightly(Context context) {
        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, 22);
        cal.set(Calendar.MINUTE, 0);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);

        if (cal.getTimeInMillis() <= System.currentTimeMillis()) {
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }

        PendingIntent pi = buildPendingIntent(context, "nightly", REQ_NIGHTLY);
        scheduleWakeup(context, cal.getTimeInMillis(), pi);
    }

    public static void scheduleNextInterval(Context context) {
        long triggerAt = System.currentTimeMillis() + SIX_HOURS_MS;
        PendingIntent pi = buildPendingIntent(context, "interval", REQ_INTERVAL);
        scheduleWakeup(context, triggerAt, pi);
    }

    public static void cancelAll(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        am.cancel(buildPendingIntent(context, "nightly", REQ_NIGHTLY));
        am.cancel(buildPendingIntent(context, "interval", REQ_INTERVAL));
    }

    private static PendingIntent buildPendingIntent(Context context, String type, int requestCode) {
        Intent intent = new Intent(context, ReminderReceiver.class);
        intent.putExtra("reminder_type", type);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        return PendingIntent.getBroadcast(context, requestCode, intent, flags);
    }

    private static void scheduleWakeup(Context context, long triggerAtMillis, PendingIntent pi) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (am.canScheduleExactAlarms()) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
            }
        } catch (SecurityException ignored) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
            }
        }
    }
}
