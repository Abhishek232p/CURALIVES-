import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import * as SwitchPrimitives from "@radix-ui/react-switch";
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Stethoscope,
} from "lucide-react";
import { useCuraLivesStore } from "@/lib/curalives/store";
import { FollowUpStatus } from "@/lib/curalives/types";
import { CareTimeline } from "@/components/curalives/care-timeline";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const NEXT_STEPS = [
  {
    id: "routine-4w",
    title: "Continue routine follow-up in 4 weeks",
    detail: "Maintain current dosage and recheck vitals + fasting glucose at next visit.",
    addDays: 28,
  },
  {
    id: "repeat-2w",
    title: "Repeat diagnostic test in 2 weeks & review",
    detail: "Verify HbA1c / Lipid response after adherence reinforcement.",
    addDays: 14,
  },
  {
    id: "escalate",
    title: "Escalate to specialist consultation",
    detail: "Route longitudinal summary to Cardiology / Endocrinology specialist.",
    addDays: 7,
  },
  {
    id: "discharge",
    title: "Consider discharge if clinically stable",
    detail: "Transition patient to self-monitored CuraLives Pocket reminders.",
    addDays: 30,
  },
] as const;

export function FollowUpPage() {
  const followUps = useCuraLivesStore((s) => s.followUps);
  const doctors = useCuraLivesStore((s) => s.doctors);
  const diagnosticResults = useCuraLivesStore((s) => s.diagnosticResults);
  const careJourneyEvents = useCuraLivesStore((s) => s.careJourneyEvents);
  const updateFollowUpNextStep = useCuraLivesStore((s) => s.updateFollowUpNextStep);
  const updateFollowUpStatus = useCuraLivesStore((s) => s.updateFollowUpStatus);

  const activeFollowUp = followUps[0];
  const doctor = activeFollowUp
    ? doctors.find((d) => d.id === activeFollowUp.doctorId)
    : doctors[0];

  const [appRem, setAppRem] = useState(true);
  const [emailRem, setEmailRem] = useState(true);
  const [waRem, setWaRem] = useState(false);
  const [selectedStep, setSelectedStep] = useState<string>("routine-4w");

  const patientEvents = careJourneyEvents.filter((e) => e.patientId === "patient-1");

  const handleSelectStep = (step: (typeof NEXT_STEPS)[number]) => {
    setSelectedStep(step.id);
    if (!activeFollowUp) return;
    const nextDate = new Date(Date.now() + step.addDays * 86400000).toISOString().slice(0, 10);
    updateFollowUpNextStep(activeFollowUp.id, `${step.title} — ${step.detail}`, nextDate);
    toast.success(`Care step updated (${nextDate}).`);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal">
          CONTINUITY OF CARE
        </p>
        <h1 className="font-editorial mt-2 text-3xl text-navy sm:text-5xl">
          Follow-up &amp; Care Loop Closure
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate">
          This is not a one-time visit. Follow-ups keep patients and clinicians connected between
          consultations.
        </p>
      </div>

      {activeFollowUp && (
        <Card className="water-glass border-primary/20">
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-navy text-white">
                  <CalendarClock className="h-6 w-6 text-mint" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-navy">
                      {activeFollowUp.title}
                    </h2>
                    <Badge variant="mint">{activeFollowUp.status}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate">
                    Scheduled: <strong className="text-navy">{activeFollowUp.scheduledDate}</strong>{" "}
                    · {doctor ? `Dr. ${doctor.firstName} ${doctor.lastName}` : "Dr. Aarav Sharma"}
                  </p>
                  {activeFollowUp.description && (
                    <p className="mt-2 text-sm text-navy/85">{activeFollowUp.description}</p>
                  )}
                </div>
              </div>
              {activeFollowUp.status !== FollowUpStatus.COMPLETED && (
                <Button
                  type="button"
                  variant="teal"
                  onClick={() => {
                    updateFollowUpStatus({
                      followUpId: activeFollowUp.id,
                      status: FollowUpStatus.COMPLETED,
                      completedNotes: "Reviewed and closed from continuity plan.",
                    });
                    toast.success("Follow-up marked completed.");
                  }}
                  className="rounded-full"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Mark Completed
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Simulated Reminder Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-base">
              <span className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-teal" />
                Reminder Channels
              </span>
              <Badge variant="outline">Simulated</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { id: "rem-app", label: "App Push Notification", checked: appRem, set: setAppRem },
              { id: "rem-email", label: "Email Summary Reminder", checked: emailRem, set: setEmailRem },
              { id: "rem-wa", label: "WhatsApp Follow-up Alert", checked: waRem, set: setWaRem },
            ].map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-grey px-4 py-3"
              >
                <label htmlFor={item.id} className="text-sm font-medium text-navy cursor-pointer">
                  {item.label}
                </label>
                <SwitchPrimitives.Root
                  id={item.id}
                  checked={item.checked}
                  onCheckedChange={(v) => {
                    item.set(v);
                    toast.info(`${item.label} ${v ? "enabled" : "paused"} (simulated).`);
                  }}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors",
                    item.checked ? "bg-teal" : "bg-grey",
                  )}
                >
                  <SwitchPrimitives.Thumb
                    className={cn(
                      "pointer-events-none block h-5 w-5 rounded-full bg-white shadow transition-transform",
                      item.checked ? "translate-x-5" : "translate-x-0",
                    )}
                  />
                </SwitchPrimitives.Root>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Doctor Review & Diagnostic Links */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardCheck className="h-4 w-4 text-primary" />
              What to Check at This Visit
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <ul className="space-y-2 text-navy/90">
              <li className="flex items-start gap-2">
                <Stethoscope className="mt-0.5 h-4 w-4 text-teal shrink-0" />
                Review home fasting glucose &amp; morning blood pressure log
              </li>
              <li className="flex items-start gap-2">
                <FileText className="mt-0.5 h-4 w-4 text-teal shrink-0" />
                Correlate HbA1c (7.4%) &amp; Lipid Profile LDL (158 mg/dL)
              </li>
            </ul>
            <div className="pt-2">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate">
                Linked Lab Reports ({diagnosticResults.length})
              </p>
              <div className="flex flex-wrap gap-2">
                {diagnosticResults.map((res) => (
                  <Link key={res.id} to="/diagnostics">
                    <Badge variant="navy" className="cursor-pointer hover:bg-primary hover:text-white">
                      {res.testName} →
                    </Badge>
                  </Link>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Next Care Step */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Next Care Step (Clinician Plan)</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {NEXT_STEPS.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => handleSelectStep(st)}
              className={cn(
                "rounded-2xl border p-4 text-left transition-colors",
                selectedStep === st.id
                  ? "border-primary bg-blue-tint/50"
                  : "border-grey bg-white hover:border-teal",
              )}
            >
              <p className="font-display text-sm font-bold text-navy">{st.title}</p>
              <p className="mt-1 text-xs text-slate">{st.detail}</p>
            </button>
          ))}
        </CardContent>
      </Card>

      {/* Overall Timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Overall Care Continuity Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <CareTimeline events={patientEvents} compact />
        </CardContent>
      </Card>
    </div>
  );
}
