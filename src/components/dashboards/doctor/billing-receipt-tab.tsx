import { useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Plus, Receipt, Share2, Trash2 } from "lucide-react";
import { useCuraLivesStore } from "@/lib/curalives/store";
import type { ClinicReceiptItem, OpdQueueEntry, Patient } from "@/lib/curalives/types";
import { persistClinicReceipt } from "@/lib/server/clinical-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function BillingReceiptTab({
  patient,
  queueEntry,
}: {
  patient: Patient;
  queueEntry: OpdQueueEntry;
}) {
  const doctors = useCuraLivesStore((s) => s.doctors);
  const clinics = useCuraLivesStore((s) => s.clinics);
  const activeDoctorId = useCuraLivesStore((s) => s.activeDoctorId);
  const activeClinicId = useCuraLivesStore((s) => s.activeClinicId);
  const clinicReceipts = useCuraLivesStore((s) => s.clinicReceipts);
  const isOfflineMode = useCuraLivesStore((s) => s.isOfflineMode);
  const issueClinicReceipt = useCuraLivesStore((s) => s.issueClinicReceipt);
  const toggleReceiptPaid = useCuraLivesStore((s) => s.toggleReceiptPaid);
  const logAgentTrace = useCuraLivesStore((s) => s.logAgentTrace);

  const doctor = doctors.find((d) => d.id === activeDoctorId) ?? doctors[0]!;
  const clinic = clinics.find((c) => c.id === activeClinicId) ?? clinics[0]!;

  const baseConsultFee =
    queueEntry.visitType === "video"
      ? doctor.consultationFees.video
      : doctor.consultationFees.inClinic;

  const [items, setItems] = useState<ClinicReceiptItem[]>([
    {
      id: "consult",
      label: `OPD Consultation — ${doctor.specialty}`,
      category: "consultation",
      amount: baseConsultFee,
    },
  ]);
  const [newLabel, setNewLabel] = useState("");
  const [newAmount, setNewAmount] = useState("200");
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "Cash" | "Card" | "Insurance">("UPI");
  const [paymentStatus, setPaymentStatus] = useState<"paid" | "pending">("paid");

  const totalAmount = items.reduce((s, i) => s + i.amount, 0);

  const handleAddLine = () => {
    if (!newLabel.trim()) return;
    setItems((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}`,
        label: newLabel.trim(),
        category: "procedure",
        amount: Math.max(0, Number(newAmount) || 0),
      },
    ]);
    setNewLabel("");
    setNewAmount("200");
  };

  const handleGenerateReceipt = async () => {
    if (items.length === 0) {
      toast.error("Add at least one billable item.");
      return;
    }

    const receipt = issueClinicReceipt({
      patientId: patient.id,
      patientName: `${patient.firstName} ${patient.lastName}`,
      doctorId: doctor.id,
      clinicId: clinic.id,
      items,
      paymentStatus,
      paymentMethod,
    });

    logAgentTrace({
      patientId: patient.id,
      doctorId: doctor.id,
      toolName: "prepare_clinic_receipt",
      riskLevel: "low",
      inputSummary: `${items.length} line item(s) for ${patient.firstName} ${patient.lastName}`,
      outputSummary: `Receipt ${receipt.id} generated (₹${receipt.totalAmount}, ${receipt.paymentStatus}). Zero checkout leakage.`,
      humanApprovalRequired: false,
      approvedByDoctor: true,
    });

    if (!isOfflineMode) {
      try {
        await persistClinicReceipt({
          data: {
            id: receipt.id,
            patientId: receipt.patientId,
            patientName: receipt.patientName,
            doctorId: receipt.doctorId,
            clinicId: receipt.clinicId,
            itemsJson: JSON.stringify(receipt.items),
            totalAmount: receipt.totalAmount,
            paymentStatus: receipt.paymentStatus,
            paymentMethod: receipt.paymentMethod,
          },
        });
      } catch {
        // buffered locally
      }
    }

    toast.success(`Receipt ${receipt.id} issued for ₹${receipt.totalAmount}!`);
  };

  const patientReceipts = clinicReceipts.filter((r) => r.patientId === patient.id);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Receipt className="h-4 w-4 text-teal" />
              Zero-Leakage OPD Receipt Builder
            </CardTitle>
            <Badge variant="navy">{clinic.name}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2 rounded-2xl border border-grey bg-page p-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-sm"
              >
                <span className="font-medium text-navy">{item.label}</span>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-navy">₹{item.amount}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${item.label}`}
                    onClick={() => setItems((prev) => prev.filter((i) => i.id !== item.id))}
                    className="text-slate hover:text-emergency"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between border-t border-grey pt-3 text-sm font-bold text-navy">
              <span>Total Receivable</span>
              <span className="font-display text-xl">₹{totalAmount}</span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Label htmlFor="bill-item">Add procedure / screening / dressing</Label>
              <Input
                id="bill-item"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. ECG 12-Lead / Nebulization"
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="bill-amt">Amount (₹)</Label>
              <div className="mt-1 flex gap-2">
                <Input
                  id="bill-amt"
                  type="number"
                  min={0}
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                />
                <Button type="button" variant="secondary" onClick={handleAddLine}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="bill-method">Payment channel (recorded, no gateway fee)</Label>
              <Select
                value={paymentMethod}
                onValueChange={(v) => setPaymentMethod(v as typeof paymentMethod)}
              >
                <SelectTrigger id="bill-method" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="UPI">UPI (GPay / PhonePe)</SelectItem>
                  <SelectItem value="Cash">Cash at Desk</SelectItem>
                  <SelectItem value="Card">Card / POS</SelectItem>
                  <SelectItem value="Insurance">Insurance TPA</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="bill-status">Payment Status</Label>
              <Select
                value={paymentStatus}
                onValueChange={(v) => setPaymentStatus(v as "paid" | "pending")}
              >
                <SelectTrigger id="bill-status" className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="pending">Pending at Front Desk</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button
            type="button"
            size="lg"
            onClick={() => void handleGenerateReceipt()}
            className="press-feedback w-full rounded-full"
          >
            <CheckCircle2 className="h-4 w-4" />
            Generate Receipt &amp; Sync to Desk
          </Button>
        </CardContent>
      </Card>

      {patientReceipts.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Issued Clinic Receipts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {patientReceipts.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-grey p-3.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-navy">
                    {r.id.toUpperCase()} · ₹{r.totalAmount} ({r.paymentMethod})
                  </p>
                  <p className="text-slate">
                    {r.items.map((i) => i.label).join(" + ")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleReceiptPaid(r.id)}
                    className="rounded-full border border-grey px-3 py-1 font-semibold text-navy hover:bg-blue-tint"
                  >
                    {r.paymentStatus === "paid" ? "Paid ✓" : "Mark Paid"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      toast.success(`Simulated WhatsApp PDF receipt sent to ${patient.contact.phone}.`)
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-mint-bg px-3 py-1 font-semibold text-teal hover:bg-teal hover:text-white"
                  >
                    <Share2 className="h-3 w-3" />
                    WhatsApp
                  </button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
