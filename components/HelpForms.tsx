"use client";

import { startTransition, useActionState, useState } from "react";
import { helpStatusAction, submitHelpAction } from "@/app/[lang]/help/actions";
import { idle } from "@/lib/action-types";
import { formatCnic, formatDob, formatMobile } from "@/lib/format";
import { OPTIONS, f } from "@/lib/forms-i18n";
import type { Locale } from "@/lib/i18n";
import { liveCnicCheck, type Dup } from "@/app/[lang]/live-check";
import { CaseStatus } from "./CaseStatus";
import { useHubBack } from "./ModeHub";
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
  const hubBack = useHubBack();
  // Like the old site: the result takes the place of the form, with "Search again" and "Back" under it.
  const result = !pending && (!!state.cases?.length || !!state.notFound);
  const secondary = "inline-flex min-h-12 items-center justify-center rounded-lg border border-ink bg-white px-6 font-medium text-ink hover:bg-wash";

  return (
    <div>
      <form
        noValidate
        onSubmit={(ev) => {
          ev.preventDefault();
          const fd = new FormData(ev.currentTarget);
          startTransition(() => dispatch(fd));
        }}
        className={result ? "hidden" : "space-y-4"}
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

      <div aria-live="polite" className="space-y-5">
        {result && state.cases?.map((c) => <CaseStatus key={c.crn} c={c} lang={lang} contact={state.contact} />)}
        {result && state.notFound && (
          <div className="rounded-2xl border border-danger/30 bg-danger/10 px-5 py-8 text-center">
            <p className="text-xl font-bold text-danger">{lang === "ur" ? "کوئی درخواست نہیں ملی" : "No request found"}</p>
            <p className="mt-2 text-ink">{state.message}</p>
          </div>
        )}
        {result && (
          <div className="grid gap-3 sm:flex sm:justify-center">
            <button type="button" onClick={clear} className="btn-press inline-flex min-h-12 items-center justify-center rounded-lg bg-green px-6 font-medium text-white hover:bg-green-deep">{lang === "ur" ? "دوبارہ تلاش کریں" : "Search again"}</button>
            <button type="button" onClick={() => { clear(); hubBack(); }} className={secondary}>{f("back", lang)}</button>
          </div>
        )}
      </div>
    </div>
  );
}
