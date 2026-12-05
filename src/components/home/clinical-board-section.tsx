import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Award, Building2, ChevronRight, Languages, Stethoscope, X } from "lucide-react";
import { useCuraLivesStore } from "@/lib/curalives/store";
import type { Doctor } from "@/lib/curalives/types";
import { Button } from "@/components/ui/button";

export function ClinicalBoardSection() {
  const doctors = useCuraLivesStore((s) => s.doctors);
  const clinics = useCuraLivesStore((s) => s.clinics);
  const setActiveDoctorAndClinic = useCuraLivesStore((s) => s.setActiveDoctorAndClinic);
  const boardDoctors = doctors.slice(0, 4);
  const [selectedDoc, setSelectedDoc] = useState<Doctor | null>(null);

  useEffect(() => {
    if (!selectedDoc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedDoc(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedDoc]);

  return (
    <section className="bg-white py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal">
              CURALIVES CLINICAL ARCHITECTURE BOARD
            </p>
            <h2 className="font-editorial mt-3 max-w-2xl text-4xl leading-tight text-navy sm:text-5xl">
              Built with practicing clinicians across India’s busiest OPDs.
            </h2>
          </div>
          <Link to="/dashboard/doctor">
            <Button size="lg" variant="secondary" className="press-feedback rounded-full">
              Open Provider Workbench
              <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {boardDoctors.map((doc) => {
            const clinic = clinics.find((c) => doc.clinicIds.includes(c.id));
            const initials = `${doc.firstName[0] ?? "D"}${doc.lastName[0] ?? "R"}`;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedDoc(doc)}
                className="hover-lift press-feedback group flex flex-col rounded-3xl border border-grey bg-page p-6 text-left transition-colors hover:border-teal/60"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-navy to-primary font-display text-xl font-bold text-white shadow-sm">
                    {initials}
                  </div>
                  <span className="rounded-full bg-mint-bg px-2.5 py-1 text-[11px] font-semibold text-teal">
                    {doc.experienceYears} yrs exp
                  </span>
                </div>
                <h3 className="mt-5 font-display text-lg font-bold text-navy group-hover:text-primary">
                  Dr. {doc.firstName} {doc.lastName}
                </h3>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-teal">
                  {doc.specialty}
                </p>
                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate">
                  {doc.qualifications.slice(0, 2).join(" · ")}
                </p>
                <div className="mt-auto flex items-center justify-between pt-5 text-xs font-semibold text-primary">
                  <span>{clinic?.name ?? "Partner Clinic"}</span>
                  <span className="inline-flex items-center gap-1">
                    Clinical bio
                    <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Hone-inspired 50% slide-over clinical bio drawer */}
      {selectedDoc && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-navy/40 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={`Clinical profile for Dr. ${selectedDoc.firstName} ${selectedDoc.lastName}`}
          onClick={() => setSelectedDoc(null)}
        >
          <div
            className="relative h-full w-full max-w-xl overflow-y-auto bg-sand p-6 shadow-2xl sm:p-10"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close clinical bio drawer"
              onClick={() => setSelectedDoc(null)}
              className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full border border-grey bg-white text-navy hover:bg-blue-tint"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mt-4 flex items-center gap-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-navy font-display text-2xl font-bold text-white">
                {selectedDoc.firstName[0]}
                {selectedDoc.lastName[0]}
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-teal">
                  {selectedDoc.specialty}
                </p>
                <h3 className="font-editorial mt-1 text-3xl text-navy sm:text-4xl">
                  Dr. {selectedDoc.firstName} {selectedDoc.lastName}
                </h3>
                <p className="mt-1 text-xs text-slate">{selectedDoc.subSpecialty}</p>
              </div>
            </div>

            <div className="mt-8 space-y-5">
              <div className="rounded-2xl border border-grey/70 bg-white/85 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate">
                  Clinical Biography (Prototype Profile)
                </p>
                <p className="mt-2 text-sm leading-relaxed text-navy">{selectedDoc.bio}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-grey/70 bg-white/85 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-teal">
                    <Award className="h-4 w-4" />
                    Qualifications
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-navy">
                    {selectedDoc.qualifications.map((q) => (
                      <li key={q}>• {q}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-grey/70 bg-white/85 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-teal">
                    <Languages className="h-4 w-4" />
                    Consult Languages
                  </p>
                  <p className="mt-2 text-xs text-navy">{selectedDoc.languages.join(", ")}</p>
                  <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-teal">
                    <Building2 className="h-4 w-4" />
                    Clinic Practice
                  </p>
                  <p className="mt-1 text-xs text-navy">
                    {clinics.find((c) => selectedDoc.clinicIds.includes(c.id))?.name ?? "Sunrise Clinic"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/dashboard/doctor"
                  onClick={() => {
                    setActiveDoctorAndClinic(selectedDoc.id);
                    setSelectedDoc(null);
                  }}
                  className="flex-1"
                >
                  <Button size="lg" className="w-full rounded-full">
                    <Stethoscope className="h-4 w-4" />
                    Switch into Dr. {selectedDoc.lastName}’s Workbench
                  </Button>
                </Link>
                <Link to="/book-appointment" onClick={() => setSelectedDoc(null)}>
                  <Button size="lg" variant="secondary" className="rounded-full">
                    Book Consult
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
