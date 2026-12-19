import { useSettingsStore } from "./settingsStore";
import { ScoutStep, nativeAdimDestekleniyor } from "./nativeSteps";

let sesBaglami: AudioContext | null = null;

/**
 * iOS Safari sesi yalnızca kullanıcı dokunuşundan sonra açar.
 * Bir butona basılırken çağrılırsa sonraki bip sesleri çalışır.
 */
export function sesiHazirla() {
  if (typeof window === "undefined") return;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    if (!sesBaglami) sesBaglami = new Ctx();
    if (sesBaglami.state === "suspended") void sesBaglami.resume();
  } catch {
    /* desteklenmiyor */
  }
}

function bip() {
  try {
    sesiHazirla();
    const ctx = sesBaglami;
    if (!ctx) return;
    const t = ctx.currentTime;
    [0, 0.18].forEach((gecikme) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, t + gecikme);
      gain.gain.exponentialRampToValueAtTime(0.15, t + gecikme + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + gecikme + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + gecikme);
      osc.stop(t + gecikme + 0.16);
    });
  } catch {
    /* ses çalınamadı */
  }
}

/** Ayar açıksa kısa titreşim + hafif bip. */
export function sesVeTitresim() {
  const { alertSound } = useSettingsStore.getState().settings;
  if (!alertSound) return;
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate([180, 90, 180]);
    }
  } catch {
    /* desteklenmiyor */
  }
  bip();
}

/** Ayar açıksa sistem bildirimi gösterir (Android yerel, web'de Notification API). */
export async function bildirimGoster(baslik: string, mesaj: string, id = 5000) {
  const { notifications, alertSound } = useSettingsStore.getState().settings;
  if (!notifications) return;
  if (nativeAdimDestekleniyor()) {
    try {
      await ScoutStep.notify({ id, title: baslik, body: mesaj, sound: alertSound });
    } catch {
      /* bildirim gösterilemedi */
    }
    return;
  }
  try {
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification(baslik, { body: mesaj, silent: !alertSound });
    }
  } catch {
    /* bazı tarayıcılar sayfa içinden bildirime izin vermez */
  }
}

/** Bildirim izni ister. Sonuç: izin verildi mi? */
export async function bildirimIzniIste(): Promise<boolean> {
  if (nativeAdimDestekleniyor()) {
    try {
      const r = await ScoutStep.ensurePermissions({ notifications: true });
      return r.notifications;
    } catch {
      return false;
    }
  }
  try {
    if (typeof Notification === "undefined") return false;
    if (Notification.permission === "granted") return true;
    if (Notification.permission === "denied") return false;
    return (await Notification.requestPermission()) === "granted";
  } catch {
    return false;
  }
}

const DINLENME_BILDIRIM_ID = 5101;

/** Dinlenme sayacı başlarken bitiş anına yerel bildirim planlar (Android, uygulama arka plandayken). */
export async function dinlenmeBildirimiPlanla(bitisMs: number) {
  const { notifications, alertSound } = useSettingsStore.getState().settings;
  if (!notifications || !nativeAdimDestekleniyor()) return;
  try {
    await ScoutStep.schedule({
      id: DINLENME_BILDIRIM_ID,
      at: bitisMs,
      title: "Dinlenme bitti",
      body: "Sıradaki sete geçebilirsin.",
      sound: alertSound,
    });
  } catch {
    /* planlanamadı */
  }
}

export async function dinlenmeBildiriminiIptalEt() {
  if (!nativeAdimDestekleniyor()) return;
  try {
    await ScoutStep.cancel({ id: DINLENME_BILDIRIM_ID });
  } catch {
    /* sessiz geç */
  }
}

/** Dinlenme sayacı bittiğinde (uygulama açıkken) çağrılır. */
export function dinlenmeBitti() {
  const gorunur = typeof document === "undefined" || document.visibilityState === "visible";
  if (gorunur) {
    // Uygulama önde: planlanan sistem bildirimine gerek yok
    void dinlenmeBildiriminiIptalEt();
    sesVeTitresim();
  } else if (!nativeAdimDestekleniyor()) {
    void bildirimGoster("Dinlenme bitti", "Sıradaki sete geçebilirsin.", DINLENME_BILDIRIM_ID);
  }
}
