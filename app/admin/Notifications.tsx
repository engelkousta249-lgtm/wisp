"use client";

import { useEffect, useState } from "react";
import { removePushSubscription, savePushSubscription } from "./actions";
import { Spinner } from "./ui";

// ─── In-app sound (WebAudio: no file to download) ───────────────────────

let audio: AudioContext | null = null;
/** iOS only plays audio after a user gesture: unlock on the first tap. */
export function unlockAudio() {
  try {
    audio ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (audio.state === "suspended") void audio.resume();
  } catch {}
}
export function chime(kind: "new" | "cancelled") {
  if (!audio || audio.state !== "running") return;
  const notes = kind === "new" ? [880, 1320] : [660, 440];
  notes.forEach((f, i) => {
    const o = audio!.createOscillator(), g = audio!.createGain();
    const t = audio!.currentTime + i * 0.16;
    o.type = "sine";
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(audio!.destination);
    o.start(t);
    o.stop(t + 0.32);
  });
}
export function setAppBadge(n: number) {
  const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
  (n ? nav.setAppBadge?.(n) : nav.clearAppBadge?.())?.catch(() => {});
}

// ─── Push subscription ──────────────────────────────────────────────────

const b64ToBytes = (b64: string) => {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
};

type Env = "unsupported" | "ios-browser" | "ready";
function detect(): Env {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Mac") && "ontouchend" in document);
  const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  // iOS gives web push only to apps added to the home screen (16.4+).
  if (ios && !standalone) return "ios-browser";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  return "ready";
}

export function registerAdminSW() {
  if ("serviceWorker" in navigator) return navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin" }).catch(() => null);
  return Promise.resolve(null);
}

/**
 * prompt: a dismissible card shown ONCE on the main screen (hidden for good
 * once dismissed or enabled). panel: the same controls, always, inside 🔔 and
 * Ρυθμίσεις.
 */
export function NotifyCard({ vapidKey, panel = false }: { vapidKey: string | null; panel?: boolean }) {
  const [env, setEnv] = useState<Env | null>(null);
  const [perm, setPerm] = useState<NotificationPermission | null>(null);
  const [subscribed, setSubscribed] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    const e = detect();
    setEnv(e);
    setHidden(localStorage.getItem("wisp-notify-dismissed") === "1");
    if (e !== "ready") return;
    setPerm(Notification.permission);
    registerAdminSW().then(async (reg) => setSubscribed(Boolean(await reg?.pushManager.getSubscription())));
  }, []);

  const enable = async () => {
    if (!vapidKey) return setError("Λείπουν τα κλειδιά VAPID στον server.");
    setBusy(true);
    setError(null);
    try {
      const p = await Notification.requestPermission();
      setPerm(p);
      if (p !== "granted") return;
      const reg = (await registerAdminSW()) ?? (await navigator.serviceWorker.ready);
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(vapidKey) }));
      const res = await savePushSubscription(sub.toJSON());
      if (!res.ok) {
        await sub.unsubscribe().catch(() => {});
        return setError(res.error);
      }
      setSubscribed(true);
    } catch (e) {
      setError(`Δεν ενεργοποιήθηκαν: ${e instanceof Error ? e.message : e}`);
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    const reg = await navigator.serviceWorker.getRegistration("/admin");
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await removePushSubscription(sub.endpoint);
      await sub.unsubscribe().catch(() => {});
    }
    setSubscribed(false);
  };

  const dismiss = () => {
    localStorage.setItem("wisp-notify-dismissed", "1");
    setHidden(true);
  };
  const Card = panel ? PanelBox : PromptCard;
  const hide = !panel && hidden;

  if (env === null) return null;
  if (env === "unsupported")
    return panel ? (
      <Card>
        <p className="text-base text-fog">Αυτός ο browser δεν υποστηρίζει ειδοποιήσεις.</p>
      </Card>
    ) : null;

  if (env === "ios-browser") {
    if (hide) return null;
    return (
      <Card onClose={dismiss}>
        <p className="font-semibold">Πρόσθεσε στην αρχική οθόνη για ειδοποιήσεις</p>
        <ol className="mt-1.5 list-decimal space-y-0.5 pl-5 text-base text-fog">
          <li>
            Πάτα <span className="text-fg">Κοινοποίηση</span> <span aria-hidden>⎙</span> κάτω στο Safari
          </li>
          <li>
            Διάλεξε <span className="text-fg">«Προσθήκη στην οθόνη Αφετηρίας»</span>
          </li>
          <li>Άνοιξε το WISP Admin από το εικονίδιο και πάτα «Ενεργοποίηση ειδοποιήσεων»</li>
        </ol>
      </Card>
    );
  }

  if (subscribed === null) return null;
  if (subscribed && !panel) return null;
  if (subscribed)
    return hide ? null : (
      <Card onClose={dismiss}>
        <p className="text-base">
          Οι ειδοποιήσεις είναι ενεργές σε αυτή τη συσκευή.{" "}
          <button type="button" onClick={disable} className="text-fog underline">
            Απενεργοποίηση
          </button>
        </p>
      </Card>
    );
  if (perm === "denied")
    return hide ? null : (
      <Card onClose={dismiss}>
        <p className="text-base text-fog">Οι ειδοποιήσεις είναι μπλοκαρισμένες. Ενεργοποίησέ τες από τις ρυθμίσεις του browser για αυτό το site.</p>
      </Card>
    );
  if (hide) return null;
  return (
    <Card onClose={panel ? undefined : dismiss}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-base">Ειδοποίηση σε κάθε νέο ραντεβού ή ακύρωση</p>
        <button type="button" onClick={enable} disabled={busy} className="flex min-h-11 shrink-0 items-center gap-2 bg-fg px-4 text-base font-semibold text-ink">
          {busy && <Spinner />} Ενεργοποίηση
        </button>
      </div>
      {error && <p className="mt-2 text-base text-danger">{error}</p>}
    </Card>
  );
}

function PanelBox({ children }: { children: React.ReactNode; onClose?: () => void }) {
  return <div className="border border-line bg-ink px-3 py-3">{children}</div>;
}

function PromptCard({ children, onClose }: { children: React.ReactNode; onClose?: () => void }) {
  return (
    <div className="relative mt-3 border border-line bg-ink-2 px-3 py-3 pr-12">
      {children}
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Απόκρυψη" className="absolute right-0.5 top-0.5 grid h-11 w-11 place-items-center text-fog">
          ✕
        </button>
      )}
    </div>
  );
}
