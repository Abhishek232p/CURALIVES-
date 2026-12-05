import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Activity,
  ArrowRight,
  Bot,
  Check,
  ChevronDown,
  Clock,
  FileCheck2,
  Mic,
  Pill,
  QrCode,
  Shield,
  Sparkles,
  Stethoscope,
  TestTubeDiagonal,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClinicCanvas } from "@/components/home/clinic-canvas";
import { ContinuityScrollStage } from "@/components/home/continuity-scroll-stage";
import { WorkflowCarousel } from "@/components/home/workflow-carousel";
import { ClinicalBoardSection } from "@/components/home/clinical-board-section";
import { ImpactMetrics } from "@/components/home/impact-metrics";
import { faqs, insights, pricing } from "@/lib/content";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({ component: Home });

const MARQUEE_ITEMS = [
  "Doctor-Signed Clinical Records",
  "Offline-First Clinic OPD",
  "English · Hindi · Marathi Voice",
  "DPDP Explicit Consent Audit",
  "FHIR-Structured Interoperability",
  "Zero Checkout Billing Leakage",
];

function Home() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="bg-white">
      {/* 1. Editorial Frosted Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#eaf2f7] via-[#f4f8fb] to-white pb-14 pt-8 sm:pt-12 lg:pb-20">
        <div
          aria-hidden
          className="animate-water-ripple pointer-events-none absolute -left-24 top-10 h-96 w-96 rounded-full bg-mint/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 top-20 h-96 w-96 rounded-full bg-ice/60 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-navy shadow-sm backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-teal" />
              CuraLives · Doctor OS Lite &amp; AI-Native Care Layer
            </div>

            <h1 className="font-editorial mt-5 text-4xl leading-[1.05] tracking-tight text-navy sm:text-6xl">
              Your OPD, Context, and{" "}
              <span className="rounded-xl bg-sand-warm px-2 text-navy">Continuity</span> in one
              place.{" "}
              <span className="text-slate/75">
                Organized around human clinical attention.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate sm:text-lg">
              One solution. One platform. One connected healthcare journey. CuraLives removes the
              typing and paper chase that steals the consult — AI drafts in seconds, the doctor
              owns every signature, and pharmacy, labs, and follow-ups stay in sync.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/dashboard/doctor">
                <Button size="lg" className="press-feedback rounded-full px-7">
                  <Stethoscope className="h-4 w-4" />
                  Open Doctor OS Workbench
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a href="#continuity-stage">
                <Button
                  size="lg"
                  variant="secondary"
                  className="press-feedback rounded-full bg-white/85 backdrop-blur"
                >
                  See 4-Stage Care Loop
                </Button>
              </a>
            </div>

            <div className="mt-8 grid max-w-lg grid-cols-3 gap-3">
              {[
                ["< 2s Context", "History & allergies ready", Clock],
                ["Voice → SOAP", "Doctor always signs", Mic],
                ["Offline OPD", "Zero lost consults", WifiOff],
              ].map(([k, v, Icon]) => {
                const CardIcon = Icon as typeof Clock;
                return (
                  <div key={String(k)} className="glass-panel rounded-2xl px-3.5 py-3">
                    <CardIcon className="h-4 w-4 text-teal" aria-hidden />
                    <p className="mt-2 text-xs font-bold text-navy sm:text-sm">{String(k)}</p>
                    <p className="text-[11px] text-slate">{String(v)}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6">
            <ClinicCanvas />
          </div>
        </div>
      </section>

      {/* Infinite Linear Trust Ticker */}
      <div className="overflow-hidden border-y border-grey/70 bg-sand-warm py-3">
        <div className="animate-marquee flex w-max items-center gap-10 whitespace-nowrap text-xs font-semibold uppercase tracking-[0.18em] text-navy">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span key={`${item}-${idx}`} className="inline-flex items-center gap-3">
              <span className="h-1.5 w-1.5 rounded-full bg-teal" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* 2. Warm Sand Brand Manifesto & 4 Clinical Pillars (Hone Section 2 inspired) */}
      <section className="bg-sand py-20">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal">
              HUMAN CLINICAL PSYCHOLOGY
            </p>
            <h2 className="font-editorial mt-3 text-4xl leading-[1.1] text-navy sm:text-5xl">
              We believe healthcare begins when the doctor looks up from the screen.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-slate">
              Doctors didn’t train for a decade to become typists or chase handwritten slips across
              a desk. CuraLives adapts to real OPD habits — voice-first, offline-tolerant, and
              built so clinical authority never leaves human hands.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/dashboard/doctor">
                <Button size="lg" className="press-feedback rounded-full">
                  Launch Provider Console
                </Button>
              </Link>
              <Link to="/doctors">
                <Button size="lg" variant="ghost" className="rounded-full">
                  Explore Doctor OS Lite
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {[
              [
                "CONTEXT",
                "Instant 2-second patient brief",
                "Open a returning patient and see vitals, Penicillin/Sulfa allergies, last 3 consults, and HbA1c trends without hunting through WhatsApp.",
              ],
              [
                "AMBIENT VOICE",
                "Speak naturally. Review the SOAP.",
                "Capture English, Hindi, or Marathi consults. AI extracts structured SOAP fields and highlights low-confidence sections for clinician confirmation.",
              ],
              [
                "SAFETY GATE",
                "AI orchestrates. Never prescribes.",
                "Every AI tool call is allowlisted, typed, and gated behind explicit doctor review. Raw audio is purged immediately on sign-off.",
              ],
              [
                "BILLING CLOSURE",
                "End 10–20% checkout leakage",
                "Approving the clinical note automatically populates an itemized OPD receipt — exportable or shareable to the patient in one click.",
              ],
            ].map(([eyebrow, title, body]) => (
              <div
                key={eyebrow}
                className="hover-lift rounded-3xl border border-grey/60 bg-white/90 p-6 shadow-sm"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-teal">
                  {eyebrow}
                </p>
                <h3 className="font-editorial mt-2 text-2xl text-navy">{title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Interactive Scroll-Scrubbed 4-Stage Continuity Canvas */}
      <ContinuityScrollStage />

      {/* 4. Glassmorphic Doctor Workflow Carousel */}
      <WorkflowCarousel />

      {/* 5. Clinical Board + Slide-Over Bio Drawer */}
      <ClinicalBoardSection />

      {/* 6. Clinic Plans & Enterprise Health Network */}
      <section className="bg-gradient-to-b from-sand/50 via-blue-tint/40 to-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal">
              CLINIC &amp; PROVIDER PLANS
            </p>
            <h2 className="font-editorial mt-3 text-4xl leading-tight text-navy sm:text-5xl">
              Start free with a 14-day instrumented OPD pilot.
            </h2>
            <p className="mt-3 text-sm text-slate">
              Listed monthly SaaS for independent clinics. Measure minutes saved and billing closed
              before committing.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {pricing.individual.map((p) => (
              <article
                key={p.name}
                className="hover-lift flex flex-col rounded-3xl border border-grey bg-white p-7 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-navy">{p.name}</h3>
                  {p.badge && (
                    <span className="rounded-full bg-mint-bg px-2.5 py-1 text-[11px] font-semibold text-teal">
                      {p.badge}
                    </span>
                  )}
                </div>
                <p className="font-editorial mt-4 text-5xl text-navy">
                  {p.price}
                  <span className="font-sans text-sm font-medium text-slate">{p.period}</span>
                </p>
                <p className="mt-1 text-xs text-slate">{p.note}</p>
                <ul className="mt-6 flex-1 space-y-2.5">
                  {p.features.slice(0, 5).map((f) => (
                    <li key={f} className="flex gap-2 text-xs text-navy">
                      <Check className="mt-0.5 size-4 shrink-0 text-teal" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link to="/book-demo" className="mt-8 block">
                  <Button className="press-feedback w-full rounded-full">Start 14-day pilot</Button>
                </Link>
              </article>
            ))}

            {/* High-Contrast Dark Tier Card (Inspired by Hone Black) */}
            <article className="hover-lift flex flex-col rounded-3xl bg-[#0d1924] p-7 text-white shadow-xl">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-acid">
                  CURALIVES NETWORK
                </span>
                <span className="rounded-full border border-white/20 px-2.5 py-0.5 text-[11px] text-white/80">
                  Custom
                </span>
              </div>
              <p className="font-editorial mt-4 text-4xl text-white">Nothing left fragmented.</p>
              <p className="mt-2 text-xs text-white/70">
                Multi-hospital, lab &amp; pharmacy mesh with ABDM/FHIR adapter readiness.
              </p>
              <ul className="mt-6 flex-1 space-y-2.5 text-xs text-white/85">
                {[
                  "Dedicated AI clinical agent policies",
                  "Cross-clinic pharmacy & lab routing",
                  "Physical NFC / QR Care ID rollout",
                  "Dedicated engineering & security review",
                ].map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-acid" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link to="/book-demo" className="mt-8 block">
                <Button className="press-feedback w-full rounded-full bg-acid text-navy hover:bg-sand-warm">
                  Request partnership
                </Button>
              </Link>
            </article>
          </div>
        </div>
      </section>

      {/* 7. Quantified Clinical Operational Impact */}
      <ImpactMetrics />

      {/* 8. Connected Ecosystem Bento Grid (All Prototype Surfaces Reachable) */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal">
              ONE CONNECTED WORKSPACE
            </p>
            <h2 className="font-editorial mt-3 text-4xl text-navy sm:text-5xl">
              Explore every live layer of the CuraLives stack.
            </h2>
          </div>
          <Link to="/dashboard/patient" className="text-sm font-semibold text-primary hover:underline">
            View Patient Continuity Demo →
          </Link>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              to: "/dashboard/doctor",
              tag: "PRIMARY PROVIDER CONSOLE",
              title: "Doctor OS Workbench",
              body: "OPD queue, 2-second dossier, ambient voice-to-SOAP, AI clinical agent console, allergy-checked Rx, and billing receipts.",
              Icon: Stethoscope,
              featured: true,
            },
            {
              to: "/dashboard/pharmacy",
              tag: "FULFILLMENT PIPELINE",
              title: "Pharmacy Workbench",
              body: "Verify doctor-issued prescriptions, manage packing & dispatch, and sync live status straight to the patient timeline.",
              Icon: Pill,
              featured: false,
            },
            {
              to: "/diagnostics",
              tag: "LABS & BIOMARKERS",
              title: "Diagnostics & Lab Hub",
              body: "Schedule CBC, HbA1c, Lipid Profile, and ECG with home collection or lab walk-in and structured report interpretation.",
              Icon: TestTubeDiagonal,
              featured: false,
            },
            {
              to: "/intake",
              tag: "PRE-VISIT ORCHESTRATOR",
              title: "AI Health Intake",
              body: "Organize patient symptoms into structured pre-visit briefs with suggested specialty routing — zero autonomous diagnosis.",
              Icon: Bot,
              featured: false,
            },
            {
              to: "/identity",
              tag: "PHYSICAL-TO-DIGITAL",
              title: "NFC & QR Consent Card",
              body: "Simulate tapping a Care ID card, picking exact consent scopes, and opening a time-bound 2-hour provider view.",
              Icon: QrCode,
              featured: false,
            },
            {
              to: "/consent",
              tag: "DPDP AUDIT LEDGER",
              title: "Consent & Access History",
              body: "Inspect every granted, declined, or revoked access event across clinics, pharmacies, and diagnostic labs.",
              Icon: Shield,
              featured: false,
            },
          ].map(({ to, tag, title, body, Icon, featured }) => (
            <Link
              key={to}
              to={to}
              className={cn(
                "hover-lift press-feedback group flex flex-col justify-between rounded-3xl border p-7 transition-colors",
                featured
                  ? "border-primary/30 bg-gradient-to-br from-blue-tint via-white to-mint-bg"
                  : "border-grey bg-white hover:border-teal/50",
              )}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-teal">
                    {tag}
                  </span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-mint-bg text-primary">
                    <Icon className="h-5 w-5" aria-hidden />
                  </div>
                </div>
                <h3 className="font-editorial mt-4 text-2xl text-navy">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate">{body}</p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-primary group-hover:gap-2.5 transition-all">
                Open live experience
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Insights Preview */}
      <section className="bg-page py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
                FIELD NOTES
              </p>
              <h2 className="font-editorial mt-2 text-3xl text-navy sm:text-4xl">
                Notes from real clinic floors
              </h2>
            </div>
            <Link to="/insights" className="text-sm font-semibold text-primary hover:underline">
              Read all →
            </Link>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {insights.map((p) => (
              <Link
                key={p.slug}
                to="/insights/$slug"
                params={{ slug: p.slug }}
                className="hover-lift rounded-3xl border border-grey bg-white p-6"
              >
                <p className="text-xs text-slate">{p.date}</p>
                <h3 className="font-display mt-2 text-lg font-semibold text-navy">{p.title}</h3>
                <p className="mt-2 text-sm text-slate">{p.excerpt}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
          COMMON QUESTIONS
        </p>
        <h2 className="font-editorial mt-2 text-4xl text-navy">Questions clinic owners ask</h2>
        <div className="mt-8 space-y-3">
          {faqs.map((item, idx) => {
            const open = openFaq === idx;
            return (
              <div key={item.q} className="rounded-2xl border border-grey bg-white">
                <button
                  type="button"
                  onClick={() => setOpenFaq(open ? null : idx)}
                  aria-expanded={open}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="font-display text-sm font-semibold text-navy sm:text-base">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 text-slate transition-transform duration-200",
                      open && "rotate-180",
                    )}
                  />
                </button>
                {open && (
                  <p className="border-t border-grey/60 px-5 py-4 text-sm leading-relaxed text-slate">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 9. Final Centered Editorial CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-navy via-[#1d5075] to-[#397c78] px-6 py-16 text-center text-white shadow-xl sm:px-12">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-20 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-mint/25 blur-3xl"
          />
          <p className="relative text-xs font-semibold uppercase tracking-[0.22em] text-mint">
            START TODAY
          </p>
          <h2 className="font-editorial relative mx-auto mt-3 max-w-2xl text-4xl leading-tight sm:text-6xl">
            Clinical continuity, by design.
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-sm text-white/80 sm:text-base">
            Set up Doctor OS Lite in an afternoon. Free 14-day clinic pilot with measured time
            saved, zero typing overhead, and full doctor sign-off control.
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/dashboard/doctor">
              <Button
                size="lg"
                className="press-feedback rounded-full bg-acid px-7 font-bold text-navy hover:bg-sand-warm"
              >
                <Sparkles className="h-4 w-4" />
                Launch Doctor Workbench
              </Button>
            </Link>
            <Link to="/book-demo">
              <Button
                size="lg"
                variant="secondary"
                className="press-feedback rounded-full border-white/40 bg-white/10 text-white hover:bg-white/20"
              >
                <FileCheck2 className="h-4 w-4" />
                Schedule Clinic Pilot
              </Button>
            </Link>
          </div>
          <p className="relative mt-6 text-[11px] text-white/60">
            <Activity className="mr-1 inline h-3.5 w-3.5" aria-hidden />
            Prototype environment using synthetic clinical data. AI assists drafting; clinicians
            make all medical decisions.
          </p>
        </div>
      </section>
    </div>
  );
}
