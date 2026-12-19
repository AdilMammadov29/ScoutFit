import React, { useState, useEffect } from "react";
import { X, Loader2, AlertCircle, Check, RotateCcw } from "lucide-react";
import { sendAIChatRequest, AI_CONFIG } from "@/services/ai/client";

export type OgunTipi = "Kahvaltı" | "Öğle" | "Akşam" | "Ara Öğün";

export interface AiOgunKaydi {
  ad: string;
  kalori: number;
  protein: number;
  karb: number;
  yag: number;
  ogunTipi: OgunTipi;
}

interface AiQuickMealModalProps {
  acik: boolean;
  varsayilanOgunTipi: OgunTipi;
  onKapat: () => void;
  onEkle: (ogun: AiOgunKaydi) => void;
}

interface OnizlemeDurumu {
  ad: string;
  kalori: string;
  protein: string;
  karb: string;
  yag: string;
  ogunTipi: OgunTipi;
}

const ORNEK_CUMLELER = [
  "2 haşlanmış yumurta, 3 kaşık lor peyniri, 1 dilim tam buğday ekmek",
  "180g ızgara tavuk göğsü, 1 kase bulgur pilavı ve ayran",
  "1 ölçek whey protein, 1 orta boy muz ve 20g yulaf",
];

async function dogalDilYemekAyristir(cumle: string): Promise<{
  ad: string;
  kalori: number;
  protein: number;
  karb: number;
  yag: number;
}> {
  const sistemPrompt = `Sen uzman bir sporcu beslenme uzmanısın. Kullanıcının doğal dille yazdığı tek veya çoklu yiyecek cümlesinin TOPLAM besin değerlerini gerçekçi standart porsiyonlara göre hesapla.

KURALLAR:
1. Birden fazla yiyecek varsa hepsinin toplam kalori, protein, karbonhidrat ve yağ değerlerini topla ve "isim" alanına kısa, okunaklı bir özet başlık yaz (örn: "2 Yumurta, Lor Peyniri ve Tam Buğday Ekmek").
2. Sadece geçerli bir JSON nesnesi döndür; markdown, açıklama veya ek metin yazma.
3. JSON şeması birebir şu olmalı:
{"isim": "Yemek Özeti", "kalori": 310, "protein": 24, "karbonhidrat": 18, "yag": 14}`;

  const yanit = await sendAIChatRequest(
    [
      { role: "system", content: sistemPrompt },
      { role: "user", content: cumle },
    ],
    {
      model: AI_CONFIG.models.food || AI_CONFIG.models.coach,
      temperature: 0.2,
      maxTokens: 1024,
    }
  );

  if (!yanit || !yanit.trim()) {
    throw new Error("Yapay zekadan yanıt alınamadı. Lütfen tekrar deneyin.");
  }

  const temiz = yanit.replace(/```(?:json)?/gi, "").replace(/```/g, "").trim();
  const eslesme = temiz.match(/\{[\s\S]*\}/);
  if (!eslesme) {
    throw new Error("Besin değerleri ayrıştırılamadı. Cümleyi biraz daha net yazıp tekrar deneyin.");
  }

  let veri: Record<string, unknown>;
  try {
    veri = JSON.parse(eslesme[0]);
  } catch {
    throw new Error("Yapay zeka yanıtı okunamadı. Lütfen tekrar deneyin.");
  }

  const ad = String(veri.isim ?? veri.ad ?? cumle).trim() || cumle;
  const protein = Math.max(0, Math.round(Number(veri.protein) || 0));
  const karb = Math.max(0, Math.round(Number(veri.karbonhidrat ?? veri.karb) || 0));
  const yag = Math.max(0, Math.round(Number(veri.yag) || 0));
  let kalori = Math.max(0, Math.round(Number(veri.kalori) || 0));

  if (kalori === 0 && (protein > 0 || karb > 0 || yag > 0)) {
    kalori = Math.round(protein * 4 + karb * 4 + yag * 9);
  }

  if (kalori === 0 && protein === 0 && karb === 0 && yag === 0) {
    throw new Error("Yiyecek tanınamadı. Miktar ve besin adını belirterek tekrar deneyin.");
  }

  return { ad, kalori, protein, karb, yag };
}

export function AiQuickMealModal({
  acik,
  varsayilanOgunTipi,
  onKapat,
  onEkle,
}: AiQuickMealModalProps) {
  const [cumle, setCumle] = useState("");
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [onizleme, setOnizleme] = useState<OnizlemeDurumu | null>(null);

  useEffect(() => {
    if (acik) {
      setHata(null);
      setOnizleme((prev) =>
        prev ? { ...prev, ogunTipi: varsayilanOgunTipi } : null
      );
    }
  }, [acik, varsayilanOgunTipi]);

  if (!acik) return null;

  const sifirlaVeKapat = () => {
    if (yukleniyor) return;
    setHata(null);
    onKapat();
  };

  const handleAnalizEt = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const temizCumle = cumle.trim();
    if (!temizCumle || yukleniyor) return;

    setYukleniyor(true);
    setHata(null);

    try {
      const sonuc = await dogalDilYemekAyristir(temizCumle);
      setOnizleme({
        ad: sonuc.ad,
        kalori: String(sonuc.kalori),
        protein: String(sonuc.protein),
        karb: String(sonuc.karb),
        yag: String(sonuc.yag),
        ogunTipi: varsayilanOgunTipi,
      });
    } catch (err: any) {
      setHata(
        err?.message ||
          "AI analizi şu an yapılamadı. Tekrar deneyebilir veya mevcut manuel eklemeyi kullanabilirsiniz."
      );
    } finally {
      setYukleniyor(false);
    }
  };

  const handleOnaylaVeEkle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onizleme) return;

    const temizAd = onizleme.ad.trim();
    if (!temizAd) {
      setHata("Lütfen yemek adını boş bırakmayın.");
      return;
    }

    onEkle({
      ad: temizAd,
      kalori: Math.max(0, Math.round(Number(onizleme.kalori) || 0)),
      protein: Math.max(0, Math.round(Number(onizleme.protein) || 0)),
      karb: Math.max(0, Math.round(Number(onizleme.karb) || 0)),
      yag: Math.max(0, Math.round(Number(onizleme.yag) || 0)),
      ogunTipi: onizleme.ogunTipi,
    });

    setCumle("");
    setOnizleme(null);
    setHata(null);
    onKapat();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs font-sans"
      onClick={sifirlaVeKapat}
    >
      <div
        className="w-full max-w-md min-h-0 max-h-[88dvh] overflow-y-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-xl text-neutral-900 dark:text-neutral-100 space-y-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Başlık */}
        <div className="flex items-center justify-between gap-3 border-b border-neutral-200 dark:border-neutral-800 pb-2.5">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
            Cümleyle Öğün Ekle
          </h3>
          <button
            type="button"
            onClick={sifirlaVeKapat}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Doğal Dil Girişi */}
        <form onSubmit={handleAnalizEt} className="space-y-3">
          <div>
            <label className="text-xs font-medium text-neutral-500 dark:text-neutral-400 block mb-1.5">
              Ne yediğini yaz
            </label>
            <textarea
              rows={2}
              value={cumle}
              onChange={(e) => setCumle(e.target.value)}
              placeholder="Örn: 2 haşlanmış yumurta, 3 kaşık lor peyniri, 1 dilim tam buğday ekmek"
              className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 px-3 py-2 text-base leading-snug text-neutral-900 dark:text-neutral-100 outline-none placeholder:text-neutral-400 focus:border-neutral-500 transition-colors resize-none"
            />
          </div>

          {!onizleme && (
            <div className="space-y-1.5">
              <span className="text-[11px] text-neutral-400 dark:text-neutral-500 block">
                Örnekler:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ORNEK_CUMLELER.map((ornek) => (
                  <button
                    key={ornek}
                    type="button"
                    onClick={() => setCumle(ornek)}
                    className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/50 px-2.5 py-1 text-left text-[11px] text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors line-clamp-1"
                  >
                    {ornek}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={yukleniyor || !cumle.trim()}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 dark:bg-neutral-100 px-4 py-2 text-xs font-semibold text-white dark:text-neutral-950 transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            {yukleniyor ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Hesaplanıyor...</span>
              </>
            ) : onizleme ? (
              <>
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Tekrar Hesapla</span>
              </>
            ) : (
              <span>Hesapla</span>
            )}
          </button>
        </form>

        {/* Hata Mesajı */}
        {hata && (
          <div className="flex items-start gap-2 rounded-2xl border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-0.5">
              <p className="font-medium leading-snug">{hata}</p>
              <p className="text-[11px] opacity-80">
                İstersen pencereyi kapatıp mevcut formdan manuel değer girebilirsin.
              </p>
            </div>
          </div>
        )}

        {/* Düzenlenebilir Önizleme Kartı */}
        {onizleme && (
          <form
            onSubmit={handleOnaylaVeEkle}
            className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/50 p-3.5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                Değerleri Kontrol Et
              </span>
              <select
                value={onizleme.ogunTipi}
                onChange={(e) =>
                  setOnizleme({ ...onizleme, ogunTipi: e.target.value as OgunTipi })
                }
                className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-2.5 py-1 text-base font-medium text-neutral-900 dark:text-neutral-100 outline-none"
              >
                <option value="Kahvaltı">Kahvaltı</option>
                <option value="Öğle">Öğle</option>
                <option value="Akşam">Akşam</option>
                <option value="Ara Öğün">Ara Öğün</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] text-neutral-500 dark:text-neutral-400 block mb-1">
                Öğün İsmi
              </label>
              <input
                type="text"
                value={onizleme.ad}
                onChange={(e) => setOnizleme({ ...onizleme, ad: e.target.value })}
                className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-2 text-base font-medium text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="text-[11px] text-neutral-500 dark:text-neutral-400 block mb-1 text-center">
                  Kalori
                </label>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={onizleme.kalori}
                  onChange={(e) => setOnizleme({ ...onizleme, kalori: e.target.value })}
                  className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-2 py-1.5 text-center text-base font-semibold tabular-nums text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
                />
              </div>
              <div>
                <label className="text-[11px] text-neutral-500 dark:text-neutral-400 block mb-1 text-center">
                  Protein (g)
                </label>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={onizleme.protein}
                  onChange={(e) => setOnizleme({ ...onizleme, protein: e.target.value })}
                  className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-2 py-1.5 text-center text-base font-semibold tabular-nums text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
                />
              </div>
              <div>
                <label className="text-[11px] text-neutral-500 dark:text-neutral-400 block mb-1 text-center">
                  Karb (g)
                </label>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={onizleme.karb}
                  onChange={(e) => setOnizleme({ ...onizleme, karb: e.target.value })}
                  className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-2 py-1.5 text-center text-base font-semibold tabular-nums text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
                />
              </div>
              <div>
                <label className="text-[11px] text-neutral-500 dark:text-neutral-400 block mb-1 text-center">
                  Yağ (g)
                </label>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={onizleme.yag}
                  onChange={(e) => setOnizleme({ ...onizleme, yag: e.target.value })}
                  className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-2 py-1.5 text-center text-base font-semibold tabular-nums text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>Ekle</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
