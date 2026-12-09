"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { f, type F } from "@/lib/forms-i18n";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { ArrowLeft } from "@/components/icons";
import { Spinner } from "./Busy";
import { useHubBack } from "./ModeHub";

export const inputCls =
  "mt-2 min-h-14 w-full rounded-lg border border-line-strong bg-surface px-4 py-3.5 text-base text-ink placeholder:text-muted focus:border-ink focus:shadow-[0_0_0_1px_#222] focus:outline-none aria-[invalid=true]:border-danger aria-[invalid=true]:shadow-[0_0_0_1px_#c13515]";

export function Field({
  id, label, lang, optional, error, hint, children, className,
}: {
  id: string; label: string; lang: Locale; optional?: boolean; error?: string; hint?: string;
  children: React.ReactNode; className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}{" "}
        {optional ? <span className="font-normal text-muted">({f("optional", lang)})</span> : <span className="text-danger" aria-hidden>*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-err`} className="mt-1.5 text-sm font-medium text-danger">{error}</p>}
    </div>
  );
}

/** Text input with a live mask (CNIC, mobile, date of birth). */
export function MaskedInput({
  id, name, mask, placeholder, error, inputMode = "numeric", autoComplete = "off", onValue,
}: {
  id: string; name: string; mask: (v: string) => string; placeholder: string; error?: string;
  inputMode?: "numeric" | "text"; autoComplete?: string; onValue?: (v: string) => void;
}) {
  const [v, setV] = useState("");
  return (
    <input
      id={id} name={name} value={v} dir="ltr" placeholder={placeholder} inputMode={inputMode} autoComplete={autoComplete}
      onChange={(e) => { const m = mask(e.target.value); setV(m); onValue?.(m); }}
      className={cn(inputCls, "text-start")} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined}
    />
  );
}

export function Text({ id, name, placeholder, error, type = "text", autoComplete = "off", dir }: {
  id: string; name: string; placeholder?: string; error?: string; type?: string; autoComplete?: string; dir?: "ltr";
}) {
  return (
    <input id={id} name={name} type={type} placeholder={placeholder} autoComplete={autoComplete} dir={dir}
      className={inputCls} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} />
  );
}

export function Select({ id, name, error, placeholder, options, lang, defaultValue = "" }: {
  id: string; name: string; error?: string; placeholder: string; lang: Locale; defaultValue?: string;
  options: readonly { value: string; label: { en: string; ur: string } }[];
}) {
  return (
    <select id={id} name={name} defaultValue={defaultValue} className={inputCls} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined}>
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label[lang]}</option>
      ))}
    </select>
  );
}

declare global {
  interface Window { turnstile?: { reset: () => void } }
}

/** Honeypot + Cloudflare Turnstile (only when a site key is configured). */
export function HumanCheck() {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  return (
    <>
      <div aria-hidden className="absolute -start-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {siteKey && (
        <>
          <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="lazyOnload" />
          <div className="cf-turnstile" data-sitekey={siteKey} />
        </>
      )}
    </>
  );
}

/** A Turnstile token works once, so ask for a fresh one after every submit. */
export function useTurnstileReset(pending: boolean) {
  const was = useRef(false);
  useEffect(() => {
    if (was.current && !pending) window.turnstile?.reset();
    was.current = pending;
  }, [pending]);
}

export function SubmitButton({ pending, label, pendingLabel }: { pending: boolean; label: string; pendingLabel: string }) {
  return (
    <button
      type="submit" disabled={pending} aria-busy={pending}
      className="inline-flex items-center justify-center gap-2 btn-press h-12 rounded-lg bg-green px-8 text-base font-medium text-white hover:bg-green-deep disabled:bg-green-disabled"
    >
      {pending && <Spinner />}
      {pending ? pendingLabel : label}
    </button>
  );
}

export const secondaryBtn =
  "inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-ink bg-white px-6 text-base font-medium text-ink hover:bg-wash disabled:opacity-50";

/** The three buttons under every form: submit/check, clear the fields, and go back to the start screen. */
export function FormActions({ lang, pending, label, pendingLabel, clearLabel, onClear }: {
  lang: Locale; pending: boolean; label: string; pendingLabel: string; clearLabel: string; onClear: () => void;
}) {
  const back = useHubBack();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <SubmitButton pending={pending} label={label} pendingLabel={pendingLabel} />
      <button type="button" onClick={onClear} disabled={pending} className={secondaryBtn}>{clearLabel}</button>
      <BackButton lang={lang} onClick={back} />
    </div>
  );
}

export function BackButton({ lang, onClick }: { lang: Locale; onClick?: () => void }) {
  const hubBack = useHubBack();
  return (
    <button type="button" onClick={onClick ?? hubBack} className={secondaryBtn}>
      <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />{f("back", lang)}
    </button>
  );
}

export function Notice({ kind, children }: { kind: "error" | "ok"; children: React.ReactNode }) {
  return (
    <p role={kind === "error" ? "alert" : "status"}
      className={cn("rounded-2xl px-4 py-3 font-medium", kind === "error" ? "bg-danger/10 text-danger" : "bg-ok-wash text-ok-deep")}>
      {children}
    </p>
  );
}

/** Shrinks a phone photo in the browser (max 720x960 JPEG) so uploads are fast on mobile data. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 720 / bmp.width, 960 / bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", 0.82));
}

export function PhotoField({
  lang, error, onBlob,
}: { lang: Locale; error?: string; onBlob: (b: Blob | null) => void }) {
  const [preview, setPreview] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  return (
    <Field id="photo" label={f("photo", lang)} lang={lang} error={error ?? (bad ? f("e_photo", lang) : undefined)} hint={f("photoHint", lang)} className="sm:col-span-2">
      <div className="mt-2 flex items-center gap-4">
        <div className="size-24 shrink-0 overflow-hidden rounded-2xl bg-wash ring-1 ring-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview && <img src={preview} alt="" className="size-full object-cover" />}
        </div>
        <input
          id="photo" type="file" accept="image/jpeg,image/png,image/webp"
          className="block w-full text-sm file:me-4 file:rounded-lg file:border file:border-ink file:bg-white file:px-5 file:py-2.5 file:font-medium file:text-ink"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            setBad(false);
            if (!file) { onBlob(null); setPreview(null); return; }
            try {
              const blob = await shrinkPhoto(file);
              onBlob(blob);
              setPreview(URL.createObjectURL(blob));
            } catch {
              onBlob(null); setPreview(null); setBad(true);
            }
          }}
        />
      </div>
    </Field>
  );
}

export type LabelKey = keyof typeof F;

/** "Already registered" / "Case already submitted" card, shown instead of the form. */
export function AlreadyCard({ lang, kind, name, refNo, phone, email, onTryOther }: {
  lang: Locale; kind: "member" | "help"; name: string; refNo: string; phone: string; email: string; onTryOther: () => void;
}) {
  const hubBack = useHubBack();
  const goto = () => { window.location.hash = kind === "member" ? "#verify" : "#track"; };
  return (
    <div role="status" className="rounded-2xl border border-line bg-wash p-8">
      <h3 className="text-2xl font-bold text-ink">{f(kind === "member" ? "dupMemberTitle" : "dupCaseTitle", lang)}</h3>
      <p className="mt-3 text-ink">{f("dear", lang)} <b>{name}</b>, {f(kind === "member" ? "dupMemberText" : "dupCaseText", lang)}</p>
      <p className="mt-2 text-muted"><span dir="ltr" className="font-semibold text-ink">{refNo}</span></p>
      {(phone || email) && (
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-muted" dir="ltr">
          {phone && <span>{phone}</span>}{email && <span>{email}</span>}
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={goto} className="btn-press inline-flex h-12 items-center rounded-lg bg-green px-6 font-medium text-white hover:bg-green-deep">{f(kind === "member" ? "dupVerify" : "dupTrack", lang)}</button>
        <button type="button" onClick={onTryOther} className={secondaryBtn}>{f("dupTry", lang)}</button>
        <button type="button" onClick={hubBack} className={secondaryBtn}>{f("back", lang)}</button>
      </div>
    </div>
  );
}
