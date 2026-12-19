import React, { useState } from "react";
import {
  CalendarDays,
  Dumbbell,
  UtensilsCrossed,
  User,
  MessageSquare,
  Settings,
} from "lucide-react";
import { TodayView } from "./today";
import { TrainView } from "./train";
import { MealsView } from "./meals";
import { ProfilView } from "./profile";
import { CoachView } from "./coach";
import { GoalView } from "./goal";
import { SettingsModal } from "./settingsModal";
import { OfflineSyncBanner } from "./offlineSyncBanner";

export type Section = "today" | "train" | "meals" | "profile" | "coach" | "goal";

const SEKMELER = [
  { id: "today", label: "Bugün", Icon: CalendarDays },
  { id: "train", label: "Antrenman", Icon: Dumbbell },
  { id: "meals", label: "Beslenme", Icon: UtensilsCrossed },
  { id: "coach", label: "Koç", Icon: MessageSquare },
  { id: "profile", label: "Profil", Icon: User },
] as const;

export function Shell() {
  const [activeTab, setActiveTab] = useState<Section>("today");
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 flex flex-col md:flex-row font-sans selection:bg-neutral-800 selection:text-white transition-colors duration-300">
      {/* 1. MASAÜSTÜ SIDEBAR */}
      <aside className="hidden md:flex md:w-56 md:flex-col md:fixed md:inset-y-0 z-50 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-4">
        <div className="flex items-center gap-2.5 px-2 py-1">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 font-bold text-xs tracking-tight">
            SF
          </div>
          <span className="text-sm font-semibold tracking-tight text-neutral-900 dark:text-neutral-50 leading-none">
            ScoutFit
          </span>
        </div>

        {/* Masaüstü Navigasyon Butonları */}
        <nav className="mt-6 flex-1 space-y-0.5">
          {SEKMELER.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id as Section)}
                className={`relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-50 font-semibold"
                    : "text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100/60 dark:hover:bg-neutral-900/50 hover:text-neutral-900 dark:hover:text-neutral-200"
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-1/2 h-3.5 w-0.5 -translate-y-1/2 rounded-r bg-emerald-600 dark:bg-emerald-500" />
                )}
                <Icon
                  className={`w-4 h-4 ${
                    isActive
                      ? "stroke-[2] text-neutral-900 dark:text-white"
                      : "stroke-[1.7]"
                  }`}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Masaüstü Ayarlar */}
        <div className="border-t border-neutral-200 dark:border-neutral-800 pt-2.5">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100/60 dark:hover:bg-neutral-900/50 hover:text-neutral-900 dark:hover:text-neutral-200 transition-colors"
          >
            <Settings className="w-4 h-4" />
            <span>Ayarlar</span>
          </button>
        </div>
      </aside>

      {/* 2. MOBİL ÜST BAR */}
      <header className="md:hidden sticky top-0 z-40 border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md pt-safe px-4 pb-2.5">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 font-bold text-xs tracking-tight">
              SF
            </div>
            <span className="text-sm font-semibold tracking-tight text-neutral-900 dark:text-neutral-50 leading-none">
              ScoutFit
            </span>
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors"
            aria-label="Ayarlar"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 3. ANA İÇERİK ALANI */}
      <div className="flex-1 md:pl-56 flex flex-col min-w-0">
        <main className="flex-1 px-4 py-4 md:px-7 md:py-6 mx-auto w-full max-w-5xl pb-safe-nav">
          {/* Her sekme değişiminde akıcı ve yumuşak fade-in efekti */}
          <div
            key={activeTab}
            className="animate-in fade-in slide-in-from-bottom-2 duration-300 ease-out fill-mode-forwards"
          >
            {activeTab === "today" && <TodayView git={setActiveTab} />}
            {activeTab === "train" && <TrainView />}
            {activeTab === "meals" && <MealsView git={setActiveTab} />}
            {activeTab === "profile" && <ProfilView git={setActiveTab} />}
            {activeTab === "coach" && <CoachView />}
            {activeTab === "goal" && <GoalView />}
          </div>
        </main>
      </div>

      {/* 4. MOBİL ALT GEZİNME ÇUBUĞU */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md pb-safe pt-1.5 px-2">
        <div className="mx-auto flex max-w-lg items-center justify-around">
          {SEKMELER.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id as Section)}
                className={`relative flex min-h-[42px] flex-1 flex-col items-center justify-center gap-1 transition-colors ${
                  isActive
                    ? "text-neutral-950 dark:text-neutral-50 font-semibold"
                    : "text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-300"
                }`}
              >
                {isActive && (
                  <span className="absolute -top-1.5 h-0.5 w-5 rounded-full bg-emerald-600 dark:bg-emerald-500" />
                )}
                <Icon
                  className={`w-5 h-5 ${
                    isActive ? "stroke-[2]" : "stroke-[1.6]"
                  }`}
                />
                <span className="text-[10px] tracking-tight leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ÇEVRİMDIŞI KUYRUK & OTOMATİK SENKRON BİLDİRİMİ */}
      <OfflineSyncBanner />

      {/* AYARLAR MODALI */}
      <SettingsModal acik={settingsOpen} kapat={() => setSettingsOpen(false)} />
    </div>
  );
}

export { Shell as ScoutApp };
