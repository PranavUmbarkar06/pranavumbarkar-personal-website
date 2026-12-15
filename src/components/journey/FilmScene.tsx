/*
  Art for the "film" journey theme (Clicks): a golden-hour photo walk.
  The road is a strip of film; polaroids hang on a string in the hills; every signpost is a polaroid
  of that checkpoint's photo. Original drawings.
*/
const INK = "#111";
export const FILM = { base: "#2a211d", strip: "#191311", hole: "#f6e7cf", amber: "#f0a040", rose: "#c86b8a", paper: "#fffaf0" };

/** Big low sun, centred at (cx, cy). */
export function FilmSun({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      <defs>
        <radialGradient id="gold-glow">
          <stop offset="0" stopColor="#fff2c4" stopOpacity={0.95} />
          <stop offset="0.4" stopColor="#ffc27a" stopOpacity={0.5} />
          <stop offset="1" stopColor="#ff9a6b" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r * 3} fill="url(#gold-glow)" />
      <circle cx={cx} cy={cy} r={r} fill="#fff0c2" />
    </g>
  );
}

const SWATCHES = ["#f2a65a", "#7fb6d9", "#9ccf7a", "#e67a8f", "#b99be0", "#f4d06f"];

/** A string of little polaroids pegged between posts, along y = base, `w` units wide. */
export function PolaroidLine({ w, base }: { w: number; base: number }) {
  const gap = 300;
  const posts: number[] = [];
  for (let x = 40; x < w + 300; x += gap) posts.push(x);
  return (
    <g>
      {posts.map((x, i) => {
        const top = base - 150;
        const sag = 34;
        const mid = x + gap / 2;
        const curve = `M${x} ${top} Q${mid} ${top + sag * 2} ${x + gap} ${top}`;
        // two polaroids per span, hung on the curve
        const hang = [0.33, 0.68].map((t) => {
          const px = x + gap * t;
          const py = (1 - t) * (1 - t) * top + 2 * (1 - t) * t * (top + sag * 2) + t * t * top;
          return { px, py, rot: ((i * 7 + t * 10) % 10) - 5, c: SWATCHES[(i * 2 + Math.round(t * 3)) % SWATCHES.length] };
        });
        return (
          <g key={i}>
            <path d={`M${x} ${base + 400} V${top - 8}`} stroke="#5a3b2c" strokeWidth={6} />
            <path d={curve} fill="none" stroke="#5a3b2c" strokeWidth={1.6} />
            {hang.map((p, k) => (
              <g key={k} transform={`translate(${p.px} ${p.py}) rotate(${p.rot})`}>
                <rect x={-15} y={2} width={30} height={34} fill={FILM.paper} stroke={INK} strokeWidth={1.6} />
                <rect x={-12} y={5} width={24} height={21} fill={p.c} />
                <path d="M-12 26 L-4 16 L2 22 L7 17 L12 26Z" fill="#000" opacity={0.18} />
                <rect x={-3} y={-4} width={6} height={10} rx={1} fill="#c99a62" stroke={INK} strokeWidth={1.2} />
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}

/** Tall grass tuft with a couple of wildflowers, foot at (x, y). */
export function Wildflowers({ x, y, s, k }: { x: number; y: number; s: number; k: number }) {
  const c = ["#fff3c4", "#ffb3c7", "#ffd166"][k % 3];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinecap="round">
      <path d="M0 0 Q-6 -22 -14 -38 M0 0 Q2 -26 4 -46 M0 0 Q8 -18 18 -30" fill="none" stroke="#3f6b2a" strokeWidth={3} />
      <circle cx={4} cy={-48} r={5} fill={c} stroke={INK} strokeWidth={1.6} />
      <circle cx={-14} cy={-40} r={4} fill={c} stroke={INK} strokeWidth={1.6} />
    </g>
  );
}

/** A camera on a tripod, foot at (x, y). */
export function Tripod({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinejoin="round" strokeLinecap="round">
      <path d="M0 -62 L-20 0 M0 -62 L20 0 M0 -62 L0 0" stroke={INK} strokeWidth={4} />
      <path d="M0 -62 L-20 0 M0 -62 L20 0" stroke="#8a8f96" strokeWidth={2} />
      <rect x={-20} y={-88} width={40} height={26} rx={5} fill="#2b2b2b" stroke={INK} strokeWidth={2.5} />
      <rect x={-12} y={-94} width={12} height={7} rx={2} fill="#2b2b2b" stroke={INK} strokeWidth={2} />
      <circle cx={4} cy={-75} r={9} fill="#3d5a80" stroke={INK} strokeWidth={2.5} />
      <circle cx={2} cy={-77} r={3} fill="#cfe3ff" />
      <circle cx={14} cy={-84} r={2.5} fill="#e3262b" />
    </g>
  );
}

/** Polaroid signboard showing the checkpoint's actual photo. */
export function PolaroidSign({ src, what, where, when, w, on }: { src?: string; what: string; where: string; when: string; w: number; on: boolean }) {
  const pad = 8, ph = 104, h = ph + 46;
  const sub = [where, when].filter(Boolean).join(" · ");
  return (
    <g transform={`rotate(${on ? -2 : 3} ${w / 2} ${h})`} className="polaroid-sign">
      <rect x={3} y={5} width={w} height={h} fill="#000" opacity={0.25} />
      <rect width={w} height={h} fill={FILM.paper} stroke={INK} strokeWidth={2.5} />
      <clipPath id={`pc-${what.replace(/\W/g, "")}`}>
        <rect x={pad} y={pad} width={w - pad * 2} height={ph - pad} />
      </clipPath>
      <rect x={pad} y={pad} width={w - pad * 2} height={ph - pad} fill="#e9d9c0" stroke={INK} strokeWidth={1.5} />
      {src && (
        <image href={src} x={pad} y={pad} width={w - pad * 2} height={ph - pad} preserveAspectRatio="xMidYMid slice"
          clipPath={`url(#pc-${what.replace(/\W/g, "")})`} opacity={on ? 1 : 0.55} />
      )}
      <text x={w / 2} y={ph + 20} textAnchor="middle" className="pol-what" {...squeeze(what, 13, w - 20)}>{what}</text>
      {sub && <text x={w / 2} y={ph + 38} textAnchor="middle" className="pol-sub" {...squeeze(sub, 20, w - 24)}>{sub}</text>}
      <rect x={w / 2 - 22} y={-9} width={44} height={16} fill="#f3d98b" opacity={0.85} transform={`rotate(-4 ${w / 2} 0)`} />
    </g>
  );
}

/** squeeze long handwriting so it stays on the polaroid */
function squeeze(text: string, max: number, width: number) {
  return text.length > max ? { textLength: width, lengthAdjust: "spacingAndGlyphs" as const } : {};
}
