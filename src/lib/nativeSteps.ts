import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";

export interface NativeStepDay {
  date: string;
  steps: number;
}

export interface NativeStepToday {
  date: string;
  steps: number;
  running: boolean;
  history: NativeStepDay[];
}

export interface NativeStepConfig {
  goal: number;
  weightKg: number;
  notify: boolean;
  sound: boolean;
}

interface ScoutStepPlugin {
  isAvailable(): Promise<{ stepCounter: boolean }>;
  ensurePermissions(opts: { activity?: boolean; notifications?: boolean }): Promise<{
    activity: boolean;
    notifications: boolean;
  }>;
  start(opts: NativeStepConfig & { initialToday: number }): Promise<NativeStepToday>;
  stop(): Promise<void>;
  configure(opts: NativeStepConfig): Promise<void>;
  getToday(): Promise<NativeStepToday>;
  notify(opts: { id?: number; title: string; body: string; sound?: boolean }): Promise<void>;
  schedule(opts: { id: number; at: number; title: string; body: string; sound?: boolean }): Promise<void>;
  cancel(opts: { id: number }): Promise<void>;
  addListener(
    eventName: "steps",
    listener: (data: { date: string; steps: number }) => void
  ): Promise<PluginListenerHandle>;
}

export const ScoutStep = registerPlugin<ScoutStepPlugin>("ScoutStep");

/** Yerel Android eklentisi bu APK'da var mı? */
export function nativeAdimDestekleniyor(): boolean {
  try {
    return (
      Capacitor.getPlatform() === "android" &&
      Capacitor.isNativePlatform() &&
      Capacitor.isPluginAvailable("ScoutStep")
    );
  } catch {
    return false;
  }
}
