import {
  buildNativeSubmissionRecord,
  PCMaternalCoreBridge,
} from '../native/NativePCMaternalCore';
import type {
  AnswerMap,
  BloodType,
  ClinicResource,
  ClinicianAction,
  DeliveryType,
  FormAssignment,
  FormAssignmentStatus,
  PatientClinicalProfileFields,
  PatientProfile,
  PatientProfileSnapshot,
  QuestionnaireTemplate,
  ReviewStatus,
  SubmissionRecordModel,
} from '../types/models';
import {
  parseFhirQuestionnaireResource,
  serializeQuestionnaireToFhir,
} from './questionnaireParser';
import { isSupabaseConfigured, supabase, SUPABASE_URL } from './supabaseClient';

const FALLBACK_CLINIC_ID = '11111111-1111-1111-1111-111111111111';

async function getAuthHeaders(): Promise<Record<string, string>> {
  if (!supabase) return {};
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token
    ? {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/fhir+json',
      }
    : { 'Content-Type': 'application/fhir+json' };
}

async function fhirFetch<T = any>(path: string, init?: RequestInit): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${SUPABASE_URL}/functions/v1/fhir${path}`, {
    ...init,
    headers: {
      ...headers,
      ...(init?.headers ?? {}),
    },
  });
  const json = await res.json();
  if (!res.ok) {
    const diag = json?.issue?.[0]?.diagnostics ?? `FHIR request failed (${res.status})`;
    throw new Error(diag);
  }
  return json as T;
}

function calcPostpartumDay(deliveryDate: string): number {
  const d = new Date(deliveryDate);
  if (Number.isNaN(d.getTime())) return 7;
  const diff = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
  return Math.max(1, Math.min(42, diff));
}

function parseFhirPatient(resource: any): PatientProfile {
  const getExt = (suffix: string) =>
    (resource?.extension ?? []).find((e: any) => String(e.url).endsWith(suffix));
  const fullName = resource?.name?.[0]?.text ?? 'Patient';
  const deliveryDate = getExt('delivery-date')?.valueDate ?? '2026-11-15';
  const babyDob = getExt('baby-dob')?.valueDate ?? deliveryDate;
  const deliveryType = (getExt('delivery-type')?.valueString ?? 'Vaginal Delivery') as DeliveryType;
  const clinicRef = String(resource?.managingOrganization?.reference ?? '').replace(
    'Organization/',
    ''
  );

  let allergies: string[] = [];
  const allergiesRaw = getExt('allergies')?.valueString;
  if (allergiesRaw) {
    try {
      const parsed = JSON.parse(allergiesRaw);
      if (Array.isArray(parsed)) allergies = parsed.map(String);
    } catch {
      allergies = [];
    }
  }

  return {
    id: resource.id,
    clinicId: clinicRef || FALLBACK_CLINIC_ID,
    clinicName: resource?.managingOrganization?.display ?? 'Grand River Postpartum Clinic',
    email: '',
    firstName: fullName.split(/\s+/)[0] || fullName,
    fullName,
    dob: resource?.birthDate ?? '',
    babyDob,
    deliveryDate,
    postpartumDay: calcPostpartumDay(deliveryDate),
    deliveryType,
    phone: resource?.telecom?.[0]?.value ?? '',
    allergies,
    bloodType: (getExt('blood-type')?.valueString ?? 'Unknown') as BloodType,
    currentMedications: getExt('current-medications')?.valueString ?? '',
    healthConditions: getExt('health-conditions')?.valueString ?? '',
    mentalHealthHistory: getExt('mental-health-history')?.valueString ?? '',
    familyHistory: getExt('family-history')?.valueString ?? '',
    phipaConsent: Boolean(getExt('phipa-consent')?.valueBoolean ?? true),
    pingActive: Boolean(getExt('ping-active')?.valueBoolean ?? false),
    pingMessage: getExt('ping-message')?.valueString ?? '',
  };
}

function parseFhirQuestionnaire(resource: any): QuestionnaireTemplate {
  return parseFhirQuestionnaireResource(resource, FALLBACK_CLINIC_ID);
}

function parseFhirQuestionnaireResponse(resource: any): SubmissionRecordModel {
  const getExt = (suffix: string) =>
    (resource?.extension ?? []).find((e: any) => String(e.url).endsWith(suffix));

  const patientId = String(resource?.subject?.reference ?? '').replace('Patient/', '');
  const questionnaireId = String(resource?.questionnaire ?? '').replace('Questionnaire/', '');

  const answers: AnswerMap = {};
  let verbatimComment = '';

  const walk = (items: any[]) => {
    for (const item of items) {
      if (item.linkId === 'verbatimComment') {
        verbatimComment = String(item?.answer?.[0]?.valueString ?? '');
      } else if (Array.isArray(item.item)) {
        walk(item.item);
      } else if (Array.isArray(item.answer) && item.answer.length > 0) {
        if (item.answer.length > 1) {
          answers[item.linkId] = item.answer
            .map((a: any) => a?.valueString ?? a?.valueCoding?.code)
            .filter((v: unknown): v is string => typeof v === 'string');
        } else {
          const a = item.answer[0];
          if (typeof a.valueBoolean === 'boolean') answers[item.linkId] = a.valueBoolean;
          else if (typeof a.valueInteger === 'number') answers[item.linkId] = a.valueInteger;
          else if (typeof a.valueString === 'string') answers[item.linkId] = a.valueString;
          else if (typeof a?.valueCoding?.code === 'string') {
            answers[item.linkId] = a.valueCoding.code;
          }
        }
      }
    }
  };
  walk(resource.item ?? []);

  let selectedTags: string[] = [];
  let clinicianActions: ClinicianAction[] = [];
  let patientProfileSnapshot: PatientProfileSnapshot | undefined;

  try {
    selectedTags = JSON.parse(getExt('selected-tags')?.valueString ?? '[]');
  } catch {
    selectedTags = [];
  }
  try {
    clinicianActions = JSON.parse(getExt('clinician-actions')?.valueString ?? '[]');
  } catch {
    clinicianActions = [];
  }
  const snapshotStr = getExt('patient-profile-snapshot')?.valueString;
  if (snapshotStr) {
    try {
      const parsed = JSON.parse(snapshotStr);
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        patientProfileSnapshot = parsed as PatientProfileSnapshot;
      }
    } catch {
      patientProfileSnapshot = undefined;
    }
  }

  const scoreExt = getExt('computed-score')?.valueInteger;

  return {
    id: resource.id,
    patientId,
    questionnaireId,
    questionnaireTitle:
      getExt('questionnaire-title')?.valueString ?? 'Postpartum Recovery Check-In',
    submissionType: getExt('submission-type')?.valueString ?? 'Scheduled Check-In',
    checkpointLabel: getExt('checkpoint-label')?.valueString ?? 'Check-In',
    authored: resource.authored,
    status: (getExt('review-status')?.valueString ?? 'awaiting-review') as ReviewStatus,
    selectedTags,
    answers,
    verbatimComment,
    patientCallRequested: Boolean(getExt('patient-call-requested')?.valueBoolean),
    patientProfileSnapshot,
    computedScore: typeof scoreExt === 'number' ? scoreExt : null,
    integrityHash: getExt('integrity-sha256')?.valueString ?? '',
    clinicianActions,
  };
}

function parseFhirTaskToAssignment(resource: any): FormAssignment {
  const clinicId =
    String(resource?.owner?.reference ?? '').replace('Organization/', '') || FALLBACK_CLINIC_ID;
  const patientRef = String(resource?.for?.reference ?? '');
  const patientId = patientRef ? patientRef.replace('Patient/', '') : null;
  const questionnaireId = String(resource?.focus?.reference ?? '').replace('Questionnaire/', '');
  const completedRef = String(resource?.output?.[0]?.valueReference?.reference ?? '');
  const status: FormAssignmentStatus =
    resource?.status === 'completed'
      ? 'completed'
      : resource?.status === 'cancelled'
      ? 'dismissed'
      : 'pending';

  return {
    id: resource.id,
    clinicId,
    patientId,
    questionnaireId,
    assignedBy: resource?.requester?.display ?? 'Sarah Jenkins, RN',
    note: resource?.description ?? '',
    status,
    assignedAt: resource?.authoredOn ?? new Date().toISOString(),
    ...(completedRef
      ? { completedResponseId: completedRef.replace('QuestionnaireResponse/', '') }
      : {}),
  };
}

function parseFhirDocumentReference(resource: any): ClinicResource {
  const clinicId = String(resource?.custodian?.reference ?? '').replace('Organization/', '');
  return {
    id: resource.id,
    clinicId: clinicId || FALLBACK_CLINIC_ID,
    category: resource?.category?.[0]?.text ?? 'General Postpartum Support',
    title: resource?.content?.[0]?.attachment?.title ?? 'Resource',
    summary: resource?.description ?? '',
    url: resource?.content?.[0]?.attachment?.url ?? 'https://www.canada.ca',
  };
}

function buildClinicalProfileExtensions(
  fields?: Partial<PatientClinicalProfileFields>
): Array<Record<string, unknown>> {
  if (!fields) return [];
  const exts: Array<Record<string, unknown>> = [];
  if (fields.babyDob) {
    exts.push({
      url: 'https://pcmaternal.ca/fhir/StructureDefinition/baby-dob',
      valueDate: fields.babyDob,
    });
  }
  if (fields.allergies) {
    exts.push({
      url: 'https://pcmaternal.ca/fhir/StructureDefinition/allergies',
      valueString: JSON.stringify(fields.allergies),
    });
  }
  if (fields.bloodType) {
    exts.push({
      url: 'https://pcmaternal.ca/fhir/StructureDefinition/blood-type',
      valueString: fields.bloodType,
    });
  }
  if (fields.currentMedications !== undefined) {
    exts.push({
      url: 'https://pcmaternal.ca/fhir/StructureDefinition/current-medications',
      valueString: fields.currentMedications,
    });
  }
  if (fields.healthConditions !== undefined) {
    exts.push({
      url: 'https://pcmaternal.ca/fhir/StructureDefinition/health-conditions',
      valueString: fields.healthConditions,
    });
  }
  if (fields.mentalHealthHistory !== undefined) {
    exts.push({
      url: 'https://pcmaternal.ca/fhir/StructureDefinition/mental-health-history',
      valueString: fields.mentalHealthHistory,
    });
  }
  if (fields.familyHistory !== undefined) {
    exts.push({
      url: 'https://pcmaternal.ca/fhir/StructureDefinition/family-history',
      valueString: fields.familyHistory,
    });
  }
  return exts;
}

export const fhirApi = {
  isLive(): boolean {
    return isSupabaseConfigured;
  },

  async fetchPatients(): Promise<PatientProfile[]> {
    const bundle = await fhirFetch('/Patient');
    return (bundle.entry ?? []).map((e: any) => parseFhirPatient(e.resource));
  },

  async registerPatient(
    input: {
      fullName: string;
      dob?: string;
      deliveryDate: string;
      deliveryType: DeliveryType;
      phone: string;
      phipaConsent: boolean;
      clinicId: string;
    } & Partial<PatientClinicalProfileFields>
  ): Promise<PatientProfile> {
    const parts = input.fullName.trim().split(/\s+/);
    const family = parts.length > 1 ? parts[parts.length - 1] : parts[0];
    const given = parts.slice(0, -1);

    const payload = {
      resourceType: 'Patient',
      name: [
        {
          use: 'official',
          text: input.fullName.trim(),
          family,
          given: given.length ? given : [family],
        },
      ],
      telecom: [{ system: 'phone', value: input.phone, use: 'mobile' }],
      birthDate: input.dob || undefined,
      managingOrganization: { reference: `Organization/${input.clinicId}` },
      extension: [
        {
          url: 'https://pcmaternal.ca/fhir/StructureDefinition/delivery-date',
          valueDate: input.deliveryDate,
        },
        {
          url: 'https://pcmaternal.ca/fhir/StructureDefinition/delivery-type',
          valueString: input.deliveryType,
        },
        {
          url: 'https://pcmaternal.ca/fhir/StructureDefinition/phipa-consent',
          valueBoolean: input.phipaConsent,
        },
        ...buildClinicalProfileExtensions(input),
      ],
    };

    const created = await fhirFetch('/Patient', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return parseFhirPatient(created);
  },

  async updatePatientProfile(
    patientId: string,
    updates: Partial<PatientClinicalProfileFields> & {
      dob?: string;
      deliveryDate?: string;
      deliveryType?: DeliveryType;
    }
  ): Promise<PatientProfile> {
    const payload = {
      resourceType: 'Patient',
      id: patientId,
      ...(updates.dob ? { birthDate: updates.dob } : {}),
      extension: [
        ...(updates.deliveryDate
          ? [
              {
                url: 'https://pcmaternal.ca/fhir/StructureDefinition/delivery-date',
                valueDate: updates.deliveryDate,
              },
            ]
          : []),
        ...(updates.deliveryType
          ? [
              {
                url: 'https://pcmaternal.ca/fhir/StructureDefinition/delivery-type',
                valueString: updates.deliveryType,
              },
            ]
          : []),
        ...buildClinicalProfileExtensions(updates),
      ],
    };

    const updated = await fhirFetch(`/Patient/${encodeURIComponent(patientId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return parseFhirPatient(updated);
  },

  async invitePatientCheckIn(patientId: string, message: string): Promise<PatientProfile> {
    const updated = await fhirFetch(`/Patient/${encodeURIComponent(patientId)}/ping`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
    return parseFhirPatient(updated);
  },

  async fetchQuestionnaires(clinicId: string): Promise<QuestionnaireTemplate[]> {
    const bundle = await fhirFetch(`/Questionnaire?clinic=${encodeURIComponent(clinicId)}`);
    return (bundle.entry ?? []).map((e: any) => parseFhirQuestionnaire(e.resource));
  },

  async fetchActiveQuestionnaire(clinicId: string): Promise<QuestionnaireTemplate | null> {
    const all = await this.fetchQuestionnaires(clinicId);
    return all.find((q) => q.isDefault) ?? all[0] ?? null;
  },

  async createQuestionnaire(template: QuestionnaireTemplate): Promise<QuestionnaireTemplate> {
    const fhirPayload = serializeQuestionnaireToFhir(template);
    const created = await fhirFetch('/Questionnaire', {
      method: 'POST',
      body: JSON.stringify(fhirPayload),
    });
    return parseFhirQuestionnaire(created);
  },

  async updateQuestionnaire(template: QuestionnaireTemplate): Promise<QuestionnaireTemplate> {
    const fhirPayload = serializeQuestionnaireToFhir(template);
    const updated = await fhirFetch(`/Questionnaire/${encodeURIComponent(template.id)}`, {
      method: 'PUT',
      body: JSON.stringify(fhirPayload),
    });
    return parseFhirQuestionnaire(updated);
  },

  async fetchFormAssignments(patientId?: string): Promise<FormAssignment[]> {
    const query = patientId ? `?patient=${encodeURIComponent(patientId)}` : '';
    const bundle = await fhirFetch(`/Task${query}`);
    return (bundle.entry ?? []).map((e: any) => parseFhirTaskToAssignment(e.resource));
  },

  async assignForm(params: {
    clinicId: string;
    questionnaireId: string;
    patientId: string | null;
    note?: string;
  }): Promise<FormAssignment> {
    const payload = {
      resourceType: 'Task',
      status: 'requested',
      intent: 'order',
      focus: { reference: `Questionnaire/${params.questionnaireId}` },
      ...(params.patientId ? { for: { reference: `Patient/${params.patientId}` } } : {}),
      owner: { reference: `Organization/${params.clinicId}` },
      description: params.note ?? '',
    };

    const created = await fhirFetch('/Task', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return parseFhirTaskToAssignment(created);
  },

  async fetchQuestionnaireResponses(patientId?: string): Promise<SubmissionRecordModel[]> {
    const query = patientId ? `?patient=${encodeURIComponent(patientId)}` : '';
    const bundle = await fhirFetch(`/QuestionnaireResponse${query}`);
    return (bundle.entry ?? []).map((e: any) => parseFhirQuestionnaireResponse(e.resource));
  },

  async submitQuestionnaireResponse(
    submission: SubmissionRecordModel,
    questionnaire: QuestionnaireTemplate
  ): Promise<SubmissionRecordModel> {
    const nativeRec = buildNativeSubmissionRecord(submission, questionnaire);
    const fhirJson = PCMaternalCoreBridge.toFhirQuestionnaireResponseJson(
      nativeRec,
      questionnaire.id,
      submission.selectedTags
    );

    const created = await fhirFetch('/QuestionnaireResponse', {
      method: 'POST',
      body: fhirJson,
    });
    return parseFhirQuestionnaireResponse(created);
  },

  async fetchResources(clinicId: string): Promise<ClinicResource[]> {
    const bundle = await fhirFetch(`/DocumentReference?clinic=${encodeURIComponent(clinicId)}`);
    return (bundle.entry ?? []).map((e: any) => parseFhirDocumentReference(e.resource));
  },

  async createResource(resource: Omit<ClinicResource, 'id'>): Promise<ClinicResource> {
    const payload = {
      resourceType: 'DocumentReference',
      status: 'current',
      category: [{ text: resource.category }],
      description: resource.summary,
      content: [
        {
          attachment: {
            contentType: 'text/html',
            url: resource.url,
            title: resource.title,
          },
        },
      ],
      custodian: { reference: `Organization/${resource.clinicId}` },
    };

    const created = await fhirFetch('/DocumentReference', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return parseFhirDocumentReference(created);
  },

  async sendClinicianFollowUp(params: {
    responseId: string;
    nurseMessage: string;
    assignedResourceIds: string[];
    callRequested: boolean;
  }): Promise<ClinicianAction> {
    const payload = {
      resourceType: 'CommunicationRequest',
      status: 'completed',
      about: [{ reference: `QuestionnaireResponse/${params.responseId}` }],
      payload: [
        { contentString: params.nurseMessage },
        ...params.assignedResourceIds.map((id) => ({
          contentReference: { reference: `DocumentReference/${id}` },
        })),
      ],
      extension: [
        {
          url: 'https://pcmaternal.ca/fhir/StructureDefinition/call-requested',
          valueBoolean: params.callRequested,
        },
      ],
    };

    const created = await fhirFetch('/CommunicationRequest', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    return {
      id: created.id,
      responseId: params.responseId,
      author: created?.sender?.display ?? 'Sarah Jenkins, RN',
      timestamp: created.authoredOn ?? new Date().toISOString(),
      nurseMessage: params.nurseMessage,
      assignedResourceIds: params.assignedResourceIds,
      callRequestedByClinician: params.callRequested,
    };
  },
};
