import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface SetKaydi {
  setNo: number;
  agirlikKg: number;
  tekrar: number;
  tamamlandi: boolean;
}

export interface EgzersizGecmisi {
  egzersizAdi: string;
  tarih: string;
  setler: SetKaydi[];
}

interface WorkoutHistoryState {
  gecmis: EgzersizGecmisi[];
  sonAglirlikGetir: (egzersizAdi: string) => SetKaydi | null;
  egzersizKaydet: (egzersizAdi: string, setler: SetKaydi[]) => void;
}

export const useWorkoutHistory = create<WorkoutHistoryState>()(
  persist(
    (set, get) => ({
      gecmis: [],
      sonAglirlikGetir: (egzersizAdi: string) => {
        const kayitlar = get().gecmis.filter(
          (k) => k.egzersizAdi.toLowerCase() === egzersizAdi.toLowerCase()
        );
        if (kayitlar.length === 0) return null;
        const sonKayit = kayitlar[0];
        const tamamlananlar = sonKayit.setler.filter((s) => s.tamamlandi && s.agirlikKg > 0);
        return tamamlananlar.length > 0 ? tamamlananlar[tamamlananlar.length - 1] : null;
      },
      egzersizKaydet: (egzersizAdi, setler) => {
        const yeni: EgzersizGecmisi = {
          egzersizAdi,
          tarih: new Date().toISOString(),
          setler,
        };
        set((state) => ({
          gecmis: [yeni, ...state.gecmis].slice(0, 100),
        }));
      },
    }),
    {
      name: "scoutfit-workout-history",
    }
  )
);