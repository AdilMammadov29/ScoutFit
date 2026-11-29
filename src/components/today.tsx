import React, { useMemo, useState } from "react";
import { useFit } from "@/lib/store";
import { useOgun } from "@/lib/ogun";
import { useActivity } from "@/lib/activityStore";
import { useIntelligence } from "@/lib/intelligenceStore";
import { profildenHesap } from "@/lib/engine";
import { DietStreakCard } from "./dietStreakCard";
import type { Section } from "./shell";
import { MetabolicSyncCard } from "./metabolicSyncCard";
import { hesaplaMetabolikUyum } from "@/lib/expenditureEngine";
import { DamageControlCard } from "./damageControlCard";
import { analizEtTelafi } from "@/lib/damageControl";
import { IntelligenceInsightsCard } from "./intelligenceInsightsCard";
import { HydrationCard } from "./hydrationCard";
import { calistirKararMotoru } from "@/lib/decisionEngine";
import { WeeklyReportCard } from "./weeklyReportCard";
import {
  Flame,
  BatteryCharging,
  Zap,
  ShieldAlert,
  Footprints,
  Scale,
  X,
  Dumbbell,
} from "lucide-react";

export function TodayView({ git }: { git?: (s: Section) => void }) {
  const profil = useFit((s: any) => s.profil);
  const profilGuncelle = useFit((s: any) => s.profilGuncelle || s.setProfil);
  const antrenmanlar = useFit((s) => s.antrenmanlar);
  const ogunler = useOgun((s) => s.ogunler);

  const [tartiModalAcik, setTartiModalAcik] = useState(false);
  const [yeniKiloInput, setYeniKiloInput] = useState("");

  const { bugunUykuSaat, uykuGuncelle, istatistikleriGetir } = useActivity();
  const istatistik = istatistikleriGetir();

  // Intelligence Store
  const bugunStr = new Date().toISOString().split("T")[0];
  const gunlukSuMl = useIntelligence((s) => s.gunlukSuMl[bugunStr] || 0);
  const hedefSuMl = useIntelligence((s) => s.hedefSuMl || 2750);
  const telafiPlani = useIntelligence((s) => s.telafiPlani);
  const sonYorgunluk = useIntelligence((s) => s.yorgunlukKayitlari[0]);

  // --- Uyku Odaklı Toparlanma Analizi ---
  const toparlanmaDurumu = useMemo(() => {
    const uyku = bugunUykuSaat || 7;
    if (uyku < 6) {
      return {
        seviye: "Düşük",
        skor: 48,
        renk: "text-amber-500",
        bg: "bg-amber-500/10 border-amber-500/20",
        ikon: ShieldAlert,
        baslik: "Sinir Sistemi Yorgun (Rölanti Günü)",
        tavsiye:
          "Kortizol yüksek ve toparlanma eksik. Ağır tükeniş (failure) setlerinden kaçın, RPE 6-7 bandında kal. İştah dalgalanmasını önlemek için su tüketimini artır.",
        antrenmanEtkisi: "Hafif / Toparlanma",
        kaloriAyar: 100,
      };
    }
    if (uyku < 7.5) {
      return {
        seviye: "Dengeli",
        skor: 78,
        renk: "text-blue-500",
        bg: "bg-blue-500/10 border-blue-500/20",
        ikon: BatteryCharging,
        baslik: "Standart Biyolojik Kapasite",
        tavsiye:
          "Kas onarımı büyük ölçüde tamamlandı. Planlanan hacim ve set aralıklarını bozmadan normal çalışma programını sürdür.",
        antrenmanEtkisi: "Standart Hacim",
        kaloriAyar: 0,
      };
    }
    return {
      seviye: "Pik",
      skor: 96,
      renk: "text-emerald-500",
      bg: "bg-emerald-500/10 border-emerald-500/20",
      ikon: Zap,
      baslik: "Tam Sinirsel & Kas Onarımı",
      tavsiye:
        "Derin uyku döngüleri tamamlandı. Ağır bileşik egzersizlerde (Squat, Bench, Row) ağırlık artırmak veya PR zorlamak için en verimli gün.",
      antrenmanEtkisi: "Yüksek Şiddet / PR",
      kaloriAyar: 0,
    };
  }, [bugunUykuSaat]);

  // --- Kalori & Bütçe ---
  const hesap = profil ? profildenHesap(profil) : null;
  const tabanKalori =
    Number(profil?.hedefKalori) ||
    Number(profil?.gunlukKalori) ||
    Number(hesap?.gunlukKalori) ||
    2200;
  
  // Telafi planı devredeyse bütçeyi kıs
  const telafiKesintisi = (telafiPlani && telafiPlani.aktif) ? telafiPlani.gunlukDusulecekKcal : 0;
  const hedefKalori = Math.max(1300, tabanKalori + toparlanmaDurumu.kaloriAyar - telafiKesintisi);

  // Alınan Besinler (Kalori & Protein)
  const { alinanKalori, alinanProtein } = useMemo(() => {
    if (!Array.isArray(ogunler) || ogunler.length === 0) return { alinanKalori: 0, alinanProtein: 0 };
    return ogunler
      .filter((o) => !o.tarih || o.tarih.startsWith(bugunStr))
      .reduce(
        (acc, o) => ({
          alinanKalori: acc.alinanKalori + (Number(o.kalori) || 0),
          alinanProtein: acc.alinanProtein + (Number(o.protein) || 0),
        }),
        { alinanKalori: 0, alinanProtein: 0 }
      );
  }, [ogunler, bugunStr]);

  const hedefProtein = Math.round((profil?.kilo || 75) * 1.8);
  const adimYakilan = Math.round((istatistik.gunlukAdim || 0) * 0.04);
  const antrenmanYakilan = useMemo(() => {
    if (!antrenmanlar || !Array.isArray(antrenmanlar)) return 0;
    return antrenmanlar
      .filter((a: any) => !a.tarih || a.tarih.startsWith(bugunStr))
      .reduce((toplam: number, a: any) => toplam + (Number(a.yakilanKalori) || (Number(a.sureDk) || 0) * 6), 0);
  }, [antrenmanlar, bugunStr]);

  const toplamYakilan = adimYakilan + antrenmanYakilan;
  const kalanKalori = Math.max(0, hedefKalori - alinanKalori + toplamYakilan);
  const kaloriYuzdesi = Math.min(100, Math.round((alinanKalori / (hedefKalori + toplamYakilan)) * 100));

  // --- Kilo Geçmişi ---
  const kiloGecmisi = useMemo(() => {
    if (profil?.kiloGecmisi && Array.isArray(profil.kiloGecmisi)) {
      return profil.kiloGecmisi;
    }
    if (profil?.kilo) {
      return [{ id: "init", kilo: profil.kilo, tarih: bugunStr }];
    }
    return [];
  }, [profil, bugunStr]);

  // --- ScoutFit Decision Engine (Merkezi Karar Motoru) ---
  const gunlukKararlar = useMemo(() => {
    return calistirKararMotoru({
      uykuSaat: bugunUykuSaat || 7,
      alinanKalori,
      hedefKalori,
      alinanProtein,
      hedefProtein,
      suTuketimiMl: gunlukSuMl,
      hedefSuMl,
      sonYorgunluk,
      telafiPlani,
      kiloGecmisi,
    });
  }, [
    bugunUykuSaat,
    alinanKalori,
    hedefKalori,
    alinanProtein,
    hedefProtein,
    gunlukSuMl,
    hedefSuMl,
    sonYorgunluk,
    telafiPlani,
    kiloGecmisi,
  ]);

  const syncVeri = useMemo(() => {
    return hesaplaMetabolikUyum(tabanKalori, profil?.hedef || "kilo_ver", kiloGecmisi);
  }, [tabanKalori, profil?.hedef, kiloGecmisi]);

  const damageControlAnaliz = useMemo(() => {
    return analizEtTelafi(hedefKalori, alinanKalori);
  }, [hedefKalori, alinanKalori]);

  const handleKiloKaydet = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(yeniKiloInput);
    if (!val || val < 35 || val > 250) return;

    if (typeof profilGuncelle === "function" && profil) {
      const yeniKayit = { id: Math.random().toString(36).substring(2, 9), kilo: val, tarih: bugunStr };
      const eskiGecmis = Array.isArray(profil.kiloGecmisi) ? profil.kiloGecmisi : [];
      profilGuncelle({
        ...profil,
        kilo: val,
        kiloGecmisi: [...eskiGecmis, yeniKayit],
      });
    }
    setTartiModalAcik(false);
    setYeniKiloInput("");
  };

  const DurumIkonu = toparlanmaDurumu.ikon;

  return (
    <div className="space-y-5 pb-16 font-sans text-neutral-900 dark:text-neutral-100">
      {/* 1. ÜST BAŞLIK & TARTI BUTONU */}
      <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
            Fitness Intelligence Dashboard
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
            Bugün
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setTartiModalAcik(true)}
          className="flex items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:border-neutral-400 transition-colors shadow-xs"
        >
          <Scale className="w-3.5 h-3.5 text-neutral-500" />
          <span>Tartı Gir {profil?.kilo ? `(${profil.kilo} kg)` : ""}</span>
        </button>
      </div>

      {/* 2. MERKEZİ KARAR MOTORU KARTI (AI INSIGHTS) */}
      <IntelligenceInsightsCard
        insights={gunlukKararlar}
        onAksiyon={(tip) => {
          if (tip === "tarti_gir") setTartiModalAcik(true);
          if (tip === "antrenman_dusur" && git) git("train" as any);
          if (tip === "protein_al" && git) git("meals");
        }}
      />

      {/* 3. MERKEZİ PANEL: TOPARLANMA VE UYKU */}
      <div className="rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white dark:bg-neutral-900/60 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 dark:border-neutral-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${toparlanmaDurumu.bg}`}>
              <DurumIkonu className={`w-4 h-4 ${toparlanmaDurumu.renk}`} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-semibold uppercase text-neutral-400">
                  Hazırlık Skoru
                </span>
                <span className={`text-xs font-bold ${toparlanmaDurumu.renk}`}>
                  %{toparlanmaDurumu.skor} • {toparlanmaDurumu.seviye}
                </span>
              </div>
              <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 mt-0.5">
                {toparlanmaDurumu.baslik}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto bg-neutral-100 dark:bg-neutral-800/50 p-1 rounded-xl">
            {[5, 6, 7, 8, 9].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => uykuGuncelle(s)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                  (bugunUykuSaat || 7) === s
                    ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 shadow-sm"
                    : "text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                }`}
              >
                {s === 9 ? "9+" : `${s}s`}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="rounded-xl bg-neutral-50 dark:bg-neutral-950/40 p-3.5 border border-neutral-100 dark:border-neutral-800/60 space-y-1">
            <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider block">
              Antrenman Şiddet Hedefi
            </span>
            <span className="text-xs font-bold text-neutral-900 dark:text-neutral-200 block">
              {toparlanmaDurumu.antrenmanEtkisi}
            </span>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {toparlanmaDurumu.tavsiye}
            </p>
          </div>

          <div className="rounded-xl bg-neutral-50 dark:bg-neutral-950/40 p-3.5 border border-neutral-100 dark:border-neutral-800/60 space-y-1">
            <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-wider block">
              Metabolik Etki
            </span>
            <span className="text-xs font-bold text-neutral-900 dark:text-neutral-200 block">
              {toparlanmaDurumu.kaloriAyar > 0 ? `+${toparlanmaDurumu.kaloriAyar} kcal Eklendi` : "Normal Kalori Dengesi"}
            </span>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {toparlanmaDurumu.kaloriAyar > 0
                ? "Yetersiz uyku nedeniyle açlık hormonu artabilir; bütçen korumaya alındı."
                : "Metabolik ritim stabil. Protein ve kalori hedeflerine odaklanabilirsin."}
            </p>
          </div>
        </div>
      </div>

      {/* 4. METABOLİK KALİBRASYON / TARTI UYARISI */}
      <MetabolicSyncCard syncVeri={syncVeri} />

      {/* 5. İKİLİ IZGARA: KALORİ & ADIM / HİDRASYON */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
        {/* SOL SÜTUN: Enerji Dengesi & Kas Koruma */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white dark:bg-neutral-900/60 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800/80">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950">
                  <Flame className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                  Enerji Dengesi
                </h2>
              </div>
              {git && (
                <button
                  type="button"
                  onClick={() => git("meals")}
                  className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 hover:underline"
                >
                  + Yemek Ekle
                </button>
              )}
            </div>

            <div className="py-2 text-center">
              <span className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider">
                Kalan Kalori
              </span>
              <div className="mt-1 flex items-baseline justify-center gap-1.5">
                <span className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums text-neutral-900 dark:text-neutral-50">
                  {kalanKalori.toLocaleString()}
                </span>
                <span className="text-xs font-semibold text-neutral-400">kcal</span>
              </div>

              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    kaloriYuzdesi > 100 ? "bg-rose-500" : "bg-neutral-900 dark:bg-neutral-100"
                  }`}
                  style={{ width: `${Math.min(100, kaloriYuzdesi)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800/80 text-center">
              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-950/40 p-2 border border-neutral-100 dark:border-neutral-800/50">
                <span className="text-[10px] text-neutral-400 font-medium block">Hedef</span>
                <span className="mt-0.5 text-xs font-bold tabular-nums text-neutral-800 dark:text-neutral-200">
                  {hedefKalori}
                </span>
              </div>
              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-950/40 p-2 border border-neutral-100 dark:border-neutral-800/50">
                <span className="text-[10px] text-neutral-400 font-medium block">Alınan</span>
                <span className="mt-0.5 text-xs font-bold tabular-nums text-neutral-800 dark:text-neutral-200">
                  {alinanKalori}
                </span>
              </div>
              <div className="rounded-xl bg-neutral-50 dark:bg-neutral-950/40 p-2 border border-neutral-100 dark:border-neutral-800/50">
                <span className="text-[10px] text-neutral-400 font-medium block">Yakılan</span>
                <span className="mt-0.5 text-xs font-bold tabular-nums text-neutral-800 dark:text-neutral-200">
                  {toplamYakilan}
                </span>
              </div>
            </div>

            {/* Kas Koruma: Protein Göstergesi */}
            <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <Dumbbell className="w-3.5 h-3.5 text-neutral-400" />
                <span className="font-semibold text-neutral-700 dark:text-neutral-300">Protein Takibi</span>
              </div>
              <span className="font-mono text-neutral-500">
                <strong className="text-neutral-900 dark:text-neutral-100">{alinanProtein}g</strong> / {hedefProtein}g
              </span>
            </div>
          </div>

          <DamageControlCard analiz={damageControlAnaliz} />
        </div>

        {/* SAĞ SÜTUN: Adım, Hidrasyon & Alışkanlık */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white dark:bg-neutral-900/60 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800/80 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950">
                  <Footprints className="w-4 h-4" />
                </div>
                <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                  Adım & Hareket
                </h2>
              </div>
              <span className="text-[11px] font-mono text-neutral-400">
                {istatistik.gunlukKm} km
              </span>
            </div>

            <div className="py-1 text-center">
              <div className="flex items-baseline justify-center gap-1.5">
                <span className="text-3xl font-extrabold tracking-tight tabular-nums text-neutral-900 dark:text-neutral-50">
                  {istatistik.gunlukAdim.toLocaleString()}
                </span>
                <span className="text-xs font-semibold text-neutral-400">/ 10,000</span>
              </div>
            </div>
          </div>

          <HydrationCard />
          <DietStreakCard />
        </div>
      </div>

      {/* HIZLI TARTI MODAL */}
      {tartiModalAcik && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-xs rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-neutral-400" />
                <span className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                  Tartı Kaydı
                </span>
              </div>
              <button
                type="button"
                onClick={() => setTartiModalAcik(false)}
                className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleKiloKaydet} className="space-y-3">
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  placeholder={profil?.kilo ? `${profil.kilo}` : "85.0"}
                  value={yeniKiloInput}
                  onChange={(e) => setYeniKiloInput(e.target.value)}
                  className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50 px-3 py-2 text-base font-mono text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
                  autoFocus
                />
                <span className="absolute right-3.5 top-2.5 text-xs font-mono text-neutral-400">
                  kg
                </span>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-neutral-900 dark:bg-neutral-100 py-2.5 text-xs font-bold text-white dark:text-neutral-950 hover:opacity-90 transition-opacity"
              >
                Kaydet & Senkronize Et
              </button>
            </form>
       {/* HIZLI TARTI MODAL KAPANISI */}
          </div>
        </div>
      )}

      {/* 6. HAFTALIK BİYOLOJİK RAPOR KARTI */}
      <WeeklyReportCard />
    </div>
  );
}