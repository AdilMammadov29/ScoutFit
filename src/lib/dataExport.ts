import { useFit } from "@/lib/store";
import { useEkstra } from "@/lib/extras";
import { useOgun } from "@/lib/ogun";
import { useFavoriteMeals } from "@/lib/favoriteMealsStore";
import { useWorkoutTemplates } from "@/lib/workoutTemplatesStore";
import { useWorkoutHistory } from "@/lib/workoutHistoryStore";
import { useIntelligence } from "@/lib/intelligenceStore";
import { useActivity } from "@/lib/activityStore";
import { useDiet } from "@/lib/nutritionStore";
import { kuyruguOku } from "@/lib/offlineQueue";

function yerelTarih(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const g = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${g}`;
}

/**
 * Tüm yerel/uygulama verilerini (öğün, antrenman, şablon, kilo, su, aktivite)
 * tek bir okunaklı .json dosyası olarak indirir.
 */
export function verilerimiJsonIndir(): void {
  const fit = useFit.getState();
  const ekstra = useEkstra.getState();
  const ogun = useOgun.getState();
  const favoriOgun = useFavoriteMeals.getState();
  const sablon = useWorkoutTemplates.getState();
  const setGecmisi = useWorkoutHistory.getState();
  const intel = useIntelligence.getState();
  const aktivite = useActivity.getState();
  const diyet = useDiet.getState();

  const veriPaketi = {
    uygulama: "ScoutFit",
    disaAktarimTarihi: new Date().toISOString(),
    profil: {
      ad: ekstra.ad,
      birim: ekstra.birim,
      tema: ekstra.tema,
      detay: fit.profil,
    },
    ogunler: ogun.ogunler,
    favoriOgunler: favoriOgun.favoriler,
    antrenmanlar: fit.antrenmanlar,
    antrenmanSetGecmisi: setGecmisi.gecmis,
    antrenmanSablonlari: sablon.sablonlar,
    kiloKayitlari: {
      ekstraKayitlar: ekstra.kiloKayitlari,
      profilKiloGecmisi: fit.profil?.kiloGecmisi ?? [],
    },
    suTakibi: {
      hedefSuMl: intel.hedefSuMl,
      gunlukSuMl: intel.gunlukSuMl,
    },
    aktiviteVeUyku: {
      bugunAdim: aktivite.bugunAdim,
      bugunUykuSaat: aktivite.bugunUykuSaat,
      haftalikGecmis: aktivite.haftalikGecmis,
    },
    diyetUyumSerisi: {
      seri: diyet.seri,
      kayitlar: diyet.kayitlar,
    },
    yorgunlukVeOlculer: {
      yorgunlukKayitlari: intel.yorgunlukKayitlari,
      vucutOlculeri: intel.olculer,
    },
    bekleyenCevrimdisiKuyruk: kuyruguOku(),
  };

  const jsonMetin = JSON.stringify(veriPaketi, null, 2);
  const blob = new Blob([jsonMetin], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `scoutfit-veriler-${yerelTarih()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
