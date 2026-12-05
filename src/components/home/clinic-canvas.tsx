import { useState } from "react";
import { CheckCircle2, Mic, ShieldCheck, Sparkles, WifiOff } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const SAMPLES = [
  {
    id: "anita",
    name: "Anita Rao · 34F",
    visit: "Follow-up · Hypertension · 3rd visit",
    vitals: "BP 134/86 · HR 78 · SpO2 99%",
    quote:
      "“Continue amlodipine 5mg once daily, add a low-salt diet note, and review BP in two weeks.”",
    pills: [
      ["Amlodipine 5mg", "1-0-0 · 14 days"],
      ["Diet advice", "Low sodium · attached"],
      ["Follow-up", "Auto-reminder in 14 days"],
    ],
  },
  {
    id: "aditya",
    name: "Aditya Kapoor · 34M",
    visit: "OPD Review · Type 2 DM + HTN · HbA1c 7.4%",
    vitals: "BP 138/88 · RBS 156 · Allergy: Penicillin",
    quote:
      "“HbA1c 7.4% and burning feet noted. Continue Glimison M1 BD, Telma 40 OD, schedule repeat Lipid Profile in 6 weeks.”",
    pills: [
      ["Glimison M1", "1-0-1 · Before food · 30d"],
      ["Allergy guard", "Penicillin flagged"],
      ["Receipt", "₹800 OPD · Ready to export"],
    ],
  },
] as const;

export function ClinicCanvas() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [approved, setApproved] = useState(false);
  const sample = SAMPLES[activeIdx]!;

  return (
    <div className="water-glass relative overflow-hidden rounded-3xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/70 bg-white/60 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-teal animate-pulse" />
          <span className="text-xs font-semibold text-navy">CuraLives · Doctor OS Lite</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full border border-grey/80 bg-white/80 p-0.5 text-[11px]">
            {SAMPLES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setActiveIdx(idx);
                  setApproved(false);
                }}
                className={cn(
                  "rounded-full px-2.5 py-0.5 font-semibold transition-colors",
                  activeIdx === idx ? "bg-navy text-white" : "text-slate hover:text-navy",
                )}
              >
                {s.name.split(" · ")[0]}
              </button>
            ))}
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-mint-bg px-2.5 py-0.5 text-[11px] font-semibold text-teal">
            <WifiOff className="h-3 w-3" aria-hidden />
            Offline ready
          </span>
        </div>
      </div>

      <div className="grid gap-0 md:grid-cols-[1fr_210px]">
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              Ambient Voice Draft
            </p>
            <span className="text-[11px] font-medium text-slate">{sample.vitals}</span>
          </div>

          <div className="mt-3 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mint-bg text-primary">
              <Mic className="size-4" />
            </div>
            <div>
              <p className="font-display text-sm font-semibold text-navy">{sample.name}</p>
              <p className="text-xs text-slate">{sample.visit}</p>
            </div>
          </div>

          <blockquote className="mt-4 rounded-2xl border border-white/80 bg-blue-tint/80 px-4 py-3 text-sm leading-relaxed text-navy">
            {sample.quote}
          </blockquote>

          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {sample.pills.map(([t, s]) => (
              <div
                key={t}
                className="rounded-xl border border-grey/70 bg-white/85 px-3 py-2"
              >
                <p className="text-xs font-semibold text-navy">{t}</p>
                <p className="text-[11px] text-slate">{s}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-navy px-4 py-2.5 text-white">
            <span className="inline-flex items-center gap-2 text-xs">
              {approved ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-mint" aria-hidden />
                  Signed by Dr. Sharma · Audio purged
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4 text-mint" aria-hidden />
                  Draft ready · awaiting doctor sign-off
                </>
              )}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setApproved((v) => !v)}
                className="press-feedback rounded-full bg-teal px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-mint hover:text-navy"
              >
                {approved ? "Signed ✓" : "Approve note"}
              </button>
              <Link
                to="/dashboard/doctor"
                className="rounded-full border border-white/25 px-3 py-1 text-[11px] font-semibold text-white/90 hover:bg-white/10"
              >
                Open OS
              </Link>
            </div>
          </div>
        </div>

        <aside className="border-t border-white/70 bg-white/55 p-4 md:border-l md:border-t-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate">
            Live OPD Queue
          </p>
          <ul className="mt-3 space-y-2">
            {[
              ["#101 A. Kapoor", "10:30", "in consult"],
              ["#102 M. Deshmukh", "10:45", "waiting"],
              ["#103 R. Nair", "11:00", "waiting"],
              ["#104 K. Joshi", "09:50", "signed"],
            ].map(([n, t, s]) => (
              <li
                key={n}
                className="rounded-xl border border-grey/60 bg-white/85 px-3 py-2 text-xs"
              >
                <div className="flex justify-between font-semibold text-navy">
                  <span>{n}</span>
                  <span className="text-slate">{t}</span>
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-teal">{s}</p>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
