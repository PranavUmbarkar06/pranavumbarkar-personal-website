"use client";

import { useEffect, useRef } from "react";
import { birthSky } from "@/content/site";
import { galactic, planets, skyAt, type Dir } from "@/lib/sky";

/*
  The real night sky over `birthSky` (site.ts), as a page background.
  You are looking at the horizon in the `facing` direction, with the zenith near the top of the screen.
  Two canvases: `base` holds everything that never moves and is painted once per resize; `fx` holds the
  twinkle, the constellation under the pointer and the shooting stars.
*/

/** How close (px) the pointer has to be to a constellation's lines to light it up. */
const REACH = 60;
/** Fraction of the screen height where the horizon sits, just behind the hills. */
const HORIZON = 0.84;
/** A finger has no hover, so a tapped constellation stays lit this long (ms). */
const TOUCH_LINGER = 1200;

type Point = { x: number; y: number };
/** label = where the name is written: by the pointer, so the menu never hides it */
type Figure = { name: string; lines: Point[][]; label: Point; glow: number };
type Twinkler = Point & { r: number; color: string; speed: number; phase: number };
type Meteor = Point & { dx: number; dy: number; length: number; born: number; life: number };

/** Star colour from its B-V index: blue-white through to orange. */
function starColor(bv: number) {
  if (bv < 0) return "#b9d0ff";
  if (bv < 0.3) return "#dbe7ff";
  if (bv < 0.7) return "#fffaf0";
  if (bv < 1.2) return "#ffe6bd";
  return "#ffc794";
}

const starRadius = (mag: number) => Math.max(0.45, 2.7 * Math.pow(0.76, mag));

function segmentDistance(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

function glowDot(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const halo = g.createRadialGradient(x, y, 0, x, y, r * 4.5);
  halo.addColorStop(0, color);
  halo.addColorStop(1, "transparent");
  const alpha = g.globalAlpha;
  g.globalAlpha = alpha * 0.32;
  g.fillStyle = halo;
  g.fillRect(x - r * 4.5, y - r * 4.5, r * 9, r * 9);
  g.globalAlpha = alpha;
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

export default function NightSky() {
  const baseRef = useRef<HTMLCanvasElement>(null);
  const fxRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const base = baseRef.current!;
    const fx = fxRef.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stop = () => {};
    let gone = false;

    // the catalogue is loaded on its own so it never holds up the menu
    import("@/content/sky/stars.json").then(({ default: catalogue }) => {
      if (!gone) stop = run(catalogue as unknown as Catalogue, base, fx, calm);
    });
    return () => {
      gone = true;
      stop();
    };
  }, []);

  return (
    <>
      <canvas ref={baseRef} className="night-sky" />
      <canvas ref={fxRef} className="night-sky" />
    </>
  );
}

interface Catalogue {
  /** ra, dec, magnitude, B-V; brightest first */
  stars: [number, number, number, number][];
  constellations: { name: string; lines: [number, number][][] }[];
}

function run(catalogue: Catalogue, base: HTMLCanvasElement, fx: HTMLCanvasElement, calm: MediaQueryList) {
  const when = new Date(birthSky.when);
  const look = skyAt(when, birthSky.lat, birthSky.lon);
  const facing = (birthSky.facing * Math.PI) / 180;
  const g = fx.getContext("2d")!;
  const font = getComputedStyle(document.body).fontFamily;

  let w = 0;
  let h = 0;
  let figures: Figure[] = [];
  let twinklers: Twinkler[] = [];
  let meteors: Meteor[] = [];
  let pointer: Point | null = null;
  let lingerTimer = 0;
  let nextMeteor = performance.now() + 1500;
  let last = performance.now();
  let scale = 1; // bigger screens get slightly bigger stars
  let frame = 0;

  /** Stereographic projection centred on the horizon; null for what is behind you. */
  const project = ([e, n, u]: Dir): Point | null => {
    const ahead = e * Math.sin(facing) + n * Math.cos(facing);
    if (ahead < -0.75) return null;
    const right = e * Math.cos(facing) - n * Math.sin(facing);
    const k = Math.max(h * 0.82, w * 0.5) / (1 + ahead);
    return { x: w / 2 + right * k, y: h * HORIZON - u * k };
  };
  const onScreen = (p: Point | null, pad = 0): p is Point =>
    !!p && p.x > -pad && p.x < w + pad && p.y > -pad && p.y < h * HORIZON + pad;

  function paintBase() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    scale = Math.min(1.6, Math.max(1, h / 800));
    for (const c of [base, fx]) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const b = base.getContext("2d")!;
    b.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Milky Way: soft overlapping puffs along the galactic plane, brightest towards the galaxy's centre
    b.globalCompositeOperation = "lighter";
    for (let l = 0; l < 360; l += 3) {
      const wobble = Math.sin(l * 0.21) * 3 + Math.sin(l * 0.53) * 2;
      const p = project(look(...galactic(l, wobble)));
      const r = Math.max(w, h) * (0.075 + 0.025 * Math.sin(l * 0.37));
      if (!onScreen(p, r)) continue;
      const a = 0.028 + 0.02 * Math.cos((l * Math.PI) / 180) + 0.008 * Math.sin(l * 0.9);
      const puff = b.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      puff.addColorStop(0, `rgba(170, 185, 235, ${a})`);
      puff.addColorStop(1, "rgba(120, 130, 210, 0)");
      b.fillStyle = puff;
      b.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    }
    b.globalCompositeOperation = "source-over";

    twinklers = [];
    catalogue.stars.forEach(([ra, dec, mag, bv], i) => {
      const p = project(look(ra, dec));
      if (!onScreen(p, 4)) return;
      const r = starRadius(mag) * scale;
      const color = starColor(bv);
      if (mag < 2.6) {
        twinklers.push({ ...p, r, color, speed: 1.4 + (i % 7) * 0.35, phase: i * 2.4 });
        return;
      }
      b.globalAlpha = Math.min(1, Math.max(0.3, 1.25 - mag * 0.17));
      b.fillStyle = color;
      b.beginPath();
      b.arc(p.x, p.y, r, 0, Math.PI * 2);
      b.fill();
    });
    b.globalAlpha = 1;
    for (const { ra, dec, mag, color } of planets(when)) {
      const p = project(look(ra, dec));
      if (onScreen(p, 4)) glowDot(b, p.x, p.y, Math.min(4, starRadius(mag)) * scale, color); // planets don't twinkle
    }

    figures = [];
    for (const { name, lines } of catalogue.constellations) {
      const shown = lines
        .map((line) => line.map(([ra, dec]) => project(look(ra, dec))))
        .filter((line): line is Point[] => line.every(Boolean));
      const pts = shown.flat();
      if (!pts.some((p) => onScreen(p))) continue;
      figures.push({ name, lines: shown, label: { x: 0, y: 0 }, glow: 0 });
    }
  }

  function underPointer() {
    if (!pointer || pointer.y > h * HORIZON) return null;
    let best: Figure | null = null;
    let reach = REACH;
    for (const f of figures) {
      for (const line of f.lines) {
        for (let i = 1; i < line.length; i++) {
          const d = segmentDistance(pointer, line[i - 1], line[i]);
          if (d < reach) {
            reach = d;
            best = f;
          }
        }
      }
    }
    return best;
  }

  function drawFigure(f: Figure) {
    g.globalAlpha = f.glow;
    g.lineCap = g.lineJoin = "round";
    g.beginPath();
    for (const line of f.lines) line.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    g.strokeStyle = "rgba(120, 175, 255, 0.22)";
    g.lineWidth = 7;
    g.stroke();
    g.strokeStyle = "rgba(205, 226, 255, 0.85)";
    g.lineWidth = 1.5;
    g.stroke();
    for (const line of f.lines) for (const p of line) glowDot(g, p.x, p.y, 2.6, "#ffffff");
    g.font = `17px ${font}`;
    g.textAlign = "center";
    g.lineWidth = 4;
    g.strokeStyle = "#0a1024";
    g.strokeText(f.name, f.label.x, f.label.y);
    g.fillStyle = "#ffe08a";
    g.fillText(f.name, f.label.x, f.label.y);
  }

  function launchMeteor(now: number) {
    // falls down and to one side, anywhere in the upper sky
    const side = Math.random() < 0.5 ? -1 : 1;
    const angle = (18 + Math.random() * 32) * (Math.PI / 180);
    const travel = 260 + Math.random() * 320;
    meteors.push({
      x: Math.random() * w,
      y: Math.random() * h * 0.42,
      dx: Math.cos(angle) * travel * side,
      dy: Math.sin(angle) * travel,
      length: 0.35 + Math.random() * 0.2,
      born: now,
      life: 650 + Math.random() * 550,
    });
    nextMeteor = now + (Math.random() < 0.15 ? 250 : 2500 + Math.random() * 6000);
  }

  function drawMeteor(m: Meteor, now: number) {
    const t = (now - m.born) / m.life;
    const tail = Math.max(0, t - m.length);
    const [hx, hy] = [m.x + m.dx * t, m.y + m.dy * t];
    const [tx, ty] = [m.x + m.dx * tail, m.y + m.dy * tail];
    const trail = g.createLinearGradient(hx, hy, tx, ty);
    trail.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    trail.addColorStop(0.3, "rgba(190, 215, 255, 0.5)");
    trail.addColorStop(1, "rgba(150, 190, 255, 0)");
    g.globalAlpha = Math.sin(Math.PI * Math.min(1, t)); // eases in, burns out
    g.strokeStyle = trail;
    g.lineWidth = 2.2;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(hx, hy);
    g.lineTo(tx, ty);
    g.stroke();
    glowDot(g, hx, hy, 1.8, "#ffffff");
  }

  function draw(now: number) {
    const dt = Math.min(100, now - last);
    last = now;
    g.clearRect(0, 0, w, h);

    for (const s of twinklers) {
      g.globalAlpha = calm.matches ? 1 : 0.8 + 0.2 * Math.sin((now / 1000) * s.speed + s.phase);
      glowDot(g, s.x, s.y, s.r, s.color);
    }

    const lit = underPointer();
    if (lit && pointer) {
      const y = pointer.y > 60 ? pointer.y - 26 : pointer.y + 44;
      lit.label = { x: Math.min(w - 80, Math.max(80, pointer.x)), y };
    }
    for (const f of figures) {
      // quick to light, slower to fade
      f.glow = f === lit ? Math.min(1, f.glow + dt / 180) : Math.max(0, f.glow - dt / 450);
      if (f.glow > 0) drawFigure(f);
    }

    if (!calm.matches) {
      if (now > nextMeteor) launchMeteor(now);
      meteors = meteors.filter((m) => now - m.born < m.life);
      for (const m of meteors) drawMeteor(m, now);
    }
    g.globalAlpha = 1;
    frame = requestAnimationFrame(draw);
  }

  const onPointer = (e: PointerEvent) => {
    pointer = { x: e.clientX, y: e.clientY };
    clearTimeout(lingerTimer);
    if (e.pointerType !== "mouse") lingerTimer = window.setTimeout(() => (pointer = null), TOUCH_LINGER);
  };
  const onLeave = () => (pointer = null);

  paintBase();
  frame = requestAnimationFrame(draw);
  window.addEventListener("resize", paintBase);
  window.addEventListener("pointermove", onPointer);
  window.addEventListener("pointerdown", onPointer);
  document.documentElement.addEventListener("mouseleave", onLeave);
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(lingerTimer);
    window.removeEventListener("resize", paintBase);
    window.removeEventListener("pointermove", onPointer);
    window.removeEventListener("pointerdown", onPointer);
    document.documentElement.removeEventListener("mouseleave", onLeave);
  };
}
