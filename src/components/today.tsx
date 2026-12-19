import React, { useEffect, useMemo, useState } from "react";
import { useFit, bosTakipKaydiMi } from "@/lib/store";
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
import { CaffeineCard } from "./caffeineCard";
import { adimdanKalori } from "@/lib/stepCalories";
import { useSettingsStore } from "@/lib/settingsStore";
import { geriAlGoster } from "@/lib/undoStore";
import { calistirKararMotoru } from "@/lib/decisionEngine";
import { WeeklyReportCard } from "./weeklyReportCard";
import { WeeklySmartSummaryCard } from "./weeklySmartSummaryCard";
import { Scale, X, Plus } from "lucide-react";

function ProgressRing({
  value,
  size = 112,
  strokeWidth = 9,
  colorClass = "stroke-neutral-900 dark:stroke-white",
  children,
}: {
  value: number;
  size?: number;
  strokeWidth?: number;
  colorClass?: string;
  children?: React.ReactNode;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-neutral-200/80 dark:stroke-neutral-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={`${colorClass} transition-all duration-500 ease-out`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {children}
      </div>
    </div>
  );
}

export function TodayView({ git }: { git?: (s: Section) => void }) {
  const profil = useFit((s: any) => s.profil);
  const profilGuncelle = useFit((s: any) => s.profilGuncelle || s.setProfil);
  const antrenmanlar = useFit((s) => s.antrenmanlar);
  const ogunler = useOgun((s) => s.ogunler);

  const [tartiModalAcik, setTartiModalAcik] = useState(false);
  const stepTracking = useSettingsStore((s) => s.settings.stepTracking);
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const adimGuncelle = useActivity((s) => s.adimGuncelle);
  const [yeniKiloInput, setYeniKiloInput] = useState("");

  const { bugunUykuSaat, uykuGuncelle, istatistikleriGetir } = useActivity();
  const istatistik = istatistikleriGetir();

  // Intelligence Store
  const bugunStr = new Date().toISOString().split("T")[0];
  const bugunEtiket = useMemo(() => {
    return new Date().toLocaleDateString("tr-TR", {
      day: "numeric",
      month: "long",
      weekday: "long",
    });
  }, []);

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
        renk: "text-neutral-600 dark:text-neutral-400",
        ringRenk: "stroke-neutral-400 dark:stroke-neutral-500",
        baslik: "Yorgun",
        tavsiye: "Ağır setleri azaltıp su tüketimini yüksek tut.",
        antrenmanEtkisi: "Hafif Tempo",
        kaloriAyar: 100,
      };
    }
    if (uyku < 7.5) {
      return {
        seviye: "Normal",
        skor: 78,
        renk: "text-neutral-700 dark:text-neutral-300",
        ringRenk: "stroke-emerald-600 dark:stroke-emerald-500",
        baslik: "Dengeli",
        tavsiye: "Planladığın antrenman programına normal şekilde devam edebilirsin.",
        antrenmanEtkisi: "Normal Tempo",
        kaloriAyar: 0,
      };
    }
    return {
      seviye: "İyi",
      skor: 96,
      renk: "text-emerald-600 dark:text-emerald-400",
      ringRenk: "stroke-emerald-600 dark:stroke-emerald-500",
      baslik: "Dinç",
      tavsiye: "Ana hareketlerde ağırlık veya tekrar artışı deneyebilirsin.",
      antrenmanEtkisi: "Tam Tempo",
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

  const telafiKesintisi = telafiPlani && telafiPlani.aktif ? telafiPlani.gunlukDusulecekKcal : 0;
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
  const proteinYuzdesi = Math.min(100, Math.round((alinanProtein / Math.max(1, hedefProtein)) * 100));

  // Hiç adım atılmadan kapatılmış boş pedometre/GPS başlatma kaydı varsa temizle
  useEffect(() => {
    if (!Array.isArray(antrenmanlar) || antrenmanlar.length === 0) return;
    const bosKayitlar = antrenmanlar.filter((a) => bosTakipKaydiMi(a));
    if (bosKayitlar.length > 0) {
      const sil = useFit.getState().silAntrenman;
      bosKayitlar.forEach((k) => sil(k.id));
    }
  }, [antrenmanlar]);

  const adimYakilan = adimdanKalori(istatistik.gunlukAdim || 0, profil?.kilo);
  const antrenmanYakilan = useMemo(() => {
    if (!antrenmanlar || !Array.isArray(antrenmanlar)) return 0;
    return antrenmanlar
      .filter((a: any) => !bosTakipKaydiMi(a) && (!a.tarih || a.tarih.startsWith(bugunStr)))
      .reduce((toplam: number, a: any) => {
        if (typeof a.yakilanKalori === "number" && Number.isFinite(a.yakilanKalori)) {
          return toplam + Math.max(0, a.yakilanKalori);
        }
        const pedometreEslesme =
          typeof a.hareketler === "string"
            ? a.hareketler.match(/^Pedometre Takibi:.*?·\s*(\d+)\s*kcal\b/i)
            : null;
        if (pedometreEslesme) {
          return toplam + (Number(pedometreEslesme[1]) || 0);
        }
        return toplam + (Number(a.sureDk) || 0) * 6;
      }, 0);
  }, [antrenmanlar, bugunStr]);

  const toplamYakilan = adimYakilan + antrenmanYakilan;
  const kalanKalori = Math.max(0, hedefKalori - alinanKalori + toplamYakilan);
  const kaloriYuzdesi = Math.min(100, Math.round((alinanKalori / Math.max(1, hedefKalori + toplamYakilan)) * 100));
  const adimYuzdesi = Math.min(100, Math.round(((istatistik.gunlukAdim || 0) / 10000) * 100));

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

  // --- ScoutFit Decision Engine ---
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

  return (
    <div className="space-y-4 pb-12 font-sans text-neutral-900 dark:text-neutral-100">
      {/* 1. ÜST BAŞLIK & TARTI BUTONU */}
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {bugunEtiket}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 mt-0.5">
            Bugün
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setTartiModalAcik(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors"
        >
          <Scale className="w-3.5 h-3.5 text-neutral-400" />
          <span>{profil?.kilo ? `${profil.kilo} kg` : "Tartı Gir"}</span>
        </button>
      </div>

      {/* 2. ÖZET KARTLAR */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
        {/* KART 1: TOPARLANMA & UYKU */}
        <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 flex flex-col justify-between gap-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Toparlanma
            </span>
            <span className={`text-xs font-semibold ${toparlanmaDurumu.renk}`}>
              {toparlanmaDurumu.seviye}
            </span>
          </div>

          <div className="flex flex-col items-center py-0.5">
            <ProgressRing value={toparlanmaDurumu.skor} size={92} strokeWidth={8} colorClass={toparlanmaDurumu.ringRenk}>
              <span className="text-xl font-bold tracking-tight tabular-nums text-neutral-900 dark:text-neutral-50">
                %{toparlanmaDurumu.skor}
              </span>
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                {toparlanmaDurumu.baslik}
              </span>
            </ProgressRing>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
              <span>Uyku</span>
              <span className="font-medium text-neutral-700 dark:text-neutral-300">
                {bugunUykuSaat === 9 ? "9+ saat" : `${bugunUykuSaat || 7} saat`}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1 rounded-lg bg-neutral-100 dark:bg-neutral-950 p-1">
              {[5, 6, 7, 8, 9].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => uykuGuncelle(s)}
                  className={`py-1 text-[11px] font-medium rounded-md transition-colors ${
                    (bugunUykuSaat || 7) === s
                      ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white"
                      : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  {s === 9 ? "9+" : `${s}s`}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* KART 2: KALORİ */}
        <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 flex flex-col justify-between gap-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Kalori
            </span>
            {git && (
              <button
                type="button"
                onClick={() => git("meals")}
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 hover:bg-neutral-100 dark:hover:bg-neutral-800 px-2.5 py-1 text-[11px] font-medium text-neutral-800 dark:text-neutral-100 transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>Ekle</span>
              </button>
            )}
          </div>

          <div className="flex flex-col items-center py-0.5">
            <ProgressRing
              value={kaloriYuzdesi}
              size={92}
              strokeWidth={8}
              colorClass={kaloriYuzdesi > 100 ? "stroke-rose-500" : "stroke-neutral-900 dark:stroke-neutral-100"}
            >
              <span className="text-xl font-bold tracking-tight tabular-nums text-neutral-900 dark:text-neutral-50">
                {kalanKalori.toLocaleString()}
              </span>
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                kcal kaldı
              </span>
            </ProgressRing>
          </div>

          <div className="grid grid-cols-3 divide-x divide-neutral-200/70 dark:divide-neutral-800 text-center pt-1">
            <div className="pr-2">
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block">Hedef</span>
              <span className="text-xs font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                {hedefKalori}
              </span>
            </div>
            <div className="px-2">
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block">Alınan</span>
              <span className="text-xs font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                {alinanKalori}
              </span>
            </div>
            <div className="pl-2">
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block">Yakılan</span>
              <span className="text-xs font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                {toplamYakilan}
              </span>
            </div>
          </div>
        </section>

        {/* KART 3: ADIM & PROTEİN */}
        <section className="col-span-2 md:col-span-1 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 flex flex-col justify-between gap-4">
          {/* Adım */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Adım
              </span>
              <span className="text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
                {istatistik.gunlukKm} km
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tracking-tight tabular-nums text-neutral-900 dark:text-neutral-50">
                {istatistik.gunlukAdim.toLocaleString()}
              </span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">/ 10.000</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
              <div
                className="h-full rounded-full bg-neutral-900 dark:bg-white transition-all duration-500"
                style={{ width: `${adimYuzdesi}%` }}
              />
            </div>
          </div>

          <div className="border-t border-neutral-200/70 dark:border-neutral-800" />

          {/* Protein */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Protein
              </span>
              <span className="text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
                %{proteinYuzdesi}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tracking-tight tabular-nums text-neutral-900 dark:text-neutral-50">
                {alinanProtein}g
              </span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">/ {hedefProtein}g</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${proteinYuzdesi}%` }}
              />
            </div>
          </div>
        </section>
      </div>

      {/* 3. GÜNLÜK NOTLAR ŞERİDİ */}
      <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3.5 grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 dark:divide-neutral-800">
        <div className="pb-2.5 sm:pb-0 sm:pr-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              Antrenman
            </span>
            <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              {toparlanmaDurumu.antrenmanEtkisi}
            </span>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed mt-1">
            {toparlanmaDurumu.tavsiye}
          </p>
        </div>

        <div className="pt-2.5 sm:pt-0 sm:pl-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              Kalori
            </span>
            <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              {toparlanmaDurumu.kaloriAyar > 0
                ? `+${toparlanmaDurumu.kaloriAyar} kcal`
                : "Normal hedef"}
            </span>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed mt-1">
            {toparlanmaDurumu.kaloriAyar > 0
              ? "Az uyku nedeniyle günlük hedefe küçük bir pay eklendi."
              : "Günlük kalori ve protein hedefine normal şekilde devam et."}
          </p>
        </div>
      </section>

      {/* 4. MERKEZİ KARAR MOTORU KARTI */}
      <IntelligenceInsightsCard
        insights={gunlukKararlar}
        onAksiyon={(tip) => {
          if (tip === "tarti_gir") setTartiModalAcik(true);
          if (tip === "antrenman_dusur" && git) git("train" as any);
          if (tip === "protein_al" && git) git("meals");
        }}
      />

      {/* 5. METABOLİK KALİBRASYON / TARTI UYARISI */}
      <MetabolicSyncCard syncVeri={syncVeri} />

      {/* 6. ALT KARTLAR: HİDRASYON, SERİ & TELAFİ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
        <div className="space-y-4">
          <HydrationCard />
          <CaffeineCard />
          <DamageControlCard analiz={damageControlAnaliz} />
        </div>
        <div className="space-y-4">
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
                <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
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
                className="w-full rounded-xl bg-neutral-900 dark:bg-neutral-100 py-2.5 text-xs font-semibold text-white dark:text-neutral-950 hover:opacity-90 transition-opacity"
              >
                Kaydet
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 7. HAFTALIK OTOMATİK AKILLI ÖZET & RAPOR KARTLARI */}
      <WeeklySmartSummaryCard />
      <WeeklyReportCard />
    </div>
  );
}


