import { Coffee, Minus, Plus, AlertTriangle } from "lucide-react";
import { KAHVE_MG, useCaffeine, yerelTarih } from "@/lib/caffeineStore";
import { geriAlGoster } from "@/lib/undoStore";

export function CaffeineCard() {
  const gunler = useCaffeine((s) => s.gunler);
  const ekle = useCaffeine((s) => s.ekle);
  const sonuncuyuSil = useCaffeine((s) => s.sonuncuyuSil);
  const geriEkle = useCaffeine((s) => s.geriEkle);

  const bugun = yerelTarih();
  const kayitlar = gunler[bugun] || [];
  const toplamMg = kayitlar.reduce((t, k) => t + (Number(k.mg) || 0), 0);
  const gecSaatKahve = kayitlar.some((k) => new Date(k.zaman).getHours() >= 17);
  const suAnGec = new Date().getHours() >= 17;

  const handleSil = () => {
    const silinen = sonuncuyuSil();
    if (silinen) {
      geriAlGoster(`1 kahve (-${silinen.mg} mg) silindi`, () => geriEkle(silinen));
    }
  };

  return (
    <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3 font-sans">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Coffee className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <h2 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">Kafein</h2>
        </div>
        <span className="text-[11px] font-medium tabular-nums text-neutral-500 dark:text-neutral-400">
          {kayitlar.length} kahve · {toplamMg} mg
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => ekle(KAHVE_MG)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[38px] rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 text-xs font-semibold hover:opacity-90 active:scale-[0.99] transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>+1 Kahve ({KAHVE_MG} mg)</span>
        </button>
        <button
          type="button"
          disabled={kayitlar.length === 0}
          onClick={handleSil}
          className="inline-flex items-center justify-center min-h-[38px] px-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-xs font-semibold text-neutral-700 dark:text-neutral-200 disabled:opacity-40 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          aria-label="Son kahveyi sil"
        >
          <Minus className="w-3.5 h-3.5 mr-1" />
          <span>1</span>
        </button>
      </div>

      {(gecSaatKahve || (suAnGec && kayitlar.length > 0)) && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-700 dark:text-amber-300">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>17:00 sonrası kafein alımı derin uyku süreni ve toparlanmanı düşürebilir.</span>
        </div>
      )}

      {toplamMg >= 400 && (
        <p className="text-[11px] text-rose-500 font-medium">
          Günlük önerilen 400 mg kafein sınırına ulaştın.
        </p>
      )}
    </section>
  );
}