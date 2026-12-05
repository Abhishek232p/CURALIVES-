import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Home,
  MapPin,
  Star,
  Stethoscope,
  Video,
} from "lucide-react";
import { useCuraLivesStore } from "@/lib/curalives/store";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const SPECIALTIES = [
  "General Medicine",
  "Cardiology",
  "Pediatrics",
  "Gynecology",
  "Dermatology",
  "Gastroenterology",
  "Orthopedics",
] as const;

const TIME_SLOTS = [
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "14:30",
  "15:00",
  "16:00",
  "17:00",
] as const;

export function BookAppointmentPage() {
  const doctors = useCuraLivesStore((s) => s.doctors);
  const clinics = useCuraLivesStore((s) => s.clinics);
  const tempSelectedSpecialty = useCuraLivesStore((s) => s.tempSelectedSpecialty);
  const bookAppointment = useCuraLivesStore((s) => s.bookAppointment);

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(
    tempSelectedSpecialty ? 2 : 1,
  );
  const [specialty, setSpecialty] = useState<string>(
    tempSelectedSpecialty ?? "General Medicine",
  );
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>("doctor-1");
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10),
  );
  const [selectedSlot, setSelectedSlot] = useState<string>("10:30");
  const [visitType, setVisitType] = useState<"in_clinic" | "video" | "home_visit">(
    "in_clinic",
  );
  const [chiefComplaint, setChiefComplaint] = useState(
    "Routine follow-up consultation & vitals review",
  );
  const [bookingId, setBookingId] = useState<string | null>(null);

  const matchingDoctors = doctors.filter((d) =>
    specialty ? d.specialty.toLowerCase() === specialty.toLowerCase() : true,
  );
  const displayedDoctors = matchingDoctors.length > 0 ? matchingDoctors : doctors;
  const selectedDoctor =
    doctors.find((d) => d.id === selectedDoctorId) ?? displayedDoctors[0]!;
  const selectedClinic =
    clinics.find((c) => selectedDoctor.clinicIds.includes(c.id)) ?? clinics[0]!;

  const nextDays = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.now() + (i + 1) * 86400000);
    return {
      iso: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }),
    };
  });

  const handleConfirm = () => {
    if (!selectedSlot || !selectedDate || !chiefComplaint.trim()) {
      toast.error("Select a date, time slot, and enter your chief complaint.");
      return;
    }

    const fees =
      visitType === "video"
        ? selectedDoctor.consultationFees.video
        : selectedDoctor.consultationFees.inClinic;

    const [hh, mm] = selectedSlot.split(":").map(Number);
    const endMinutes = (hh ?? 10) * 60 + (mm ?? 0) + 30;
    const endTime = `${String(Math.floor(endMinutes / 60)).padStart(2, "0")}:${String(
      endMinutes % 60,
    ).padStart(2, "0")}`;

    const appt = bookAppointment({
      patientId: "patient-1",
      doctorId: selectedDoctor.id,
      clinicId: selectedClinic.id,
      type: visitType,
      date: selectedDate,
      startTime: selectedSlot,
      endTime,
      chiefComplaint: chiefComplaint.trim(),
      consultationFees: fees,
      paymentStatus: "pending",
    });

    setBookingId(appt.id);
    setStep(5);
    toast.success("Appointment booked & added to Care Timeline!");
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal">
          CONNECTED SCHEDULING
        </p>
        <h1 className="font-editorial mt-2 text-3xl text-navy sm:text-5xl">
          Book a consultation
        </h1>
        <p className="mt-2 text-sm text-slate">
          Appointments immediately populate the Patient Care Timeline and Doctor OPD Workbench.
        </p>
      </div>

      {/* Stepper */}
      {step < 5 && (
        <div className="mb-6 grid grid-cols-4 gap-2">
          {[
            [1, "Specialty"],
            [2, "Doctor"],
            [3, "Date & Time"],
            [4, "Confirm"],
          ].map(([num, label]) => (
            <button
              key={String(num)}
              type="button"
              onClick={() => Number(num) <= step && setStep(Number(num) as 1 | 2 | 3 | 4)}
              className={cn(
                "rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors",
                step === num
                  ? "border-primary bg-navy text-white"
                  : Number(num) < step
                    ? "border-teal/40 bg-mint-bg text-teal"
                    : "border-grey bg-white text-slate",
              )}
            >
              0{num} · {label}
            </button>
          ))}
        </div>
      )}

      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Step 1 · Select Specialty</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SPECIALTIES.map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => {
                  setSpecialty(sp);
                  const first = doctors.find(
                    (d) => d.specialty.toLowerCase() === sp.toLowerCase(),
                  );
                  if (first) setSelectedDoctorId(first.id);
                  setStep(2);
                }}
                className={cn(
                  "hover-lift flex items-center justify-between rounded-2xl border p-4 text-left transition-colors",
                  specialty === sp
                    ? "border-primary bg-blue-tint/50"
                    : "border-grey bg-white hover:border-teal",
                )}
              >
                <div>
                  <p className="font-display text-sm font-bold text-navy">{sp}</p>
                  <p className="mt-0.5 text-xs text-slate">
                    {doctors.filter((d) => d.specialty === sp).length} specialist(s)
                  </p>
                </div>
                <Stethoscope className="h-4 w-4 text-teal" />
              </button>
            ))}
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Step 2 · Choose Clinician ({specialty})</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
              <ArrowLeft className="h-4 w-4" /> Specialty
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {displayedDoctors.map((doc) => {
              const clinic = clinics.find((c) => doc.clinicIds.includes(c.id));
              return (
                <div
                  key={doc.id}
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4",
                    selectedDoctor.id === doc.id ? "border-primary bg-blue-tint/40" : "border-grey bg-white",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy font-display text-sm font-bold text-white">
                      {doc.firstName[0]}
                      {doc.lastName[0]}
                    </div>
                    <div>
                      <p className="font-display text-base font-bold text-navy">
                        Dr. {doc.firstName} {doc.lastName}
                      </p>
                      <p className="text-xs text-slate">
                        {doc.specialty} · {doc.experienceYears} yrs exp · {clinic?.name}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                        <Badge variant="mint">
                          <Star className="mr-1 h-3 w-3" />
                          {doc.rating ?? 4.8}
                        </Badge>
                        <span className="font-semibold text-navy">
                          ₹{doc.consultationFees.inClinic} In-clinic · ₹{doc.consultationFees.video} Video
                        </span>
                      </div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={() => {
                      setSelectedDoctorId(doc.id);
                      setStep(3);
                    }}
                    className="rounded-full"
                  >
                    Select Doctor
                  </Button>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">
              Step 3 · Date &amp; Time with Dr. {selectedDoctor.firstName} {selectedDoctor.lastName}
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setStep(2)}>
              <ArrowLeft className="h-4 w-4" /> Doctors
            </Button>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label className="text-xs uppercase tracking-wider text-slate">Select Day</Label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {nextDays.map((d) => (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => setSelectedDate(d.iso)}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold",
                      selectedDate === d.iso
                        ? "border-primary bg-navy text-white"
                        : "border-grey bg-white text-navy hover:bg-blue-tint",
                    )}
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-xs uppercase tracking-wider text-slate">Select Slot</Label>
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {TIME_SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedSlot(slot)}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-xl border py-2.5 text-xs font-semibold",
                      selectedSlot === slot
                        ? "border-primary bg-teal text-white"
                        : "border-grey bg-white text-navy hover:bg-mint-bg",
                    )}
                  >
                    <Clock className="h-3 w-3" />
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="button" size="lg" onClick={() => setStep(4)} className="rounded-full">
                Continue to Confirmation →
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 4 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Step 4 · Visit Mode &amp; Confirm</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => setStep(3)}>
              <ArrowLeft className="h-4 w-4" /> Slot
            </Button>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { id: "in_clinic" as const, label: "In-clinic", Icon: MapPin, fee: selectedDoctor.consultationFees.inClinic },
                { id: "video" as const, label: "Video consult", Icon: Video, fee: selectedDoctor.consultationFees.video },
                { id: "home_visit" as const, label: "Home visit", Icon: Home, fee: selectedDoctor.consultationFees.inClinic + 300 },
              ].map(({ id, label, Icon, fee }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setVisitType(id)}
                  className={cn(
                    "rounded-2xl border p-4 text-left transition-colors",
                    visitType === id
                      ? "border-primary bg-blue-tint/60"
                      : "border-grey bg-white hover:border-teal",
                  )}
                >
                  <Icon className="h-4 w-4 text-teal" />
                  <p className="mt-2 font-display text-sm font-bold text-navy">{label}</p>
                  <p className="text-xs text-slate">₹{fee}</p>
                </button>
              ))}
            </div>

            <div>
              <Label htmlFor="book-cc">Reason for visit *</Label>
              <Textarea
                id="book-cc"
                rows={3}
                value={chiefComplaint}
                onChange={(e) => setChiefComplaint(e.target.value)}
                className="mt-1"
              />
            </div>

            <div className="rounded-2xl border border-grey bg-page p-4 text-xs text-navy space-y-1">
              <p>
                <strong>Doctor:</strong> Dr. {selectedDoctor.firstName} {selectedDoctor.lastName} ({selectedDoctor.specialty})
              </p>
              <p>
                <strong>Clinic:</strong> {selectedClinic.name}
              </p>
              <p>
                <strong>When:</strong> {selectedDate} at {selectedSlot}
              </p>
            </div>

            <Button type="button" size="lg" onClick={handleConfirm} className="w-full rounded-full">
              <CheckCircle2 className="h-4 w-4" />
              Confirm Appointment
            </Button>
          </CardContent>
        </Card>
      )}

      {step === 5 && (
        <Card className="water-glass border-teal/40">
          <CardContent className="pt-8 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-mint-bg text-teal">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="font-editorial text-3xl text-navy">Appointment Confirmed</h2>
            <p className="text-sm text-slate">
              Booking ID <strong className="text-navy">{bookingId}</strong> · Dr.{" "}
              {selectedDoctor.firstName} {selectedDoctor.lastName} on {selectedDate} at{" "}
              {selectedSlot}.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link to="/dashboard/patient">
                <Button size="lg" className="rounded-full">
                  Go to Patient Dashboard
                </Button>
              </Link>
              <Link to="/dashboard/doctor">
                <Button size="lg" variant="secondary" className="rounded-full">
                  View in Doctor Workbench
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
