"use client";
import { useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";

export default function GoogleForm({ returnTo }: { returnTo: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const fallback = "/api/auth/signin?callbackUrl=" + encodeURIComponent(returnTo);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      const result = await signIn("google", { redirect: false, redirectTo: returnTo });
      if (!result?.ok || !result.url) throw new Error("Google sign-in could not start.");
      window.location.assign(result.url);
    } catch {
      setBusy(false);
      setError(true);
    }
  }
  return <>
    {/* Without JavaScript, the browser opens the built-in Auth.js sign-in page, which issues its own CSRF token. */}
    <form action="/api/auth/signin" method="get" onSubmit={submit}>
      <input type="hidden" name="callbackUrl" value={returnTo}/>
      <button className="google-signin-button" disabled={busy} type="submit">
        <span className="google-signin-letter" aria-hidden="true">G</span>
        {busy ? "Google’a bağlanılıyor…" : "Google ile devam et"}
      </button>
    </form>
    {error && <p role="alert" className="google-signin-error">Google girişini başlatamadık. İnternet bağlantını kontrol edip yeniden dene veya aşağıdaki giriş bağlantısını kullan.</p>}
    <a className="google-signin-fallback" href={fallback} target="_top">Giriş çalışmıyor mu? Alternatif Google girişi</a>
  </>;
}
