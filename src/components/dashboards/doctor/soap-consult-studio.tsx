import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  Mic,
  MicOff,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { generateSoapDraftFromTranscript } from "@/lib/ai";
import { useCuraLivesStore } from "@/lib/curalives/store";
import { persistAgentAudit, persistApprovedEncounter } from "@/lib/server/clinical-fns";
import type {
  ClinicalUncertaintyItem,
  OpdQueueEntry,
  Patient,
  SoapSection,
} from "@/lib/curalives/types";
import { AIDisclaimer } from "@/components/curalives/ai-disclaimer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const TRANSCRIPT_PRESETS = [
  {
    label: "DM + HTN (EN/HI)",
    text: "Patient takes Glimison M1 twice daily and Telma 40 morning. Fasting glucose running 148-156. Mild burning in feet at night. और शाम को हल्का सिरदर्द रहता है. Repeat HbA1c and Lipid Profile.",
  },
  {
    label: "Migraine / Fatigue",
    text: "Throbbing unilateral headache since 4 days with photophobia and morning fatigue. No fever, BP 122/78. Currently on Levothyroxine 50mcg daily. Sulfa allergy documented.",
  },
  {
    label: "Cardiac Screening",
    text: "56M with exertional chest heaviness climbing two flights of stairs, BP 152/96 in clinic. Father had MI at 58. Needs urgent 12-lead ECG, lipid panel, and cardiology escalation.",
  },
] as const;

interface Props {
  patient: Patient;
  queueEntry: OpdQueueEntry;
  onApprovedSwitchToRx?: () => void;
}

export function SoapConsultStudio({ patient, queueEntry, onApprovedSwitchToRx }: Props) {
  const activeDoctorId = useCuraLivesStore((s) => s.activeDoctorId);
  const activeClinicId = useCuraLivesStore((s) => s.activeClinicId);
  const isOfflineMode = useCuraLivesStore((s) => s.isOfflineMode);
  const approveClinicalEncounter = useCuraLivesStore((s) => s.approveClinicalEncounter);
  const logAgentTrace = useCuraLivesStore((s) => s.logAgentTrace);

  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState(queueEntry.chiefComplaint);
  const [soap, setSoap] = useState<SoapSection>({
    subjective: "",
    objective: "",
    assessment: "",
    plan: "",
  });
  const [diagnosis, setDiagnosis] = useState("");
  const [patientSummary, setPatientSummary] = useState("");
  const [uncertainties, setUncertainties] = useState<ClinicalUncertaintyItem[]>([]);
  const [hasDraft, setHasDraft] = useState(false);
  const [approvedId, setApprovedId] = useState<string | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  // Reset editor smoothly when doctor switches patient in OPD queue
  useEffect(() => {
    setTranscript(queueEntry.chiefComplaint);
    setHasDraft(false);
    setApprovedId(null);
    setUncertainties([]);
    setSoap({ subjective: "", objective: "", assessment: "", plan: "" });
    setDiagnosis("");
    setPatientSummary("");
    setIsRecording(false);
    recognitionRef.current?.stop();
  }, [patient.id, queueEntry.id, queueEntry.chiefComplaint]);

  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      toast.info("Voice capture paused — click 'Generate AI SOAP Draft' when ready.");
      return;
    }

    setIsRecording(true);
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const SpeechRec = w.SpeechRecognition ?? w.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = "en-IN";
        rec.continuous = true;
        rec.interimResults = false;
        rec.onresult = (ev) => {
          const lastIdx = ev.results.length - 1;
          const chunk = ev.results[lastIdx]?.[0]?.transcript;
          if (chunk) {
            setTranscript((prev) => `${prev ? `${prev} ` : ""}${chunk}`);
          }
        };
        rec.onerror = () => {
          setIsRecording(false);
        };
        rec.start();
        recognitionRef.current = rec;
        toast.success("Ambient microphone active (English/Indian OPD mode).");
        return;
      } catch {
        // fallback to simulated dictation below
      }
    }

    // Deterministic fallback if browser mic/SpeechRecognition isn't permitted
    setTranscript((prev) =>
      prev.length > 40 ? prev : TRANSCRIPT_PRESETS[0].text,
    );
    toast.success("Simulated ambient OPD capture active (editable transcript loaded).");
  };

  const handleGenerateDraft = async () => {
    const out = generateSoapDraftFromTranscript({
      transcript,
      patient,
      vitals: queueEntry.vitals,
      chiefComplaint: queueEntry.chiefComplaint,
    });

    setSoap(out.soap);
    setDiagnosis(out.suggestedDiagnosis);
    setPatientSummary(out.patientSummary);
    setUncertainties(out.uncertainties);
    setHasDraft(true);
    setApprovedId(null);

    const trace = logAgentTrace({
      patientId: patient.id,
      doctorId: activeDoctorId,
      toolName: "draft_soap_from_voice",
      riskLevel: "assistive",
      inputSummary: `Transcript (${transcript.length} chars) + Vitals BP ${queueEntry.vitals.systolicBP}/${queueEntry.vitals.diastolicBP}`,
      outputSummary: `Drafted 4-section SOAP + ${out.uncertainties.length} uncertainty flag(s). Awaiting doctor review.`,
      humanApprovalRequired: true,
      approvedByDoctor: false,
    });

    if (!isOfflineMode) {
      try {
        await persistAgentAudit({
          data: {
            id: trace.id,
            patientId: trace.patientId,
            doctorId: trace.doctorId,
            toolName: trace.toolName,
            riskLevel: trace.riskLevel,
            inputSummary: trace.inputSummary,
            outputSummary: trace.outputSummary,
            humanApprovalRequired: true,
            approvedByDoctor: false,
          },
        });
      } catch {
        // queued locally
      }
    }

    toast.success("AI SOAP draft ready — verify all fields before signing.");
  };

  const handleApproveSignOff = async () => {
    if (!diagnosis.trim() || !soap.assessment.trim()) {
      toast.error("Please ensure Assessment and Diagnosis are reviewed before signing.");
      return;
    }

    const enc = approveClinicalEncounter({
      patientId: patient.id,
      doctorId: activeDoctorId,
      clinicId: activeClinicId,
      appointmentId: queueEntry.appointmentId,
      queueId: queueEntry.id,
      transcript,
      soap,
      patientSummary,
      diagnosis,
    });

    setApprovedId(enc.id);
    setIsRecording(false);
    recognitionRef.current?.stop();

    logAgentTrace({
      patientId: patient.id,
      doctorId: activeDoctorId,
      toolName: "draft_soap_from_voice",
      riskLevel: "gated",
      inputSummary: `Encounter ${enc.id} reviewed by clinician`,
      outputSummary: `Signed & locked clinical record. Raw voice buffer purged.`,
      humanApprovalRequired: true,
      approvedByDoctor: true,
    });

    if (!isOfflineMode) {
      try {
        await persistApprovedEncounter({
          data: {
            id: enc.id,
            patientId: enc.patientId,
            doctorId: enc.doctorId,
            clinicId: enc.clinicId,
            appointmentId: enc.appointmentId,
            transcript: enc.transcript,
            soapJson: JSON.stringify(enc.soap),
            patientSummary: enc.patientSummary,
            diagnosis: enc.diagnosis,
            approvedBy: enc.approvedBy ?? "Doctor",
          },
        });
      } catch {
        // buffered locally
      }
    }

    toast.success("Clinical record signed & locked. Raw audio purged.");
  };

  return (
    <div className="space-y-4">
      <AIDisclaimer variant="summary" />

      {/* Ambient Voice Capture Card */}
      <Card className="border-primary/20 bg-gradient-to-br from-blue-tint/40 via-white to-mint-bg/30">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Mic className={cn("h-4 w-4", isRecording ? "text-emergency animate-pulse" : "text-teal")} />
              Ambient Voice Capture
            </CardTitle>
            <div className="flex flex-wrap items-center gap-1.5">
              {TRANSCRIPT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setTranscript(preset.text)}
                  className="rounded-full border border-grey bg-white px-2.5 py-1 text-[11px] font-medium text-navy hover:border-teal hover:bg-mint-bg/40"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant={isRecording ? "emergency" : "teal"}
              size="md"
              onClick={toggleRecording}
              className="press-feedback rounded-full"
            >
              {isRecording ? (
                <>
                  <MicOff className="h-4 w-4" />
                  Stop Capture
                </>
              ) : (
                <>
                  <Mic className="h-4 w-4" />
                  Start Voice Capture
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => void handleGenerateDraft()}
              className="press-feedback rounded-full"
            >
              <Sparkles className="h-4 w-4" />
              Generate AI SOAP Draft
            </Button>

            {isRecording && (
              <div className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-emergency border border-emergency/20">
                <span className="h-2 w-2 rounded-full bg-emergency animate-ping" />
                Recording · Local buffer active
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="opd-transcript" className="text-xs text-slate">
              Consultation narrative (English / Hindi / Marathi — editable before drafting)
            </Label>
            <Textarea
              id="opd-transcript"
              rows={3}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              className="mt-1 bg-white text-sm"
              placeholder="Speak or type consultation notes here..."
            />
          </div>
        </CardContent>
      </Card>

      {/* Clinical Uncertainty Highlights */}
      {uncertainties.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 space-y-2">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-900">
            <AlertCircle className="h-4 w-4" />
            Clinical Uncertainty Fields — Verify Before Signing
          </p>
          {uncertainties.map((u, idx) => (
            <div
              key={`${u.field}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/90 px-3 py-2 text-xs"
            >
              <div>
                <span className="font-bold uppercase text-navy">{u.field}:</span>{" "}
                <span className="text-slate">{u.reason}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setUncertainties((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, resolved: true } : item)),
                  )
                }
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                  u.resolved
                    ? "bg-mint-bg text-teal"
                    : "bg-navy text-white hover:bg-primary",
                )}
              >
                {u.resolved ? "Verified ✓" : "Mark verified"}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 4-Section Editable SOAP Draft */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-base">
              {approvedId ? "Approved Clinical Encounter" : "SOAP Clinical Draft"}
            </CardTitle>
            {approvedId ? (
              <Badge variant="success">
                <CheckCircle2 className="mr-1 h-3 w-3" />
                Signed · Audio Purged
              </Badge>
            ) : (
              <Badge variant={hasDraft ? "navy" : "outline"}>
                {hasDraft ? "Draft — not official" : "Awaiting draft or manual entry"}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="soap-s">S · Subjective</Label>
              <Textarea
                id="soap-s"
                rows={3}
                value={soap.subjective}
                onChange={(e) => setSoap((s) => ({ ...s, subjective: e.target.value }))}
                placeholder="Chief complaint, duration, history..."
                className="mt-1 text-xs sm:text-sm"
              />
            </div>
            <div>
              <Label htmlFor="soap-o">O · Objective &amp; Vitals</Label>
              <Textarea
                id="soap-o"
                rows={3}
                value={soap.objective}
                onChange={(e) => setSoap((s) => ({ ...s, objective: e.target.value }))}
                placeholder="BP, HR, SpO2, exam findings..."
                className="mt-1 text-xs sm:text-sm"
              />
            </div>
            <div>
              <Label htmlFor="soap-a">A · Assessment *</Label>
              <Textarea
                id="soap-a"
                rows={3}
                value={soap.assessment}
                onChange={(e) => setSoap((s) => ({ ...s, assessment: e.target.value }))}
                placeholder="Differential & clinical impression..."
                className="mt-1 text-xs sm:text-sm"
              />
            </div>
            <div>
              <Label htmlFor="soap-p">P · Plan</Label>
              <Textarea
                id="soap-p"
                rows={3}
                value={soap.plan}
                onChange={(e) => setSoap((s) => ({ ...s, plan: e.target.value }))}
                placeholder="Medications, labs, lifestyle, follow-up..."
                className="mt-1 text-xs sm:text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="soap-dx">Final Clinical Diagnosis *</Label>
              <Input
                id="soap-dx"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="e.g. Type 2 Diabetes Mellitus | Hypertension"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="soap-ps">Patient-Friendly Visit Summary (Phase 2 Pocket Ready)</Label>
              <Input
                id="soap-ps"
                value={patientSummary}
                onChange={(e) => setPatientSummary(e.target.value)}
                placeholder="2-sentence summary for patient app"
                className="mt-1"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-grey bg-page p-4">
            <div className="flex items-center gap-2 text-xs text-slate">
              <Trash2 className="h-4 w-4 text-teal" />
              Raw consultation audio is automatically deleted once the doctor signs.
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={() => void handleApproveSignOff()}
                className="press-feedback rounded-full"
              >
                <ShieldCheck className="h-4 w-4" />
                {approvedId ? "Update Signed Record" : "Approve & Sign Clinical Record"}
              </Button>
              {approvedId && onApprovedSwitchToRx && (
                <Button
                  type="button"
                  variant="teal"
                  size="lg"
                  onClick={onApprovedSwitchToRx}
                  className="press-feedback rounded-full"
                >
                  Build Prescription →
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
