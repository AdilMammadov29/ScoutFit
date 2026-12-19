import React, { useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { useWorkoutHistory, SetKaydi, type EgzersizGecmisi } from "../lib/workoutHistoryStore";
import { useFit } from "../lib/store";
import { mevcutRekor, yeniRekorMu } from "../lib/personalRecords";

interface Props {
  egzersizAdi: string;
  onKaydedildi?: () => void;
}

export function ExerciseSetTracker({ egzersizAdi, onKaydedildi }: Props) {
  const sonSet = useWorkoutHistory((s) => s.sonAglirlikGetir(egzersizAdi));
  const egzersizKaydet = useWorkoutHistory((s) => s.egzersizKaydet);
  const antrenmanlar = useFit((s) => s.antrenmanlar);
  const rawGecmis = useWorkoutHistory((s: any) => s.gecmis ?? s.kayitlar ?? s.egzersizler ?? []);
  const gecmisListe: EgzersizGecmisi[] = Array.isArray(rawGecmis) ? rawGecmis : Object.values(rawGecmis || {});
  const enIyi1RM = mevcutRekor(egzersizAdi, gecmisListe, antrenmanlar || []);

  const [setler, setSetler] = useState<SetKaydi[]>([
    { setNo: 1, agirlikKg: sonSet?.agirlikKg || 0, tekrar: sonSet?.tekrar || 0, tamamlandi: false },
  ]);

  const setGuncelle = (index: number, alan: keyof SetKaydi, deger: any) => {
    setSetler((prev) => {
      const yeni = [...prev];
      yeni[index] = { ...yeni[index], [alan]: deger };
      return yeni;
    });
  };

  const setEkle = () => {
    const sonEklenen = setler[setler.length - 1];
    setSetler((prev) => [
      ...prev,
      {
        setNo: prev.length + 1,
        agirlikKg: sonEklenen?.agirlikKg || sonSet?.agirlikKg || 0,
        tekrar: sonEklenen?.tekrar || sonSet?.tekrar || 0,
        tamamlandi: false,
      },
    ]);
  };

  const setSil = (index: number) => {
    if (setler.length <= 1) return;
    setSetler((prev) => prev.filter((_, idx) => idx !== index).map((s, idx) => ({ ...s, setNo: idx + 1 })));
  };

  const kaydetVeTamamla = () => {
    egzersizKaydet(egzersizAdi, setler);
    if (onKaydedildi) onKaydedildi();
  };

  return (
    <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 p-3.5 space-y-3 font-sans">
      <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-2">
        <div>
          <div className="flex items-center gap-1.5">
            <h4 className="text-xs font-bold text-neutral-900 dark:text-neutral-100">{egzersizAdi}</h4>
            {setler.some((s) => yeniRekorMu(s.agirlikKg, s.tekrar, enIyi1RM)) && (
              <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                Yeni Rekor
              </span>
            )}
          </div>
          {sonSet && (
            <span className="text-[10px] font-mono text-neutral-400">
              Son Başarı: {sonSet.agirlikKg} kg × {sonSet.tekrar} tkr
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={setEkle}
          className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:opacity-80"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Set Ekle</span>
        </button>
      </div>

      <div className="space-y-1.5">
        <div className="grid grid-cols-12 gap-2 text-[10px] font-mono text-neutral-400 px-1">
          <span className="col-span-2">SET</span>
          <span className="col-span-4">KG</span>
          <span className="col-span-4">TEKRAR</span>
          <span className="col-span-2 text-right">ONAY</span>
        </div>

        {setler.map((set, idx) => (
          <div
            key={set.setNo}
            className={`grid grid-cols-12 gap-2 items-center p-1.5 rounded-lg transition-colors ${
              set.tamamlandi ? "bg-emerald-500/10 border border-emerald-500/20" : "bg-neutral-50 dark:bg-neutral-800/40"
            }`}
          >
            <span className="col-span-2 text-xs font-mono font-bold text-neutral-500">{set.setNo}</span>
            <div className="col-span-4 relative">
              <input
                type="number"
                step="0.5"
                placeholder={sonSet ? `${sonSet.agirlikKg}` : "0"}
                value={set.agirlikKg || ""}
                onChange={(e) => setGuncelle(idx, "agirlikKg", parseFloat(e.target.value) || 0)}
                className="w-full bg-transparent text-xs font-mono font-semibold text-neutral-900 dark:text-neutral-100 outline-none"
              />
            </div>
            <div className="col-span-4 relative">
              <input
                type="number"
                placeholder={sonSet ? `${sonSet.tekrar}` : "0"}
                value={set.tekrar || ""}
                onChange={(e) => setGuncelle(idx, "tekrar", parseInt(e.target.value, 10) || 0)}
                className="w-full bg-transparent text-xs font-mono font-semibold text-neutral-900 dark:text-neutral-100 outline-none"
              />
            </div>
            <div className="col-span-2 flex items-center justify-end gap-1">
              <button
                type="button"
                onClick={() => setGuncelle(idx, "tamamlandi", !set.tamamlandi)}
                className={`flex h-6 w-6 items-center justify-center rounded-md transition-colors ${
                  set.tamamlandi
                    ? "bg-emerald-600 text-white"
                    : "border border-neutral-300 dark:border-neutral-700 text-neutral-400"
                }`}
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              {setler.length > 1 && (
                <button
                  type="button"
                  onClick={() => setSil(idx)}
                  className="text-neutral-400 hover:text-rose-500 transition-colors ml-1"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={kaydetVeTamamla}
        className="w-full rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 py-1.5 text-xs font-bold hover:opacity-90 transition-opacity"
      >
        Egzersizi Kaydet
      </button>
    </div>
  );
}