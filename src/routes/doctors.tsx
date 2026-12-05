import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, FileCheck2, Mic, ShieldCheck, Stethoscope, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClinicCanvas } from "@/components/home/clinic-canvas";

export const Route = createFileRoute("/doctors")({ component: DoctorsPage });

function DoctorsPage() {
  const steps = [
    ["Find or register", "Name or phone lookup in <1s. Duplicate guard. Explicit DPDP consent before storing any record."],
    ["Live OPD queue", "Waiting → in consult → signed. Reorder cleanly even when 4G drops mid-morning."],
    ["Ambient voice capture", "Consent first. Encrypted local buffer. Survives an app crash or power cut."],
    ["Draft & approve", "Edit every SOAP field. Allergy-checked Rx inside the note. AI never signs or prescribes."],
    ["Bill & receipt", "Auto-itemized from the consult, paid/pending status, exportable WhatsApp receipt."],
  ];

  return (
    <div className="bg-white">
      <section className="bg-gradient-to-b from-blue-tint/70 to-white">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal">
              Doctor OS Lite · Provider Suite
            </p>
            <h1 className="font-editorial mt-3 text-4xl leading-tight text-navy sm:text-6xl">
              Finish the clinical note without becoming a typist.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate">
              Built for busy Indian clinics running 20–50 OPD consultations a session. Offline-first,
              voice-native, and strictly doctor-in-control.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/dashboard/doctor">
                <Button size="lg" className="press-feedback rounded-full">
                  <Stethoscope className="h-4 w-4" />
                  Launch Doctor Workbench
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/book-demo">
                <Button size="lg" variant="secondary" className="press-feedback rounded-full">
                  Book a 14-day pilot
                </Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-4 text-xs font-medium text-navy">
              <span className="inline-flex items-center gap-1.5">
                <Mic className="h-4 w-4 text-teal" /> Multilingual voice draft
              </span>
              <span className="inline-flex items-center gap-1.5">
                <WifiOff className="h-4 w-4 text-teal" /> Offline OPD buffer
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-teal" /> Allergy interaction check
              </span>
            </div>
          </div>
          <ClinicCanvas />
        </div>
      </section>

      <section className="bg-sand py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
            5-STAGE IN-CONSULT LOOP
          </p>
          <h2 className="font-editorial mt-2 text-3xl text-navy sm:text-4xl">
            Every step from waiting room to receipt closure
          </h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-5">
            {steps.map(([t, b], i) => (
              <li key={t} className="hover-lift rounded-3xl border border-grey/70 bg-white p-5">
                <span className="text-xs font-bold text-teal">0{i + 1}</span>
                <h3 className="mt-2 font-display font-semibold text-navy">{t}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate">{b}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            [
              "Under 5 minutes to first consult",
              "Designed for skeptical physicians who abandoned complex EHRs after 60 days.",
              CheckCircle2,
            ],
            [
              "Under 15 minutes for front desk",
              "Queue check-in, patient search, and billing closure without double entry.",
              FileCheck2,
            ],
            [
              "Zero silent clinical overwrites",
              "Offline queue conflicts merge deterministically; clinical notes always require explicit review.",
              ShieldCheck,
            ],
          ].map(([title, body, Icon]) => {
            const ItemIcon = Icon as typeof CheckCircle2;
            return (
              <div key={String(title)} className="glass-panel rounded-3xl p-6">
                <ItemIcon className="h-6 w-6 text-teal" />
                <h3 className="mt-3 font-display text-lg font-bold text-navy">{String(title)}</h3>
                <p className="mt-2 text-sm text-slate">{String(body)}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
