import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
};

type AnswerValue = number | boolean | string | string[];

function fhirJson(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/fhir+json; charset=utf-8",
    },
  });
}

function operationOutcome(
  severity: "error" | "warning" | "information",
  diagnostics: string,
  status = 400
): Response {
  return fhirJson(
    {
      resourceType: "OperationOutcome",
      issue: [
        {
          severity,
          code: status === 401 ? "login" : status === 403 ? "forbidden" : "processing",
          diagnostics,
        },
      ],
    },
    status
  );
}

function getExt(extensions: unknown, suffix: string): any | undefined {
  if (!Array.isArray(extensions)) return undefined;
  return extensions.find(
    (e: any) => typeof e?.url === "string" && e.url.endsWith(suffix)
  );
}

async function computeCanonicalSha256(params: {
  patientId: string;
  authoredIso8601: string;
  checkpointLabel: string;
  patientCallRequested: boolean;
  verbatimComment: string;
  answers: Record<string, AnswerValue>;
}): Promise<string> {
  const sortedKeys = Object.keys(params.answers).sort();
  const answerStr = sortedKeys
    .map((k) => {
      const val = params.answers[k];
      if (typeof val === "boolean") return `${k}:${val ? "true" : "false"}`;
      if (typeof val === "number") return `${k}:${String(val)}`;
      if (Array.isArray(val)) return `${k}:${[...val].map(String).sort().join(",")}`;
      return `${k}:${String(val)}`;
    })
    .join("|");

  const canonical =
    `patientId=${params.patientId}\n` +
    `authored=${params.authoredIso8601}\n` +
    `checkpoint=${params.checkpointLabel}\n` +
    `callRequested=${params.patientCallRequested ? "true" : "false"}\n` +
    `verbatimComment=${params.verbatimComment}\n` +
    `answers=${answerStr}`;

  const data = new TextEncoder().encode(canonical);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function calcPostpartumDay(deliveryDate: string): number {
  const d = new Date(deliveryDate);
  if (Number.isNaN(d.getTime())) return 7;
  const diff = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, Math.min(42, diff));
}

function buildProfileSnapshotFromRow(patient: any, profile?: any) {
  const deliveryDate = patient?.delivery_date ?? "2026-11-15";
  return {
    fullName: profile?.full_name ?? "Patient",
    dob: patient?.dob ?? "",
    babyDob: patient?.baby_dob ?? undefined,
    deliveryDate,
    postpartumDay: calcPostpartumDay(deliveryDate),
    deliveryType: patient?.delivery_type ?? "Vaginal Delivery",
    phone: profile?.phone ?? "",
    allergies: Array.isArray(patient?.allergies) ? patient.allergies : [],
    bloodType: patient?.blood_type ?? "Unknown",
    currentMedications: patient?.current_medications ?? "",
    healthConditions: patient?.health_conditions ?? "",
    mentalHealthHistory: patient?.mental_health_history ?? "",
    familyHistory: patient?.family_history ?? "",
  };
}

function mapPatientToFhir(patient: any, profile?: any, clinic?: any) {
  const fullName = profile?.full_name ?? "Patient";
  const parts = fullName.trim().split(/\s+/);
  const given = parts.slice(0, -1);
  const family = parts.length > 1 ? parts[parts.length - 1] : parts[0];

  return {
    resourceType: "Patient",
    id: patient.id,
    meta: {
      profile: ["http://ontariohealth.ca/fhir/StructureDefinition/ca-on-patient"],
    },
    active: true,
    name: [
      {
        use: "official",
        text: fullName,
        family,
        given: given.length ? given : [family],
      },
    ],
    telecom: profile?.phone
      ? [{ system: "phone", value: profile.phone, use: "mobile" }]
      : [],
    birthDate: patient.dob ?? undefined,
    managingOrganization: {
      reference: `Organization/${patient.clinic_id}`,
      display: clinic?.name ?? "Grand River Postpartum Clinic",
    },
    extension: [
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/delivery-date",
        valueDate: patient.delivery_date,
      },
      ...(patient.baby_dob
        ? [
            {
              url: "https://pcmaternal.ca/fhir/StructureDefinition/baby-dob",
              valueDate: patient.baby_dob,
            },
          ]
        : []),
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/delivery-type",
        valueString: patient.delivery_type,
      },
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/allergies",
        valueString: JSON.stringify(patient.allergies ?? []),
      },
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/blood-type",
        valueString: patient.blood_type ?? "Unknown",
      },
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/current-medications",
        valueString: patient.current_medications ?? "",
      },
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/health-conditions",
        valueString: patient.health_conditions ?? "",
      },
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/mental-health-history",
        valueString: patient.mental_health_history ?? "",
      },
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/family-history",
        valueString: patient.family_history ?? "",
      },
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/phipa-consent",
        valueBoolean: Boolean(patient.phipa_consent),
      },
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/ping-active",
        valueBoolean: Boolean(patient.ping_active),
      },
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/ping-message",
        valueString: patient.ping_message ?? "",
      },
    ],
  };
}

function mapQuestionnaireToFhir(q: any) {
  const sections = Array.isArray(q.sections) ? q.sections : [];
  return {
    resourceType: "Questionnaire",
    id: q.id,
    name: q.slug ?? q.id,
    status: q.is_active ? "active" : "retired",
    title: q.title,
    description: q.description ?? "",
    version: q.version,
    publisher: `Organization/${q.clinic_id}`,
    extension: [
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/form-slug",
        valueString: q.slug ?? q.id,
      },
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/form-category",
        valueString: q.category ?? "custom",
      },
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/form-source",
        valueString: q.source ?? "built_in",
      },
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/is-default-form",
        valueBoolean: Boolean(q.is_default),
      },
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/scoring-mode",
        valueString: q.scoring_mode ?? "none",
      },
      ...(typeof q.max_score === "number"
        ? [
            {
              url: "https://pcmaternal.ca/fhir/StructureDefinition/max-score",
              valueInteger: q.max_score,
            },
          ]
        : []),
    ],
    item: sections.map((sec: any) => ({
      linkId: sec.id,
      text: sec.title,
      type: "group",
      extension: [
        {
          url: "https://pcmaternal.ca/fhir/StructureDefinition/tag-label",
          valueString: sec.tagLabel ?? sec.title,
        },
        ...(sec.description
          ? [
              {
                url: "https://pcmaternal.ca/fhir/StructureDefinition/section-description",
                valueString: sec.description,
              },
            ]
          : []),
      ],
      item: (sec.questions ?? []).map((qu: any) => {
        const fhirType =
          qu.type === "scale"
            ? "integer"
            : qu.type === "choice" || qu.type === "multi_select"
            ? "choice"
            : "boolean";
        return {
          linkId: qu.id,
          text: qu.label,
          type: fhirType,
          ...(qu.type === "multi_select" ? { repeats: true } : {}),
          ...(Array.isArray(qu.enableWhen) && qu.enableWhen.length > 0
            ? {
                enableBehavior: qu.enableBehavior ?? "all",
                enableWhen: qu.enableWhen.map((ew: any) => ({
                  question: ew.questionId,
                  operator: ew.operator ?? "=",
                  ...(typeof ew.answerBoolean === "boolean"
                    ? { answerBoolean: ew.answerBoolean }
                    : typeof ew.answerNumber === "number"
                    ? { answerInteger: ew.answerNumber }
                    : typeof ew.answerString === "string"
                    ? { answerString: ew.answerString }
                    : {}),
                })),
              }
            : {}),
          ...(Array.isArray(qu.options) && qu.options.length > 0
            ? {
                answerOption: qu.options.map((opt: any) => ({
                  valueCoding: {
                    code: opt.value,
                    display: opt.label,
                  },
                  extension: [
                    ...(typeof opt.score === "number"
                      ? [
                          {
                            url: "http://hl7.org/fhir/StructureDefinition/ordinalValue",
                            valueDecimal: opt.score,
                          },
                        ]
                      : []),
                    ...(opt.urgent
                      ? [
                          {
                            url: "https://pcmaternal.ca/fhir/StructureDefinition/urgent-warning",
                            valueBoolean: true,
                          },
                        ]
                      : []),
                    ...(opt.urgentCategory
                      ? [
                          {
                            url: "https://pcmaternal.ca/fhir/StructureDefinition/urgent-category",
                            valueString: opt.urgentCategory,
                          },
                        ]
                      : []),
                  ],
                })),
              }
            : {}),
          extension: [
            ...(qu.urgent
              ? [
                  {
                    url: "https://pcmaternal.ca/fhir/StructureDefinition/urgent-warning",
                    valueBoolean: true,
                  },
                ]
              : []),
            ...(qu.urgentCategory
              ? [
                  {
                    url: "https://pcmaternal.ca/fhir/StructureDefinition/urgent-category",
                    valueString: qu.urgentCategory,
                  },
                ]
              : []),
            ...(qu.helperText
              ? [
                  {
                    url: "https://pcmaternal.ca/fhir/StructureDefinition/helper-text",
                    valueString: qu.helperText,
                  },
                ]
              : []),
            ...(qu.type === "scale"
              ? [
                  {
                    url: "http://hl7.org/fhir/StructureDefinition/minValue",
                    valueInteger: qu.min ?? 0,
                  },
                  {
                    url: "http://hl7.org/fhir/StructureDefinition/maxValue",
                    valueInteger: qu.max ?? 10,
                  },
                  ...(qu.minLabel
                    ? [
                        {
                          url: "https://pcmaternal.ca/fhir/StructureDefinition/min-label",
                          valueString: qu.minLabel,
                        },
                      ]
                    : []),
                  ...(qu.maxLabel
                    ? [
                        {
                          url: "https://pcmaternal.ca/fhir/StructureDefinition/max-label",
                          valueString: qu.maxLabel,
                        },
                      ]
                    : []),
                ]
              : []),
          ],
        };
      }),
    })),
  };
}

function parseSectionsFromFhirBody(body: any) {
  return (body?.item ?? []).map((secItem: any) => {
    const tagExt = getExt(secItem.extension, "tag-label");
    const descExt = getExt(secItem.extension, "section-description");
    return {
      id: secItem.linkId,
      title: secItem.text,
      tagLabel: tagExt?.valueString ?? secItem.text,
      ...(descExt?.valueString ? { description: descExt.valueString } : {}),
      questions: (secItem.item ?? []).map((qItem: any) => {
        const urgentExt = getExt(qItem.extension, "urgent-warning");
        const urgentCatExt = getExt(qItem.extension, "urgent-category");
        const helperExt = getExt(qItem.extension, "helper-text");
        const minExt = getExt(qItem.extension, "minValue");
        const maxExt = getExt(qItem.extension, "maxValue");
        const minLabelExt = getExt(qItem.extension, "min-label");
        const maxLabelExt = getExt(qItem.extension, "max-label");

        let type = "boolean";
        if (qItem.type === "integer" || qItem.type === "decimal") {
          type = "scale";
        } else if (qItem.type === "choice" || qItem.type === "open-choice") {
          type = qItem.repeats === true ? "multi_select" : "choice";
        }

        const options = Array.isArray(qItem.answerOption)
          ? qItem.answerOption.map((opt: any, idx: number) => {
              const scoreExt = getExt(opt.extension, "ordinalValue");
              const optUrgent = getExt(opt.extension, "urgent-warning");
              const optUrgentCat = getExt(opt.extension, "urgent-category");
              const score =
                typeof scoreExt?.valueDecimal === "number"
                  ? scoreExt.valueDecimal
                  : typeof scoreExt?.valueInteger === "number"
                  ? scoreExt.valueInteger
                  : undefined;
              return {
                value:
                  opt?.valueCoding?.code ??
                  opt?.valueString ??
                  String(opt?.valueInteger ?? `opt_${idx}`),
                label:
                  opt?.valueCoding?.display ??
                  opt?.valueString ??
                  opt?.valueCoding?.code ??
                  `Option ${idx + 1}`,
                ...(typeof score === "number" ? { score } : {}),
                ...(optUrgent?.valueBoolean ? { urgent: true } : {}),
                ...(optUrgentCat?.valueString
                  ? { urgentCategory: optUrgentCat.valueString }
                  : {}),
              };
            })
          : undefined;

        const enableWhen = Array.isArray(qItem.enableWhen)
          ? qItem.enableWhen.map((ew: any) => ({
              questionId: ew.question,
              operator: ew.operator ?? "=",
              ...(typeof ew.answerBoolean === "boolean"
                ? { answerBoolean: ew.answerBoolean }
                : typeof ew.answerInteger === "number"
                ? { answerNumber: ew.answerInteger }
                : typeof ew.answerDecimal === "number"
                ? { answerNumber: ew.answerDecimal }
                : typeof ew.answerString === "string"
                ? { answerString: ew.answerString }
                : ew?.answerCoding?.code
                ? { answerString: ew.answerCoding.code }
                : {}),
            }))
          : undefined;

        return {
          id: qItem.linkId,
          label: qItem.text,
          type,
          ...(helperExt?.valueString ? { helperText: helperExt.valueString } : {}),
          ...(urgentExt?.valueBoolean ? { urgent: true } : {}),
          ...(urgentCatExt?.valueString
            ? { urgentCategory: urgentCatExt.valueString }
            : {}),
          ...(type === "scale"
            ? {
                min: minExt?.valueInteger ?? 0,
                max: maxExt?.valueInteger ?? 10,
                ...(minLabelExt?.valueString ? { minLabel: minLabelExt.valueString } : {}),
                ...(maxLabelExt?.valueString ? { maxLabel: maxLabelExt.valueString } : {}),
              }
            : {}),
          ...(options && options.length > 0 ? { options } : {}),
          ...(enableWhen && enableWhen.length > 0
            ? {
                enableWhen,
                ...(qItem.enableBehavior ? { enableBehavior: qItem.enableBehavior } : {}),
              }
            : {}),
        };
      }),
    };
  });
}

function mapResponseToFhir(row: any, patientName?: string, actions: any[] = []) {
  const answersObj: Record<string, AnswerValue> = row.answers ?? {};
  const answerItems = Object.entries(answersObj).map(([k, v]) => {
    let answer: Array<Record<string, unknown>>;
    if (typeof v === "boolean") {
      answer = [{ valueBoolean: v }];
    } else if (typeof v === "number") {
      answer = [{ valueInteger: v }];
    } else if (Array.isArray(v)) {
      answer = v.map((entry) => ({ valueString: String(entry) }));
    } else {
      answer = [{ valueString: String(v) }];
    }
    return { linkId: k, answer };
  });

  const extensions: Array<Record<string, unknown>> = [
    {
      url: "https://pcmaternal.ca/fhir/StructureDefinition/submission-type",
      valueString: row.submission_type,
    },
    {
      url: "https://pcmaternal.ca/fhir/StructureDefinition/checkpoint-label",
      valueString: row.checkpoint_label,
    },
    {
      url: "https://pcmaternal.ca/fhir/StructureDefinition/questionnaire-title",
      valueString: row.questionnaire_title ?? "Postpartum Recovery Check-In",
    },
    {
      url: "https://pcmaternal.ca/fhir/StructureDefinition/patient-call-requested",
      valueBoolean: Boolean(row.patient_call_requested),
    },
    {
      url: "https://pcmaternal.ca/fhir/StructureDefinition/review-status",
      valueString: row.review_status,
    },
    {
      url: "https://pcmaternal.ca/fhir/StructureDefinition/integrity-sha256",
      valueString: row.integrity_hash,
    },
    {
      url: "https://pcmaternal.ca/fhir/StructureDefinition/selected-tags",
      valueString: JSON.stringify(row.selected_tags ?? []),
    },
    {
      url: "https://pcmaternal.ca/fhir/StructureDefinition/clinician-actions",
      valueString: JSON.stringify(actions),
    },
    {
      url: "https://pcmaternal.ca/fhir/StructureDefinition/patient-profile-snapshot",
      valueString: JSON.stringify(row.patient_profile_snapshot ?? {}),
    },
  ];

  if (typeof row.computed_score === "number") {
    extensions.push({
      url: "https://pcmaternal.ca/fhir/StructureDefinition/computed-score",
      valueInteger: row.computed_score,
    });
  }

  return {
    resourceType: "QuestionnaireResponse",
    id: row.id,
    status: "completed",
    questionnaire: `Questionnaire/${row.questionnaire_id}`,
    subject: {
      reference: `Patient/${row.patient_id}`,
      display: patientName ?? undefined,
    },
    authored: row.authored_at,
    extension: extensions,
    item: [
      {
        linkId: "structuredAnswers",
        text: "Structured Check-In Answers",
        item: answerItems,
      },
      {
        linkId: "verbatimComment",
        text: "Patient's Written Notes",
        answer: [{ valueString: row.verbatim_comment }],
      },
    ],
  };
}

function mapAssignmentToFhirTask(row: any) {
  const fhirStatus =
    row.status === "completed"
      ? "completed"
      : row.status === "dismissed"
      ? "cancelled"
      : "requested";

  return {
    resourceType: "Task",
    id: row.id,
    status: fhirStatus,
    intent: "order",
    focus: { reference: `Questionnaire/${row.questionnaire_id}` },
    ...(row.patient_id ? { for: { reference: `Patient/${row.patient_id}` } } : {}),
    requester: {
      reference: row.assigned_by ? `Practitioner/${row.assigned_by}` : undefined,
      display: row.user_profiles?.full_name ?? "Sarah Jenkins, RN",
    },
    owner: { reference: `Organization/${row.clinic_id}` },
    authoredOn: row.created_at,
    description: row.note ?? "",
    ...(row.completed_response_id
      ? {
          output: [
            {
              type: { text: "QuestionnaireResponse" },
              valueReference: {
                reference: `QuestionnaireResponse/${row.completed_response_id}`,
              },
            },
          ],
        }
      : {}),
  };
}

function mapDocumentReferenceToFhir(doc: any) {
  return {
    resourceType: "DocumentReference",
    id: doc.id,
    status: "current",
    category: [{ text: doc.category }],
    description: doc.summary ?? "",
    content: [
      {
        attachment: {
          contentType: "text/html",
          url: doc.url,
          title: doc.title,
        },
      },
    ],
    custodian: {
      reference: `Organization/${doc.clinic_id}`,
    },
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const authHeader = req.headers.get("Authorization");

  if (!authHeader) {
    return operationOutcome("error", "Missing Authorization Bearer token", 401);
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return operationOutcome("error", "Invalid or expired session token", 401);
  }

  const { data: callerProfile } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const url = new URL(req.url);
  const marker = "/fhir";
  const markerIdx = url.pathname.indexOf(marker);
  const subPath = markerIdx >= 0 ? url.pathname.slice(markerIdx + marker.length) : url.pathname;
  const segments = subPath.split("/").filter(Boolean);
  const resource = segments[0] ?? "";
  const resourceId = segments[1];

  try {
    // -------------------------------------------------------------------------
    // 1. GET /fhir/Patient/:id, POST /fhir/Patient, PUT /fhir/Patient/:id
    // -------------------------------------------------------------------------
    if (resource === "Patient") {
      if (req.method === "GET") {
        if (!resourceId) {
          const { data: rows, error } = await supabase
            .from("patients")
            .select("*, user_profiles(full_name, phone), clinics(name)");
          if (error) return operationOutcome("error", error.message, 400);
          return fhirJson({
            resourceType: "Bundle",
            type: "searchset",
            total: rows?.length ?? 0,
            entry: (rows ?? []).map((p: any) => ({
              resource: mapPatientToFhir(p, p.user_profiles, p.clinics),
            })),
          });
        }

        const { data: patient, error } = await supabase
          .from("patients")
          .select("*, user_profiles(full_name, phone), clinics(name)")
          .eq("id", resourceId)
          .single();

        if (error || !patient) {
          return operationOutcome("error", error?.message ?? "Patient not found", 404);
        }
        return fhirJson(mapPatientToFhir(patient, patient.user_profiles, patient.clinics));
      }

      if (req.method === "POST" && resourceId && segments[2] === "ping") {
        if (callerProfile?.role !== "clinician") {
          return operationOutcome("error", "Only clinicians can send check-in invites", 403);
        }
        const body = await req.json().catch(() => ({}));
        const pingMessage =
          String(body?.message ?? "").trim() ||
          `${callerProfile.full_name} invited you to complete your recovery check-in`;

        const { data: updated, error } = await supabase
          .from("patients")
          .update({ ping_active: true, ping_message: pingMessage })
          .eq("id", resourceId)
          .select("*, user_profiles(full_name, phone), clinics(name)")
          .single();

        if (error || !updated) {
          return operationOutcome("error", error?.message ?? "Failed to send check-in invite", 400);
        }
        return fhirJson(mapPatientToFhir(updated, updated.user_profiles, updated.clinics));
      }

      if (req.method === "POST" || (req.method === "PUT" && resourceId)) {
        const body = await req.json();
        const fullName =
          body?.name?.[0]?.text ??
          [...(body?.name?.[0]?.given ?? []), body?.name?.[0]?.family].filter(Boolean).join(" ") ??
          callerProfile?.full_name ??
          "Patient";
        const phone = body?.telecom?.[0]?.value ?? callerProfile?.phone ?? "";
        const clinicRef = body?.managingOrganization?.reference?.replace("Organization/", "");
        const clinicId =
          clinicRef || callerProfile?.clinic_id || "11111111-1111-1111-1111-111111111111";

        const deliveryDate = getExt(body?.extension, "delivery-date")?.valueDate ?? body?.deliveryDate;
        const babyDob = getExt(body?.extension, "baby-dob")?.valueDate ?? body?.babyDob ?? null;
        const deliveryType =
          getExt(body?.extension, "delivery-type")?.valueString ?? body?.deliveryType ?? "Vaginal Delivery";
        const phipaConsent = Boolean(getExt(body?.extension, "phipa-consent")?.valueBoolean ?? true);

        let allergies: string[] = [];
        const allergiesRaw = getExt(body?.extension, "allergies")?.valueString;
        if (allergiesRaw) {
          try {
            const parsed = JSON.parse(allergiesRaw);
            if (Array.isArray(parsed)) allergies = parsed.map(String);
          } catch {
            allergies = [];
          }
        }
        const bloodType = getExt(body?.extension, "blood-type")?.valueString ?? "Unknown";
        const currentMedications =
          getExt(body?.extension, "current-medications")?.valueString ?? "";
        const healthConditions =
          getExt(body?.extension, "health-conditions")?.valueString ?? "";
        const mentalHealthHistory =
          getExt(body?.extension, "mental-health-history")?.valueString ?? "";
        const familyHistory =
          getExt(body?.extension, "family-history")?.valueString ?? "";

        if (req.method === "PUT" && resourceId) {
          const { data: updated, error: updErr } = await supabase
            .from("patients")
            .update({
              ...(body?.birthDate ? { dob: body.birthDate } : {}),
              ...(babyDob !== null ? { baby_dob: babyDob } : {}),
              ...(deliveryDate ? { delivery_date: deliveryDate } : {}),
              ...(deliveryType ? { delivery_type: deliveryType } : {}),
              allergies,
              blood_type: bloodType,
              current_medications: currentMedications,
              health_conditions: healthConditions,
              mental_health_history: mentalHealthHistory,
              family_history: familyHistory,
            })
            .eq("id", resourceId)
            .select("*, user_profiles(full_name, phone), clinics(name)")
            .single();

          if (updErr || !updated) {
            return operationOutcome("error", updErr?.message ?? "Failed to update patient profile", 400);
          }
          return fhirJson(mapPatientToFhir(updated, updated.user_profiles, updated.clinics));
        }

        if (!deliveryDate) {
          return operationOutcome("error", "delivery-date extension is required", 400);
        }

        const { error: profileErr } = await supabase.from("user_profiles").upsert({
          id: user.id,
          role: "patient",
          clinic_id: clinicId,
          full_name: fullName,
          phone,
        });
        if (profileErr) return operationOutcome("error", profileErr.message, 400);

        const { data: inserted, error: patErr } = await supabase
          .from("patients")
          .upsert(
            {
              user_id: user.id,
              clinic_id: clinicId,
              dob: body?.birthDate ?? null,
              baby_dob: babyDob ?? deliveryDate,
              delivery_date: deliveryDate,
              delivery_type: deliveryType,
              allergies,
              blood_type: bloodType,
              current_medications: currentMedications,
              health_conditions: healthConditions,
              mental_health_history: mentalHealthHistory,
              family_history: familyHistory,
              phipa_consent: phipaConsent,
              consent_timestamp: phipaConsent ? new Date().toISOString() : null,
              ping_active: true,
              ping_message: "Sarah Jenkins, RN invited you to complete your check-in",
            },
            { onConflict: "user_id" }
          )
          .select("*, user_profiles(full_name, phone), clinics(name)")
          .single();

        if (patErr || !inserted) {
          return operationOutcome("error", patErr?.message ?? "Failed to register patient", 400);
        }

        return fhirJson(mapPatientToFhir(inserted, inserted.user_profiles, inserted.clinics), 201);
      }
    }

    // -------------------------------------------------------------------------
    // 2. GET / POST / PUT /fhir/Questionnaire
    // -------------------------------------------------------------------------
    if (resource === "Questionnaire") {
      if (req.method === "GET") {
        const clinicId =
          url.searchParams.get("clinic") ??
          callerProfile?.clinic_id ??
          "11111111-1111-1111-1111-111111111111";
        const { data: rows, error } = await supabase
          .from("questionnaires")
          .select("*")
          .eq("clinic_id", clinicId)
          .eq("is_active", true)
          .order("is_default", { ascending: false })
          .order("created_at", { ascending: true });

        if (error) return operationOutcome("error", error.message, 400);
        return fhirJson({
          resourceType: "Bundle",
          type: "searchset",
          total: rows?.length ?? 0,
          entry: (rows ?? []).map((q: any) => ({ resource: mapQuestionnaireToFhir(q) })),
        });
      }

      if (req.method === "POST") {
        if (callerProfile?.role !== "clinician") {
          return operationOutcome("error", "Only clinicians can upload clinic questionnaires", 403);
        }
        const body = await req.json();
        const clinicId =
          body?.publisher?.replace("Organization/", "") ??
          callerProfile?.clinic_id ??
          "11111111-1111-1111-1111-111111111111";
        const sections = parseSectionsFromFhirBody(body);
        const title = String(body?.title ?? "Custom Clinic Questionnaire").trim();
        const slug =
          getExt(body?.extension, "form-slug")?.valueString ??
          body?.name ??
          title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const category = getExt(body?.extension, "form-category")?.valueString ?? "custom";
        const source = getExt(body?.extension, "form-source")?.valueString ?? "uploaded_fhir";
        const isDefault = Boolean(getExt(body?.extension, "is-default-form")?.valueBoolean);
        const scoringMode = getExt(body?.extension, "scoring-mode")?.valueString ?? "none";
        const maxScore = getExt(body?.extension, "max-score")?.valueInteger ?? null;

        const { data: inserted, error } = await supabase
          .from("questionnaires")
          .insert({
            clinic_id: clinicId,
            slug,
            title,
            description: String(body?.description ?? ""),
            version: String(body?.version ?? "1.0"),
            category,
            source,
            is_default: isDefault,
            scoring_mode: scoringMode,
            max_score: maxScore,
            sections,
            is_active: true,
          })
          .select("*")
          .single();

        if (error || !inserted) {
          return operationOutcome("error", error?.message ?? "Failed to upload questionnaire", 400);
        }
        return fhirJson(mapQuestionnaireToFhir(inserted), 201);
      }

      if (req.method === "PUT" && resourceId) {
        if (callerProfile?.role !== "clinician") {
          return operationOutcome("error", "Only clinicians can modify clinic questionnaires", 403);
        }
        const body = await req.json();
        const sections = parseSectionsFromFhirBody(body);
        const scoringMode = getExt(body?.extension, "scoring-mode")?.valueString;
        const maxScore = getExt(body?.extension, "max-score")?.valueInteger;

        const { data: updated, error } = await supabase
          .from("questionnaires")
          .update({
            title: body?.title ?? "Postpartum Recovery Check-In",
            description: body?.description ?? "",
            version: body?.version ?? "1.0",
            ...(scoringMode ? { scoring_mode: scoringMode } : {}),
            ...(typeof maxScore === "number" ? { max_score: maxScore } : {}),
            sections,
          })
          .eq("id", resourceId)
          .select("*")
          .single();

        if (error || !updated) {
          return operationOutcome("error", error?.message ?? "Update failed", 400);
        }
        return fhirJson(mapQuestionnaireToFhir(updated));
      }
    }

    // -------------------------------------------------------------------------
    // 3. GET / POST /fhir/Task (Clinician Form Assignments)
    // -------------------------------------------------------------------------
    if (resource === "Task") {
      if (req.method === "GET") {
        const patientId = url.searchParams.get("patient");
        let query = supabase
          .from("patient_form_assignments")
          .select("*, user_profiles(full_name)")
          .order("created_at", { ascending: false });

        if (patientId) {
          query = query.or(`patient_id.eq.${patientId},patient_id.is.null`);
        }

        const { data: rows, error } = await query;
        if (error) return operationOutcome("error", error.message, 400);
        return fhirJson({
          resourceType: "Bundle",
          type: "searchset",
          total: rows?.length ?? 0,
          entry: (rows ?? []).map((row: any) => ({ resource: mapAssignmentToFhirTask(row) })),
        });
      }

      if (req.method === "POST") {
        if (callerProfile?.role !== "clinician") {
          return operationOutcome("error", "Only clinicians can assign questionnaires", 403);
        }
        const body = await req.json();
        const questionnaireId = String(body?.focus?.reference ?? "").replace("Questionnaire/", "");
        const patientRef = String(body?.for?.reference ?? "");
        const patientId = patientRef ? patientRef.replace("Patient/", "") : null;
        const clinicId =
          body?.owner?.reference?.replace("Organization/", "") ??
          callerProfile?.clinic_id ??
          "11111111-1111-1111-1111-111111111111";
        const note = String(body?.description ?? "").trim();

        if (!questionnaireId) {
          return operationOutcome("error", "focus.reference (Questionnaire/:id) is required", 400);
        }

        const { data: inserted, error } = await supabase
          .from("patient_form_assignments")
          .insert({
            clinic_id: clinicId,
            patient_id: patientId,
            questionnaire_id: questionnaireId,
            assigned_by: user.id,
            note,
            status: "pending",
          })
          .select("*, user_profiles(full_name)")
          .single();

        if (error || !inserted) {
          return operationOutcome("error", error?.message ?? "Failed to assign questionnaire", 400);
        }
        return fhirJson(mapAssignmentToFhirTask(inserted), 201);
      }
    }

    // -------------------------------------------------------------------------
    // 4. GET / POST /fhir/QuestionnaireResponse
    // -------------------------------------------------------------------------
    if (resource === "QuestionnaireResponse") {
      if (req.method === "GET") {
        const patientId = url.searchParams.get("patient");
        let query = supabase
          .from("questionnaire_responses")
          .select("*, patients(id, user_profiles(full_name)), clinician_actions(*, user_profiles(full_name))")
          .order("authored_at", { ascending: false });

        if (patientId) {
          query = query.eq("patient_id", patientId);
        }

        const { data: rows, error } = await query;
        if (error) return operationOutcome("error", error.message, 400);

        return fhirJson({
          resourceType: "Bundle",
          type: "searchset",
          total: rows?.length ?? 0,
          entry: (rows ?? []).map((r: any) => ({
            resource: mapResponseToFhir(
              r,
              r.patients?.user_profiles?.full_name,
              (r.clinician_actions ?? []).map((a: any) => ({
                id: a.id,
                author: a.user_profiles?.full_name ?? "Sarah Jenkins, RN",
                timestamp: a.created_at,
                nurseMessage: a.nurse_message,
                assignedResourceIds: a.assigned_resource_ids ?? [],
                callRequestedByClinician: a.call_requested_by_clinician,
              }))
            ),
          })),
        });
      }

      if (req.method === "POST") {
        const body = await req.json();
        const patientRef = String(body?.subject?.reference ?? "");
        const patientId = patientRef.replace("Patient/", "");
        const questionnaireRef = String(body?.questionnaire ?? "");
        const questionnaireId =
          questionnaireRef.replace("Questionnaire/", "") || "22222222-2222-2222-2222-222222222222";
        const authoredIso8601 = body?.authored ?? new Date().toISOString();

        const submissionType =
          getExt(body?.extension, "submission-type")?.valueString ?? "Scheduled Check-In";
        const checkpointLabel =
          getExt(body?.extension, "checkpoint-label")?.valueString ?? submissionType;
        const questionnaireTitle =
          getExt(body?.extension, "questionnaire-title")?.valueString ??
          "Postpartum Recovery Check-In";
        const patientCallRequested = Boolean(
          getExt(body?.extension, "patient-call-requested")?.valueBoolean
        );
        const providedHash = getExt(body?.extension, "integrity-sha256")?.valueString ?? "";
        const computedScoreRaw = getExt(body?.extension, "computed-score")?.valueInteger;
        const computedScore = typeof computedScoreRaw === "number" ? computedScoreRaw : null;

        const tagsRaw = getExt(body?.extension, "selected-tags")?.valueString;
        let selectedTags: string[] = [];
        try {
          if (tagsRaw) selectedTags = JSON.parse(tagsRaw);
        } catch {
          selectedTags = [];
        }

        // Flatten structured answers (boolean, integer, string, multi-value string[])
        const answers: Record<string, AnswerValue> = {};
        let verbatimComment = "";

        const walkItems = (items: any[]) => {
          for (const item of items) {
            if (item.linkId === "verbatimComment") {
              verbatimComment = String(item?.answer?.[0]?.valueString ?? "");
            } else if (Array.isArray(item.item)) {
              walkItems(item.item);
            } else if (Array.isArray(item.answer) && item.answer.length > 0) {
              if (item.answer.length > 1) {
                answers[item.linkId] = item.answer
                  .map((a: any) => a?.valueString ?? a?.valueCoding?.code)
                  .filter((v: unknown): v is string => typeof v === "string");
              } else {
                const ans = item.answer[0];
                if (typeof ans.valueBoolean === "boolean") {
                  answers[item.linkId] = ans.valueBoolean;
                } else if (typeof ans.valueInteger === "number") {
                  answers[item.linkId] = ans.valueInteger;
                } else if (typeof ans.valueString === "string") {
                  answers[item.linkId] = ans.valueString;
                } else if (typeof ans?.valueCoding?.code === "string") {
                  answers[item.linkId] = ans.valueCoding.code;
                }
              }
            }
          }
        };
        walkItems(body?.item ?? []);

        const computedHash = await computeCanonicalSha256({
          patientId,
          authoredIso8601,
          checkpointLabel,
          patientCallRequested,
          verbatimComment,
          answers,
        });

        if (providedHash && providedHash !== computedHash) {
          return operationOutcome(
            "error",
            `Integrity hash mismatch: expected ${computedHash}, received ${providedHash}`,
            422
          );
        }

        // Capture authoritative immutable patient profile snapshot for the nurse
        let patientProfileSnapshot: Record<string, unknown> = {};
        const snapshotRaw = getExt(body?.extension, "patient-profile-snapshot")?.valueString;
        if (snapshotRaw) {
          try {
            patientProfileSnapshot = JSON.parse(snapshotRaw);
          } catch {
            patientProfileSnapshot = {};
          }
        }
        if (Object.keys(patientProfileSnapshot).length === 0 && patientId) {
          const { data: patRow } = await supabase
            .from("patients")
            .select("*, user_profiles(full_name, phone)")
            .eq("id", patientId)
            .maybeSingle();
          if (patRow) {
            patientProfileSnapshot = buildProfileSnapshotFromRow(patRow, patRow.user_profiles);
          }
        }

        const { data: inserted, error } = await supabase
          .from("questionnaire_responses")
          .insert({
            patient_id: patientId,
            questionnaire_id: questionnaireId,
            questionnaire_title: questionnaireTitle,
            submission_type: submissionType,
            checkpoint_label: checkpointLabel,
            selected_tags: selectedTags,
            answers,
            verbatim_comment: verbatimComment,
            patient_call_requested: patientCallRequested,
            patient_profile_snapshot: patientProfileSnapshot,
            computed_score: computedScore,
            integrity_hash: providedHash || computedHash,
            review_status: "awaiting-review",
            authored_at: authoredIso8601,
          })
          .select("*")
          .single();

        if (error || !inserted) {
          return operationOutcome("error", error?.message ?? "Failed to save response", 400);
        }

        if (submissionType === "Scheduled Check-In") {
          await supabase.from("patients").update({ ping_active: false }).eq("id", patientId);
        }

        // Complete any pending patient-specific assignment for this questionnaire
        await supabase
          .from("patient_form_assignments")
          .update({ status: "completed", completed_response_id: inserted.id })
          .eq("patient_id", patientId)
          .eq("questionnaire_id", questionnaireId)
          .eq("status", "pending");

        return fhirJson(mapResponseToFhir(inserted, body?.subject?.display, []), 201);
      }
    }

    // -------------------------------------------------------------------------
    // 5. GET / POST /fhir/DocumentReference
    // -------------------------------------------------------------------------
    if (resource === "DocumentReference") {
      if (req.method === "GET") {
        const clinicId =
          url.searchParams.get("clinic") ??
          callerProfile?.clinic_id ??
          "11111111-1111-1111-1111-111111111111";
        const { data: rows, error } = await supabase
          .from("clinic_resources")
          .select("*")
          .eq("clinic_id", clinicId)
          .order("created_at", { ascending: true });

        if (error) return operationOutcome("error", error.message, 400);
        return fhirJson({
          resourceType: "Bundle",
          type: "searchset",
          total: rows?.length ?? 0,
          entry: (rows ?? []).map((doc: any) => ({ resource: mapDocumentReferenceToFhir(doc) })),
        });
      }

      if (req.method === "POST") {
        if (callerProfile?.role !== "clinician") {
          return operationOutcome("error", "Only clinicians can add educational resources", 403);
        }
        const body = await req.json();
        const clinicId =
          body?.custodian?.reference?.replace("Organization/", "") ??
          callerProfile?.clinic_id ??
          "11111111-1111-1111-1111-111111111111";
        const category = body?.category?.[0]?.text ?? "General Postpartum Support";
        const title = body?.content?.[0]?.attachment?.title ?? "Resource";
        const resourceUrl = body?.content?.[0]?.attachment?.url ?? "https://www.canada.ca";
        const summary = body?.description ?? "";

        const { data: inserted, error } = await supabase
          .from("clinic_resources")
          .insert({
            clinic_id: clinicId,
            category,
            title,
            summary,
            url: resourceUrl,
          })
          .select("*")
          .single();

        if (error || !inserted) {
          return operationOutcome("error", error?.message ?? "Failed to create resource", 400);
        }
        return fhirJson(mapDocumentReferenceToFhir(inserted), 201);
      }
    }

    // -------------------------------------------------------------------------
    // 6. POST /fhir/CommunicationRequest (Clinician Follow-Up Action)
    // -------------------------------------------------------------------------
    if (resource === "CommunicationRequest" && req.method === "POST") {
      if (callerProfile?.role !== "clinician") {
        return operationOutcome("error", "Only clinicians can record follow-up actions", 403);
      }
      const body = await req.json();
      const responseId = String(body?.about?.[0]?.reference ?? "").replace(
        "QuestionnaireResponse/",
        ""
      );
      const nurseMessage = String(body?.payload?.[0]?.contentString ?? "");
      const callRequestedByClinician = Boolean(
        getExt(body?.extension, "call-requested")?.valueBoolean
      );
      const assignedResourceIds: string[] = (body?.payload ?? [])
        .map((p: any) => p?.contentReference?.reference)
        .filter(
          (ref: unknown): ref is string =>
            typeof ref === "string" && ref.startsWith("DocumentReference/")
        )
        .map((ref: string) => ref.replace("DocumentReference/", ""));

      if (!responseId || !nurseMessage) {
        return operationOutcome(
          "error",
          "about[0].reference and payload[0].contentString are required",
          400
        );
      }

      const { data: action, error: actErr } = await supabase
        .from("clinician_actions")
        .insert({
          response_id: responseId,
          clinician_id: user.id,
          nurse_message: nurseMessage,
          assigned_resource_ids: assignedResourceIds,
          call_requested_by_clinician: callRequestedByClinician,
        })
        .select("*")
        .single();

      if (actErr || !action) {
        return operationOutcome("error", actErr?.message ?? "Failed to insert clinician action", 400);
      }

      const nextStatus = callRequestedByClinician ? "call-requested" : "reviewed";
      const { error: statusErr } = await supabase
        .from("questionnaire_responses")
        .update({ review_status: nextStatus })
        .eq("id", responseId);

      if (statusErr) {
        return operationOutcome("error", statusErr.message, 400);
      }

      return fhirJson(
        {
          resourceType: "CommunicationRequest",
          id: action.id,
          status: "completed",
          about: [{ reference: `QuestionnaireResponse/${responseId}` }],
          sender: { reference: `Practitioner/${user.id}`, display: callerProfile.full_name },
          authoredOn: action.created_at,
          payload: [
            { contentString: nurseMessage },
            ...assignedResourceIds.map((rid) => ({
              contentReference: { reference: `DocumentReference/${rid}` },
            })),
          ],
          extension: [
            {
              url: "https://pcmaternal.ca/fhir/StructureDefinition/call-requested",
              valueBoolean: callRequestedByClinician,
            },
            {
              url: "https://pcmaternal.ca/fhir/StructureDefinition/review-status",
              valueString: nextStatus,
            },
          ],
        },
        201
      );
    }

    return operationOutcome("error", `Unsupported FHIR route: ${req.method} /fhir/${resource}`, 404);
  } catch (err) {
    return operationOutcome("error", err instanceof Error ? err.message : "Internal server error", 500);
  }
});
