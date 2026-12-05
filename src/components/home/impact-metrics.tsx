import { useEffect, useRef, useState } from "react";

const METRICS = [
  { target: 2, suffix: "s", label: "Pre-consult patient context target" },
  { target: 40, suffix: " min", label: "Daily OPD admin reclaimed per doctor" },
  { target: 100, suffix: "%", label: "Clinician sign-off before record save" },
  { target: 0, suffix: "", label: "Silent clinical data overwrites offline" },
] as const;

export function ImpactMetrics() {
  const ref = useRef<HTMLElement | null>(null);
  const [started, setStarted] = useState(false);
  const [counts, setCounts] = useState<number[]>(METRICS.map(() => 0));

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setCounts(METRICS.map((m) => m.target));
      return;
    }

    const duration = 900;
    const startTime = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setCounts(METRICS.map((m) => Math.round(m.target * eased)));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [started]);

  return (
    <section
      ref={ref}
      className="relative overflow-hidden bg-gradient-to-br from-[#0e2638] via-navy to-[#184457] py-20 text-white"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-teal/20 blur-3xl"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mint">
          ENGINEERED FOR REAL OPDS
        </p>
        <h2 className="font-editorial mt-3 max-w-2xl text-4xl leading-tight sm:text-5xl">
          Operational discipline you can actually measure.
        </h2>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {METRICS.map((m, idx) => (
            <div key={m.label} className="water-glass-dark rounded-3xl p-6">
              <p className="font-editorial text-5xl text-white sm:text-6xl">
                {m.target === 2 ? "< " : ""}
                {counts[idx]}
                {m.suffix}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-white/75">{m.label}</p>
            </div>
          ))}
        </div>

        <p className="mt-8 text-xs text-white/60">
          Target engineering benchmarks defined in the CuraLives Doctor OS Lite Phase 1 Specification (synthetic prototype environment; live clinical pilot validation ongoing).
        </p>
      </div>
    </section>
  );
}
