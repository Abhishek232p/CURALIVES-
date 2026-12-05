import type {
  ClinicalUncertaintyItem,
  DiagnosticTest,
  Medicine,
  Patient,
  PrescriptionMedicine,
  SoapSection,
  VitalsSnapshot,
} from "@/lib/curalives/types";

export interface AgentToolExecutionResult {
  toolName:
    | "fetch_patient_context"
    | "draft_soap_from_voice"
    | "check_allergy_interactions"
    | "suggest_diagnostics_panel"
    | "prepare_prescription_draft"
    | "prepare_clinic_receipt";
  riskLevel: "low" | "assistive" | "gated";
  humanApprovalRequired: boolean;
  summary: string;
  payload: unknown;
  disclaimer: string;
}

export interface SoapDraftOutput {
  soap: SoapSection;
  patientSummary: string;
  suggestedDiagnosis: string;
  uncertainties: ClinicalUncertaintyItem[];
  disclaimer: string;
}

export interface AllergyCheckOutput {
  safe: boolean;
  alerts: Array<{
    medicineName: string;
    allergen: string;
    severity: "critical" | "caution";
    guidance: string;
  }>;
  disclaimer: string;
}

const CLINICAL_DISCLAIMER =
  "AI-generated summary — verify before clinical use. The clinician remains sole decision-maker.";

/**
 * Deterministic multilingual OPD transcript-to-SOAP extractor (English / Hindi / Marathi cues).
 * Never emits an official record directly — always returns an editable draft with uncertainty flags.
 */
export function generateSoapDraftFromTranscript(input: {
  transcript: string;
  patient: Patient;
  vitals: VitalsSnapshot;
  chiefComplaint: string;
}): SoapDraftOutput {
  const raw = input.transcript.trim();
  const lower = raw.toLowerCase();

  const hasFever =
    lower.includes("fever") ||
    lower.includes("बुखार") ||
    lower.includes("ताप") ||
    lower.includes("100") ||
    lower.includes("101");
  const hasNeuropathy =
    lower.includes("burning") ||
    lower.includes("feet") ||
    lower.includes("tingling") ||
    lower.includes("numb");
  const hasChestCue =
    lower.includes("chest") ||
    lower.includes("breath") ||
    lower.includes("palpitation");
  const hasBpCue =
    lower.includes("bp") ||
    lower.includes("pressure") ||
    lower.includes("hypertension") ||
    lower.includes("dizziness") ||
    input.vitals.systolicBP >= 135;
  const hasSugarCue =
    lower.includes("sugar") ||
    lower.includes("glucose") ||
    lower.includes("diabetes") ||
    lower.includes("hba1c") ||
    lower.includes("metformin") ||
    (input.vitals.randomGlucoseMgDl ?? 0) >= 140;

  const subjectiveParts = [
    `${input.patient.firstName} ${input.patient.lastName} (${input.patient.age}y/${input.patient.gender === "male" ? "M" : input.patient.gender === "female" ? "F" : "O"}) presents with: ${input.chiefComplaint}.`,
  ];
  if (raw) {
    subjectiveParts.push(`Captured consult narrative: "${raw.slice(0, 260)}${raw.length > 260 ? "..." : ""}"`);
  }
  if (input.patient.allergies.length > 0) {
    subjectiveParts.push(`Reported allergies: ${input.patient.allergies.join(", ")}.`);
  }

  const objective = [
    `Vitals: BP ${input.vitals.systolicBP}/${input.vitals.diastolicBP} mmHg, HR ${input.vitals.heartRate} bpm, SpO2 ${input.vitals.spo2}%, Temp ${input.vitals.temperatureF}°F${input.vitals.weightKg ? `, Wt ${input.vitals.weightKg} kg` : ""}${input.vitals.randomGlucoseMgDl ? `, RBS ${input.vitals.randomGlucoseMgDl} mg/dL` : ""}.`,
    `Active conditions on file: ${input.patient.chronicConditions.length > 0 ? input.patient.chronicConditions.join("; ") : "None documented"}.`,
  ].join(" ");

  let suggestedDiagnosis = "Acute Outpatient Review — Clinician Confirmation Required";
  if (hasSugarCue && hasBpCue) {
    suggestedDiagnosis =
      "Type 2 Diabetes Mellitus (suboptimal glycemic control) | Essential Hypertension";
  } else if (hasChestCue) {
    suggestedDiagnosis =
      "Exertional Chest Discomfort — Rule Out Ischemic Etiology (Urgent Eval)";
  } else if (hasFever) {
    suggestedDiagnosis = "Acute Febrile Illness — Viral vs. Bacterial Workup";
  } else if (input.patient.chronicConditions.length > 0) {
    suggestedDiagnosis = `${input.patient.chronicConditions[0]} — Chronic Care Follow-up`;
  }

  const assessmentParts = [
    `Working impression (draft): ${suggestedDiagnosis}.`,
  ];
  if (hasNeuropathy) {
    assessmentParts.push("Peripheral sensory symptoms noted — evaluate diabetic neuropathy.");
  }
  if (input.vitals.systolicBP >= 140) {
    assessmentParts.push("Clinic BP reading elevated above 140 mmHg threshold; correlate with home log.");
  }

  const planParts = [
    "1. Review and verify proposed medication adjustments (ensure zero allergy conflict).",
  ];
  if (hasSugarCue) {
    planParts.push("2. Order/review HbA1c and fasting lipid profile; reinforce low-GI meal pattern.");
  } else if (hasChestCue) {
    planParts.push("2. Immediate 12-Lead ECG + cardiology evaluation recommended.");
  } else {
    planParts.push("2. Targeted laboratory screening if symptoms persist >72 hours.");
  }
  planParts.push("3. Schedule structured follow-up and generate itemized OPD receipt.");

  const uncertainties: ClinicalUncertaintyItem[] = [];
  if (raw.length < 25) {
    uncertainties.push({
      field: "subjective",
      excerpt: "Brief or minimal voice capture",
      reason: "Transcript under 25 characters — confirm symptom onset & severity manually.",
      resolved: false,
    });
  }
  if (hasFever && !lower.includes("100") && !lower.includes("101") && !lower.includes("102")) {
    uncertainties.push({
      field: "objective",
      excerpt: `Temp ${input.vitals.temperatureF}°F`,
      reason: "Fever mentioned verbally; confirm peak home temperature reading.",
      resolved: false,
    });
  }
  if (hasNeuropathy || hasChestCue) {
    uncertainties.push({
      field: "assessment",
      excerpt: suggestedDiagnosis,
      reason: "Differential impression drafted by AI — clinician must confirm final diagnosis.",
      resolved: false,
    });
  }

  const patientSummary = `Visited Dr. for ${input.chiefComplaint.toLowerCase()}. Vitals recorded (BP ${input.vitals.systolicBP}/${input.vitals.diastolicBP}). Follow medication & follow-up instructions shared after doctor approval.`;

  return {
    soap: {
      subjective: subjectiveParts.join(" "),
      objective,
      assessment: assessmentParts.join(" "),
      plan: planParts.join("\n"),
    },
    patientSummary,
    suggestedDiagnosis,
    uncertainties,
    disclaimer: CLINICAL_DISCLAIMER,
  };
}

/**
 * Cross-checks draft medicines against documented patient allergies & salt compositions.
 */
export function checkAllergyInteractions(input: {
  patient: Patient;
  draftMedicines: PrescriptionMedicine[];
  catalog: Medicine[];
}): AllergyCheckOutput {
  const alerts: AllergyCheckOutput["alerts"] = [];
  const allergiesLower = input.patient.allergies.map((a) => a.toLowerCase());

  for (const med of input.draftMedicines) {
    const catalogMed = input.catalog.find((m) => m.id === med.medicineId);
    const searchable = [
      med.medicineName,
      catalogMed?.genericName ?? "",
      ...(catalogMed?.saltComposition ?? []),
    ]
      .join(" ")
      .toLowerCase();

    if (
      allergiesLower.some((a) => a.includes("penicillin")) &&
      (searchable.includes("amoxicillin") ||
        searchable.includes("ampicillin") ||
        searchable.includes("augmentin") ||
        searchable.includes("penicillin"))
    ) {
      alerts.push({
        medicineName: med.medicineName,
        allergen: "Penicillin",
        severity: "critical",
        guidance:
          "Documented Penicillin allergy — contraindicated with beta-lactam aminopenicillins. Substitute per clinical judgment.",
      });
    }

    if (
      allergiesLower.some((a) => a.includes("sulfa")) &&
      (searchable.includes("glimepiride") || searchable.includes("sulfamethoxazole"))
    ) {
      alerts.push({
        medicineName: med.medicineName,
        allergen: "Sulfa / Sulfonamide",
        severity: "caution",
        guidance:
          "Sulfonylurea moiety present — monitor or select non-sulfonylurea alternative if severe sulfa hypersensitivity.",
      });
    }

    if (
      allergiesLower.some((a) => a.includes("aspirin") || a.includes("nsaid")) &&
      (searchable.includes("clopidogrel") || searchable.includes("ibuprofen") || searchable.includes("diclofenac"))
    ) {
      alerts.push({
        medicineName: med.medicineName,
        allergen: "NSAID / Antiplatelet sensitivity",
        severity: "caution",
        guidance: "Verify GI & hypersensitivity tolerance prior to issuing.",
      });
    }
  }

  return {
    safe: alerts.length === 0,
    alerts,
    disclaimer: "Automated screening aid only — clinician verifies final safety.",
  };
}

export function recommendDiagnosticTestsForPatient(input: {
  patient: Patient;
  chiefComplaint: string;
  catalog: DiagnosticTest[];
}): Array<{ test: DiagnosticTest; reason: string; priority: "routine" | "urgent" }> {
  const text = `${input.chiefComplaint} ${input.patient.chronicConditions.join(" ")}`.toLowerCase();
  const picks: Array<{ test: DiagnosticTest; reason: string; priority: "routine" | "urgent" }> = [];

  for (const test of input.catalog) {
    if (test.id === "test-2" && (text.includes("diabetes") || text.includes("glucose") || text.includes("sugar"))) {
      picks.push({ test, reason: "3-month glycemic tracking for Type 2 Diabetes review", priority: "routine" });
    } else if (test.id === "test-3" && (text.includes("dyslipidemia") || text.includes("hypertension") || text.includes("cardiac"))) {
      picks.push({ test, reason: "Cardiometabolic LDL/Triglyceride risk stratification", priority: "routine" });
    } else if (test.id === "test-7" && (text.includes("chest") || text.includes("palpitation") || text.includes("hypertension"))) {
      picks.push({
        test,
        reason: "Baseline 12-lead ECG to rule out rhythm or ischemic changes",
        priority: text.includes("chest") ? "urgent" : "routine",
      });
    } else if (test.id === "test-1" && (text.includes("fever") || text.includes("fatigue") || text.includes("weakness"))) {
      picks.push({ test, reason: "Evaluate hemoglobin, WBC differential, and platelet count", priority: "routine" });
    }
  }

  if (picks.length === 0 && input.catalog[0]) {
    picks.push({
      test: input.catalog[0],
      reason: "Baseline routine hematology screen",
      priority: "routine",
    });
  }

  return picks;
}
