import React, { useState } from "react";
import { useAuth } from "../lib/authStore";
import { useEkstra } from "../lib/extras";
import { useFit } from "../lib/store";
import { useSettingsStore } from "../lib/settingsStore";
import { tumVeriyiSifirla, cikisYap } from "@/lib/sync";
import { supabase } from "../lib/supabase";
import {
  X,
  User,
  LogOut,
  Trash2,
  Sliders,
  Smartphone,
  RotateCcw,
  Download,
} from "lucide-react";
import { verilerimiJsonIndir } from "@/lib/dataExport";
import { bildirimIzniIste } from "@/lib/alerts";

interface SettingsModalProps {
  acik: boolean;
  kapat: () => void;
}

export function SettingsModal({ acik, kapat }: SettingsModalProps) {
  const currentUser = useAuth((s: any) => s.currentUser);
  const logout = useAuth((s: any) => s.logout);
  const removeAccount = useAuth((s: any) => s.removeAccount);

  const birim = useEkstra((s: any) => s.birim);
  const setBirim = useEkstra((s: any) => s.setBirim);

  const temizleKilo = useEkstra((s: any) => s.temizleKilo);
  const temizleAntrenman = useFit((s: any) => s.temizleAntrenman);
  const temizleSohbet = useFit((s: any) => s.temizleSohbet);

  const settings = useSettingsStore((s) => s.settings);
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const setTheme = useSettingsStore((s) => s.setTheme);

  const [sifirlaOnay, setSifirlaOnay] = useState(false);
  const [siliniyor, setSiliniyor] = useState(false);
  const [cikisYapiliyor, setCikisYapiliyor] = useState(false);

  if (!acik) return null;

  const sor = (mesaj: string, islem: () => void) => () => {
    if (window.confirm(mesaj)) islem();
  };

  const handleHesapSil = async () => {
    if (!currentUser) return;
    const onay = window.confirm(
      `"${currentUser.name}" adlı hesabı ve tüm verilerini kalıcı olarak silmek istediğine emin misin? Bu işlem geri alınamaz.`
    );
    if (!onay) return;

    setSiliniyor(true);
    try {
      if (supabase) {
        await supabase
          .from("kullanici_verisi")
          .delete()
          .eq("user_id", currentUser.id);
      }

      localStorage.removeItem(`scoutfit-store-${currentUser.id}`);
      localStorage.removeItem("scoutfit_onboarding_done");
      localStorage.removeItem(`scoutfit_onboarding_${currentUser.id}`);
      localStorage.removeItem("scoutfit_activity_v3");

      removeAccount(currentUser.id);
      logout();

      if (supabase) {
        await supabase.auth.signOut();
      }

      kapat();
      window.location.href = "/";
    } catch (err) {
      console.error("Hesap silinirken hata oluştu:", err);
      alert("Hesap silinirken bir sorun oluştu.");
    } finally {
      setSiliniyor(false);
    }
  };

  const handleSifirla = () => {
    if (sifirlaOnay) {
      tumVeriyiSifirla();
      setSifirlaOnay(false);
      kapat();
    } else {
      setSifirlaOnay(true);
    }
  };

  const handleCikis = async () => {
    setCikisYapiliyor(true);
    try {
      try {
        const sonuc = await cikisYap();
        if (sonuc === "kaydedilemedi") {
          const devam = window.confirm("Son değişiklikler buluta kaydedilemedi. Yine de çıkılsın mı?");
          if (!devam) {
            setCikisYapiliyor(false);
            return;
          }
          await cikisYap(true);
        }
      } catch (syncErr) {
        console.warn("Sync çıkış uyarısı:", syncErr);
      }

      if (typeof logout === "function") {
        logout();
      }

      if (supabase) {
        await supabase.auth.signOut();
      }

      localStorage.removeItem("sb-access-token");
      localStorage.removeItem("sb-refresh-token");
      sessionStorage.clear();

      kapat();
      window.location.href = "/";
    } catch (err) {
      console.error("Çıkış hatası:", err);
      window.location.href = "/";
    } finally {
      setCikisYapiliyor(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm font-sans">
      <div className="w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-2xl max-h-[88vh] overflow-y-auto text-neutral-900 dark:text-neutral-100 space-y-5">
        {/* Üst Başlık */}
        <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800/80 pb-3.5">
          <div>
            <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-50">Uygulama Ayarları</h2>
            <span className="text-xs text-neutral-400 dark:text-neutral-500 block mt-0.5">
              Hesap, donanım ve veri tercihleri
            </span>
          </div>
          <button
            type="button"
            onClick={kapat}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. Hesap Yönetimi */}
        <div className="space-y-3">
          <div className="flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-neutral-400" />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Hesap Yönetimi
            </p>
          </div>

          {currentUser && (
            <div className="rounded-xl border border-neutral-100 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 p-3">
              <span className="text-[11px] text-neutral-400 block">Aktif Profil</span>
              <span className="text-sm font-bold text-neutral-900 dark:text-neutral-50 mt-0.5 block">
                {currentUser.name}
              </span>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-0.5">
            <button
              type="button"
              disabled={cikisYapiliyor}
              onClick={handleCikis}
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3.5 py-1.5 text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5 text-neutral-400" />
              <span>{cikisYapiliyor ? "Çıkış Yapılıyor..." : "Çıkış Yap"}</span>
            </button>
            {currentUser && (
              <button
                type="button"
                disabled={siliniyor || cikisYapiliyor}
                onClick={handleHesapSil}
                className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-500/20 bg-rose-500/5 px-3.5 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{siliniyor ? "Siliniyor..." : "Hesabı Sil"}</span>
              </button>
            )}
          </div>
        </div>

        {/* 2. Görünüm ve Birimler */}
        <div className="border-t border-neutral-100 dark:border-neutral-800/80 pt-4 space-y-3">
          <div className="flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-neutral-400" />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Görünüm ve Birimler
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <p className="mb-1.5 text-xs text-neutral-400 font-medium">Birim Sistemi</p>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-neutral-100 dark:bg-neutral-800/80 p-1 border border-neutral-200/60 dark:border-neutral-700/50">
                <button
                  type="button"
                  onClick={() => setBirim("kg")}
                  className={`min-h-[34px] rounded-lg text-xs font-semibold transition-all ${
                    birim === "kg"
                      ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-50 shadow-sm"
                      : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  kg / km
                </button>
                <button
                  type="button"
                  onClick={() => setBirim("lb")}
                  className={`min-h-[34px] rounded-lg text-xs font-semibold transition-all ${
                    birim === "lb"
                      ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-50 shadow-sm"
                      : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  lb / mil
                </button>
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs text-neutral-400 font-medium">Arayüz Teması</p>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-neutral-100 dark:bg-neutral-800/80 p-1 border border-neutral-200/60 dark:border-neutral-700/50">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={`min-h-[34px] rounded-lg text-xs font-semibold transition-all ${
                    settings.theme === "light"
                      ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-50 shadow-sm"
                      : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  Açık
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={`min-h-[34px] rounded-lg text-xs font-semibold transition-all ${
                    settings.theme === "dark"
                      ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-50 shadow-sm"
                      : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                  }`}
                >
                  Koyu
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Donanım Tercihleri (Modern Toggle Anahtarlar) */}
        <div className="border-t border-neutral-100 dark:border-neutral-800/80 pt-4 space-y-3">
          <div className="flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 text-neutral-400" />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Antrenman ve Donanım
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-xl border border-neutral-100 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 p-3">
              <div>
                <p className="text-xs font-bold text-neutral-900 dark:text-neutral-100">Arka Planda Adım Takibi</p>
                <p className="text-[11px] text-neutral-400">Uygulama kapalıyken sensörden adım say</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.stepTracking}
                onClick={() => updateSetting("stepTracking", !settings.stepTracking)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  settings.stepTracking ? "bg-emerald-600 dark:bg-emerald-500" : "bg-neutral-300 dark:bg-neutral-700"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    settings.stepTracking ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-neutral-100 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 p-3">
              <div>
                <p className="text-xs font-bold text-neutral-900 dark:text-neutral-100">Bildirimler</p>
                <p className="text-[11px] text-neutral-400">Adım hedefi ve dinlenme sayacı uyarıları</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.notifications}
                onClick={async () => {
                  if (!settings.notifications) {
                    const izin = await bildirimIzniIste();
                    updateSetting("notifications", izin);
                  } else {
                    updateSetting("notifications", false);
                  }
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  settings.notifications ? "bg-emerald-600 dark:bg-emerald-500" : "bg-neutral-300 dark:bg-neutral-700"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    settings.notifications ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-neutral-100 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 p-3">
              <div>
                <p className="text-xs font-bold text-neutral-900 dark:text-neutral-100">Uyarı Sesi ve Titreşim</p>
                <p className="text-[11px] text-neutral-400">Dinlenme bitince kısa bip ve titreşim</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.alertSound}
                onClick={() => updateSetting("alertSound", !settings.alertSound)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  settings.alertSound ? "bg-emerald-600 dark:bg-emerald-500" : "bg-neutral-300 dark:bg-neutral-700"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    settings.alertSound ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-neutral-100 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 p-3">
              <div>
                <p className="text-xs font-bold text-neutral-900 dark:text-neutral-100">Sesli Geri Bildirim</p>
                <p className="text-[11px] text-neutral-400">Kilometre ve süre sesli anonsları</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.voiceFeedback}
                onClick={() => updateSetting("voiceFeedback", !settings.voiceFeedback)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  settings.voiceFeedback ? "bg-emerald-600 dark:bg-emerald-500" : "bg-neutral-300 dark:bg-neutral-700"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    settings.voiceFeedback ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-neutral-100 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 p-3">
              <div>
                <p className="text-xs font-bold text-neutral-900 dark:text-neutral-100">Titreşim (Haptic)</p>
                <p className="text-[11px] text-neutral-400">Başlatma, durdurma ve kilometre bildirimleri</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.haptics}
                onClick={() => updateSetting("haptics", !settings.haptics)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  settings.haptics ? "bg-emerald-600 dark:bg-emerald-500" : "bg-neutral-300 dark:bg-neutral-700"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    settings.haptics ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* 4. Veri ve Sıfırlama */}
        <div className="border-t border-neutral-100 dark:border-neutral-800/80 pt-4 space-y-3">
          <div className="flex items-center gap-1.5">
            <RotateCcw className="w-3.5 h-3.5 text-neutral-400" />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Veri ve Sıfırlama
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={verilerimiJsonIndir}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 px-3 py-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-100 hover:border-emerald-500/40 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Verilerimi İndir</span>
            </button>
            <button
              type="button"
              onClick={sor("Tüm antrenman geçmişi silinsin mi?", temizleAntrenman)}
              className="min-h-[36px] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 px-3 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-rose-500 hover:border-rose-500/30 transition-colors"
            >
              Antrenmanları Temizle
            </button>
            <button
              type="button"
              onClick={sor("Koç sohbet geçmişi silinsin mi?", temizleSohbet)}
              className="min-h-[36px] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 px-3 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-rose-500 hover:border-rose-500/30 transition-colors"
            >
              Sohbeti Temizle
            </button>
            <button
              type="button"
              onClick={sor("Kayıtlı tüm kilo geçmişi silinsin mi?", temizleKilo)}
              className="min-h-[36px] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 px-3 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-rose-500 hover:border-rose-500/30 transition-colors"
            >
              Kilo Geçmişini Sil
            </button>
            <button
              type="button"
              onClick={handleSifirla}
              className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                sifirlaOnay
                  ? "bg-rose-600 text-white"
                  : "border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 text-neutral-600 dark:text-neutral-300 hover:text-rose-500 hover:border-rose-500/30"
              }`}
            >
              {sifirlaOnay ? "Onaylamak için tekrar tıkla" : "Tüm Cihaz Verisini Sıfırla"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}