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
      <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 z-50 border-r border-neutral-200/80 dark:border-neutral-800/70 bg-white/70 dark:bg-neutral-950/80 backdrop-blur-xl p-5">
        <div className="flex items-center gap-2.5 px-2 py-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 font-bold text-xs tracking-tight shadow-sm ring-1 ring-black/5 dark:ring-white/15 transition-transform duration-200 hover:scale-105">
            SF
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold tracking-tight text-neutral-900 dark:text-neutral-50 leading-none">
              ScoutFit
            </span>
            <span className="rounded-full border border-neutral-200 dark:border-neutral-800 bg-neutral-100/80 dark:bg-neutral-900 px-1.5 py-0.5 text-[9px] font-mono font-medium text-neutral-500 dark:text-neutral-400 leading-none">
              v2.4
            </span>
          </div>
        </div>

        {/* Masaüstü Navigasyon Butonları */}
        <nav className="mt-8 flex-1 space-y-1">
          {SEKMELER.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id as Section)}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all duration-200 ease-out active:scale-[0.98] ${
                  isActive
                    ? "bg-neutral-200/70 dark:bg-neutral-800/80 text-neutral-900 dark:text-neutral-50 shadow-sm ring-1 ring-inset ring-neutral-300/60 dark:ring-white/10"
                    : "text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100/70 dark:hover:bg-neutral-900/60 hover:text-neutral-900 dark:hover:text-neutral-200"
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-1/2 h-4 w-1 -translate-y-1/2 rounded-r-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)]" />
                )}
                <Icon
                  className={`w-4 h-4 transition-transform duration-200 group-hover:scale-110 ${
                    isActive
                      ? "stroke-[2.2] scale-105 text-neutral-900 dark:text-white"
                      : "stroke-[1.8]"
                  }`}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Masaüstü Ayarlar */}
        <div className="border-t border-neutral-200/60 dark:border-neutral-800/60 pt-3">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100/70 dark:hover:bg-neutral-900/60 hover:text-neutral-900 dark:hover:text-neutral-200 transition-all duration-200 ease-out active:scale-[0.98]"
          >
            <Settings className="w-4 h-4 transition-transform duration-200 hover:rotate-45" />
            <span>Ayarlar</span>
          </button>
        </div>
      </aside>

      {/* 2. MOBİL ÜST BAR */}
      <header className="md:hidden sticky top-0 z-40 border-b border-neutral-200/80 dark:border-neutral-800/80 bg-white/80 dark:bg-neutral-950/80 backdrop-blur-xl pt-10 sm:pt-4 px-5 pb-3 transition-colors duration-300">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 font-bold text-xs tracking-tight shadow-sm">
              SF
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-neutral-900 dark:text-neutral-50 block leading-none">
                ScoutFit
              </span>
              <span className="text-[10px] text-neutral-400 dark:text-neutral-500 block mt-1 leading-none font-mono">
                Antrenman & Beslenme
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-neutral-200/80 dark:border-neutral-800/80 bg-white dark:bg-neutral-900 text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 transition-all duration-200 active:scale-95 shadow-sm"
            aria-label="Ayarlar"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* 3. ANA İÇERİK ALANI (Yumuşak Sayfa Geçişi) */}
      <div className="flex-1 md:pl-60 flex flex-col min-w-0">
        <main className="flex-1 px-4 py-5 md:px-8 md:py-8 mx-auto w-full max-w-5xl pb-24 md:pb-12">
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

      {/* 4. MOBİL ALT GEZİNME ÇUBUĞU (İpeksi Dokunuşlu) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-neutral-200/80 dark:border-neutral-800/80 bg-white/85 dark:bg-neutral-950/85 backdrop-blur-xl pb-5 pt-2 px-2">
        <div className="mx-auto flex max-w-lg items-center justify-around">
          {SEKMELER.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id as Section)}
                className={`relative flex min-h-[44px] flex-1 flex-col items-center justify-center gap-1 transition-all duration-200 ease-out active:scale-90 ${
                  isActive
                    ? "text-neutral-950 dark:text-neutral-50 font-semibold"
                    : "text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-300"
                }`}
              >
                {isActive && (
                  <span className="absolute -top-2 h-0.5 w-6 rounded-full bg-emerald-500" />
                )}
                <Icon
                  className={`w-5 h-5 transition-transform duration-200 ${
                    isActive ? "stroke-[2.2] scale-110" : "stroke-[1.6]"
                  }`}
                />
                <span className="text-[10px] tracking-tight leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* AYARLAR MODALI */}
      <SettingsModal acik={settingsOpen} kapat={() => setSettingsOpen(false)} />
    </div>
  );
}

export { Shell as ScoutApp };
