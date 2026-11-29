import React, { useState } from "react";
import { Activity, Check, ArrowRight, Scale, X } from "lucide-react";
import { MetabolicSyncResult } from "@/lib/expenditureEngine";
import { useFit } from "@/lib/store";

interface Props {
  syncVeri: MetabolicSyncResult;
}

export function MetabolicSyncCard({ syncVeri }: Props) {
  const profil = useFit((s: any) => s.profil);
  const profilGuncelle = useFit((s: any) => s.profilGuncelle || s.setProfil);

  const [onaylandi, setOnaylandi] = useState(false);
  const [tartiModalAcik, setTartiModalAcik] = useState(false);
  const [girilenKilo, setGirilenKilo] = useState("");

  if (onaylandi) return null;

  // Bütçe kalibrasyonunu kaydet
  const handleButceGuncelle = () => {
    if (typeof profilGuncelle === "function" && profil) {
      profilGuncelle({
        ...profil,
        gunlukKalori: syncVeri.onerilenButce,
        hedefKalori: syncVeri.onerilenButce,
      });
    }
    setOnaylandi(true);
  };

  // Yeni tartı kaydı ekle
  const handleKiloKaydet = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(girilenKilo);
    if (!parsed || parsed <= 30 || parsed >= 250) return;

    if (typeof profilGuncelle === "function" && profil) {
      const bugunStr = new Date().toISOString().split("T")[0];
      const eskiGecmis = profil.kiloGecmisi || [];
      const yeniGecmis = [...eskiGecmis, { kilo: parsed, tarih: bugunStr }];

      profilGuncelle({
        ...profil,
        kilo: parsed,
        kiloGecmisi: yeniGecmis,
      });
    }
    setTartiModalAcik(false);
    setGirilenKilo("");
  };

  // 1. Durum: Kalori Adaptasyonu Önerisi (Asıl Mühendislik Kartı)
  if (syncVeri.durum === "adaptasyon_oner") {
    return (
      <div className="rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-neutral-900 text-white p-4 font-sans space-y-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block leading-tight">
                Akıllı Metabolik Kalibrasyon
              </span>
              <span className="text-xs font-bold text-white">
                Bütçe Güncelleme Önerisi
              </span>
            </div>
          </div>
          <span className="inline-flex items-center rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400 font-mono">
            {syncVeri.farkKalori > 0 ? `+${syncVeri.farkKalori}` : syncVeri.farkKalori} kcal
          </span>
        </div>

        <p className="text-[12px] text-neutral-300 leading-relaxed">
          {syncVeri.sebep}
        </p>

        <div className="flex items-center justify-between pt-1 border-t border-neutral-800 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-neutral-400 line-through tabular-nums font-mono">
              {syncVeri.mevcutButce} kcal
            </span>
            <ArrowRight className="w-3 h-3 text-neutral-500" />
            <span className="text-emerald-400 font-bold tabular-nums font-mono">
              {syncVeri.onerilenButce} kcal
            </span>
          </div>

          <button
            type="button"
            onClick={handleButceGuncelle}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-semibold transition-all active:scale-95"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Onayla</span>
          </button>
        </div>
      </div>
    );
  }

  // 2. Durum: Tartı Hatırlatma (Kullanıcı 7+ gündür tartılmadıysa zarif bir dürtme)
  if (syncVeri.durum === "tarti_hatirlat") {
    return (
      <>
        <div className="flex items-center justify-between rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 p-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
              <Scale className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 block leading-tight">
                Tartı Kontrolü
              </span>
              <span className="text-[11px] text-neutral-400 leading-none">
                Son tartının üzerinden {syncVeri.gecenGun} gün geçti.
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setTartiModalAcik(true)}
            className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 px-3 py-1.5 rounded-lg transition-colors"
          >
            Tartı Gir
          </button>
        </div>

        {/* Hızlı Tartı Modal */}
        {tartiModalAcik && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
            <div className="w-full max-w-xs rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                  Sabah Tartısı
                </span>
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
                    placeholder="Örn: 84.5"
                    value={girilenKilo}
                    onChange={(e) => setGirilenKilo(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50 px-3 py-2 text-sm font-mono text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-400"
                    autoFocus
                  />
                  <span className="absolute right-3 top-2.5 text-xs text-neutral-400 font-mono">
                    kg
                  </span>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-neutral-900 dark:bg-neutral-100 py-2 text-xs font-bold text-white dark:text-neutral-950 hover:opacity-90 transition-opacity"
                >
                  Kaydet
                </button>
              </form>
            </div>
          </div>
        )}
      </>
    );
  }

  // Normal ve güncel durumda hiçbir şey gösterme (Ekranı temiz tut)
  return null;
}