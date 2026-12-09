"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

/** Admin type scale: nothing under 16px. */
export const label = "text-base font-semibold text-fog";
export const field = "mt-1.5 h-12 w-full border border-line bg-ink px-3 text-base outline-none focus:border-fg";
export const chip = (on: boolean) =>
  `min-h-11 border px-4 text-base font-semibold ${on ? "border-fg bg-fg text-ink" : "border-line text-fg/90 active:border-line-strong"}`;
/** The one accent button (main action). */
export const primary = "flex min-h-12 items-center justify-center gap-2 bg-accent px-5 text-base font-bold text-ink active:brightness-90 disabled:opacity-50";
export const secondary = "flex min-h-12 items-center justify-center gap-2 border border-line-strong px-4 text-base font-semibold active:bg-white/5 disabled:opacity-40";

/** Barber colour dots: first barber white, second the accent. */
export const barberDot = (index: number) => (index === 0 ? "bg-fg" : "bg-accent");

export function Spinner({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} />;
}

/**
 * Bottom sheet: no blur (expensive on phones), a 160ms slide, scroll lock, Esc.
 * Mounted only while open.
 */
export function Sheet({
  title,
  onClose,
  children,
  footer,
  side = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** ≥768px: a panel on the right instead of a centred dialog. */
  side?: boolean;
}) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center ${side ? "md:items-stretch md:justify-end" : "sm:items-center sm:p-6"}`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button type="button" aria-label="Κλείσιμο" onClick={onClose} className={`sheet-fade absolute inset-0 bg-black/70 ${side ? "md:bg-black/40" : ""}`} />
      <div
        className={`sheet-up relative flex max-h-[94svh] w-full max-w-xl flex-col border border-line-strong bg-ink-2 ${
          side ? "md:h-full md:max-h-none md:max-w-md md:border-y-0 md:border-r-0" : "sm:max-h-[90svh]"
        }`}
      >
        <header className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="min-w-0 truncate font-condensed text-2xl font-extrabold uppercase">{title}</h2>
          <button type="button" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center border border-line text-lg" aria-label="Κλείσιμο">
            ✕
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">{children}</div>
        {footer && <footer className="border-t border-line bg-ink-2 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</footer>}
      </div>
    </div>
  );
}

/** Small yes/no dialog on top of everything (delete, overbook). */
export function Confirm({
  text,
  detail,
  yes,
  no = "Όχι",
  danger = false,
  onYes,
  onNo,
}: {
  text: string;
  detail?: string;
  yes: string;
  no?: string;
  danger?: boolean;
  onYes: () => void;
  onNo: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onNo();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNo]);
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-5" role="alertdialog" aria-modal="true" aria-label={text}>
      <button type="button" aria-label="Όχι" onClick={onNo} className="sheet-fade absolute inset-0 bg-black/75" />
      <div className="sheet-up relative w-full max-w-sm border border-line-strong bg-ink-3 p-5">
        <p className="text-lg font-semibold leading-snug">{text}</p>
        {detail && <p className="mt-2 text-base text-fog">{detail}</p>}
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" onClick={onNo} className={secondary}>
            {no}
          </button>
          <button type="button" autoFocus onClick={onYes} className={danger ? "flex min-h-12 items-center justify-center bg-danger px-4 text-base font-bold text-ink" : primary}>
            {yes}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Toasts ──────────────────────────────────────────────────────────────

type Toast = { id: number; text: string; tone: "ok" | "error" | "info" };
const ToastCtx = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);
  const push = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === "error" ? 6000 : 3000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]" aria-live="polite">
        {toasts.map((t) => (
          <p
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={`sheet-up pointer-events-auto w-full max-w-md border px-4 py-3 text-base shadow-lg ${
              t.tone === "error" ? "border-danger/50 bg-[#2a1414] text-danger" : t.tone === "info" ? "border-line-strong bg-ink-3" : "border-emerald-400/40 bg-[#0f2219]"
            }`}
          >
            {t.text}
          </p>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
