package com.armaan.moneynote;

import android.Manifest;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "MoneyNoteNative",
    permissions = {
        @Permission(
            alias = "notifications",
            strings = { Manifest.permission.POST_NOTIFICATIONS }
        )
    }
)
public class MoneyNotePlugin extends Plugin {

    public static volatile String pendingLaunchAction = null;

    @Override
    public void load() {
        super.load();
        if (ReminderScheduler.areRemindersEnabled(getContext())) {
            ReminderScheduler.scheduleAll(getContext());
        }
    }

    @PluginMethod
    public void getCapabilities(PluginCall call) {
        Context ctx = getContext();
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        boolean canPin = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && mgr != null && mgr.isRequestPinAppWidgetSupported();
        int[] ids = mgr != null ? mgr.getAppWidgetIds(new ComponentName(ctx, MoneyNoteWidgetProvider.class)) : new int[0];

        SharedPreferences prefs = ctx.getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE);
        boolean widgetVisible = prefs.getBoolean(MoneyNoteWidgetProvider.KEY_WIDGET_VISIBLE, true);
        boolean remindersEnabled = ReminderScheduler.areRemindersEnabled(ctx);
        boolean notifGranted = hasNotificationPermission(ctx);

        JSObject ret = new JSObject();
        ret.put("isNativeAndroid", true);
        ret.put("canPinWidget", canPin);
        ret.put("activeWidgetCount", ids != null ? ids.length : 0);
        ret.put("widgetVisible", widgetVisible);
        ret.put("remindersEnabled", remindersEnabled);
        ret.put("notificationsGranted", notifGranted);
        call.resolve(ret);
    }

    @PluginMethod
    public void syncWidgetData(PluginCall call) {
        String budget = call.getString("budget", "₹0");
        String spent = call.getString("spent", "₹0");
        String remaining = call.getString("remaining", "₹0");
        int pct = call.getInt("pct", 0);
        int count = call.getInt("count", 0);

        getContext().getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString("budget", budget)
            .putString("spent", spent)
            .putString("remaining", remaining)
            .putInt("pct", pct)
            .putInt("count", count)
            .apply();

        MoneyNoteWidgetProvider.updateAllWidgets(getContext());
        call.resolve();
    }

    @PluginMethod
    public void setWidgetVisibility(PluginCall call) {
        boolean visible = Boolean.TRUE.equals(call.getBoolean("visible", true));
        getContext().getSharedPreferences(ReminderScheduler.PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putBoolean(MoneyNoteWidgetProvider.KEY_WIDGET_VISIBLE, visible)
            .apply();
        MoneyNoteWidgetProvider.updateAllWidgets(getContext());

        JSObject ret = new JSObject();
        ret.put("visible", visible);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestPinWidget(PluginCall call) {
        Context ctx = getContext();
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && mgr != null && mgr.isRequestPinAppWidgetSupported()) {
            ComponentName provider = new ComponentName(ctx, MoneyNoteWidgetProvider.class);
            Intent pinnedCallback = new Intent(ctx, MoneyNoteWidgetProvider.class);
            pinnedCallback.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
            PendingIntent successCallback = PendingIntent.getBroadcast(
                ctx,
                404,
                pinnedCallback,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            boolean requested = mgr.requestPinAppWidget(provider, null, successCallback);
            JSObject ret = new JSObject();
            ret.put("requested", requested);
            call.resolve(ret);
            return;
        }

        JSObject ret = new JSObject();
        ret.put("requested", false);
        ret.put("reason", "Launcher does not support direct pin. Long-press Home Screen -> Widgets -> MoneyNote.");
        call.resolve(ret);
    }

    @PluginMethod
    public void setReminders(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", true));
        Context ctx = getContext();

        if (enabled && !hasNotificationPermission(ctx) && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            requestPermissionForAlias("notifications", call, "notifPermCallback");
            return;
        }

        ReminderScheduler.setRemindersEnabled(ctx, enabled);
        JSObject ret = new JSObject();
        ret.put("enabled", enabled);
        ret.put("notificationsGranted", hasNotificationPermission(ctx));
        call.resolve(ret);
    }

    @PermissionCallback
    private void notifPermCallback(PluginCall call) {
        boolean granted = getPermissionState("notifications") == PermissionState.GRANTED;
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", true));
        ReminderScheduler.setRemindersEnabled(getContext(), enabled);

        JSObject ret = new JSObject();
        ret.put("enabled", enabled);
        ret.put("notificationsGranted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void testNotification(PluginCall call) {
        String type = call.getString("type", "nightly");
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !hasNotificationPermission(ctx)) {
            requestPermissionForAlias("notifications", call, "testNotifPermCallback");
            return;
        }
        ReminderReceiver.showAndroidNotification(ctx, type);
        call.resolve();
    }

    @PermissionCallback
    private void testNotifPermCallback(PluginCall call) {
        if (getPermissionState("notifications") == PermissionState.GRANTED) {
            String type = call.getString("type", "nightly");
            ReminderReceiver.showAndroidNotification(getContext(), type);
        }
        call.resolve();
    }

    @PluginMethod
    public void consumePendingAction(PluginCall call) {
        String action = pendingLaunchAction;
        pendingLaunchAction = null;
        JSObject ret = new JSObject();
        ret.put("action", action);
        call.resolve(ret);
    }

    private static boolean hasNotificationPermission(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            return true;
        }
        return ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
    }
}
