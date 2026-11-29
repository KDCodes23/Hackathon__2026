import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  translate,
  type AppLanguage,
  type TranslationKey,
} from '../i18n/translations';
import {
  BUILT_IN_QUESTIONNAIRES,
  buildPatientProfileSnapshot,
  DEFAULT_CLINIC_ID,
  DEFAULT_CLINIC_NAME,
  DEFAULT_NURSE_NAME,
  DEFAULT_QUESTIONNAIRE,
  DEFAULT_RESOURCES,
  INITIAL_FORM_ASSIGNMENTS,
  INITIAL_PATIENTS,
  INITIAL_RESPONSES,
} from '../data/seedDefaults';
import {
  buildNativeSubmissionRecord,
  PCMaternalCoreBridge,
} from '../native/NativePCMaternalCore';
import { fhirApi } from '../services/fhirApi';
import {
  computeQuestionnaireScore,
  parseUploadedQuestionnaire,
  pruneHiddenAnswers,
  type ParseQuestionnaireResult,
} from '../services/questionnaireParser';
import {
  isSupabaseConfigured,
  subscribeToCareUpdates,
  supabase,
} from '../services/supabaseClient';
import type {
  AnswerMap,
  ClinicResource,
  ClinicianAction,
  DeliveryType,
  DiffItem,
  FormAssignment,
  PatientClinicalProfileFields,
  PatientProfile,
  QuestionnaireTemplate,
  SubmissionRecordModel,
  SubmissionType,
  UserRole,
} from '../types/models';

interface AppStateContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  simulateAfterHours: boolean;
  toggleSimulateAfterHours: () => void;
  isLiveBackend: boolean;
  isLoading: boolean;
  authPortal: UserRole;
  setAuthPortal: (role: UserRole) => void;
  currentRole: UserRole | null;
  activePatientId: string;
  setActivePatientId: (id: string) => void;
  activePatient: PatientProfile;
  patients: PatientProfile[];
  /** Clinic's default postpartum recovery check-in form (backward-compatible getter) */
  questionnaire: QuestionnaireTemplate;
  /** All active clinic forms (default check-in, built-in presets like EPDS, clinician uploads) */
  questionnaires: QuestionnaireTemplate[];
  formAssignments: FormAssignment[];
  resources: ClinicResource[];
  responses: SubmissionRecordModel[];
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Auth & onboarding
  signIn: (
    email: string,
    password: string,
    portal: UserRole
  ) => Promise<{ needsRegistration: boolean }>;
  signUp: (
    email: string,
    password: string,
    portal: UserRole
  ) => Promise<{ needsRegistration: boolean }>;
  signOut: () => Promise<void>;
  completePatientRegistration: (
    input: {
      fullName: string;
      dob: string;
      deliveryDate: string;
      deliveryType: DeliveryType;
      phone: string;
      phipaConsent: boolean;
      email?: string;
    } & Partial<PatientClinicalProfileFields>
  ) => Promise<void>;
  updatePatientProfile: (
    patientId: string,
    updates: Partial<PatientClinicalProfileFields> & {
      dob?: string;
      deliveryDate?: string;
      deliveryType?: DeliveryType;
    }
  ) => Promise<void>;

  // Patient submissions
  submitCheckIn: (params: {
    submissionType: SubmissionType;
    checkpointLabel: string;
    selectedTags: string[];
    answers: AnswerMap;
    verbatimComment: string;
    patientCallRequested: boolean;
    questionnaireId?: string;
    assignmentId?: string;
  }) => Promise<SubmissionRecordModel>;

  // Clinician actions & setup
  sendClinicianFollowUp: (params: {
    responseId: string;
    nurseMessage: string;
    assignedResourceIds: string[];
    callRequested: boolean;
  }) => Promise<void>;
  sendCheckInInvite: (patientId: string) => Promise<void>;
  addQuestionnaireQuestion: (
    sectionId: string,
    label: string,
    urgent?: boolean,
    questionnaireId?: string
  ) => Promise<void>;
  uploadQuestionnaireFromJson: (
    rawJsonText: string
  ) => Promise<ParseQuestionnaireResult>;
  addQuestionnaireTemplate: (
    template: QuestionnaireTemplate
  ) => Promise<QuestionnaireTemplate>;
  assignQuestionnaireToPatient: (params: {
    questionnaireId: string;
    patientId: string | null;
    note?: string;
  }) => Promise<FormAssignment>;
  getPendingAssignmentsForPatient: (patientId: string) => FormAssignment[];
  getQuestionnaireById: (questionnaireId: string) => QuestionnaireTemplate;
  addClinicResource: (input: Omit<ClinicResource, 'id' | 'clinicId'>) => Promise<void>;

  // Deterministic C++17-parity helpers
  computeDiffsForSubmission: (resp: SubmissionRecordModel) => DiffItem[];
  exportFhirJsonForSubmission: (resp: SubmissionRecordModel) => string;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>('en');
  const [simulateAfterHours, setSimulateAfterHours] = useState(false);
  const [authPortal, setAuthPortal] = useState<UserRole>('patient');

  const toggleSimulateAfterHours = useCallback(() => {
    setSimulateAfterHours((prev) => !prev);
  }, []);

  useEffect(() => {
    void AsyncStorage.getItem('pcmaternal_language')
      .then((saved) => {
        if (saved === 'fr' || saved === 'en') {
          setLanguageState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setLanguage = useCallback((lang: AppLanguage) => {
    setLanguageState(lang);
    void AsyncStorage.setItem('pcmaternal_language', lang).catch(() => {});
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next: AppLanguage = prev === 'en' ? 'fr' : 'en';
      void AsyncStorage.setItem('pcmaternal_language', next).catch(() => {});
      return next;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      translate(language, key, vars),
    [language]
  );
  const [currentRole, setCurrentRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [patients, setPatients] = useState<PatientProfile[]>(INITIAL_PATIENTS);
  const [activePatientId, setActivePatientId] = useState<string>(INITIAL_PATIENTS[0].id);
  const [questionnaires, setQuestionnaires] =
    useState<QuestionnaireTemplate[]>(BUILT_IN_QUESTIONNAIRES);
  const [formAssignments, setFormAssignments] =
    useState<FormAssignment[]>(INITIAL_FORM_ASSIGNMENTS);
  const [resources, setResources] = useState<ClinicResource[]>(DEFAULT_RESOURCES);
  const [responses, setResponses] = useState<SubmissionRecordModel[]>(INITIAL_RESPONSES);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const questionnaire = useMemo(
    () =>
      questionnaires.find((q) => q.isDefault) ??
      questionnaires[0] ??
      DEFAULT_QUESTIONNAIRE,
    [questionnaires]
  );

  const getQuestionnaireById = useCallback(
    (questionnaireId: string): QuestionnaireTemplate =>
      questionnaires.find((q) => q.id === questionnaireId) ?? questionnaire,
    [questionnaires, questionnaire]
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

  const syncFromFhirBackend = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) return;

    try {
      const [
        remotePatients,
        remoteQuestionnaires,
        remoteAssignments,
        remoteRes,
        remoteResponses,
      ] = await Promise.all([
        fhirApi.fetchPatients(),
        fhirApi.fetchQuestionnaires(DEFAULT_CLINIC_ID),
        fhirApi.fetchFormAssignments(),
        fhirApi.fetchResources(DEFAULT_CLINIC_ID),
        fhirApi.fetchQuestionnaireResponses(),
      ]);
      if (remotePatients.length > 0) setPatients(remotePatients);
      if (remoteQuestionnaires.length > 0) setQuestionnaires(remoteQuestionnaires);
      if (remoteAssignments.length >= 0) setFormAssignments(remoteAssignments);
      if (remoteRes.length > 0) setResources(remoteRes);
      if (remoteResponses.length >= 0) setResponses(remoteResponses);
    } catch {
      // Keep local seed if Edge Function is not yet deployed
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const unsubscribe = subscribeToCareUpdates(() => {
      void syncFromFhirBackend();
    });
    return unsubscribe;
  }, [syncFromFhirBackend]);

  const activePatient = useMemo(
    () => patients.find((p) => p.id === activePatientId) ?? patients[0],
    [patients, activePatientId]
  );

  const signIn = useCallback(
    async (email: string, password: string, portal: UserRole) => {
      setIsLoading(true);
      try {
        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw error;
          await syncFromFhirBackend();
          const { data: prof } = await supabase
            .from('user_profiles')
            .select('role')
            .eq('id', data.user.id)
            .maybeSingle();

          const role = (prof?.role ?? portal) as UserRole;
          setCurrentRole(role);

          if (role === 'patient') {
            const { data: pat } = await supabase
              .from('patients')
              .select('id')
              .eq('user_id', data.user.id)
              .maybeSingle();
            if (!pat) {
              return { needsRegistration: true };
            }
            setActivePatientId(pat.id);
          }
          return { needsRegistration: false };
        }

        if (portal === 'clinician') {
          setCurrentRole('clinician');
          showToast(`Signed in as ${DEFAULT_NURSE_NAME}`);
          return { needsRegistration: false };
        }

        const matched =
          patients.find((p) => p.email.toLowerCase() === email.trim().toLowerCase()) ??
          patients[0];
        setActivePatientId(matched.id);
        setCurrentRole('patient');
        return { needsRegistration: false };
      } finally {
        setIsLoading(false);
      }
    },
    [patients, showToast, syncFromFhirBackend]
  );

  const signUp = useCallback(
    async (email: string, password: string, portal: UserRole) => {
      setIsLoading(true);
      try {
        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { role: portal } },
          });
          if (error) throw error;
          setCurrentRole(portal);
          if (data.user && portal === 'clinician') {
            await supabase.from('user_profiles').upsert({
              id: data.user.id,
              role: 'clinician',
              clinic_id: DEFAULT_CLINIC_ID,
              full_name: DEFAULT_NURSE_NAME,
            });
            return { needsRegistration: false };
          }
          return { needsRegistration: portal === 'patient' };
        }

        setCurrentRole(portal);
        return { needsRegistration: portal === 'patient' };
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setCurrentRole(null);
  }, []);

  const completePatientRegistration = useCallback(
    async (
      input: {
        fullName: string;
        dob: string;
        deliveryDate: string;
        deliveryType: DeliveryType;
        phone: string;
        phipaConsent: boolean;
        email?: string;
      } & Partial<PatientClinicalProfileFields>
    ) => {
      if (isSupabaseConfigured && supabase) {
        try {
          const created = await fhirApi.registerPatient({
            ...input,
            clinicId: DEFAULT_CLINIC_ID,
          });
          setPatients((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
          setActivePatientId(created.id);
          setCurrentRole('patient');
          showToast('Profile saved and connected to your care team.');
          return;
        } catch {
          // Fall through to local update if edge function unavailable
        }
      }

      const firstName = input.fullName.trim().split(/\s+/)[0] || input.fullName.trim();
      const newPat: PatientProfile = {
        id: `patient-${Date.now()}`,
        clinicId: DEFAULT_CLINIC_ID,
        clinicName: DEFAULT_CLINIC_NAME,
        email: input.email ?? '',
        firstName,
        fullName: input.fullName.trim(),
        dob: input.dob,
        babyDob: input.babyDob ?? input.deliveryDate,
        deliveryDate: input.deliveryDate,
        postpartumDay: 7,
        deliveryType: input.deliveryType,
        phone: input.phone,
        allergies: input.allergies ?? [],
        bloodType: input.bloodType ?? 'Unknown',
        currentMedications: input.currentMedications ?? '',
        healthConditions: input.healthConditions ?? '',
        mentalHealthHistory: input.mentalHealthHistory ?? '',
        familyHistory: input.familyHistory ?? '',
        phipaConsent: input.phipaConsent,
        pingActive: true,
        pingMessage: `${DEFAULT_NURSE_NAME} invited you to complete your Day 7 check-in`,
      };
      setPatients((prev) => [newPat, ...prev]);
      setActivePatientId(newPat.id);
      setCurrentRole('patient');
      showToast('Profile saved and connected to your care team.');
    },
    [showToast]
  );

  const updatePatientProfile = useCallback(
    async (
      patientId: string,
      updates: Partial<PatientClinicalProfileFields> & {
        dob?: string;
        deliveryDate?: string;
        deliveryType?: DeliveryType;
      }
    ) => {
      if (isSupabaseConfigured && supabase) {
        try {
          const updated = await fhirApi.updatePatientProfile(patientId, updates);
          setPatients((prev) => prev.map((p) => (p.id === patientId ? updated : p)));
          showToast('Patient clinical profile updated.');
          return;
        } catch {
          // Offline fallback
        }
      }

      setPatients((prev) =>
        prev.map((p) => (p.id === patientId ? { ...p, ...updates } : p))
      );
      showToast('Patient clinical profile updated.');
    },
    [showToast]
  );

  const submitCheckIn = useCallback(
    async (params: {
      submissionType: SubmissionType;
      checkpointLabel: string;
      selectedTags: string[];
      answers: AnswerMap;
      verbatimComment: string;
      patientCallRequested: boolean;
      questionnaireId?: string;
      assignmentId?: string;
    }) => {
      const targetForm = params.questionnaireId
        ? getQuestionnaireById(params.questionnaireId)
        : questionnaire;
      const prunedAnswers = pruneHiddenAnswers(targetForm, params.answers);
      const computedScore = computeQuestionnaireScore(prunedAnswers, targetForm);
      const profileSnapshot = buildPatientProfileSnapshot(activePatient);
      const authored = new Date().toISOString();

      const draft: SubmissionRecordModel = {
        id: `qr-${Date.now()}`,
        patientId: activePatient.id,
        questionnaireId: targetForm.id,
        questionnaireTitle: targetForm.title,
        submissionType: params.submissionType,
        checkpointLabel: params.checkpointLabel,
        authored,
        status: 'awaiting-review',
        selectedTags: params.selectedTags,
        answers: prunedAnswers,
        verbatimComment: params.verbatimComment,
        patientCallRequested: params.patientCallRequested,
        patientProfileSnapshot: profileSnapshot,
        computedScore,
        integrityHash: '',
        clinicianActions: [],
      };

      const nativeRec = buildNativeSubmissionRecord(draft, targetForm);
      draft.integrityHash = PCMaternalCoreBridge.computeIntegrityHash(nativeRec);

      const markCompletedLocally = (responseId: string) => {
        if (params.submissionType === 'Scheduled Check-In' && targetForm.isDefault) {
          setPatients((prev) =>
            prev.map((p) => (p.id === activePatient.id ? { ...p, pingActive: false } : p))
          );
        }
        setFormAssignments((prev) =>
          prev.map((a) => {
            const matchesExplicit = params.assignmentId && a.id === params.assignmentId;
            const matchesPatientForm =
              a.status === 'pending' &&
              a.questionnaireId === targetForm.id &&
              a.patientId === activePatient.id;
            return matchesExplicit || matchesPatientForm
              ? { ...a, status: 'completed', completedResponseId: responseId }
              : a;
          })
        );
      };

      if (isSupabaseConfigured && supabase) {
        try {
          const saved = await fhirApi.submitQuestionnaireResponse(draft, targetForm);
          setResponses((prev) => [saved, ...prev]);
          markCompletedLocally(saved.id);
          return saved;
        } catch {
          // Fallback to local state if offline
        }
      }

      setResponses((prev) => [draft, ...prev]);
      markCompletedLocally(draft.id);
      return draft;
    },
    [activePatient, getQuestionnaireById, questionnaire]
  );

  const sendClinicianFollowUp = useCallback(
    async (params: {
      responseId: string;
      nurseMessage: string;
      assignedResourceIds: string[];
      callRequested: boolean;
    }) => {
      let action: ClinicianAction = {
        id: `act-${Date.now()}`,
        responseId: params.responseId,
        author: DEFAULT_NURSE_NAME,
        timestamp: new Date().toISOString(),
        nurseMessage: params.nurseMessage,
        assignedResourceIds: params.assignedResourceIds,
        callRequestedByClinician: params.callRequested,
      };

      if (isSupabaseConfigured && supabase) {
        try {
          action = await fhirApi.sendClinicianFollowUp(params);
        } catch {
          // Offline fallback
        }
      }

      setResponses((prev) =>
        prev.map((r) =>
          r.id === params.responseId
            ? {
                ...r,
                status: params.callRequested ? 'call-requested' : 'reviewed',
                clinicianActions: [...r.clinicianActions, action],
              }
            : r
        )
      );
    },
    []
  );

  const sendCheckInInvite = useCallback(
    async (patientId: string) => {
      const target = patients.find((p) => p.id === patientId);
      if (!target) return;
      const msg = `${DEFAULT_NURSE_NAME} invited you to complete your Day ${target.postpartumDay} check-in`;

      if (isSupabaseConfigured && supabase) {
        try {
          const updated = await fhirApi.invitePatientCheckIn(patientId, msg);
          setPatients((prev) => prev.map((p) => (p.id === patientId ? updated : p)));
          showToast(`Check-in invite sent to ${target.fullName}.`);
          return;
        } catch {
          // Offline fallback
        }
      }

      setPatients((prev) =>
        prev.map((p) =>
          p.id === patientId ? { ...p, pingActive: true, pingMessage: msg } : p
        )
      );
      showToast(`Check-in invite sent to ${target.fullName}.`);
    },
    [patients, showToast]
  );

  const addQuestionnaireQuestion = useCallback(
    async (
      sectionId: string,
      label: string,
      urgent = false,
      questionnaireId?: string
    ) => {
      const targetForm = questionnaireId
        ? getQuestionnaireById(questionnaireId)
        : questionnaire;

      const updated: QuestionnaireTemplate = {
        ...targetForm,
        sections: targetForm.sections.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                questions: [
                  ...s.questions,
                  {
                    id: `custom_${Date.now()}`,
                    label: label.trim(),
                    type: 'boolean',
                    ...(urgent ? { urgent: true, urgentCategory: 'physical' } : {}),
                  },
                ],
              }
            : s
        ),
      };

      if (isSupabaseConfigured && supabase) {
        try {
          const saved = await fhirApi.updateQuestionnaire(updated);
          setQuestionnaires((prev) =>
            prev.map((q) => (q.id === saved.id ? saved : q))
          );
          showToast(`Added question to "${saved.title}".`);
          return;
        } catch {
          // Offline fallback
        }
      }

      setQuestionnaires((prev) =>
        prev.map((q) => (q.id === updated.id ? updated : q))
      );
      showToast(`Added question to "${updated.title}".`);
    },
    [getQuestionnaireById, questionnaire, showToast]
  );

  const addQuestionnaireTemplate = useCallback(
    async (template: QuestionnaireTemplate): Promise<QuestionnaireTemplate> => {
      if (isSupabaseConfigured && supabase) {
        try {
          const saved = await fhirApi.createQuestionnaire(template);
          setQuestionnaires((prev) => [...prev, saved]);
          showToast(`Uploaded form "${saved.title}" to clinic library.`);
          return saved;
        } catch {
          // Offline fallback
        }
      }

      const localCopy: QuestionnaireTemplate = {
        ...template,
        id: template.id || `form-${Date.now()}`,
        clinicId: DEFAULT_CLINIC_ID,
      };
      setQuestionnaires((prev) => [
        ...prev.filter((q) => q.id !== localCopy.id),
        localCopy,
      ]);
      showToast(`Uploaded form "${localCopy.title}" to clinic library.`);
      return localCopy;
    },
    [showToast]
  );

  const uploadQuestionnaireFromJson = useCallback(
    async (rawJsonText: string): Promise<ParseQuestionnaireResult> => {
      const parsed = parseUploadedQuestionnaire(rawJsonText, DEFAULT_CLINIC_ID);
      if (!parsed.ok) {
        showToast(parsed.errors[0] ?? 'Unable to upload questionnaire.');
        return parsed;
      }
      const saved = await addQuestionnaireTemplate(parsed.template);
      return { ok: true, template: saved };
    },
    [addQuestionnaireTemplate, showToast]
  );

  const assignQuestionnaireToPatient = useCallback(
    async (params: {
      questionnaireId: string;
      patientId: string | null;
      note?: string;
    }): Promise<FormAssignment> => {
      const form = getQuestionnaireById(params.questionnaireId);
      const targetPat = params.patientId
        ? patients.find((p) => p.id === params.patientId)
        : null;

      if (isSupabaseConfigured && supabase) {
        try {
          const created = await fhirApi.assignForm({
            clinicId: DEFAULT_CLINIC_ID,
            questionnaireId: params.questionnaireId,
            patientId: params.patientId,
            note: params.note,
          });
          setFormAssignments((prev) => [created, ...prev]);
          showToast(
            targetPat
              ? `Assigned "${form.title}" to ${targetPat.fullName}.`
              : `Assigned "${form.title}" clinic-wide.`
          );
          return created;
        } catch {
          // Offline fallback
        }
      }

      const localAssignment: FormAssignment = {
        id: `assign-${Date.now()}`,
        clinicId: DEFAULT_CLINIC_ID,
        patientId: params.patientId,
        questionnaireId: params.questionnaireId,
        assignedBy: DEFAULT_NURSE_NAME,
        note: params.note ?? '',
        status: 'pending',
        assignedAt: new Date().toISOString(),
      };
      setFormAssignments((prev) => [localAssignment, ...prev]);
      showToast(
        targetPat
          ? `Assigned "${form.title}" to ${targetPat.fullName}.`
          : `Assigned "${form.title}" clinic-wide.`
      );
      return localAssignment;
    },
    [getQuestionnaireById, patients, showToast]
  );

  const getPendingAssignmentsForPatient = useCallback(
    (patientId: string): FormAssignment[] =>
      formAssignments.filter(
        (a) =>
          a.status === 'pending' &&
          (a.patientId === patientId || a.patientId === null)
      ),
    [formAssignments]
  );

  const addClinicResource = useCallback(
    async (input: Omit<ClinicResource, 'id' | 'clinicId'>) => {
      if (isSupabaseConfigured && supabase) {
        try {
          const saved = await fhirApi.createResource({
            ...input,
            clinicId: DEFAULT_CLINIC_ID,
          });
          setResources((prev) => [...prev, saved]);
          showToast('Added resource to clinic library.');
          return;
        } catch {
          // Offline fallback
        }
      }

      const item: ClinicResource = {
        id: `res-${Date.now()}`,
        clinicId: DEFAULT_CLINIC_ID,
        ...input,
      };
      setResources((prev) => [...prev, item]);
      showToast('Added resource to clinic library.');
    },
    [showToast]
  );

  const computeDiffsForSubmission = useCallback(
    (resp: SubmissionRecordModel): DiffItem[] => {
      const sameFormResps = responses
        .filter(
          (r) =>
            r.patientId === resp.patientId &&
            r.questionnaireId === resp.questionnaireId
        )
        .sort((a, b) => new Date(a.authored).getTime() - new Date(b.authored).getTime());
      const idx = sameFormResps.findIndex((r) => r.id === resp.id);
      if (idx <= 0) return [];
      const form = getQuestionnaireById(resp.questionnaireId);
      const prevNative = buildNativeSubmissionRecord(sameFormResps[idx - 1], form);
      const curNative = buildNativeSubmissionRecord(resp, form);
      return PCMaternalCoreBridge.computeSubmissionDiff(prevNative, curNative);
    },
    [getQuestionnaireById, responses]
  );

  const exportFhirJsonForSubmission = useCallback(
    (resp: SubmissionRecordModel): string => {
      const form = getQuestionnaireById(resp.questionnaireId);
      const nativeRec = buildNativeSubmissionRecord(resp, form);
      return PCMaternalCoreBridge.toFhirQuestionnaireResponseJson(
        nativeRec,
        form.id,
        resp.selectedTags
      );
    },
    [getQuestionnaireById]
  );

  return (
    <AppStateContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        t,
        simulateAfterHours,
        toggleSimulateAfterHours,
        isLiveBackend: isSupabaseConfigured,
        isLoading,
        authPortal,
        setAuthPortal,
        currentRole,
        activePatientId,
        setActivePatientId,
        activePatient,
        patients,
        questionnaire,
        questionnaires,
        formAssignments,
        resources,
        responses,
        toastMessage,
        showToast,
        signIn,
        signUp,
        signOut,
        completePatientRegistration,
        updatePatientProfile,
        submitCheckIn,
        sendClinicianFollowUp,
        sendCheckInInvite,
        addQuestionnaireQuestion,
        uploadQuestionnaireFromJson,
        addQuestionnaireTemplate,
        assignQuestionnaireToPatient,
        getPendingAssignmentsForPatient,
        getQuestionnaireById,
        addClinicResource,
        computeDiffsForSubmission,
        exportFhirJsonForSubmission,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
};

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
