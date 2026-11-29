import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
};

function fhirJson(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/fhir+json; charset=utf-8",
    },
  });
}

function operationOutcome(severity: "error" | "warning" | "information", diagnostics: string, status = 400): Response {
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

async function computeCanonicalSha256(params: {
  patientId: string;
  authoredIso8601: string;
  checkpointLabel: string;
  patientCallRequested: boolean;
  verbatimComment: string;
  answers: Record<string, number | boolean>;
}): Promise<string> {
  const sortedKeys = Object.keys(params.answers).sort();
  const answerStr = sortedKeys
    .map((k) => {
      const val = params.answers[k];
      return `${k}:${typeof val === "boolean" ? (val ? "true" : "false") : String(val)}`;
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
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/delivery-type",
        valueString: patient.delivery_type,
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
    status: q.is_active ? "active" : "retired",
    title: q.title,
    version: q.version,
    publisher: `Organization/${q.clinic_id}`,
    item: sections.map((sec: any) => ({
      linkId: sec.id,
      text: sec.title,
      type: "group",
      extension: [
        {
          url: "https://pcmaternal.ca/fhir/StructureDefinition/tag-label",
          valueString: sec.tagLabel ?? sec.title,
        },
      ],
      item: (sec.questions ?? []).map((qu: any) => ({
        linkId: qu.id,
        text: qu.label,
        type: qu.type === "scale" ? "integer" : "boolean",
        extension: [
          ...(qu.urgent
            ? [{ url: "https://pcmaternal.ca/fhir/StructureDefinition/urgent-warning", valueBoolean: true }]
            : []),
          ...(qu.type === "scale"
            ? [
                { url: "http://hl7.org/fhir/StructureDefinition/minValue", valueInteger: qu.min ?? 0 },
                { url: "http://hl7.org/fhir/StructureDefinition/maxValue", valueInteger: qu.max ?? 10 },
              ]
            : []),
        ],
      })),
    })),
  };
}

function mapResponseToFhir(row: any, patientName?: string, actions: any[] = []) {
  const answersObj: Record<string, number | boolean> = row.answers ?? {};
  const answerItems = Object.entries(answersObj).map(([k, v]) => ({
    linkId: k,
    answer: [typeof v === "boolean" ? { valueBoolean: v } : { valueInteger: Number(v) }],
  }));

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
    extension: [
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/submission-type",
        valueString: row.submission_type,
      },
      {
        url: "https://pcmaternal.ca/fhir/StructureDefinition/checkpoint-label",
        valueString: row.checkpoint_label,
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
    ],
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
  // Normalize path after `/fhir` regardless of `/functions/v1/fhir` or `/fhir`
  const marker = "/fhir";
  const markerIdx = url.pathname.indexOf(marker);
  const subPath = markerIdx >= 0 ? url.pathname.slice(markerIdx + marker.length) : url.pathname;
  const segments = subPath.split("/").filter(Boolean);
  const resource = segments[0] ?? "";
  const resourceId = segments[1];

  try {
    // -------------------------------------------------------------------------
    // 1. GET /fhir/Patient/:id  &  POST /fhir/Patient
    // -------------------------------------------------------------------------
    if (resource === "Patient") {
      if (req.method === "GET") {
        if (!resourceId) {
          // Return clinic roster (clinicians) or own patient record (mothers)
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

      if (req.method === "POST") {
        const body = await req.json();
        const fullName =
          body?.name?.[0]?.text ??
          [...(body?.name?.[0]?.given ?? []), body?.name?.[0]?.family].filter(Boolean).join(" ") ??
          callerProfile?.full_name ??
          "Patient";
        const phone = body?.telecom?.[0]?.value ?? callerProfile?.phone ?? "";
        const clinicRef = body?.managingOrganization?.reference?.replace("Organization/", "");
        const clinicId = clinicRef || callerProfile?.clinic_id || "11111111-1111-1111-1111-111111111111";

        const getExt = (urlSuffix: string) =>
          (body?.extension ?? []).find((e: any) => String(e.url).endsWith(urlSuffix));

        const deliveryDate = getExt("delivery-date")?.valueDate ?? body?.deliveryDate;
        const deliveryType = getExt("delivery-type")?.valueString ?? body?.deliveryType ?? "Vaginal Delivery";
        const phipaConsent = Boolean(getExt("phipa-consent")?.valueBoolean ?? true);

        if (!deliveryDate) {
          return operationOutcome("error", "delivery-date extension is required", 400);
        }

        // Upsert user_profiles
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
              delivery_date: deliveryDate,
              delivery_type: deliveryType,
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
    // 2. GET /fhir/Questionnaire?clinic=:clinicId & PUT /fhir/Questionnaire/:id
    // -------------------------------------------------------------------------
    if (resource === "Questionnaire") {
      if (req.method === "GET") {
        const clinicId = url.searchParams.get("clinic") ?? callerProfile?.clinic_id ?? "11111111-1111-1111-1111-111111111111";
        const { data: rows, error } = await supabase
          .from("questionnaires")
          .select("*")
          .eq("clinic_id", clinicId)
          .eq("is_active", true);

        if (error) return operationOutcome("error", error.message, 400);
        return fhirJson({
          resourceType: "Bundle",
          type: "searchset",
          total: rows?.length ?? 0,
          entry: (rows ?? []).map((q: any) => ({ resource: mapQuestionnaireToFhir(q) })),
        });
      }

      if (req.method === "PUT" && resourceId) {
        if (callerProfile?.role !== "clinician") {
          return operationOutcome("error", "Only clinicians can modify clinic questionnaires", 403);
        }
        const body = await req.json();
        const sections = (body?.item ?? []).map((secItem: any) => {
          const tagExt = (secItem.extension ?? []).find((e: any) => String(e.url).endsWith("tag-label"));
          return {
            id: secItem.linkId,
            title: secItem.text,
            tagLabel: tagExt?.valueString ?? secItem.text,
            questions: (secItem.item ?? []).map((qItem: any) => {
              const urgentExt = (qItem.extension ?? []).find((e: any) => String(e.url).endsWith("urgent-warning"));
              const minExt = (qItem.extension ?? []).find((e: any) => String(e.url).endsWith("minValue"));
              const maxExt = (qItem.extension ?? []).find((e: any) => String(e.url).endsWith("maxValue"));
              return {
                id: qItem.linkId,
                label: qItem.text,
                type: qItem.type === "integer" ? "scale" : "boolean",
                ...(urgentExt?.valueBoolean ? { urgent: true } : {}),
                ...(qItem.type === "integer" ? { min: minExt?.valueInteger ?? 0, max: maxExt?.valueInteger ?? 10 } : {}),
              };
            }),
          };
        });

        const { data: updated, error } = await supabase
          .from("questionnaires")
          .update({
            title: body?.title ?? "Postpartum Recovery Check-In",
            version: body?.version ?? "1.0",
            sections,
          })
          .eq("id", resourceId)
          .select("*")
          .single();

        if (error || !updated) return operationOutcome("error", error?.message ?? "Update failed", 400);
        return fhirJson(mapQuestionnaireToFhir(updated));
      }
    }

    // -------------------------------------------------------------------------
    // 3. GET /fhir/QuestionnaireResponse?patient=:id & POST /fhir/QuestionnaireResponse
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
        const questionnaireId = questionnaireRef.replace("Questionnaire/", "") || "22222222-2222-2222-2222-222222222222";
        const authoredIso8601 = body?.authored ?? new Date().toISOString();

        const getExt = (suffix: string) =>
          (body?.extension ?? []).find((e: any) => String(e.url).endsWith(suffix));

        const submissionType = getExt("submission-type")?.valueString ?? "Scheduled Check-In";
        const checkpointLabel = getExt("checkpoint-label")?.valueString ?? submissionType;
        const patientCallRequested = Boolean(getExt("patient-call-requested")?.valueBoolean);
        const providedHash = getExt("integrity-sha256")?.valueString ?? "";
        const tagsRaw = getExt("selected-tags")?.valueString;
        let selectedTags: string[] = [];
        try {
          if (tagsRaw) selectedTags = JSON.parse(tagsRaw);
        } catch {
          selectedTags = [];
        }

        // Flatten structured answers and extract verbatimComment
        const answers: Record<string, number | boolean> = {};
        let verbatimComment = "";

        const walkItems = (items: any[]) => {
          for (const item of items) {
            if (item.linkId === "verbatimComment") {
              verbatimComment = String(item?.answer?.[0]?.valueString ?? "");
            } else if (Array.isArray(item.item)) {
              walkItems(item.item);
            } else if (Array.isArray(item.answer) && item.answer.length > 0) {
              const ans = item.answer[0];
              if (typeof ans.valueBoolean === "boolean") {
                answers[item.linkId] = ans.valueBoolean;
              } else if (typeof ans.valueInteger === "number") {
                answers[item.linkId] = ans.valueInteger;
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

        const { data: inserted, error } = await supabase
          .from("questionnaire_responses")
          .insert({
            patient_id: patientId,
            questionnaire_id: questionnaireId,
            submission_type: submissionType,
            checkpoint_label: checkpointLabel,
            selected_tags: selectedTags,
            answers,
            verbatim_comment: verbatimComment,
            patient_call_requested: patientCallRequested,
            integrity_hash: providedHash || computedHash,
            review_status: "awaiting-review",
            authored_at: authoredIso8601,
          })
          .select("*")
          .single();

        if (error || !inserted) {
          return operationOutcome("error", error?.message ?? "Failed to save response", 400);
        }

        // Clear ping_active if this was a scheduled check-in
        if (submissionType === "Scheduled Check-In") {
          await supabase.from("patients").update({ ping_active: false }).eq("id", patientId);
        }

        return fhirJson(mapResponseToFhir(inserted, body?.subject?.display, []), 201);
      }
    }

    // -------------------------------------------------------------------------
    // 4. GET /fhir/DocumentReference?clinic=:clinicId & POST /fhir/DocumentReference
    // -------------------------------------------------------------------------
    if (resource === "DocumentReference") {
      if (req.method === "GET") {
        const clinicId = url.searchParams.get("clinic") ?? callerProfile?.clinic_id ?? "11111111-1111-1111-1111-111111111111";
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

        if (error || !inserted) return operationOutcome("error", error?.message ?? "Failed to create resource", 400);
        return fhirJson(mapDocumentReferenceToFhir(inserted), 201);
      }
    }

    // -------------------------------------------------------------------------
    // 5. POST /fhir/CommunicationRequest (Clinician Follow-Up Action)
    // -------------------------------------------------------------------------
    if (resource === "CommunicationRequest" && req.method === "POST") {
      if (callerProfile?.role !== "clinician") {
        return operationOutcome("error", "Only clinicians can record follow-up actions", 403);
      }
      const body = await req.json();
      const responseId = String(body?.about?.[0]?.reference ?? "").replace("QuestionnaireResponse/", "");
      const nurseMessage = String(body?.payload?.[0]?.contentString ?? "");
      const callRequestedByClinician = Boolean(
        (body?.extension ?? []).find((e: any) => String(e.url).endsWith("call-requested"))?.valueBoolean
      );
      const assignedResourceIds: string[] = (body?.payload ?? [])
        .map((p: any) => p?.contentReference?.reference)
        .filter((ref: unknown): ref is string => typeof ref === "string" && ref.startsWith("DocumentReference/"))
        .map((ref: string) => ref.replace("DocumentReference/", ""));

      if (!responseId || !nurseMessage) {
        return operationOutcome("error", "about[0].reference and payload[0].contentString are required", 400);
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
