import React, { useState } from "react";
import { Plus, Play, Pencil, Trash2, X } from "lucide-react";
import {
  useWorkoutTemplates,
  oncekiEgzersizKaydiBul,
  type AntrenmanSablonu,
  type SablonHareket,
} from "@/lib/workoutTemplatesStore";
import { useWorkoutHistory } from "@/lib/workoutHistoryStore";
import { useFit } from "@/lib/store";

interface WorkoutTemplatesProps {
  onSablonBaslat: (sablon: AntrenmanSablonu) => void;
}

interface TaslakHareket {
  id: string;
  ad: string;
  hedefSet: string;
  hedefTekrar: string;
}

function taslakId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function WorkoutTemplates({ onSablonBaslat }: WorkoutTemplatesProps) {
  const { sablonlar, sablonEkle, sablonGuncelle, sablonSil } = useWorkoutTemplates();
  const setGecmisi = useWorkoutHistory((s) => s.gecmis);
  const antrenmanlar = useFit((s) => s.antrenmanlar);

  const [modalAcik, setModalAcik] = useState(false);
  const [duzenlenenId, setDuzenlenenId] = useState<string | null>(null);
  const [ad, setAd] = useState("");
  const [sureDk, setSureDk] = useState("45");
  const [hareketler, setHareketler] = useState<TaslakHareket[]>([
    { id: taslakId(), ad: "", hedefSet: "3", hedefTekrar: "10-12" },
  ]);
  const [formHata, setFormHata] = useState<string | null>(null);

  const yeniSablonModalAc = () => {
    setDuzenlenenId(null);
    setAd("");
    setSureDk("45");
    setHareketler([{ id: taslakId(), ad: "", hedefSet: "3", hedefTekrar: "10-12" }]);
    setFormHata(null);
    setModalAcik(true);
  };

  const duzenleModalAc = (sablon: AntrenmanSablonu) => {
    setDuzenlenenId(sablon.id);
    setAd(sablon.ad);
    setSureDk(String(sablon.sureDk || 45));
    setHareketler(
      sablon.hareketler.length > 0
        ? sablon.hareketler.map((h) => ({
            id: h.id,
            ad: h.ad,
            hedefSet: String(h.hedefSet),
            hedefTekrar: h.hedefTekrar,
          }))
        : [{ id: taslakId(), ad: "", hedefSet: "3", hedefTekrar: "10-12" }]
    );
    setFormHata(null);
    setModalAcik(true);
  };

  const hareketSatiriEkle = () => {
    setHareketler((prev) => [
      ...prev,
      { id: taslakId(), ad: "", hedefSet: "3", hedefTekrar: "10-12" },
    ]);
  };

  const hareketSatiriSil = (id: string) => {
    if (hareketler.length <= 1) return;
    setHareketler((prev) => prev.filter((h) => h.id !== id));
  };

  const hareketGuncelle = (id: string, alan: keyof TaslakHareket, deger: string) => {
    setHareketler((prev) =>
      prev.map((h) => (h.id === id ? { ...h, [alan]: deger } : h))
    );
  };

  const handleSablonKaydet = (e: React.FormEvent) => {
    e.preventDefault();
    const temizAd = ad.trim();
    if (!temizAd) {
      setFormHata("Şablon adı gerekli.");
      return;
    }

    const gecerliHareketler: SablonHareket[] = hareketler
      .filter((h) => h.ad.trim().length > 0)
      .map((h) => ({
        id: h.id,
        ad: h.ad.trim(),
        hedefSet: Math.min(20, Math.max(1, parseInt(h.hedefSet, 10) || 3)),
        hedefTekrar: h.hedefTekrar.trim() || "10",
      }));

    if (gecerliHareketler.length === 0) {
      setFormHata("En az 1 hareket eklemelisin.");
      return;
    }

    const payload = {
      ad: temizAd,
      sureDk: Math.min(240, Math.max(5, parseInt(sureDk, 10) || 45)),
      hareketler: gecerliHareketler,
    };

    if (duzenlenenId) {
      sablonGuncelle(duzenlenenId, payload);
    } else {
      sablonEkle(payload);
    }

    setModalAcik(false);
  };

  return (
    <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3 font-sans">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold text-neutral-900 dark:text-neutral-50">
          Şablonlar
        </h2>
        <button
          type="button"
          onClick={yeniSablonModalAc}
          className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 hover:bg-neutral-100 dark:hover:bg-neutral-800 px-2.5 py-1 text-xs font-medium text-neutral-800 dark:text-neutral-100 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Yeni Şablon</span>
        </button>
      </div>

      {sablonlar.length === 0 ? (
        <p className="text-xs text-neutral-500 dark:text-neutral-400 py-3 text-center">
          Kayıtlı şablon yok. Yeni şablon ekleyerek sık yaptığın antrenmanları tek tıkla başlatabilirsin.
        </p>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {sablonlar.map((sablon) => (
            <div
              key={sablon.id}
              className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/50 p-3 flex flex-col justify-between gap-3 min-w-0"
            >
              <div className="space-y-2 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                      {sablon.ad}
                    </h3>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {sablon.hareketler.length} hareket · {sablon.sureDk} dk
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => duzenleModalAc(sablon)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-colors"
                      aria-label="Şablonu düzenle"
                      title="Düzenle"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => sablonSil(sablon.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:text-rose-500 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-colors"
                      aria-label="Şablonu sil"
                      title="Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <ul className="space-y-1 border-t border-neutral-200/70 dark:border-neutral-800/80 pt-2">
                  {sablon.hareketler.map((h) => {
                    const onceki = oncekiEgzersizKaydiBul(h.ad, setGecmisi, antrenmanlar);
                    return (
                      <li key={h.id} className="text-[11px] min-w-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-neutral-700 dark:text-neutral-300 truncate">
                            {h.ad}
                          </span>
                          <span className="font-mono text-neutral-500 dark:text-neutral-400 shrink-0">
                            {h.hedefSet} × {h.hedefTekrar}
                          </span>
                        </div>
                        {onceki && (
                          <span className="block text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                            Önceki: {onceki.agirlikKg} kg × {onceki.tekrar}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSablonBaslat(sablon)}
                className="flex min-h-[34px] w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Başlat</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Şablon Oluştur / Düzenle Modalı */}
      {modalAcik && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setModalAcik(false)}
        >
          <div
            className="w-full max-w-md min-h-0 max-h-[88dvh] overflow-y-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-xl text-neutral-900 dark:text-neutral-100 space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-2.5">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
                {duzenlenenId ? "Şablonu Düzenle" : "Yeni Şablon"}
              </h3>
              <button
                type="button"
                onClick={() => setModalAcik(false)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSablonKaydet} className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="text-[11px] text-neutral-500 dark:text-neutral-400 block mb-1">
                    Şablon Adı
                  </label>
                  <input
                    type="text"
                    value={ad}
                    onChange={(e) => setAd(e.target.value)}
                    placeholder="Örn: Full Body A, İtiş"
                    className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 px-3 py-2 text-base text-neutral-900 dark:text-neutral-100 outline-none placeholder:text-xs placeholder:text-neutral-400 focus:border-neutral-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-neutral-500 dark:text-neutral-400 block mb-1">
                    Süre (dk)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={240}
                    inputMode="numeric"
                    value={sureDk}
                    onChange={(e) => setSureDk(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 px-2.5 py-2 text-center text-base tabular-nums text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Hareketler (Set × Tekrar aralığı)
                  </span>
                  <button
                    type="button"
                    onClick={hareketSatiriEkle}
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:opacity-80"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Hareket Ekle</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {hareketler.map((h, idx) => (
                    <div
                      key={h.id}
                      className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/50 p-2.5 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-neutral-400 shrink-0">
                          #{idx + 1}
                        </span>
                        <input
                          type="text"
                          value={h.ad}
                          onChange={(e) => hareketGuncelle(h.id, "ad", e.target.value)}
                          placeholder="Hareket adı (örn: Bench Press)"
                          className="flex-1 min-w-0 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-2.5 py-1.5 text-base text-neutral-900 dark:text-neutral-100 outline-none placeholder:text-xs placeholder:text-neutral-400 focus:border-neutral-500"
                        />
                        {hareketler.length > 1 && (
                          <button
                            type="button"
                            onClick={() => hareketSatiriSil(h.id)}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-neutral-400 hover:text-rose-500"
                            aria-label="Hareketi kaldır"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 pl-5">
                        <div>
                          <label className="text-[10px] text-neutral-500 block mb-0.5">
                            Hedef Set
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            inputMode="numeric"
                            value={h.hedefSet}
                            onChange={(e) => hareketGuncelle(h.id, "hedefSet", e.target.value)}
                            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-2.5 py-1 text-center text-base font-mono tabular-nums text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-neutral-500 block mb-0.5">
                            Hedef Tekrar
                          </label>
                          <input
                            type="text"
                            value={h.hedefTekrar}
                            onChange={(e) => hareketGuncelle(h.id, "hedefTekrar", e.target.value)}
                            placeholder="10-12"
                            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-2.5 py-1 text-center text-base font-mono text-neutral-900 dark:text-neutral-100 outline-none placeholder:text-xs placeholder:text-neutral-400 focus:border-neutral-500"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {formHata && (
                <p className="text-xs text-rose-500">{formHata}</p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalAcik(false)}
                  className="min-h-[38px] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 px-3.5 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] rounded-xl bg-neutral-900 dark:bg-neutral-100 px-4 py-1.5 text-xs font-semibold text-white dark:text-neutral-950 hover:opacity-90 transition-opacity"
                >
                  Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
