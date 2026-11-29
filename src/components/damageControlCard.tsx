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
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 font-sans space-y-2">
        <div className="flex items-center gap-2 text-emerald-400">
          <ShieldCheck className="w-5 h-5 shrink-0" />
          <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
            Akıllı Telafi Devreye Alındı
          </span>
        </div>
        <p className="text-[12px] text-neutral-600 dark:text-neutral-300 leading-relaxed">
          Bugünkü <strong>+{analiz.fazlalikKcal} kcal</strong> fazlalık önümüzdeki <strong>{analiz.telafiGunSayisi} güne</strong> yayıldı. Günlük kalori hedefin <strong>{mevcutHedef} ➔ {yeniHedef} kcal</strong> olarak güncellendi.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 dark:bg-amber-500/10 p-4 font-sans space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/20 text-amber-500">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-amber-600 dark:text-amber-400 block leading-tight">
              Hasar Kontrolü & Akıllı Telafi
            </span>
            <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
              {analiz.fazlalikKcal > 0 ? "Bütçe Aşıldı — Panik Yok" : "Bütçe Sınırına Yaklaşıldı"}
            </span>
          </div>
        </div>

        {analiz.fazlalikKcal > 0 && (
          <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-mono font-bold text-amber-600 dark:text-amber-400">
            +{analiz.fazlalikKcal} kcal
          </span>
        )}
      </div>

      <p className="text-[12px] text-neutral-600 dark:text-neutral-300 leading-relaxed">
        {analiz.aksamOnerisi}
      </p>

      {analiz.fazlalikKcal > 0 && (
        <div className="flex items-center justify-between pt-2 border-t border-amber-500/20 text-xs">
          <div className="flex flex-col">
            <span className="text-[11px] font-semibold text-neutral-900 dark:text-neutral-100">
              Sonraki {analiz.telafiGunSayisi} gün boyunca:
            </span>
            <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
              {mevcutHedef} ➔ {yeniHedef} kcal (-{dusulecek}/gün)
            </span>
          </div>

          <button
            type="button"
            onClick={handleHaftayaYay}
            className="flex items-center gap-1.5 rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 px-3 py-1.5 text-xs font-semibold hover:opacity-90 transition-opacity active:scale-95"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Telafiyi Yay</span>
          </button>
        </div>
      )}
    </div>
  );
}