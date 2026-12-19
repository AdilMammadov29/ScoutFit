import React from "react";
import { ArrowRight } from "lucide-react";

interface WelcomeViewProps {
  onBasla: (birDahaGosterme: boolean) => void;
}

export function WelcomeView({ onBasla }: WelcomeViewProps) {
  const [birDahaGosterme, setBirDahaGosterme] = React.useState(false);

  return (
    <div className="flex min-h-[calc(100vh-140px)] flex-col justify-between space-y-6 font-sans text-neutral-900 dark:text-neutral-100 max-w-2xl mx-auto py-4">
      {/* 1. Üst Başlık */}
      <div className="space-y-2.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
          ScoutFit
        </h1>
        <p className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400 max-w-xl">
          Günlük kalori bütçesi, antrenman setleri ve adım takibini tek yerden sade şekilde tut.
        </p>
      </div>

      {/* 2. Özet Kartlar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-1.5">
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Kalori Bütçesi
          </h3>
          <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
            Adım ve antrenmanların günlük hedefe otomatik yansır.
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-1.5">
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Antrenman & Adım
          </h3>
          <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
            Set ağırlıklarını, dinlenme süreni ve yürüyüşlerini kaydet.
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-1.5">
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
            Koç
          </h3>
          <p className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
            Kayıtlarına göre kısa ve pratik beslenme/antrenman yanıtları al.
          </p>
        </div>
      </div>

      {/* 3. Alt Eylem Alanı */}
      <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-3">
        <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-500 dark:text-neutral-400 select-none">
          <input
            type="checkbox"
            checked={birDahaGosterme}
            onChange={(e) => setBirDahaGosterme(e.target.checked)}
            className="rounded border-neutral-300 dark:border-neutral-700"
          />
          <span>Bir daha gösterme</span>
        </label>

        <button
          type="button"
          onClick={() => onBasla(birDahaGosterme)}
          className="flex min-h-[40px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-neutral-900 dark:bg-neutral-100 px-5 py-2 text-xs font-semibold text-white dark:text-neutral-950 transition-opacity hover:opacity-90"
        >
          <span>Başla</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}