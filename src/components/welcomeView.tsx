import React from "react";
import {
  Flame,
  Footprints,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

interface WelcomeViewProps {
  onBasla: (birDahaGosterme: boolean) => void;
}

export function WelcomeView({ onBasla }: WelcomeViewProps) {
  const [birDahaGosterme, setBirDahaGosterme] = React.useState(false);

  return (
    <div className="flex min-h-[calc(100vh-140px)] flex-col justify-between space-y-8 font-sans text-neutral-900 dark:text-neutral-100 max-w-2xl mx-auto py-4">
      {/* 1. Üst Kısım: SF İkonu & Büyük Başlık */}
      <div className="space-y-4 text-center sm:text-left">
        <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3.5 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 shadow-sm">
          <Sparkles className="w-3.5 h-3.5" />
          <span>ScoutFit Akıllı Fitness & Beslenme Sistemi</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-neutral-50 leading-tight">
          Veriye dayalı, sade ve <br className="hidden sm:inline" />
          <span className="text-emerald-600 dark:text-emerald-500">kesintisiz disiplin.</span>
        </h1>

        <p className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400 max-w-xl">
          Karmaşık menüler ve süslü grafikler olmadan; hedefine göre hesaplanan günlük kalori bütçesi, pedometre entegrasyonu ve hızlı besin analizi.
        </p>
      </div>

      {/* 2. Akıllı Öne Çıkan Özellikler (3'lü Kart Izgarası) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-sm space-y-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
            <Flame className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
            Dinamik Bütçe
          </h3>
          <p className="text-[11px] leading-relaxed text-neutral-400 dark:text-neutral-500">
            Attığın adımlar ve antrenmanların harcadığı kalori anında bütçene eklenir.
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-sm space-y-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
            <Footprints className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
            Donanım Takibi
          </h3>
          <p className="text-[11px] leading-relaxed text-neutral-400 dark:text-neutral-500">
            Telefonda dahili sensörle, tarayıcıda ise simülasyonla kesintisiz hareket takibi.
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-sm space-y-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <h3 className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
            Doğrudan Koç
          </h3>
          <p className="text-[11px] leading-relaxed text-neutral-400 dark:text-neutral-500">
            Destan yazmayan, tek odaklı ve pratik porsiyon önerisi veren akıllı asistan.
          </p>
        </div>
      </div>

      {/* 3. Günün Akıllı İpucu Kutusu */}
      <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 flex items-start gap-3">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
          <span className="font-semibold text-neutral-900 dark:text-neutral-100 block mb-0.5">
            Günün Tavsiyesi:
          </span>
          Protein sentezini maksimize etmek için öğünlerini gün içine 3-4 eşit porsiyonda dağıt ve antrenman sonrası hidrasyonunu ihmal etme.
        </div>
      </div>

      {/* 4. Alt Eylem Alanı */}
      <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800/80 flex flex-col sm:flex-row items-center justify-between gap-3">
        <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-500 dark:text-neutral-400 select-none">
          <input
            type="checkbox"
            checked={birDahaGosterme}
            onChange={(e) => setBirDahaGosterme(e.target.checked)}
            className="rounded border-neutral-300 dark:border-neutral-700 text-emerald-600 focus:ring-emerald-500"
          />
          <span>Bu karşılama ekranını bir daha gösterme</span>
        </label>

        <button
          type="button"
          onClick={() => onBasla(birDahaGosterme)}
          className="flex min-h-[42px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-emerald-600 dark:bg-emerald-500 px-6 py-2.5 text-xs font-semibold text-white transition-all hover:opacity-95 active:scale-95 shadow-sm"
        >
          <span>Panele Geç</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}