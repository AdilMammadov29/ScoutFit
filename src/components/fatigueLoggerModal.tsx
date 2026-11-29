import React, { useState } from "react";
import { Activity, X, Check } from "lucide-react";
import { useIntelligence } from "@/lib/intelligenceStore";

interface Props {
  acik: boolean;
  onKapat: () => void;
}

export function FatigueLoggerModal({ acik, onKapat }: Props) {
  const yorgunlukEkle = useIntelligence((s) => s.yorgunlukEkle);
  const [enerji, setEnerji] = useState(3);
  const [kasAgrisi, setKasAgrisi] = useState(2);
  const [rpe, setRpe] = useState(7);

  if (!acik) return null;

  const handleKaydet = () => {
    yorgunlukEkle({ enerji, kasAgrisi, rpe });
    onKapat();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 font-sans">
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-neutral-400" />
            <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
              Antrenman Sonrası Biyolojik Geribildirim
            </h3>
          </div>
          <button type="button" onClick={onKapat} className="text-neutral-400 hover:text-neutral-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="text-neutral-500 block mb-1">Enerji Seviyesi (1: Bitik, 5: Zirvede): <strong>{enerji}</strong></label>
            <input
              type="range"
              min="1"
              max="5"
              value={enerji}
              onChange={(e) => setEnerji(Number(e.target.value))}
              className="w-full accent-neutral-900 dark:accent-neutral-100"
            />
          </div>

          <div>
            <label className="text-neutral-500 block mb-1">Kas Ağrısı/DOMS (1: Yok, 5: Çok Şiddetli): <strong>{kasAgrisi}</strong></label>
            <input
              type="range"
              min="1"
              max="5"
              value={kasAgrisi}
              onChange={(e) => setKasAgrisi(Number(e.target.value))}
              className="w-full accent-neutral-900 dark:accent-neutral-100"
            />
          </div>

          <div>
            <label className="text-neutral-500 block mb-1">Antrenman Zorluğu (RPE 1-10): <strong>{rpe}</strong></label>
            <input
              type="range"
              min="1"
              max="10"
              value={rpe}
              onChange={(e) => setRpe(Number(e.target.value))}
              className="w-full accent-neutral-900 dark:accent-neutral-100"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleKaydet}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-neutral-900 dark:bg-neutral-100 py-2.5 text-xs font-bold text-white dark:text-neutral-950 hover:opacity-90 transition-opacity"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Sisteme Kaydet</span>
        </button>
      </div>
    </div>
  );
}