export interface KiloKaydi {
  id: string;
  kilo: number;
  tarih: string; // YYYY-MM-DD
  not?: string;
}

export interface VucutOlcusu {
  id: string;
  tarih: string;
  bel?: number;
  gogus?: number;
  kol?: number;
  kalca?: number;
  bacak?: number;
  fotoUrl?: string;
}

export interface AntrenmanYorgunluk {
  id: string;
  tarih: string;
  antrenmanId?: string;
  enerji: number; // 1-5
  kasAgrisi: number; // 1-5
  rpe: number; // 1-10 (Zorluk)
}

export interface SuKaydi {
  tarih: string; // YYYY-MM-DD
  miktarMl: number;
}

export interface TelafiPlani {
  aktif: boolean;
  baslangicTarihi: string;
  toplamFazlalikKcal: number;
  kalanGun: number;
  gunlukDusulecekKcal: number;
}

export interface DecisionInsight {
  id: string;
  oncelik: "kritik" | "onemli" | "bilgi";
  baslik: string;
  mesaj: string;
  aksiyonTipi?: "antrenman_dusur" | "su_ic" | "kalori_telafi" | "protein_al" | "tarti_gir";
  onayGerektirir: boolean;
}