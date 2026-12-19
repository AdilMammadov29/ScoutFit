import { useMemo } from "react";
import { Trophy } from "lucide-react";
import { useFit } from "@/lib/store";
import { useWorkoutHistory, type EgzersizGecmisi } from "@/lib/workoutHistoryStore";
import { rekorlariHesapla } from "@/lib/personalRecords";

function kisaTarih(iso: string) {
  try {
    return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" }).format(new Date(iso));
  } catch {
    return "";
  }
}

export function PersonalRecordsCard() {
  const antrenmanlar = useFit((s) => s.antrenmanlar);
  const rawGecmis = useWorkoutHistory((s: any) => s.gecmis ?? s.kayitlar ?? s.egzersizler ?? []);

  const rekorlar = useMemo(() => {
    const liste: EgzersizGecmisi[] = Array.isArray(rawGecmis)
      ? rawGecmis
      : Object.values(rawGecmis || {});
    return rekorlariHesapla(liste, antrenmanlar || []);
  }, [rawGecmis, antrenmanlar]);

  return (
    <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3 font-sans">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Kişisel Rekorlar (PR)
          </h2>
        </div>
        {rekorlar.length > 0 && (
          <span className="text-[11px] text-neutral-400 tabular-nums">{rekorlar.length} hareket</span>
        )}
      </div>

      {rekorlar.length === 0 ? (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Antrenman setlerini kaydettikçe en iyi ağırlık ve tahmini 1RM rekorların burada listelenir.
        </p>
      ) : (
        <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
          {rekorlar.slice(0, 8).map((r) => (
            <div key={r.ad} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                    {r.ad}
                  </span>
                  {r.yeni && (
                    <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      Yeni
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-neutral-400">
                  {r.kg} kg × {r.tekrar} tekrar{r.tarih ? ` · ${kisaTarih(r.tarih)}` : ""}
                </span>
              </div>
              <div className="text-right shrink-0">
                <span className="text-xs font-bold tabular-nums text-neutral-900 dark:text-neutral-100 block">
                  {r.e1rm} kg
                </span>
                <span className="text-[10px] text-neutral-400">1RM</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}