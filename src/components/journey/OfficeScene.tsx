/*
  Art for the "office" journey theme (Internships): a bright morning commute through a business park.
  Original drawings: glass towers, lollipop trees, lamp posts and green highway signs.
*/
import type { skyline } from "./terrain";

const INK = "#111";
export const OFFICE = { sign: "#0f7a43", signHi: "#14954f", glass: "#5b8fc7", lane: "#ffd23f", asphalt: "#3f444c", verge: "#7cc44f" };

type Buildings = ReturnType<typeof skyline>;

/** <defs> the office layers share: glass window grids and the morning sun glow. */
export function OfficeDefs() {
  return (
    <defs>
      <pattern id="win-glass-far" width={12} height={14} patternUnits="userSpaceOnUse">
        <rect x={2} y={3} width={8} height={8} fill="#e8f4ff" opacity={0.5} />
      </pattern>
      <pattern id="win-glass" width={18} height={16} patternUnits="userSpaceOnUse">
        <rect x={2} y={3} width={14} height={10} fill="#bfe3ff" opacity={0.75} />
        <path d="M4 12 L10 4" stroke="#fff" strokeWidth={1.6} opacity={0.55} />
      </pattern>
      <radialGradient id="am-sun">
        <stop offset="0" stopColor="#fffbe0" />
        <stop offset="0.45" stopColor="#fff1b0" stopOpacity={0.85} />
        <stop offset="1" stopColor="#fff1b0" stopOpacity={0} />
      </radialGradient>
    </defs>
  );
}

/** Soft morning sun with a couple of puffy clouds, centred at (cx, cy). */
export function OfficeSky({ cx, cy, r, w }: { cx: number; cy: number; r: number; w: number }) {
  const clouds: [number, number, number][] = [[0.12, 0.16, 1], [0.42, 0.08, 0.8], [0.78, 0.2, 1.15]];
  return (
    <g>
      <circle cx={cx} cy={cy} r={r * 2.4} fill="url(#am-sun)" />
      <circle cx={cx} cy={cy} r={r} fill="#fff6c8" stroke="#ffe27a" strokeWidth={3} />
      {clouds.map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x * w} ${y * 400}) scale(${s})`} fill="#fff" stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
          <path d="M-46 14 Q-50 -4 -30 -6 Q-26 -26 -4 -22 Q8 -36 26 -22 Q48 -24 46 -2 Q58 4 50 14 Z" />
        </g>
      ))}
    </g>
  );
}

/** Glass office towers standing on y = base. */
export function Towers({ buildings, base, fills, windows, stroke = 2.5, far = false }: {
  buildings: Buildings; base: number; fills: string[]; windows: string; stroke?: number; far?: boolean;
}) {
  return (
    <g strokeLinejoin="round">
      {buildings.map((b, i) => {
        const top = base - b.h, x0 = b.x, x1 = b.x + b.w;
        // roofs: flat, flat with a rooftop box, slanted glass top, or a crown band
        let roof = `H${x1}`;
        if (b.kind === 1) roof = `H${x0 + b.w * 0.3} V${top - 12} H${x0 + b.w * 0.62} V${top} H${x1}`;
        if (b.kind === 2) roof = `L${x1} ${top + Math.min(26, b.w * 0.35)}`;
        const d = `M${x0} ${base + 400} V${top} ${roof} V${base + 400} Z`;
        return (
          <g key={i}>
            <path d={d} fill={fills[b.c % fills.length]} stroke={INK} strokeWidth={stroke} />
            <rect x={x0 + 4} y={top + (b.kind === 2 ? 30 : 10)} width={Math.max(0, b.w - 8)} height={b.h + 400} fill={`url(#${windows})`} />
            {!far && b.kind === 3 && <rect x={x0 + 2} y={top + 2} width={b.w - 4} height={7} fill="#e9eef3" stroke={INK} strokeWidth={1.5} />}
            {!far && i % 4 === 0 && (
              // a little rooftop flag pole
              <path d={`M${x0 + b.w - 10} ${top} V${top - 26} l10 4 l-10 4`} fill="#e3262b" stroke={INK} strokeWidth={1.8} />
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Round "lollipop" tree, foot at (x, y). `dark` = background silhouette. */
export function OfficeTree({ x, y, s, dark }: { x: number; y: number; s: number; dark?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-4} y={-34} width={8} height={36} fill={dark ?? "#7a5230"} stroke={dark ? "none" : INK} strokeWidth={2.2} />
      <circle cx={0} cy={-58} r={30} fill={dark ?? "#4fae3c"} stroke={dark ? "none" : INK} strokeWidth={2.5} />
      {!dark && <circle cx={-9} cy={-68} r={9} fill="#7ed05f" opacity={0.8} />}
    </g>
  );
}

/** Plain grey lamp post, foot at (x, y). */
export function LampPost({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinecap="round">
      <path d="M0 0 V-104 H18" fill="none" stroke={INK} strokeWidth={7} />
      <path d="M0 0 V-104 H18" fill="none" stroke="#9aa5b1" strokeWidth={3.5} />
      <rect x={12} y={-108} width={20} height={7} rx={2} fill="#dfe6ee" stroke={INK} strokeWidth={2} />
      <rect x={-5} y={-4} width={10} height={6} fill="#6b7480" stroke={INK} strokeWidth={2} />
    </g>
  );
}

/** Background trees placed in some of the tower gaps. */
export function backTrees(buildings: Buildings, base: number, every = 3) {
  return buildings
    .filter((_, i) => i % every === 1)
    .map((b, i) => ({ x: b.x + b.w + 6, y: base + 2, s: 0.65 + ((i * 37) % 10) / 30 }));
}

/** Green highway sign (the signpost board for this theme). */
export function HighwaySign({ what, when, where, w, h, on, fit }: {
  what: string; when: string; where: string; w: number; h: number; on: boolean;
  fit: (t: string, max: number, width: number) => object;
}) {
  return (
    <g>
      <rect x={w - 58} y={-20} width={50} height={24} rx={4} fill={OFFICE.lane} stroke={INK} strokeWidth={2.5} />
      <text x={w - 33} y={-3} textAnchor="middle" className="hw-exit">EXIT</text>
      <rect width={w} height={h} rx={9} fill={on ? OFFICE.signHi : OFFICE.sign} stroke={INK} strokeWidth={3} />
      <rect x={5} y={5} width={w - 10} height={h - 10} rx={6} fill="none" stroke="#fff" strokeWidth={2.5} />
      <text x={w / 2} y={28} textAnchor="middle" className="hw-what" {...fit(what, 15, w - 28)}>{what}</text>
      <path d={`M16 ${h / 2 - 4} H${w - 16}`} stroke="#fff" strokeWidth={1.2} opacity={0.5} />
      <text x={16} y={55} className="hw-text" {...fit(when, 18, w - 32)}>{when}</text>
      <g transform={`translate(16 ${h - 22})`}>
        <path d="M0 6 H14 M9 1 L14 6 L9 11" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
        <text x={22} y={11} className="hw-text" {...fit(where, 15, w - 60)}>{where}</text>
      </g>
    </g>
  );
}
