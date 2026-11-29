import { DecisionInsight } from "./types/intelligence";

export interface CoachContextData {
  uykuSaat: number;
  toparlanmaSkoru: number;
  toparlanmaSeviyesi: string;
  kalanKalori: number;
  hedefKalori: number;
  alinanKalori: number;
  alinanProtein: number;
  hedefProtein: number;
  gunlukSuMl: number;
  hedefSuMl: number;
  kilo: number;
  hedefTur: string;
  insights: DecisionInsight[];
}

export interface ChatMessage {
  id: string;
  rol: "user" | "coach";
  metin: string;
  tarih: string;
}

export function buildCoachSystemContext(c: CoachContextData): string {
  return `
Kullanıcı Biyolojik Verileri:
- Kilo: ${c.kilo} kg | Hedef: ${c.hedefTur}
- Dün Geceki Uyku: ${c.uykuSaat} saat (Hazırlık Skoru: %${c.toparlanmaSkoru} - ${c.toparlanmaSeviyesi})
- Kalori Durumu: Hedef ${c.hedefKalori} kcal | Alınan: ${c.alinanKalori} kcal | Kalan: ${c.kalanKalori} kcal
- Protein: ${c.alinanProtein}g / ${c.hedefProtein}g
- Sıvı Dengesi: ${c.gunlukSuMl} ml / ${c.hedefSuMl} ml
- Sistem Uyarıları: ${c.insights.map((i) => i.baslik).join(", ") || "Normal"}
  `.trim();
}

export function yanitUretDahili(soru: string, c: CoachContextData): string {
  const q = soru.toLowerCase();

  if (q.includes("antrenman") || q.includes("spor") || q.includes("çalış")) {
    if (c.uykuSaat < 6) {
      return `Dün gece sadece ${c.uykuSaat} saat uyuduğun için hazırlık skorun %${c.toparlanmaSkoru} seviyesinde. Bugün tükenişe (failure) gitmek veya ağır PR zorlamak yerine, RPE 6-7 bandında kontrollü bir hacim antrenmanı yapmanı ya da hafif kardiyo/aktif dinlenmeye geçmeni öneririm.`;
    }
    if (c.uykuSaat >= 8) {
      return `Biyolojik kapasiten zirvede (%${c.toparlanmaSkoru} toparlanma). Sinir sistemin ve kas onarımın tam puan. Bugün Squat, Bench Press veya Deadlift gibi ana kaldırışlarda ağırlık artırmak için mükemmel bir gün.`;
    }
    return `Toparlanma durumun dengeli (%${c.toparlanmaSkoru}). Standart programındaki set ve tekrar aralıklarını koruyarak normal şiddette çalışabilirsin.`;
  }

  if (q.includes("yemek") || q.includes("ne ye") || q.includes("beslen") || q.includes("akşam")) {
    const proteinEksik = Math.max(0, c.hedefProtein - c.alinanProtein);
    if (c.kalanKalori <= 350) {
      return `Bugün bütçenden sadece ${c.kalanKalori} kcal kaldı ama henüz ${proteinEksik}g protein açığın var. Karbonhidratı minimumda tutup 150-200g ızgara tavuk göğsü, lor veya yumurta beyazı gibi saf protein kaynaklarına yönelmelisin.`;
    }
    return `Kalan bütçen ${c.kalanKalori} kcal ve tamamlaman gereken ${proteinEksik}g protein var. Kompleks karbonhidrat (pirinç/bulgur/yulaf) yanına 180-200g tavuk göğsü veya hindi ekleyerek bütçeyi güvenle kapatabilirsin.`;
  }

  if (q.includes("kilo") || q.includes("veremiyorum") || q.includes("tartı")) {
    return `Kilo değişimi günlük dalgalanmalarla değil haftalık trendlerle ölçülür. Vücut su tutulumu veya tuz tüketimi tartıyı 1-2 kg oynatabilir. Haftada 1 kez sabah aç karnına tartılmayı sürdür; sistem 14-21 günlük duraksama tespit ettiğinde kalori kalibrasyonunu otomatik devreye sokacaktır.`;
  }

  if (q.includes("su") || q.includes("hidrasyon")) {
    const suLitre = (c.gunlukSuMl / 1000).toFixed(1);
    const hedefLitre = (c.hedefSuMl / 1000).toFixed(1);
    return `Bugün şu ana kadar ${suLitre}L su içtin (Hedef: ${hedefLitre}L). Kas içi glikojen taşınımı ve toparlanma için gün bitmeden en az 500 ml daha su tüketmelisin.`;
  }

  return `Biyolojik durumunu inceledim: Dün gece ${c.uykuSaat} saat uyudun, şu an ${c.kalanKalori} kcal bütçen ve ${Math.max(0, c.hedefProtein - c.alinanProtein)}g protein açığın var. Hedefin (${c.hedefTur}) doğrultusunda antrenman şiddetini uyku skoruna göre dengeleyip protein hedefine odaklanmanı öneririm.`;
}