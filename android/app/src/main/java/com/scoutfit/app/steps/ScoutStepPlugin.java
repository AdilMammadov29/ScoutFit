package com.scoutfit.app.steps;

import android.Manifest;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorManager;
import android.os.Build;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

@CapacitorPlugin(name = "ScoutStep")
public class ScoutStepPlugin extends Plugin {
    private static final int REQ_CODE = 2401;

    @Override
    public void load() {
        super.load();
        StepCounterService.listener = (date, steps) -> {
            JSObject data = new JSObject();
            data.put("date", date);
            data.put("steps", steps);
            notifyListeners("steps", data);
        };
    }

    @Override
    protected void handleOnDestroy() {
        StepCounterService.listener = null;
        super.handleOnDestroy();
    }

    private JSObject buildTodayPayload(Context ctx) {
        JSObject res = new JSObject();
        res.put("date", StepStore.day(ctx));
        res.put("steps", StepStore.currentSteps(ctx));
        res.put("running", StepCounterService.running);

        JSArray history = new JSArray();
        JSONObject h = StepStore.history(ctx);
        Iterator<String> it = h.keys();
        while (it.hasNext()) {
            String k = it.next();
            JSObject item = new JSObject();
            item.put("date", k);
            item.put("steps", h.optLong(k, 0));
            history.put(item);
        }
        res.put("history", history);
        return res;
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        SensorManager sm = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        boolean ok = sm != null && sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) != null;
        JSObject res = new JSObject();
        res.put("stepCounter", ok);
        call.resolve(res);
    }

    @PluginMethod
    public void ensurePermissions(PluginCall call) {
        Context ctx = getContext();
        boolean askAct = Boolean.TRUE.equals(call.getBoolean("activity", false));
        boolean askNotif = Boolean.TRUE.equals(call.getBoolean("notifications", false));

        boolean actOk = Build.VERSION.SDK_INT < Build.VERSION_CODES.Q
                || ContextCompat.checkSelfPermission(ctx, Manifest.permission.ACTIVITY_RECOGNITION) == PackageManager.PERMISSION_GRANTED;
        boolean notifOk = Build.VERSION.SDK_INT < 33
                || ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;

        List<String> req = new ArrayList<>();
        if (askAct && !actOk && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            req.add(Manifest.permission.ACTIVITY_RECOGNITION);
        }
        if (askNotif && !notifOk && Build.VERSION.SDK_INT >= 33) {
            req.add(Manifest.permission.POST_NOTIFICATIONS);
        }
        if (!req.isEmpty() && getActivity() != null) {
            ActivityCompat.requestPermissions(getActivity(), req.toArray(new String[0]), REQ_CODE);
        }

        JSObject res = new JSObject();
        res.put("activity", actOk);
        res.put("notifications", notifOk);
        call.resolve(res);
    }

    @PluginMethod
    public void start(PluginCall call) {
        Context ctx = getContext();
        int goal = call.getInt("goal", 10000);
        double weight = call.getDouble("weightKg", 75.0);
        boolean notify = Boolean.TRUE.equals(call.getBoolean("notify", false));
        boolean sound = Boolean.TRUE.equals(call.getBoolean("sound", true));
        long initialToday = call.getInt("initialToday", 0);

        StepStore.saveConfig(ctx, goal, (float) weight, notify, sound);
        StepStore.setEnabled(ctx, true);
        StepStore.seed(ctx, initialToday, !StepCounterService.running);
        StepCounterService.start(ctx);
        StepCounterService.refresh(ctx);
        call.resolve(buildTodayPayload(ctx));
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Context ctx = getContext();
        StepStore.setEnabled(ctx, false);
        StepCounterService.stop(ctx);
        call.resolve();
    }

    @PluginMethod
    public void configure(PluginCall call) {
        Context ctx = getContext();
        int goal = call.getInt("goal", StepStore.goal(ctx));
        double weight = call.getDouble("weightKg", (double) StepStore.weight(ctx));
        boolean notify = Boolean.TRUE.equals(call.getBoolean("notify", StepStore.notifyOn(ctx)));
        boolean sound = Boolean.TRUE.equals(call.getBoolean("sound", StepStore.soundOn(ctx)));
        StepStore.saveConfig(ctx, goal, (float) weight, notify, sound);
        StepCounterService.refresh(ctx);
        call.resolve();
    }

    @PluginMethod
    public void getToday(PluginCall call) {
        call.resolve(buildTodayPayload(getContext()));
    }

    @PluginMethod
    public void notify(PluginCall call) {
        int id = call.getInt("id", 5000);
        String title = call.getString("title", "ScoutFit");
        String body = call.getString("body", "");
        boolean sound = Boolean.TRUE.equals(call.getBoolean("sound", true));
        Notifs.alert(getContext(), id, title, body, sound);
        call.resolve();
    }

    @PluginMethod
    public void schedule(PluginCall call) {
        Context ctx = getContext();
        int id = call.getInt("id", 5101);
        long at = call.getLong("at", System.currentTimeMillis() + 1000L);
        String title = call.getString("title", "Dinlenme bitti");
        String body = call.getString("body", "Siradaki sete gecebilirsin.");
        boolean sound = Boolean.TRUE.equals(call.getBoolean("sound", true));

        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            Intent i = new Intent(ctx, AlertReceiver.class);
            i.putExtra("id", id);
            i.putExtra("title", title);
            i.putExtra("body", body);
            i.putExtra("sound", sound);
            PendingIntent pi = PendingIntent.getBroadcast(
                    ctx, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, at, pi);
                }
            } catch (Exception ignored) {
                // alarm planlanamadi
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        Context ctx = getContext();
        int id = call.getInt("id", 5101);
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            Intent i = new Intent(ctx, AlertReceiver.class);
            PendingIntent pi = PendingIntent.getBroadcast(
                    ctx, id, i, PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
            if (pi != null) am.cancel(pi);
        }
        Notifs.cancel(ctx, id);
        call.resolve();
    }
}