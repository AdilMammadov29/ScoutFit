import { useState, useEffect, useRef, useMemo } from "react";
import { Timer, Play, Pause, RotateCcw, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import { useWorkoutHistory } from "@/lib/workoutHistoryStore";
import { useFit, type Antrenman } from "@/lib/store";
import { sesiHazirla, dinlenmeBildirimiPlanla, dinlenmeBildiriminiIptalEt, dinlenmeBitti } from "@/lib/alerts";

interface SmartRestTimerProps {
  aktifEgzersiz?: string;
}

interface OncekiPerformans {
  egzersizAdi: string;
  agirlikKg: number;
  tekrar: number;
}

const SURE_SECENEKLERI = [60, 90, 120, 180, 240] as const;
const MIN_SURE_SN = 10;
const MAX_SURE_SN = 600;

/**
 * Supabase/localStorage senkronlu antrenman kayıtlarından (useFit.antrenmanlar)
 * "• Hareket: 3 Set × 10 Tekrar @ 40 kg" veya "Hareket 4x10 @ 40kg" satırlarını ayrıştırır.
 */
function antrenmanMetnindenAyristir(antrenmanlar: Antrenman[]): OncekiPerformans[] {
  const bulunanlar: OncekiPerformans[] = [];
  const gorulen = new Set<string>();

  for (const kayit of antrenmanlar) {
    if (!kayit.hareketler) continue;
    const satirlar = kayit.hareketler.split("\n");

    for (const hamSatir of satirlar) {
      const satir = hamSatir.trim();
      if (!satir || satir.startsWith("Toplam Antrenman Hacmi") || satir.startsWith("Pedometre Takibi")) {
        continue;
      }

      // Format 1: "• Bench Press: 3 Set × 10 Tekrar @ 40 kg (...)"
      const detayliEslesme = satir.match(
        /^[•\-*]?\s*([^:]+):\s*\d+\s*Set\s*[×xX]\s*(\d+)\s*Tekrar\s*@\s*(\d+(?:[.,]\d+)?)\s*kg/i
      );
      if (detayliEslesme) {
        const ad = detayliEslesme[1].trim();
        const anahtar = ad.toLowerCase();
        const tekrar = parseInt(detayliEslesme[2], 10) || 0;
        const kg = parseFloat(detayliEslesme[3].replace(",", ".")) || 0;
        if (ad && kg > 0 && tekrar > 0 && !gorulen.has(anahtar)) {
          gorulen.add(anahtar);
          bulunanlar.push({ egzersizAdi: ad, agirlikKg: kg, tekrar });
        }
        continue;
      }

      // Format 2: Serbest not "Bench Press 4×10 @ 40kg" veya "Squat 3x8 60kg"
      const serbestEslesme = satir.match(
        /^[•\-*]?\s*([A-Za-zÇĞİÖŞÜçğıöşü0-9\s]{2,40}?)\s+(?:\d+\s*[×xX]\s*)?(\d+)\s*(?:@|\s)\s*(\d+(?:[.,]\d+)?)\s*kg/i
      );
      if (serbestEslesme) {
        const ad = serbestEslesme[1].trim();
        const anahtar = ad.toLowerCase();
        const tekrar = parseInt(serbestEslesme[2], 10) || 0;
        const kg = parseFloat(serbestEslesme[3].replace(",", ".")) || 0;
        if (ad && kg > 0 && tekrar > 0 && !gorulen.has(anahtar)) {
          gorulen.add(anahtar);
          bulunanlar.push({ egzersizAdi: ad, agirlikKg: kg, tekrar });
        }
      }
    }
  }

  return bulunanlar;
}

function formatSaniye(toplamSn: number): string {
  const dk = Math.floor(toplamSn / 60);
  const sn = toplamSn % 60;
  return `${dk.toString().padStart(2, "0")}:${sn.toString().padStart(2, "0")}`;
}

export function SmartRestTimer({ aktifEgzersiz }: SmartRestTimerProps) {
  const setGecmisi = useWorkoutHistory((s) => s.gecmis);
  const antrenmanlar = useFit((s) => s.antrenmanlar);

  const [seciliSure, setSeciliSure] = useState<number>(90);
  const [kalanSn, setKalanSn] = useState<number>(90);
  const [calisiyor, setCalisiyor] = useState<boolean>(false);
  const [bittiUyari, setBittiUyari] = useState<boolean>(false);
  const [kucultuldu, setKucultuldu] = useState<boolean>(false);
  const [seciliEgzersiz, setSeciliEgzersiz] = useState<string>("");
  const [ozelSureGirdi, setOzelSureGirdi] = useState<string>("");

  const bitisZamaniRef = useRef<number | null>(null);

  // Hem localStorage set geçmişinden hem de Supabase senkronlu antrenman kayıtlarından geçmişi birleştir
  const gecmisPerformanslar = useMemo<OncekiPerformans[]>(() => {
    const liste: OncekiPerformans[] = [];
    const gorulen = new Set<string>();

    for (const kayit of setGecmisi) {
      const anahtar = kayit.egzersizAdi.trim().toLowerCase();
      if (!anahtar || gorulen.has(anahtar)) continue;
      const gecerliSetler = kayit.setler.filter((s) => s.agirlikKg > 0 && s.tekrar > 0);
      const tamamlananSetler = gecerliSetler.filter((s) => s.tamamlandi);
      const referans =
        tamamlananSetler.length > 0
          ? tamamlananSetler[tamamlananSetler.length - 1]
          : gecerliSetler[gecerliSetler.length - 1];

      if (referans) {
        gorulen.add(anahtar);
        liste.push({
          egzersizAdi: kayit.egzersizAdi.trim(),
          agirlikKg: referans.agirlikKg,
          tekrar: referans.tekrar,
        });
      }
    }

    for (const p of antrenmanMetnindenAyristir(antrenmanlar)) {
      const anahtar = p.egzersizAdi.toLowerCase();
      if (!gorulen.has(anahtar)) {
        gorulen.add(anahtar);
        liste.push(p);
      }
    }

    return liste;
  }, [setGecmisi, antrenmanlar]);

  // Gösterilecek önceki egzersiz kaydını belirle
  const aktifOncekiKayit = useMemo<OncekiPerformans | null>(() => {
    if (gecmisPerformanslar.length === 0) return null;

    const aranan = (aktifEgzersiz?.trim() || seciliEgzersiz.trim()).toLowerCase();
    if (aranan) {
      const tamEslesen = gecmisPerformanslar.find(
        (p) => p.egzersizAdi.toLowerCase() === aranan
      );
      if (tamEslesen) return tamEslesen;

      const kismiEslesen = gecmisPerformanslar.find(
        (p) =>
          p.egzersizAdi.toLowerCase().includes(aranan) ||
          aranan.includes(p.egzersizAdi.toLowerCase())
      );
      if (kismiEslesen) return kismiEslesen;
    }

    // Aktif yazılan bir hareket eşleşmediyse en son kaydedilen hareketi göster
    if (!aktifEgzersiz?.trim()) {
      return gecmisPerformanslar[0];
    }

    return null;
  }, [aktifEgzersiz, seciliEgzersiz, gecmisPerformanslar]);

  useEffect(() => {
    if (!calisiyor) return;

    const kontrolEt = () => {
      if (!bitisZamaniRef.current) return;
      const farkSn = Math.max(0, Math.ceil((bitisZamaniRef.current - Date.now()) / 1000));
      setKalanSn(farkSn);

      if (farkSn <= 0) {
        bitisZamaniRef.current = null;
    void dinlenmeBildiriminiIptalEt();
      void dinlenmeBildiriminiIptalEt();
        setCalisiyor(false);
        setBittiUyari(true);

        if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
          try {
            navigator.vibrate([200, 100, 250]);
          } catch {
            /* desteklenmeyen ortam */
          }
        }
      }
    };

    kontrolEt();
    const id = setInterval(kontrolEt, 250);
    return () => clearInterval(id);
  }, [calisiyor]);

  useEffect(() => {
    if (!bittiUyari) return;
    const t = setTimeout(() => setBittiUyari(false), 6000);
    return () => clearTimeout(t);
  }, [bittiUyari]);

  const sureSec = (sn: number) => {
    setSeciliSure(sn);
    setKalanSn(sn);
    setBittiUyari(false);
    sesiHazirla();
    const bitis = Date.now() + sn * 1000;
    bitisZamaniRef.current = bitis;
    void dinlenmeBildirimiPlanla(bitis);
    setCalisiyor(true);
  };

  const baslatDurdur = () => {
    setBittiUyari(false);
    if (calisiyor) {
      if (bitisZamaniRef.current) {
        const kalan = Math.max(0, Math.ceil((bitisZamaniRef.current - Date.now()) / 1000));
        setKalanSn(kalan);
      }
      bitisZamaniRef.current = null;
    void dinlenmeBildiriminiIptalEt();
      void dinlenmeBildiriminiIptalEt();
      setCalisiyor(false);
    } else {
      const baslangic = kalanSn > 0 ? kalanSn : seciliSure;
      setKalanSn(baslangic);
      sesiHazirla();
      const bitis = Date.now() + baslangic * 1000;
      bitisZamaniRef.current = bitis;
      void dinlenmeBildirimiPlanla(bitis);
      setCalisiyor(true);
    }
  };

  const sifirla = () => {
    bitisZamaniRef.current = null;
    void dinlenmeBildiriminiIptalEt();
    setCalisiyor(false);
    setBittiUyari(false);
    setKalanSn(seciliSure);
  };

  const sureDegistir = (farkSn: number) => {
    setBittiUyari(false);
    if (calisiyor && bitisZamaniRef.current) {
      const anlikKalan = Math.max(0, Math.ceil((bitisZamaniRef.current - Date.now()) / 1000));
      const yeniKalan = Math.min(MAX_SURE_SN, Math.max(MIN_SURE_SN, anlikKalan + farkSn));
      bitisZamaniRef.current = Date.now() + yeniKalan * 1000;
      setKalanSn(yeniKalan);
      if (yeniKalan > seciliSure) {
        setSeciliSure(yeniKalan);
      }
    } else {
      const baz = kalanSn > 0 ? kalanSn : seciliSure;
      const yeniSure = Math.min(MAX_SURE_SN, Math.max(MIN_SURE_SN, baz + farkSn));
      setKalanSn(yeniSure);
      setSeciliSure(yeniSure);
    }
  };

  const manuelSureAyarla = (e: React.FormEvent) => {
    e.preventDefault();
    const ham = Number(ozelSureGirdi);
    if (!Number.isFinite(ham) || ham <= 0) return;

    const sinirli = Math.min(MAX_SURE_SN, Math.max(MIN_SURE_SN, Math.round(ham)));
    setSeciliSure(sinirli);
    setKalanSn(sinirli);
    setBittiUyari(false);
    if (calisiyor) {
      bitisZamaniRef.current = Date.now() + sinirli * 1000;
    }
    setOzelSureGirdi("");
  };

  const ilerlemeYuzde =
    seciliSure > 0 ? Math.min(100, Math.max(0, ((seciliSure - kalanSn) / seciliSure) * 100)) : 0;

  return (
    <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-4 z-30 pt-1">
      <div
        className={`min-h-0 rounded-xl border backdrop-blur-md shadow-sm transition-colors ${
          bittiUyari
            ? "border-emerald-500/60 bg-white dark:bg-neutral-900"
            : "border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-900/95"
        }`}
      >
        {/* İnce İlerleme Çizgisi */}
        {!kucultuldu && (calisiyor || kalanSn !== seciliSure) && (
          <div className="h-1 w-full overflow-hidden rounded-t-2xl bg-neutral-100 dark:bg-neutral-800">
            <div
              className="h-full bg-emerald-500 transition-all duration-200"
              style={{ width: `${ilerlemeYuzde}%` }}
            />
          </div>
        )}

        <div className="px-3.5 py-2.5 space-y-2">
          {/* Üst Satır: Başlık / Sayaç / Kontroller */}
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                  bittiUyari
                    ? "bg-emerald-600 text-white"
                    : "bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300"
                }`}
              >
                {bittiUyari ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Timer className="w-3.5 h-3.5" />
                )}
              </div>

              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-base font-bold tabular-nums tracking-tight text-neutral-900 dark:text-neutral-50">
                    {formatSaniye(kalanSn)}
                  </span>
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                    {bittiUyari
                      ? "Süre doldu"
                      : calisiyor
                      ? "Dinlenme"
                      : "Dinlenme"}
                  </span>
                </div>

                {/* Progressive Overload Bilgi Notu */}
                {aktifOncekiKayit && (
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                    <span className="font-medium text-neutral-700 dark:text-neutral-300">
                      {aktifOncekiKayit.egzersizAdi}
                    </span>{" "}
                    · Önceki:{" "}
                    <span className="font-mono font-semibold text-neutral-800 dark:text-neutral-200">
                      {aktifOncekiKayit.agirlikKg} kg × {aktifOncekiKayit.tekrar}
                    </span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={baslatDurdur}
                className={`flex h-8 px-3 items-center justify-center gap-1 rounded-lg text-xs font-semibold transition-colors ${
                  calisiyor
                    ? "border border-neutral-300 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-100"
                    : "bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950"
                }`}
                aria-label={calisiyor ? "Durdur" : "Başlat"}
              >
                {calisiyor ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>Durdur</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Başlat</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={sifirla}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/70 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors active:scale-95"
                aria-label="Sıfırla"
                title="Sıfırla"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setKucultuldu((prev) => !prev)}
                className="flex h-8 w-7 items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors"
                aria-label={kucultuldu ? "Genişlet" : "Küçült"}
              >
                {kucultuldu ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Alt Satır: Hızlı Seçim (60-240 sn), +/-15 sn, Özel Süre ve Geçmiş Egzersiz Seçici */}
          {!kucultuldu && (
            <div className="space-y-2 pt-1.5 border-t border-neutral-200/60 dark:border-neutral-800/70">
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <div className="flex items-center gap-1 flex-wrap">
                  {SURE_SECENEKLERI.map((sn) => {
                    const secili = seciliSure === sn;
                    return (
                      <button
                        key={sn}
                        type="button"
                        onClick={() => sureSec(sn)}
                        className={`rounded-md px-2 py-1 text-[11px] font-mono font-semibold transition-colors ${
                          secili
                            ? "bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950"
                            : "border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        }`}
                      >
                        {sn} sn
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => sureDegistir(-15)}
                    className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 px-2 py-1 text-[11px] font-mono font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors active:scale-95"
                    aria-label="15 saniye azalt"
                  >
                    -15 sn
                  </button>
                  <button
                    type="button"
                    onClick={() => sureDegistir(15)}
                    className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 px-2 py-1 text-[11px] font-mono font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors active:scale-95"
                    aria-label="15 saniye artır"
                  >
                    +15 sn
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap">
                <form onSubmit={manuelSureAyarla} className="flex items-center gap-1.5 min-w-0">
                  <input
                    type="number"
                    min={MIN_SURE_SN}
                    max={MAX_SURE_SN}
                    inputMode="numeric"
                    placeholder="Sn (10-600)"
                    value={ozelSureGirdi}
                    onChange={(e) => setOzelSureGirdi(e.target.value)}
                    className="w-28 min-w-0 h-8 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/60 px-2.5 text-base font-mono tabular-nums text-neutral-900 dark:text-neutral-100 outline-none placeholder:text-[11px] placeholder:font-sans placeholder:text-neutral-400 focus:border-neutral-500"
                  />
                  <button
                    type="submit"
                    disabled={!ozelSureGirdi.trim()}
                    className="h-8 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-800 px-2.5 text-xs font-semibold text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors disabled:opacity-40 active:scale-95 shrink-0"
                  >
                    Ayarla
                  </button>
                </form>

                {!aktifEgzersiz?.trim() && gecmisPerformanslar.length > 1 && (
                  <div className="flex items-center gap-1 overflow-x-auto max-w-full">
                    {gecmisPerformanslar.slice(0, 3).map((item) => {
                      const aktifChip =
                        (seciliEgzersiz || gecmisPerformanslar[0].egzersizAdi) ===
                        item.egzersizAdi;
                      return (
                        <button
                          key={item.egzersizAdi}
                          type="button"
                          onClick={() => setSeciliEgzersiz(item.egzersizAdi)}
                          className={`rounded-lg px-2 py-0.5 text-[11px] whitespace-nowrap transition-colors ${
                            aktifChip
                              ? "bg-neutral-200/80 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-medium"
                              : "text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-300"
                          }`}
                        >
                          {item.egzersizAdi}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
