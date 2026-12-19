import { create } from "zustand";
import { persist } from "zustand/middleware";
import { VucutOlcusu, AntrenmanYorgunluk, TelafiPlani } from "./types/intelligence";

interface IntelligenceState {
  // Su Takibi
  gunlukSuMl: Record<string, number>; // YYYY-MM-DD -> ml
  hedefSuMl: number;
  suEkle: (miktar: number, tarih?: string) => void;
  suSifirla: (tarih?: string) => void;

  // Telafi Planı
  telafiPlani: TelafiPlani | null;
  telafiBaslat: (fazlalikKcal: number, gunSayisi: number) => void;
  telafiIptal: () => void;
  gunlukTelafiKontrol: () => void;

  // Antrenman Yorgunluk Dedektörü
  yorgunlukKayitlari: AntrenmanYorgunluk[];
  yorgunlukEkle: (kayit: Omit<AntrenmanYorgunluk, "id" | "tarih">) => void;

  // Vücut Ölçüleri
  olculer: VucutOlcusu[];
  olcuEkle: (olcu: Omit<VucutOlcusu, "id">) => void;
  olcuSil: (id: string) => void;
}

const bugunKey = () => new Date().toISOString().split("T")[0];

export const useIntelligence = create<IntelligenceState>()(
  persist(
    (set, get) => ({
      gunlukSuMl: {},
      hedefSuMl: 2750,

      suEkle: (miktar, tarih = bugunKey()) => {
        set((state) => {
          const mevcut = state.gunlukSuMl[tarih] || 0;
          return {
            gunlukSuMl: {
              ...state.gunlukSuMl,
              [tarih]: Math.max(0, Math.min(6000, mevcut + miktar)),
            },
          };
        });
      },

      suSifirla: (tarih = bugunKey()) => {
        set((state) => ({
          gunlukSuMl: { ...state.gunlukSuMl, [tarih]: 0 },
        }));
      },

      telafiPlani: null,

      telafiBaslat: (fazlalikKcal, gunSayisi = 3) => {
        const gunlukDusulecek = Math.min(150, Math.round(fazlalikKcal / gunSayisi));
        set({
          telafiPlani: {
            aktif: true,
            baslangicTarihi: bugunKey(),
            toplamFazlalikKcal: fazlalikKcal,
            kalanGun: gunSayisi,
            gunlukDusulecekKcal: gunlukDusulecek,
          },
        });
      },

      telafiIptal: () => set({ telafiPlani: null }),

      gunlukTelafiKontrol: () => {
        const mevcut = get().telafiPlani;
        if (!mevcut || !mevcut.aktif) return;
        if (mevcut.kalanGun <= 1) {
          set({ telafiPlani: null });
        } else {
          set({
            telafiPlani: { ...mevcut, kalanGun: mevcut.kalanGun - 1 },
          });
        }
      },

      yorgunlukKayitlari: [],

      yorgunlukEkle: (kayit) => {
        const yeni: AntrenmanYorgunluk = {
          ...kayit,
          id: Math.random().toString(36).substring(2, 9),
          tarih: bugunKey(),
        };
        set((state) => ({
          yorgunlukKayitlari: [yeni, ...state.yorgunlukKayitlari].slice(0, 30),
        }));
      },

      olculer: [],

      olcuEkle: (olcu) => {
        const yeni: VucutOlcusu = {
          ...olcu,
          id: Math.random().toString(36).substring(2, 9),
        };
        set((state) => ({
          olculer: [yeni, ...state.olculer],
        }));
      },

      olcuSil: (id) => {
        set((state) => ({
          olculer: state.olculer.filter((o) => o.id !== id),
        }));
      },
    }),
    {
      name: "scoutfit-intelligence-store",
    }
  )
);