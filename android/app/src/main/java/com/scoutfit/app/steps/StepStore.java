package com.scoutfit.app.steps;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;

/**
 * Günlük adım durumunu SharedPreferences'ta tutar.
 * TYPE_STEP_COUNTER açılıştan beri toplam adım verir; günün başlangıç değeri (base)
 * ile farkı alınarak bugünkü adım bulunur. Gece yarısı önceki gün geçmişe yazılır.
 */
public final class StepStore {
    private static final String PREFS = "scoutfit_steps";
    private static final int MAX_GECMIS = 60;

    private StepStore() {}

    public static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public static String today() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Calendar.getInstance().getTime());
    }

    private static String yesterday() {
        Calendar c = Calendar.getInstance();
        c.add(Calendar.DAY_OF_YEAR, -1);
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(c.getTime());
    }

    // ---- Ayarlar ----
    public static boolean isEnabled(Context ctx) { return prefs(ctx).getBoolean("enabled", false); }
    public static int goal(Context ctx) { return prefs(ctx).getInt("goal", 10000); }
    public static float weight(Context ctx) { return prefs(ctx).getFloat("weight", 75f); }
    public static boolean notifyOn(Context ctx) { return prefs(ctx).getBoolean("notify", false); }
    public static boolean soundOn(Context ctx) { return prefs(ctx).getBoolean("sound", true); }

    public static void saveConfig(Context ctx, int goal, float weight, boolean notify, boolean sound) {
        prefs(ctx).edit()
                .putInt("goal", goal > 0 ? goal : 10000)
                .putFloat("weight", weight > 0 ? weight : 75f)
                .putBoolean("notify", notify)
                .putBoolean("sound", sound)
                .apply();
    }

    public static void setEnabled(Context ctx, boolean enabled) {
        prefs(ctx).edit().putBoolean("enabled", enabled).apply();
    }

    public static int kcal(Context ctx, long steps) {
        if (steps <= 0) return 0;
        return Math.round(steps * 0.00057f * weight(ctx));
    }

    // ---- Adım hesabı ----
    public static synchronized long currentSteps(Context ctx) {
        SharedPreferences p = prefs(ctx);
        rollIfNeeded(ctx);
        long carried = p.getLong("carried", 0);
        long base = p.getLong("base", -1);
        long lastRaw = p.getLong("lastRaw", -1);
        if (base < 0 || lastRaw < 0) return carried;
        return carried + Math.max(0, lastRaw - base);
    }

    /**
     * Servis (yeniden) başlarken çağrılır. resync=true ise mevcut sayaç farkı yok sayılır,
     * bugünkü değer uygulamadaki değerle (veya kayıtlı değerle, hangisi büyükse) devam eder.
     */
    public static synchronized void seed(Context ctx, long initialToday, boolean resync) {
        SharedPreferences p = prefs(ctx);
        String today = today();
        String day = p.getString("day", null);
        if (day == null || !day.equals(today)) {
            rollIfNeeded(ctx);
            day = p.getString("day", null);
        }
        if (day == null) {
            p.edit().putString("day", today).putLong("carried", Math.max(0, initialToday))
                    .putLong("base", -1).putLong("lastRaw", -1).apply();
            return;
        }
        long current = currentSteps(ctx);
        long hedef = Math.max(current, Math.max(0, initialToday));
        if (resync) {
            // Bir sonraki sensör değerinde base yeniden belirlenir
            p.edit().putLong("carried", hedef).putLong("base", -1).putLong("lastRaw", -1).apply();
        } else if (hedef > current) {
            p.edit().putLong("carried", p.getLong("carried", 0) + (hedef - current)).apply();
        }
    }

    /** Gün değiştiyse önceki günü geçmişe yazar ve bugünü 0'dan başlatır. */
    public static synchronized boolean rollIfNeeded(Context ctx) {
        SharedPreferences p = prefs(ctx);
        String today = today();
        String day = p.getString("day", null);
        if (day == null || day.equals(today)) return false;

        long carried = p.getLong("carried", 0);
        long base = p.getLong("base", -1);
        long lastRaw = p.getLong("lastRaw", -1);
        long prevSteps = (base < 0 || lastRaw < 0) ? carried : carried + Math.max(0, lastRaw - base);
        putHistory(p, day, prevSteps);

        // Yeni gün: dünden devam ediyorsa son ham değer bugünün başlangıcı olur,
        // aksi halde bir sonraki sensör değeri başlangıç kabul edilir.
        long yeniBase = (lastRaw >= 0 && day.equals(yesterday())) ? lastRaw : -1;
        p.edit().putString("day", today).putLong("carried", 0)
                .putLong("base", yeniBase)
                .putLong("lastRaw", yeniBase)
                .apply();
        return true;
    }

    /** Sensörden gelen ham değeri işler, bugünkü adımı döner. */
    public static synchronized long onRaw(Context ctx, long raw) {
        if (raw < 0) return currentSteps(ctx);
        SharedPreferences p = prefs(ctx);
        String today = today();
        String day = p.getString("day", null);

        if (day == null) {
            p.edit().putString("day", today).putLong("carried", 0)
                    .putLong("base", raw).putLong("lastRaw", raw).apply();
            return 0;
        }

        if (!day.equals(today)) {
            long carried = p.getLong("carried", 0);
            long base = p.getLong("base", -1);
            long lastRaw = p.getLong("lastRaw", -1);
            long prevSteps = (base < 0 || lastRaw < 0) ? carried : carried + Math.max(0, lastRaw - base);
            putHistory(p, day, prevSteps);
            long yeniBase;
            if (lastRaw < 0 || raw < lastRaw) yeniBase = (lastRaw < 0) ? raw : 0; // ilk okuma / telefon yeniden başladı
            else if (day.equals(yesterday())) yeniBase = lastRaw;
            else yeniBase = raw; // uzun süre okunmadı, eski adımları bugüne yazma
            p.edit().putString("day", today).putLong("carried", 0)
                    .putLong("base", yeniBase).putLong("lastRaw", raw).apply();
        } else {
            long base = p.getLong("base", -1);
            long lastRaw = p.getLong("lastRaw", -1);
            long carried = p.getLong("carried", 0);
            SharedPreferences.Editor e = p.edit();
            if (base < 0 || lastRaw < 0) {
                e.putLong("base", raw);
            } else if (raw < lastRaw) {
                // Aynı gün telefon yeniden başladı: o ana kadarki adımları taşı
                e.putLong("carried", carried + Math.max(0, lastRaw - base)).putLong("base", 0);
            }
            e.putLong("lastRaw", raw).apply();
        }
        return currentSteps(ctx);
    }

    /** Hedef bildirimi bugün daha önce gönderildi mi? Gönderilmediyse işaretler. */
    public static synchronized boolean markGoalIfFirst(Context ctx) {
        SharedPreferences p = prefs(ctx);
        String today = today();
        if (today.equals(p.getString("goalDay", null))) return false;
        p.edit().putString("goalDay", today).apply();
        return true;
    }

    private static void putHistory(SharedPreferences p, String day, long steps) {
        try {
            JSONObject h = new JSONObject(p.getString("history", "{}"));
            long eski = h.optLong(day, 0);
            h.put(day, Math.max(eski, steps));
            List<String> keys = new ArrayList<>();
            Iterator<String> it = h.keys();
            while (it.hasNext()) keys.add(it.next());
            Collections.sort(keys);
            while (keys.size() > MAX_GECMIS) {
                h.remove(keys.remove(0));
            }
            p.edit().putString("history", h.toString()).apply();
        } catch (Exception ignored) {
            // bozuk geçmiş: sessiz geç
        }
    }

    public static JSONObject history(Context ctx) {
        try {
            return new JSONObject(prefs(ctx).getString("history", "{}"));
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    public static String day(Context ctx) {
        return prefs(ctx).getString("day", today());
    }
}
