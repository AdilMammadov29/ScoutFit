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
    <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 font-sans space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
          Günlük Notlar
        </span>
        <span className="text-[11px] text-neutral-400">
          {insights.length} madde
        </span>
      </div>

      <div className="space-y-2">
        {insights.map((item) => (
          <div
            key={item.id}
            className="flex items-start justify-between gap-3 rounded-xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/50 p-3"
          >
            <div className="min-w-0">
              <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
                {item.baslik}
              </h4>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed mt-0.5">
                {item.mesaj}
              </p>
            </div>

            {item.aksiyonTipi && onAksiyon && (
              <button
                type="button"
                onClick={() => onAksiyon(item.aksiyonTipi!)}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 px-2.5 py-1 text-[11px] font-medium text-neutral-700 dark:text-neutral-200 transition-colors"
              >
                <span>Aç</span>
                <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
