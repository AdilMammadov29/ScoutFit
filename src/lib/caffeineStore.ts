import { create } from "zustand";

export const KAHVE_MG = 80;
const STORAGE_KEY = "scoutfit_caffeine_v1";

export interface KafeinKaydi {
  mg: number;
  zaman: number; // epoch ms
}

interface CaffeineState {
  gunler: Record<string, KafeinKaydi[]>; // YYYY-MM-DD (yerel) -> kayıtlar
  ekle: (mg?: number) => KafeinKaydi;
  sonuncuyuSil: () => KafeinKaydi | null;
  geriEkle: (kayit: KafeinKaydi) => void;
}

export function yerelTarih(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function yukle(): Record<string, KafeinKaydi[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function kaydet(gunler: Record<string, KafeinKaydi[]>) {
  try {
    // Son 45 günü tut
    const anahtarlar = Object.keys(gunler).sort().slice(-45);
    const kirpilmis: Record<string, KafeinKaydi[]> = {};
    for (const k of anahtarlar) kirpilmis[k] = gunler[k];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(kirpilmis));
  } catch {
    /* depolama dolu olabilir */
  }
}

export const useCaffeine = create<CaffeineState>((set, get) => ({
  gunler: typeof window !== "undefined" ? yukle() : {},

  ekle: (mg = KAHVE_MG) => {
    const kayit: KafeinKaydi = { mg, zaman: Date.now() };
    const gun = yerelTarih();
    const gunler = { ...get().gunler, [gun]: [...(get().gunler[gun] || []), kayit] };
    set({ gunler });
    kaydet(gunler);
    return kayit;
  },

  sonuncuyuSil: () => {
    const gun = yerelTarih();
    const liste = get().gunler[gun] || [];
    if (liste.length === 0) return null;
    const silinen = liste[liste.length - 1];
    const gunler = { ...get().gunler, [gun]: liste.slice(0, -1) };
    set({ gunler });
    kaydet(gunler);
    return silinen;
  },

  geriEkle: (kayit) => {
    const gun = yerelTarih(new Date(kayit.zaman));
    const liste = [...(get().gunler[gun] || []), kayit].sort((a, b) => a.zaman - b.zaman);
    const gunler = { ...get().gunler, [gun]: liste };
    set({ gunler });
    kaydet(gunler);
  },
}));
