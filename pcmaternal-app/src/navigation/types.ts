export type RootStackParamList = {
  Auth: undefined;
  PatientRegister: { email?: string } | undefined;
  PatientHome: undefined;
  FullCheckIn: { questionnaireId?: string; assignmentId?: string } | undefined;
  CheckInQueue: undefined;
  PatientChart: { patientId?: string } | undefined;
  ClinicSetup: undefined;
};
