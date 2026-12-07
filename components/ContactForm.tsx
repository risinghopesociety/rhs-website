"use client";

import { Spinner } from "./Busy";
import Script from "next/script";
import { useActionState } from "react";
import { sendContact, type ContactState } from "@/app/[lang]/contact/actions";
import type { Locale } from "@/lib/i18n";

type Labels = { name: string; email: string; message: string; optional: string; send: string; sending: string };

const initial: ContactState = { status: "idle" };

export function ContactForm({ lang, labels }: { lang: Locale; labels: Labels }) {
  const [state, action, pending] = useActionState(sendContact, initial);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  const field = "mt-2 w-full rounded-lg border border-line-strong bg-surface px-4 py-3 text-ink placeholder:text-muted focus:border-ink focus:outline-none";
  const err = (k: "name" | "email" | "message") =>
    state.errors?.[k] ? (
      <p id={`${k}-err`} className="mt-1.5 text-sm font-medium text-danger">{state.errors[k]}</p>
    ) : null;

  if (state.status === "ok") {
    return (
      <div role="status" className="rounded-2xl bg-ok-wash p-8 text-lg font-medium text-ok-deep">
        {state.message}
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="lang" value={lang} />
      {/* honeypot */}
      <div aria-hidden className="absolute -start-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <div>
        <label htmlFor="name" className="font-medium text-ink">{labels.name}</label>
        <input id="name" name="name" required autoComplete="name" className={field} aria-invalid={!!state.errors?.name} aria-describedby={state.errors?.name ? "name-err" : undefined} />
        {err("name")}
      </div>
      <div>
        <label htmlFor="email" className="font-medium text-ink">{labels.email} <span className="font-normal text-muted">({labels.optional})</span></label>
        <input id="email" name="email" type="email" autoComplete="email" dir="ltr" className={field} aria-invalid={!!state.errors?.email} aria-describedby={state.errors?.email ? "email-err" : undefined} />
        {err("email")}
      </div>
      <div>
        <label htmlFor="message" className="font-medium text-ink">{labels.message}</label>
        <textarea id="message" name="message" required rows={6} className={field} aria-invalid={!!state.errors?.message} aria-describedby={state.errors?.message ? "message-err" : undefined} />
        {err("message")}
      </div>

      {siteKey && (
        <>
          <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="lazyOnload" />
          <div className="cf-turnstile" data-sitekey={siteKey} />
        </>
      )}

      {state.status === "error" && state.message && (
        <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 font-medium text-danger">{state.message}</p>
      )}

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className="inline-flex items-center justify-center gap-2 btn-press h-12 rounded-lg bg-green px-8 text-base font-medium text-white hover:bg-green-deep disabled:bg-green-disabled"
      >
        {pending && <Spinner />}
        {pending ? labels.sending : labels.send}
      </button>
    </form>
  );
}
