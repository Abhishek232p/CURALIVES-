import { useState } from "react";
import { ChevronLeft, ChevronRight, FileText, Mic, Pill, Receipt } from "lucide-react";

const WORKFLOW_SLIDES = [
  {
    id: "voice-soap",
    quote: "“Finish the note before the patient walks out of the cabin.”",
    category: "AMBIENT CLINICAL DOCUMENTATION",
    cards: [
      { title: "Multilingual Voice Capture", tag: "EN · HI · MR", detail: "Drafts structured S-O-A-P in <30s" },
      { title: "Clinical Uncertainty Flags", tag: "TRANSPARENT AI", detail: "Highlights unverified values cleanly" },
      { title: "Zero-Retention Audio", tag: "PRIVACY", detail: "Raw voice purged upon doctor sign-off" },
    ],
    Icon: Mic,
  },
  {
    id: "context-dossier",
    quote: "“See allergies, vitals, and last 3 visits in under two seconds.”",
    category: "WIKIPEDIA-GRADE PATIENT DOSSIER",
    cards: [
      { title: "Instant Safety Strip", tag: "ALLERGIES", detail: "Penicillin, Sulfa, NSAID surfaced top-left" },
      { title: "Longitudinal Lab Trends", tag: "HBA1C · LIPIDS", detail: "Latest diagnostic interpretations inline" },
      { title: "Offline Local Working Copy", tag: "RESILIENT", detail: "Loads instantaneously when 4G drops" },
    ],
    Icon: FileText,
  },
  {
    id: "rx-pharmacy",
    quote: "“One click routes an allergy-checked prescription to the pharmacy.”",
    category: "CLOSED-LOOP PRESCRIPTION PIPELINE",
    cards: [
      { title: "Salt & Allergy Guard", tag: "SAFETY CHECK", detail: "Alerts before beta-lactam or sulfa conflicts" },
      { title: "1-0-1 Regimen Builder", tag: "INDIAN OPD", detail: "Before/after food & refill controls" },
      { title: "Live Pharmacy Handoff", tag: "VERIFIED", detail: "Created → Verified → Packing → Delivered" },
    ],
    Icon: Pill,
  },
  {
    id: "billing-closure",
    quote: "“Stop losing 15% of daily OPD revenue to forgotten paper slips.”",
    category: "ZERO-LEAKAGE RECEIPTS",
    cards: [
      { title: "Auto-Itemized Consultation", tag: "BOUND TO APPROVAL", detail: "Line items populate when note signs" },
      { title: "UPI / Cash / Insurance Track", tag: "FRONT DESK", detail: "Mark paid or pending without a gateway" },
      { title: "1-Click WhatsApp Receipt", tag: "EXPORTABLE", detail: "Clean PDF-ready summary for patients" },
    ],
    Icon: Receipt,
  },
] as const;

export function WorkflowCarousel() {
  const [index, setIndex] = useState(0);
  const current = WORKFLOW_SLIDES[index]!;
  const Icon = current.Icon;

  const prev = () => setIndex((i) => (i - 1 + WORKFLOW_SLIDES.length) % WORKFLOW_SLIDES.length);
  const next = () => setIndex((i) => (i + 1) % WORKFLOW_SLIDES.length);

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-navy via-[#1d4868] to-[#2d6973] p-6 text-white shadow-xl sm:p-10 lg:p-12">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-mint/20 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-ice/15 blur-3xl"
        />

        <div className="relative grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-mint">
              {current.category}
            </p>
            <blockquote className="font-editorial mt-4 text-3xl leading-[1.15] text-white sm:text-5xl">
              {current.quote}
            </blockquote>

            <div className="mt-8 flex items-center gap-4">
              <button
                type="button"
                aria-label="Previous workflow slide"
                onClick={prev}
                className="press-feedback flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur hover:bg-white/20"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next workflow slide"
                onClick={next}
                className="press-feedback flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur hover:bg-white/20"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <span className="text-sm font-semibold text-white/80">
                {index + 1} / {WORKFLOW_SLIDES.length}
              </span>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-6">
            {current.cards.map((card) => (
              <div
                key={card.title}
                className="water-glass-dark flex items-center justify-between gap-4 rounded-2xl p-4 sm:p-5"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-mint">
                    <Icon className="h-5 w-5" aria-hidden />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-mint">
                      {card.tag}
                    </p>
                    <h3 className="mt-0.5 font-display text-base font-semibold text-white">
                      {card.title}
                    </h3>
                  </div>
                </div>
                <p className="hidden text-right text-xs text-white/75 sm:block max-w-[200px]">
                  {card.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
