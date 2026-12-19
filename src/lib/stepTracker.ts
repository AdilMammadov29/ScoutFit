import { App } from "@capacitor/app";
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { useActivity } from "./activityStore";
import { useSettingsStore } from "./settingsStore";
import { useFit } from "./store";
import { kayitliKilo } from "./stepCalories";
import { ScoutStep, nativeAdimDestekleniyor, type NativeStepToday } from "./nativeSteps";
import { adimTakibiniBaslat, adimTakibiniDurdur } from "./pedometer";
import { bildirimGoster, sesVeTitresim } from "./alerts";

/**
 * Adım kaynağını yönetir:
 * - Android APK: yerel foreground service (TYPE_STEP_COUNTER), uygulama kapalıyken de sayar.
 * - Eski APK / iOS native: mevcut @capgo pedometre (yalnızca uygulama açıkken).
 * - Web / PWA: manuel giriş.
 */

let kuruldu = false;
let nativeAktif = false;
let capgoAktif = false;
let stepDinleyici: PluginListenerHandle | null = null;
let geceZamanlayici: ReturnType<typeof setTimeout> | null = null;

type Dinleyici = (aktif: boolean) => void;
const durumDinleyicileri = new Set<Dinleyici>();

function durumBildir() {
  durumDinleyicileri.forEach((fn) => fn(otomatikSayimAktif()));
}

/** Adımlar sensörden otomatik geliyor mu? (Değilse manuel giriş gösterilir.) */
export function otomatikSayimAktif(): boolean {
  return nativeAktif || capgoAktif;
}

export function otomatikSayimDinle(fn: Dinleyici): () => void {
  durumDinleyicileri.add(fn);
  return () => durumDinleyicileri.delete(fn);
}

function yerelTarih(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function nativeConfig() {
  const { notifications, alertSound } = useSettingsStore.getState().settings;
  return {
    goal: useActivity.getState().hedefAdim || 10000,
    weightKg: kayitliKilo(),
    notify: notifications,
    sound: alertSound,
  };
}

function nativeVeriyiIsle(veri: NativeStepToday | { date: string; steps: number; history?: NativeStepToday["history"] }) {
  const store = useActivity.getState();
  if (Array.isArray(veri.history) && veri.history.length > 0) {
    store.gecmisBirlestir(veri.history.map((h) => ({ tarih: h.date, adim: Number(h.steps) || 0 })));
  }
  if (veri.date === yerelTarih() && Number.isFinite(veri.steps)) {
    store.adimGuncelle(Math.max(0, Math.round(veri.steps)));
  } else {
    store.gunKontrol();
  }
}

async function nativeYenile() {
  if (!nativeAktif) return;
  try {
    nativeVeriyiIsle(await ScoutStep.getToday());
  } catch (e) {
    console.warn("[Adım] Yerel veri okunamadı:", e);
  }
}

async function nativeBaslat(): Promise<boolean> {
  try {
    const { stepCounter } = await ScoutStep.isAvailable();
    if (!stepCounter) return false;

    const izin = await ScoutStep.ensurePermissions({ activity: true, notifications: true });
    if (!izin.activity) return false;

    const sonuc = await ScoutStep.start({
      ...nativeConfig(),
      initialToday: useActivity.getState().bugunAdim || 0,
    });
    nativeAktif = true;
    nativeVeriyiIsle(sonuc);

    if (!stepDinleyici) {
      stepDinleyici = await ScoutStep.addListener("steps", (d) => nativeVeriyiIsle(d));
    }
    return true;
  } catch (e) {
    console.warn("[Adım] Yerel servis başlatılamadı:", e);
    return false;
  }
}

async function nativeDurdur() {
  nativeAktif = false;
  try {
    await ScoutStep.stop();
  } catch {
    /* sessiz geç */
  }
  if (stepDinleyici) {
    await stepDinleyici.remove().catch(() => {});
    stepDinleyici = null;
  }
}

async function capgoBaslat() {
  capgoAktif = true;
  await adimTakibiniBaslat((adim) => useActivity.getState().adimGuncelle(adim));
}

async function takibiUygula() {
  if (!Capacitor.isNativePlatform()) {
    durumBildir();
    return;
  }
  const istenen = useSettingsStore.getState().settings.stepTracking;

  if (nativeAdimDestekleniyor()) {
    if (istenen && !nativeAktif) await nativeBaslat();
    else if (!istenen && nativeAktif) await nativeDurdur();
  } else {
    // Yerel eklenti yok: eski davranış (uygulama açıkken donanım sayacı)
    if (istenen && !capgoAktif) await capgoBaslat();
    else if (!istenen && capgoAktif) {
      capgoAktif = false;
      await adimTakibiniDurdur();
    }
  }
  durumBildir();
}

/** Gece 00:00'da yeni güne geç (önceki gün geçmişe yazılır). */
function geceyiPlanla() {
  if (geceZamanlayici) clearTimeout(geceZamanlayici);
  const simdi = new Date();
  const gece = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + 1, 0, 0, 2);
  geceZamanlayici = setTimeout(() => {
    useActivity.getState().gunKontrol();
    void nativeYenile();
    geceyiPlanla();
  }, Math.max(1000, gece.getTime() - simdi.getTime()));
}

function hedefDinle() {
  useActivity.subscribe((s, onceki) => {
    if (nativeAktif) return; // Android servis hedef bildirimini kendisi gönderir
    const hedef = s.hedefAdim || 10000;
    if (onceki.bugunAdim < hedef && s.bugunAdim >= hedef && s.bugunAdim - onceki.bugunAdim < hedef) {
      sesVeTitresim();
      void bildirimGoster("Adım hedefi tamam", `Bugün ${hedef.toLocaleString("tr-TR")} adıma ulaştın.`, 5201);
    }
  });
}

function ayarlariDinle() {
  let onceki = useSettingsStore.getState().settings;
  useSettingsStore.subscribe((s) => {
    const yeni = s.settings;
    if (yeni.stepTracking !== onceki.stepTracking) {
      void takibiUygula();
    } else if (
      nativeAktif &&
      (yeni.notifications !== onceki.notifications || yeni.alertSound !== onceki.alertSound)
    ) {
      void ScoutStep.configure(nativeConfig()).catch(() => {});
    }
    onceki = yeni;
  });

  let oncekiKilo = useFit.getState().profil?.kilo;
  useFit.subscribe((s) => {
    const kilo = s.profil?.kilo;
    if (kilo !== oncekiKilo) {
      oncekiKilo = kilo;
      if (nativeAktif) void ScoutStep.configure(nativeConfig()).catch(() => {});
    }
  });
}

export async function adimTakibiniKur() {
  if (kuruldu) return;
  kuruldu = true;

  useActivity.getState().gunKontrol();
  geceyiPlanla();
  hedefDinle();
  ayarlariDinle();

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        useActivity.getState().gunKontrol();
        geceyiPlanla();
      }
    });
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await App.addListener("appStateChange", ({ isActive }) => {
        if (isActive) {
          useActivity.getState().gunKontrol();
          geceyiPlanla();
          void nativeYenile();
        }
      });
    } catch {
      /* dinleyici eklenemedi */
    }
  }

  await takibiUygula();
}

/** Ayarlar ekranında Android servis desteğini göstermek için. */
export function arkaPlanSayimDestekleniyor() {
  return nativeAdimDestekleniyor();
}
