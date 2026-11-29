import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ClinicianChrome } from '../../components/ClinicianChrome';
import { DemoSwitcherBar, PortalFooter } from '../../components/PortalChrome';
import { useAppState } from '../../context/AppStateContext';
import type { RootStackParamList } from '../../navigation/types';
import { COLORS, RADII, SHADOWS } from '../../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'CheckInQueue'>;

export const CheckInQueueScreen: React.FC<Props> = ({ navigation }) => {
  const { width } = useWindowDimensions();
  const isTwoCol = width >= 920;

  const {
    patients,
    responses,
    resources,
    computeDiffsForSubmission,
    sendClinicianFollowUp,
    sendCheckInInvite,
    signOut,
    setAuthPortal,
    showToast,
  } = useAppState();

  const [filterPatientId, setFilterPatientId] = useState<string>('all');
  const [selectedResponseId, setSelectedResponseId] = useState<string>(
    responses[0]?.id ?? ''
  );
  const [nurseNoteDraft, setNurseNoteDraft] = useState('');
  const [selectedResourceIds, setSelectedResourceIds] = useState<string[]>([
    '33333333-3333-3333-3333-333333333301',
    '33333333-3333-3333-3333-333333333302',
  ]);

  const sortedResponses = useMemo(
    () =>
      responses
        .filter((r) => filterPatientId === 'all' || r.patientId === filterPatientId)
        .sort((a, b) => new Date(b.authored).getTime() - new Date(a.authored).getTime()),
    [responses, filterPatientId]
  );

  const activeReviewResp =
    sortedResponses.find((r) => r.id === selectedResponseId) ?? sortedResponses[0];

  const handleAction = async (requestCall: boolean) => {
    if (!activeReviewResp) return;
    const pat = patients.find((p) => p.id === activeReviewResp.patientId) ?? patients[0];
    const message =
      nurseNoteDraft.trim() ||
      (requestCall
        ? `Hi ${pat.firstName}, I reviewed your latest update and would like to give you a quick checkup call to go over your symptoms together.`
        : `Hi ${pat.firstName}, thank you for checking in. I have shared helpful recovery guides below for what you are experiencing.`);

    await sendClinicianFollowUp({
      responseId: activeReviewResp.id,
      nurseMessage: message,
      assignedResourceIds: [...selectedResourceIds],
      callRequested: requestCall,
    });

    setNurseNoteDraft('');
    showToast(
      requestCall
        ? `Checkup call requested for ${pat.fullName}.`
        : `Message & resources sent to ${pat.fullName}.`
    );
  };

  const handleSelectTab = (tab: 'inbox' | 'patient-chart' | 'clinic-setup') => {
    if (tab === 'patient-chart') {
      navigation.replace('PatientChart', { patientId: patients[0]?.id });
    } else if (tab === 'clinic-setup') {
      navigation.replace('ClinicSetup');
    }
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
          }
        }}
      />

      <ClinicianChrome
        activeTab="inbox"
        onSelectTab={handleSelectTab}
        onSignOut={handleSignOut}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.gridContainer, isTwoCol && styles.gridTwoCol]}>
          {/* LEFT QUEUE COLUMN */}
          <View style={[styles.queueCol, isTwoCol && styles.queueColWide]}>
            <View style={styles.queueHeader}>
              <Text style={styles.queueTitle}>SUBMITTED CHECK-INS</Text>
              <Text style={styles.queueCount}>{patients.length} active mothers</Text>
            </View>

            {/* Multi-Mother Caseload Filter Strip */}
            <View style={styles.caseloadFilterRow}>
              <TouchableOpacity
                onPress={() => setFilterPatientId('all')}
                style={[
                  styles.filterChip,
                  filterPatientId === 'all' && styles.filterChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    filterPatientId === 'all' && styles.filterChipTextActive,
                  ]}
                >
                  All Mothers ({patients.length})
                </Text>
              </TouchableOpacity>

              {patients.map((p) => {
                const isSelected = filterPatientId === p.id;
                const pendingCount = responses.filter(
                  (r) => r.patientId === p.id && r.status === 'awaiting-review'
                ).length;
                return (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => setFilterPatientId(p.id)}
                    style={[
                      styles.filterChip,
                      isSelected && styles.filterChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterChipText,
                        isSelected && styles.filterChipTextActive,
                      ]}
                    >
                      {p.firstName} (D{p.postpartumDay})
                      {pendingCount > 0 ? ` • ${pendingCount}` : ''}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {sortedResponses.map((r) => {
              const pat = patients.find((p) => p.id === r.patientId) ?? patients[0];
              const diffs = computeDiffsForSubmission(r);
              const isSelected = r.id === activeReviewResp?.id;

              const statusBadge =
                r.status === 'awaiting-review'
                  ? { label: 'Needs Review', bg: styles.bgAmber, txt: styles.txtAmber }
                  : r.status === 'call-requested'
                  ? { label: 'Call Requested', bg: styles.bgSlate, txt: styles.txtSlate }
                  : { label: 'Reviewed', bg: styles.bgEmerald, txt: styles.txtEmerald };

              return (
                <TouchableOpacity
                  key={r.id}
                  onPress={() => setSelectedResponseId(r.id)}
                  style={[styles.queueCard, isSelected && styles.queueCardSelected]}
                  activeOpacity={0.8}
                >
                  <View style={styles.queueCardTop}>
                    <TouchableOpacity
                      onPress={() =>
                        navigation.replace('PatientChart', { patientId: pat.id })
                      }
                    >
                      <Text style={styles.patientNameLink}>{pat.fullName} ↗</Text>
                    </TouchableOpacity>
                    <View style={[styles.statusPill, statusBadge.bg]}>
                      <Text style={[styles.statusPillText, statusBadge.txt]}>
                        {statusBadge.label}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.queueMeta}>
                    {r.checkpointLabel} •{' '}
                    {new Date(r.authored).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>

                  {diffs.length > 0 && (
                    <View style={styles.diffPillsRow}>
                      {diffs.map((d, idx) => (
                        <View key={idx} style={styles.diffPill}>
                          <Text style={styles.diffPillText}>{d.label}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  {r.patientCallRequested && (
                    <Text style={styles.callRequestedHint}>Patient requested a call</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* RIGHT DETAIL PANEL */}
          {activeReviewResp &&
            (() => {
              const pat =
                patients.find((p) => p.id === activeReviewResp.patientId) ?? patients[0];
              const diffs = computeDiffsForSubmission(activeReviewResp);

              return (
                <View style={[styles.detailCard, isTwoCol && styles.detailCardWide]}>
                  <View style={styles.detailHeader}>
                    <View style={styles.flexOne}>
                      <View style={styles.detailNameRow}>
                        <TouchableOpacity
                          onPress={() =>
                            navigation.replace('PatientChart', { patientId: pat.id })
                          }
                        >
                          <Text style={styles.detailName}>{pat.fullName}</Text>
                        </TouchableOpacity>
                        <View style={styles.patientMetaBadge}>
                          <Text style={styles.patientMetaBadgeText}>
                            Day {pat.postpartumDay} • {pat.deliveryType} • {pat.phone}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.detailSub}>
                        {activeReviewResp.checkpointLabel} • Submitted{' '}
                        {new Date(activeReviewResp.authored).toLocaleString()}
                      </Text>
                    </View>

                    <View style={styles.detailActionsRight}>
                      <TouchableOpacity
                        onPress={() => void sendCheckInInvite(pat.id)}
                        disabled={pat.pingActive}
                        style={[
                          styles.pingInviteBtn,
                          pat.pingActive && styles.pingInviteBtnActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.pingInviteText,
                            pat.pingActive && styles.pingInviteTextActive,
                          ]}
                        >
                          {pat.pingActive ? '✓ Check-In Invited' : 'Invite Check-In'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() =>
                          navigation.replace('PatientChart', { patientId: pat.id })
                        }
                        style={styles.openChartBtn}
                      >
                        <Text style={styles.openChartBtnText}>Open Full Patient Chart →</Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {diffs.length > 0 && (
                    <View style={styles.diffsBox}>
                      <Text style={styles.diffsBoxTitle}>
                        CHANGES SINCE PREVIOUS CHECK-IN
                      </Text>
                      <View style={styles.diffsGrid}>
                        {diffs.map((d, i) => (
                          <View key={i} style={styles.diffCard}>
                            <Text style={styles.diffCardLabel}>{d.label}</Text>
                            <Text style={styles.diffCardDetail}>{d.detail}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  )}

                  <View style={styles.summaryGrid}>
                    <View style={styles.summaryBox}>
                      <Text style={styles.summaryBoxTitle}>PHYSICAL & HEADACHE</Text>
                      <Text style={styles.summaryLine}>
                        • Pain Score:{' '}
                        <Text style={styles.bold}>
                          {String(activeReviewResp.answers.painScore ?? 0)}/10
                        </Text>
                      </Text>
                      <Text style={styles.summaryLine}>
                        • Persistent Headache:{' '}
                        <Text style={styles.bold}>
                          {activeReviewResp.answers.persistentHeadache ? 'Yes' : 'No'}
                        </Text>
                      </Text>
                      <Text style={styles.summaryLine}>
                        • Incision/Perineal Concern:{' '}
                        <Text style={styles.bold}>
                          {activeReviewResp.answers.incisionConcern ? 'Yes' : 'No'}
                        </Text>
                      </Text>
                      <Text style={styles.summaryLine}>
                        • Bleeding Increase:{' '}
                        <Text style={styles.bold}>
                          {activeReviewResp.answers.bleedingIncrease ? 'Yes' : 'No'}
                        </Text>
                      </Text>
                    </View>

                    <View style={styles.summaryBox}>
                      <Text style={styles.summaryBoxTitle}>WELL-BEING & FEEDING</Text>
                      <Text style={styles.summaryLine}>
                        • Emotional Well-Being:{' '}
                        <Text style={styles.bold}>
                          {String(activeReviewResp.answers.moodScore ?? 0)}/5
                        </Text>
                      </Text>
                      <Text style={styles.summaryLine}>
                        • Feeding Concern:{' '}
                        <Text style={styles.bold}>
                          {activeReviewResp.answers.feedingConcern ? 'Yes' : 'No'}
                        </Text>
                      </Text>
                      <Text style={styles.summaryLine}>
                        • Patient Requested Call:{' '}
                        <Text style={styles.bold}>
                          {activeReviewResp.patientCallRequested ? 'Yes' : 'No'}
                        </Text>
                      </Text>
                    </View>
                  </View>

                  <View style={styles.notesBox}>
                    <Text style={styles.notesTitle}>PATIENT'S NOTES</Text>
                    <Text style={styles.notesBody}>
                      "{activeReviewResp.verbatimComment}"
                    </Text>
                    <Text style={styles.hashText}>
                      SHA-256 Integrity: {activeReviewResp.integrityHash.slice(0, 16)}…
                    </Text>
                  </View>

                  <View style={styles.followUpSection}>
                    <Text style={styles.followUpTitle}>FOLLOW-UP ACTIONS</Text>
                    <TextInput
                      value={nurseNoteDraft}
                      onChangeText={setNurseNoteDraft}
                      multiline
                      numberOfLines={2}
                      placeholder={`Write a message to ${pat.firstName} (optional)...`}
                      placeholderTextColor={COLORS.textPlaceholder}
                      style={styles.nurseInput}
                      textAlignVertical="top"
                    />

                    <View style={styles.attachWrap}>
                      <Text style={styles.attachLabel}>
                        Attach Resources from Clinic Library:
                      </Text>
                      <View style={styles.resourcePills}>
                        {resources.map((res) => {
                          const checked = selectedResourceIds.includes(res.id);
                          return (
                            <TouchableOpacity
                              key={res.id}
                              onPress={() =>
                                setSelectedResourceIds((prev) =>
                                  checked
                                    ? prev.filter((id) => id !== res.id)
                                    : [...prev, res.id]
                                )
                              }
                              style={[
                                styles.resourcePill,
                                checked && styles.resourcePillActive,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.resourcePillText,
                                  checked && styles.resourcePillTextActive,
                                ]}
                              >
                                {checked ? '✓ ' : '+ '}
                                {res.category}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>

                    <View style={styles.actionBtns}>
                      <TouchableOpacity
                        onPress={() => handleAction(true)}
                        style={styles.btnPrimary}
                        activeOpacity={0.85}
                      >
                        <Text style={styles.btnText}>Request Checkup Call</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => handleAction(false)}
                        style={styles.btnSecondary}
                        activeOpacity={0.85}
                      >
                        <Text style={styles.btnText}>Send Message & Resources</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })()}
        </View>
      </ScrollView>

      <PortalFooter />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surfaceBg },
  flexOne: { flex: 1 },
  scrollContent: { padding: 18, alignItems: 'center' },
  gridContainer: { width: '100%', maxWidth: 1140, gap: 20 },
  gridTwoCol: { flexDirection: 'row', alignItems: 'flex-start' },
  queueCol: { gap: 10 },
  queueColWide: { flex: 4 },
  queueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  queueTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: COLORS.textMuted,
  },
  queueCount: { fontSize: 11, color: COLORS.textMuted },
  queueCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.listItem,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    padding: 15,
    gap: 6,
  },
  queueCardSelected: {
    borderColor: COLORS.primary,
    borderWidth: 1.8,
  },
  queueCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  patientNameLink: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADII.badge },
  bgAmber: { backgroundColor: '#fef3c7' },
  txtAmber: { color: COLORS.amberText },
  bgSlate: { backgroundColor: COLORS.badgeBg },
  txtSlate: { color: COLORS.primary },
  bgEmerald: { backgroundColor: '#d1fae5' },
  txtEmerald: { color: COLORS.emeraldText },
  statusPillText: { fontSize: 10, fontWeight: '700' },
  queueMeta: { fontSize: 12, color: COLORS.textMuted },
  diffPillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  diffPill: {
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADII.badge,
  },
  diffPillText: { fontSize: 11, fontWeight: '600', color: COLORS.amberText },
  callRequestedHint: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 2,
  },
  detailCard: {
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    padding: 22,
    gap: 16,
    ...SHADOWS.card,
  },
  detailCardWide: { flex: 8 },
  detailHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.chromeBorder,
    paddingBottom: 14,
  },
  detailNameRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  detailName: { fontSize: 20, fontWeight: '700', color: COLORS.primary },
  patientMetaBadge: {
    backgroundColor: COLORS.badgeBg,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADII.badge,
  },
  patientMetaBadgeText: { fontSize: 11, fontWeight: '600', color: COLORS.primary },
  detailSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  openChartBtn: {
    backgroundColor: COLORS.badgeBg,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADII.input,
  },
  openChartBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  detailActionsRight: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pingInviteBtn: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.input,
  },
  pingInviteBtnActive: {
    backgroundColor: COLORS.emeraldBg,
    borderColor: COLORS.emeraldBorder,
  },
  pingInviteText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  pingInviteTextActive: { color: COLORS.emeraldText },
  caseloadFilterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.badge,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: { fontSize: 11, fontWeight: '600', color: COLORS.primary },
  filterChipTextActive: { color: '#ffffff' },
  diffsBox: {
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    borderRadius: 14,
    padding: 14,
    gap: 8,
  },
  diffsBoxTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: COLORS.amberText,
  },
  diffsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  diffCard: {
    flex: 1,
    minWidth: 180,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    borderRadius: 10,
    padding: 10,
  },
  diffCardLabel: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  diffCardDetail: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  summaryBox: {
    flex: 1,
    minWidth: 220,
    backgroundColor: COLORS.chromeBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: RADII.panel,
    padding: 14,
    gap: 6,
  },
  summaryBoxTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: COLORS.textMuted,
    marginBottom: 4,
  },
  summaryLine: { fontSize: 12, color: COLORS.primary },
  bold: { fontWeight: '700' },
  notesBox: {
    backgroundColor: 'rgba(238, 241, 250, 0.65)',
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADII.panel,
    padding: 15,
    gap: 6,
  },
  notesTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: COLORS.primary,
  },
  notesBody: { fontSize: 13, color: COLORS.primary, lineHeight: 20 },
  hashText: { fontSize: 10, color: COLORS.textMuted },
  followUpSection: {
    borderTopWidth: 1,
    borderTopColor: COLORS.chromeBorder,
    paddingTop: 14,
    gap: 12,
  },
  followUpTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: COLORS.textMuted,
  },
  nurseInput: {
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADII.input,
    padding: 12,
    minHeight: 68,
    fontSize: 12,
    color: COLORS.primary,
    backgroundColor: '#ffffff',
  },
  attachWrap: { gap: 8 },
  attachLabel: { fontSize: 11, fontWeight: '600', color: COLORS.textMuted },
  resourcePills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  resourcePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.input,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.cardBg,
  },
  resourcePillActive: {
    backgroundColor: COLORS.badgeBg,
    borderColor: COLORS.primary,
  },
  resourcePillText: { fontSize: 12, color: COLORS.textMuted },
  resourcePillTextActive: { color: COLORS.primary, fontWeight: '600' },
  actionBtns: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 4 },
  btnPrimary: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: RADII.input,
  },
  btnSecondary: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: RADII.input,
  },
  btnText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
});
