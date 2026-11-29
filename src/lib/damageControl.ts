export interface DamageControlAnalysis {
  aktifMi: boolean;
  fazlalikKcal: number;
  kalanKcal: number;
  gunlukTelafiKcal: number;
  telafiGunSayisi: number;
  aksamOnerisi: string;
}

export function analizEtTelafi(
  hedefKalori: number,
  alinanKalori: number
): DamageControlAnalysis {
  const kalan = hedefKalori - alinanKalori;
  
  // Hedefin %90'ına gelinmediyse veya henüz aşılmadıysa aktifleşme
  if (alinanKalori < hedefKalori * 0.9) {
    return {
      aktifMi: false,
      fazlalikKcal: 0,
      kalanKcal: Math.max(0, kalan),
      gunlukTelafiKcal: 0,
      telafiGunSayisi: 0,
      aksamOnerisi: "",
    };
  }

  const fazlalik = Math.max(0, alinanKalori - hedefKalori);
  
  // Fazla kaloriyi önümüzdeki 3 veya 4 güne paylaştır (günlük max 150 kcal kıs)
  const telafiGunSayisi = fazlalik > 400 ? 4 : 3;
  const gunlukTelafi = Math.min(150, Math.round(fazlalik / telafiGunSayisi));

  let oneri = "";
  if (kalan > 0 && kalan <= 350) {
    oneri = `Günü hafif kapatmak için akşam karbonhidratı kesip 150g tavuk göğsü veya 3 yumurta beyazı ile saf protein alabilirsin.`;
  } else if (fazlalik > 0) {
    oneri = `Hedef ${fazlalik} kcal aşıldı. Biyolojik olarak metabolizma haftalık çalışır; bunu önümüzdeki günlere yayarak hedefini bozmadan telafi edebilirsin.`;
  }

  return {
    aktifMi: true,
    fazlalikKcal: fazlalik,
    kalanKcal: kalan,
    gunlukTelafiKcal: gunlukTelafi,
    telafiGunSayisi,
    aksamOnerisi: oneri,
  };
}