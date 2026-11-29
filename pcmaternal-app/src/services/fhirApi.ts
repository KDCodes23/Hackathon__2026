import {
  buildNativeSubmissionRecord,
  PCMaternalCoreBridge,
} from '../native/NativePCMaternalCore';
import type {
  ClinicResource,
  ClinicianAction,
  DeliveryType,
  PatientProfile,
  QuestionnaireTemplate,
  ReviewStatus,
  SubmissionRecordModel,
} from '../types/models';
import { isSupabaseConfigured, supabase, SUPABASE_URL } from './supabaseClient';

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
  const deliveryType = (getExt('delivery-type')?.valueString ?? 'Vaginal Delivery') as DeliveryType;
  const clinicRef = String(resource?.managingOrganization?.reference ?? '').replace(
    'Organization/',
    ''
  );

  return {
    id: resource.id,
    clinicId: clinicRef || '11111111-1111-1111-1111-111111111111',
    clinicName: resource?.managingOrganization?.display ?? 'Grand River Postpartum Clinic',
    email: '',
    firstName: fullName.split(/\s+/)[0] || fullName,
    fullName,
    dob: resource?.birthDate ?? '',
    deliveryDate,
    postpartumDay: calcPostpartumDay(deliveryDate),
    deliveryType,
    phone: resource?.telecom?.[0]?.value ?? '',
    phipaConsent: Boolean(getExt('phipa-consent')?.valueBoolean ?? true),
    pingActive: Boolean(getExt('ping-active')?.valueBoolean ?? false),
    pingMessage: getExt('ping-message')?.valueString ?? '',
  };
}

function parseFhirQuestionnaire(resource: any): QuestionnaireTemplate {
  const clinicId = String(resource?.publisher ?? '').replace('Organization/', '');
  return {
    id: resource.id,
    clinicId: clinicId || '11111111-1111-1111-1111-111111111111',
    title: resource.title ?? 'Postpartum Recovery Check-In',
    version: resource.version ?? '1.0',
    sections: (resource.item ?? []).map((sec: any) => {
      const tagExt = (sec.extension ?? []).find((e: any) => String(e.url).endsWith('tag-label'));
      return {
        id: sec.linkId,
        title: sec.text,
        tagLabel: tagExt?.valueString ?? sec.text,
        questions: (sec.item ?? []).map((q: any) => {
          const urgent = Boolean(
            (q.extension ?? []).find((e: any) => String(e.url).endsWith('urgent-warning'))
              ?.valueBoolean
          );
          const min = (q.extension ?? []).find((e: any) => String(e.url).endsWith('minValue'))
            ?.valueInteger;
          const max = (q.extension ?? []).find((e: any) => String(e.url).endsWith('maxValue'))
            ?.valueInteger;
          const isScale = q.type === 'integer';
          return {
            id: q.linkId,
            label: q.text,
            type: isScale ? 'scale' : 'boolean',
            ...(urgent ? { urgent: true } : {}),
            ...(isScale ? { min: min ?? 0, max: max ?? 10 } : {}),
          };
        }),
      };
    }),
  };
}

function parseFhirQuestionnaireResponse(resource: any): SubmissionRecordModel {
  const getExt = (suffix: string) =>
    (resource?.extension ?? []).find((e: any) => String(e.url).endsWith(suffix));

  const patientId = String(resource?.subject?.reference ?? '').replace('Patient/', '');
  const questionnaireId = String(resource?.questionnaire ?? '').replace('Questionnaire/', '');

  const answers: Record<string, number | boolean> = {};
  let verbatimComment = '';

  const walk = (items: any[]) => {
    for (const item of items) {
      if (item.linkId === 'verbatimComment') {
        verbatimComment = String(item?.answer?.[0]?.valueString ?? '');
      } else if (Array.isArray(item.item)) {
        walk(item.item);
      } else if (Array.isArray(item.answer) && item.answer.length > 0) {
        const a = item.answer[0];
        if (typeof a.valueBoolean === 'boolean') answers[item.linkId] = a.valueBoolean;
        else if (typeof a.valueInteger === 'number') answers[item.linkId] = a.valueInteger;
      }
    }
  };
  walk(resource.item ?? []);

  let selectedTags: string[] = [];
  let clinicianActions: ClinicianAction[] = [];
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

  return {
    id: resource.id,
    patientId,
    questionnaireId,
    submissionType: getExt('submission-type')?.valueString ?? 'Scheduled Check-In',
    checkpointLabel: getExt('checkpoint-label')?.valueString ?? 'Check-In',
    authored: resource.authored,
    status: (getExt('review-status')?.valueString ?? 'awaiting-review') as ReviewStatus,
    selectedTags,
    answers,
    verbatimComment,
    patientCallRequested: Boolean(getExt('patient-call-requested')?.valueBoolean),
    integrityHash: getExt('integrity-sha256')?.valueString ?? '',
    clinicianActions,
  };
}

function parseFhirDocumentReference(resource: any): ClinicResource {
  const clinicId = String(resource?.custodian?.reference ?? '').replace('Organization/', '');
  return {
    id: resource.id,
    clinicId: clinicId || '11111111-1111-1111-1111-111111111111',
    category: resource?.category?.[0]?.text ?? 'General Postpartum Support',
    title: resource?.content?.[0]?.attachment?.title ?? 'Resource',
    summary: resource?.description ?? '',
    url: resource?.content?.[0]?.attachment?.url ?? 'https://www.canada.ca',
  };
}

export const fhirApi = {
  isLive(): boolean {
    return isSupabaseConfigured;
  },

  async fetchPatients(): Promise<PatientProfile[]> {
    const bundle = await fhirFetch('/Patient');
    return (bundle.entry ?? []).map((e: any) => parseFhirPatient(e.resource));
  },

  async registerPatient(input: {
    fullName: string;
    dob?: string;
    deliveryDate: string;
    deliveryType: DeliveryType;
    phone: string;
    phipaConsent: boolean;
    clinicId: string;
  }): Promise<PatientProfile> {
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
      ],
    };

    const created = await fhirFetch('/Patient', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return parseFhirPatient(created);
  },

  async invitePatientCheckIn(patientId: string, message: string): Promise<PatientProfile> {
    const updated = await fhirFetch(`/Patient/${encodeURIComponent(patientId)}/ping`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
    return parseFhirPatient(updated);
  },

  async fetchActiveQuestionnaire(clinicId: string): Promise<QuestionnaireTemplate | null> {
    const bundle = await fhirFetch(`/Questionnaire?clinic=${encodeURIComponent(clinicId)}`);
    const first = bundle.entry?.[0]?.resource;
    return first ? parseFhirQuestionnaire(first) : null;
  },

  async updateQuestionnaire(template: QuestionnaireTemplate): Promise<QuestionnaireTemplate> {
    const fhirPayload = {
      resourceType: 'Questionnaire',
      id: template.id,
      status: 'active',
      title: template.title,
      version: template.version,
      item: template.sections.map((sec) => ({
        linkId: sec.id,
        text: sec.title,
        type: 'group',
        extension: [
          {
            url: 'https://pcmaternal.ca/fhir/StructureDefinition/tag-label',
            valueString: sec.tagLabel,
          },
        ],
        item: sec.questions.map((q) => ({
          linkId: q.id,
          text: q.label,
          type: q.type === 'scale' ? 'integer' : 'boolean',
          extension: [
            ...(q.urgent
              ? [{ url: 'https://pcmaternal.ca/fhir/StructureDefinition/urgent-warning', valueBoolean: true }]
              : []),
            ...(q.type === 'scale'
              ? [
                  { url: 'http://hl7.org/fhir/StructureDefinition/minValue', valueInteger: q.min ?? 0 },
                  { url: 'http://hl7.org/fhir/StructureDefinition/maxValue', valueInteger: q.max ?? 10 },
                ]
              : []),
          ],
        })),
      })),
    };

    const updated = await fhirFetch(`/Questionnaire/${encodeURIComponent(template.id)}`, {
      method: 'PUT',
      body: JSON.stringify(fhirPayload),
    });
    return parseFhirQuestionnaire(updated);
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
