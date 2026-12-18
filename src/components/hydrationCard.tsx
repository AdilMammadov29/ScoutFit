import React from "react";
import { Plus } from "lucide-react";
import { useIntelligence } from "@/lib/intelligenceStore";

export function HydrationCard() {
  const bugunStr = new Date().toISOString().split("T")[0];
  const gunlukSuMl = useIntelligence((s) => s.gunlukSuMl[bugunStr] || 0);
  const hedefSuMl = useIntelligence((s) => s.hedefSuMl || 2750);
  const suEkle = useIntelligence((s) => s.suEkle);

  const yuzde = Math.min(100, Math.round((gunlukSuMl / hedefSuMl) * 100));

  return (
    <section className="rounded-3xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white dark:bg-neutral-900/70 p-5 space-y-4 font-sans">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
          Su Tüketimi
        </span>
        <span className="text-xs font-semibold tabular-nums text-sky-600 dark:text-sky-400">
          %{yuzde}
        </span>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-bold tracking-tight tabular-nums text-neutral-900 dark:text-neutral-50">
            {(gunlukSuMl / 1000).toFixed(2)}
          </span>
          <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            / {(hedefSuMl / 1000).toFixed(2)} L
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {[250, 500].map((ml) => (
            <button
              key={ml}
              type="button"
              onClick={() => suEkle(ml)}
              className="inline-flex items-center gap-1 rounded-full border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 hover:bg-sky-50 dark:hover:bg-sky-950/40 hover:border-sky-300 dark:hover:border-sky-800 px-2.5 py-1 text-[11px] font-medium text-neutral-700 dark:text-neutral-200 hover:text-sky-600 dark:hover:text-sky-400 transition-colors active:scale-95"
            >
              <Plus className="w-3 h-3" />
              <span>{ml} ml</span>
            </button>
          ))}
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
        <div
          className="h-full rounded-full bg-sky-500 transition-all duration-500 ease-out"
          style={{ width: `${yuzde}%` }}
        />
      </div>
    </section>
  );
}
