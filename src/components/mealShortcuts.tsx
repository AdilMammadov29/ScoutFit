import { useState, useMemo } from "react";
import { Copy, Star, Plus, X, ChevronDown, ChevronUp } from "lucide-react";
import { useOgun } from "@/lib/ogun";
import { useFavoriteMeals, type OgunTipi, type FavoriOgun } from "@/lib/favoriteMealsStore";
import { ogunKaydetVeyaKuyrugaAl } from "@/lib/offlineQueue";

interface MealShortcutsProps {
  varsayilanOgunTipi: OgunTipi;
  onBilgi: (mesaj: string) => void;
}

function yerelGunAnahtari(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const g = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${g}`;
}

function kayitGunAnahtari(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return yerelGunAnahtari(d);
}

export function MealShortcuts({ varsayilanOgunTipi, onBilgi }: MealShortcutsProps) {
  const ogunler = useOgun((s) => s.ogunler);
  const { favoriler, favoriSil } = useFavoriteMeals();
  const [favorilerAcik, setFavorilerAcik] = useState(false);

  const dunkuOgunler = useMemo(() => {
    const dun = new Date();
    dun.setDate(dun.getDate() - 1);
    const dunAnahtar = yerelGunAnahtari(dun);
    return ogunler.filter((o) => kayitGunAnahtari(o.tarih) === dunAnahtar);
  }, [ogunler]);

  const handleDunuKopyala = () => {
    if (dunkuOgunler.length === 0) {
      onBilgi("Düne ait kayıtlı öğün bulunamadı.");
      return;
    }

    const simdiIso = new Date().toISOString();
    let kuyrukSayisi = 0;

    // Sırayı korumak için eskiden yeniye doğru ekle
    [...dunkuOgunler].reverse().forEach((o) => {
      const sonuc = ogunKaydetVeyaKuyrugaAl({
        tarih: simdiIso,
        isim: o.isim,
        kalori: o.kalori,
        protein: o.protein ?? 0,
        karb: o.karb ?? 0,
        yag: o.yag ?? 0,
        ogunTipi: o.ogunTipi ?? varsayilanOgunTipi,
      });
      if (sonuc === "kuyrukta") kuyrukSayisi += 1;
    });

    onBilgi(
      kuyrukSayisi > 0
        ? `Dünkü ${dunkuOgunler.length} öğün çevrimdışı kuyruğa alındı.`
        : `Dünkü ${dunkuOgunler.length} öğün bugüne kopyalandı.`
    );
  };

  const handleFavoriEkle = (fav: FavoriOgun) => {
    const durum = ogunKaydetVeyaKuyrugaAl({
      tarih: new Date().toISOString(),
      isim: fav.ad,
      kalori: fav.kalori,
      protein: fav.protein,
      karb: fav.karb,
      yag: fav.yag,
      ogunTipi: varsayilanOgunTipi || fav.ogunTipi,
    });

    onBilgi(
      durum === "kuyrukta"
        ? `Çevrimdışı kuyruğa alındı: ${fav.ad}`
        : `Eklendi: ${fav.ad} (${fav.kalori} kcal · P ${fav.protein}g)`
    );
  };

  return (
    <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3.5 space-y-3 font-sans">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => setFavorilerAcik((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 hover:bg-neutral-100 dark:hover:bg-neutral-800 px-3 py-1.5 text-xs font-medium text-neutral-800 dark:text-neutral-100 transition-colors"
        >
          <Star className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Favori Öğünler ({favoriler.length})</span>
          {favorilerAcik ? (
            <ChevronUp className="w-3.5 h-3.5 text-neutral-400" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
          )}
        </button>

        <button
          type="button"
          onClick={handleDunuKopyala}
          aria-disabled={dunkuOgunler.length === 0}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
            dunkuOgunler.length > 0
              ? "border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              : "border-neutral-200/70 dark:border-neutral-800/70 bg-neutral-50/50 dark:bg-neutral-900 text-neutral-400 dark:text-neutral-500"
          }`}
        >
          <Copy className="w-3.5 h-3.5" />
          <span>
            {dunkuOgunler.length > 0
              ? `Dünü Kopyala (${dunkuOgunler.length})`
              : "Dünü Kopyala"}
          </span>
        </button>
      </div>

      {favorilerAcik && (
        <div className="border-t border-neutral-200 dark:border-neutral-800 pt-2.5">
          {favoriler.length === 0 ? (
            <p className="text-xs text-neutral-500 dark:text-neutral-400 py-2 text-center">
              Henüz favori öğün yok. Aşağıdaki öğün listesinden yıldız simgesine dokunarak sık yediklerini kaydedebilirsin.
            </p>
          ) : (
            <div className="divide-y divide-neutral-200/70 dark:divide-neutral-800">
              {favoriler.map((fav) => (
                <div
                  key={fav.id}
                  className="py-2 flex items-center justify-between gap-2 min-w-0"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                      {fav.ad}
                    </p>
                    <p className="text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
                      {fav.kalori} kcal · P {fav.protein}g · K {fav.karb}g · Y {fav.yag}g
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleFavoriEkle(fav)}
                      className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 dark:bg-neutral-100 px-2.5 py-1 text-xs font-semibold text-white dark:text-neutral-950 hover:opacity-90 transition-opacity"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Ekle</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => favoriSil(fav.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:text-rose-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                      aria-label="Favoriden çıkar"
                      title="Favoriden çıkar"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
