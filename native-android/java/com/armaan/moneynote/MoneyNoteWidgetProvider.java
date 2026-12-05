package com.armaan.moneynote;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

public class MoneyNoteWidgetProvider extends AppWidgetProvider {

    public static final String KEY_WIDGET_VISIBLE = "widgetVisible";

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateSingleWidget(context, appWidgetManager, appWidgetId);
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager appWidgetManager, int appWidgetId, Bundle newOptions) {
        super.onAppWidgetOptionsChanged(context, appWidgetManager, appWidgetId, newOptions);
        updateSingleWidget(context, appWidgetManager, appWidgetId);
    }

    public static void updateAllWidgets(Context context) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(context);
        if (mgr == null) return;
        int[] ids = mgr.getAppWidgetIds(new ComponentName(context, MoneyNoteWidgetProvider.class));
        if (ids != null && ids.length > 0) {
            for (int id : ids) {
                updateSingleWidget(context, mgr, id);
            }
        }
    }

    private static void updateSingleWidget(Context context, AppWidgetManager mgr, int appWidgetId) {
        SharedPreferences prefs = context.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE);
        boolean visible = prefs.getBoolean(KEY_WIDGET_VISIBLE, true);

        String budget = prefs.getString("budget", "₹0");
        String spent = prefs.getString("spent", "₹0");
        String remaining = prefs.getString("remaining", "₹0");
        int pct = prefs.getInt("pct", 0);
        int count = prefs.getInt("count", 0);

        Bundle options = mgr.getAppWidgetOptions(appWidgetId);
        int minWidth = options != null ? options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 200) : 200;
        boolean compact = minWidth < 170;

        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.moneynote_widget);

        if (visible) {
            views.setTextViewText(R.id.widget_remaining, remaining);
            views.setTextViewText(R.id.widget_sub, "Spent " + spent + " / " + budget + " (" + pct + "%)");
            views.setProgressBar(R.id.widget_progress, 100, Math.max(0, Math.min(100, pct)), false);
            views.setViewVisibility(R.id.widget_progress, View.VISIBLE);
            views.setTextViewText(R.id.widget_count, count + (count == 1 ? " entry" : " entries"));
        } else {
            views.setTextViewText(R.id.widget_remaining, "Hidden");
            views.setTextViewText(R.id.widget_sub, "Tap to view or enable in MoneyNote");
            views.setViewVisibility(R.id.widget_progress, View.GONE);
            views.setTextViewText(R.id.widget_count, "Privacy mode");
        }

        views.setViewVisibility(R.id.widget_btn_scan, compact ? View.GONE : View.VISIBLE);

        // Tap body -> open app
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent openPi = PendingIntent.getActivity(
            context,
            100 + appWidgetId,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_root, openPi);

        // Tap + Add -> open Add Expense directly
        Intent addIntent = new Intent(context, MainActivity.class);
        addIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        addIntent.putExtra("widget_action", "add");
        PendingIntent addPi = PendingIntent.getActivity(
            context,
            200 + appWidgetId,
            addIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_btn_add, addPi);

        // Tap Scan -> open Paper Hisab scanner directly
        Intent scanIntent = new Intent(context, MainActivity.class);
        scanIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        scanIntent.putExtra("widget_action", "scan");
        PendingIntent scanPi = PendingIntent.getActivity(
            context,
            300 + appWidgetId,
            scanIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_btn_scan, scanPi);

        mgr.updateAppWidget(appWidgetId, views);
    }
}
