"use client";

/*
  A stat that counts up once, the first time it scrolls into view.
  The server renders the final value, so without JS (or with reduced motion)
  the number is simply there. Only the leading number moves: "500+" counts 0→500
  and keeps its "+", "1st" keeps its "st", "9.10" keeps two decimals.
*/
import { useEffect, useRef } from "react";

export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const m = value.match(/^(\d+(?:\.\d+)?)(.*)$/);
    if (!el || !m || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = parseFloat(m[1]);
    const decimals = m[1].split(".")[1]?.length ?? 0;
    const suffix = m[2];
    // already on screen at load: leave it alone rather than flash it back to zero
    if (el.getBoundingClientRect().top < window.innerHeight) return;

    const show = (n: number) => { el.textContent = n.toFixed(decimals) + suffix; };
    show(0);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), dur = 900 + Math.min(target, 600);
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / dur);
        show(target * (1 - Math.pow(1 - k, 4))); // quartic ease-out: fast start, gentle landing
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { rootMargin: "0px 0px -15% 0px" });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); show(target); };
  }, [value]);

  return <span ref={ref} className="tabular-nums">{value}</span>;
}
