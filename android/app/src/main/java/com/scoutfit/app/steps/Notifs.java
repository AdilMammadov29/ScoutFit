package com.scoutfit.app.steps;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import com.scoutfit.app.R;

import java.text.NumberFormat;
import java.util.Locale;

/** Bildirim kanalları ve sade bildirim yardımcıları. */
public final class Notifs {
    public static final String CH_STEPS = "scoutfit_steps";
    public static final String CH_ALERTS = "scoutfit_alerts";
    public static final String CH_ALERTS_QUIET = "scoutfit_alerts_quiet";
    public static final int ONGOING_ID = 4201;
    public static final int GOAL_ID = 5201;

    private static final Locale TR = new Locale("tr", "TR");

    private Notifs() {}

    public static void ensureChannels(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;

        NotificationChannel steps = new NotificationChannel(CH_STEPS, "Adım takibi", NotificationManager.IMPORTANCE_LOW);
        steps.setDescription("Arka planda adım sayarken gösterilen sessiz özet");
        steps.setShowBadge(false);
        steps.setSound(null, null);
        steps.enableVibration(false);
        nm.createNotificationChannel(steps);

        NotificationChannel alerts = new NotificationChannel(CH_ALERTS, "Hatırlatmalar", NotificationManager.IMPORTANCE_HIGH);
        alerts.setDescription("Adım hedefi ve dinlenme sayacı");
        alerts.enableVibration(true);
        alerts.setVibrationPattern(new long[]{0, 180, 90, 180});
        nm.createNotificationChannel(alerts);

        NotificationChannel quiet = new NotificationChannel(CH_ALERTS_QUIET, "Sessiz hatırlatmalar", NotificationManager.IMPORTANCE_DEFAULT);
        quiet.setDescription("Ses ve titreşim kapalıyken");
        quiet.setSound(null, null);
        quiet.enableVibration(false);
        nm.createNotificationChannel(quiet);
    }

    static PendingIntent openApp(Context ctx) {
        Intent launch = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
        if (launch == null) launch = new Intent();
        launch.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(ctx, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    public static String format(long n) {
        return NumberFormat.getIntegerInstance(TR).format(n);
    }

    public static android.app.Notification ongoing(Context ctx, long steps) {
        ensureChannels(ctx);
        String title = format(steps) + " adım · " + format(StepStore.kcal(ctx, steps)) + " kcal";
        String text = "Hedef " + format(StepStore.goal(ctx)) + " adım";
        return new NotificationCompat.Builder(ctx, CH_STEPS)
                .setSmallIcon(android.R.drawable.ic_menu_directions)
                .setContentTitle(title)
                .setContentText(text)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setSilent(true)
                .setShowWhen(false)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setCategory(NotificationCompat.CATEGORY_STATUS)
                .setContentIntent(openApp(ctx))
                .build();
    }

    public static void alert(Context ctx, int id, String title, String body, boolean sound) {
        ensureChannels(ctx);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, sound ? CH_ALERTS : CH_ALERTS_QUIET)
                .setSmallIcon(android.R.drawable.ic_menu_directions)
                .setContentTitle(title)
                .setContentText(body)
                .setAutoCancel(true)
                .setTimeoutAfter(5 * 60 * 1000L)
                .setPriority(sound ? NotificationCompat.PRIORITY_HIGH : NotificationCompat.PRIORITY_DEFAULT)
                .setContentIntent(openApp(ctx));
        if (sound) {
            b.setDefaults(NotificationCompat.DEFAULT_SOUND | NotificationCompat.DEFAULT_VIBRATE);
        } else {
            b.setSilent(true);
        }
        try {
            NotificationManagerCompat.from(ctx).notify(id, b.build());
        } catch (SecurityException ignored) {
            // POST_NOTIFICATIONS izni yok
        }
    }

    public static void cancel(Context ctx, int id) {
        NotificationManagerCompat.from(ctx).cancel(id);
    }

    @SuppressWarnings("deprecation")
    public static void vibrate(Context ctx) {
        try {
            Vibrator v = (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator()) return;
            long[] pattern = new long[]{0, 180, 90, 180};
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                v.vibrate(VibrationEffect.createWaveform(pattern, -1));
            } else {
                v.vibrate(pattern, -1);
            }
        } catch (Exception ignored) {
            // titreşim desteklenmiyor
        }
    }
}
