"use client";

import { startTransition, useActionState, useState } from "react";
import { registerMemberAction, verifyMemberAction } from "@/app/[lang]/members/actions";
import { idle } from "@/lib/action-types";
import { formatCnic, formatDob, formatMobile } from "@/lib/format";
import { OPTIONS, f } from "@/lib/forms-i18n";
import type { Locale } from "@/lib/i18n";
import { LedgerStatement } from "./card/LedgerStatement";
import { MemberCardView } from "./card/MemberCardView";
import { MemberStatusCard } from "./card/MemberStatusCard";
import { useHubBack } from "./ModeHub";
import { liveCnicCheck, type Dup } from "@/app/[lang]/live-check";
import { AlreadyCard, BackButton, Field, FormActions, HumanCheck, MaskedInput, Notice, PhotoField, Select, Text, inputCls, secondaryBtn, useTurnstileReset } from "./form-kit";

export function RegisterForm({ lang }: { lang: Locale }) {
  const [round, setRound] = useState(0);
  return <RegisterInner key={round} lang={lang} again={() => setRound((n) => n + 1)} />;
}

function RegisterInner({ lang, again }: { lang: Locale; again: () => void }) {
  const [state, dispatch, pending] = useActionState(registerMemberAction, idle);
  const [photo, setPhoto] = useState<Blob | null>(null);
  useTurnstileReset(pending);
  const [live, setLive] = useState<Dup>(null);
  const e = state.errors ?? {};
  const d = state.data;
  const dup: Dup = live ?? (d?.duplicate ? { name: d.name ?? "", ref: d.ref ?? "", phone: d.phone ?? "", email: d.email ?? "" } : null);
  const checkCnic = (v: string) => {
    if (v.replace(/\D/g, "").length === 13) liveCnicCheck("member", v).then(setLive).catch(() => {});
    else setLive(null);
  };

  if (state.status === "ok" && state.message) {
    return (
      <div className="rounded-2xl bg-ok-wash p-8" role="status">
        <p className="text-sm font-medium uppercase tracking-wide text-ok-deep">{f("regNo", lang)}</p>
        <p className="mt-1 font-display text-3xl font-bold text-ink" dir="ltr">{state.data?.regNo}</p>
        <p className="mt-4 text-ink">{state.message}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={again} className="inline-flex h-12 items-center rounded-lg border border-ink bg-white px-6 font-medium text-ink hover:bg-wash">{f("another", lang)}</button>
          <BackButton lang={lang} />
        </div>
      </div>
    );
  }

  if (dup) return <AlreadyCard lang={lang} kind="member" name={dup.name} refNo={dup.ref} phone={dup.phone} email={dup.email} onTryOther={again} />;

  return (
    <form
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        if (photo) fd.set("photo", photo, "photo.jpg");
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
      <Field id="fullName" label={f("fullName", lang)} lang={lang} error={e.fullName}>
        <Text id="fullName" name="fullName" placeholder={f("asOnCnic", lang)} error={e.fullName} autoComplete="name" />
      </Field>
      <Field id="fatherName" label={f("father", lang)} lang={lang} error={e.fatherName}>
        <Text id="fatherName" name="fatherName" error={e.fatherName} />
      </Field>
      <Field id="gender" label={f("gender", lang)} lang={lang} error={e.gender}>
        <Select id="gender" name="gender" lang={lang} error={e.gender} placeholder={f("selectGender", lang)} options={OPTIONS.gender} />
      </Field>
      <Field id="profession" label={f("profession", lang)} lang={lang} error={e.profession}>
        <Text id="profession" name="profession" placeholder={f("professionEg", lang)} error={e.profession} />
      </Field>
      <Field id="mobile" label={f("mobile", lang)} lang={lang} error={e.mobile}>
        <MaskedInput id="mobile" name="mobile" mask={formatMobile} placeholder="0300-0000000" error={e.mobile} autoComplete="tel" />
      </Field>
      <Field id="email" label={f("email", lang)} lang={lang} optional error={e.email}>
        <Text id="email" name="email" type="email" dir="ltr" error={e.email} autoComplete="email" />
      </Field>
      <Field id="province" label={f("province", lang)} lang={lang} error={e.province}>
        <Select id="province" name="province" lang={lang} error={e.province} placeholder="—" options={OPTIONS.province} defaultValue="Punjab" />
      </Field>
      <Field id="membershipType" label={f("membershipType", lang)} lang={lang} error={e.membershipType}>
        <Select id="membershipType" name="membershipType" lang={lang} error={e.membershipType} placeholder={f("selectType", lang)} options={OPTIONS.membership} />
      </Field>
      <Field id="address" label={f("address", lang)} lang={lang} error={e.address} className="sm:col-span-2">
        <textarea id="address" name="address" rows={3} className={inputCls} aria-invalid={!!e.address} />
      </Field>
      <PhotoField lang={lang} error={e.photo} onBlob={setPhoto} />

      <div className="space-y-4 sm:col-span-2">
        <HumanCheck />
        {state.status === "error" && state.message && <Notice kind="error">{state.message}</Notice>}
        <FormActions lang={lang} pending={pending} label={f("submit", lang)} pendingLabel={f("submitting", lang)} clearLabel={f("clearForm", lang)} onClear={again} />
      </div>
    </form>
  );
}

export function VerifyForm({ lang }: { lang: Locale }) {
  const [round, setRound] = useState(0);
  return <VerifyInner key={round} lang={lang} clear={() => setRound((n) => n + 1)} />;
}

const VT = {
  card: { en: "Verify certificate", ur: "سرٹیفکیٹ کی تصدیق" },
  charity: { en: "Verify charity record", ur: "عطیات کا ریکارڈ دیکھیں" },
  again: { en: "Search again", ur: "دوبارہ تلاش کریں" },
  portal: { en: "Back to portal", ur: "پورٹل پر واپس" },
} as const;

/** Like the old portal: two buttons (certificate or charity record), the form stays on screen and the result shows below it. */
function VerifyInner({ lang, clear }: { lang: Locale; clear: () => void }) {
  const [state, dispatch, pending] = useActionState(verifyMemberAction, idle);
  const [view, setView] = useState<"card" | "ledger">("card");
  const hubBack = useHubBack();
  useTurnstileReset(pending);
  const e = state.errors ?? {};
  const m = !pending ? state.member : undefined;
  const submit = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const submitter = (ev.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    setView(submitter?.value === "ledger" ? "ledger" : "card");
    const fd = new FormData(ev.currentTarget);
    startTransition(() => dispatch(fd));
  };
  const primary = "inline-flex h-12 items-center justify-center gap-2 btn-press rounded-lg bg-green px-6 text-base font-medium text-white hover:bg-green-deep disabled:bg-green-disabled";

  const after = (
    <>
      <button type="button" onClick={clear} className={secondaryBtn}>{VT.again[lang]}</button>
      <button type="button" onClick={() => { clear(); hubBack(); }} className={secondaryBtn}>{VT.portal[lang]}</button>
    </>
  );

  return (
    <div>
      <form noValidate onSubmit={submit} className="space-y-4">
        <input type="hidden" name="lang" value={lang} />
        <Field id="vCnic" label={f("cnic", lang)} lang={lang} error={e.cnic}>
          <MaskedInput id="vCnic" name="cnic" mask={formatCnic} placeholder="00000-0000000-0" error={e.cnic} />
        </Field>
        <Field id="vDob" label={f("dob", lang)} lang={lang} error={e.dob}>
          <MaskedInput id="vDob" name="dob" mask={formatDob} placeholder="dd-mm-yyyy" error={e.dob} />
        </Field>
        <HumanCheck />
        {state.status === "error" && state.message && <Notice kind="error">{state.message}</Notice>}
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" name="view" value="card" disabled={pending} aria-busy={pending} className={primary}>{pending && view === "card" ? f("checking", lang) : VT.card[lang]}</button>
          <button type="submit" name="view" value="ledger" disabled={pending} aria-busy={pending} className={`${secondaryBtn} border-green text-green`}>{pending && view === "ledger" ? f("checking", lang) : VT.charity[lang]}</button>
          <button type="button" onClick={clear} disabled={pending} className={secondaryBtn}>{f("clear", lang)}</button>
          <BackButton lang={lang} onClick={hubBack} />
        </div>
      </form>

      {m && (
        <div className="mt-8 space-y-5">
          {view === "ledger" ? (
            <LedgerStatement
              lang={lang}
              status={m.status}
              info={{ name: m.name, regNo: m.regNo, cnic: m.cnic, membership: m.membership, status: m.status, validUpto: m.validUpto, org: m.org, donations: m.donations, signature: m.signature, stamp: m.stamp, photo: m.photo }}
            >{after}</LedgerStatement>
          ) : m.card ? (
            <MemberCardView lang={lang} card={m.card} regNo={m.regNo}>{after}</MemberCardView>
          ) : (
            <MemberStatusCard lang={lang} name={m.name} status={m.status} contact={{ phone: m.org.phone, email: m.org.email }}>{after}</MemberStatusCard>
          )}
        </div>
      )}
    </div>
  );
}
