import React, { useState } from "react";
import { Award, ChevronDown, ChevronUp, Sparkles, TrendingDown, TrendingUp, Moon, Droplet, Footprints } from "lucide-react";
import { olusturHaftalikRapor } from "@/lib/weeklyReportEngine";
import { useActivity } from "@/lib/activityStore";
import { useIntelligence } from "@/lib/intelligenceStore";
import { useFit } from "@/lib/store";

export function WeeklyReportCard() {
  const [acik, setAcik] = useState(false);
  const { istatistikleriGetir, bugunUykuSaat } = useActivity();
  const profil = useFit((s: any) => s.profil);
  const hedefSuMl = useIntelligence((s) => s.hedefSuMl || 2750);
  const gunlukSuMl = useIntelligence((s) => s.gunlukSuMl);

  const istatistik = istatistikleriGetir();

  // Son 7 günün su toplamını al
  const haftalikSuToplam = Object.values(gunlukSuMl).slice(-7).reduce((a, b) => a + b, 0);

  const rapor = olusturHaftalikRapor({
    haftalikAdim: istatistik.haftalikAdim || 45000,
    haftalikSuMl: haftalikSuToplam || 15000,
    hedefSuMl,
    ortalamaUyku: bugunUykuSaat || 7,
    kiloGecmisi: Array.isArray(profil?.kiloGecmisi) ? profil.kiloGecmisi : [],
  });

  return (
    <div className="rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white dark:bg-neutral-900/60 p-4 font-sans shadow-sm space-y-3">
      <div className="flex items-center justify-between cursor-pointer" onClick={() => setAcik(!acik)}>
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
            <Award className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                Haftalık Biyolojik Rapor
              </span>
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.2 text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                %{rapor.basariPuani} Uyum
              </span>
            </div>
            <span className="text-[10px] font-mono text-neutral-400">
              Son 7 günün genel özeti
            </span>
          </div>
        </div>

        <button type="button" className="text-neutral-400 hover:text-neutral-200 p-1">
          {acik ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {acik && (
        <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800/80 space-y-3 animate-in fade-in duration-200">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-neutral-50 dark:bg-neutral-950/40 p-2 border border-neutral-100 dark:border-neutral-800/50">
              <div className="flex items-center justify-center gap-1 text-[10px] text-neutral-400">
                <Moon className="w-3 h-3" />
                <span>Ort. Uyku</span>
              </div>
              <span className="mt-0.5 text-xs font-bold tabular-nums text-neutral-800 dark:text-neutral-200 block">
                {rapor.ortalamaUyku} saat
              </span>
            </div>

            <div className="rounded-xl bg-neutral-50 dark:bg-neutral-950/40 p-2 border border-neutral-100 dark:border-neutral-800/50">
              <div className="flex items-center justify-center gap-1 text-[10px] text-neutral-400">
                <Footprints className="w-3 h-3" />
                <span>Ort. Adım</span>
              </div>
              <span className="mt-0.5 text-xs font-bold tabular-nums text-neutral-800 dark:text-neutral-200 block">
                {rapor.ortalamaGunlukAdim.toLocaleString()}
              </span>
            </div>

            <div className="rounded-xl bg-neutral-50 dark:bg-neutral-950/40 p-2 border border-neutral-100 dark:border-neutral-800/50">
              <div className="flex items-center justify-center gap-1 text-[10px] text-neutral-400">
                <Droplet className="w-3 h-3" />
                <span>Su Uyumu</span>
              </div>
              <span className="mt-0.5 text-xs font-bold tabular-nums text-neutral-800 dark:text-neutral-200 block">
                %{rapor.suUyumYuzdesi}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-neutral-900 text-white dark:bg-neutral-950 p-3 text-xs leading-relaxed space-y-1">
            <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-[11px]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Değerlendirmesi</span>
            </div>
            <p className="text-neutral-300 text-[11px]">{rapor.aiYorumu}</p>
          </div>
        </div>
      )}
    </div>
  );
}