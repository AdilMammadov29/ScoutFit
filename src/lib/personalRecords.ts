import type { EgzersizGecmisi } from "./workoutHistoryStore";
import type { Antrenman } from "./store";

export interface Rekor {
  ad: string;
  kg: number;
  tekrar: number;
  e1rm: number;
  tarih: string;
  /** Son 3 gün içinde önceki rekor geçildiyse */
  yeni: boolean;
}

interface Kayit {
  ad: string;
  kg: number;
  tekrar: number;
  tarih: string;
}

const YENI_REKOR_SURESI_MS = 3 * 24 * 60 * 60 * 1000;

/** Epley formülü ile tahmini 1 tekrar maksimum. */
export function tahmini1RM(kg: number, tekrar: number): number {
  if (!(kg > 0) || !(tekrar > 0)) return 0;
  if (tekrar === 1) return kg;
  return Math.round(kg * (1 + tekrar / 30) * 10) / 10;
}

function anahtar(ad: string) {
  return ad.trim().toLocaleLowerCase("tr-TR");
}

function metindenKayitlar(antrenmanlar: Antrenman[]): Kayit[] {
  const liste: Kayit[] = [];
  for (const a of antrenmanlar || []) {
    if (!a?.hareketler) continue;
    for (const hamSatir of a.hareketler.split("\n")) {
      const satir = hamSatir.trim();
      const detayli = satir.match(
        /^[•\-*]?\s*([^:]+):\s*\d+\s*Set\s*[×xX]\s*(\d+)\s*Tekrar\s*@\s*(\d+(?:[.,]\d+)?)\s*kg/i
      );
      const serbest = detayli
        ? null
        : satir.match(
            /^[•\-*]?\s*([A-Za-zÇĞİÖŞÜçğıöşü0-9\s]{2,40}?)\s+(?:\d+\s*[×xX]\s*)?(\d+)\s*(?:@|\s)\s*(\d+(?:[.,]\d+)?)\s*kg/i
          );
      const m = detayli || serbest;
      if (!m) continue;
      const tekrar = parseInt(m[2], 10) || 0;
      const kg = parseFloat(m[3].replace(",", ".")) || 0;
      const ad = m[1].trim();
      if (ad && kg > 0 && tekrar > 0) liste.push({ ad, kg, tekrar, tarih: a.tarih });
    }
  }
  return liste;
}

function tumKayitlar(setGecmisi: EgzersizGecmisi[], antrenmanlar: Antrenman[]): Kayit[] {
  const liste: Kayit[] = [];
  for (const g of setGecmisi || []) {
    if (!g?.egzersizAdi) continue;
    for (const s of g.setler || []) {
      if (s.agirlikKg > 0 && s.tekrar > 0) {
        liste.push({ ad: g.egzersizAdi.trim(), kg: s.agirlikKg, tekrar: s.tekrar, tarih: g.tarih });
      }
    }
  }
  liste.push(...metindenKayitlar(antrenmanlar));
  return liste.sort((a, b) => new Date(a.tarih).getTime() - new Date(b.tarih).getTime());
}

/** Her egzersiz için en yüksek tahmini 1RM kaydı. */
export function rekorlariHesapla(setGecmisi: EgzersizGecmisi[], antrenmanlar: Antrenman[]): Rekor[] {
  const harita = new Map<string, Rekor>();
  const simdi = Date.now();

  for (const k of tumKayitlar(setGecmisi, antrenmanlar)) {
    const e1rm = tahmini1RM(k.kg, k.tekrar);
    const key = anahtar(k.ad);
    const mevcut = harita.get(key);
    if (!mevcut) {
      harita.set(key, { ad: k.ad, kg: k.kg, tekrar: k.tekrar, e1rm, tarih: k.tarih, yeni: false });
    } else if (e1rm > mevcut.e1rm) {
      const yakin = simdi - new Date(k.tarih).getTime() < YENI_REKOR_SURESI_MS;
      harita.set(key, { ad: k.ad, kg: k.kg, tekrar: k.tekrar, e1rm, tarih: k.tarih, yeni: yakin });
    }
  }

  return Array.from(harita.values()).sort((a, b) => b.e1rm - a.e1rm);
}

/** Canlı karşılaştırma için egzersizin mevcut en iyi tahmini 1RM değeri. */
export function mevcutRekor(
  ad: string,
  setGecmisi: EgzersizGecmisi[],
  antrenmanlar: Antrenman[]
): number | null {
  const key = anahtar(ad || "");
  if (!key) return null;
  let enIyi = 0;
  for (const k of tumKayitlar(setGecmisi, antrenmanlar)) {
    if (anahtar(k.ad) === key) enIyi = Math.max(enIyi, tahmini1RM(k.kg, k.tekrar));
  }
  return enIyi > 0 ? enIyi : null;
}

/** Girilen set önceki rekoru geçiyor mu? */
export function yeniRekorMu(kg: number, tekrar: number, rekor: number | null): boolean {
  if (rekor == null) return false;
  return tahmini1RM(kg, tekrar) > rekor;
}
