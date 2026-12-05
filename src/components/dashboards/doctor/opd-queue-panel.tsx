import { useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock,
  Plus,
  Search,
  Stethoscope,
  UserPlus,
  Video,
} from "lucide-react";
import { useCuraLivesStore } from "@/lib/curalives/store";
import { BloodGroup, Gender, type OpdQueueStatus } from "@/lib/curalives/types";
import { persistQueueEntry, persistQueueStatus } from "@/lib/server/clinical-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const STATUS_FILTERS: Array<{ id: "all" | OpdQueueStatus; label: string }> = [
  { id: "all", label: "All" },
  { id: "waiting", label: "Waiting" },
  { id: "in_consult", label: "In Consult" },
  { id: "done", label: "Signed" },
];

export function OpdQueuePanel() {
  const opdQueue = useCuraLivesStore((s) => s.opdQueue);
  const patients = useCuraLivesStore((s) => s.patients);
  const doctors = useCuraLivesStore((s) => s.doctors);
  const clinics = useCuraLivesStore((s) => s.clinics);
  const activeDoctorId = useCuraLivesStore((s) => s.activeDoctorId);
  const activeClinicId = useCuraLivesStore((s) => s.activeClinicId);
  const selectedPatientId = useCuraLivesStore((s) => s.selectedPatientId);
  const isOfflineMode = useCuraLivesStore((s) => s.isOfflineMode);
  const setActiveDoctorAndClinic = useCuraLivesStore((s) => s.setActiveDoctorAndClinic);
  const setSelectedPatientId = useCuraLivesStore((s) => s.setSelectedPatientId);
  const updateQueueEntryStatus = useCuraLivesStore((s) => s.updateQueueEntryStatus);
  const registerQueuePatient = useCuraLivesStore((s) => s.registerQueuePatient);
  const clinicalEncounters = useCuraLivesStore((s) => s.clinicalEncounters);
  const clinicReceipts = useCuraLivesStore((s) => s.clinicReceipts);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | OpdQueueStatus>("all");
  const [walkInOpen, setWalkInOpen] = useState(false);

  // Walk-in registration state
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("35");
  const [gender, setGender] = useState<Gender>(Gender.FEMALE);
  const [allergiesText, setAllergiesText] = useState("");
  const [complaint, setComplaint] = useState("");
  const [consentChecked, setConsentChecked] = useState(false);

  const activeDoctor = doctors.find((d) => d.id === activeDoctorId) ?? doctors[0]!;
  const activeClinic = clinics.find((c) => c.id === activeClinicId) ?? clinics[0]!;

  const duplicateMatch =
    phone.replace(/\D/g, "").length >= 10
      ? patients.find(
          (p) =>
            p.contact.phone.replace(/\D/g, "").slice(-10) ===
            phone.replace(/\D/g, "").slice(-10),
        )
      : undefined;

  const filteredQueue = opdQueue.filter((entry) => {
    if (filter !== "all" && entry.status !== filter) return false;
    if (!query.trim()) return true;
    const p = patients.find((pt) => pt.id === entry.patientId);
    const haystack = `${p?.firstName ?? ""} ${p?.lastName ?? ""} ${p?.contact.phone ?? ""} ${entry.chiefComplaint} #${entry.tokenNumber}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  });

  const doneCount = opdQueue.filter((q) => q.status === "done").length;
  const noteCompletionPct = opdQueue.length
    ? Math.round((Math.min(clinicalEncounters.length, opdQueue.length) / opdQueue.length) * 100)
    : 100;
  const billingClosedCount = clinicReceipts.length;

  const handleStatusChange = async (queueId: string, status: OpdQueueStatus) => {
    updateQueueEntryStatus(queueId, status);
    if (!isOfflineMode) {
      try {
        await persistQueueStatus({ data: { id: queueId, status } });
      } catch {
        // local state remains authoritative when offline or preview-isolated
      }
    }
  };

  const handleWalkInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !phone.trim() || !complaint.trim() || !consentChecked) {
      toast.error("Complete patient name, phone, complaint, and DPDP consent.");
      return;
    }

    const { patient, queueEntry } = registerQueuePatient({
      firstName,
      lastName: lastName || "Patient",
      age: Number(age) || 35,
      gender,
      phone,
      bloodGroup: BloodGroup.O_POSITIVE,
      allergies: allergiesText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      chiefComplaint: complaint,
      visitType: "in_clinic",
      doctorId: activeDoctor.id,
      clinicId: activeClinic.id,
      consentVerified: true,
    });

    if (!isOfflineMode) {
      try {
        await persistQueueEntry({
          data: {
            id: queueEntry.id,
            patientId: patient.id,
            patientName: `${patient.firstName} ${patient.lastName}`,
            doctorId: activeDoctor.id,
            clinicId: activeClinic.id,
            visitType: queueEntry.visitType,
            status: queueEntry.status,
            tokenNumber: queueEntry.tokenNumber,
            chiefComplaint: queueEntry.chiefComplaint,
            consentVerified: true,
            vitalsJson: JSON.stringify(queueEntry.vitals),
          },
        });
      } catch {
        // Offline queue buffer already saved
      }
    }

    toast.success(`Token #${queueEntry.tokenNumber} added for ${patient.firstName} ${patient.lastName}`);
    setFirstName("");
    setLastName("");
    setPhone("");
    setAllergiesText("");
    setComplaint("");
    setConsentChecked(false);
    setWalkInOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Doctor & Clinic Switcher Card */}
      <Card className="water-glass border-white/80">
        <CardContent className="pt-5 space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-navy font-display text-sm font-bold text-white">
              {activeDoctor.firstName[0]}
              {activeDoctor.lastName[0]}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-sm font-bold text-navy">
                Dr. {activeDoctor.firstName} {activeDoctor.lastName}
              </p>
              <p className="truncate text-[11px] text-slate">
                {activeDoctor.specialty} · {activeDoctor.registrations[0]}
              </p>
            </div>
          </div>

          <div>
            <Label htmlFor="doc-switcher" className="text-[11px] text-slate">
              Switch clinician / clinic context
            </Label>
            <Select
              value={activeDoctor.id}
              onValueChange={(val) => setActiveDoctorAndClinic(val)}
            >
              <SelectTrigger id="doc-switcher" className="mt-1 h-9 bg-white/90 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {doctors.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    Dr. {d.firstName} {d.lastName} · {d.specialty}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            <div className="rounded-xl bg-white/80 px-2 py-2">
              <p className="font-display text-sm font-bold text-navy">
                {doneCount}/{opdQueue.length}
              </p>
              <p className="text-[10px] text-slate">OPD Seen</p>
            </div>
            <div className="rounded-xl bg-white/80 px-2 py-2">
              <p className="font-display text-sm font-bold text-teal">{noteCompletionPct}%</p>
              <p className="text-[10px] text-slate">Signed</p>
            </div>
            <div className="rounded-xl bg-white/80 px-2 py-2">
              <p className="font-display text-sm font-bold text-primary">{billingClosedCount}</p>
              <p className="text-[10px] text-slate">Receipts</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Live OPD Queue */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Stethoscope className="h-4 w-4 text-teal" />
              Today’s OPD Queue
            </CardTitle>
            <Dialog open={walkInOpen} onOpenChange={setWalkInOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="teal" className="h-9 rounded-full px-3 text-xs">
                  <Plus className="h-3.5 w-3.5" />
                  Walk-in
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <UserPlus className="h-4 w-4 text-teal" />
                    Check in / Register OPD Patient
                  </DialogTitle>
                  <DialogDescription>
                    Synthetic prototype check-in. Captures DPDP consent prior to queue entry.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleWalkInSubmit} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="wi-fn">First name *</Label>
                      <Input
                        id="wi-fn"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="e.g. Rohan"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="wi-ln">Last name</Label>
                      <Input
                        id="wi-ln"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="e.g. Kulkarni"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <Label htmlFor="wi-phone">Mobile (10-digit) *</Label>
                      <Input
                        id="wi-phone"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+919000000099"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="wi-age">Age *</Label>
                      <Input
                        id="wi-age"
                        type="number"
                        min={0}
                        max={120}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  {duplicateMatch && (
                    <p className="rounded-xl border border-primary/30 bg-blue-tint px-3 py-2 text-xs text-navy">
                      Existing patient match: <strong>{duplicateMatch.firstName} {duplicateMatch.lastName}</strong>. Check-in will link to their existing dossier.
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="wi-gender">Gender</Label>
                      <Select value={gender} onValueChange={(v) => setGender(v as Gender)}>
                        <SelectTrigger id="wi-gender">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={Gender.FEMALE}>Female</SelectItem>
                          <SelectItem value={Gender.MALE}>Male</SelectItem>
                          <SelectItem value={Gender.OTHER}>Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="wi-allergy">Allergies (comma sep.)</Label>
                      <Input
                        id="wi-allergy"
                        value={allergiesText}
                        onChange={(e) => setAllergiesText(e.target.value)}
                        placeholder="e.g. Penicillin"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="wi-cc">Chief complaint *</Label>
                    <Textarea
                      id="wi-cc"
                      rows={2}
                      value={complaint}
                      onChange={(e) => setComplaint(e.target.value)}
                      placeholder="E.g. Cough and mild fever since 2 days"
                      required
                    />
                  </div>
                  <label className="flex items-start gap-2.5 rounded-xl border border-grey bg-page p-3 text-xs text-navy cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-teal"
                    />
                    <span>
                      Patient gave explicit verbal/OTP consent for clinic documentation &amp; optional ambient voice draft (DPDP Act compliant).
                    </span>
                  </label>
                  <DialogFooter>
                    <Button type="submit" className="w-full rounded-full">
                      Add to OPD Queue
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="relative mt-2">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, phone, token..."
              className="pl-9 h-10 text-xs"
              aria-label="Search OPD queue"
            />
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors",
                  filter === f.id
                    ? "bg-navy text-white"
                    : "bg-page text-slate hover:bg-blue-tint hover:text-navy",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="max-h-[480px] space-y-2.5 overflow-y-auto pr-2">
          {filteredQueue.length === 0 ? (
            <p className="rounded-xl border border-dashed border-grey p-4 text-center text-xs text-slate">
              No patients match your queue filter.
            </p>
          ) : (
            filteredQueue.map((entry) => {
              const patient = patients.find((p) => p.id === entry.patientId);
              if (!patient) return null;
              const isSelected = (selectedPatientId ?? "patient-1") === patient.id;
              return (
                <div
                  key={entry.id}
                  className={cn(
                    "rounded-2xl border p-3 transition-all",
                    isSelected
                      ? "border-primary bg-blue-tint/55 shadow-sm"
                      : "border-grey bg-white hover:border-teal/50",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedPatientId(patient.id)}
                    className="w-full text-left"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-md bg-navy/10 px-1.5 py-0.5 text-[10px] font-bold text-navy">
                            #{entry.tokenNumber}
                          </span>
                          <p className="truncate text-sm font-semibold text-navy">
                            {patient.firstName} {patient.lastName}
                          </p>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate">
                          {patient.age}y · {patient.gender === "male" ? "M" : "F"} · BP{" "}
                          {entry.vitals.systolicBP}/{entry.vitals.diastolicBP}
                        </p>
                      </div>
                      <Badge
                        variant={
                          entry.status === "in_consult"
                            ? "primary"
                            : entry.status === "done"
                              ? "mint"
                              : "outline"
                        }
                      >
                        {entry.status === "in_consult"
                          ? "In Consult"
                          : entry.status === "done"
                            ? "Signed"
                            : "Waiting"}
                      </Badge>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs text-navy/80">{entry.chiefComplaint}</p>
                  </button>

                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-grey/50 pt-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate">
                      {entry.visitType === "video" ? (
                        <>
                          <Video className="h-3 w-3 text-primary" /> Video
                        </>
                      ) : (
                        <>
                          <Clock className="h-3 w-3 text-teal" /> In-clinic
                        </>
                      )}
                    </span>
                    <div className="flex gap-1.5">
                      {entry.status === "waiting" && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPatientId(patient.id);
                            void handleStatusChange(entry.id, "in_consult");
                          }}
                          className="rounded-full bg-primary px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-navy"
                        >
                          Call in
                        </button>
                      )}
                      {entry.status === "in_consult" && (
                        <button
                          type="button"
                          onClick={() => void handleStatusChange(entry.id, "done")}
                          className="inline-flex items-center gap-1 rounded-full bg-mint-bg px-2.5 py-1 text-[10px] font-semibold text-teal hover:bg-teal hover:text-white"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Mark done
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
