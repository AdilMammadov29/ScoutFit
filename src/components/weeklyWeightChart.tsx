import { useMemo, useState } from "react";
import { useFit } from "@/lib/store";
import { useEkstra, type Birim } from "@/lib/extras";

const LB = 2.20462;

interface TartimNoktasi {
  gunAnahtar: string;
  etiket: string;
  kiloKg: number;
}

function yerelGunAnahtari(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const g = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${g}`;
}

function tarihAnahtaraCevir(tarih: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(tarih)) return tarih;
  const d = new Date(tarih);
  if (Number.isNaN(d.getTime())) return tarih.slice(0, 10);
  return yerelGunAnahtari(d);
}

function kisaEtiket(gunAnahtar: string): string {
  const d = new Date(`${gunAnahtar}T12:00:00`);
  if (Number.isNaN(d.getTime())) return gunAnahtar;
  return new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" }).format(d);
}

function sayiBicimle(n: number): string {
  return n.toFixed(1).replace(".", ",");
}

export function WeeklyWeightChart() {
  const profil = useFit((s) => s.profil);
  const ekstraKayitlar = useEkstra((s) => s.kiloKayitlari) || [];
  const birim: Birim = useEkstra((s) => s.birim) || "kg";
  const [aralik, setAralik] = useState<"hafta" | "tumu">("hafta");

  const tumNoktalar = useMemo<TartimNoktasi[]>(() => {
    const harita = new Map<string, number>();

    // Bugün ekranından girilen tartı geçmişi (profil.kiloGecmisi)
    if (Array.isArray(profil?.kiloGecmisi)) {
      for (const k of profil.kiloGecmisi) {
        const kg = Number(k?.kilo);
        const anahtar = k?.tarih ? tarihAnahtaraCevir(k.tarih) : "";
        if (anahtar && Number.isFinite(kg) && kg > 20) {
          harita.set(anahtar, kg);
        }
      }
    }

    // Profil ekranından girilen tartı geçmişi (useEkstra.kiloKayitlari)
    for (const k of ekstraKayitlar) {
      const kg = Number(k?.kilo);
      const anahtar = k?.tarih ? tarihAnahtaraCevir(k.tarih) : "";
      if (anahtar && Number.isFinite(kg) && kg > 20) {
        harita.set(anahtar, kg);
      }
    }

    // Hiç geçmiş yoksa mevcut profil kilosunu bugünün başlangıç noktası olarak göster
    if (harita.size === 0 && profil?.kilo && profil.kilo > 20) {
      harita.set(yerelGunAnahtari(new Date()), profil.kilo);
    }

    return Array.from(harita.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([gunAnahtar, kiloKg]) => ({
        gunAnahtar,
        etiket: kisaEtiket(gunAnahtar),
        kiloKg,
      }));
  }, [profil?.kiloGecmisi, profil?.kilo, ekstraKayitlar]);

  const gosterilenNoktalar = useMemo<TartimNoktasi[]>(() => {
    if (aralik === "tumu") return tumNoktalar.slice(-20);

    const yediGunOnce = new Date();
    yediGunOnce.setDate(yediGunOnce.getDate() - 6);
    const esik = yerelGunAnahtari(yediGunOnce);
    const son7Gun = tumNoktalar.filter((n) => n.gunAnahtar >= esik);

    // Son 7 takvim gününde kayıt azsa son 7 tartı girişini göster
    return son7Gun.length >= 2 ? son7Gun : tumNoktalar.slice(-7);
  }, [tumNoktalar, aralik]);

  if (gosterilenNoktalar.length === 0) return null;

  const donustur = (kg: number) => (birim === "lb" ? kg * LB : kg);
  const degerler = gosterilenNoktalar.map((n) => donustur(n.kiloKg));
  const hedefDeger =
    profil?.hedefKilo && profil.hedefKilo > 20 ? donustur(profil.hedefKilo) : undefined;

  const olcekHavuzu = hedefDeger !== undefined ? [...degerler, hedefDeger] : degerler;
  const minDeger = Math.min(...olcekHavuzu) - 0.8;
  const maxDeger = Math.max(...olcekHavuzu) + 0.8;
  const aralikFark = Math.max(0.5, maxDeger - minDeger);

  const W = 560;
  const H = 176;
  const PX = 30;
  const PY = 24;

  const xKonum = (i: number) =>
    gosterilenNoktalar.length === 1
      ? W / 2
      : PX + (i * (W - 2 * PX)) / (gosterilenNoktalar.length - 1);
  const yKonum = (v: number) => H - PY - ((v - minDeger) / aralikFark) * (H - 2 * PY);
  const cizgiNoktalari = degerler.map((v, i) => `${xKonum(i)},${yKonum(v)}`).join(" ");

  const ilk = degerler[0];
  const son = degerler[degerler.length - 1];
  const degisim = son - ilk;

  return (
    <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 space-y-3 font-sans">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold text-neutral-900 dark:text-neutral-50">
            Haftalık Kilo Grafiği
          </h2>
          {degerler.length >= 2 && (
            <span className="text-xs font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              {degisim > 0 ? "+" : ""}
              {sayiBicimle(degisim)} {birim}
            </span>
          )}
        </div>

        {tumNoktalar.length > 7 && (
          <div className="flex gap-1 rounded-lg bg-neutral-100 dark:bg-neutral-950 p-0.5 border border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setAralik("hafta")}
              className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                aralik === "hafta"
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-50"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              }`}
            >
              7 Gün
            </button>
            <button
              type="button"
              onClick={() => setAralik("tumu")}
              className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                aralik === "tumu"
                  ? "bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-50"
                  : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
              }`}
            >
              Tümü
            </button>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-neutral-200/70 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-950/50 p-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full py-1"
          role="img"
          aria-label="Haftalık kilo grafiği"
        >
          {/* Hedef kilo referans çizgisi */}
          {hedefDeger !== undefined && (
            <line
              x1={PX}
              x2={W - PX}
              y1={yKonum(hedefDeger)}
              y2={yKonum(hedefDeger)}
              stroke="currentColor"
              strokeDasharray="4 4"
              className="text-neutral-300 dark:text-neutral-700 stroke-[1.2]"
            />
          )}

          {/* Tek renk yeşil çizgi */}
          {degerler.length >= 2 && (
            <polyline
              points={cizgiNoktalari}
              fill="none"
              stroke="currentColor"
              strokeWidth={2.25}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-emerald-600 dark:text-emerald-500"
            />
          )}

          {/* Veri noktaları */}
          {degerler.map((v, i) => (
            <g key={gosterilenNoktalar[i].gunAnahtar}>
              <circle
                cx={xKonum(i)}
                cy={yKonum(v)}
                r={4}
                fill="currentColor"
                className="text-emerald-600 dark:text-emerald-500"
              />
              {(i === 0 || i === degerler.length - 1 || degerler.length <= 7) && (
                <text
                  x={xKonum(i)}
                  y={Math.max(12, yKonum(v) - 8)}
                  textAnchor="middle"
                  className="fill-neutral-600 dark:fill-neutral-300 text-[10px] font-mono"
                >
                  {sayiBicimle(v)}
                </text>
              )}
            </g>
          ))}

          {/* Tarih etiketleri */}
          <text x={PX} y={H - 5} className="fill-neutral-400 text-[10px] font-sans">
            {gosterilenNoktalar[0].etiket}
          </text>
          {gosterilenNoktalar.length > 1 && (
            <text
              x={W - PX}
              y={H - 5}
              textAnchor="end"
              className="fill-neutral-400 text-[10px] font-sans"
            >
              {gosterilenNoktalar[gosterilenNoktalar.length - 1].etiket}
            </text>
          )}
        </svg>
      </div>
    </section>
  );
}
