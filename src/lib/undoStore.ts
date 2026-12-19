import { create } from "zustand";

export interface UndoToast {
  id: number;
  mesaj: string;
  geriAl: () => void;
}

interface UndoState {
  toast: UndoToast | null;
  goster: (mesaj: string, geriAl: () => void) => void;
  kapat: () => void;
}

let sayac = 0;

/** Altta 4 saniyelik "Geri al" çubuğu için tek kayıtlık durum. */
export const useUndo = create<UndoState>((set) => ({
  toast: null,
  goster: (mesaj, geriAl) => {
    sayac += 1;
    set({ toast: { id: sayac, mesaj, geriAl } });
  },
  kapat: () => set({ toast: null }),
}));

export function geriAlGoster(mesaj: string, geriAl: () => void) {
  useUndo.getState().goster(mesaj, geriAl);
}
