import { useState } from "react";
import { toast } from "sonner";
import { Bot, CalendarPlus, CheckCircle2, Cpu, ShieldCheck, Sparkles } from "lucide-react";
import { useCuraLivesStore } from "@/lib/curalives/store";
import { createAIService } from "@/lib/ai";
import type { OpdQueueEntry, Patient } from "@/lib/curalives/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function AiAgentCopilot({
  patient,
  queueEntry,
}: {
  patient: Patient;
  queueEntry: OpdQueueEntry;
}) {
  const activeDoctorId = useCuraLivesStore((s) => s.activeDoctorId);
  const agentTraces = useCuraLivesStore((s) => s.agentTraces);
  const logAgentTrace = useCuraLivesStore((s) => s.logAgentTrace);
  const addFollowUp = useCuraLivesStore((s) => s.addFollowUp);

  const [followDate, setFollowDate] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  );
  const [followType, setFollowType] = useState("Routine follow-up & vitals check");
  const [followPriority, setFollowPriority] = useState<"routine" | "important" | "urgent">("routine");
  const [runningTool, setRunningTool] = useState<string | null>(null);

  const runContextBriefTool = async () => {
    setRunningTool("context");
    try {
      const ai = createAIService();
      const pathway = await ai.suggestCarePathway({
        age: patient.age,
        conditions: patient.chronicConditions,
        recent: queueEntry.chiefComplaint,
      });
      logAgentTrace({
        patientId: patient.id,
        doctorId: activeDoctorId,
        toolName: "fetch_patient_context",
        riskLevel: "low",
        inputSummary: `2-sec brief + pathway check for ${patient.firstName}`,
        outputSummary: `Suggested pathway: ${pathway.recommended}. Allergies: ${patient.allergies.join(", ") || "None"}.`,
        humanApprovalRequired: false,
        approvedByDoctor: true,
      });
      toast.success("AI Context Brief refreshed.");
    } finally {
      setRunningTool(null);
    }
  };

  const handleSetFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!followDate) {
      toast.error("Pick a follow-up date.");
      return;
    }
    addFollowUp({
      patientId: patient.id,
      doctorId: activeDoctorId,
      appointmentId: queueEntry.appointmentId,
      title: followType,
      description: `Scheduled from Doctor OS Workbench for ${patient.firstName} ${patient.lastName}`,
      scheduledDate: followDate,
      priority: followPriority,
    });
    toast.success(`Follow-up scheduled for ${followDate} — synced to Patient Dashboard.`);
  };

  const patientTraces = agentTraces.filter((t) => t.patientId === patient.id).slice(0, 6);

  return (
    <div className="space-y-4">
      {/* AI Agent Native Console */}
      <Card className="water-glass border-white/80">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Bot className="h-4 w-4 text-teal" />
              AI Agent Console
            </CardTitle>
            <Badge variant="mint">Allowlisted MCP</Badge>
          </div>
          <p className="text-[11px] text-slate">
            Typed, auditable clinical tools. Consequential actions always require doctor click.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={runningTool === "context"}
            onClick={() => void runContextBriefTool()}
            className="w-full rounded-full text-xs"
          >
            <Sparkles className="h-3.5 w-3.5 text-teal" />
            {runningTool === "context" ? "Running agent..." : "Run 2-Sec Context & Pathway Agent"}
          </Button>

          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-slate">
              <Cpu className="h-3 w-3 text-teal" />
              Execution Audit Trace
            </p>
            {patientTraces.length === 0 ? (
              <p className="rounded-xl bg-white/75 p-3 text-xs text-slate">
                Run SOAP draft, allergy scan, or context brief to inspect live tool traces.
              </p>
            ) : (
              patientTraces.map((tr) => (
                <div
                  key={tr.id}
                  className="rounded-xl border border-white/90 bg-white/85 p-3 text-xs shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-bold text-primary">
                      {tr.toolName}
                    </span>
                    <Badge
                      variant={
                        tr.approvedByDoctor
                          ? "mint"
                          : tr.riskLevel === "gated"
                            ? "warning"
                            : "outline"
                      }
                    >
                      {tr.approvedByDoctor ? "Signed" : "Awaiting Doctor"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-navy">{tr.outputSummary}</p>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Follow-Up Scheduler Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarPlus className="h-4 w-4 text-primary" />
            Schedule Follow-Up
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSetFollowUp} className="space-y-3">
            <div>
              <Label htmlFor="fu-date">Follow-up date</Label>
              <Input
                id="fu-date"
                type="date"
                value={followDate}
                onChange={(e) => setFollowDate(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="fu-type">Purpose / Clinical check</Label>
              <Select value={followType} onValueChange={setFollowType}>
                <SelectTrigger id="fu-type" className="mt-1 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Routine follow-up & vitals check">
                    Routine follow-up &amp; vitals check
                  </SelectItem>
                  <SelectItem value="Review diagnostic lab reports">
                    Review diagnostic lab reports
                  </SelectItem>
                  <SelectItem value="Medication titration check">
                    Medication titration check
                  </SelectItem>
                  <SelectItem value="Specialist cardiology referral">
                    Specialist cardiology referral
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="fu-prio">Priority</Label>
              <Select
                value={followPriority}
                onValueChange={(v) => setFollowPriority(v as typeof followPriority)}
              >
                <SelectTrigger id="fu-prio" className="mt-1 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="routine">Routine</SelectItem>
                  <SelectItem value="important">Important</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" variant="teal" className="press-feedback w-full rounded-full">
              <CheckCircle2 className="h-4 w-4" />
              Set Follow-Up Plan
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="rounded-2xl border border-grey bg-sand/70 p-4 text-[11px] text-slate">
        <p className="flex items-center gap-1.5 font-semibold text-navy">
          <ShieldCheck className="h-3.5 w-3.5 text-teal" />
          Clinician Authority Invariant
        </p>
        <p className="mt-1">
          CuraLives AI never creates final records, orders diagnostics, or sends prescriptions
          without explicit clinician sign-off.
        </p>
      </div>
    </div>
  );
}
