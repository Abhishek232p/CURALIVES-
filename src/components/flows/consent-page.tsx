import { useState } from "react";
import { toast } from "sonner";
import { Clock, Eye, Lock, Shield, ShieldCheck, ShieldOff } from "lucide-react";
import { useCuraLivesStore } from "@/lib/curalives/store";
import { ConsentAction, ConsentScope, UserRole } from "@/lib/curalives/types";
import { ConsentDialog } from "@/components/curalives/consent-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ConsentPage() {
  const consentAuditEntries = useCuraLivesStore((s) => s.consentAuditEntries);
  const revokeConsent = useCuraLivesStore((s) => s.revokeConsent);
  const [dialogOpen, setDialogOpen] = useState(false);

  const activeGrants = consentAuditEntries.filter(
    (e) => e.action === ConsentAction.GRANTED || e.action === ConsentAction.UPDATED,
  );

  const sortedHistory = [...consentAuditEntries].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );

  const handleRevoke = (entryId: string, actorName: string, scopes: ConsentScope) => {
    revokeConsent({
      patientId: "patient-1",
      consentRequestId: entryId,
      scopes,
      actorId: "patient-1",
      actorRole: UserRole.PATIENT,
      actorName: "Aditya Kapoor (Patient Revocation)",
      purpose: `Revoked access previously granted to ${actorName}`,
      notes: "Instant patient-initiated revocation",
    });
    toast.success("Access revoked — logged in audit ledger.");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal">
            DPDP CONSENT &amp; AUDIT LEDGER
          </p>
          <h1 className="font-editorial mt-2 text-3xl text-navy sm:text-5xl">
            Consent &amp; Access History
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate">
            Every provider view, NFC/QR tap, and pharmacy share is explicitly consented, scoped,
            time-bound, and revocable.
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)} className="press-feedback rounded-full">
          <ShieldCheck className="h-4 w-4" />
          Simulate Provider Access Request
        </Button>
      </div>

      {/* Section 1: Active Grants */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Active Access Grants ({activeGrants.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {activeGrants.map((grant) => (
            <div
              key={grant.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-grey bg-page p-4 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-display text-sm font-bold text-navy">{grant.actorName}</p>
                  <Badge variant="mint">{grant.action}</Badge>
                </div>
                <p className="mt-1 text-slate">{grant.purpose}</p>
                {grant.dataAccessed && (
                  <p className="mt-1 text-[11px] font-medium text-primary">
                    Scope: {grant.dataAccessed.join(" · ")}
                  </p>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => handleRevoke(grant.id, grant.actorName, grant.scopes)}
                className="rounded-full text-emergency hover:bg-emergency/10"
              >
                <ShieldOff className="h-3.5 w-3.5" />
                Revoke
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Section 2: Full Access & Audit Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Access &amp; Audit History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-grey text-slate uppercase tracking-wider">
                  <th className="py-2.5 pr-4">Timestamp</th>
                  <th className="py-2.5 pr-4">Actor / Requester</th>
                  <th className="py-2.5 pr-4">Info / Scope</th>
                  <th className="py-2.5 pr-4">Purpose</th>
                  <th className="py-2.5">Action</th>
                </tr>
              </thead>
              <tbody>
                {sortedHistory.map((row) => (
                  <tr key={row.id} className="border-b border-grey/60 last:border-0">
                    <td className="py-3 pr-4 whitespace-nowrap text-slate">
                      {new Date(row.timestamp).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-navy">{row.actorName}</td>
                    <td className="py-3 pr-4 text-slate">
                      {row.dataAccessed?.join(", ") ?? `Scope mask ${row.scopes}`}
                    </td>
                    <td className="py-3 pr-4 text-navy/85">{row.purpose ?? "Care coordination"}</td>
                    <td className="py-3">
                      <Badge
                        variant={
                          row.action === ConsentAction.REVOKED
                            ? "emergency"
                            : row.action === ConsentAction.GRANTED
                              ? "mint"
                              : "navy"
                        }
                      >
                        {row.action}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Section 3: Principles */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: "Minimum necessary", body: "Share only the exact slice needed for the visit.", Icon: Eye },
          { title: "Time-bound tokens", body: "Provider sessions expire automatically after 2 hours.", Icon: Clock },
          { title: "Patient-controlled", body: "No 'accept all' dark patterns; withdraw anytime.", Icon: Lock },
          { title: "Immutable audit", body: "Every read, share, and revocation is logged.", Icon: Shield },
        ].map(({ title, body, Icon }) => (
          <div key={title} className="glass-panel rounded-2xl p-5">
            <Icon className="h-5 w-5 text-teal" />
            <h3 className="mt-3 font-display text-sm font-bold text-navy">{title}</h3>
            <p className="mt-1 text-xs text-slate">{body}</p>
          </div>
        ))}
      </div>

      <ConsentDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        data={{
          patientId: "patient-1",
          requesterName: "Dr. Priya Nair",
          requesterRole: UserRole.DOCTOR,
          requesterOrganization: "Heartbeat Center · Cardiology",
          purpose: "Cardiology referral review & lipid panel evaluation",
          duration: "2 hours (Temporary Session)",
          scope:
            ConsentScope.BASIC_INFO |
            ConsentScope.DIAGNOSTICS_REPORTS |
            ConsentScope.ALLERGIES_CONDITIONS,
        }}
        onGranted={() => toast.success("Consent granted and recorded in audit trail.")}
        onDeclined={() => toast.info("Consent request declined and logged.")}
      />
    </div>
  );
}
