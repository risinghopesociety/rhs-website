"use client";

import { useEffect, useState } from "react";
import { findMembers, type FoundMember } from "@/app/admin/(panel)/donations/actions";
import { Label, inputCls } from "./ui";

/** Search a member by name, CNIC, mobile or number and tap to select. A typed CNIC or number also works. */
export function MemberPicker() {
  const [term, setTerm] = useState("");
  const [found, setFound] = useState<FoundMember[] | null>(null);
  const [picked, setPicked] = useState<FoundMember | null>(null);

  useEffect(() => {
    setFound(null);
    if (picked || term.trim().length < 2) return;
    let live = true;
    const timer = setTimeout(() => { findMembers(term).then((r) => { if (live) setFound(r); }).catch(() => {}); }, 350);
    return () => { live = false; clearTimeout(timer); };
  }, [term, picked]);

  return (
    <div className="min-w-0">
      <Label htmlFor="member_search">Member (name, CNIC, mobile or number)</Label>
      <input type="hidden" name="who" value={picked ? picked.registration_no : term.trim()} />
      {picked ? (
        <div className="mt-1.5 flex items-center justify-between gap-3 rounded-lg bg-ok-wash px-3.5 py-2.5">
          <span className="min-w-0 break-words font-medium text-ok-deep">{picked.full_name} · {picked.registration_no}</span>
          <button type="button" onClick={() => { setPicked(null); setTerm(""); }} className="min-h-11 shrink-0 font-medium text-ink underline">Change</button>
        </div>
      ) : (
        <input id="member_search" value={term} onChange={(e) => setTerm(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} autoComplete="off" className={inputCls} />
      )}
      {found && (
        <ul className="mt-2 divide-y divide-line overflow-hidden rounded-lg border border-line">
          {found.length === 0 && <li className="px-3.5 py-3 text-sm text-muted">No member found.</li>}
          {found.map((m) => (
            <li key={m.registration_no}>
              <button type="button" onClick={() => setPicked(m)} className="block min-h-11 w-full px-3.5 py-2 text-start hover:bg-wash">
                <span className="block font-medium text-ink">{m.full_name}</span>
                <span className="block text-sm text-muted">{m.registration_no} · {m.cnic}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-1 text-sm text-muted">Leave empty for a donor who is not a member.</p>
    </div>
  );
}
