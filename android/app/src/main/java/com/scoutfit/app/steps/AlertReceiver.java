package com.scoutfit.app.steps;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class AlertReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (intent == null) return;
        int id = intent.getIntExtra("id", 5101);
        String title = intent.getStringExtra("title");
        String body = intent.getStringExtra("body");
        boolean sound = intent.getBooleanExtra("sound", true);
        if (title == null) title = "ScoutFit";
        if (body == null) body = "Zamanlayici tamamlandi.";
        Notifs.alert(ctx, id, title, body, sound);
    }
}