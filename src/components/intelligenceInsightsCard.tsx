import React from "react";
import { DecisionInsight } from "@/lib/types/intelligence";
import { Sparkles, AlertCircle, Info, CheckCircle2 } from "lucide-react";

interface Props {
  insights: DecisionInsight[];
  onAksiyon?: (tip: string) => void;
}

export function IntelligenceInsightsCard({ insights, onAksiyon }: Props) {
  if (!insights || insights.length === 0) return null;

  return (
    <div className="rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-neutral-900 text-white p-4 font-sans space-y-3 shadow-sm">
      <div className="flex items-center justify-between border-b border-neutral-800 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-bold tracking-tight text-white">
            ScoutFit AI • Günlük Biyolojik Kararlar
          </span>
        </div>
        <span className="text-[10px] font-mono text-neutral-400">
          {insights.length} Aktif Öneri
        </span>
      </div>

      <div className="space-y-2.5">
        {insights.map((item) => (
          <div
            key={item.id}
            className="flex items-start justify-between gap-3 rounded-xl bg-neutral-800/50 p-2.5 border border-neutral-700/40"
          >
            <div className="flex items-start gap-2.5">
              {item.oncelik === "kritik" ? (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              ) : item.oncelik === "onemli" ? (
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              )}
              <div>
                <h4 className="text-xs font-bold text-neutral-100">{item.baslik}</h4>
                <p className="text-[11px] text-neutral-300 leading-relaxed mt-0.5">
                  {item.mesaj}
                </p>
              </div>
            </div>

            {item.aksiyonTipi && onAksiyon && (
              <button
                type="button"
                onClick={() => onAksiyon(item.aksiyonTipi!)}
                className="shrink-0 text-[11px] font-semibold bg-neutral-700 hover:bg-neutral-600 px-2.5 py-1 rounded-lg text-white transition-colors"
              >
                İncele
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}