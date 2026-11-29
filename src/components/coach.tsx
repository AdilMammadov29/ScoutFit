import { useState, useRef, useEffect, useMemo, type KeyboardEvent } from "react";
import { profildenHesap } from "../lib/engine";
import { useFit } from "../lib/store";
import { useOgun } from "../lib/ogun";
import { useActivity } from "../lib/activityStore";
import { useDiet } from "../lib/nutritionStore";
import { useIntelligence } from "../lib/intelligenceStore";
import { sendAIChatRequest } from "@/services/ai/client";
import {
  Mic,
  ArrowUp,
  AlertCircle,
  Copy,
  Check,
} from "lucide-react";

interface Mesaj {
  id: string;
  gonderen: "kullanici" | "koc";
  metin: string;
  zaman: string;
}

const HIZLI_SORULAR = [
  "Son 7 güne göre genel performansım nasıl?",
  "Dün kaçamak yaptım, bugünkü planım ne olmalı?",
  "Su tüketimim ve adımlarım hedefe uygun mu?",
  "Antrenman hacmimi artırmalı mıyım?",
];

/**
 * Harici paket kurmadan Markdown etiketlerini (##, **, -) temiz HTML öğelerine çevirir
 */
function FormatliKocMesaji({ icerik }: { icerik: string }) {
  const satirlar = icerik.split("\n");

  return (
    <div className="space-y-2 text-[14px] leading-relaxed text-neutral-800 dark:text-neutral-200">
      {satirlar.map((satir, idx) => {
        const kirpilmis = satir.trim();
        if (!kirpilmis) return <div key={idx} className="h-1" />;

        // ## Başlık kontrolü
        if (kirpilmis.startsWith("## ")) {
          return (
            <h3 key={idx} className="text-base font-bold text-neutral-900 dark:text-neutral-50 pt-1">
              {kirpilmis.replace(/^##\s+/, "")}
            </h3>
          );
        }

        // - Liste maddesi kontrolü
        const listeMaddesi = kirpilmis.startsWith("- ") || kirpilmis.startsWith("* ");
        const anaMetin = listeMaddesi ? kirpilmis.replace(/^[-*]\s+/, "") : kirpilmis;

        // **kalın** metinleri ayrıştırma
        const parcalar = anaMetin.split(/(\*\*[^*]+\*\*)/g).map((parca, pIdx) => {
          if (parca.startsWith("**") && parca.endsWith("**")) {
            return (
              <strong key={pIdx} className="font-semibold text-neutral-900 dark:text-neutral-50">
                {parca.slice(2, -2)}
              </strong>
            );
          }
          return parca;
        });

        if (listeMaddesi) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-emerald-600 dark:text-emerald-400 font-bold shrink-0">•</span>
              <span>{parcalar}</span>
            </div>
          );
        }

        return <p key={idx}>{parcalar}</p>;
      })}
    </div>
  );
}

export function CoachView() {
  const profil = useFit((s) => s.profil);
  const antrenmanlar = useFit((s) => s.antrenmanlar);
  const sohbet = useFit((s) => s.sohbet);
  const ekleMesaj = useFit((s) => s.ekleMesaj);
  const ogunler = useOgun((s) => s.ogunler);

  const h = profil ? profildenHesap(profil) : null;
  const { bugunUykuSaat, bugunSuMl, hedefSuMl, bugunAdim, istatistikleriGetir } = useActivity();
  const { kayitlar, seri, kacamakNedeni } = useDiet();
  const telafiPlani = useIntelligence((s) => s.telafiPlani);
  const sonYorgunluk = useIntelligence((s) => s.yorgunlukKayitlari[0]);

  // Canlı Besin ve Kalori Durumu
  const bugunStr = new Date().toISOString().split("T")[0];
  const { alinanKalori, alinanProtein } = useMemo(() => {
    if (!Array.isArray(ogunler) || ogunler.length === 0) return { alinanKalori: 0, alinanProtein: 0 };
    return ogunler
      .filter((o) => !o.tarih || o.tarih.startsWith(bugunStr))
      .reduce(
        (acc, o) => ({
          alinanKalori: acc.alinanKalori + (Number(o.kalori) || 0),
          alinanProtein: acc.alinanProtein + (Number(o.protein) || 0),
        }),
        { alinanKalori: 0, alinanProtein: 0 }
      );
  }, [ogunler, bugunStr]);

  const karsilama: Mesaj = {
    id: "ilk-karsilama",
    gonderen: "koc",
    metin: "Selam! Ben ScoutFit Koçun. Antrenmanların, toparlanma durumun, kalori ve beslenme verilerin aklımda. Aklına gelen her şeyi sorabilirsin.",
    zaman: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  };

  const mesajlar: Mesaj[] =
    sohbet.length === 0
      ? [karsilama]
      : sohbet.map((m) => ({
          id: m.id,
          gonderen: m.rol === "kullanici" ? "kullanici" : "koc",
          metin: m.metin,
          zaman: "",
        }));

  const [soru, setSoru] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [dinleniyor, setDinleniyor] = useState(false);
  const [kopyalananId, setKopyalananId] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const mesajSonuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mesajSonuRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mesajlar, yukleniyor]);

  const sesleDinle = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setHata("Tarayıcın ses tanıma özelliğini desteklemiyor.");
      return;
    }

    if (dinleniyor) {
      recognitionRef.current?.stop();
      setDinleniyor(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.lang = "tr-TR";
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setDinleniyor(true);
        setHata(null);
      };

      recognition.onresult = (event: any) => {
        const metin = event.results[0][0].transcript;
        soruyuGonder(metin);
      };

      recognition.onerror = () => {
        setDinleniyor(false);
        setHata("Ses algılanamadı, mikrofon iznini kontrol et.");
      };

      recognition.onend = () => {
        setDinleniyor(false);
      };

      recognition.start();
    } catch {
      setDinleniyor(false);
    }
  };

  async function soruyuGonder(metin: string) {
    const s = metin.trim();
    if (!s || yukleniyor) return;

    const simdikiZaman = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const yeniKullaniciMesaji: Mesaj = {
      id: Date.now().toString(),
      gonderen: "kullanici",
      metin: s,
      zaman: simdikiZaman,
    };

    const apiGecmis = mesajlar
      .filter((m) => m.id !== "ilk-karsilama")
      .slice(-6)
      .map((m) => ({
        role: m.gonderen === "kullanici" ? ("user" as const) : ("assistant" as const),
        content: m.metin,
      }));

    ekleMesaj({ id: yeniKullaniciMesaji.id, rol: "kullanici", metin: s });
    setSoru("");
    setYukleniyor(true);
    setHata(null);

    const sonKayitDegerleri = Object.values(kayitlar).slice(-7);
    const kacamakSayisi = sonKayitDegerleri.filter((k) => k === "kacamak").length;
    const temizGunSayisi = sonKayitDegerleri.filter((k) => k === "temiz").length;

    const sonAntrenman = antrenmanlar[0]
      ? `Son Antrenman: ${antrenmanlar[0].bolge} (${antrenmanlar[0].sureDk} dk)`
      : "Kayıtlı antrenman yok";

    const aktiviteIstatistik = istatistikleriGetir();

    const uykuBilgisi = bugunUykuSaat ? `${bugunUykuSaat} saat` : "7 saat (varsayılan)";
    const toparlanmaDurumu = (bugunUykuSaat || 7) < 6 ? "Düşük (Kortizol yüksek, failure'dan kaçın)" : (bugunUykuSaat || 7) < 7.5 ? "Dengeli" : "Pik (Yüksek hacim & PR uygun)";
    const hedefProtein = Math.round((profil?.kilo || 75) * 1.8);
    const hedefKalori = Number(profil?.hedefKalori) || Number(profil?.gunlukKalori) || Number(h?.gunlukKalori) || 2200;

    const baglam = [
      profil && h ? `Kilo: ${profil.kilo}kg, Hedef: ${profil.hedef}, Günlük Kalori Hedefi: ${hedefKalori}kcal` : "",
      `Dün Geceki Uyku: ${uykuBilgisi} -> Toparlanma Kapasitesi: ${toparlanmaDurumu}`,
      `Beslenme Durumu: Alınan ${alinanKalori} kcal / Protein: ${alinanProtein}g (Hedef: ${hedefProtein}g)`,
      `Bugün: Su ${bugunSuMl}/${hedefSuMl}ml, Adım ${bugunAdim}`,
      `Haftalık: ${aktiviteIstatistik.haftalikAdim} adım, ${seri} gün seri, ${kacamakSayisi} kaçamak, ${temizGunSayisi} temiz gün`,
      telafiPlani?.aktif ? `Hasar Kontrolü devrede: Kalan ${telafiPlani.kalanGun} gün, günlük -${telafiPlani.gunlukDusulecekKcal} kcal bütçe kısıtlaması var` : "",
      sonYorgunluk ? `Son Antrenman Yorgunluğu: Enerji ${sonYorgunluk.enerji}/5, Ağrı ${sonYorgunluk.kasAgrisi}/5, RPE ${sonYorgunluk.rpe}/10` : "",
      kacamakNedeni ? `Son kaçamak nedeni: ${kacamakNedeni}` : "",
      sonAntrenman,
    ]
      .filter(Boolean)
      .join(" | ");

    const sistemPrompt = `Sen ScoutFit uygulamasının doğrudan sonuca odaklanan, lafı uzatmayan kişisel fitness ve beslenme koçusun.

KESİN KURALLAR:
1. Kısa ve Öz Ol: Cevapların maksimum 2-4 kısa cümleyi geçmesin. Asla roman yazma, gereksiz tebrik veya övgü cümleleri kurma.
2. Yemek Soruları: Kullanıcı "ne yiyeyim?" veya "ne önerirsin?" dediğinde ASLA 4-5 öğünlük tüm gün diyet planı çıkarma! Sadece o an yiyebileceği pratik, yüksek proteinli TEK BİR net tabak/menü önerisi ver (örneğin: "Tavuklu basmati pirinç pilavı + yoğurt" veya "3 yumurtalı omlet + lor peyniri"). Yanına da kabaca kalori ve proteinini yaz, bitir.
3. Biyolojik Gerçekçilik: Kullanıcının uyku saati düşükse antrenmanda ağır gitmemesini söyle; protein açığı varsa akşam yağsız protein öner.
4. Selamlaşma: "Selam", "naber" dendiğinde tek cümleyle karşılık ver: "Selam! Bugün nasıl gidiyor, neye odaklanıyoruz?"
5. Format: Laf kalabalığı yapma. Maddeleri en fazla 2-3 kısa satırda tut.

Kullanıcı Verileri:
${baglam}`;

    try {
      const cevapMetni = await sendAIChatRequest(
        [
          { role: "system", content: sistemPrompt },
          ...apiGecmis,
          { role: "user", content: s },
        ],
        {
          model: "llama-3.3-70b-versatile",
          temperature: 0.6,
          maxTokens: 250,
        }
      );

      if (cevapMetni.trim()) {
        const koctanGelen: Mesaj = {
          id: (Date.now() + 1).toString(),
          gonderen: "koc",
          metin: cevapMetni.trim(),
          zaman: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };
        ekleMesaj({ id: koctanGelen.id, rol: "koc", metin: cevapMetni.trim() });
      } else {
        setHata("Koçtan boş yanıt geldi.");
      }
    } catch (err: any) {
      setHata("Bağlantı hatası: " + (err?.message || "Groq servisine bağlanılamadı."));
    } finally {
      setYukleniyor(false);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      soruyuGonder(soru);
    }
  }

  const kopyala = (id: string, metin: string) => {
    navigator.clipboard.writeText(metin);
    setKopyalananId(id);
    setTimeout(() => setKopyalananId(null), 2000);
  };

  const sadeceKarsilamaVar = mesajlar.length === 1 && mesajlar[0].id === "ilk-karsilama";

  return (
    <div className="mx-auto flex h-[calc(100vh-140px)] max-w-3xl flex-col space-y-4 font-sans text-neutral-900 dark:text-neutral-100">
      {/* Üst Başlık */}
      <div className="flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800 pb-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50">Koç</h1>
          <p className="text-[12px] text-neutral-500 dark:text-neutral-400">
            Haftalık antrenman, uyku toparlanması, su ve beslenme verilerin bağlama eklendi.
          </p>
        </div>
      </div>

      {/* Mesaj Akışı */}
      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        {mesajlar.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${
              m.gonderen === "kullanici" ? "items-end" : "items-start"
            }`}
          >
            <div className="mb-1 flex items-center gap-1.5 px-1 text-[11px] text-neutral-400 dark:text-neutral-500">
              <span>{m.gonderen === "kullanici" ? "Sen" : "Koç"}</span>
              {m.zaman && (
                <>
                  <span>·</span>
                  <span>{m.zaman}</span>
                </>
              )}
            </div>

            {m.gonderen === "kullanici" ? (
              <div className="relative max-w-[85%] rounded-2xl bg-emerald-700 dark:bg-emerald-600 px-4 py-2.5 text-[14px] leading-relaxed text-white shadow-sm whitespace-pre-line">
                {m.metin}
              </div>
            ) : (
              <div className="group relative max-w-[92%] rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 p-4 shadow-sm">
                <FormatliKocMesaji icerik={m.metin} />
                <div className="mt-2.5 flex items-center gap-2 border-t border-neutral-100 dark:border-neutral-800/60 pt-2">
                  <button
                    type="button"
                    onClick={() => kopyala(m.id, m.metin)}
                    className="inline-flex items-center gap-1 text-[11px] text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition-colors"
                  >
                    {kopyalananId === m.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span className="text-emerald-600 dark:text-emerald-400">Kopyalandı</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Kopyala</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}

        {yukleniyor && (
          <div className="flex items-center gap-1.5 py-2 px-1 text-neutral-400 dark:text-neutral-500">
            <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse [animation-delay:-0.3s]"></span>
            <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse [animation-delay:-0.15s]"></span>
            <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse"></span>
            <span className="ml-2 text-[12px]">Koç yanıtlıyor...</span>
          </div>
        )}

        <div ref={mesajSonuRef} />
      </div>

      {/* Hata Bildirimi */}
      {hata && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-[13px] text-rose-600 dark:text-rose-400">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="leading-snug">{hata}</span>
        </div>
      )}

      {/* Hızlı Sorular */}
      {sadeceKarsilamaVar ? (
        <div className="space-y-2 py-1">
          <span className="text-[12px] font-medium text-neutral-500 dark:text-neutral-400 block mb-1">
            Önerilen Sorular:
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {HIZLI_SORULAR.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => soruyuGonder(item)}
                disabled={yukleniyor}
                className="flex min-h-[42px] items-center rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3.5 py-2 text-left text-[13px] text-neutral-800 dark:text-neutral-200 hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors disabled:opacity-50"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 overflow-x-auto py-1 no-scrollbar">
          {HIZLI_SORULAR.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => soruyuGonder(item)}
              disabled={yukleniyor}
              className="whitespace-nowrap rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-1.5 text-[12px] text-neutral-600 dark:text-neutral-300 hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors active:scale-95 disabled:opacity-50"
            >
              {item}
            </button>
          ))}
        </div>
      )}

      {/* Giriş Alanı */}
      <div className="relative flex items-center gap-2 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-2 shadow-sm focus-within:border-emerald-500 transition-colors">
        <button
          type="button"
          onClick={sesleDinle}
          aria-label={dinleniyor ? "Dinleniyor" : "Sesle sor"}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
            dinleniyor
              ? "bg-rose-500/10 text-rose-500"
              : "text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          }`}
        >
          <Mic className={`w-5 h-5 ${dinleniyor ? "animate-pulse" : ""}`} />
        </button>

        <textarea
          rows={1}
          value={soru}
          onChange={(e) => setSoru(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={dinleniyor ? "Dinleniyor..." : "Bir şey sor..."}
          className="flex-1 resize-none bg-transparent py-2 px-1 text-[14px] leading-normal text-neutral-900 dark:text-neutral-100 outline-none placeholder:text-neutral-400 max-h-32"
        />

        <button
          type="button"
          onClick={() => soruyuGonder(soru)}
          disabled={yukleniyor || !soru.trim()}
          aria-label="Gönder"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-700 dark:bg-emerald-600 text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}