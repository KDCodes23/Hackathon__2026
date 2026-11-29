import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  DEFAULT_CLINIC_ID,
  DEFAULT_CLINIC_NAME,
  DEFAULT_NURSE_NAME,
  DEFAULT_QUESTIONNAIRE,
  DEFAULT_RESOURCES,
  INITIAL_PATIENTS,
  INITIAL_RESPONSES,
} from '../data/seedDefaults';
import {
  buildNativeSubmissionRecord,
  PCMaternalCoreBridge,
} from '../native/NativePCMaternalCore';
import { fhirApi } from '../services/fhirApi';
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
  PatientProfile,
  QuestionnaireTemplate,
  SubmissionRecordModel,
  SubmissionType,
  UserRole,
} from '../types/models';

interface AppStateContextValue {
  isLiveBackend: boolean;
  isLoading: boolean;
  authPortal: UserRole;
  setAuthPortal: (role: UserRole) => void;
  currentRole: UserRole | null;
  activePatientId: string;
  setActivePatientId: (id: string) => void;
  activePatient: PatientProfile;
  patients: PatientProfile[];
  questionnaire: QuestionnaireTemplate;
  resources: ClinicResource[];
  responses: SubmissionRecordModel[];
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Auth & onboarding
  signIn: (email: string, password: string, portal: UserRole) => Promise<{ needsRegistration: boolean }>;
  signUp: (email: string, password: string, portal: UserRole) => Promise<{ needsRegistration: boolean }>;
  signOut: () => Promise<void>;
  completePatientRegistration: (input: {
    fullName: string;
    dob: string;
    deliveryDate: string;
    deliveryType: DeliveryType;
    phone: string;
    phipaConsent: boolean;
    email?: string;
  }) => Promise<void>;

  // Patient submissions
  submitCheckIn: (params: {
    submissionType: SubmissionType;
    checkpointLabel: string;
    selectedTags: string[];
    answers: AnswerMap;
    verbatimComment: string;
    patientCallRequested: boolean;
  }) => Promise<SubmissionRecordModel>;

  // Clinician actions & setup
  sendClinicianFollowUp: (params: {
    responseId: string;
    nurseMessage: string;
    assignedResourceIds: string[];
    callRequested: boolean;
  }) => Promise<void>;
  sendCheckInInvite: (patientId: string) => Promise<void>;
  addQuestionnaireQuestion: (sectionId: string, label: string, urgent?: boolean) => Promise<void>;
  addClinicResource: (input: Omit<ClinicResource, 'id' | 'clinicId'>) => Promise<void>;

  // Deterministic C++17-parity helpers
  computeDiffsForSubmission: (resp: SubmissionRecordModel) => DiffItem[];
  exportFhirJsonForSubmission: (resp: SubmissionRecordModel) => string;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authPortal, setAuthPortal] = useState<UserRole>('patient');
  const [currentRole, setCurrentRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [patients, setPatients] = useState<PatientProfile[]>(INITIAL_PATIENTS);
  const [activePatientId, setActivePatientId] = useState<string>(INITIAL_PATIENTS[0].id);
  const [questionnaire, setQuestionnaire] = useState<QuestionnaireTemplate>(DEFAULT_QUESTIONNAIRE);
  const [resources, setResources] = useState<ClinicResource[]>(DEFAULT_RESOURCES);
  const [responses, setResponses] = useState<SubmissionRecordModel[]>(INITIAL_RESPONSES);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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
      const [remotePatients, remoteQ, remoteRes, remoteResponses] = await Promise.all([
        fhirApi.fetchPatients(),
        fhirApi.fetchActiveQuestionnaire(DEFAULT_CLINIC_ID),
        fhirApi.fetchResources(DEFAULT_CLINIC_ID),
        fhirApi.fetchQuestionnaireResponses(),
      ]);
      if (remotePatients.length > 0) setPatients(remotePatients);
      if (remoteQ) setQuestionnaire(remoteQ);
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

        // Demo/offline fallback matching PCMaternal-prototype.html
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
    async (input: {
      fullName: string;
      dob: string;
      deliveryDate: string;
      deliveryType: DeliveryType;
      phone: string;
      phipaConsent: boolean;
      email?: string;
    }) => {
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
        deliveryDate: input.deliveryDate,
        postpartumDay: 7,
        deliveryType: input.deliveryType,
        phone: input.phone,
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

  const submitCheckIn = useCallback(
    async (params: {
      submissionType: SubmissionType;
      checkpointLabel: string;
      selectedTags: string[];
      answers: AnswerMap;
      verbatimComment: string;
      patientCallRequested: boolean;
    }) => {
      const authored = new Date().toISOString();
      const draft: SubmissionRecordModel = {
        id: `qr-${Date.now()}`,
        patientId: activePatient.id,
        questionnaireId: questionnaire.id,
        submissionType: params.submissionType,
        checkpointLabel: params.checkpointLabel,
        authored,
        status: 'awaiting-review',
        selectedTags: params.selectedTags,
        answers: params.answers,
        verbatimComment: params.verbatimComment,
        patientCallRequested: params.patientCallRequested,
        integrityHash: '',
        clinicianActions: [],
      };

      const nativeRec = buildNativeSubmissionRecord(draft, questionnaire);
      draft.integrityHash = PCMaternalCoreBridge.computeIntegrityHash(nativeRec);

      if (isSupabaseConfigured && supabase) {
        try {
          const saved = await fhirApi.submitQuestionnaireResponse(draft, questionnaire);
          setResponses((prev) => [saved, ...prev]);
          if (params.submissionType === 'Scheduled Check-In') {
            setPatients((prev) =>
              prev.map((p) => (p.id === activePatient.id ? { ...p, pingActive: false } : p))
            );
          }
          return saved;
        } catch {
          // Fallback to local state if offline
        }
      }

      setResponses((prev) => [draft, ...prev]);
      if (params.submissionType === 'Scheduled Check-In') {
        setPatients((prev) =>
          prev.map((p) => (p.id === activePatient.id ? { ...p, pingActive: false } : p))
        );
      }
      return draft;
    },
    [activePatient.id, questionnaire]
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
    async (sectionId: string, label: string, urgent = false) => {
      const updated: QuestionnaireTemplate = {
        ...questionnaire,
        sections: questionnaire.sections.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                questions: [
                  ...s.questions,
                  {
                    id: `custom_${Date.now()}`,
                    label: label.trim(),
                    type: 'boolean',
                    ...(urgent ? { urgent: true } : {}),
                  },
                ],
              }
            : s
        ),
      };

      if (isSupabaseConfigured && supabase) {
        try {
          const saved = await fhirApi.updateQuestionnaire(updated);
          setQuestionnaire(saved);
          showToast("Added question to clinic's standard check-in form.");
          return;
        } catch {
          // Offline fallback
        }
      }

      setQuestionnaire(updated);
      showToast("Added question to clinic's standard check-in form.");
    },
    [questionnaire, showToast]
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
      const patResps = responses
        .filter((r) => r.patientId === resp.patientId)
        .sort((a, b) => new Date(a.authored).getTime() - new Date(b.authored).getTime());
      const idx = patResps.findIndex((r) => r.id === resp.id);
      if (idx <= 0) return [];
      const prevNative = buildNativeSubmissionRecord(patResps[idx - 1], questionnaire);
      const curNative = buildNativeSubmissionRecord(resp, questionnaire);
      return PCMaternalCoreBridge.computeSubmissionDiff(prevNative, curNative);
    },
    [questionnaire, responses]
  );

  const exportFhirJsonForSubmission = useCallback(
    (resp: SubmissionRecordModel): string => {
      const nativeRec = buildNativeSubmissionRecord(resp, questionnaire);
      return PCMaternalCoreBridge.toFhirQuestionnaireResponseJson(
        nativeRec,
        questionnaire.id,
        resp.selectedTags
      );
    },
    [questionnaire]
  );

  return (
    <AppStateContext.Provider
      value={{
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
        resources,
        responses,
        toastMessage,
        showToast,
        signIn,
        signUp,
        signOut,
        completePatientRegistration,
        submitCheckIn,
        sendClinicianFollowUp,
        sendCheckInInvite,
        addQuestionnaireQuestion,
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
