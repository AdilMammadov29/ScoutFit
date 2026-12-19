import { useState, useEffect } from "react";
import { PROGRAMLAR } from "@/lib/programs";
import { useFit } from "@/lib/store";
import { useActivity } from "@/lib/activityStore";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { ExerciseSetTracker } from "./exerciseSetTracker";
import { FatigueLoggerModal } from "./fatigueLoggerModal";
import { SmartRestTimer } from "./smartRestTimer";
import { WorkoutTemplates } from "./workoutTemplates";
import {
  oncekiEgzersizKaydiBul,
  tekrarAraligindanSayi,
  type AntrenmanSablonu,
} from "@/lib/workoutTemplatesStore";
import { useWorkoutHistory } from "@/lib/workoutHistoryStore";
import {
  antrenmanKaydetVeyaKuyrugaAl,
  programKaydetVeyaKuyrugaAl,
} from "@/lib/offlineQueue";
import {
  Dumbbell,
  Footprints,
  BookOpen,
  Plus,
  Trash2,
  ChevronDown,
  Clock,
  CheckCircle2,
  AlertCircle,
  Play,
  Square,
  X,
  Activity,
} from "lucide-react";

function tarihKisa(iso: string) {
  return new Intl.DateTimeFormat("tr-TR", {
    day: "numeric",
    month: "short",
  }).format(new Date(iso));
}

interface SetSatiri {
  id: string;
  hareketAdi: string;
  setSayisi: string;
  tekrarSayisi: string;
  agirlikKg: string;
}

function TakipEkrani({ onAntrenmanBitti }: { onAntrenmanBitti?: () => void }) {
  const isNative = Capacitor.isNativePlatform();
  const { bugunAdim, aktifAntrenman, antrenmanBaslat, antrenmanBitir, antrenmanIptal } = useActivity();
  const ekle = useFit((s) => s.ekleAntrenman);
  const profil = useFit((s) => s.profil);

  const [gecenSaniye, setGecenSaniye] = useState(0);
  const [secilenAktivite, setSecilenAktivite] = useState("Açık Hava Yürüyüşü");

  const adimBoyuMetre = profil?.boy ? (profil.boy / 100) * 0.415 : 0.75;

  useEffect(() => {
    if (!aktifAntrenman?.aktif) {
      setGecenSaniye(0);
      return;
    }

    const saniyeHesapla = () => {
      const farkMs = Date.now() - aktifAntrenman.baslangicZamani;
      setGecenSaniye(Math.max(0, Math.floor(farkMs / 1000)));
    };

    saniyeHesapla();
    const interval = setInterval(saniyeHesapla, 1000);

    const appStateListener = App.addListener("appStateChange", (durum) => {
      if (durum.isActive) {
        saniyeHesapla();
      }
    });

    return () => {
      clearInterval(interval);
      appStateListener.then((handle) => handle.remove()).catch(() => {});
    };
  }, [aktifAntrenman]);

  const formatSure = (toplamSaniye: number) => {
    const saat = Math.floor(toplamSaniye / 3600);
    const dakika = Math.floor((toplamSaniye % 3600) / 60);
    const saniye = toplamSaniye % 60;

    if (saat > 0) {
      return `${saat}:${dakika.toString().padStart(2, "0")}:${saniye.toString().padStart(2, "0")}`;
    }
    return `${dakika.toString().padStart(2, "0")}:${saniye.toString().padStart(2, "0")}`;
  };

  const anlikAdim = aktifAntrenman?.aktif
    ? Math.max(0, bugunAdim - aktifAntrenman.baslangicAdim)
    : 0;

  const anlikMesafeKm = Number(((anlikAdim * adimBoyuMetre) / 1000).toFixed(2));

  const anlikKalori = profil?.kilo
    ? Math.round(anlikMesafeKm * profil.kilo * 0.6)
    : Math.round(anlikAdim * 0.04);

  const handleBitir = () => {
    if (!aktifAntrenman) return;

    const sureDk = Math.max(1, Math.round((Date.now() - aktifAntrenman.baslangicZamani) / 60000));

    if (sureDk < 5) {
      const onay = window.confirm("Antrenman 5 dakikadan kısa sürdü. Yine de kaydetmek istiyor musunuz?");
      if (!onay) return;
    }

    const sonuc = antrenmanBitir();
    if (sonuc) {
      // Hiç adım ve kalori oluşmamış boş başlatmayı antrenman geçmişine kaydetme
      if (sonuc.adim <= 0 && anlikKalori <= 0) {
        return;
      }
      antrenmanKaydetVeyaKuyrugaAl({
        bolge: sonuc.bolge,
        hareketler: `Pedometre Takibi: ${sonuc.adim.toLocaleString("tr-TR")} adım · ${sonuc.mesafeKm} km · ${anlikKalori} kcal`,
        sureDk: Math.min(240, Math.max(1, sonuc.sureDk)),
        yakilanKalori: anlikKalori,
      });
      if (onAntrenmanBitti) onAntrenmanBitti();
    }
  };

  const handleIptal = () => {
    const onay = window.confirm("Devam eden antrenmanı kaydetmeden iptal etmek istediğinize emin misiniz?");
    if (onay) {
      antrenmanIptal();
    }
  };

  return (
    <div className="space-y-4">
      {!isNative && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white dark:bg-neutral-900/50 px-4 py-3 text-xs text-neutral-500 dark:text-neutral-400">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
          <span>Donanım adım sayacı yalnızca mobil cihazlarda aktiftir.</span>
        </div>
      )}

      {aktifAntrenman?.aktif ? (
        <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  Aktif Takip
                </span>
              </div>
              <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-50 mt-0.5">
                {aktifAntrenman.bolge}
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200/70 dark:divide-neutral-800 border-y border-neutral-200/70 dark:border-neutral-800 py-4">
            <div className="pb-3 sm:pb-0 sm:pr-4">
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">Süre</span>
              <span className="mt-0.5 text-lg font-bold tabular-nums text-neutral-900 dark:text-neutral-50 block">
                {formatSure(gecenSaniye)}
              </span>
            </div>

            <div className="pb-3 sm:pb-0 sm:px-4">
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">Adım</span>
              <span className="mt-0.5 text-lg font-bold tabular-nums text-neutral-900 dark:text-neutral-50 block">
                {anlikAdim.toLocaleString("tr-TR")}
              </span>
            </div>

            <div className="pt-3 sm:pt-0 sm:px-4">
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">Mesafe</span>
              <span className="mt-0.5 text-lg font-bold tabular-nums text-neutral-900 dark:text-neutral-50 block">
                {anlikMesafeKm} <span className="text-xs font-normal text-neutral-500">km</span>
              </span>
            </div>

            <div className="pt-3 sm:pt-0 sm:pl-4">
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 block">Kalori</span>
              <span className="mt-0.5 text-lg font-bold tabular-nums text-neutral-900 dark:text-neutral-50 block">
                {anlikKalori} <span className="text-xs font-normal text-neutral-500">kcal</span>
              </span>
            </div>
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={handleIptal}
              className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 py-2 text-xs font-medium text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
            >
              <X className="h-4 w-4" />
              <span>İptal</span>
            </button>
            <button
              type="button"
              onClick={handleBitir}
              className="flex min-h-[42px] flex-2 items-center justify-center gap-1.5 rounded-xl bg-neutral-900 dark:bg-neutral-100 px-4 py-2 text-xs font-semibold text-white dark:text-neutral-950 transition-opacity hover:opacity-90"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
              <span>Bitir ve Kaydet</span>
            </button>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3.5">
          <div>
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-50">
              Yürüyüş & Koşu
            </h3>
            <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              Adım, mesafe ve süreyi takip et.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-neutral-500 dark:text-neutral-400 block">
              Aktivite Türü
            </label>
            <select
              value={secilenAktivite}
              onChange={(e) => setSecilenAktivite(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 px-3 text-xs text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
            >
              <option value="Açık Hava Yürüyüşü">Açık Hava Yürüyüşü</option>
              <option value="Koşu Bandı">Koşu Bandı / Yürüyüş</option>
              <option value="Hafif Tempo Koşu">Hafif Tempo Koşu</option>
              <option value="Doğa Yürüyüşü">Doğa Yürüyüşü</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => antrenmanBaslat(secilenAktivite)}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-neutral-900 dark:bg-neutral-100 px-4 py-2.5 text-xs font-semibold text-white dark:text-neutral-950 transition-opacity hover:opacity-90 active:scale-[0.99]"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Antrenmanı Başlat</span>
          </button>
        </section>
      )}
    </div>
  );
}

export function TrainView() {
  const antrenmanlar = useFit((s) => s.antrenmanlar);
  const ekle = useFit((s) => s.ekleAntrenman);
  const ekleProgram = useFit((s) => s.ekleProgram);
  const sil = useFit((s) => s.silAntrenman);
  const temizle = useFit((s) => s.temizleAntrenman);
  const aktifAntrenman = useActivity((s) => s.aktifAntrenman);
  const setGecmisi = useWorkoutHistory((s) => s.gecmis);

  const [yorgunlukModalAcik, setYorgunlukModalAcik] = useState(false);
  const [sekme, setSekme] = useState<"kayit" | "program" | "takip">(() =>
    aktifAntrenman?.aktif ? "takip" : "kayit"
  );
  const [girisTipi, setGirisTipi] = useState<"detayli" | "serbest">("detayli");
  const [bolge, setBolge] = useState("");
  const [sure, setSure] = useState("45");
  const [hareketler, setHareketler] = useState("");
  const [hata, setHata] = useState("");
  const [secili, setSecili] = useState<string | null>(null);
  const [onay, setOnay] = useState(false);
  const [not, setNot] = useState("");

  const [setler, setSetler] = useState<SetSatiri[]>([
    { id: "1", hareketAdi: "", setSayisi: "3", tekrarSayisi: "10", agirlikKg: "50" },
  ]);

  const program = PROGRAMLAR.find((p) => p.id === secili) ?? null;

  const yeniSetEkle = () => {
    setSetler((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        hareketAdi: "",
        setSayisi: "3",
        tekrarSayisi: "10",
        agirlikKg: "20",
      },
    ]);
  };

  const setSil = (id: string) => {
    if (setler.length <= 1) return;
    setSetler((prev) => prev.filter((s) => s.id !== id));
  };

  const setGuncelle = (id: string, alan: keyof SetSatiri, deger: string) => {
    setSetler((prev) =>
      prev.map((s) => (s.id === id ? { ...s, [alan]: deger } : s))
    );
  };

  const toplamHacimKg = setler.reduce((toplam, s) => {
    const sSayi = Number(s.setSayisi) || 0;
    const tSayi = Number(s.tekrarSayisi) || 0;
    const kg = Number(s.agirlikKg) || 0;
    return toplam + sSayi * tSayi * kg;
  }, 0);

  function kaydet() {
    const sureDk = Number(sure);
    if (!bolge.trim()) {
      setHata("Antrenman bölgesi seçilmeli.");
      return;
    }

    let kaydedilecekHareketler = "";

    if (girisTipi === "detayli") {
      const doluSetler = setler.filter((s) => s.hareketAdi.trim().length > 0);
      if (doluSetler.length === 0) {
        setHata("En az 1 hareket adı girmelisin.");
        return;
      }
      kaydedilecekHareketler = doluSetler
        .map((s) => {
          const sSayi = Number(s.setSayisi) || 1;
          const tSayi = Number(s.tekrarSayisi) || 1;
          const kg = Number(s.agirlikKg) || 0;
          const hacim = sSayi * tSayi * kg;
          return `• ${s.hareketAdi.trim()}: ${sSayi} Set × ${tSayi} Tekrar @ ${kg} kg (${hacim.toLocaleString()} kg)`;
        })
        .join("\n");

      if (toplamHacimKg > 0) {
        kaydedilecekHareketler += `\n\nToplam Antrenman Hacmi: ${toplamHacimKg.toLocaleString()} kg`;
      }
    } else {
      if (!hareketler.trim()) {
        setHata("Hareket açıklaması gerekli.");
        return;
      }
      kaydedilecekHareketler = hareketler.trim();
    }

    if (!Number.isFinite(sureDk) || sureDk < 5 || sureDk > 240) {
      setHata("Süre 5–240 dakika olmalı.");
      return;
    }

    const kayitDurumu = antrenmanKaydetVeyaKuyrugaAl({
      bolge: bolge.trim(),
      hareketler: kaydedilecekHareketler,
      sureDk: Math.round(sureDk),
    });

    setBolge("");
    setHareketler("");
    setSetler([
      { id: String(Date.now()), hareketAdi: "", setSayisi: "3", tekrarSayisi: "10", agirlikKg: "50" },
    ]);
    setSure("45");
    setHata("");
    setNot(
      kayitDurumu === "kuyrukta"
        ? "Çevrimdışı kaydedildi, internet gelince eşitlenecek."
        : "Antrenman kaydı eklendi."
    );

    // Antrenman kaydedildiğinde otomatik yorgunluk geribildirim modalını aç
    setYorgunlukModalAcik(true);
  }

  function sablonuFormaYukle(sablon: AntrenmanSablonu) {
    setSekme("kayit");
    setGirisTipi("detayli");
    setBolge(sablon.ad);
    setSure(String(sablon.sureDk || 45));
    setSetler(
      sablon.hareketler.map((h, idx) => {
        const onceki = oncekiEgzersizKaydiBul(h.ad, setGecmisi, antrenmanlar);
        return {
          id: `${Date.now()}-${idx}`,
          hareketAdi: h.ad,
          setSayisi: String(h.hedefSet || 3),
          tekrarSayisi: tekrarAraligindanSayi(h.hedefTekrar),
          agirlikKg: onceki ? String(onceki.agirlikKg) : "20",
        };
      })
    );
    setHata("");
    setNot(`"${sablon.ad}" şablonu forma yüklendi.`);
    setTimeout(() => {
      document
        .getElementById("antrenman-ekle-karti")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  }

  function programEkle() {
    if (!program) return;
    const durum = programKaydetVeyaKuyrugaAl(
      program.gunler.map((g) => ({
        bolge: g.bolge,
        hareketler: g.hareketler.join("\n"),
        sureDk: g.sureDk,
      }))
    );
    setSekme("kayit");
    setNot(
      durum === "kuyrukta"
        ? `${program.ad} çevrimdışı kuyruğa alındı.`
        : `${program.ad} kayıtlara eklendi.`
    );
  }

  return (
    <div className="space-y-4 pb-12 font-sans text-neutral-900 dark:text-neutral-100">
      {/* Üst Başlık */}
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">
          Antrenman
        </h1>

        <button
          type="button"
          onClick={() => setYorgunlukModalAcik(true)}
          className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors shrink-0"
          title="Yorgunluk Durumu Kaydet"
        >
          Yorgunluk Notu
        </button>
      </div>

      {/* Segment Kontrolü */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-neutral-100 dark:bg-neutral-900 p-1 border border-neutral-200 dark:border-neutral-800">
        {(
          [
            ["kayit", "Kayıtlar"],
            ["program", "Programlar"],
            ["takip", "Adım"],
          ] as const
        ).map(([id, ad]) => {
          const aktif = sekme === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSekme(id);
                setNot("");
              }}
              className={`flex min-h-[34px] items-center justify-center rounded-lg px-2 text-xs font-medium transition-colors ${
                aktif
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-50"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              }`}
            >
              <span className="truncate">{ad}</span>
            </button>
          );
        })}
      </div>

      {not && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-xs text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{not}</span>
        </div>
      )}

      {sekme === "takip" ? (
        <TakipEkrani onAntrenmanBitti={() => setYorgunlukModalAcik(true)} />
      ) : sekme === "kayit" ? (
        <div className="space-y-5">
          {/* Hızlı Set Takip Kartı */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 block">
              Hızlı Set Kaydı
            </span>
            <div className="grid gap-3 sm:grid-cols-2">
              <ExerciseSetTracker egzersizAdi="Bench Press" onKaydedildi={() => setNot("Bench Press kaydedildi.")} />
              <ExerciseSetTracker egzersizAdi="Squat" onKaydedildi={() => setNot("Squat kaydedildi.")} />
            </div>
          </div>

          {/* Antrenman Şablonları */}
          <WorkoutTemplates onSablonBaslat={sablonuFormaYukle} />

          {/* Yeni Kayıt Kartı */}
          <section id="antrenman-ekle-karti" className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-neutral-900 dark:text-neutral-50">
                Antrenman Ekle
              </h2>
              <div className="flex gap-1 rounded-lg bg-neutral-100 dark:bg-neutral-950/60 p-0.5 border border-neutral-200/60 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setGirisTipi("detayli")}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    girisTipi === "detayli"
                      ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-50 shadow-xs"
                      : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  Set / Kg
                </button>
                <button
                  type="button"
                  onClick={() => setGirisTipi("serbest")}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    girisTipi === "serbest"
                      ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-50 shadow-xs"
                      : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  Serbest Not
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-neutral-500 dark:text-neutral-400 block mb-1.5">
                    Bölge / Split
                  </label>
                  <input
                    className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 px-3.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 outline-none placeholder:text-neutral-400 focus:border-neutral-500 transition-colors"
                    value={bolge}
                    placeholder="Göğüs & Biceps, Bacak, Sırt…"
                    onChange={(e) => setBolge(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-neutral-500 dark:text-neutral-400 block mb-1.5">
                    Süre (dk)
                  </label>
                  <input
                    className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 px-3.5 py-2 text-xs text-neutral-900 dark:text-neutral-100 outline-none placeholder:text-neutral-400 focus:border-neutral-500 transition-colors"
                    inputMode="numeric"
                    value={sure}
                    onChange={(e) => setSure(e.target.value)}
                  />
                </div>
              </div>

              {girisTipi === "detayli" ? (
                <div className="space-y-3">
                  <div className="space-y-2">
                    {setler.map((item, index) => {
                      const oncekiKayit = oncekiEgzersizKaydiBul(
                        item.hareketAdi,
                        setGecmisi,
                        antrenmanlar
                      );
                      return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-neutral-200/70 dark:border-neutral-800/80 bg-neutral-50/70 dark:bg-neutral-950/40 p-3 flex flex-col sm:flex-row sm:items-center gap-2.5"
                      >
                        <span className="text-[11px] font-mono text-neutral-400 w-5">
                          #{index + 1}
                        </span>
                        <div className="flex-1 min-w-0 space-y-1">
                          <input
                            type="text"
                            placeholder="Hareket (örn: Incline Bench)"
                            value={item.hareketAdi}
                            onChange={(e) => setGuncelle(item.id, "hareketAdi", e.target.value)}
                            className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1.5 text-xs text-neutral-900 dark:text-neutral-100 outline-none placeholder:text-neutral-400 focus:border-neutral-500"
                          />
                          {oncekiKayit && (
                            <span className="block text-[10px] font-mono text-emerald-600 dark:text-emerald-400 pl-1">
                              Önceki: {oncekiKayit.agirlikKg} kg × {oncekiKayit.tekrar}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 sm:w-56">
                          <div>
                            <span className="text-[10px] text-neutral-500 block mb-0.5 text-center">Set</span>
                            <input
                              type="number"
                              min="1"
                              value={item.setSayisi}
                              onChange={(e) => setGuncelle(item.id, "setSayisi", e.target.value)}
                              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-1.5 text-center text-xs tabular-nums text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
                            />
                          </div>
                          <div>
                            <span className="text-[10px] text-neutral-500 block mb-0.5 text-center">Tekrar</span>
                            <input
                              type="number"
                              min="1"
                              value={item.tekrarSayisi}
                              onChange={(e) => setGuncelle(item.id, "tekrarSayisi", e.target.value)}
                              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-1.5 text-center text-xs tabular-nums text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
                            />
                          </div>
                          <div>
                            <span className="text-[10px] text-neutral-500 block mb-0.5 text-center">Kg</span>
                            <input
                              type="number"
                              step="0.5"
                              value={item.agirlikKg}
                              onChange={(e) => setGuncelle(item.id, "agirlikKg", e.target.value)}
                              className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-1.5 text-center text-xs tabular-nums text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-500"
                            />
                          </div>
                        </div>
                        {setler.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setSil(item.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:text-rose-500 hover:bg-neutral-200/50 dark:hover:bg-neutral-800 transition-colors self-end sm:self-center"
                            title="Hareketi Sil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={yeniSetEkle}
                      className="inline-flex items-center gap-1 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Hareket Ekle</span>
                    </button>
                    {toplamHacimKg > 0 && (
                      <span className="text-xs font-medium tabular-nums text-neutral-500 dark:text-neutral-400">
                        Toplam hacim: <strong className="text-neutral-900 dark:text-neutral-100">{toplamHacimKg.toLocaleString()} kg</strong>
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div>
                  <label className="text-xs font-medium text-neutral-500 dark:text-neutral-400 block mb-1.5">
                    Hareketler
                  </label>
                  <textarea
                    rows={4}
                    className="w-full rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 px-3.5 py-2.5 text-xs text-neutral-900 dark:text-neutral-100 outline-none placeholder:text-neutral-400 focus:border-neutral-500"
                    value={hareketler}
                    placeholder={"Her satıra bir hareket\nBench press 4×8 @ 80kg"}
                    onChange={(e) => setHareketler(e.target.value)}
                  />
                </div>
              )}

              {hata && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/5 p-3 text-xs text-rose-500">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{hata}</span>
                </div>
              )}

              <button
                type="button"
                onClick={kaydet}
                className="w-full min-h-[42px] rounded-xl bg-neutral-900 dark:bg-neutral-100 py-2.5 text-xs font-semibold text-white dark:text-neutral-950 transition-opacity hover:opacity-90 active:scale-[0.99]"
              >
                Kaydet
              </button>
            </div>
          </section>

          {/* Antrenman Geçmişi */}
          <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
            <h2 className="text-xs font-semibold text-neutral-900 dark:text-neutral-50 mb-2.5">
              Geçmiş
            </h2>
            {antrenmanlar.length === 0 ? (
              <p className="py-6 text-center text-xs text-neutral-500 dark:text-neutral-400">Henüz kayıt yok.</p>
            ) : (
              <ul className="divide-y divide-neutral-200/70 dark:divide-neutral-800">
                {antrenmanlar.slice(0, 15).map((a) => (
                  <li key={a.id} className="py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">{a.bolge}</p>
                        <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                          <Clock className="w-3 h-3" />
                          <span>{tarihKisa(a.tarih)} · {a.sureDk} dk</span>
                        </p>
                        <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                          {a.hareketler}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => sil(a.id)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:text-rose-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors shrink-0"
                        title="Kaydı Sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {antrenmanlar.length > 0 && (
              <div className="border-t border-neutral-200/70 dark:border-neutral-800 mt-3 pt-3">
                {onay ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-neutral-50 dark:bg-neutral-950/60 p-3 border border-neutral-200 dark:border-neutral-800">
                    <p className="text-xs text-neutral-700 dark:text-neutral-300">Tüm kayıtlar silinsin mi?</p>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          temizle();
                          setOnay(false);
                          setNot("Geçmiş temizlendi.");
                        }}
                        className="rounded-lg bg-rose-500 px-3 py-1 text-xs font-medium text-white"
                      >
                        Sil
                      </button>
                      <button
                        type="button"
                        onClick={() => setOnay(false)}
                        className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1 text-xs font-medium text-neutral-700 dark:text-neutral-300"
                      >
                        Vazgeç
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setOnay(true)}
                    className="text-xs text-neutral-500 hover:text-rose-500 transition-colors"
                  >
                    Tümünü sil
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Programlar Kartları */
        <div className="space-y-3">
          {PROGRAMLAR.map((p) => {
            const acik = p.id === secili;
            return (
              <section key={p.id} className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setSecili(acik ? null : p.id)}
                  className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left hover:bg-neutral-50/70 dark:hover:bg-neutral-800/40 transition-colors"
                >
                  <div>
                    <span className="block text-sm font-semibold text-neutral-900 dark:text-neutral-50">{p.ad}</span>
                    <span className="mt-0.5 block text-xs text-neutral-500 dark:text-neutral-400">{p.ozet}</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-neutral-400 shrink-0 pt-0.5">
                    <span>{acik ? "Kapat" : "İncele"}</span>
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${acik ? "rotate-180" : ""}`} />
                  </div>
                </button>
                {acik && (
                  <div className="border-t border-neutral-200/70 dark:border-neutral-800 px-5 pb-5 pt-2 bg-neutral-50/50 dark:bg-neutral-950/40">
                    <ol className="divide-y divide-neutral-200/70 dark:divide-neutral-800 mb-4">
                      {p.gunler.map((g) => (
                        <li key={g.bolge} className="py-3">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">{g.bolge}</p>
                            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">{g.sureDk} dk</span>
                          </div>
                          <ul className="mt-2 space-y-1">
                            {g.hareketler.map((h) => (
                              <li key={h} className="text-xs text-neutral-600 dark:text-neutral-300 flex items-center gap-2">
                                <span className="h-1 w-1 rounded-full bg-neutral-400 shrink-0" />
                                <span>{h}</span>
                              </li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ol>
                    <button
                      type="button"
                      onClick={programEkle}
                      className="w-full min-h-[40px] rounded-xl bg-neutral-900 dark:bg-neutral-100 py-2 text-xs font-semibold text-white dark:text-neutral-950 transition-opacity hover:opacity-90 active:scale-[0.99]"
                    >
                      Kayıtlara ekle
                    </button>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* AKILLI DİNLENME SAYACI (PROGRESSIVE OVERLOAD DESTEKLİ) */}
      <SmartRestTimer
        aktifEgzersiz={
          [...setler].reverse().find((s) => s.hareketAdi.trim().length > 0)?.hareketAdi
        }
      />

      {/* ANTRENMAN SONRASI YORGUNLUK / RPE MODALI */}
      <FatigueLoggerModal
        acik={yorgunlukModalAcik}
        onKapat={() => setYorgunlukModalAcik(false)}
      />
    </div>
  );
}
