import { useState, useEffect, useRef, useMemo } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { yemekAnalizEt, aiYemekAnalizEt } from "@/lib/yemek";
import { useOgun } from "@/lib/ogun";
import type { Section } from "./shell";
import {
  Camera,
  X,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Star,
} from "lucide-react";
import { AiQuickMealModal } from "./aiQuickMealModal";
import { FridgeRecipeModal } from "./fridgeRecipeModal";
import { MealShortcuts } from "./mealShortcuts";
import { useFavoriteMeals, favorilerdeVarMi } from "@/lib/favoriteMealsStore";
import { ogunKaydetVeyaKuyrugaAl } from "@/lib/offlineQueue";

interface BesinOgun {
  id: string;
  ad: string;
  kalori: number;
  protein: number;
  karb: number;
  yag: number;
  ogunTipi: "Kahvaltı" | "Öğle" | "Akşam" | "Ara Öğün";
}

interface TarananUrunBilgi {
  ad: string;
  cal100: number;
  prot100: number;
  carb100: number;
  fat100: number;
  tahmini?: boolean;
}

export function MealsView({ git: _git }: { git?: (s: Section) => void }) {
  const hamOgunler = useOgun((s) => s.ogunler);
  const silOgun = useOgun((s) => s.silOgun);
  const { favoriler, favoriDegistir } = useFavoriteMeals();

  const ogunler: BesinOgun[] = useMemo(
    () =>
      hamOgunler.map((o) => ({
        id: o.id,
        ad: o.isim,
        kalori: o.kalori,
        protein: o.protein ?? 0,
        karb: o.karb ?? 0,
        yag: o.yag ?? 0,
        ogunTipi: o.ogunTipi ?? "Ara Öğün",
      })),
    [hamOgunler]
  );

  const ogunEkle = (item: Omit<BesinOgun, "id">) => {
    return ogunKaydetVeyaKuyrugaAl({
      tarih: new Date().toISOString(),
      isim: item.ad,
      kalori: item.kalori,
      protein: item.protein,
      karb: item.karb,
      yag: item.yag,
      ogunTipi: item.ogunTipi,
    });
  };

  const [yeniAd, setYeniAd] = useState("");
  const [yeniKalori, setYeniKalori] = useState("");
  const [yeniProtein, setYeniProtein] = useState("");
  const [yeniKarb, setYeniKarb] = useState("");
  const [yeniYag, setYeniYag] = useState("");
  const [ogunTipi, setOgunTipi] = useState<"Kahvaltı" | "Öğle" | "Akşam" | "Ara Öğün">("Kahvaltı");

  const [aiGirdi, setAiGirdi] = useState("");
  const [aiYukleniyor, setAiYukleniyor] = useState(false);
  const [aiMesaj, setAiMesaj] = useState<string | null>(null);

  const [kameraAcik, setKameraAcik] = useState(false);
  const [barkodYukleniyor, setBarkodYukleniyor] = useState(false);
  const [kameraHata, setKameraHata] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  const [tarananUrun, setTarananUrun] = useState<TarananUrunBilgi | null>(null);
  const [girilenGram, setGirilenGram] = useState<number>(100);
  const [aiHizliModalAcik, setAiHizliModalAcik] = useState(false);
  const [dolapModalAcik, setDolapModalAcik] = useState(false);

  const kamerayiDurdur = () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          scannerRef.current.stop().catch(() => {});
        }
        scannerRef.current.clear();
      } catch (e) {
        console.warn("Kamera kapatma:", e);
      }
      scannerRef.current = null;
    }
    setKameraAcik(false);
  };

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    if (kameraAcik) {
      setKameraHata(null);

      timer = setTimeout(async () => {
        try {
          const container = document.getElementById("kamera-okuyucu-alani");
          if (!container) {
            setKameraHata("Kamera alanı bulunamadı.");
            return;
          }

          if (scannerRef.current) {
            try {
              if (scannerRef.current.isScanning) {
                await scannerRef.current.stop();
              }
              scannerRef.current.clear();
            } catch {}
          }

          const qrScanner = new Html5Qrcode("kamera-okuyucu-alani");
          scannerRef.current = qrScanner;

          try {
            await qrScanner.start(
              { facingMode: "environment" },
              {
                fps: 10,
                qrbox: { width: 250, height: 180 },
                aspectRatio: 1.777,
              },
              (barkodMetni) => {
                barkodlaUrunGetir(barkodMetni);
                kamerayiDurdur();
              },
              () => {}
            );
            return;
          } catch (e1) {
            console.warn("facingMode başarısız:", e1);
          }

          const kameralar = await Html5Qrcode.getCameras();
          if (!kameralar || kameralar.length === 0) {
            setKameraHata("Kamera bulunamadı. İzinleri kontrol et.");
            return;
          }

          const arka =
            kameralar.find((c) => {
              const l = (c.label || "").toLowerCase();
              return l.includes("back") || l.includes("rear") || l.includes("arka");
            }) || kameralar[kameralar.length - 1];

          await qrScanner.start(
            arka.id,
            {
              fps: 10,
              qrbox: { width: 250, height: 180 },
              aspectRatio: 1.777,
            },
            (barkodMetni) => {
              barkodlaUrunGetir(barkodMetni);
              kamerayiDurdur();
            },
            () => {}
          );
        } catch (err: any) {
          console.error("Kamera hatası:", err);
          setKameraHata(
            err?.message ||
              "Kamera açılamadı. Tarayıcı veya uygulama kamera izinlerini kontrol edin."
          );
        }
      }, 600);
    }

    return () => {
      clearTimeout(timer);
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            scannerRef.current.stop().catch(() => {});
          }
          scannerRef.current.clear();
        } catch {}
        scannerRef.current = null;
      }
    };
  }, [kameraAcik]);

  const barkodlaUrunGetir = async (barkod: string) => {
    setBarkodYukleniyor(true);
    setKameraHata(null);

    try {
      const res = await fetch(
        `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barkod)}.json?fields=product_name,product_name_tr,brands,nutriments,product_quantity`,
        { signal: AbortSignal.timeout(15000) }
      );
      const data = await res.json();

      if (data.status === 1 && data.product) {
        const prod = data.product;
        const n = prod.nutriments || {};
        const say = (...anahtarlar: string[]) => {
          for (const k of anahtarlar) {
            const v = Number(n[k]);
            if (Number.isFinite(v) && v > 0) return v;
          }
          return 0;
        };

        const ad = prod.product_name_tr || prod.product_name || "Barkodlu Ürün";
        let prot = say("proteins_100g", "proteins");
        let carb = say("carbohydrates_100g", "carbohydrates");
        let fat = say("fat_100g", "fat");

        let cal = say("energy-kcal_100g", "energy-kcal", "energy-kcal_value");
        if (!cal) {
          const kj = say("energy-kj_100g", "energy_100g", "energy-kj");
          if (kj) cal = kj / 4.184;
        }
        if (!cal && (prot || carb || fat)) cal = prot * 4 + carb * 4 + fat * 9;

        let tahmini = false;
        if (!cal && !prot && !carb && !fat) {
          try {
            const marka = prod.brands ? `${String(prod.brands).split(",")[0]} ` : "";
            const t = await aiYemekAnalizEt(`100 gram ${marka}${ad}`);
            cal = t.kalori;
            prot = t.protein;
            carb = t.karbonhidrat ?? t.karb ?? 0;
            fat = t.yag;
            tahmini = cal > 0;
          } catch {}
        }

        if (!cal) {
          setKameraHata(`"${ad}" bulundu ancak besin değeri içermiyor.`);
          return;
        }

        let varsayilanGram = 100;
        if (prod.product_quantity && !isNaN(Number(prod.product_quantity))) {
          varsayilanGram = Number(prod.product_quantity);
        }

        setTarananUrun({
          ad,
          cal100: Math.round(cal),
          prot100: Math.round(prot),
          carb100: Math.round(carb),
          fat100: Math.round(fat),
          tahmini,
        });
        setGirilenGram(varsayilanGram);
      } else {
        setKameraHata(`Barkod (${barkod}) veritabanında bulunamadı.`);
      }
    } catch {
      setKameraHata("Ürün taranırken bağlantı hatası oluştu.");
    } finally {
      setBarkodYukleniyor(false);
    }
  };

  const tarananUrunuOnaylaVeEkle = () => {
    if (!tarananUrun) return;

    const oran = (girilenGram || 100) / 100;
    const hesaplananCal = Math.round(tarananUrun.cal100 * oran);
    const hesaplananProt = Math.round(tarananUrun.prot100 * oran);
    const hesaplananCarb = Math.round(tarananUrun.carb100 * oran);
    const hesaplananFat = Math.round(tarananUrun.fat100 * oran);

    const yeniOgun: Omit<BesinOgun, "id"> = {
      ad: `${tarananUrun.ad} (${girilenGram}g)`,
      kalori: hesaplananCal,
      protein: hesaplananProt,
      karb: hesaplananCarb,
      yag: hesaplananFat,
      ogunTipi,
    };

    ogunEkle(yeniOgun);
    setAiMesaj(`Eklendi: ${yeniOgun.ad} · ${hesaplananCal} kcal`);
    setTarananUrun(null);
  };

  const handleAiAnalizVeKaydet = async () => {
    if (!aiGirdi.trim() || aiYukleniyor) return;

    const yemekMetni = aiGirdi.trim();
    setAiYukleniyor(true);
    setAiMesaj(null);

    try {
      const sonuc = await yemekAnalizEt(yemekMetni);

      const yeniOgun: Omit<BesinOgun, "id"> = {
        ad: sonuc.ad || yemekMetni,
        kalori: Number(sonuc.kalori) || 0,
        protein: Number(sonuc.protein) || 0,
        karb: Number(sonuc.karbonhidrat) || 0,
        yag: Number(sonuc.yag) || 0,
        ogunTipi,
      };

      ogunEkle(yeniOgun);
      setAiGirdi("");
      setAiMesaj(
        `Eklendi: ${yeniOgun.ad} (${yeniOgun.kalori} kcal · P ${yeniOgun.protein}g · K ${yeniOgun.karb}g · Y ${yeniOgun.yag}g)`
      );
    } catch (err: any) {
      setAiMesaj("Bağlantı hatası: " + (err?.message || "Bilinmeyen hata"));
    } finally {
      setAiYukleniyor(false);
    }
  };

  const toplamKalori = ogunler.reduce((acc, o) => acc + o.kalori, 0);
  const toplamProtein = ogunler.reduce((acc, o) => acc + o.protein, 0);
  const toplamKarb = ogunler.reduce((acc, o) => acc + o.karb, 0);
  const toplamYag = ogunler.reduce((acc, o) => acc + o.yag, 0);
  const toplamMakroGr = toplamProtein + toplamKarb + toplamYag;
  const protOran = toplamMakroGr > 0 ? Math.round((toplamProtein / toplamMakroGr) * 100) : 0;
  const karbOran = toplamMakroGr > 0 ? Math.round((toplamKarb / toplamMakroGr) * 100) : 0;
  const yagOran = toplamMakroGr > 0 ? Math.max(0, 100 - protOran - karbOran) : 0;

  const manuelOgunEkle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!yeniAd.trim() || !yeniKalori) return;

    const yeni: Omit<BesinOgun, "id"> = {
      ad: yeniAd.trim(),
      kalori: Number(yeniKalori) || 0,
      protein: Number(yeniProtein) || 0,
      karb: Number(yeniKarb) || 0,
      yag: Number(yeniYag) || 0,
      ogunTipi,
    };

    ogunEkle(yeni);
    setYeniAd("");
    setYeniKalori("");
    setYeniProtein("");
    setYeniKarb("");
    setYeniYag("");
  };

  return (
    <div className="space-y-4 pb-12 font-sans text-neutral-900 dark:text-neutral-100">
      {/* Üst Başlık & Barkod Butonu */}
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
          Beslenme
        </h1>

        <button
          type="button"
          onClick={() => {
            setKameraHata(null);
            setKameraAcik(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors shrink-0"
        >
          <Camera className="w-3.5 h-3.5 text-neutral-400" />
          <span>Barkod</span>
        </button>
      </div>

      {/* Günlük Makro Özeti Kartı */}
      <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-4">
        <div className="flex items-baseline justify-between">
          <div>
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 block">
              Bugün Alınan
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="text-2xl font-bold tracking-tight tabular-nums text-neutral-900 dark:text-neutral-50">
                {toplamKalori.toLocaleString()}
              </span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                kcal
              </span>
            </div>
          </div>
          <span className="text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
            {ogunler.length} öğün
          </span>
        </div>

        {/* Makro Dağılım Çubuğu */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800 flex">
          {toplamMakroGr > 0 && (
            <>
              <div className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-300" style={{ width: `${protOran}%` }} />
              <div className="h-full bg-neutral-500 dark:bg-neutral-400 transition-all duration-300" style={{ width: `${karbOran}%` }} />
              <div className="h-full bg-neutral-300 dark:bg-neutral-600 transition-all duration-300" style={{ width: `${yagOran}%` }} />
            </>
          )}
        </div>

        <div className="grid grid-cols-3 divide-x divide-neutral-200 dark:divide-neutral-800 pt-0.5">
          <div className="pr-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-500" />
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">Protein</span>
            </div>
            <div className="mt-1 text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
              {toplamProtein} <span className="text-xs font-normal text-neutral-500">g</span>
            </div>
          </div>
          <div className="px-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-neutral-500 dark:bg-neutral-400" />
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">Karb</span>
            </div>
            <div className="mt-1 text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
              {toplamKarb} <span className="text-xs font-normal text-neutral-500">g</span>
            </div>
          </div>
          <div className="pl-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-neutral-300 dark:bg-neutral-600" />
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">Yağ</span>
            </div>
            <div className="mt-1 text-sm font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
              {toplamYag} <span className="text-xs font-normal text-neutral-500">g</span>
            </div>
          </div>
        </div>
      </section>

      {/* Öğün Ekle Kartı */}
      <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-xs font-semibold text-neutral-900 dark:text-neutral-50">
            Öğün Ekle
          </h2>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setDolapModalAcik(true)}
              className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 px-2.5 py-1 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              Tarif Bul
            </button>
            <button
              type="button"
              onClick={() => setAiHizliModalAcik(true)}
              className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 px-2.5 py-1 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              Cümleyle Ekle
            </button>
            <select
              value={ogunTipi}
              onChange={(e) => setOgunTipi(e.target.value as any)}
              className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 px-2.5 py-1 text-xs font-medium text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
            >
              <option value="Kahvaltı">Kahvaltı</option>
              <option value="Öğle">Öğle</option>
              <option value="Akşam">Akşam</option>
              <option value="Ara Öğün">Ara Öğün</option>
            </select>
          </div>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Örn: 200g tavuk göğsü, 1 porsiyon greçka ve ayran"
            value={aiGirdi}
            onChange={(e) => setAiGirdi(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAiAnalizVeKaydet()}
            className="flex-1 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 px-3.5 py-2.5 text-xs text-neutral-900 dark:text-neutral-100 outline-none placeholder:text-neutral-400 focus:border-neutral-500 transition-colors"
          />
          <button
            type="button"
            onClick={handleAiAnalizVeKaydet}
            disabled={aiYukleniyor || !aiGirdi.trim()}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-neutral-900 dark:bg-neutral-100 px-4 py-2 text-xs font-semibold text-white dark:text-neutral-950 transition-opacity hover:opacity-90 disabled:opacity-40 active:scale-95 whitespace-nowrap"
          >
            {aiYukleniyor ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Hesaplanıyor</span>
              </>
            ) : (
              <span>Ekle</span>
            )}
          </button>
        </div>

        {aiMesaj && (
          <div className="flex items-start gap-2 rounded-xl border border-neutral-200/70 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/50 p-3 text-xs text-neutral-800 dark:text-neutral-200">
            {aiMesaj.startsWith("Bağlantı hatası") ? (
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            )}
            <span className="leading-snug">{aiMesaj}</span>
          </div>
        )}
      </section>

      {/* Hızlı Kısayollar: Favori Öğünler & Dünü Kopyala */}
      <MealShortcuts
        varsayilanOgunTipi={ogunTipi}
        onBilgi={(mesaj) => setAiMesaj(mesaj)}
      />

      {/* Manuel Ekleme Akordeon */}
      <details className="group rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
        <summary className="cursor-pointer text-xs font-medium text-neutral-600 dark:text-neutral-300 list-none flex items-center justify-between">
          <span>Manuel Değer Gir</span>
          <ChevronDown className="w-4 h-4 text-neutral-400 transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <form onSubmit={manuelOgunEkle} className="mt-4 space-y-2.5 pt-4 border-t border-neutral-200/70 dark:border-neutral-800">
          <input
            type="text"
            placeholder="Besin Adı"
            value={yeniAd}
            onChange={(e) => setYeniAd(e.target.value)}
            className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 px-3.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
          />
          <div className="grid grid-cols-4 gap-2">
            <input
              type="number"
              placeholder="kcal"
              value={yeniKalori}
              onChange={(e) => setYeniKalori(e.target.value)}
              className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 p-2 text-center text-xs tabular-nums text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
            />
            <input
              type="number"
              placeholder="Prot (g)"
              value={yeniProtein}
              onChange={(e) => setYeniProtein(e.target.value)}
              className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 p-2 text-center text-xs tabular-nums text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
            />
            <input
              type="number"
              placeholder="Karb (g)"
              value={yeniKarb}
              onChange={(e) => setYeniKarb(e.target.value)}
              className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 p-2 text-center text-xs tabular-nums text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
            />
            <input
              type="number"
              placeholder="Yağ (g)"
              value={yeniYag}
              onChange={(e) => setYeniYag(e.target.value)}
              className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 p-2 text-center text-xs tabular-nums text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
            />
          </div>
          <button
            type="submit"
            className="w-full min-h-[38px] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 py-2 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            Manuel Ekle
          </button>
        </form>
      </details>

      {/* Öğün Listesi */}
      <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
        <h2 className="text-xs font-semibold text-neutral-900 dark:text-neutral-50 mb-2.5">
          Bugünkü Öğünler
        </h2>
        {ogunler.length === 0 ? (
          <p className="text-xs text-neutral-500 dark:text-neutral-400 py-6 text-center">
            Henüz kayıt yok. Yukarıya ne yediğini yazıp ekleyebilirsin.
          </p>
        ) : (
          <div className="divide-y divide-neutral-200/70 dark:divide-neutral-800">
            {ogunler.map((item) => {
              const favoride = favorilerdeVarMi(favoriler, item.ad, item.kalori);
              return (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 px-2 py-0.5 text-[10px] font-medium text-neutral-500 dark:text-neutral-400 shrink-0">
                      {item.ogunTipi}
                    </span>
                    <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                      {item.ad}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100">{item.kalori} kcal</span>
                    <span>·</span>
                    <span>P {item.protein}g</span>
                    <span>·</span>
                    <span>K {item.karb}g</span>
                    <span>·</span>
                    <span>Y {item.yag}g</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      favoriDegistir({
                        ad: item.ad,
                        kalori: item.kalori,
                        protein: item.protein,
                        karb: item.karb,
                        yag: item.yag,
                        ogunTipi: item.ogunTipi,
                      })
                    }
                    className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${
                      favoride
                        ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                        : "text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    }`}
                    aria-label={favoride ? "Favorilerden çıkar" : "Favorilere ekle"}
                    title={favoride ? "Favorilerde" : "Favorilere kaydet"}
                  >
                    <Star className={`w-3.5 h-3.5 ${favoride ? "fill-current" : ""}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => silOgun(item.id)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:text-rose-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    aria-label="Öğünü sil"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Barkod Gramaj Ayar Modalı */}
      {tarananUrun && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-neutral-200/70 dark:border-neutral-800 pb-3">
              <div>
                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 block">
                  Barkod Bulundu
                </span>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50 mt-0.5">
                  {tarananUrun.ad}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTarananUrun(null)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="text-xs text-neutral-500 dark:text-neutral-400 block mb-1.5">
                  Miktar (gram)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={girilenGram}
                    onChange={(e) => setGirilenGram(Math.max(1, Number(e.target.value) || 0))}
                    className="flex-1 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 p-2 text-center text-base font-bold tabular-nums text-neutral-900 dark:text-neutral-50 outline-none focus:border-neutral-500"
                  />
                  <span className="text-xs text-neutral-500">g</span>
                </div>
              </div>

              <div className="grid grid-cols-4 divide-x divide-neutral-200/70 dark:divide-neutral-800 rounded-xl border border-neutral-200/70 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/40 py-2.5 text-center">
                <div>
                  <span className="text-[10px] text-neutral-500 block">Kalori</span>
                  <span className="text-xs font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                    {Math.round(tarananUrun.cal100 * ((girilenGram || 0) / 100))}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-neutral-500 block">Prot</span>
                  <span className="text-xs font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                    {Math.round(tarananUrun.prot100 * ((girilenGram || 0) / 100))}g
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-neutral-500 block">Karb</span>
                  <span className="text-xs font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                    {Math.round(tarananUrun.carb100 * ((girilenGram || 0) / 100))}g
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-neutral-500 block">Yağ</span>
                  <span className="text-xs font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                    {Math.round(tarananUrun.fat100 * ((girilenGram || 0) / 100))}g
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={tarananUrunuOnaylaVeEkle}
                className="w-full min-h-[40px] rounded-xl bg-neutral-900 dark:bg-neutral-100 py-2 text-xs font-semibold text-white dark:text-neutral-950 transition-opacity hover:opacity-90 active:scale-[0.99]"
              >
                {girilenGram}g Olarak Ekle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Kamera Modalı */}
      {kameraAcik && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-neutral-200/70 dark:border-neutral-800 pb-3 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">Barkodu Hizala</h3>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Kamerayı ürün barkoduna tutun</p>
              </div>
              <button
                type="button"
                onClick={kamerayiDurdur}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-hidden rounded-xl bg-black relative">
              <div
                id="kamera-okuyucu-alani"
                className="w-full"
                style={{ height: "260px", minHeight: "260px" }}
              />
              {barkodYukleniyor && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/70 text-white text-xs font-medium">
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  Ürün aranıyor...
                </div>
              )}
            </div>

            {kameraHata && (
              <p className="mt-2.5 text-center text-xs text-rose-500">{kameraHata}</p>
            )}

            <button
              type="button"
              onClick={kamerayiDurdur}
              className="mt-3.5 w-full min-h-[38px] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            >
              Taramayı İptal Et
            </button>
          </div>
        </div>
      )}
      {/* AI ile Hızlı Öğün Ekleme Modalı */}
      <AiQuickMealModal
        acik={aiHizliModalAcik}
        varsayilanOgunTipi={ogunTipi}
        onKapat={() => setAiHizliModalAcik(false)}
        onEkle={(yeniOgun) => {
          ogunEkle(yeniOgun);
          setOgunTipi(yeniOgun.ogunTipi);
          setAiMesaj(
            `Eklendi: ${yeniOgun.ad} (${yeniOgun.kalori} kcal · P ${yeniOgun.protein}g · K ${yeniOgun.karb}g · Y ${yeniOgun.yag}g)`
          );
        }}
      />
      {/* Buzdolabı / Dolap Modu Tarif Modalı */}
      <FridgeRecipeModal
        acik={dolapModalAcik}
        varsayilanOgunTipi={ogunTipi}
        onKapat={() => setDolapModalAcik(false)}
        onTarifEkle={(tarifOgun) => {
          const durum = ogunEkle(tarifOgun);
          setAiMesaj(
            durum === "kuyrukta"
              ? `Çevrimdışı kuyruğa alındı: ${tarifOgun.ad}`
              : `Tarif eklendi: ${tarifOgun.ad} (${tarifOgun.kalori} kcal · P ${tarifOgun.protein}g)`
          );
        }}
      />
    </div>
  );
}
