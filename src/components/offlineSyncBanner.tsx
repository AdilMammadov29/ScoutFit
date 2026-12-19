import { useEffect, useState } from "react";
import { WifiOff, CheckCircle2, CloudUpload } from "lucide-react";
import { aboneOlOfflineDurum, type OfflineDurumBilgisi } from "@/lib/offlineQueue";

export function OfflineSyncBanner() {
  const [durum, setDurum] = useState<OfflineDurumBilgisi>({
    cevrimdisi: false,
    bekleyenAdet: 0,
    bildirim: null,
    bildirimTipi: null,
  });

  useEffect(() => {
    return aboneOlOfflineDurum(setDurum);
  }, []);

  if (!durum.bildirim && !(durum.cevrimdisi && durum.bekleyenAdet > 0)) {
    return null;
  }

  const senkronMesajiMi = durum.bildirimTipi === "senkron";

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 -translate-x-1/2 top-[max(calc(env(safe-area-inset-top,0px)+0.75rem),1rem)] z-[60] w-[calc(100%-2rem)] max-w-sm pointer-events-none font-sans"
    >
      <div
        className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs shadow-lg backdrop-blur-xl transition-all duration-300 ${
          senkronMesajiMi
            ? "border-emerald-500/35 bg-emerald-50/95 dark:bg-emerald-950/90 text-emerald-800 dark:text-emerald-200"
            : "border-amber-500/35 bg-amber-50/95 dark:bg-neutral-900/95 text-amber-900 dark:text-amber-200"
        }`}
      >
        {senkronMesajiMi ? (
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        ) : durum.cevrimdisi ? (
          <WifiOff className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
        ) : (
          <CloudUpload className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
        )}

        <span className="font-medium leading-snug min-w-0 flex-1">
          {durum.bildirim ||
            `Çevrimdışı mod · ${durum.bekleyenAdet} kayıt internet gelince eşitlenecek`}
        </span>
      </div>
    </div>
  );
}
