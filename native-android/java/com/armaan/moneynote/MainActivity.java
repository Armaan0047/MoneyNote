package com.armaan.moneynote;

import android.content.Intent;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MoneyNotePlugin.class);
        super.onCreate(savedInstanceState);
        handleLaunchIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleLaunchIntent(intent);
    }

    private void handleLaunchIntent(Intent intent) {
        if (intent == null) return;
        String action = intent.getStringExtra("widget_action");
        if (action == null || action.isEmpty()) return;

        if (!"add".equals(action) && !"scan".equals(action) && !"summary".equals(action)) {
            return;
        }

        MoneyNotePlugin.pendingLaunchAction = action;
        if (getBridge() != null && getBridge().getWebView() != null) {
            final String safeAction = action;
            getBridge().getWebView().post(() ->
                getBridge().eval(
                    "window.__moneyNoteHandleAction && window.__moneyNoteHandleAction('" + safeAction + "');",
                    null
                )
            );
        }
    }
}
