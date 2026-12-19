import React from "react";
import { Plus, Minus } from "lucide-react";
import { useIntelligence } from "@/lib/intelligenceStore";
import { suKaydetVeyaKuyrugaAl } from "@/lib/offlineQueue";

export function HydrationCard() {
  const bugunStr = new Date().toISOString().split("T")[0];
  const gunlukSuMl = useIntelligence((s) => s.gunlukSuMl[bugunStr] || 0);
  const hedefSuMl = useIntelligence((s) => s.hedefSuMl || 2750);
  const suEkle = useIntelligence((s) => s.suEkle);

  const yuzde = Math.min(100, Math.round((gunlukSuMl / hedefSuMl) * 100));

  return (
    <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3 font-sans">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
          Su
        </span>
        <span className="text-xs font-semibold tabular-nums text-neutral-700 dark:text-neutral-300">
          %{yuzde}
        </span>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="flex items-baseline gap-1.5">
          <span className="text-xl font-bold tracking-tight tabular-nums text-neutral-900 dark:text-neutral-50">
            {(gunlukSuMl / 1000).toFixed(2)}
          </span>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            / {(hedefSuMl / 1000).toFixed(2)} L
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          <button
            type="button"
            disabled={gunlukSuMl <= 0}
            onClick={() => {
              if (gunlukSuMl <= 0) return;
              suKaydetVeyaKuyrugaAl(-Math.min(250, gunlukSuMl));
            }}
            className="inline-flex items-center gap-0.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 hover:bg-neutral-100 dark:hover:bg-neutral-800 px-2 py-1 text-[11px] font-medium text-neutral-600 dark:text-neutral-300 transition-colors disabled:opacity-35 disabled:cursor-not-allowed"
            aria-label="250 ml geri al"
            title="250 ml geri al"
          >
            <Minus className="w-3 h-3" />
            <span>250 ml</span>
          </button>
          {[250, 500].map((ml) => (
            <button
              key={ml}
              type="button"
              onClick={() => suKaydetVeyaKuyrugaAl(ml)}
              className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 hover:bg-neutral-100 dark:hover:bg-neutral-800 px-2.5 py-1 text-[11px] font-medium text-neutral-700 dark:text-neutral-200 transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>{ml} ml</span>
            </button>
          ))}
        </div>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
        <div
          className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300"
          style={{ width: `${yuzde}%` }}
        />
      </div>
    </section>
  );
}
