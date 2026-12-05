import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  FlaskConical,
  Nfc,
  QrCode,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useCuraLivesStore } from "@/lib/curalives/store";
import { ConsentScope, UserRole } from "@/lib/curalives/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const Route = createFileRoute("/identity")({ component: IdentityPage });

const SCOPE_OPTIONS = [
  { id: "basic", flag: ConsentScope.BASIC_INFO, label: "Basic Info (Name, Age, Blood Group)" },
  { id: "history", flag: ConsentScope.CONSULTATION_HISTORY, label: "Consultation History" },
  { id: "rx", flag: ConsentScope.PRESCRIPTIONS, label: "Active Prescriptions" },
  { id: "labs", flag: ConsentScope.DIAGNOSTICS_REPORTS, label: "Diagnostics & Lab Reports" },
  { id: "allergies", flag: ConsentScope.ALLERGIES_CONDITIONS, label: "Allergies & Chronic Conditions" },
] as const;

function IdentityPage() {
  const patients = useCuraLivesStore((s) => s.patients);
  const prescriptions = useCuraLivesStore((s) => s.prescriptions);
  const diagnosticResults = useCuraLivesStore((s) => s.diagnosticResults);
  const grantConsent = useCuraLivesStore((s) => s.grantConsent);
  const revokeConsent = useCuraLivesStore((s) => s.revokeConsent);

  const patient = patients[0]!;
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedScopes, setSelectedScopes] = useState<string[]>(
    SCOPE_OPTIONS.map((o) => o.id),
  );
  const [declined, setDeclined] = useState(false);

  const toggleScope = (id: string) => {
    setSelectedScopes((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const computeMask = () =>
    SCOPE_OPTIONS.reduce(
      (mask, opt) => (selectedScopes.includes(opt.id) ? mask | opt.flag : mask),
      ConsentScope.NONE,
    );

  const handleAllow = () => {
    const mask = computeMask();
    const names = SCOPE_OPTIONS.filter((o) => selectedScopes.includes(o.id)).map((o) => o.label);
    grantConsent({
      patientId: patient.id,
      scopes: mask,
      actorId: "doctor-1",
      actorRole: UserRole.DOCTOR,
      actorName: "Dr. Aarav Sharma · Sunrise Clinic (NFC/QR)",
      purpose: "Today's OPD consultation via Care ID",
      dataAccessed: names,
      notes: "Temporary 2-hour scoped session",
    });
    setDeclined(false);
    setStep(4);
    toast.success("Scoped Care ID session authorized & logged in /consent.");
  };

  const handleDecline = () => {
    revokeConsent({
      patientId: patient.id,
      scopes: ConsentScope.NONE,
      actorId: "doctor-1",
      actorRole: UserRole.DOCTOR,
      actorName: "Dr. Aarav Sharma · Sunrise Clinic (NFC/QR)",
      purpose: "Care ID access request declined by patient",
    });
    setDeclined(true);
    toast.info("Access declined — zero health data revealed.");
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-14 space-y-6">
      {/* Mandatory Prototype Disclaimer */}
      <div className="flex items-center gap-3 rounded-2xl border border-mint/60 bg-mint-bg p-4 text-xs sm:text-sm text-navy">
        <FlaskConical className="h-5 w-5 shrink-0 text-teal" />
        <p>
          <strong>Prototype simulation:</strong> This is a Curalives identity prototype. Not a real
          ABHA/ABDM integration. Tags hold only an opaque reference — never clinical records.
        </p>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal">
          NFC &amp; QR CARE ID
        </p>
        <h1 className="font-editorial mt-2 text-3xl text-navy sm:text-5xl">
          Two physical doors. One consent layer.
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate">
          Tap an NFC card or scan a personal QR. CuraLives verifies identity, asks explicit scope,
          and opens a time-bound provider session.
        </p>
      </div>

      {/* Interactive 4-Step Simulation */}
      {step === 1 && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="water-glass rounded-3xl p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-teal">
                  CURALIVES CARE ID
                </span>
                <Nfc className="h-6 w-6 text-primary" />
              </div>
              <div className="mt-6 rounded-2xl bg-gradient-to-br from-navy via-primary to-teal p-6 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-bold">CuraLives</span>
                  <Nfc className="h-5 w-5 text-mint" />
                </div>
                <p className="mt-8 font-display text-lg font-semibold">
                  {patient.firstName} {patient.lastName}
                </p>
                <p className="text-xs text-white/75">Care Handle · cl://id/patient-1</p>
              </div>
            </div>
            <Button
              size="lg"
              onClick={() => setStep(2)}
              className="mt-6 w-full press-feedback rounded-full"
            >
              Start Tap / Scan Simulation
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <QrCode className="h-5 w-5 text-teal" />
                How Care ID works
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate">
              <p>1. Patient taps NFC card or presents personal offline QR.</p>
              <p>2. Identity verified without exposing raw clinical records on the card.</p>
              <p>3. Patient chooses exact consent checkboxes (no forced "accept all").</p>
              <p>4. Provider opens a temporary 2-hour scoped browser session.</p>
            </CardContent>
          </Card>
        </div>
      )}

      {step === 2 && (
        <Card className="water-glass">
          <CardContent className="pt-8 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint-bg text-teal">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="font-editorial text-3xl text-navy">Identity Verified</h2>
            <p className="text-sm text-slate">
              Care Handle verified for{" "}
              <strong className="text-navy">
                {patient.firstName} {patient.lastName}
              </strong>
              . Waiting for patient consent approval...
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Button variant="ghost" onClick={() => setStep(1)} className="rounded-full">
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button onClick={() => setStep(3)} className="rounded-full">
                Continue to Consent Request →
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg">Step 3 · Consent Required</CardTitle>
              <p className="mt-1 text-xs text-slate">
                Requester: <strong>Dr. Aarav Sharma · Sunrise Clinic</strong> · Purpose: Today’s
                consultation · Duration: Temporary · 2 hours
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setStep(2)}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {declined && (
              <div className="flex items-center gap-2 rounded-xl border border-emergency/30 bg-emergency/5 p-3 text-xs text-emergency">
                <XCircle className="h-4 w-4" />
                Request declined. Zero patient data was shared with the provider.
              </div>
            )}
            <div className="space-y-2">
              {SCOPE_OPTIONS.map((opt) => (
                <label
                  key={opt.id}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-grey bg-page px-4 py-3 text-sm text-navy"
                >
                  <input
                    type="checkbox"
                    checked={selectedScopes.includes(opt.id)}
                    onChange={() => toggleScope(opt.id)}
                    className="h-4 w-4 accent-teal"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
            <div className="flex flex-wrap justify-between gap-3 pt-2">
              <Button variant="ghost" onClick={handleDecline} className="rounded-full">
                Decline
              </Button>
              <Button onClick={handleAllow} className="rounded-full">
                <ShieldCheck className="h-4 w-4" />
                Allow Scoped Access
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-blue-tint p-4 text-xs sm:text-sm text-navy">
            <span className="inline-flex items-center gap-2 font-semibold">
              <Clock className="h-4 w-4 text-primary" />
              Temporary access · Expires in 2 hours · Scoped view for Dr. Aarav Sharma
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setStep(3)}>
                Edit Scope
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setStep(1);
                  toast.info("Temporary session ended.");
                }}
              >
                End session now
              </Button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {selectedScopes.includes("basic") && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Basic Info</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-slate space-y-1">
                  <p className="font-bold text-navy">
                    {patient.firstName} {patient.lastName}
                  </p>
                  <p>
                    {patient.age} yrs · {patient.gender} · Blood {patient.bloodGroup}
                  </p>
                </CardContent>
              </Card>
            )}
            {selectedScopes.includes("allergies") && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Allergies &amp; Conditions</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-1.5">
                  {patient.allergies.map((a) => (
                    <Badge key={a} variant="emergency">
                      {a}
                    </Badge>
                  ))}
                  {patient.chronicConditions.map((c) => (
                    <Badge key={c} variant="outline">
                      {c}
                    </Badge>
                  ))}
                </CardContent>
              </Card>
            )}
            {selectedScopes.includes("rx") && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Active Prescriptions</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-slate space-y-1">
                  {prescriptions
                    .filter((p) => p.patientId === patient.id)
                    .map((rx) => (
                      <p key={rx.id}>
                        <strong className="text-navy">
                          {rx.medicines.map((m) => m.medicineName).join(", ")}
                        </strong>{" "}
                        ({rx.status})
                      </p>
                    ))}
                </CardContent>
              </Card>
            )}
            {selectedScopes.includes("labs") && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Diagnostics Reports</CardTitle>
                </CardHeader>
                <CardContent className="text-xs text-slate space-y-1">
                  {diagnosticResults
                    .filter((r) => r.patientId === patient.id)
                    .map((r) => (
                      <p key={r.id}>
                        <strong className="text-navy">{r.testName}:</strong> {r.conclusion}
                      </p>
                    ))}
                </CardContent>
              </Card>
            )}
          </div>

          <div className="flex justify-end">
            <Link to="/consent">
              <Button variant="teal" className="rounded-full">
                Inspect Logged Audit Entry in /consent →
              </Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
