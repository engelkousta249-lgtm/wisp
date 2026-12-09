"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { login, type LoginResult } from "../actions";
import { Wordmark } from "@/components/ui/Wordmark";

export default function LoginPage() {
  const router = useRouter();
  const [state, action, pending] = useActionState<LoginResult, FormData>(login, null);
  const ok = state?.ok === true;

  // The action only sets the cookie; navigating here releases the button at
  // once and shows the panel's skeleton while it loads.
  useEffect(() => {
    if (ok) router.replace("/admin");
  }, [ok, router]);

  const busy = pending || ok;
  return (
    <main className="grid min-h-[100svh] place-items-center px-6">
      <form action={action} className="w-full max-w-sm">
        <Wordmark withTag className="text-6xl" />
        <h1 className="mt-10 font-condensed text-3xl font-extrabold uppercase">Διαχείριση</h1>
        <label htmlFor="password" className="mt-6 block text-base uppercase tracking-[0.2em] text-fog">
          Κωδικός
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          className="mt-2 h-13 w-full border border-line bg-transparent px-4 text-lg outline-none focus:border-fg"
        />
        {state && !state.ok && (
          <p role="alert" className="mt-3 text-base text-danger">
            {state.error}
          </p>
        )}
        <button
          disabled={busy}
          className="mt-6 flex h-13 w-full items-center justify-center gap-3 bg-fg text-base font-semibold uppercase tracking-[0.18em] text-ink disabled:opacity-70"
        >
          {busy && <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-ink border-t-transparent" />}
          {ok ? "Άνοιγμα…" : pending ? "Έλεγχος…" : "Είσοδος"}
        </button>
        {process.env.NODE_ENV !== "production" && (
          <p className="mt-6 text-base text-fog">Τοπικά χωρίς ADMIN_PASSWORD ο κωδικός είναι «demo».</p>
        )}
      </form>
    </main>
  );
}
