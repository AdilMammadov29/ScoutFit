export interface KiloKaydi {
  kilo: number;
  tarih: string; // ISO string veya YYYY-MM-DD
}

export interface MetabolicSyncResult {
  durum: "yetersiz_veri" | "guncel" | "adaptasyon_oner" | "tarti_hatirlat";
  mevcutButce: number;
  onerilenButce: number;
  farkKalori: number;
  kiloDegisimiKg: number;
  gecenGun: number;
  sonKilo: number | null;
  sebep: string;
}

export function hesaplaMetabolikUyum(
  mevcutButce: number,
  hedefTur: "kilo_ver" | "kilo_al" | "koru",
  kiloGecmisi: KiloKaydi[]
): MetabolicSyncResult {
  if (!kiloGecmisi || kiloGecmisi.length === 0) {
    return {
      durum: "yetersiz_veri",
      mevcutButce,
      onerilenButce: mevcutButce,
      farkKalori: 0,
      kiloDegisimiKg: 0,
      gecenGun: 0,
      sonKilo: null,
      sebep: "Henüz tartı kaydı bulunmuyor.",
    };
  }

  // Tarihe göre sırala (en eski -> en yeni)
  const sirali = [...kiloGecmisi].sort(
    (a, b) => new Date(a.tarih).getTime() - new Date(b.tarih).getTime()
  );

  const sonKayit = sirali[sirali.length - 1];
  const sonTarih = new Date(sonKayit.tarih).getTime();
  const simdi = Date.now();
  const sonTartidanGecenGun = Math.floor((simdi - sonTarih) / (1000 * 60 * 60 * 24));

  // Tek tartı varsa sadece hatırlatma moduna geçebilir
  if (sirali.length === 1) {
    return {
      durum: sonTartidanGecenGun >= 7 ? "tarti_hatirlat" : "guncel",
      mevcutButce,
      onerilenButce: mevcutButce,
      farkKalori: 0,
      kiloDegisimiKg: 0,
      gecenGun: sonTartidanGecenGun,
      sonKilo: sonKayit.kilo,
      sebep: "Gelişimi kıyaslamak için en az bir tartı kaydı daha gerekiyor.",
    };
  }

  // Son iki anlamlı tartı noktasını bul (aralarında en az 4 gün olan)
  let oncekiKayit = sirali[sirali.length - 2];
  for (let i = sirali.length - 2; i >= 0; i--) {
    const farkGun = Math.floor(
      (new Date(sonKayit.tarih).getTime() - new Date(sirali[i].tarih).getTime()) /
        (1000 * 60 * 60 * 24)
    );
    if (farkGun >= 4) {
      oncekiKayit = sirali[i];
      break;
    }
  }

  const ikiTartiArasiGun = Math.max(
    1,
    Math.floor(
      (new Date(sonKayit.tarih).getTime() - new Date(oncekiKayit.tarih).getTime()) /
        (1000 * 60 * 60 * 24)
    )
  );

  const kiloFarki = Number((sonKayit.kilo - oncekiKayit.kilo).toFixed(2));
  // Haftalık normalize edilmiş kilo değişimi hızı
  const haftalikDegisimHizi = Number(((kiloFarki / ikiTartiArasiGun) * 7).toFixed(2));

  let onerilen = mevcutButce;
  let adaptasyonGerekli = false;
  let aciklama = "";

  if (hedefTur === "kilo_ver") {
    if (haftalikDegisimHizi >= 0) {
      // Kilo durdu ya da arttı
      onerilen = Math.max(1300, mevcutButce - 130);
      adaptasyonGerekli = true;
      aciklama = `Son ${ikiTartiArasiGun} günde kilo kaybı durakladı (${kiloFarki >= 0 ? "+" : ""}${kiloFarki} kg). Hedefi tekrar tetiklemek için bütçeni revize edelim.`;
    } else if (haftalikDegisimHizi < -1.1) {
      // Çok hızlı eriyor (kas kaybı riski)
      onerilen = mevcutButce + 110;
      adaptasyonGerekli = true;
      aciklama = `Kilo kaybı çok hızlı gerçekleşiyor (${haftalikDegisimHizi} kg/hf). Kas kütleni korumak için bütçeni güvenli seviyeye çekiyoruz.`;
    }
  } else if (hedefTur === "kilo_al") {
    if (haftalikDegisimHizi <= 0) {
      onerilen = mevcutButce + 140;
      adaptasyonGerekli = true;
      aciklama = `Son ${ikiTartiArasiGun} günde kilon artmadı. Metabolik harcaman yükselmiş; hacim artışını başlatmak için bütçeni yükseltiyoruz.`;
    } else if (haftalikDegisimHizi > 0.7) {
      onerilen = Math.max(1600, mevcutButce - 100);
      adaptasyonGerekli = true;
      aciklama = `Kilo artışın fazla hızlı seyrediyor. Yağlanma riskini önleyip temiz kas kazanımı sağlamak için bütçeni dengeliyoruz.`;
    }
  }

  if (adaptasyonGerekli) {
    return {
      durum: "adaptasyon_oner",
      mevcutButce,
      onerilenButce: Math.round(onerilen),
      farkKalori: Math.round(onerilen - mevcutButce),
      kiloDegisimiKg: kiloFarki,
      gecenGun: sonTartidanGecenGun,
      sonKilo: sonKayit.kilo,
      sebep: aciklama,
    };
  }

  return {
    durum: sonTartidanGecenGun >= 7 ? "tarti_hatirlat" : "guncel",
    mevcutButce,
    onerilenButce: mevcutButce,
    farkKalori: 0,
    kiloDegisimiKg: kiloFarki,
    gecenGun: sonTartidanGecenGun,
    sonKilo: sonKayit.kilo,
    sebep: `Gidişat hedefinle uyumlu (${haftalikDegisimHizi} kg/hf). Bütçe değişikliğine gerek yok.`,
  };
}