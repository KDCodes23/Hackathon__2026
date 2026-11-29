import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ClinicianChrome } from '../../components/ClinicianChrome';
import { DemoSwitcherBar, PortalFooter } from '../../components/PortalChrome';
import { useAppState } from '../../context/AppStateContext';
import {
  localizeDeliveryType,
  localizeQuestionnaire,
} from '../../i18n/translations';
import { exportPatientSummaryPdf } from '../../services/pdfExporter';
import { formatAnswerForDisplay } from '../../services/questionnaireParser';
import type { RootStackParamList } from '../../navigation/types';
import { COLORS, RADII, SHADOWS } from '../../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'PatientChart'>;

export const PatientChartScreen: React.FC<Props> = ({ navigation, route }) => {
  const { width } = useWindowDimensions();
  const isTwoCol = width >= 920;

  const {
    patients,
    responses,
    getQuestionnaireById,
    exportFhirJsonForSubmission,
    sendCheckInInvite,
    signOut,
    setAuthPortal,
    showToast,
    language,
    t,
  } = useAppState();

  const [selectedPatientId, setSelectedPatientId] = useState(
    route.params?.patientId ?? patients[0]?.id ?? ''
  );
  const [fhirModalJson, setFhirModalJson] = useState<string | null>(null);

  const chartPatient =
    patients.find((p) => p.id === selectedPatientId) ?? patients[0];

  const chartResponses = useMemo(
    () =>
      responses
        .filter((r) => r.patientId === chartPatient.id)
        .sort((a, b) => new Date(b.authored).getTime() - new Date(a.authored).getTime()),
    [responses, chartPatient.id]
  );

  const handleSelectTab = (tab: 'inbox' | 'patient-chart' | 'clinic-setup') => {
    if (tab === 'inbox') navigation.replace('CheckInQueue');
    else if (tab === 'clinic-setup') navigation.replace('ClinicSetup');
  };

  const handleSignOut = async () => {
    await signOut();
    setAuthPortal('clinician');
    navigation.replace('Auth');
  };

  return (
    <View style={styles.root}>
      <DemoSwitcherBar
        activeRoute="clinician-app"
        onSelect={(target) => {
          if (target === 'patient-auth') {
            setAuthPortal('patient');
            navigation.replace('Auth');
          } else if (target === 'clinician-auth') {
            setAuthPortal('clinician');
            navigation.replace('Auth');
          } else if (target === 'patient-app') {
            navigation.replace('PatientHome');
          } else {
            navigation.replace('CheckInQueue');
          }
        }}
      />

      <ClinicianChrome
        activeTab="patient-chart"
        onSelectTab={handleSelectTab}
        onSignOut={handleSignOut}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.gridContainer, isTwoCol && styles.gridTwoCol]}>
          {/* ROSTER COLUMN */}
          <View style={[styles.rosterCol, isTwoCol && styles.rosterColWide]}>
            <Text style={styles.rosterHeader}>
              {t('chart.rosterTitle', { count: patients.length })}
            </Text>
            {patients.map((p) => {
              const active = p.id === chartPatient.id;
              const pending = responses.filter(
                (r) => r.patientId === p.id && r.status === 'awaiting-review'
              ).length;
              return (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => setSelectedPatientId(p.id)}
                  style={[styles.rosterBtn, active && styles.rosterBtnActive]}
                >
                  <View style={styles.rosterTopRow}>
                    <Text
                      style={[styles.rosterName, active && styles.rosterNameActive]}
                    >
                      {p.fullName}
                    </Text>
                    {pending > 0 && (
                      <View style={styles.rosterBadge}>
                        <Text style={styles.rosterBadgeText}>
                          {t('chart.newBadge', { count: pending })}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text
                    style={[styles.rosterMeta, active && styles.rosterMetaActive]}
                  >
                    {t('common.day', { day: p.postpartumDay })} •{' '}
                    {localizeDeliveryType(p.deliveryType, language)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* FULL CHART HISTORY COLUMN */}
          <View style={[styles.chartCol, isTwoCol && styles.chartColWide]}>
            <View style={styles.patientBanner}>
              <View style={styles.flexOne}>
                <Text style={styles.patientName}>{chartPatient.fullName}</Text>
                <Text style={styles.patientDetails}>
                  {t('chart.patientDetails', {
                    dob: chartPatient.dob,
                    deliveryDate: chartPatient.deliveryDate,
                    deliveryType: localizeDeliveryType(chartPatient.deliveryType, language),
                    day: chartPatient.postpartumDay,
                    phone: chartPatient.phone,
                  })}
                </Text>
              </View>
              <View style={styles.bannerActions}>
                <TouchableOpacity
                  onPress={() => void sendCheckInInvite(chartPatient.id)}
                  disabled={chartPatient.pingActive}
                  style={[
                    styles.inviteBtn,
                    chartPatient.pingActive && styles.inviteBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.inviteBtnText,
                      chartPatient.pingActive && styles.inviteBtnTextActive,
                    ]}
                  >
                    {chartPatient.pingActive
                      ? t('queue.checkInInvited')
                      : t('chart.inviteScheduled')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    if (chartResponses.length === 0) {
                      showToast(
                        t('chart.noSubmissionsToast', { name: chartPatient.fullName })
                      );
                      return;
                    }
                    const { filename } = exportPatientSummaryPdf({
                      patient: chartPatient,
                      submissions: chartResponses.slice(0, 1),
                      getQuestionnaireById,
                      language,
                      scope: 'latest',
                    });
                    showToast(
                      t('chart.exportToast', {
                        name: chartPatient.fullName,
                        filename,
                      })
                    );
                  }}
                  style={styles.exportLatestBtn}
                >
                  <Text style={styles.exportBtnText}>{t('chart.exportLatestPdf')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => {
                    const { filename } = exportPatientSummaryPdf({
                      patient: chartPatient,
                      submissions: chartResponses,
                      getQuestionnaireById,
                      language,
                      scope: 'all',
                    });
                    showToast(
                      t('chart.exportToast', {
                        name: chartPatient.fullName,
                        filename,
                      })
                    );
                  }}
                  style={styles.exportBtn}
                >
                  <Text style={styles.exportBtnText}>{t('chart.exportAllPdf')}</Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.submissionsHeading}>
              {t('chart.submissionsHeading', { count: chartResponses.length })}
            </Text>

            {chartResponses.map((r) => {
              const respForm = localizeQuestionnaire(
                getQuestionnaireById(r.questionnaireId),
                language
              );
              const statusStyle =
                r.status === 'awaiting-review'
                  ? styles.statusAmber
                  : r.status === 'call-requested'
                  ? styles.statusSlate
                  : styles.statusEmerald;
              const statusText =
                r.status === 'awaiting-review'
                  ? t('common.needsReview')
                  : r.status === 'call-requested'
                  ? t('common.callRequested')
                  : t('common.reviewed');

              return (
                <View key={r.id} style={styles.responseCard}>
                  <View style={styles.responseHeader}>
                    <View>
                      <Text style={styles.responseLabel}>{r.checkpointLabel}</Text>
                      <Text style={styles.responseTime}>
                        {new Date(r.authored).toLocaleString(
                          language === 'fr' ? 'fr-CA' : 'en-CA'
                        )}
                      </Text>
                    </View>
                    <View style={[styles.statusBadge, statusStyle]}>
                      <Text style={styles.statusBadgeText}>{statusText}</Text>
                    </View>
                  </View>

                  <Text style={styles.tableCaption}>{t('chart.tableCaption')}</Text>

                  <View style={styles.fullTable}>
                    {respForm.sections.map((sec) => (
                      <View key={sec.id}>
                        <View style={styles.tableSecHeader}>
                          <Text style={styles.tableSecTitle}>{sec.title}</Text>
                        </View>
                        {sec.questions.map((q) => {
                          const val = r.answers[q.id];
                          if (val === undefined && q.enableWhen && q.enableWhen.length > 0) {
                            return null;
                          }
                          const isScale = q.type === 'scale';
                          const isBool = q.type === 'boolean';
                          const isTrue = Boolean(val);
                          const displayText = isBool
                            ? isTrue
                              ? t('common.yes')
                              : t('common.no')
                            : formatAnswerForDisplay(q, val);

                          return (
                            <View key={q.id} style={styles.tableRow}>
                              <Text style={styles.tableQuestion}>{q.label}</Text>
                              <View
                                style={[
                                  styles.answerChip,
                                  isScale || q.type === 'choice' || q.type === 'multi_select'
                                    ? styles.chipScale
                                    : isTrue
                                    ? q.urgent
                                      ? styles.chipUrgent
                                      : styles.chipWarn
                                    : styles.chipNeutral,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.answerChipText,
                                    isBool && isTrue && q.urgent
                                      ? { color: COLORS.urgentSoftText }
                                      : null,
                                  ]}
                                >
                                  {displayText}
                                </Text>
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    ))}

                    <View style={styles.tableRow}>
                      <Text style={styles.tableQuestion}>
                        {t('chart.callQuestion')}
                      </Text>
                      <View
                        style={[
                          styles.answerChip,
                          r.patientCallRequested ? styles.chipScale : styles.chipNeutral,
                        ]}
                      >
                        <Text style={styles.answerChipText}>
                          {r.patientCallRequested ? t('common.yes') : t('common.no')}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.verbatimBox}>
                    <Text style={styles.verbatimLabel}>{t('chart.writtenNotes')}</Text>
                    <Text style={styles.verbatimBody}>"{r.verbatimComment}"</Text>
                  </View>

                  {r.clinicianActions.map((a) => (
                    <View key={a.id} style={styles.actionBox}>
                      <View style={styles.actionHeader}>
                        <Text style={styles.actionAuthor}>{a.author}</Text>
                        <Text style={styles.actionTime}>
                          {new Date(a.timestamp).toLocaleTimeString(
                            language === 'fr' ? 'fr-CA' : 'en-CA',
                            {
                              hour: '2-digit',
                              minute: '2-digit',
                            }
                          )}
                        </Text>
                      </View>
                      <Text style={styles.actionMsg}>{a.nurseMessage}</Text>
                    </View>
                  ))}
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <PortalFooter />

      <Modal
        visible={fhirModalJson !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setFhirModalJson(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('chart.fhirModalTitle')}</Text>
            <ScrollView style={styles.modalCodeScroll}>
              <Text style={styles.modalCode}>{fhirModalJson}</Text>
            </ScrollView>
            <TouchableOpacity
              onPress={() => setFhirModalJson(null)}
              style={styles.modalCloseBtn}
            >
              <Text style={styles.modalCloseText}>{t('common.close')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surfaceBg },
  flexOne: { flex: 1 },
  scrollContent: { padding: 18, alignItems: 'center' },
  gridContainer: { width: '100%', maxWidth: 1140, gap: 20 },
  gridTwoCol: { flexDirection: 'row', alignItems: 'flex-start' },
  rosterCol: { gap: 8 },
  rosterColWide: { flex: 3 },
  rosterHeader: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: COLORS.textMuted,
    paddingHorizontal: 4,
  },
  rosterBtn: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: 14,
    padding: 13,
  },
  rosterBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  rosterName: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  rosterNameActive: { color: '#ffffff' },
  rosterTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  rosterBadge: {
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADII.badge,
  },
  rosterBadgeText: { fontSize: 10, fontWeight: '700', color: COLORS.amberText },
  rosterMeta: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  rosterMetaActive: { color: '#cbd5e1' },
  chartCol: { gap: 16 },
  chartColWide: { flex: 9 },
  patientBanner: {
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    padding: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    ...SHADOWS.card,
  },
  patientName: { fontSize: 22, fontWeight: '700', color: COLORS.primary },
  patientDetails: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  bannerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  inviteBtn: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.input,
  },
  inviteBtnActive: {
    backgroundColor: COLORS.emeraldBg,
    borderColor: COLORS.emeraldBorder,
  },
  inviteBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  inviteBtnTextActive: { color: COLORS.emeraldText },
  exportLatestBtn: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: RADII.input,
  },
  exportBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: RADII.input,
  },
  exportBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  submissionsHeading: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: COLORS.textMuted,
    paddingHorizontal: 4,
  },
  responseCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    padding: 20,
    gap: 14,
    ...SHADOWS.card,
  },
  responseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.chromeBorder,
    paddingBottom: 12,
    gap: 10,
  },
  responseLabel: { fontSize: 15, fontWeight: '700', color: COLORS.primary },
  responseTime: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.badge,
    borderWidth: 1,
  },
  statusAmber: { backgroundColor: COLORS.amberBg, borderColor: COLORS.amberBorder },
  statusSlate: { backgroundColor: COLORS.badgeBg, borderColor: COLORS.inputBorder },
  statusEmerald: { backgroundColor: COLORS.emeraldBg, borderColor: COLORS.emeraldBorder },
  statusBadgeText: { fontSize: 11, fontWeight: '600', color: COLORS.primary },
  tableCaption: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: COLORS.textMuted,
  },
  fullTable: {
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: RADII.panel,
    overflow: 'hidden',
  },
  tableSecHeader: {
    backgroundColor: COLORS.chromeBg,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.chromeBorder,
  },
  tableSecTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: COLORS.primary,
  },
  tableRow: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.chromeBorder,
    backgroundColor: '#ffffff',
  },
  tableQuestion: { flex: 1, fontSize: 12, fontWeight: '500', color: COLORS.primary },
  answerChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADII.badge,
  },
  chipScale: { backgroundColor: COLORS.badgeBg },
  chipWarn: { backgroundColor: '#fef3c7' },
  chipUrgent: { backgroundColor: COLORS.urgentSoftBg },
  chipNeutral: { backgroundColor: COLORS.chromeBg },
  answerChipText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  verbatimBox: {
    backgroundColor: COLORS.chromeBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: RADII.panel,
    padding: 14,
    gap: 4,
  },
  verbatimLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: COLORS.textMuted,
  },
  verbatimBody: { fontSize: 13, color: COLORS.primary, lineHeight: 19 },
  actionBox: {
    backgroundColor: 'rgba(238, 241, 250, 0.7)',
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADII.panel,
    padding: 14,
    gap: 4,
  },
  actionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionAuthor: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  actionTime: { fontSize: 11, color: COLORS.textMuted },
  actionMsg: { fontSize: 12, color: COLORS.textMuted, lineHeight: 18 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 34, 77, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 620,
    maxHeight: '80%',
    backgroundColor: '#ffffff',
    borderRadius: RADII.card,
    padding: 20,
    gap: 12,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.primary },
  modalCodeScroll: {
    backgroundColor: COLORS.chromeBg,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
  },
  modalCode: { fontSize: 11, color: COLORS.primary, fontFamily: 'monospace' },
  modalCloseBtn: {
    alignSelf: 'flex-end',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: RADII.input,
  },
  modalCloseText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
});
