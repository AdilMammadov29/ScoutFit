export interface WeeklyReportSummary {
  baslangicTarihi: string;
  bitisTarihi: string;
  ortalamaUyku: number;
  toplamAdim: number;
  ortalamaGunlukAdim: number;
  suUyumYuzdesi: number;
  kiloDegisimiKg: number;
  aiYorumu: string;
  basariPuani: number; // 0 - 100
}

export function olusturHaftalikRapor(params: {
  haftalikAdim: number;
  haftalikSuMl: number;
  hedefSuMl: number;
  ortalamaUyku: number;
  kiloGecmisi: Array<{ kilo: number; tarih: string }>;
}): WeeklyReportSummary {
  const ortalamaGunlukAdim = Math.round(params.haftalikAdim / 7);
  const hedefHaftalikSu = (params.hedefSuMl || 2750) * 7;
  const suUyum = Math.min(100, Math.round((params.haftalikSuMl / hedefHaftalikSu) * 100));

  // Kilo farkı hesaplama
  let kiloDegisimi = 0;
  if (params.kiloGecmisi.length >= 2) {
    const sirali = [...params.kiloGecmisi].sort(
      (a, b) => new Date(a.tarih).getTime() - new Date(b.tarih).getTime()
    );
    kiloDegisimi = parseFloat((sirali[sirali.length - 1].kilo - sirali[0].kilo).toFixed(1));
  }

  // Puanlama
  let puan = 70;
  if (params.ortalamaUyku >= 7) puan += 10;
  if (ortalamaGunlukAdim >= 8000) puan += 10;
  if (suUyum >= 80) puan += 10;
  puan = Math.min(100, puan);

  let aiYorumu = "";
  if (puan >= 85) {
    aiYorumu =
      "Haftalık disiplinin mükemmel seviyedeydi. Uyku toparlanman ve adım hacmin hedefini doğrudan destekledi; metabolik ritmini aynen koru.";
  } else if (puan >= 70) {
    aiYorumu =
      "Temel alışkanlıklar dengeliydi ancak özellikle gün içi sıvı tüketimi ve uyku saatlerinde küçük dalgalanmalar oldu. Önümüzdeki hafta hidrasyona öncelik ver.";
  } else {
    aiYorumu =
      "Toparlanma ve hareket hedeflerinin biraz gerisinde kaldın. Ağır antrenman temposunu korumadan önce uyku süreni 7 saatin üzerine çekmeye odaklan.";
  }

  return {
    baslangicTarihi: "Son 7 Gün",
    bitisTarihi: "Bugün",
    ortalamaUyku: params.ortalamaUyku || 7,
    toplamAdim: params.haftalikAdim,
    ortalamaGunlukAdim,
    suUyumYuzdesi: suUyum,
    kiloDegisimiKg: kiloDegisimi,
    aiYorumu,
    basariPuani: puan,
  };
}