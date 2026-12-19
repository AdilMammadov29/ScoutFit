import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Antrenman } from "@/lib/store";
import type { EgzersizGecmisi } from "@/lib/workoutHistoryStore";

export interface SablonHareket {
  id: string;
  ad: string;
  hedefSet: number;
  hedefTekrar: string; // örn: "10-12" veya "8"
}

export interface AntrenmanSablonu {
  id: string;
  ad: string;
  sureDk: number;
  hareketler: SablonHareket[];
}

interface WorkoutTemplatesState {
  sablonlar: AntrenmanSablonu[];
  sablonEkle: (girdi: Omit<AntrenmanSablonu, "id">) => void;
  sablonGuncelle: (id: string, girdi: Omit<AntrenmanSablonu, "id">) => void;
  sablonSil: (id: string) => void;
}

function yeniId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const BASLANGIC_SABLONLARI: AntrenmanSablonu[] = [
  {
    id: "baslangic-ust-vucut",
    ad: "Üst Vücut",
    sureDk: 50,
    hareketler: [
      { id: "uv-1", ad: "Bench Press", hedefSet: 3, hedefTekrar: "8-10" },
      { id: "uv-2", ad: "Barbell Row", hedefSet: 3, hedefTekrar: "8-10" },
      { id: "uv-3", ad: "Overhead Press", hedefSet: 3, hedefTekrar: "10-12" },
      { id: "uv-4", ad: "Lat Pulldown", hedefSet: 3, hedefTekrar: "10-12" },
    ],
  },
  {
    id: "baslangic-alt-vucut",
    ad: "Alt Vücut",
    sureDk: 50,
    hareketler: [
      { id: "av-1", ad: "Squat", hedefSet: 4, hedefTekrar: "6-8" },
      { id: "av-2", ad: "Romanian Deadlift", hedefSet: 3, hedefTekrar: "8-10" },
      { id: "av-3", ad: "Leg Press", hedefSet: 3, hedefTekrar: "10-12" },
      { id: "av-4", ad: "Calf Raise", hedefSet: 3, hedefTekrar: "12-15" },
    ],
  },
];

export const useWorkoutTemplates = create<WorkoutTemplatesState>()(
  persist(
    (set) => ({
      sablonlar: BASLANGIC_SABLONLARI,
      sablonEkle: (girdi) =>
        set((s) => ({
          sablonlar: [...s.sablonlar, { ...girdi, id: yeniId() }],
        })),
      sablonGuncelle: (id, girdi) =>
        set((s) => ({
          sablonlar: s.sablonlar.map((item) =>
            item.id === id ? { ...girdi, id } : item
          ),
        })),
      sablonSil: (id) =>
        set((s) => ({
          sablonlar: s.sablonlar.filter((item) => item.id !== id),
        })),
    }),
    {
      name: "scoutfit_workout_templates_v1",
    }
  )
);

/**
 * Tekrar aralığından (örn. "10-12") form için başlangıç tekrar sayısını ("10") çıkarır.
 */
export function tekrarAraligindanSayi(aralik: string): string {
  const eslesme = String(aralik || "").match(/\d+/);
  return eslesme ? eslesme[0] : "10";
}

/**
 * Verilen hareket adı için hem localStorage set geçmişini hem de Supabase senkronlu
 * antrenman kayıtlarını tarayarak son kaydedilen ağırlık × tekrar değerini bulur.
 */
export function oncekiEgzersizKaydiBul(
  hareketAdi: string,
  setGecmisi: EgzersizGecmisi[],
  antrenmanlar: Antrenman[]
): { agirlikKg: number; tekrar: number } | null {
  const aranan = hareketAdi.trim().toLowerCase();
  if (!aranan) return null;

  // 1. Hızlı set geçmişi (useWorkoutHistory)
  for (const kayit of setGecmisi) {
    if (kayit.egzersizAdi.trim().toLowerCase() === aranan) {
      const gecerli = kayit.setler.filter((s) => s.agirlikKg > 0 && s.tekrar > 0);
      const tamamlanan = gecerli.filter((s) => s.tamamlandi);
      const secilen =
        tamamlanan.length > 0
          ? tamamlanan[tamamlanan.length - 1]
          : gecerli[gecerli.length - 1];
      if (secilen) {
        return { agirlikKg: secilen.agirlikKg, tekrar: secilen.tekrar };
      }
    }
  }

  // 2. Antrenman geçmişi (useFit.antrenmanlar — Supabase senkronlu)
  for (const a of antrenmanlar) {
    if (!a.hareketler) continue;
    for (const hamSatir of a.hareketler.split("\n")) {
      const satir = hamSatir.trim();
      const detayli = satir.match(
        /^[•\-*]?\s*([^:]+):\s*\d+\s*Set\s*[×xX]\s*(\d+)\s*Tekrar\s*@\s*(\d+(?:[.,]\d+)?)\s*kg/i
      );
      if (detayli && detayli[1].trim().toLowerCase() === aranan) {
        const tekrar = parseInt(detayli[2], 10) || 0;
        const kg = parseFloat(detayli[3].replace(",", ".")) || 0;
        if (kg > 0 && tekrar > 0) return { agirlikKg: kg, tekrar };
      }

      const serbest = satir.match(
        /^[•\-*]?\s*([A-Za-zÇĞİÖŞÜçğıöşü0-9\s]{2,40}?)\s+(?:\d+\s*[×xX]\s*)?(\d+)\s*(?:@|\s)\s*(\d+(?:[.,]\d+)?)\s*kg/i
      );
      if (serbest && serbest[1].trim().toLowerCase() === aranan) {
        const tekrar = parseInt(serbest[2], 10) || 0;
        const kg = parseFloat(serbest[3].replace(",", ".")) || 0;
        if (kg > 0 && tekrar > 0) return { agirlikKg: kg, tekrar };
      }
    }
  }

  return null;
}
