package com.scoutfit.app.steps;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;

import androidx.core.content.ContextCompat;

import java.util.Calendar;

/**
 * Uygulama kapalıyken de adım sayan foreground service.
 * Donanım TYPE_STEP_COUNTER sensörünü dinler, sessiz bir özet bildirimi gösterir.
 */
public class StepCounterService extends Service implements SensorEventListener {
    public static final String ACTION_REFRESH = "com.scoutfit.app.steps.REFRESH";

    public interface Listener {
        void onSteps(String date, long steps);
    }

    public static volatile boolean running = false;
    public static volatile Listener listener;

    private SensorManager sensorManager;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable midnight = new Runnable() {
        @Override
        public void run() {
            if (StepStore.rollIfNeeded(StepCounterService.this)) {
                publish(StepStore.currentSteps(StepCounterService.this));
            }
            scheduleMidnight();
        }
    };

    public static void start(Context ctx) {
        Intent i = new Intent(ctx, StepCounterService.class);
        try {
            ContextCompat.startForegroundService(ctx, i);
        } catch (Exception ignored) {
            // Arka plandan başlatma kısıtlaması (Android 12+): uygulama açılınca tekrar denenir
        }
    }

    public static void refresh(Context ctx) {
        if (!running) return;
        Intent i = new Intent(ctx, StepCounterService.class);
        i.setAction(ACTION_REFRESH);
        try {
            ctx.startService(i);
        } catch (Exception ignored) {
            // servis kapalı
        }
    }

    public static void stop(Context ctx) {
        ctx.stopService(new Intent(ctx, StepCounterService.class));
    }

    @Override
    public void onCreate() {
        super.onCreate();
        Notifs.ensureChannels(this);
        Notification n = Notifs.ongoing(this, StepStore.currentSteps(this));
        try {
            if (Build.VERSION.SDK_INT >= 34) {
                startForeground(Notifs.ONGOING_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH);
            } else {
                startForeground(Notifs.ONGOING_ID, n);
            }
        } catch (Exception e) {
            // İzin yok veya başlatma kısıtı: servisi kapat
            stopSelf();
            return;
        }

        sensorManager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        Sensor counter = sensorManager != null ? sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) : null;
        if (counter == null) {
            stopSelf();
            return;
        }
        // 5 sn'ye kadar toplu teslim: pil dostu
        sensorManager.registerListener(this, counter, SensorManager.SENSOR_DELAY_NORMAL, 5_000_000);
        running = true;
        scheduleMidnight();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_REFRESH.equals(intent.getAction())) {
            updateOngoing(StepStore.currentSteps(this));
        }
        return START_STICKY;
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event == null || event.values == null || event.values.length == 0) return;
        long steps = StepStore.onRaw(this, (long) event.values[0]);
        publish(steps);

        if (steps >= StepStore.goal(this) && StepStore.markGoalIfFirst(this)) {
            if (StepStore.notifyOn(this)) {
                Notifs.alert(this, Notifs.GOAL_ID, "Adım hedefi tamam",
                        "Bugün " + Notifs.format(StepStore.goal(this)) + " adıma ulaştın.", StepStore.soundOn(this));
            } else if (StepStore.soundOn(this)) {
                Notifs.vibrate(this);
            }
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        // kullanılmıyor
    }

    private void publish(long steps) {
        updateOngoing(steps);
        Listener l = listener;
        if (l != null) {
            try {
                l.onSteps(StepStore.day(this), steps);
            } catch (Exception ignored) {
                // köprü kapalı olabilir
            }
        }
    }

    private void updateOngoing(long steps) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        try {
            nm.notify(Notifs.ONGOING_ID, Notifs.ongoing(this, steps));
        } catch (SecurityException ignored) {
            // bildirim izni yok
        }
    }

    private void scheduleMidnight() {
        handler.removeCallbacks(midnight);
        Calendar c = Calendar.getInstance();
        c.add(Calendar.DAY_OF_YEAR, 1);
        c.set(Calendar.HOUR_OF_DAY, 0);
        c.set(Calendar.MINUTE, 0);
        c.set(Calendar.SECOND, 2);
        c.set(Calendar.MILLISECOND, 0);
        long delay = Math.max(1000L, c.getTimeInMillis() - System.currentTimeMillis());
        // Cihaz uykudaysa gecikebilir; bir sonraki sensör olayında gün yine kontrol edilir.
        handler.postDelayed(midnight, Math.min(delay, 15 * 60 * 1000L));
    }

    @Override
    public void onDestroy() {
        running = false;
        handler.removeCallbacks(midnight);
        if (sensorManager != null) {
            try {
                sensorManager.unregisterListener(this);
            } catch (Exception ignored) {
                // zaten kayıtsız
            }
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
