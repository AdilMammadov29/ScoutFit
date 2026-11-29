import React from "react";
import { Droplet, Plus } from "lucide-react";
import { useIntelligence } from "@/lib/intelligenceStore";

export function HydrationCard() {
  const bugunStr = new Date().toISOString().split("T")[0];
  const gunlukSuMl = useIntelligence((s) => s.gunlukSuMl[bugunStr] || 0);
  const hedefSuMl = useIntelligence((s) => s.hedefSuMl || 2750);
  const suEkle = useIntelligence((s) => s.suEkle);

  const yuzde = Math.min(100, Math.round((gunlukSuMl / hedefSuMl) * 100));

  return (
    <div className="rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white dark:bg-neutral-900/60 p-5 shadow-sm space-y-3 font-sans">
      <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
            <Droplet className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
              Sıvı Dengesi & Hidrasyon
            </h3>
            <span className="text-[10px] font-mono text-neutral-400">
              Hücresel toparlanma
            </span>
          </div>
        </div>
        <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
          %{yuzde}
        </span>
      </div>

      <div className="flex items-baseline justify-between pt-1">
        <div>
          <span className="text-2xl font-extrabold tracking-tight tabular-nums text-neutral-900 dark:text-neutral-50">
            {(gunlukSuMl / 1000).toFixed(2)}
          </span>
          <span className="text-xs font-semibold text-neutral-400 ml-1">/ {(hedefSuMl / 1000).toFixed(2)} L</span>
        </div>

        <div className="flex items-center gap-1.5">
          {[250, 500].map((ml) => (
            <button
              key={ml}
              type="button"
              onClick={() => suEkle(ml)}
              className="flex items-center gap-1 text-[11px] font-semibold bg-neutral-100 dark:bg-neutral-800 hover:bg-blue-50 dark:hover:bg-blue-900/30 text-neutral-700 dark:text-neutral-200 hover:text-blue-600 px-2 py-1 rounded-lg transition-colors"
            >
              <Plus className="w-3 h-3" />
              <span>{ml}ml</span>
            </button>
          ))}
        </div>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
        <div
          className="h-full rounded-full bg-blue-500 transition-all duration-300"
          style={{ width: `${yuzde}%` }}
        />
      </div>
    </div>
  );
}