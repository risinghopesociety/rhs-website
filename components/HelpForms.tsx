"use client";

import { startTransition, useActionState, useState } from "react";
import { helpStatusAction, submitHelpAction } from "@/app/[lang]/help/actions";
import { idle } from "@/lib/action-types";
import { formatCnic, formatDob, formatMobile } from "@/lib/format";
import { OPTIONS, f, statusLabel } from "@/lib/forms-i18n";
import type { Locale } from "@/lib/i18n";
import { liveCnicCheck, type Dup } from "@/app/[lang]/live-check";
import { AlreadyCard, BackButton, Field, FormActions, HumanCheck, MaskedInput, Notice, Select, Text, inputCls, useTurnstileReset } from "./form-kit";

export function HelpForm({ lang }: { lang: Locale }) {
  const [round, setRound] = useState(0);
  return <HelpInner key={round} lang={lang} again={() => setRound((n) => n + 1)} />;
}

function HelpInner({ lang, again }: { lang: Locale; again: () => void }) {
  const [state, dispatch, pending] = useActionState(submitHelpAction, idle);
  useTurnstileReset(pending);
  const [live, setLive] = useState<Dup>(null);
  const e = state.errors ?? {};
  const d = state.data;
  const dup: Dup = live ?? (d?.duplicate ? { name: d.name ?? "", ref: d.ref ?? "", phone: d.phone ?? "", email: d.email ?? "" } : null);
  const checkCnic = (v: string) => {
    if (v.replace(/\D/g, "").length === 13) liveCnicCheck("help", v).then(setLive).catch(() => {});
    else setLive(null);
  };

  if (state.status === "ok" && state.message) {
    return (
      <div className="rounded-2xl bg-ok-wash p-8" role="status">
        <p className="text-sm font-medium uppercase tracking-wide text-ok-deep">{f("crn", lang)}</p>
        <p className="mt-1 font-display text-3xl font-bold text-ink" dir="ltr">{state.data?.crn}</p>
        <p className="mt-4 text-ink">{state.message}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={again} className="inline-flex h-12 items-center rounded-lg border border-ink bg-white px-6 font-medium text-ink hover:bg-wash">{f("another", lang)}</button>
          <BackButton lang={lang} />
        </div>
      </div>
    );
  }

  if (dup) return <AlreadyCard lang={lang} kind="help" name={dup.name} refNo={dup.ref} phone={dup.phone} email={dup.email} onTryOther={again} />;

  return (
    <form
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        startTransition(() => dispatch(fd));
      }}
      className="grid gap-5 sm:grid-cols-2"
    >
      <input type="hidden" name="lang" value={lang} />
      <Field id="cnic" label={f("cnic", lang)} lang={lang} error={e.cnic}>
        <MaskedInput id="cnic" name="cnic" mask={formatCnic} placeholder="00000-0000000-0" error={e.cnic} onValue={checkCnic} />
      </Field>
      <Field id="dob" label={f("dob", lang)} lang={lang} error={e.dob}>
        <MaskedInput id="dob" name="dob" mask={formatDob} placeholder="dd-mm-yyyy" error={e.dob} />
      </Field>
      <Field id="name" label={f("fullName", lang)} lang={lang} error={e.name}>
        <Text id="name" name="name" placeholder={f("asOnCnic", lang)} error={e.name} autoComplete="name" />
      </Field>
      <Field id="fatherName" label={f("father", lang)} lang={lang} error={e.fatherName}>
        <Text id="fatherName" name="fatherName" error={e.fatherName} />
      </Field>
      <Field id="gender" label={f("gender", lang)} lang={lang} error={e.gender}>
        <Select id="gender" name="gender" lang={lang} error={e.gender} placeholder={f("selectGender", lang)} options={OPTIONS.helpGender} />
      </Field>
      <Field id="mobile" label={f("mobile", lang)} lang={lang} error={e.mobile}>
        <MaskedInput id="mobile" name="mobile" mask={formatMobile} placeholder="0300-0000000" error={e.mobile} autoComplete="tel" />
      </Field>
      <Field id="email" label={f("email", lang)} lang={lang} optional error={e.email}>
        <Text id="email" name="email" type="email" dir="ltr" error={e.email} autoComplete="email" />
      </Field>
      <Field id="helpType" label={f("helpType", lang)} lang={lang} error={e.helpType}>
        <Select id="helpType" name="helpType" lang={lang} error={e.helpType} placeholder={f("selectType", lang)} options={OPTIONS.help} />
      </Field>
      <Field id="amountRequired" label={f("amount", lang)} lang={lang} error={e.amountRequired}>
        <input id="amountRequired" name="amountRequired" inputMode="numeric" dir="ltr" autoComplete="off"
          className={`${inputCls} text-start`}
          aria-invalid={!!e.amountRequired}
          onChange={(ev) => { ev.currentTarget.value = ev.currentTarget.value.replace(/[^\d]/g, ""); }} />
      </Field>
      <Field id="address" label={f("address", lang)} lang={lang} error={e.address} className="sm:col-span-2">
        <textarea id="address" name="address" rows={3} className={inputCls} aria-invalid={!!e.address} />
      </Field>
      <div className="space-y-4 sm:col-span-2">
        <HumanCheck />
        {state.status === "error" && state.message && <Notice kind="error">{state.message}</Notice>}
        <FormActions lang={lang} pending={pending} label={f("submit", lang)} pendingLabel={f("submitting", lang)} clearLabel={f("clearForm", lang)} onClear={again} />
      </div>
    </form>
  );
}

export function HelpStatusForm({ lang }: { lang: Locale }) {
  const [round, setRound] = useState(0);
  return <StatusInner key={round} lang={lang} clear={() => setRound((n) => n + 1)} />;
}

function StatusInner({ lang, clear }: { lang: Locale; clear: () => void }) {
  const [state, dispatch, pending] = useActionState(helpStatusAction, idle);
  useTurnstileReset(pending);
  const e = state.errors ?? {};
  const rs = f("rs", lang);
  const label = (v: string) => OPTIONS.help.find((o) => o.value === v)?.label[lang] ?? v;

  const row = (k: Parameters<typeof f>[0], v: React.ReactNode) => (
    <div className="flex items-baseline justify-between gap-4 border-t border-line py-2.5 first:border-t-0">
      <dt className="text-muted">{f(k, lang)}</dt>
      <dd className="text-end font-medium text-ink">{v}</dd>
    </div>
  );

  return (
    <div>
      <form
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          const fd = new FormData(ev.currentTarget);
          startTransition(() => dispatch(fd));
        }}
        className="space-y-4"
      >
        <input type="hidden" name="lang" value={lang} />
        <Field id="sCnic" label={f("cnic", lang)} lang={lang} error={e.cnic}>
          <MaskedInput id="sCnic" name="cnic" mask={formatCnic} placeholder="00000-0000000-0" error={e.cnic} />
        </Field>
        <Field id="sDob" label={f("dob", lang)} lang={lang} error={e.dob}>
          <MaskedInput id="sDob" name="dob" mask={formatDob} placeholder="dd-mm-yyyy" error={e.dob} />
        </Field>
        <HumanCheck />
        {state.status === "error" && state.message && <Notice kind="error">{state.message}</Notice>}
        <FormActions lang={lang} pending={pending} label={f("check", lang)} pendingLabel={f("checking", lang)} clearLabel={f("clear", lang)} onClear={clear} />
      </form>

      <div aria-live="polite" className="mt-8 space-y-5">
        {state.cases?.map((c) => (
          <dl key={c.crn} className="rounded-2xl border border-line bg-surface card-flat p-6">
            {row("crn", <span dir="ltr">{c.crn}</span>)}
            {row("caseHelp", label(c.helpType))}
            {row("requested", `${rs} ${c.amountRequired.toLocaleString("en-PK")}`)}
            {c.amountApproved !== null && row("approved", `${rs} ${c.amountApproved.toLocaleString("en-PK")}`)}
            {row("status", statusLabel(c.status, lang))}
            {c.decision && row("decision", statusLabel(c.decision, lang))}
            {c.assignedTo && row("assigned", c.assignedTo)}
            {c.assignedContact && row("contact", <span dir="ltr">{c.assignedContact}</span>)}
            {c.decisionNote && row("note", c.decisionNote)}
          </dl>
        ))}
      </div>
    </div>
  );
}
