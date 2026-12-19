import { useOgun, type Ogun } from "@/lib/ogun";
import { useFit } from "@/lib/store";
import { useIntelligence } from "@/lib/intelligenceStore";

const KUYRUK_ANAHTARI = "scoutfit_offline_queue_v1";

export type AntrenmanTaslak = {
  bolge: string;
  hareketler: string;
  sureDk: number;
  yakilanKalori?: number;
};

export type KuyrukKaydi =
  | {
      id: string;
      tip: "ogun";
      olusturulma: string;
      veri: Omit<Ogun, "id">;
    }
  | {
      id: string;
      tip: "antrenman";
      olusturulma: string;
      veri: AntrenmanTaslak;
    }
  | {
      id: string;
      tip: "antrenman_program";
      olusturulma: string;
      veri: AntrenmanTaslak[];
    }
  | {
      id: string;
      tip: "su";
      olusturulma: string;
      veri: { miktar: number; tarih: string };
    };

export interface OfflineDurumBilgisi {
  cevrimdisi: boolean;
  bekleyenAdet: number;
  bildirim: string | null;
  bildirimTipi: "kuyruk" | "senkron" | null;
}

type Dinleyici = (durum: OfflineDurumBilgisi) => void;

const dinleyiciler = new Set<Dinleyici>();
let sonBildirim: string | null = null;
let sonBildirimTipi: "kuyruk" | "senkron" | null = null;
let bildirimZamanlayici: ReturnType<typeof setTimeout> | null = null;
let olayDinleyicileriKuruldu = false;

function idUret(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function cevrimdisiMi(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

export function kuyruguOku(): KuyrukKaydi[] {
  try {
    const ham = localStorage.getItem(KUYRUK_ANAHTARI);
    if (!ham) return [];
    const parsed = JSON.parse(ham);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function kuyruguYaz(liste: KuyrukKaydi[]): void {
  try {
    if (liste.length === 0) {
      localStorage.removeItem(KUYRUK_ANAHTARI);
    } else {
      localStorage.setItem(KUYRUK_ANAHTARI, JSON.stringify(liste));
    }
  } catch {
    /* localStorage dolu veya erişilemez */
  }
}

function durumYayinla(): void {
  const guncel: OfflineDurumBilgisi = {
    cevrimdisi: cevrimdisiMi(),
    bekleyenAdet: kuyruguOku().length,
    bildirim: sonBildirim,
    bildirimTipi: sonBildirimTipi,
  };
  dinleyiciler.forEach((fn) => fn(guncel));
}

function geciciBildirimGoster(mesaj: string, tip: "kuyruk" | "senkron", sureMs = 4500): void {
  sonBildirim = mesaj;
  sonBildirimTipi = tip;
  if (bildirimZamanlayici) clearTimeout(bildirimZamanlayici);
  durumYayinla();

  bildirimZamanlayici = setTimeout(() => {
    sonBildirim = null;
    sonBildirimTipi = null;
    bildirimZamanlayici = null;
    durumYayinla();
  }, sureMs);
}

function kuyrugaEkle(kayit: KuyrukKaydi): void {
  const mevcut = kuyruguOku();
  kuyruguYaz([...mevcut, kayit]);
  geciciBildirimGoster("Çevrimdışı kaydedildi, internet gelince eşitlenecek", "kuyruk", 5000);
}

/**
 * İnternet bağlantısı geldiğinde kuyruktaki tüm öğün, antrenman ve su kayıtlarını
 * mevcut store fonksiyonları üzerinden işler ve kuyruğu temizler.
 */
export function kuyruguSenkronizeEt(): number {
  if (cevrimdisiMi()) return 0;

  const bekleyenler = kuyruguOku();
  if (bekleyenler.length === 0) return 0;

  // Çift çalışmayı önlemek için önce kuyruğu temizle
  kuyruguYaz([]);

  try {
    const ogunKayitlari: Omit<Ogun, "id">[] = [];

    for (const madde of bekleyenler) {
      if (madde.tip === "ogun") {
        ogunKayitlari.push(madde.veri);
      } else if (madde.tip === "antrenman") {
        useFit.getState().ekleAntrenman(madde.veri);
      } else if (madde.tip === "antrenman_program") {
        useFit.getState().ekleProgram(madde.veri);
      } else if (madde.tip === "su") {
        useIntelligence.getState().suEkle(madde.veri.miktar, madde.veri.tarih);
      }
    }

    if (ogunKayitlari.length > 0) {
      useOgun.getState().ekleOgunler(ogunKayitlari);
    }

    geciciBildirimGoster(
      `${bekleyenler.length} çevrimdışı kayıt başarıyla eşitlendi.`,
      "senkron",
      4000
    );
    return bekleyenler.length;
  } catch (err) {
    // Beklenmedik hata olursa kuyruğu geri yükle
    console.error("Çevrimdışı kuyruk eşitleme hatası:", err);
    kuyruguYaz(bekleyenler);
    durumYayinla();
    return 0;
  }
}

export function ogunKaydetVeyaKuyrugaAl(ogun: Omit<Ogun, "id">): "kaydedildi" | "kuyrukta" {
  if (cevrimdisiMi()) {
    kuyrugaEkle({
      id: idUret(),
      tip: "ogun",
      olusturulma: new Date().toISOString(),
      veri: ogun,
    });
    return "kuyrukta";
  }
  useOgun.getState().ekleOgunler([ogun]);
  return "kaydedildi";
}

export function antrenmanKaydetVeyaKuyrugaAl(
  taslak: AntrenmanTaslak
): "kaydedildi" | "kuyrukta" {
  if (cevrimdisiMi()) {
    kuyrugaEkle({
      id: idUret(),
      tip: "antrenman",
      olusturulma: new Date().toISOString(),
      veri: taslak,
    });
    return "kuyrukta";
  }
  useFit.getState().ekleAntrenman(taslak);
  return "kaydedildi";
}

export function programKaydetVeyaKuyrugaAl(
  gunler: AntrenmanTaslak[]
): "kaydedildi" | "kuyrukta" {
  if (cevrimdisiMi()) {
    kuyrugaEkle({
      id: idUret(),
      tip: "antrenman_program",
      olusturulma: new Date().toISOString(),
      veri: gunler,
    });
    return "kuyrukta";
  }
  useFit.getState().ekleProgram(gunler);
  return "kaydedildi";
}

export function suKaydetVeyaKuyrugaAl(
  miktar: number,
  tarih = new Date().toISOString().split("T")[0]
): "kaydedildi" | "kuyrukta" {
  if (cevrimdisiMi()) {
    kuyrugaEkle({
      id: idUret(),
      tip: "su",
      olusturulma: new Date().toISOString(),
      veri: { miktar, tarih },
    });
    return "kuyrukta";
  }
  useIntelligence.getState().suEkle(miktar, tarih);
  return "kaydedildi";
}

export function offlineSistemiBaslat(): void {
  if (olayDinleyicileriKuruldu || typeof window === "undefined") return;
  olayDinleyicileriKuruldu = true;

  window.addEventListener("online", () => {
    const esitlenen = kuyruguSenkronizeEt();
    if (esitlenen === 0) durumYayinla();
  });

  window.addEventListener("offline", () => {
    durumYayinla();
  });

  // Açılışta çevrimiçiyse bekleyen kayıtları eşitle
  if (!cevrimdisiMi()) {
    kuyruguSenkronizeEt();
  }
}

export function aboneOlOfflineDurum(fn: Dinleyici): () => void {
  offlineSistemiBaslat();
  dinleyiciler.add(fn);
  fn({
    cevrimdisi: cevrimdisiMi(),
    bekleyenAdet: kuyruguOku().length,
    bildirim: sonBildirim,
    bildirimTipi: sonBildirimTipi,
  });
  return () => {
    dinleyiciler.delete(fn);
  };
}
