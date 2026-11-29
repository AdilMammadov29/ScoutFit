import { DecisionInsight, AntrenmanYorgunluk, TelafiPlani, KiloKaydi } from "./types/intelligence";

export interface DecisionEngineInputs {
  uykuSaat: number;
  alinanKalori: number;
  hedefKalori: number;
  alinanProtein: number;
  hedefProtein: number;
  suTuketimiMl: number;
  hedefSuMl: number;
  sonYorgunluk?: AntrenmanYorgunluk;
  telafiPlani?: TelafiPlani | null;
  kiloGecmisi: KiloKaydi[];
}

export function calistirKararMotoru(input: DecisionEngineInputs): DecisionInsight[] {
  const insightlar: DecisionInsight[] = [];

  // 1. Kural: Aşırı Düşük Uyku + Yüksek Yorgunluk (Recovery & Fatigue Çakışması)
  const yorgunlukSkoru = input.sonYorgunluk ? (input.sonYorgunluk.kasAgrisi >= 4 || input.sonYorgunluk.rpe >= 8) : false;
  if (input.uykuSaat < 6 && yorgunlukSkoru) {
    insightlar.push({
      id: "recovery_fatigue_clash",
      oncelik: "kritik",
      baslik: "Aşırı Yorgunluk Riski Tespit Edildi",
      mesaj: "Dün geceki yetersiz uyku ve önceki antrenmandaki yüksek kas yorgunluğu nedeniyle bugün ağır bileşik setler yerine aktif toparlanma veya mobilite çalışması önerilir.",
      aksiyonTipi: "antrenman_dusur",
      onayGerektirir: false,
    });
  } else if (input.uykuSaat >= 8 && (!input.sonYorgunluk || input.sonYorgunluk.enerji >= 4)) {
    insightlar.push({
      id: "peak_performance",
      oncelik: "bilgi",
      baslik: "Yüksek Performans Penceresi",
      mesaj: "Toparlanma kapasiten ve enerjin zirvede. Bugün ana kaldırışlarda kademeli ağırlık artışı (PR) denemek için ideal biyolojik ortam mevcut.",
      onayGerektirir: false,
    });
  }

  // 2. Kural: Akıllı Kalori Telafisi (Damage Control)
  if (input.telafiPlani && input.telafiPlani.aktif && input.telafiPlani.kalanGun > 0) {
    insightlar.push({
      id: "damage_control_active",
      oncelik: "onemli",
      baslik: `Akıllı Telafi Devrede (${input.telafiPlani.kalanGun} Gün Kaldı)`,
      mesaj: `Haftalık hedefini korumak için günlük bütçen -${input.telafiPlani.gunlukDusulecekKcal} kcal dengelenmiş durumda.`,
      onayGerektirir: false,
    });
  } else if (input.alinanKalori > input.hedefKalori) {
    const fark = input.alinanKalori - input.hedefKalori;
    insightlar.push({
      id: "calorie_exceeded",
      oncelik: "onemli",
      baslik: "Günlük Kalori Hedefi Aşıldı",
      mesaj: `Hedef ${fark} kcal aşıldı. Bu fazlalığı önümüzdeki 3 güne bölerek haftalık kilo verme ritmini bozmadan telafi edebilirsin.`,
      aksiyonTipi: "kalori_telafi",
      onayGerektirir: true,
    });
  }

  // 3. Kural: Kas Koruma ve Protein Açığı
  const proteinOrani = input.hedefProtein > 0 ? (input.alinanProtein / input.hedefProtein) : 1;
  const gunBittiMi = new Date().getHours() >= 19;
  if (gunBittiMi && proteinOrani < 0.65) {
    const eksik = Math.round(input.hedefProtein - input.alinanProtein);
    insightlar.push({
      id: "protein_deficit",
      oncelik: "onemli",
      baslik: "Kas Onarımı İçin Protein Açığı",
      mesaj: `Günün tamamlanmasına az kaldı ve hedefin ${eksik}g gerisindesin. Kas kütleni korumak için akşam öğününde yağsız protein tüketebilirsin.`,
      aksiyonTipi: "protein_al",
      onayGerektirir: false,
    });
  }

  // 4. Kural: Sıvı Dengesi (Hydration)
  const suOrani = input.hedefSuMl > 0 ? (input.suTuketimiMl / input.hedefSuMl) : 1;
  if (new Date().getHours() >= 15 && suOrani < 0.4) {
    insightlar.push({
      id: "hydration_lag",
      oncelik: "bilgi",
      baslik: "Hidrasyon Geride Kaldı",
      mesaj: "Günün yarısı geçti ancak su hedefine henüz yaklaşmadın. Hücresel toparlanma ve metabolizma için 500 ml su tüketebilirsin.",
      aksiyonTipi: "su_ic",
      onayGerektirir: false,
    });
  }

  // 5. Kural: 7 Gün Tartılmama Kontrolü
  if (input.kiloGecmisi.length > 0) {
    const sonTarti = [...input.kiloGecmisi].sort((a,b) => new Date(b.tarih).getTime() - new Date(a.tarih).getTime())[0];
    const gecenGun = Math.floor((Date.now() - new Date(sonTarti.tarih).getTime()) / (1000 * 60 * 60 * 24));
    if (gecenGun >= 7) {
      insightlar.push({
        id: "weight_reminder",
        oncelik: "bilgi",
        baslik: "Haftalık Tartı Hatırlatması",
        mesaj: `Son tartının üzerinden ${gecenGun} gün geçti. Metabolik adaptasyon motorunun bütçeni doğru yönetmesi için sabah aç karnına tartı girmen önerilir.`,
        aksiyonTipi: "tarti_gir",
        onayGerektirir: false,
      });
    }
  }

  // Önceliğe göre sırala ve maksimum 3 tanesini al (Kullanıcıyı boğma kuralı)
  const oncelikPuan = { kritik: 3, onemli: 2, bilgi: 1 };
  return insightlar.sort((a, b) => oncelikPuan[b.oncelik] - oncelikPuan[a.oncelik]).slice(0, 3);
}