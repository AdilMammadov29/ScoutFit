import React, { useState, useMemo } from "react";
import { X, Loader2, AlertCircle, Clock, Plus, Check } from "lucide-react";
import { sendAIChatRequest, AI_CONFIG } from "@/services/ai/client";
import { useFit } from "@/lib/store";
import { useOgun } from "@/lib/ogun";
import { useIntelligence } from "@/lib/intelligenceStore";
import { profildenHesap } from "@/lib/engine";
import type { OgunTipi, AiOgunKaydi } from "./aiQuickMealModal";

interface FridgeRecipeModalProps {
  acik: boolean;
  varsayilanOgunTipi: OgunTipi;
  onKapat: () => void;
  onTarifEkle?: (ogun: AiOgunKaydi) => void;
}

type EkipmanFiltresi = "Fark etmez" | "Sadece ocak/tava" | "Fırınsız" | "Hızlı <15 dk";

interface OnerilenTarif {
  isim: string;
  sureDk: number;
  malzemeler: string[];
  yapilis: string;
  kalori: number;
  protein: number;
  karb: number;
  yag: number;
}

const HAZIR_MALZEMELER = [
  "Yumurta",
  "Tavuk göğsü",
  "Yoğurt",
  "Yulaf",
  "Lor peyniri",
  "Ton balığı",
  "Pirinç",
  "Patates",
  "Muz",
  "Tam buğday ekmek",
];

const EKIPMAN_SECENEKLERI: EkipmanFiltresi[] = [
  "Fark etmez",
  "Sadece ocak/tava",
  "Fırınsız",
  "Hızlı <15 dk",
];

async function dolaptanTarifUret(params: {
  malzemeler: string;
  ekipman: EkipmanFiltresi;
  kalanKalori: number;
  kalanProtein: number;
}): Promise<OnerilenTarif[]> {
  const filtreKurali =
    params.ekipman === "Fark etmez"
      ? "Ekipman kısıtı yok, pratik ev tarifi olsun."
      : `Kısıt: "${params.ekipman}" kuralına kesinlikle uygun olsun.`;

  const hedefKaloriNotu =
    params.kalanKalori > 150
      ? `Kullanıcının bugün kalan kalori bütçesi yaklaşık ${params.kalanKalori} kcal, kalan protein ihtiyacı yaklaşık ${params.kalanProtein}g. Tariflerin porsiyonunu bu hedefi destekleyecek şekilde dengele.`
      : `Kullanıcının günlük kalori bütçesi dolmaya yakın; hafif ama yüksek proteinli (kalan protein ihtiyacı ~${Math.max(15, params.kalanProtein)}g) dengeli tarif öner.`;

  const sistemPrompt = `Sen pratik sporcu beslenmesi şefisin. Kullanıcının elindeki malzemelerle (tuz, karabiber, su, az zeytinyağı gibi temel mutfak malzemeleri varsayılabilir) 2 adet pratik, lezzetli tarif öner.

KURALLAR:
1. ${filtreKurali}
2. ${hedefKaloriNotu}
3. Sadece geçerli bir JSON nesnesi döndür; markdown veya açıklama ekleme.
4. JSON şeması birebir şu olmalı:
{"tarifler":[{"isim":"Tarif Adı","sureDk":12,"malzemeler":["2 yumurta","100g lor peyniri"],"yapilis":"Kısa 2-3 cümlelik net yapılış.","kalori":320,"protein":28,"karbonhidrat":14,"yag":16}]}`;

  const yanit = await sendAIChatRequest(
    [
      { role: "system", content: sistemPrompt },
      { role: "user", content: `Elimdeki malzemeler: ${params.malzemeler}` },
    ],
    {
      model: AI_CONFIG.models.food || AI_CONFIG.models.coach,
      temperature: 0.35,
      maxTokens: 1500,
    }
  );

  if (!yanit || !yanit.trim()) {
    throw new Error("Yapay zekadan tarif yanıtı alınamadı.");
  }

  const temiz = yanit.replace(/```(?:json)?/gi, "").replace(/```/g, "").trim();
  const eslesme = temiz.match(/\{[\s\S]*\}/);
  if (!eslesme) {
    throw new Error("Tarif verisi ayrıştırılamadı. Lütfen tekrar deneyin.");
  }

  let parsed: any;
  try {
    parsed = JSON.parse(eslesme[0]);
  } catch {
    throw new Error("Tarif yanıtı okunamadı. Lütfen tekrar deneyin.");
  }

  const hamListe = Array.isArray(parsed?.tarifler) ? parsed.tarifler : [];
  const tarifler: OnerilenTarif[] = hamListe
    .slice(0, 2)
    .map((t: any) => ({
      isim: String(t?.isim || "Pratik Sporcu Tarifi").trim(),
      sureDk: Math.max(3, Math.round(Number(t?.sureDk) || 12)),
      malzemeler: Array.isArray(t?.malzemeler)
        ? t.malzemeler.map((m: unknown) => String(m).trim()).filter(Boolean)
        : [],
      yapilis: String(t?.yapilis || "").trim(),
      kalori: Math.max(0, Math.round(Number(t?.kalori) || 0)),
      protein: Math.max(0, Math.round(Number(t?.protein) || 0)),
      karb: Math.max(0, Math.round(Number(t?.karbonhidrat ?? t?.karb) || 0)),
      yag: Math.max(0, Math.round(Number(t?.yag) || 0)),
    }))
    .filter((t: OnerilenTarif) => t.isim.length > 0 && t.kalori > 0);

  if (tarifler.length === 0) {
    throw new Error("Bu malzemelerle uygun tarif oluşturulamadı. 3-5 malzeme yazıp tekrar deneyin.");
  }

  return tarifler;
}

export function FridgeRecipeModal({
  acik,
  varsayilanOgunTipi,
  onKapat,
  onTarifEkle,
}: FridgeRecipeModalProps) {
  const profil = useFit((s) => s.profil);
  const ogunler = useOgun((s) => s.ogunler);
  const telafiPlani = useIntelligence((s) => s.telafiPlani);

  const [secilenChip, setSecilenChip] = useState<string[]>([]);
  const [ekMetin, setEkMetin] = useState("");
  const [ekipman, setEkipman] = useState<EkipmanFiltresi>("Fark etmez");
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [tarifler, setTarifler] = useState<OnerilenTarif[]>([]);
  const [eklenenIdx, setEklenenIdx] = useState<number | null>(null);

  const bugunStr = new Date().toISOString().split("T")[0];

  const { kalanKalori, kalanProtein, hedefKalori, hedefProtein } = useMemo(() => {
    const hesap = profil ? profildenHesap(profil) : null;
    const taban =
      Number(profil?.hedefKalori) ||
      Number(profil?.gunlukKalori) ||
      Number(hesap?.gunlukKalori) ||
      2200;
    const kesinti = telafiPlani?.aktif ? telafiPlani.gunlukDusulecekKcal : 0;
    const hKalori = Math.max(1300, taban - kesinti);
    const hProtein = Math.round((profil?.kilo || 75) * 1.8);

    const bugunOgunler = ogunler.filter((o) => !o.tarih || o.tarih.startsWith(bugunStr));
    const alinanKcal = bugunOgunler.reduce((t, o) => t + (Number(o.kalori) || 0), 0);
    const alinanProt = bugunOgunler.reduce((t, o) => t + (Number(o.protein) || 0), 0);

    return {
      hedefKalori: hKalori,
      hedefProtein: hProtein,
      kalanKalori: Math.max(0, hKalori - alinanKcal),
      kalanProtein: Math.max(0, hProtein - alinanProt),
    };
  }, [profil, ogunler, telafiPlani, bugunStr]);

  if (!acik) return null;

  const chipDegistir = (malzeme: string) => {
    setSecilenChip((prev) =>
      prev.includes(malzeme) ? prev.filter((m) => m !== malzeme) : [...prev, malzeme]
    );
  };

  const birlesikMalzemeler = [
    ...secilenChip,
    ...ekMetin
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  ].join(", ");

  const handleTarifOner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!birlesikMalzemeler || yukleniyor) return;

    setYukleniyor(true);
    setHata(null);
    setEklenenIdx(null);

    try {
      const sonuc = await dolaptanTarifUret({
        malzemeler: birlesikMalzemeler,
        ekipman,
        kalanKalori,
        kalanProtein,
      });
      setTarifler(sonuc);
    } catch (err: any) {
      setHata(
        err?.message ||
          "Tarif önerisi şu an alınamadı. İnternet bağlantınızı kontrol edip tekrar deneyin."
      );
    } finally {
      setYukleniyor(false);
    }
  };

  const handleTarifiKaydet = (tarif: OnerilenTarif, idx: number) => {
    if (!onTarifEkle) return;
    onTarifEkle({
      ad: tarif.isim,
      kalori: tarif.kalori,
      protein: tarif.protein,
      karb: tarif.karb,
      yag: tarif.yag,
      ogunTipi: varsayilanOgunTipi,
    });
    setEklenenIdx(idx);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs font-sans"
      onClick={() => !yukleniyor && onKapat()}
    >
      <div
        className="w-full max-w-md min-h-0 max-h-[88dvh] overflow-y-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-xl text-neutral-900 dark:text-neutral-100 space-y-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Başlık */}
        <div className="flex items-center justify-between gap-3 border-b border-neutral-200 dark:border-neutral-800 pb-2.5">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
            Elindeki Malzemeyle Tarif
          </h3>
          <button
            type="button"
            onClick={() => !yukleniyor && onKapat()}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Kalan Hedef Özeti */}
        <div className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 px-3 py-2 text-xs">
          <span className="text-neutral-500 dark:text-neutral-400">Kalan:</span>
          <span className="font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
            {kalanKalori} <span className="font-normal text-neutral-400">/ {hedefKalori} kcal</span>
            {" · "}
            <span className="text-emerald-600 dark:text-emerald-400">{kalanProtein}g</span>{" "}
            <span className="font-normal text-neutral-400">/ {hedefProtein}g prot</span>
          </span>
        </div>

        <form onSubmit={handleTarifOner} className="space-y-3">
          {/* Hızlı Malzeme Seçimi */}
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 block">
              Malzemeler
            </span>
            <div className="flex flex-wrap gap-1.5">
              {HAZIR_MALZEMELER.map((m) => {
                const aktif = secilenChip.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => chipDegistir(m)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      aktif
                        ? "bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950"
                        : "border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/50 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ek Malzeme Girişi (16px / text-base — iOS zoom yapmaz) */}
          <div>
            <input
              type="text"
              value={ekMetin}
              onChange={(e) => setEkMetin(e.target.value)}
              placeholder="Başka malzeme (örn: ıspanak, biber)"
              className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 px-3 py-2 text-base text-neutral-900 dark:text-neutral-100 outline-none placeholder:text-neutral-400 focus:border-neutral-500 transition-colors"
            />
          </div>

          {/* Opsiyonel Ekipman / Süre Filtresi */}
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 block">
              Tercih
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {EKIPMAN_SECENEKLERI.map((secenek) => {
                const aktif = ekipman === secenek;
                return (
                  <button
                    key={secenek}
                    type="button"
                    onClick={() => setEkipman(secenek)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      aktif
                        ? "border border-neutral-900 dark:border-neutral-100 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950"
                        : "border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/40 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    }`}
                  >
                    {secenek}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={yukleniyor || !birlesikMalzemeler}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 dark:bg-neutral-100 px-4 py-2 text-xs font-semibold text-white dark:text-neutral-950 transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {yukleniyor ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Hazırlanıyor...</span>
              </>
            ) : (
              <span>Tarif Göster</span>
            )}
          </button>
        </form>

        {hata && (
          <div className="flex items-start gap-2 rounded-2xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-snug">{hata}</span>
          </div>
        )}

        {/* Önerilen Tarif Kartları */}
        {tarifler.length > 0 && (
          <div className="space-y-3 pt-1">
            {tarifler.map((tarif, idx) => {
              const eklendi = eklenenIdx === idx;
              return (
                <div
                  key={`${tarif.isim}-${idx}`}
                  className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-950/60 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-bold text-neutral-900 dark:text-neutral-50 leading-snug">
                      {tarif.isim}
                    </h4>
                    <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-2 py-0.5 text-[11px] font-medium text-neutral-500 shrink-0">
                      <Clock className="w-3 h-3" />
                      {tarif.sureDk} dk
                    </span>
                  </div>

                  {/* Makro Şeridi */}
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                      {tarif.kalori} kcal
                    </span>
                    <span>·</span>
                    <span>P {tarif.protein}g</span>
                    <span>·</span>
                    <span>K {tarif.karb}g</span>
                    <span>·</span>
                    <span>Y {tarif.yag}g</span>
                  </div>

                  {tarif.malzemeler.length > 0 && (
                    <p className="text-xs text-neutral-600 dark:text-neutral-300">
                      <strong className="font-semibold text-neutral-800 dark:text-neutral-200">
                        Malzemeler:{" "}
                      </strong>
                      {tarif.malzemeler.join(", ")}
                    </p>
                  )}

                  {tarif.yapilis && (
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                      {tarif.yapilis}
                    </p>
                  )}

                  {onTarifEkle && (
                    <button
                      type="button"
                      disabled={eklendi}
                      onClick={() => handleTarifiKaydet(tarif, idx)}
                      className={`mt-1 flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                        eklendi
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                          : "border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      }`}
                    >
                      {eklendi ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Öğünlere Eklendi</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Bu Tarifi Öğüne Ekle</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
