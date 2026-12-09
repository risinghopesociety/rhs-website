import QRCode from "qrcode";
import { LogoPaths } from "@/components/Logo";
import { STATUS_STYLE, nameSize, oneLineSize, textWidth, wrapLines } from "@/lib/card-layout";
import type { CardData } from "@/lib/card-types";

export const CARD_W = 1011;
export const CARD_H = 638;
// Airbnb palette: white, ink #222, muted #6a6a6a, one Rausch accent. No serif, no navy/gold.
const SANS = "Inter, Helvetica Neue, Helvetica, Arial, Liberation Sans, sans-serif";
const SERIF = SANS;
const NAVY = "#222222", GOLD = "#ff385c", GREEN = "#ff385c", INK = "#222222", MUTED = "#6a6a6a";

function qrPath(text: string, box: number) {
  const q = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = q.modules.size;
  const cell = box / n;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.modules.get(r, c)) d += `M${(c * cell).toFixed(2)} ${(r * cell).toFixed(2)}h${(cell + 0.2).toFixed(2)}v${(cell + 0.2).toFixed(2)}h-${(cell + 0.2).toFixed(2)}z`;
  return d;
}

const Logo = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="#fff" stroke="#dddddd" strokeWidth="2" />
    <g transform={`translate(${cx - r * 0.86} ${cy - r * 0.86}) scale(${(r * 1.72) / 64})`}><LogoPaths /></g>
  </g>
);

const Label = ({ x, y, children, anchor }: { x: number; y: number; children: React.ReactNode; anchor?: "end" | "middle" }) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily={SANS} fontSize="15" fontWeight="700" fill={MUTED} letterSpacing="1.8">{children}</text>
);

function Silhouette() {
  return (
    <g fill="#c1c1c1">
      <circle cx="164" cy="262" r="48" />
      <path d="M72 420c0-58 42-92 92-92s92 34 92 92z" />
    </g>
  );
}

export function MemberCardSvg({ data, side }: { data: CardData; side: "front" | "back" }) {
  const st = STATUS_STYLE[data.status] ?? STATUS_STYLE.Underprocess;
  const dash = (v: string) => (v && v.trim() ? v : "—");
  // Bold capitals with tracking are wider than the average glyph, so measure them properly and centre the text in the pill.
  const labelW = st.label.length * (17 * 0.69 + 1.6);
  const chipW = 38 + labelW + 20;
  const typeLabel = data.membershipType || "General Member";
  const typeW = typeLabel.length * (19 * 0.58 + 0.3);
  const typeChipW = 36 + typeW + 20;

  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${CARD_W} ${CARD_H}`} width={CARD_W} height={CARD_H} role="img" aria-label={`${side === "front" ? "Front" : "Back"} of the membership card of ${data.fullName}`}>
      <defs>
        <clipPath id={`clip-${side}`}><rect width={CARD_W} height={CARD_H} rx="30" /></clipPath>
        <clipPath id={`photo-${side}`}><rect x="48" y="150" width="232" height="290" rx="14" /></clipPath>
      </defs>
      <g clipPath={`url(#clip-${side})`}>
        <rect width={CARD_W} height={CARD_H} fill="#ffffff" />
        {/* Watermark: the Rising Hope Society emblem, large and faint, behind all text */}
        <g opacity="0.13" transform={side === "front" ? "translate(585 135) scale(6.3)" : "translate(300 118) scale(6.6)"}>
          <LogoPaths />
        </g>

        {side === "front" ? (
          <>
            <rect width={CARD_W} height="112" fill="#ffffff" />
            <rect y="112" width={CARD_W} height="4" fill={GOLD} />
            <Logo cx={78} cy={56} r={40} />
            <text x="134" y="54" fontFamily={SERIF} fontSize="34" fontWeight="800" fill={INK} letterSpacing="-0.5">{data.orgName}</text>
            <text x="134" y="84" fontFamily={SANS} fontSize="18" fill={MUTED}>{data.orgTagline}</text>
            <text x="965" y="44" textAnchor="end" fontFamily={SANS} fontSize="17" fontWeight="800" fill={GOLD} letterSpacing="3">MEMBERSHIP CARD</text>
            <g transform={`translate(${965 - chipW} 58)`}>
              <rect width={chipW} height="34" rx="17" fill={st.bg} stroke={st.bd} strokeWidth="2" />
              <circle cx="22" cy="17" r="6" fill={st.dot} />
              <text x={38 + labelW / 2 + 0.8} y="23" textAnchor="middle" fontFamily={SANS} fontSize="17" fontWeight="800" fill={st.tx} letterSpacing="1.6">{st.label}</text>
            </g>

            <rect x="44" y="146" width="240" height="298" rx="14" fill="#fff" stroke="#dddddd" strokeWidth="2" />
            {data.photo ? <image href={data.photo} x="48" y="150" width="232" height="290" preserveAspectRatio="xMidYMid slice" clipPath={`url(#photo-${side})`} /> : <g clipPath={`url(#photo-${side})`}><rect x="48" y="150" width="232" height="290" fill="#f2f2f2" /><Silhouette /></g>}

            <text x="316" y="200" fontFamily={SERIF} fontSize={nameSize(data.fullName)} fontWeight="800" fill={INK} letterSpacing="-0.6">{dash(data.fullName)}</text>
            <text x="316" y="240" fontFamily={SANS} fontSize="24" fontWeight="700" fill={GREEN}>{data.designation || "General Member"}</text>
            <g transform="translate(316 260)">
              <rect width={typeChipW} height="36" rx="18" fill="#fff1f3" />
              <circle cx="22" cy="18" r="5" fill={GOLD} />
              <text x={36 + typeW / 2} y="25" textAnchor="middle" fontFamily={SANS} fontSize="19" fontWeight="700" fill="#e00b41">{typeLabel}</text>
            </g>

            <Label x={316} y={346}>REG NO</Label>
            <text x="316" y="378" fontFamily={SANS} fontSize="28" fontWeight="800" fill={INK}>{dash(data.regNo)}</text>
            <Label x={650} y={346}>VALID UPTO</Label>
            <text x="650" y="378" fontFamily={SANS} fontSize="28" fontWeight="800" fill={INK}>{dash(data.validUpto)}</text>
            <Label x={316} y={420}>GENDER</Label>
            <text x="316" y="452" fontFamily={SANS} fontSize="28" fontWeight="800" fill={INK}>{dash(data.gender)}</text>
            <Label x={650} y={420}>MOBILE</Label>
            <text x="650" y="452" fontFamily={SANS} fontSize="28" fontWeight="800" fill={INK}>{dash(data.mobile)}</text>

            {data.remarks.trim() && (
              <g>
                <Label x={48} y={490}>REMARKS</Label>
                {wrapLines(data.remarks, 21, 560, 2).map((l, i) => <text key={i} x="48" y={518 + i * 26} fontFamily={SANS} fontSize="21" fill={INK}>{l}</text>)}
              </g>
            )}

            <g>
              {data.signature && <image href={data.signature} x="740" y="484" width="220" height="62" preserveAspectRatio="xMidYMax meet" />}
              <line x1="740" y1="552" x2="960" y2="552" stroke="#929292" strokeWidth="1.5" />
              <text x="850" y="574" textAnchor="middle" fontFamily={SANS} fontSize="13" fontWeight="700" fill={MUTED} letterSpacing="1.6">AUTHORIZED SIGNATURE</text>
              {data.stamp && <image href={data.stamp} x="672" y="466" width="112" height="112" opacity="0.88" transform="rotate(-10 728 522)" />}
            </g>

            <line x1="48" y1="588" x2="963" y2="588" stroke="#ebebeb" strokeWidth="1.5" />
            <text x="48" y="616" fontFamily={SANS} fontSize="16" fill={MUTED}>Scan the QR code on the back or visit <tspan fontWeight="700" fill={INK}>{data.verifyUrl.replace(/^https?:\/\//, "").replace(/#.*$/, "")}</tspan></text>
          </>
        ) : (
          <>
            <rect width={CARD_W} height="92" fill="#ffffff" />
            <rect y="92" width={CARD_W} height="4" fill={GOLD} />
            <Logo cx={64} cy={46} r={32} />
            <text x="112" y="46" fontFamily={SERIF} fontSize="29" fontWeight="800" fill={INK} letterSpacing="-0.4">{data.orgName}</text>
            <text x="112" y="72" fontFamily={SANS} fontSize="14" fontWeight="800" fill={GOLD} letterSpacing="3">MEMBER IDENTITY CARD</text>

            <Label x={48} y={142}>ADDRESS</Label>
            {wrapLines(dash(data.address), 24, 560, 3).map((l, i) => <text key={i} x="48" y={174 + i * 30} fontFamily={SANS} fontSize="24" fontWeight="600" fill={INK}>{l}</text>)}
            <Label x={48} y={290}>PROFESSION</Label>
            <text x="48" y="322" fontFamily={SANS} fontSize={oneLineSize(data.profession)} fontWeight="600" fill={INK}>{dash(data.profession)}</text>
            <Label x={48} y={366}>EMAIL</Label>
            <text x="48" y="398" fontFamily={SANS} fontSize={oneLineSize(data.email)} fontWeight="600" fill={INK}>{dash(data.email)}</text>

            {wrapLines(`Terms of use. This card remains the property of ${data.orgName} and must be shown on request. It is non-transferable. Validity can be confirmed online by scanning the QR code.`, 15, 590, 4).map((l, i) => (
              <text key={i} x="48" y={452 + i * 22} fontFamily={SANS} fontSize="15" fill={MUTED}>{l}</text>
            ))}

            <rect x="684" y="118" width="280" height="282" rx="14" fill="#fff" stroke="#dddddd" strokeWidth="2" />
            <g transform="translate(724 136)"><rect x="-8" y="-8" width="216" height="216" fill="#fff" /><path d={qrPath(data.verifyUrl, 200)} fill={INK} /></g>
            <text x="824" y="372" textAnchor="middle" fontFamily={SANS} fontSize="17" fontWeight="800" fill={INK} letterSpacing="1.6">SCAN TO VERIFY</text>
            <text x="824" y="392" textAnchor="middle" fontFamily={SANS} fontSize="13" fill={MUTED}>this membership online</text>

            <Label x={684} y={438}>ISSUED</Label>
            <text x="684" y="466" fontFamily={SANS} fontSize="22" fontWeight="700" fill={INK}>{data.issuedOn}</text>
            {data.signature && <image href={data.signature} x="744" y="478" width="220" height="52" preserveAspectRatio="xMidYMax meet" />}
            <line x1="744" y1="534" x2="964" y2="534" stroke="#929292" strokeWidth="1.5" />
            <text x="854" y="554" textAnchor="middle" fontFamily={SANS} fontSize="13" fontWeight="700" fill={MUTED} letterSpacing="1.6">AUTHORIZED SIGNATORY</text>
            {data.stamp && <image href={data.stamp} x="676" y="476" width="100" height="100" opacity="0.88" transform="rotate(-10 726 526)" />}

            <line x1="48" y1="580" x2="963" y2="580" stroke="#ebebeb" strokeWidth="1.5" />
            <text x="48" y="606" fontFamily={SANS} fontSize="14" fill={MUTED}>If found, please return to {data.orgName}, {data.orgTagline}</text>
            <text x="963" y="606" textAnchor="end" fontFamily={SANS} fontSize="14" fontWeight="700" fill={INK}>{[data.orgPhone, data.orgEmail].filter(Boolean).join("  ·  ")}</text>
          </>
        )}
      </g>
      <rect x="1" y="1" width={CARD_W - 2} height={CARD_H - 2} rx="29" fill="none" stroke="#dddddd" strokeWidth="2" />
    </svg>
  );
}
