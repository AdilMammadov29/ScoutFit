import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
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
    <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 font-sans">
      <button
        type="button"
        onClick={() => setAcik(!acik)}
        className="flex w-full items-center justify-between text-left"
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Uyku, Adım ve Su Ortalaması
          </span>
          <span className="rounded-md bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 text-[11px] font-medium tabular-nums text-neutral-600 dark:text-neutral-300">
            %{rapor.basariPuani}
          </span>
        </div>

        <span className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400">
          {acik ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {acik && (
        <div className="mt-3 pt-3 border-t border-neutral-200 dark:border-neutral-800 space-y-3">
          <div className="grid grid-cols-3 divide-x divide-neutral-200 dark:divide-neutral-800">
            <div className="pr-3">
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">
                Ort. Uyku
              </span>
              <span className="mt-0.5 text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-100 block">
                {rapor.ortalamaUyku} saat
              </span>
            </div>

            <div className="px-3">
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">
                Ort. Adım
              </span>
              <span className="mt-0.5 text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-100 block">
                {rapor.ortalamaGunlukAdim.toLocaleString()}
              </span>
            </div>

            <div className="pl-3">
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">
                Su Uyumu
              </span>
              <span className="mt-0.5 text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-100 block">
                %{rapor.suUyumYuzdesi}
              </span>
            </div>
          </div>

          <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
            {rapor.aiYorumu}
          </p>
        </div>
      )}
    </section>
  );
}
