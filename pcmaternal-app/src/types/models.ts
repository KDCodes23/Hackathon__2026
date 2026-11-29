export type UserRole = 'patient' | 'clinician';

export type DeliveryType = 'Vaginal Delivery' | 'C-Section';

export type BloodType =
  | 'A+'
  | 'A-'
  | 'B+'
  | 'B-'
  | 'AB+'
  | 'AB-'
  | 'O+'
  | 'O-'
  | 'Unknown';

export type SubmissionType = 'Scheduled Check-In' | 'New Concern';

export type ReviewStatus = 'awaiting-review' | 'call-requested' | 'reviewed';

export type QuestionType = 'scale' | 'boolean' | 'choice' | 'multi_select';

export type UrgentCategory = 'physical' | 'mental_health';

export type EnableWhenOperator = '=' | '!=' | '>' | '>=' | '<' | '<=';

export interface QuestionOption {
  value: string;
  label: string;
  score?: number;
  urgent?: boolean;
  urgentCategory?: UrgentCategory;
}

export interface EnableWhenCondition {
  questionId: string;
  operator: EnableWhenOperator;
  answerBoolean?: boolean;
  answerString?: string;
  answerNumber?: number;
}

export interface QuestionItem {
  id: string;
  label: string;
  helperText?: string;
  type: QuestionType;
  min?: number;
  max?: number;
  minLabel?: string;
  maxLabel?: string;
  options?: QuestionOption[];
  urgent?: boolean;
  urgentCategory?: UrgentCategory;
  enableWhen?: EnableWhenCondition[];
  enableBehavior?: 'all' | 'any';
}

export interface QuestionnaireSection {
  id: string;
  tagLabel: string;
  title: string;
  description?: string;
  questions: QuestionItem[];
}

export type QuestionnaireCategory = 'default_checkin' | 'screening' | 'custom';

export type QuestionnaireSource = 'built_in' | 'uploaded_fhir' | 'uploaded_json';

export type QuestionnaireScoringMode = 'none' | 'sum';

export interface QuestionnaireTemplate {
  id: string;
  clinicId: string;
  slug: string;
  title: string;
  description?: string;
  version: string;
  category: QuestionnaireCategory;
  source: QuestionnaireSource;
  isDefault: boolean;
  isActive: boolean;
  scoringMode?: QuestionnaireScoringMode;
  maxScore?: number;
  sections: QuestionnaireSection[];
}

export type FormAssignmentStatus = 'pending' | 'completed' | 'dismissed';

export interface FormAssignment {
  id: string;
  clinicId: string;
  patientId: string | null; // null = clinic-wide assignment
  questionnaireId: string;
  assignedBy: string;
  note?: string;
  status: FormAssignmentStatus;
  assignedAt: string;
  completedResponseId?: string;
}

export interface ClinicResource {
  id: string;
  clinicId: string;
  category: string;
  title: string;
  summary: string;
  url: string;
}

export interface PatientClinicalProfileFields {
  babyDob?: string;
  allergies: string[];
  bloodType: BloodType;
  currentMedications: string;
  healthConditions: string;
  mentalHealthHistory: string;
  familyHistory: string;
}

export interface PatientProfileSnapshot extends PatientClinicalProfileFields {
  fullName: string;
  dob: string;
  deliveryDate: string;
  postpartumDay: number;
  deliveryType: DeliveryType;
  phone: string;
}

export interface PatientProfile extends PatientClinicalProfileFields {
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

export type AnswerValue = number | boolean | string | string[];

export type AnswerMap = Record<string, AnswerValue>;

export interface UrgentEvaluationResult {
  hasUrgent: boolean;
  hasPhysicalUrgent: boolean;
  hasMentalHealthUrgent: boolean;
  triggeredQuestionIds: string[];
}

export interface SubmissionRecordModel {
  id: string;
  patientId: string;
  questionnaireId: string;
  questionnaireTitle?: string;
  submissionType: SubmissionType;
  checkpointLabel: string;
  authored: string;
  status: ReviewStatus;
  selectedTags: string[];
  answers: AnswerMap;
  verbatimComment: string;
  patientCallRequested: boolean;
  patientProfileSnapshot?: PatientProfileSnapshot;
  computedScore?: number | null;
  integrityHash: string;
  clinicianActions: ClinicianAction[];
}

export interface DiffItem {
  label: string;
  detail: string;
}
