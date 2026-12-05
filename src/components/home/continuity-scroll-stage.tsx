import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Activity, ArrowRight, CheckCircle2, FileCheck2, Mic, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface StageSpec {
  id: string;
  num: string;
  title: string;
  eyebrow: string;
  headline: string;
  body: string;
  metricLabel: string;
  metricBefore: string;
  metricAfter: string;
  metricUnit: string;
  statusTag: string;
  tintClass: string;
  dotAccent: string;
  bullets: string[];
}

const STAGES: StageSpec[] = [
  {
    id: "baseline",
    num: "01",
    title: "Baseline",
    eyebrow: "01 · FRAGMENTED CONTEXT",
    headline: "Before CuraLives: 2-minute paper hunts and repeated questions.",
    body: "Patients arrive with crumpled lab PDFs and WhatsApp screenshots. Without instant longitudinal context, clinicians burn half the 8-minute consult reconstructing history.",
    metricLabel: "Glycemic Marker · HbA1c",
    metricBefore: "7.4",
    metricAfter: "7.4",
    metricUnit: "% · Above Target",
    statusTag: "Context Fragmented",
    tintClass: "from-[#fff3ef] via-[#eaf2f7] to-[#f7f9fa]",
    dotAccent: "#d96b52",
    bullets: [
      "Old prescriptions scattered across WhatsApp & folders",
      "10–20% OPD billing leakage at manual checkout",
      "30–40 min after-hours note completion",
    ],
  },
  {
    id: "voice",
    num: "02",
    title: "Ambient Draft",
    eyebrow: "02 · MULTILINGUAL VOICE CAPTURE",
    headline: "Speak naturally with your patient. The SOAP draft writes itself.",
    body: "Designed around human attention in busy Tier-2/3 OPDs. Capture English, Hindi, or Marathi naturally — even offline — while maintaining eye contact.",
    metricLabel: "Consult Documentation Time",
    metricBefore: "4m 20s",
    metricAfter: "28s",
    metricUnit: "Draft Ready",
    statusTag: "Voice → SOAP Active",
    tintClass: "from-[#e6f1fa] via-[#eef7f4] to-[#f7f9fa]",
    dotAccent: "#1f557d",
    bullets: [
      "Works when 4G drops — local encrypted buffer",
      "Flags uncertain fields transparently for clinician review",
      "Raw audio automatically purged once doctor signs",
    ],
  },
  {
    id: "approval",
    num: "03",
    title: "Doctor Sign-Off",
    eyebrow: "03 · HUMAN AUTHORITY BOUNDARY",
    headline: "AI proposes the clinical scaffold. Only the doctor owns the record.",
    body: "Zero autonomous prescribing. Allergy checks run automatically against Penicillin, Sulfa, and NSAID profiles before a single prescription routes to pharmacy.",
    metricLabel: "Allergy & Clinical Gate",
    metricBefore: "Manual",
    metricAfter: "1-Tap",
    metricUnit: "Doctor Verified",
    statusTag: "Clinician Approved",
    tintClass: "from-[#eaf4f0] via-[#e6f1fa] to-[#faf6eb]",
    dotAccent: "#57958f",
    bullets: [
      "Mandatory human approval before record immutability",
      "Instant salt-composition allergy interaction guard",
      "Auto-itemized OPD receipt prevents checkout leakage",
    ],
  },
  {
    id: "continuity",
    num: "04",
    title: "Closed-Loop Care",
    eyebrow: "04 · CONTINUOUS OUTCOMES",
    headline: "Pharmacy, diagnostics, and follow-up flow from one signed visit.",
    body: "The prescription reaches the local pharmacy, diagnostics book cleanly, and results return directly to the patient's next 2-second doctor context.",
    metricLabel: "Follow-up & Biomarker Trajectory",
    metricBefore: "7.4%",
    metricAfter: "6.5%",
    metricUnit: "HbA1c · On Track",
    statusTag: "Connected Continuity",
    tintClass: "from-[#dff4ea] via-[#eaf2f7] to-[#ffffff]",
    dotAccent: "#1e7a5a",
    bullets: [
      "Real-time Rx fulfillment tracking across local pharmacies",
      "Lab reports return directly to doctor & patient timelines",
      "Time-bound QR/NFC consent keeps patients in control",
    ],
  },
];

export function ContinuityScrollStage() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeStage, setActiveStage] = useState(0);

  // Sync stage from vertical scroll position inside section
  useEffect(() => {
    const onScroll = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / total));
      const idx = Math.min(STAGES.length - 1, Math.floor(progress * STAGES.length));
      setActiveStage(idx);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // GPU-light 2D particle constellation inspired by Hone's 3D human particle stage
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const width = 420;
    const height = 440;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Build human-silhouette + care-network dot matrix
    const nodes: Array<{
      bx: number;
      by: number;
      r: number;
      phase: number;
      ring: number;
    }> = [];

    // Head cluster
    for (let i = 0; i < 36; i++) {
      const angle = (i / 36) * Math.PI * 2;
      const rad = 16 + (i % 3) * 8;
      nodes.push({
        bx: 210 + Math.cos(angle) * rad,
        by: 82 + Math.sin(angle) * rad,
        r: 2.2,
        phase: i * 0.4,
        ring: 0,
      });
    }
    // Torso / biomarker field
    for (let row = 0; row < 11; row++) {
      const y = 128 + row * 19;
      const spread = row < 3 ? 44 + row * 12 : 68 - (row - 3) * 4;
      const cols = 9;
      for (let c = 0; c < cols; c++) {
        const x = 210 + ((c / (cols - 1)) - 0.5) * spread * 2;
        nodes.push({
          bx: x,
          by: y,
          r: (row + c) % 5 === 0 ? 3.4 : 2.1,
          phase: (row * 0.6 + c * 0.35),
          ring: row,
        });
      }
    }

    let rafId = 0;
    let tick = 0;

    const draw = () => {
      tick += prefersReduced ? 0 : 0.025;
      ctx.clearRect(0, 0, width, height);

      const stage = STAGES[activeStage] ?? STAGES[0]!;

      // Soft concentric water-ripple halos
      for (let h = 1; h <= 3; h++) {
        ctx.beginPath();
        const radius = 82 + h * 46 + (prefersReduced ? 0 : Math.sin(tick + h) * 4);
        ctx.arc(210, 220, radius, 0, Math.PI * 2);
        ctx.strokeStyle =
          activeStage === 0
            ? `rgba(217, 107, 82, ${0.14 - h * 0.03})`
            : activeStage === 3
              ? `rgba(30, 122, 90, ${0.18 - h * 0.04})`
              : `rgba(31, 85, 125, ${0.15 - h * 0.03})`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      // Draw connecting care-graph lines in stages 2 & 3
      if (activeStage >= 2) {
        ctx.strokeStyle =
          activeStage === 3 ? "rgba(87, 149, 143, 0.25)" : "rgba(31, 85, 125, 0.2)";
        ctx.lineWidth = 1;
        for (let i = 0; i < nodes.length - 7; i += 4) {
          const a = nodes[i]!;
          const b = nodes[i + 5]!;
          ctx.beginPath();
          ctx.moveTo(a.bx, a.by);
          ctx.lineTo(b.bx, b.by);
          ctx.stroke();
        }
      }

      // Render biomarker & continuity dots
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]!;
        const driftX = prefersReduced ? 0 : Math.cos(tick + n.phase) * (activeStage === 0 ? 4.5 : 2.2);
        const driftY = prefersReduced ? 0 : Math.sin(tick * 1.1 + n.phase) * (activeStage === 0 ? 4.5 : 2.2);
        const x = n.bx + driftX;
        const y = n.by + driftY;

        let fill = "#173b55";
        if (i % 7 === 0) {
          fill = stage.dotAccent;
        } else if (i % 5 === 0) {
          fill = activeStage >= 2 ? "#57958f" : "#4f6573";
        } else {
          fill = "rgba(23, 59, 85, 0.58)";
        }

        ctx.beginPath();
        ctx.arc(x, y, i % 7 === 0 ? n.r + 1.1 : n.r, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => cancelAnimationFrame(rafId);
  }, [activeStage]);

  const stage = STAGES[activeStage] ?? STAGES[0]!;

  return (
    <section
      ref={containerRef}
      id="continuity-stage"
      aria-label="How CuraLives orchestrates connected care"
      className="relative bg-white py-12 lg:min-h-[190vh] lg:py-0"
    >
      <div className="lg:sticky lg:top-16 lg:flex lg:min-h-[calc(100vh-4rem)] lg:items-center">
        <div
          className={cn(
            "mx-auto w-full max-w-7xl rounded-[2rem] bg-gradient-to-br p-5 transition-colors duration-700 sm:p-8 lg:p-10",
            stage.tintClass,
          )}
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal">
                {stage.eyebrow}
              </p>
              <h2 className="font-editorial mt-2 text-3xl leading-tight text-navy sm:text-5xl">
                {stage.headline}
              </h2>
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-white/80 bg-white/75 p-1 backdrop-blur">
              {STAGES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveStage(idx)}
                  className={cn(
                    "press-feedback rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
                    activeStage === idx
                      ? "bg-navy text-white shadow-sm"
                      : "text-slate hover:bg-blue-tint hover:text-navy",
                  )}
                >
                  {s.num} · {s.title}
                </button>
              ))}
            </div>
          </div>

          <div className="grid items-center gap-8 lg:grid-cols-12">
            {/* Left Floating Telemetry Cards */}
            <div className="space-y-4 lg:col-span-4">
              <div className="water-glass rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate">
                    {stage.metricLabel}
                  </span>
                  <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-navy">
                    {stage.statusTag}
                  </span>
                </div>
                <div className="mt-4 flex items-baseline gap-3">
                  <span className="font-editorial text-5xl text-navy">{stage.metricAfter}</span>
                  <span className="text-xs font-medium text-slate">{stage.metricUnit}</span>
                </div>
                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/80">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${25 + activeStage * 25}%`,
                      backgroundColor: stage.dotAccent,
                    }}
                  />
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-5">
                <p className="text-sm leading-relaxed text-navy/90">{stage.body}</p>
                <ul className="mt-4 space-y-2">
                  {stage.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2 text-xs text-slate">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal" aria-hidden />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Center Biological / Care Graph Particle Canvas */}
            <div className="relative flex items-center justify-center lg:col-span-4">
              <div className="relative flex items-center justify-center">
                <canvas
                  ref={canvasRef}
                  aria-label="Interactive clinical continuity particle diagram"
                  className="h-[340px] w-[320px] sm:h-[400px] sm:w-[380px]"
                />
                <div className="water-glass pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full px-4 py-1.5 text-center shadow-sm">
                  <span className="text-[11px] font-semibold text-navy">
                    Stage {stage.num} / 04 · {stage.title}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Floating Clinical Action Cards */}
            <div className="space-y-4 lg:col-span-4">
              <div className="water-glass rounded-2xl p-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy text-white">
                    {activeStage === 0 ? (
                      <Activity className="h-4 w-4" />
                    ) : activeStage === 1 ? (
                      <Mic className="h-4 w-4" />
                    ) : activeStage === 2 ? (
                      <ShieldCheck className="h-4 w-4" />
                    ) : (
                      <FileCheck2 className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-teal">
                      AI Agent Native Boundary
                    </p>
                    <p className="text-sm font-semibold text-navy">
                      {activeStage === 0
                        ? "Pre-visit record reconciliation"
                        : activeStage === 1
                          ? "Multilingual SOAP drafting"
                          : activeStage === 2
                            ? "Doctor approval & Rx safety"
                            : "Pharmacy + lab loop closure"}
                    </p>
                  </div>
                </div>
                <div className="mt-4 rounded-xl bg-white/80 p-3 text-xs text-slate">
                  <p className="font-semibold text-navy">Why it feels effortless:</p>
                  <p className="mt-1">
                    Designed from field studies across 30–50 patient/day Indian OPDs: zero forced typing, offline-first local state, and explicit human sign-off.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link to="/dashboard/doctor" className="flex-1">
                  <Button size="lg" className="w-full press-feedback rounded-full">
                    Try Doctor OS Workbench
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/intake">
                  <Button variant="secondary" size="lg" className="press-feedback rounded-full">
                    <Sparkles className="h-4 w-4 text-teal" />
                    AI Intake
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
