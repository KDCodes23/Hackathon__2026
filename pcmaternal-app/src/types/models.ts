export type UserRole = 'patient' | 'clinician';

export type DeliveryType = 'Vaginal Delivery' | 'C-Section';

export type SubmissionType = 'Scheduled Check-In' | 'New Concern';

export type ReviewStatus = 'awaiting-review' | 'call-requested' | 'reviewed';

export interface QuestionItem {
  id: string;
  label: string;
  type: 'scale' | 'boolean';
  min?: number;
  max?: number;
  urgent?: boolean;
}

export interface QuestionnaireSection {
  id: string;
  tagLabel: string;
  title: string;
  questions: QuestionItem[];
}

export interface QuestionnaireTemplate {
  id: string;
  clinicId: string;
  title: string;
  version: string;
  sections: QuestionnaireSection[];
}

export interface ClinicResource {
  id: string;
  clinicId: string;
  category: string;
  title: string;
  summary: string;
  url: string;
}

export interface PatientProfile {
  id: string;
  userId?: string;
  clinicId: string;
  clinicName: string;
  email: string;
  firstName: string;
  fullName: string;
  dob: string;
  deliveryDate: string;
  postpartumDay: number;
  deliveryType: DeliveryType;
  phone: string;
  phipaConsent: boolean;
  pingActive: boolean;
  pingMessage: string;
}

export interface ClinicianAction {
  id: string;
  responseId: string;
  author: string;
  timestamp: string;
  nurseMessage: string;
  assignedResourceIds: string[];
  callRequestedByClinician: boolean;
}

export type AnswerMap = Record<string, number | boolean>;

export interface SubmissionRecordModel {
  id: string;
  patientId: string;
  questionnaireId: string;
  submissionType: SubmissionType;
  checkpointLabel: string;
  authored: string;
  status: ReviewStatus;
  selectedTags: string[];
  answers: AnswerMap;
  verbatimComment: string;
  patientCallRequested: boolean;
  integrityHash: string;
  clinicianActions: ClinicianAction[];
}

export interface DiffItem {
  label: string;
  detail: string;
}
