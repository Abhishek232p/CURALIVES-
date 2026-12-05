import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Pill,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { checkAllergyInteractions, recommendDiagnosticTestsForPatient } from "@/lib/ai";
import { useCuraLivesStore } from "@/lib/curalives/store";
import {
  MedicineFrequency,
  type OpdQueueEntry,
  type Patient,
  type PrescriptionMedicine,
} from "@/lib/curalives/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const FREQ_OPTIONS: Array<{ value: MedicineFrequency; label: string; perDay: number }> = [
  { value: MedicineFrequency.ONCE_DAILY, label: "1-0-0 (Once daily)", perDay: 1 },
  { value: MedicineFrequency.TWICE_DAILY, label: "1-0-1 (Twice daily)", perDay: 2 },
  { value: MedicineFrequency.THRICE_DAILY, label: "1-1-1 (Thrice daily)", perDay: 3 },
  { value: MedicineFrequency.BEDTIME, label: "0-0-1 (Bedtime)", perDay: 1 },
  { value: MedicineFrequency.BEFORE_FOOD, label: "Before food", perDay: 1 },
  { value: MedicineFrequency.AFTER_FOOD, label: "After food", perDay: 1 },
  { value: MedicineFrequency.AS_NEEDED, label: "SOS (As needed)", perDay: 1 },
];

export function RxBuilderTab({
  patient,
  queueEntry,
}: {
  patient: Patient;
  queueEntry: OpdQueueEntry;
}) {
  const medicines = useCuraLivesStore((s) => s.medicines);
  const pharmacies = useCuraLivesStore((s) => s.pharmacies);
  const activeDoctorId = useCuraLivesStore((s) => s.activeDoctorId);
  const createFullPrescription = useCuraLivesStore((s) => s.createFullPrescription);
  const logAgentTrace = useCuraLivesStore((s) => s.logAgentTrace);
  const prescriptions = useCuraLivesStore((s) => s.prescriptions);

  const [selectedMedId, setSelectedMedId] = useState(medicines[0]?.id ?? "medicine-1");
  const [customMedName, setCustomMedName] = useState("");
  const [dosage, setDosage] = useState("1 tablet");
  const [frequency, setFrequency] = useState<MedicineFrequency>(MedicineFrequency.TWICE_DAILY);
  const [durationDays, setDurationDays] = useState("14");
  const [instructions, setInstructions] = useState("");
  const [pharmacyId, setPharmacyId] = useState(pharmacies[0]?.id ?? "pharmacy-1");
  const [diagnosis, setDiagnosis] = useState(queueEntry.chiefComplaint);
  const [advice, setAdvice] = useState("Maintain hydration, balanced low-GI meals, and monitor symptoms.");
  const [draftMeds, setDraftMeds] = useState<PrescriptionMedicine[]>([]);

  const allergyAudit = useMemo(
    () =>
      checkAllergyInteractions({
        patient,
        draftMedicines: draftMeds,
        catalog: medicines,
      }),
    [patient, draftMeds, medicines],
  );

  const handleAddMedicine = () => {
    const days = Math.max(1, Number(durationDays) || 7);
    const freqMeta = FREQ_OPTIONS.find((f) => f.value === frequency);
    const catalogMed = medicines.find((m) => m.id === selectedMedId);
    const name = customMedName.trim() || catalogMed?.name || "Medicine";
    const id = customMedName.trim() ? `custom-${Date.now()}` : catalogMed?.id ?? "medicine-1";

    const nextMed: PrescriptionMedicine = {
      medicineId: id,
      medicineName: name,
      quantity: (freqMeta?.perDay ?? 1) * days,
      dosage: dosage || "1 tablet",
      frequency,
      durationDays: days,
      instructions: instructions.trim() || undefined,
      beforeFood: frequency === MedicineFrequency.BEFORE_FOOD,
      afterFood: frequency === MedicineFrequency.AFTER_FOOD,
      bedtime: frequency === MedicineFrequency.BEDTIME,
      refillAllowed: false,
      pricePerUnit: catalogMed ? Math.round((catalogMed.defaultPrice ?? 150) / 15) : 12,
    };

    const nextList = [...draftMeds, nextMed];
    setDraftMeds(nextList);
    setCustomMedName("");
    setInstructions("");

    const check = checkAllergyInteractions({
      patient,
      draftMedicines: nextList,
      catalog: medicines,
    });
    logAgentTrace({
      patientId: patient.id,
      doctorId: activeDoctorId,
      toolName: "check_allergy_interactions",
      riskLevel: check.safe ? "low" : "gated",
      inputSummary: `Checked ${name} against ${patient.allergies.join(", ") || "no allergies"}`,
      outputSummary: check.safe
        ? "Zero known drug-allergy conflicts detected."
        : `FLAGGED ${check.alerts.length} allergy warning(s): ${check.alerts[0]?.allergen}`,
      humanApprovalRequired: true,
      approvedByDoctor: false,
    });
  };

  const handleIssuePrescription = () => {
    if (draftMeds.length === 0) {
      toast.error("Add at least one medicine to issue a prescription.");
      return;
    }
    if (!diagnosis.trim()) {
      toast.error("Enter a clinical diagnosis before issuing.");
      return;
    }

    const rx = createFullPrescription({
      patientId: patient.id,
      doctorId: activeDoctorId,
      appointmentId: queueEntry.appointmentId,
      pharmacyId,
      diagnosis,
      chiefComplaint: queueEntry.chiefComplaint,
      advice,
      medicines: draftMeds,
    });

    logAgentTrace({
      patientId: patient.id,
      doctorId: activeDoctorId,
      toolName: "prepare_prescription_draft",
      riskLevel: "gated",
      inputSummary: `Issued Rx ${rx.id} (${draftMeds.length} medicines)`,
      outputSummary: `Routed to ${pharmacies.find((p) => p.id === pharmacyId)?.name ?? "Pharmacy"} in Created status.`,
      humanApprovalRequired: true,
      approvedByDoctor: true,
    });

    setDraftMeds([]);
    toast.success(`Prescription ${rx.id} issued & routed to Pharmacy Dashboard!`);
  };

  const patientRxs = prescriptions.filter((p) => p.patientId === patient.id);

  return (
    <div className="space-y-4">
      {!allergyAudit.safe && (
        <div
          role="alert"
          className="rounded-2xl border border-emergency/30 bg-emergency/5 p-4 text-sm text-navy"
        >
          <p className="flex items-center gap-2 font-bold text-emergency">
            <ShieldAlert className="h-4 w-4" />
            Allergy Safety Flag — Clinician Review Required
          </p>
          {allergyAudit.alerts.map((a) => (
            <p key={a.medicineName} className="mt-1 text-xs text-navy">
              <strong>{a.medicineName}</strong> ({a.allergen}): {a.guidance}
            </p>
          ))}
        </div>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Pill className="h-4 w-4 text-teal" />
            Prescription Builder (Doctor-Issued)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="rx-med">Select from formulary</Label>
              <Select value={selectedMedId} onValueChange={setSelectedMedId}>
                <SelectTrigger id="rx-med" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {medicines.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name} ({m.strength}) — {m.genericName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="rx-custom">Or custom medicine name (e.g. Amoxicillin 500)</Label>
              <Input
                id="rx-custom"
                value={customMedName}
                onChange={(e) => setCustomMedName(e.target.value)}
                placeholder="Optional custom salt/brand"
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <Label htmlFor="rx-dosage">Dosage</Label>
              <Input
                id="rx-dosage"
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                className="mt-1"
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="rx-freq">Frequency</Label>
              <Select
                value={frequency}
                onValueChange={(v) => setFrequency(v as MedicineFrequency)}
              >
                <SelectTrigger id="rx-freq" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FREQ_OPTIONS.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="rx-days">Days</Label>
              <Input
                id="rx-days"
                type="number"
                min={1}
                max={180}
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                className="mt-1"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[200px] flex-1">
              <Label htmlFor="rx-inst">Special instructions</Label>
              <Input
                id="rx-inst"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="e.g. Take with lukewarm water"
                className="mt-1"
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={handleAddMedicine}
              className="press-feedback rounded-full"
            >
              <Plus className="h-4 w-4" />
              Add medicine
            </Button>
          </div>

          {draftMeds.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-grey bg-page p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-teal">
                Draft Rx Items ({draftMeds.length})
              </p>
              {draftMeds.map((m, idx) => (
                <div
                  key={`${m.medicineId}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-navy">
                      {m.medicineName} · {m.dosage}
                    </p>
                    <p className="text-slate">
                      {m.frequency.replace(/_/g, " ")} · {m.durationDays} days ({m.quantity} units)
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${m.medicineName}`}
                    onClick={() =>
                      setDraftMeds((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded-lg p-1.5 text-slate hover:bg-blue-tint hover:text-emergency"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="rx-dx">Prescription Diagnosis *</Label>
              <Input
                id="rx-dx"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="rx-pharm">Route to Partner Pharmacy</Label>
              <Select value={pharmacyId} onValueChange={setPharmacyId}>
                <SelectTrigger id="rx-pharm" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {pharmacies.map((ph) => (
                    <SelectItem key={ph.id} value={ph.id}>
                      {ph.name} ({ph.address.city})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="rx-advice">Clinical Advice</Label>
            <Textarea
              id="rx-advice"
              rows={2}
              value={advice}
              onChange={(e) => setAdvice(e.target.value)}
              className="mt-1 text-xs"
            />
          </div>

          <Button
            type="button"
            size="lg"
            onClick={handleIssuePrescription}
            className="press-feedback w-full rounded-full"
          >
            <Send className="h-4 w-4" />
            Issue Signed Prescription &amp; Route to Pharmacy
          </Button>
        </CardContent>
      </Card>

      {patientRxs.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Patient Prescriptions ({patientRxs.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {patientRxs.map((rx) => (
              <div
                key={rx.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-grey p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-navy">
                    {rx.medicines.map((m) => m.medicineName).join(", ")}
                  </p>
                  <p className="text-slate">{rx.diagnosis}</p>
                </div>
                <Badge variant="mint">{rx.status.replace(/_/g, " ")}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export function DiagnosticsTab({
  patient,
  queueEntry,
}: {
  patient: Patient;
  queueEntry: OpdQueueEntry;
}) {
  const diagnosticTests = useCuraLivesStore((s) => s.diagnosticTests);
  const diagnosticResults = useCuraLivesStore((s) => s.diagnosticResults);
  const labs = useCuraLivesStore((s) => s.labs);
  const activeDoctorId = useCuraLivesStore((s) => s.activeDoctorId);
  const scheduleDiagnostic = useCuraLivesStore((s) => s.scheduleDiagnostic);
  const logAgentTrace = useCuraLivesStore((s) => s.logAgentTrace);

  const recommended = useMemo(
    () =>
      recommendDiagnosticTestsForPatient({
        patient,
        chiefComplaint: queueEntry.chiefComplaint,
        catalog: diagnosticTests,
      }),
    [patient, queueEntry.chiefComplaint, diagnosticTests],
  );

  const patientResults = diagnosticResults.filter((r) => r.patientId === patient.id);

  const handleOrderTest = (testId: string) => {
    const test = diagnosticTests.find((t) => t.id === testId);
    if (!test) return;
    const lab = labs[0]!;
    scheduleDiagnostic({
      patientId: patient.id,
      doctorId: activeDoctorId,
      prescribedBy: "Doctor OS Workbench",
      labId: lab.id,
      testIds: [test.id],
      tests: [{ testId: test.id, testName: test.name, price: test.defaultPrice }],
      clinicalIndication: queueEntry.chiefComplaint,
      appointmentDate: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
      sampleCollectionType: test.homeCollectionAvailable ? "home" : "lab",
      totalAmount: test.defaultPrice,
      finalAmount: test.defaultPrice,
      paymentStatus: "pending",
    });

    logAgentTrace({
      patientId: patient.id,
      doctorId: activeDoctorId,
      toolName: "suggest_diagnostics_panel",
      riskLevel: "gated",
      inputSummary: `Clinician ordered ${test.name}`,
      outputSummary: `Scheduled with ${lab.name} (${test.homeCollectionAvailable ? "Home sample" : "Lab visit"}).`,
      humanApprovalRequired: true,
      approvedByDoctor: true,
    });

    toast.success(`${test.name} ordered & added to Diagnostics Hub.`);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <FlaskConical className="h-4 w-4 text-teal" />
            AI-Suggested Diagnostic Orders (Clinician Decides)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {recommended.map(({ test, reason, priority }) => (
            <div
              key={test.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-grey bg-page p-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-sm text-navy">{test.name}</p>
                  <Badge variant={priority === "urgent" ? "emergency" : "navy"}>
                    {priority}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate">{reason}</p>
                <p className="mt-1 text-[11px] font-medium text-teal">
                  ₹{test.defaultPrice} · TAT {test.reportTurnaroundTime}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="teal"
                onClick={() => handleOrderTest(test.id)}
                className="rounded-full"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Order test
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Recent Lab Results</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {patientResults.length === 0 ? (
            <p className="text-xs text-slate">No historical lab reports on file for this patient yet.</p>
          ) : (
            patientResults.map((res) => (
              <div key={res.id} className="rounded-2xl border border-grey p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-sm text-navy">{res.testName}</p>
                  <span className="text-[11px] text-slate">{res.interpretedBy}</span>
                </div>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-grey text-slate">
                        <th className="py-1.5 pr-3">Parameter</th>
                        <th className="py-1.5 pr-3">Value</th>
                        <th className="py-1.5 pr-3">Ref. Range</th>
                        <th className="py-1.5">Flag</th>
                      </tr>
                    </thead>
                    <tbody>
                      {res.results.map((row) => (
                        <tr key={row.parameter} className="border-b border-grey/50 last:border-0">
                          <td className="py-1.5 pr-3 font-medium text-navy">{row.parameter}</td>
                          <td className="py-1.5 pr-3 font-bold text-navy">
                            {row.value} {row.unit}
                          </td>
                          <td className="py-1.5 pr-3 text-slate">{row.referenceRange || "—"}</td>
                          <td className="py-1.5">
                            <Badge variant={row.status === "normal" ? "mint" : "warning"}>
                              {row.status !== "normal" && <AlertTriangle className="mr-1 h-3 w-3" />}
                              {row.status ?? "normal"}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
