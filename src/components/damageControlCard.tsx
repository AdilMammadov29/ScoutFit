import React, { useState } from "react";
import { ShieldAlert, Check, ShieldCheck } from "lucide-react";
import { DamageControlAnalysis } from "@/lib/damageControl";
import { useFit } from "@/lib/store";

interface Props {
  analiz: DamageControlAnalysis;
}

export function DamageControlCard({ analiz }: Props) {
  const profil = useFit((s: any) => s.profil);
  const setProfil = useFit((s: any) => s.setProfil);
  const profilGuncelle = useFit((s: any) => s.profilGuncelle);

  const [uygulandi, setUygulandi] = useState(false);

  if (!analiz.aktifMi) return null;

  const mevcutHedef = Number(profil?.hedefKalori || profil?.gunlukKalori || 2200);
  const dusulecek = Number(analiz.gunlukTelafiKcal) || 100;
  const yeniHedef = Math.max(1300, mevcutHedef - dusulecek);

  const handleHaftayaYay = () => {
    const guncelVeri = {
      ...profil,
      hedefKalori: yeniHedef,
      gunlukKalori: yeniHedef,
    };

    if (typeof setProfil === "function") {
      setProfil(guncelVeri);
    } else if (typeof profilGuncelle === "function") {
      profilGuncelle(guncelVeri);
    }

    setUygulandi(true);
  };

  if (uygulandi) {
    return (
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 font-sans space-y-1.5">
        <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Telafi Planı Uygulandı
          </span>
        </div>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
          Bugünkü <strong>+{analiz.fazlalikKcal} kcal</strong> fazlalık sonraki <strong>{analiz.telafiGunSayisi} güne</strong> bölündü ({mevcutHedef} → {yeniHedef} kcal).
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 font-sans space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
          {analiz.fazlalikKcal > 0 ? "Günlük Hedef Aşıldı" : "Hedefe Yaklaşıldı"}
        </span>

        {analiz.fazlalikKcal > 0 && (
          <span className="text-xs font-mono font-semibold text-neutral-600 dark:text-neutral-300">
            +{analiz.fazlalikKcal} kcal
          </span>
        )}
      </div>

      <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
        {analiz.aksamOnerisi}
      </p>

      {analiz.fazlalikKcal > 0 && (
        <div className="flex items-center justify-between pt-2 border-t border-neutral-200 dark:border-neutral-800 text-xs">
          <div className="flex flex-col">
            <span className="text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
              Sonraki {analiz.telafiGunSayisi} gün:
            </span>
            <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
              {mevcutHedef} → {yeniHedef} kcal (-{dusulecek}/gün)
            </span>
          </div>

          <button
            type="button"
            onClick={handleHaftayaYay}
            className="flex items-center gap-1.5 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 px-3 py-1.5 text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Güne Böl</span>
          </button>
        </div>
      )}
    </div>
  );
}