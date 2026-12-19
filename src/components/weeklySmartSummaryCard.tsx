import { useState, useMemo } from "react";
import { X } from "lucide-react";
import { useFit, bosTakipKaydiMi } from "@/lib/store";
import { useOgun } from "@/lib/ogun";
import { useDiet } from "@/lib/nutritionStore";
import { profildenHesap } from "@/lib/engine";

const GIZLEME_ANAHTARI = "scoutfit_weekly_smart_summary_dismissed_v1";

function yerelTarihAnahtari(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function haftaEtiketi(d: Date): string {
  const yilBasi = new Date(d.getFullYear(), 0, 1);
  const gunFarki = Math.floor((d.getTime() - yilBasi.getTime()) / 86400000);
  const haftaNo = Math.ceil((gunFarki + yilBasi.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${haftaNo}`;
}

function kayitTarihAnahtari(isoVeyaTarih?: string): string {
  if (!isoVeyaTarih) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoVeyaTarih)) return isoVeyaTarih;
  const d = new Date(isoVeyaTarih);
  if (Number.isNaN(d.getTime())) return isoVeyaTarih.slice(0, 10);
  return yerelTarihAnahtari(d);
}

export function WeeklySmartSummaryCard() {
  const profil = useFit((s) => s.profil);
  const antrenmanlar = useFit((s) => s.antrenmanlar);
  const ogunler = useOgun((s) => s.ogunler);
  const diyetKayitlari = useDiet((s) => s.kayitlar);

  const buHafta = useMemo(() => haftaEtiketi(new Date()), []);

  const [gizli, setGizli] = useState<boolean>(() => {
    try {
      return localStorage.getItem(GIZLEME_ANAHTARI) === buHafta;
    } catch {
      return false;
    }
  });

  const ozet = useMemo(() => {
    const hesap = profil ? profildenHesap(profil) : null;
    const hedefKalori =
      Number(profil?.hedefKalori) ||
      Number(profil?.gunlukKalori) ||
      Number(hesap?.gunlukKalori) ||
      2200;
    const hedefProtein = Math.round((profil?.kilo || 75) * 1.8);

    // Son 7 günün tarih anahtarları (bugün dahil)
    const son7Gun: Array<{ anahtar: string; gunAdi: string }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      son7Gun.push({
        anahtar: yerelTarihAnahtari(d),
        gunAdi: d.toLocaleDateString("tr-TR", { weekday: "long" }),
      });
    }
    const son7Set = new Set(son7Gun.map((g) => g.anahtar));

    // Son 7 gündeki gerçek antrenmanlar (0 adımlı boş başlatmaları hariç tut)
    const haftalikAntrenmanlar = antrenmanlar.filter(
      (a) => !bosTakipKaydiMi(a) && son7Set.has(kayitTarihAnahtari(a.tarih))
    );
    const antrenmanSayisi = haftalikAntrenmanlar.length;
    const toplamAntrenmanDk = haftalikAntrenmanlar.reduce(
      (t, a) => t + (Number(a.sureDk) || 0),
      0
    );

    // Gün bazlı kalori, protein ve uyum puanı
    let toplamKalori = 0;
    let toplamProtein = 0;
    let beslenmeKayitliGun = 0;

    const gunPuanlari: Array<{ gunAdi: string; puan: number }> = [];

    for (const gun of son7Gun) {
      const gunOgunleri = ogunler.filter((o) => {
        const k = kayitTarihAnahtari(o.tarih);
        return k ? k === gun.anahtar : gun.anahtar === son7Gun[son7Gun.length - 1].anahtar;
      });
      const gunAntrenmanVar = haftalikAntrenmanlar.some(
        (a) => kayitTarihAnahtari(a.tarih) === gun.anahtar
      );
      const diyetDurum = diyetKayitlari?.[gun.anahtar];

      const gunKcal = gunOgunleri.reduce((t, o) => t + (Number(o.kalori) || 0), 0);
      const gunProt = gunOgunleri.reduce((t, o) => t + (Number(o.protein) || 0), 0);

      if (gunOgunleri.length > 0) {
        toplamKalori += gunKcal;
        toplamProtein += gunProt;
        beslenmeKayitliGun += 1;
      }

      if (gunOgunleri.length > 0 || gunAntrenmanVar || diyetDurum) {
        let puan = 65;

        if (gunOgunleri.length > 0) {
          const kaloriSapmaYuzde =
            (Math.abs(gunKcal - hedefKalori) / Math.max(1, hedefKalori)) * 100;
          const kaloriPuan = Math.max(25, 100 - kaloriSapmaYuzde);
          const proteinPuan = Math.min(100, (gunProt / Math.max(1, hedefProtein)) * 100);
          puan = Math.round(kaloriPuan * 0.55 + proteinPuan * 0.45);
        }

        if (gunAntrenmanVar) puan += 10;
        if (diyetDurum === "temiz") puan += 10;
        else if (diyetDurum === "dengeli") puan += 4;
        else if (diyetDurum === "kacamak") puan -= 18;

        gunPuanlari.push({
          gunAdi: gun.gunAdi,
          puan: Math.max(0, Math.min(100, puan)),
        });
      }
    }

    const ortKalori =
      beslenmeKayitliGun > 0 ? Math.round(toplamKalori / beslenmeKayitliGun) : 0;
    const ortProtein =
      beslenmeKayitliGun > 0 ? Math.round(toplamProtein / beslenmeKayitliGun) : 0;

    let enIyiGun: string | null = null;
    let enDusukGun: string | null = null;

    if (gunPuanlari.length >= 2) {
      const sirali = [...gunPuanlari].sort((a, b) => b.puan - a.puan);
      enIyiGun = sirali[0].gunAdi;
      if (sirali[sirali.length - 1].gunAdi !== enIyiGun) {
        enDusukGun = sirali[sirali.length - 1].gunAdi;
      }
    } else if (gunPuanlari.length === 1) {
      enIyiGun = gunPuanlari[0].gunAdi;
    }

    // Gelecek hafta için 1 kısa, veriye dayalı öneri
    let oneri =
      "Öğünlerini ve antrenmanlarını düzenli kaydetmeye başla; bir sonraki hafta sana özel uyum trendin burada oluşacak.";

    if (beslenmeKayitliGun > 0 || antrenmanSayisi > 0) {
      if (antrenmanSayisi === 0) {
        oneri =
          "Bu hafta antrenman kaydı görünmüyor; gelecek hafta için takvimine en az 2 kısa (30–40 dk) temel antrenman günü sabitle.";
      } else if (beslenmeKayitliGun > 0 && ortProtein < hedefProtein * 0.8) {
        const fark = Math.max(15, hedefProtein - ortProtein);
        oneri = `Günlük ortalama protein hedefin ${fark}g gerisinde; gelecek hafta kahvaltı veya ara öğüne 1 hızlı protein kaynağı (yumurta, lor veya yoğurt) ekle.`;
      } else if (beslenmeKayitliGun > 0 && ortKalori > hedefKalori * 1.12) {
        oneri = enDusukGun
          ? `Özellikle ${enDusukGun} günü kalori sapması yüksek; gelecek hafta o gün öncesinde yüksek proteinli tok tutan bir öğün planla.`
          : "Haftalık ortalama kalori hedefin üzerinde seyrediyor; gelecek hafta sıvı kalorileri ve akşam atıştırmalıklarını sadeleştir.";
      } else if (antrenmanSayisi < 3) {
        oneri = `Bu hafta ${antrenmanSayisi} antrenman tamamladın; gelecek hafta ritmi korumak için +1 seans daha ekleyerek haftayı 3 antrenmanla kapatmayı hedefle.`;
      } else {
        oneri =
          "Antrenman ve beslenme disiplinin çok dengeli; gelecek hafta ana bileşik hareketlerde +2.5 kg veya +1 tekrar artış hedefleyebilirsin.";
      }
    }

    return {
      antrenmanSayisi,
      toplamAntrenmanDk,
      ortKalori,
      ortProtein,
      hedefProtein,
      beslenmeKayitliGun,
      enIyiGun,
      enDusukGun,
      oneri,
    };
  }, [profil, antrenmanlar, ogunler, diyetKayitlari]);

  const kartiGizle = () => {
    setGizli(true);
    try {
      localStorage.setItem(GIZLEME_ANAHTARI, buHafta);
    } catch {
      /* ignore */
    }
  };

  const kartiGoster = () => {
    setGizli(false);
    try {
      localStorage.removeItem(GIZLEME_ANAHTARI);
    } catch {
      /* ignore */
    }
  };

  if (gizli) {
    return (
      <div className="flex justify-end font-sans">
        <button
          type="button"
          onClick={kartiGoster}
          className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
        >
          Son 7 Günü Göster
        </button>
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3 font-sans">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
          Son 7 Gün
        </h3>

        <button
          type="button"
          onClick={kartiGizle}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          aria-label="Özeti kapat"
          title="Gizle"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 3'lü Metrik Şeridi */}
      <div className="grid grid-cols-3 divide-x divide-neutral-200 dark:divide-neutral-800 rounded-xl border border-neutral-200/70 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/50 py-2.5 px-2 text-center">
        <div className="px-1">
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">
            Antrenman
          </span>
          <span className="mt-0.5 text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-50 block">
            {ozet.antrenmanSayisi} seans
          </span>
          <span className="text-[10px] text-neutral-400 tabular-nums block">
            {ozet.toplamAntrenmanDk} dk
          </span>
        </div>

        <div className="px-1">
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">
            Ort. Kalori
          </span>
          <span className="mt-0.5 text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-50 block">
            {ozet.beslenmeKayitliGun > 0 ? `${ozet.ortKalori.toLocaleString("tr-TR")}` : "—"}
          </span>
          <span className="text-[10px] text-neutral-400 block">
            {ozet.beslenmeKayitliGun > 0 ? `kcal (${ozet.beslenmeKayitliGun}g)` : "kayıt yok"}
          </span>
        </div>

        <div className="px-1">
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">
            Ort. Protein
          </span>
          <span className="mt-0.5 text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-50 block">
            {ozet.beslenmeKayitliGun > 0 ? `${ozet.ortProtein}g` : "—"}
          </span>
          <span className="text-[10px] text-neutral-400 tabular-nums block">
            hedef {ozet.hedefProtein}g
          </span>
        </div>
      </div>

      {/* En Çok / En Az Uyum Sağlanan Gün */}
      {(ozet.enIyiGun || ozet.enDusukGun) && (
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
          {ozet.enIyiGun && (
            <span className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/50 px-2.5 py-1">
              En iyi uyum: <strong className="text-neutral-800 dark:text-neutral-200">{ozet.enIyiGun}</strong>
            </span>
          )}
          {ozet.enDusukGun && (
            <span className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/50 px-2.5 py-1">
              En düşük uyum: <strong className="text-neutral-800 dark:text-neutral-200">{ozet.enDusukGun}</strong>
            </span>
          )}
        </div>
      )}

      {/* Gelecek Hafta İçin Tek Kısa Öneri */}
      <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed pt-1 border-t border-neutral-200/70 dark:border-neutral-800">
        {ozet.oneri}
      </p>
    </section>
  );
}
