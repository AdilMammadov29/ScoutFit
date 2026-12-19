import { useState } from "react";
import { useDiet, type GunDurumu, type KacamakNedeni } from "../lib/nutritionStore";
import {
  Users,
  Moon,
  Brain,
  Utensils,
  CheckCircle2,
  Scale,
  Cookie,
  ShieldAlert,
  Flame,
  X,
} from "lucide-react";

const NEDEN_LISTESI: { id: KacamakNedeni; baslik: string; Icon: any; aciklama: string }[] = [
  { id: "sosyal", baslik: "Sosyal Etkinlik / Dışarıda Yemek", Icon: Users, aciklama: "Arkadaş buluşması, kutlama veya dışarıda kontrolsüz menü" },
  { id: "tatli_gece", baslik: "Gece / Tatlı İsteği", Icon: Moon, aciklama: "Geç saatte atıştırma veya tatlı isteği" },
  { id: "stres_yorgunluk", baslik: "Stres / Yorgunluk", Icon: Brain, aciklama: "Yoğun gün, uykusuzluk veya duygusal yeme" },
  { id: "porsiyon", baslik: "Porsiyon Aşımı", Icon: Utensils, aciklama: "Yemek dengeliydi fakat porsiyon hedefin üzerine çıktı" },
];

export function DietStreakCard() {
  const { seri, bugunkuDurum, telafiPlani, kacamakNotu, kayitlar, durumSec } = useDiet();
  const [takvimAcik, setTakvimAcik] = useState(false);

  const [modalAcik, setModalAcik] = useState(false);
  const [secilenNeden, setSecilenNeden] = useState<KacamakNedeni>("sosyal");
  const [not, setNot] = useState("");

  const handleSecim = (durum: GunDurumu) => {
    if (durum === "kacamak") {
      setModalAcik(true);
    } else {
      durumSec(durum);
    }
  };

  const handleKacamakOnayla = () => {
    durumSec("kacamak", { neden: secilenNeden, not: not.trim() || undefined });
    setModalAcik(false);
    setNot("");
  };

  const secenekler: {
    id: GunDurumu;
    baslik: string;
    aciklama: string;
    Icon: any;
  }[] = [
    {
      id: "temiz",
      baslik: "Plana Sadık",
      aciklama: "Kalori & makro korundu",
      Icon: CheckCircle2,
    },
    {
      id: "dengeli",
      baslik: "Dengeli",
      aciklama: "Ufak sapma oldu",
      Icon: Scale,
    },
    {
      id: "kacamak",
      baslik: "Kaçamak",
      aciklama: "Ağır öğün / fazla kalori",
      Icon: Cookie,
    },
  ];

  return (
    <>
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 font-sans">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-200 dark:border-neutral-800">
          <h2 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">Günlük Uyum</h2>

          <div className="flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 px-2.5 py-0.5 text-xs">
            <span className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">{seri}</span>
            <span className="text-neutral-500 dark:text-neutral-400">gün seri</span>
          </div>
        </div>

                {takvimAcik && (
          <div className="mt-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/70 p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
              <span className="font-medium text-neutral-700 dark:text-neutral-200">Son 30 Gün</span>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1"><i className="w-2 h-2 rounded-xs bg-emerald-500 inline-block" />Temiz</span>
                <span className="inline-flex items-center gap-1"><i className="w-2 h-2 rounded-xs bg-amber-400 inline-block" />Dengeli</span>
                <span className="inline-flex items-center gap-1"><i className="w-2 h-2 rounded-xs bg-rose-500 inline-block" />Kaçamak</span>
              </div>
            </div>
            <div className="grid grid-cols-10 gap-1">
              {Array.from({ length: 30 }, (_, idx) => {
                const d = new Date();
                d.setDate(d.getDate() - (29 - idx));
                const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                const durum = kayitlar?.[key];
                const renk =
                  durum === "temiz"
                    ? "bg-emerald-500 text-white"
                    : durum === "dengeli"
                      ? "bg-amber-400 text-neutral-950"
                      : durum === "kacamak"
                        ? "bg-rose-500 text-white"
                        : "bg-neutral-200/80 dark:bg-neutral-800 text-neutral-400";
                return (
                  <div
                    key={key}
                    title={`${d.getDate()}.${d.getMonth() + 1} - ${durum ?? "Kayıt yok"}`}
                    className={`h-6 rounded-md flex items-center justify-center text-[10px] font-medium tabular-nums ${renk}`}
                  >
                    {d.getDate()}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-3 grid grid-cols-3 gap-2">
          {secenekler.map((item) => {
            const secili = bugunkuDurum === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSecim(item.id)}
                className={`flex min-h-[44px] flex-col justify-between rounded-xl border p-2.5 text-left transition-colors ${
                  secili
                    ? "border-neutral-900 dark:border-neutral-100 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950"
                    : "border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/50 hover:bg-neutral-100 dark:hover:bg-neutral-800/70 text-neutral-700 dark:text-neutral-200"
                }`}
              >
                <div className="text-xs font-semibold">{item.baslik}</div>
                <p className={`mt-1 text-[11px] leading-snug ${secili ? "text-neutral-300 dark:text-neutral-600" : "text-neutral-500 dark:text-neutral-400"}`}>
                  {item.aciklama}
                </p>
              </button>
            );
          })}
        </div>

        {/* Telafi Notu */}
        {bugunkuDurum === "kacamak" && telafiPlani && (
          <div className="mt-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950/60 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                Yarın İçin Not
              </span>
              <button
                type="button"
                onClick={() => setModalAcik(true)}
                className="text-[11px] text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 underline transition-colors"
              >
                Düzenle
              </button>
            </div>
            {kacamakNotu && (
              <p className="mt-1 text-xs italic text-neutral-500 dark:text-neutral-400">
                "{kacamakNotu}"
              </p>
            )}
            <p className="mt-1.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
              {telafiPlani}
            </p>
          </div>
        )}
      </div>

      {/* Kaçamak Detay & Telafi Modalı */}
      {modalAcik && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm font-sans">
          <div className="w-full max-w-md rounded-xl border border-line bg-surface p-5 shadow-lg">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <h3 className="font-serif text-base font-bold text-ink">
                  Kaçamak Detayı & Telafi
                </h3>
                <p className="text-[12px] text-muted mt-0.5">
                  Sebebi belirleyip sonraki öğünlerde dengeliyoruz.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalAcik(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-paper border border-line text-muted hover:text-ink transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Neden Seçenekleri */}
            <div className="mt-4 space-y-2">
              <span className="text-[12px] font-medium text-muted block">
                Neden Kaçamak Oldu?
              </span>
              <div className="grid grid-cols-1 gap-2">
                {NEDEN_LISTESI.map((n) => {
                  const aktif = secilenNeden === n.id;
                  const Icon = n.Icon;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setSecilenNeden(n.id)}
                      className={`flex min-h-[44px] items-start gap-3 rounded-xl border p-3 text-left transition-colors duration-150 ${
                        aktif
                          ? "border-pine bg-pine/10 text-ink shadow-sm"
                          : "border-line bg-paper/60 hover:border-muted/40 text-muted"
                      }`}
                    >
                      <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${aktif ? "bg-pine text-paper" : "bg-paper text-muted border border-line"}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1">
                        <div className="text-[13px] font-semibold text-ink">{n.baslik}</div>
                        <div className="text-[12px] text-muted leading-tight mt-0.5">{n.aciklama}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Kısa Not */}
            <div className="mt-4">
              <label className="block text-[12px] font-medium text-muted mb-1.5">
                Kısa Not (İsteğe bağlı)
              </label>
              <input
                type="text"
                placeholder="Örn: 2 dilim pizza ve asitli içecek"
                value={not}
                onChange={(e) => setNot(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-line bg-paper px-3.5 py-2.5 text-[14px] text-ink outline-none placeholder:text-muted/60 focus:border-muted/60"
              />
            </div>

            {/* Butonlar */}
            <div className="mt-5 flex items-center justify-end gap-2 border-t border-line pt-3.5">
              <button
                type="button"
                onClick={() => setModalAcik(false)}
                className="min-h-[44px] rounded-xl border border-line bg-paper px-4 py-2 text-[13px] font-medium text-muted hover:text-ink transition-colors"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleKacamakOnayla}
                className="min-h-[44px] rounded-xl bg-pine px-4 py-2 text-[13px] font-medium text-paper transition-opacity hover:opacity-95 active:scale-95"
              >
                Telafi Planı Oluştur
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}