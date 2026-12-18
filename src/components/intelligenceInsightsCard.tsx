import React from "react";
import { DecisionInsight } from "@/lib/types/intelligence";
import { AlertCircle, Info, ChevronRight, Activity } from "lucide-react";

interface Props {
  insights: DecisionInsight[];
  onAksiyon?: (tip: string) => void;
}

export function IntelligenceInsightsCard({ insights, onAksiyon }: Props) {
  if (!insights || insights.length === 0) return null;

  return (
    <section className="rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white dark:bg-neutral-900/60 p-5 font-sans space-y-4">
      <div className="flex items-center justify-between border-b border-neutral-200/70 dark:border-neutral-800/80 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300">
            <Activity className="w-3.5 h-3.5" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
              Günlük Biyolojik Kararlar
            </span>
            <span className="hidden sm:inline-block text-[10px] font-medium text-neutral-400 dark:text-neutral-500">
              • ScoutFit
            </span>
          </div>
        </div>
        <span className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
          {insights.length} aktif
        </span>
      </div>

      <div className="space-y-2">
        {insights.map((item) => (
          <div
            key={item.id}
            className="group flex items-start justify-between gap-4 rounded-xl border border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/70 dark:bg-neutral-950/40 hover:bg-neutral-100/70 dark:hover:bg-neutral-900/70 p-3.5 transition-colors duration-150"
          >
            <div className="flex items-start gap-3 min-w-0">
              {item.oncelik === "kritik" ? (
                <AlertCircle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" />
              ) : item.oncelik === "onemli" ? (
                <AlertCircle className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
                  {item.baslik}
                </h4>
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed mt-1">
                  {item.mesaj}
                </p>
              </div>
            </div>

            {item.aksiyonTipi && onAksiyon && (
              <button
                type="button"
                onClick={() => onAksiyon(item.aksiyonTipi!)}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 px-2.5 py-1.5 text-[11px] font-medium text-neutral-700 dark:text-neutral-200 transition-colors duration-150"
              >
                <span>İncele</span>
                <ChevronRight className="w-3.5 h-3.5 text-neutral-400 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
