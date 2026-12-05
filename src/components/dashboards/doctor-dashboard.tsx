import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Activity,
  AlertOctagon,
  Cloud,
  Database,
  FileText,
  FlaskConical,
  HeartPulse,
  History,
  Mic,
  Pill,
  Receipt,
  RefreshCw,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { useCuraLivesStore } from "@/lib/curalives/store";
import { getDoctorWorkbenchSnapshot } from "@/lib/server/clinical-fns";
import { CareTimeline } from "@/components/curalives/care-timeline";
import { OpdQueuePanel } from "@/components/dashboards/doctor/opd-queue-panel";
import { SoapConsultStudio } from "@/components/dashboards/doctor/soap-consult-studio";
import { DiagnosticsTab, RxBuilderTab } from "@/components/dashboards/doctor/rx-and-diagnostics-tabs";
import { BillingReceiptTab } from "@/components/dashboards/doctor/billing-receipt-tab";
import { AiAgentCopilot } from "@/components/dashboards/doctor/ai-agent-copilot";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export function DoctorDashboard() {
  const patients = useCuraLivesStore((s) => s.patients);
  const opdQueue = useCuraLivesStore((s) => s.opdQueue);
  const selectedPatientId = useCuraLivesStore((s) => s.selectedPatientId);
  const careJourneyEvents = useCuraLivesStore((s) => s.careJourneyEvents);
  const clinicalEncounters = useCuraLivesStore((s) => s.clinicalEncounters);
  const healthRecords = useCuraLivesStore((s) => s.healthRecords);
  const isOfflineMode = useCuraLivesStore((s) => s.isOfflineMode);
  const pendingSyncCount = useCuraLivesStore((s) => s.pendingSyncCount);
  const setOfflineMode = useCuraLivesStore((s) => s.setOfflineMode);
  const syncPendingQueue = useCuraLivesStore((s) => s.syncPendingQueue);
  const updatePatientVitals = useCuraLivesStore((s) => s.updatePatientVitals);

  const [activeTab, setActiveTab] = useState("soap");
  const [dbBackend, setDbBackend] = useState<"pglite" | "neon" | "local">("local");

  useEffect(() => {
    let active = true;
    getDoctorWorkbenchSnapshot()
      .then((res) => {
        if (active && res.ok) {
          setDbBackend(res.dbSource);
        }
      })
      .catch(() => {
        // Offline / static fallback
      });
    return () => {
      active = false;
    };
  }, []);

  const activePatient =
    patients.find((p) => p.id === (selectedPatientId ?? "patient-1")) ?? patients[0]!;
  const activeQueueEntry =
    opdQueue.find((q) => q.patientId === activePatient.id) ?? opdQueue[0]!;

  const patientEvents = careJourneyEvents.filter((e) => e.patientId === activePatient.id);
  const patientEncounters = clinicalEncounters.filter((e) => e.patientId === activePatient.id);
  const patientRecords = healthRecords.filter((r) => r.patientId === activePatient.id);

  const handleQuickVitalBump = (field: "systolicBP" | "heartRate", delta: number) => {
    updatePatientVitals(activeQueueEntry.id, {
      [field]: activeQueueEntry.vitals[field] + delta,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-tint/40 via-page to-page pb-12">
      {/* Top Clinical Operational Context Bar */}
      <div className="border-b border-grey/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-navy px-3 py-1 text-xs font-bold text-white">
              Doctor OS Lite · Workbench
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-grey bg-page px-3 py-1 text-xs font-medium text-navy">
              <Database className="h-3.5 w-3.5 text-teal" />
              Persistence: {dbBackend === "neon" ? "Neon Postgres" : dbBackend === "pglite" ? "Embedded PGLite + Local" : "Offline Local"}
            </span>
            {activeQueueEntry.consentVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-mint-bg px-2.5 py-1 text-[11px] font-semibold text-teal">
                <ShieldCheck className="h-3.5 w-3.5" />
                DPDP Consent Logged
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (isOfflineMode) {
                  syncPendingQueue();
                  toast.success("Synced offline clinical buffer to server.");
                } else {
                  setOfflineMode(true);
                  toast.warning("Offline OPD simulation enabled — writes buffer locally.");
                }
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                isOfflineMode
                  ? "border-amber-300 bg-amber-50 text-amber-900"
                  : "border-grey bg-white text-navy hover:bg-blue-tint",
              )}
            >
              {isOfflineMode ? (
                <>
                  <WifiOff className="h-3.5 w-3.5" />
                  Offline ({pendingSyncCount} queued) · Tap to Sync
                </>
              ) : (
                <>
                  <Cloud className="h-3.5 w-3.5 text-teal" />
                  Simulate Offline OPD
                </>
              )}
            </button>

            <Link to="/dashboard/pharmacy">
              <Button size="sm" variant="secondary" className="h-8 rounded-full text-xs">
                Pharmacy Queue →
              </Button>
            </Link>
            <Link to="/dashboard/patient">
              <Button size="sm" variant="ghost" className="h-8 rounded-full text-xs">
                Patient View
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Main 3-Column Clinical Grid */}
      <div className="mx-auto grid max-w-[1440px] gap-6 px-4 pt-6 sm:px-6 lg:grid-cols-12">
        {/* Left Column: Doctor Context + OPD Queue */}
        <div className="lg:col-span-4 xl:col-span-3">
          <OpdQueuePanel />
        </div>

        {/* Center Column: 2-Second Patient Context + 5 Clinical Tabs */}
        <div className="space-y-5 lg:col-span-8 xl:col-span-6">
          {/* Wikipedia-style 2-Second Patient Identity & Safety Banner */}
          <Card className="water-glass border-white/90">
            <CardContent className="pt-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-teal font-display text-lg font-bold text-white">
                    {activePatient.firstName[0]}
                    {activePatient.lastName[0]}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="font-display text-xl font-bold text-navy sm:text-2xl">
                        {activePatient.firstName} {activePatient.lastName}
                      </h1>
                      <Badge variant="navy">Token #{activeQueueEntry.tokenNumber}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-slate sm:text-sm">
                      {activePatient.age} yrs ·{" "}
                      {activePatient.gender === "male"
                        ? "Male"
                        : activePatient.gender === "female"
                          ? "Female"
                          : "Other"}{" "}
                      · Blood Group {activePatient.bloodGroup} · {activePatient.contact.phone}
                    </p>
                  </div>
                </div>

                {/* Allergy Safety Callout */}
                <div className="flex flex-wrap gap-1.5">
                  {activePatient.allergies.length > 0 ? (
                    activePatient.allergies.map((allergy) => (
                      <Badge key={allergy} variant="emergency" className="gap-1">
                        <AlertOctagon className="h-3 w-3" />
                        Allergy: {allergy}
                      </Badge>
                    ))
                  ) : (
                    <Badge variant="mint">No Known Allergies</Badge>
                  )}
                </div>
              </div>

              {/* Quick Vitals Strip + Chronic Conditions */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-grey bg-white/90 px-3 py-1 text-xs font-semibold text-navy">
                  <HeartPulse className="h-3.5 w-3.5 text-primary" />
                  BP {activeQueueEntry.vitals.systolicBP}/{activeQueueEntry.vitals.diastolicBP} mmHg
                  <button
                    type="button"
                    aria-label="Decrease systolic BP"
                    onClick={() => handleQuickVitalBump("systolicBP", -2)}
                    className="ml-1 rounded px-1 text-slate hover:bg-blue-tint"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    aria-label="Increase systolic BP"
                    onClick={() => handleQuickVitalBump("systolicBP", 2)}
                    className="rounded px-1 text-slate hover:bg-blue-tint"
                  >
                    +
                  </button>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-grey bg-white/90 px-3 py-1 text-xs font-semibold text-navy">
                  <Activity className="h-3.5 w-3.5 text-teal" />
                  HR {activeQueueEntry.vitals.heartRate} bpm
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-grey bg-white/90 px-3 py-1 text-xs font-semibold text-navy">
                  SpO2 {activeQueueEntry.vitals.spo2}%
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-grey bg-white/90 px-3 py-1 text-xs font-semibold text-navy">
                  Temp {activeQueueEntry.vitals.temperatureF}°F
                </span>

                {activeQueueEntry.vitals.randomGlucoseMgDl && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-grey bg-white/90 px-3 py-1 text-xs font-semibold text-navy">
                    RBS {activeQueueEntry.vitals.randomGlucoseMgDl} mg/dL
                  </span>
                )}
              </div>

              {activePatient.chronicConditions.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="font-semibold text-slate">Conditions:</span>
                  {activePatient.chronicConditions.map((c) => (
                    <Badge key={c} variant="outline" className="bg-white/80">
                      {c}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 5 Clinical Workbench Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 rounded-2xl border border-grey bg-white p-1.5">
              <TabsTrigger value="soap" className="gap-1.5 rounded-xl text-xs sm:text-sm">
                <Mic className="h-3.5 w-3.5" />
                AI Consult &amp; SOAP
              </TabsTrigger>
              <TabsTrigger value="rx" className="gap-1.5 rounded-xl text-xs sm:text-sm">
                <Pill className="h-3.5 w-3.5" />
                Rx &amp; Pharmacy
              </TabsTrigger>
              <TabsTrigger value="labs" className="gap-1.5 rounded-xl text-xs sm:text-sm">
                <FlaskConical className="h-3.5 w-3.5" />
                Diagnostics
              </TabsTrigger>
              <TabsTrigger value="billing" className="gap-1.5 rounded-xl text-xs sm:text-sm">
                <Receipt className="h-3.5 w-3.5" />
                Billing &amp; Receipt
              </TabsTrigger>
              <TabsTrigger value="history" className="gap-1.5 rounded-xl text-xs sm:text-sm">
                <History className="h-3.5 w-3.5" />
                History &amp; Timeline
              </TabsTrigger>
            </TabsList>

            <TabsContent value="soap">
              <SoapConsultStudio
                patient={activePatient}
                queueEntry={activeQueueEntry}
                onApprovedSwitchToRx={() => setActiveTab("rx")}
              />
            </TabsContent>

            <TabsContent value="rx">
              <RxBuilderTab patient={activePatient} queueEntry={activeQueueEntry} />
            </TabsContent>

            <TabsContent value="labs">
              <DiagnosticsTab patient={activePatient} queueEntry={activeQueueEntry} />
            </TabsContent>

            <TabsContent value="billing">
              <BillingReceiptTab patient={activePatient} queueEntry={activeQueueEntry} />
            </TabsContent>

            <TabsContent value="history" className="space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FileText className="h-4 w-4 text-primary" />
                    Prior Approved Encounters ({patientEncounters.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {patientEncounters.length === 0 ? (
                    <p className="text-xs text-slate">No prior encounters recorded for this patient yet.</p>
                  ) : (
                    patientEncounters.map((enc) => (
                      <div key={enc.id} className="rounded-2xl border border-grey bg-page p-4 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-navy">{enc.diagnosis}</span>
                          <Badge variant="mint">Signed · {enc.approvedBy}</Badge>
                        </div>
                        <p className="mt-2 text-slate">
                          <strong>Plan:</strong> {enc.soap.plan}
                        </p>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <RefreshCw className="h-4 w-4 text-teal" />
                    Longitudinal Care Timeline
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {patientEvents.length === 0 ? (
                    <p className="text-xs text-slate">No longitudinal events yet.</p>
                  ) : (
                    <CareTimeline events={patientEvents} compact />
                  )}
                </CardContent>
              </Card>

              {patientRecords.length > 0 && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Attached Health Records</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {patientRecords.map((rec) => (
                      <div key={rec.id} className="rounded-xl border border-grey p-3 text-xs">
                        <p className="font-semibold text-navy">{rec.title}</p>
                        <p className="text-slate">{rec.description} · {rec.recordedBy}</p>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Column: AI Agent Copilot + Follow-up Scheduler */}
        <div className="lg:col-span-12 xl:col-span-3">
          <AiAgentCopilot patient={activePatient} queueEntry={activeQueueEntry} />
        </div>
      </div>
    </div>
  );
}
