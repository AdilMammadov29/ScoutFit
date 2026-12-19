import { useFit } from "./store";

export const VARSAYILAN_KILO_KG = 75;
const ADIM_BOYU_M = 0.75;

/** Kayıtlı profil kilosu (yoksa 75 kg). */
export function kayitliKilo(): number {
  try {
    const kilo = Number(useFit.getState().profil?.kilo);
    if (Number.isFinite(kilo) && kilo >= 30 && kilo <= 300) return kilo;
  } catch {
    /* store hazır değilse varsayılan */
  }
  return VARSAYILAN_KILO_KG;
}

/** kcal = adım × 0.00057 × kilo */
export function adimdanKalori(adim: number, kiloKg?: number | null): number {
  const a = Number(adim) || 0;
  if (a <= 0) return 0;
  const kilo = Number(kiloKg) > 0 ? Number(kiloKg) : kayitliKilo();
  return Math.round(a * 0.00057 * kilo);
}

export function adimdanKm(adim: number): number {
  const a = Number(adim) || 0;
  return Number(((a * ADIM_BOYU_M) / 1000).toFixed(1));
}
