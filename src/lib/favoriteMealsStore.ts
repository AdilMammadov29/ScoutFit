import { create } from "zustand";
import { persist } from "zustand/middleware";

export type OgunTipi = "Kahvaltı" | "Öğle" | "Akşam" | "Ara Öğün";

export interface FavoriOgun {
  id: string;
  ad: string;
  kalori: number;
  protein: number;
  karb: number;
  yag: number;
  ogunTipi: OgunTipi;
}

interface FavoriteMealsState {
  favoriler: FavoriOgun[];
  favoriDegistir: (ogun: Omit<FavoriOgun, "id">) => boolean; // true: eklendi, false: çıkarıldı
  favoriSil: (id: string) => void;
}

function anahtarOlustur(ad: string, kalori: number): string {
  return `${ad.trim().toLowerCase()}::${Math.round(kalori)}`;
}

function idUret(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function favorilerdeVarMi(
  favoriler: FavoriOgun[],
  ad: string,
  kalori: number
): boolean {
  const hedef = anahtarOlustur(ad, kalori);
  return favoriler.some((f) => anahtarOlustur(f.ad, f.kalori) === hedef);
}

export const useFavoriteMeals = create<FavoriteMealsState>()(
  persist(
    (set, get) => ({
      favoriler: [],
      favoriDegistir: (ogun) => {
        const hedef = anahtarOlustur(ogun.ad, ogun.kalori);
        const mevcut = get().favoriler.find(
          (f) => anahtarOlustur(f.ad, f.kalori) === hedef
        );

        if (mevcut) {
          set((s) => ({
            favoriler: s.favoriler.filter((f) => f.id !== mevcut.id),
          }));
          return false;
        }

        const yeni: FavoriOgun = {
          ...ogun,
          ad: ogun.ad.trim(),
          id: idUret(),
        };
        set((s) => ({
          favoriler: [yeni, ...s.favoriler].slice(0, 40),
        }));
        return true;
      },
      favoriSil: (id) =>
        set((s) => ({
          favoriler: s.favoriler.filter((f) => f.id !== id),
        })),
    }),
    {
      name: "scoutfit_favorite_meals_v1",
    }
  )
);
