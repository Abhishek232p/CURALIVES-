import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export interface ServerQueueRow {
  id: string;
  patient_id: string;
  patient_name: string;
  doctor_id: string;
  clinic_id: string;
  visit_type: string;
  status: string;
  token_number: number;
  chief_complaint: string;
  consent_verified: boolean;
  vitals_json: string;
  queued_at: string;
}

export interface ServerEncounterRow {
  id: string;
  patient_id: string;
  doctor_id: string;
  clinic_id: string;
  appointment_id: string | null;
  transcript: string;
  soap_json: string;
  patient_summary: string;
  diagnosis: string;
  ai_draft_status: string;
  audio_purged: boolean;
  approved_by: string;
  approved_at: string;
}

export interface ServerReceiptRow {
  id: string;
  patient_id: string;
  patient_name: string;
  doctor_id: string;
  clinic_id: string;
  encounter_id: string | null;
  items_json: string;
  total_amount: string | number;
  payment_status: string;
  payment_method: string;
  issued_at: string;
}

export interface ServerAgentAuditRow {
  id: string;
  patient_id: string;
  doctor_id: string;
  tool_name: string;
  risk_level: string;
  input_summary: string;
  output_summary: string;
  human_approval_required: boolean;
  approved_by_doctor: boolean;
  created_at: string;
}

export const getDoctorWorkbenchSnapshot = createServerFn({ method: "GET" }).handler(async () => {
  const { dbSource, getSql } = await import("@/lib/db");
  try {
    const sql = await getSql();
    const [queue, encounters, receipts, agentLogs] = await Promise.all([
      sql<ServerQueueRow>`select id, patient_id, patient_name, doctor_id, clinic_id, visit_type, status, token_number, chief_complaint, consent_verified, vitals_json, queued_at::text from clinic_queue_entries order by token_number asc limit 50`,
      sql<ServerEncounterRow>`select id, patient_id, doctor_id, clinic_id, appointment_id, transcript, soap_json, patient_summary, diagnosis, ai_draft_status, audio_purged, approved_by, approved_at::text from clinical_encounters order by approved_at desc limit 50`,
      sql<ServerReceiptRow>`select id, patient_id, patient_name, doctor_id, clinic_id, encounter_id, items_json, total_amount::text, payment_status, payment_method, issued_at::text from clinic_receipts order by issued_at desc limit 50`,
      sql<ServerAgentAuditRow>`select id, patient_id, doctor_id, tool_name, risk_level, input_summary, output_summary, human_approval_required, approved_by_doctor, created_at::text from ai_agent_audit_log order by created_at desc limit 50`,
    ]);
    return {
      ok: true as const,
      dbSource,
      queue,
      encounters,
      receipts,
      agentLogs,
    };
  } catch (err) {
    return {
      ok: false as const,
      dbSource,
      error: err instanceof Error ? err.message : "Database unavailable",
      queue: [] as ServerQueueRow[],
      encounters: [] as ServerEncounterRow[],
      receipts: [] as ServerReceiptRow[],
      agentLogs: [] as ServerAgentAuditRow[],
    };
  }
});

const EnqueueSchema = z.object({
  id: z.string().min(1),
  patientId: z.string().min(1),
  patientName: z.string().min(1),
  doctorId: z.string().min(1),
  clinicId: z.string().min(1),
  visitType: z.enum(["in_clinic", "video", "home_visit"]).default("in_clinic"),
  status: z.enum(["waiting", "in_consult", "done"]).default("waiting"),
  tokenNumber: z.number().int().positive(),
  chiefComplaint: z.string().default(""),
  consentVerified: z.boolean().default(true),
  vitalsJson: z.string().default("{}"),
});

export const persistQueueEntry = createServerFn({ method: "POST" })
  .inputValidator(EnqueueSchema)
  .handler(async ({ data }) => {
    try {
      const { dbSource, getSql } = await import("@/lib/db");
      const sql = await getSql();
      await sql`
        insert into clinic_queue_entries (
          id, patient_id, patient_name, doctor_id, clinic_id,
          visit_type, status, token_number, chief_complaint, consent_verified, vitals_json
        ) values (
          ${data.id}, ${data.patientId}, ${data.patientName}, ${data.doctorId}, ${data.clinicId},
          ${data.visitType}, ${data.status}, ${data.tokenNumber}, ${data.chiefComplaint}, ${data.consentVerified}, ${data.vitalsJson}
        )
        on conflict (id) do update set
          status = excluded.status,
          vitals_json = excluded.vitals_json,
          chief_complaint = excluded.chief_complaint,
          updated_at = CURRENT_TIMESTAMP
      `;
      return { ok: true as const, id: data.id, dbSource };
    } catch {
      return { ok: false as const, id: data.id, dbSource: "local" as const };
    }
  });

const UpdateQueueStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["waiting", "in_consult", "done"]),
});

export const persistQueueStatus = createServerFn({ method: "POST" })
  .inputValidator(UpdateQueueStatusSchema)
  .handler(async ({ data }) => {
    try {
      const { getSql } = await import("@/lib/db");
      const sql = await getSql();
      await sql`
        update clinic_queue_entries
        set status = ${data.status}, updated_at = CURRENT_TIMESTAMP
        where id = ${data.id}
      `;
      return { ok: true as const, id: data.id, status: data.status };
    } catch {
      return { ok: false as const, id: data.id, status: data.status };
    }
  });

const SaveEncounterSchema = z.object({
  id: z.string().min(1),
  patientId: z.string().min(1),
  doctorId: z.string().min(1),
  clinicId: z.string().min(1),
  appointmentId: z.string().optional(),
  transcript: z.string().default(""),
  soapJson: z.string().min(2),
  patientSummary: z.string().default(""),
  diagnosis: z.string().min(1),
  approvedBy: z.string().min(1),
});

export const persistApprovedEncounter = createServerFn({ method: "POST" })
  .inputValidator(SaveEncounterSchema)
  .handler(async ({ data }) => {
    try {
      const { dbSource, getSql } = await import("@/lib/db");
      const sql = await getSql();
      await sql`
        insert into clinical_encounters (
          id, patient_id, doctor_id, clinic_id, appointment_id,
          transcript, soap_json, patient_summary, diagnosis, ai_draft_status, audio_purged, approved_by
        ) values (
          ${data.id}, ${data.patientId}, ${data.doctorId}, ${data.clinicId}, ${data.appointmentId ?? null},
          ${data.transcript}, ${data.soapJson}, ${data.patientSummary}, ${data.diagnosis}, 'approved', true, ${data.approvedBy}
        )
        on conflict (id) do update set
          soap_json = excluded.soap_json,
          patient_summary = excluded.patient_summary,
          diagnosis = excluded.diagnosis,
          ai_draft_status = 'approved',
          audio_purged = true,
          approved_at = CURRENT_TIMESTAMP
      `;
      return { ok: true as const, id: data.id, dbSource };
    } catch {
      return { ok: false as const, id: data.id, dbSource: "local" as const };
    }
  });

const SaveReceiptSchema = z.object({
  id: z.string().min(1),
  patientId: z.string().min(1),
  patientName: z.string().min(1),
  doctorId: z.string().min(1),
  clinicId: z.string().min(1),
  encounterId: z.string().optional(),
  itemsJson: z.string().min(2),
  totalAmount: z.number().nonnegative(),
  paymentStatus: z.enum(["pending", "paid"]),
  paymentMethod: z.string().min(1),
});

export const persistClinicReceipt = createServerFn({ method: "POST" })
  .inputValidator(SaveReceiptSchema)
  .handler(async ({ data }) => {
    try {
      const { dbSource, getSql } = await import("@/lib/db");
      const sql = await getSql();
      await sql`
        insert into clinic_receipts (
          id, patient_id, patient_name, doctor_id, clinic_id,
          encounter_id, items_json, total_amount, payment_status, payment_method
        ) values (
          ${data.id}, ${data.patientId}, ${data.patientName}, ${data.doctorId}, ${data.clinicId},
          ${data.encounterId ?? null}, ${data.itemsJson}, ${data.totalAmount}, ${data.paymentStatus}, ${data.paymentMethod}
        )
        on conflict (id) do update set
          payment_status = excluded.payment_status,
          payment_method = excluded.payment_method,
          items_json = excluded.items_json,
          total_amount = excluded.total_amount
      `;
      return { ok: true as const, id: data.id, dbSource };
    } catch {
      return { ok: false as const, id: data.id, dbSource: "local" as const };
    }
  });

const AgentAuditSchema = z.object({
  id: z.string().min(1),
  patientId: z.string().min(1),
  doctorId: z.string().min(1),
  toolName: z.string().min(1),
  riskLevel: z.enum(["low", "assistive", "gated"]),
  inputSummary: z.string().min(1),
  outputSummary: z.string().min(1),
  humanApprovalRequired: z.boolean(),
  approvedByDoctor: z.boolean(),
});

export const persistAgentAudit = createServerFn({ method: "POST" })
  .inputValidator(AgentAuditSchema)
  .handler(async ({ data }) => {
    try {
      const { getSql } = await import("@/lib/db");
      const sql = await getSql();
      await sql`
        insert into ai_agent_audit_log (
          id, patient_id, doctor_id, tool_name, risk_level,
          input_summary, output_summary, human_approval_required, approved_by_doctor
        ) values (
          ${data.id}, ${data.patientId}, ${data.doctorId}, ${data.toolName}, ${data.riskLevel},
          ${data.inputSummary}, ${data.outputSummary}, ${data.humanApprovalRequired}, ${data.approvedByDoctor}
        )
        on conflict (id) do nothing
      `;
      return { ok: true as const, id: data.id };
    } catch {
      return { ok: false as const, id: data.id };
    }
  });

const DemoRequestSchema = z.object({
  id: z.string().min(1),
  fullName: z.string().min(2),
  phone: z.string().min(6),
  email: z.string().email(),
  city: z.string().min(2),
  preferredDate: z.string().min(1),
  message: z.string().default(""),
});

export const persistDemoRequest = createServerFn({ method: "POST" })
  .inputValidator(DemoRequestSchema)
  .handler(async ({ data }) => {
    try {
      const { dbSource, getSql } = await import("@/lib/db");
      const sql = await getSql();
      await sql`
        insert into demo_requests (id, full_name, phone, email, city, preferred_date, message)
        values (${data.id}, ${data.fullName}, ${data.phone}, ${data.email}, ${data.city}, ${data.preferredDate}, ${data.message})
      `;
      return { ok: true as const, id: data.id, dbSource };
    } catch {
      return { ok: false as const, id: data.id, dbSource: "local" as const };
    }
  });
