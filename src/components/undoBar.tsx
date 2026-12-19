import { useEffect } from "react";
import { RotateCcw, X } from "lucide-react";
import { useUndo } from "@/lib/undoStore";

export function UndoBar() {
  const toast = useUndo((s) => s.toast);
  const kapat = useUndo((s) => s.kapat);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => kapat(), 4000);
    return () => clearTimeout(t);
  }, [toast, kapat]);

  if (!toast) return null;

  return (
    <div className="fixed left-1/2 -translate-x-1/2 bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-5 z-50 w-[calc(100%-2rem)] max-w-sm">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-neutral-800 dark:border-neutral-700 bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-950 px-3.5 py-2.5 shadow-lg">
        <span className="text-xs font-medium truncate">{toast.mesaj}</span>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              toast.geriAl();
              kapat();
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-2.5 py-1 text-[11px] font-semibold hover:opacity-90 transition-opacity"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Geri al</span>
          </button>
          <button
            type="button"
            onClick={kapat}
            aria-label="Kapat"
            className="p-1 opacity-60 hover:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}