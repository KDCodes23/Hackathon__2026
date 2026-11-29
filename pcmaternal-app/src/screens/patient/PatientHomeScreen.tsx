import React, { useMemo, useState } from 'react';
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AfterHoursBanner } from '../../components/AfterHoursBanner';
import { ImmediateCareModal } from '../../components/ImmediateCareModal';
import { PCMaternalLogo } from '../../components/PCMaternalLogo';
import {
  DemoSwitcherBar,
  PortalFooter,
  PortalHeader,
} from '../../components/PortalChrome';
import { DEFAULT_NURSE_NAME } from '../../data/seedDefaults';
import { useAppState } from '../../context/AppStateContext';
import {
  localizeDeliveryType,
  localizeQuestionnaire,
  localizeResourceCategory,
} from '../../i18n/translations';
import type { RootStackParamList } from '../../navigation/types';
import { COLORS, RADII, SHADOWS } from '../../theme/tokens';
import type { AnswerMap } from '../../types/models';

type Props = NativeStackScreenProps<RootStackParamList, 'PatientHome'>;

export const PatientHomeScreen: React.FC<Props> = ({ navigation }) => {
  const { width } = useWindowDimensions();
  const isTwoCol = width >= 920;

  const {
    activePatient,
    patients,
    setActivePatientId,
    questionnaire,
    getQuestionnaireById,
    getPendingAssignmentsForPatient,
    resources,
    responses,
    submitCheckIn,
    signOut,
    setAuthPortal,
    showToast,
    language,
    t,
  } = useAppState();

  const localizedQuestionnaire = useMemo(
    () => localizeQuestionnaire(questionnaire, language),
    [questionnaire, language]
  );

  const pendingAssignments = useMemo(
    () => getPendingAssignmentsForPatient(activePatient.id),
    [getPendingAssignmentsForPatient, activePatient.id]
  );

  const [quickConcernText, setQuickConcernText] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [quickCallRequested, setQuickCallRequested] = useState(false);
  const [visitsOpen, setVisitsOpen] = useState(false);
  const [guidesOpen, setGuidesOpen] = useState(false);
  const [expandedVisitId, setExpandedVisitId] = useState<string | null>(null);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);

  const patientResponses = useMemo(
    () =>
      responses
        .filter((r) => r.patientId === activePatient.id)
        .sort((a, b) => new Date(b.authored).getTime() - new Date(a.authored).getTime()),
    [responses, activePatient.id]
  );

  const assignedResources = useMemo(() => {
    const ids = new Set<string>();
    patientResponses.forEach((r) =>
      r.clinicianActions.forEach((a) =>
        a.assignedResourceIds.forEach((id) => ids.add(id))
      )
    );
    return resources.filter((res) => ids.has(res.id));
  }, [patientResponses, resources]);

  const toggleConcernTag = (tagLabel: string, isUrgentPill: boolean) => {
    if (isUrgentPill) {
      setShowEmergencyModal(true);
      return;
    }
    setSelectedTags((prev) =>
      prev.includes(tagLabel) ? prev.filter((t) => t !== tagLabel) : [...prev, tagLabel]
    );
  };

  const handleQuickConcernSubmit = async () => {
    if (!quickConcernText.trim() && selectedTags.length === 0) {
      showToast(t('home.toast.emptyConcern'));
      return;
    }

    const latestPrev = patientResponses[0];
    const baseAnswers: AnswerMap = latestPrev
      ? { ...latestPrev.answers }
      : {
          painScore: 2,
          incisionConcern: false,
          bleedingIncrease: false,
          persistentHeadache: false,
          visionChanges: false,
          chestPainBreathing: false,
          heavyBleedingPad: false,
          moodScore: 4,
          feedingConcern: false,
        };

    const updatedAnswers: AnswerMap = {
      ...baseAnswers,
      persistentHeadache: selectedTags.includes('Headache / BP')
        ? true
        : baseAnswers.persistentHeadache,
      feedingConcern: selectedTags.includes('Feeding')
        ? true
        : baseAnswers.feedingConcern,
    };

    const created = await submitCheckIn({
      submissionType: 'New Concern',
      checkpointLabel: `Day ${activePatient.postpartumDay} • New Concern`,
      selectedTags: [...selectedTags],
      answers: updatedAnswers,
      verbatimComment:
        quickConcernText.trim() || `Shared update regarding: ${selectedTags.join(', ')}`,
      patientCallRequested: quickCallRequested,
    });

    setQuickConcernText('');
    setSelectedTags([]);
    setQuickCallRequested(false);
    setVisitsOpen(true);
    setExpandedVisitId(created.id);
    showToast(t('home.toast.concernSent'));
  };

  const handleSignOut = async () => {
    await signOut();
    setAuthPortal('patient');
    navigation.replace('Auth');
  };

  const weekNumber = Math.max(1, Math.min(6, Math.ceil(activePatient.postpartumDay / 7)));

  return (
    <View style={styles.root}>
      <DemoSwitcherBar
        activeRoute="patient-app"
        onSelect={(target) => {
          if (target === 'patient-auth') {
            setAuthPortal('patient');
            navigation.replace('Auth');
          } else if (target === 'clinician-auth') {
            setAuthPortal('clinician');
            navigation.replace('Auth');
          } else if (target === 'clinician-app') {
            navigation.replace('CheckInQueue');
          } else {
            setActivePatientId(patients[0].id);
          }
        }}
      />

      <PortalHeader
        portalLabel={t('chrome.patientPortal')}
        rightSlot={
          <View style={styles.headerRight}>
            <View style={styles.dayBadge}>
              <Text style={styles.dayBadgeText}>
                {t('home.dayBadge', {
                  day: activePatient.postpartumDay,
                  deliveryType: localizeDeliveryType(
                    activePatient.deliveryType,
                    language
                  ).toUpperCase(),
                })}
              </Text>
            </View>
            <TouchableOpacity onPress={handleSignOut}>
              <Text style={styles.signOutText}>{t('chrome.signOut')}</Text>
            </TouchableOpacity>
          </View>
        }
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.gridContainer, isTwoCol && styles.gridTwoCol]}>
          {/* LEFT / MAIN COLUMN */}
          <View style={[styles.colMain, isTwoCol && styles.colLeftWide]}>
            {/* Welcome & 6-Week Milestone Card */}
            <View style={styles.card}>
              <View style={styles.welcomeHeader}>
                <View style={styles.welcomeTextWrap}>
                  <View style={styles.weekBadge}>
                    <Text style={styles.weekBadgeText}>
                      {t('home.weekBadge', { week: weekNumber })}
                    </Text>
                  </View>
                  <Text style={styles.greeting}>
                    {t('home.greeting', { name: activePatient.firstName })}
                  </Text>
                  <Text style={styles.clinicSub}>
                    {t('home.clinicSub', { clinic: activePatient.clinicName })}
                  </Text>
                </View>
                <PCMaternalLogo size={56} />
              </View>

              <View style={styles.milestoneStrip}>
                <View style={styles.milestoneTile}>
                  <Text style={styles.milestoneLabel}>{t('home.milestone.day3')}</Text>
                  <Text style={styles.milestoneValue}>{t('home.milestone.completed')}</Text>
                </View>
                <View style={[styles.milestoneTile, styles.milestoneActive]}>
                  <Text style={[styles.milestoneLabel, { color: COLORS.primary }]}>
                    {t('home.milestone.day14')}
                  </Text>
                  <Text style={[styles.milestoneValue, { fontWeight: '700' }]}>
                    {activePatient.pingActive
                      ? t('home.milestone.readyNow')
                      : t('home.milestone.submitted')}
                  </Text>
                </View>
                <View style={styles.milestoneTileMuted}>
                  <Text style={styles.milestoneLabel}>{t('home.milestone.week5')}</Text>
                  <Text style={styles.milestoneValueMuted}>
                    {t('home.milestone.upcoming')}
                  </Text>
                </View>
              </View>
            </View>

            {/* Scheduled Check-In Banner */}
            {activePatient.pingActive && (
              <View style={styles.pingBanner}>
                <View style={styles.pingLeft}>
                  <View style={styles.pingDot} />
                  <View style={styles.flexOne}>
                    <Text style={styles.pingEyebrow}>{t('home.pingEyebrow')}</Text>
                    <Text style={styles.pingMsg}>{activePatient.pingMessage}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.pingBtn}
                  onPress={() => navigation.navigate('FullCheckIn')}
                  activeOpacity={0.85}
                >
                  <Text style={styles.pingBtnText}>{t('home.startCheckIn')}</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Clinician-Assigned Questionnaires (e.g., EPDS or Custom Forms) */}
            {pendingAssignments.map((assign) => {
              const assignedForm = localizeQuestionnaire(
                getQuestionnaireById(assign.questionnaireId),
                language
              );
              return (
                <View key={assign.id} style={styles.pingBanner}>
                  <View style={styles.pingLeft}>
                    <View style={styles.pingDot} />
                    <View style={styles.flexOne}>
                      <Text style={styles.pingEyebrow}>
                        {t('home.assignedEyebrow', {
                          author: assign.assignedBy.toUpperCase(),
                        })}
                      </Text>
                      <Text style={styles.pingMsg}>{assignedForm.title}</Text>
                      {Boolean(assign.note) && (
                        <Text style={styles.clinicSub}>{assign.note}</Text>
                      )}
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.pingBtn}
                    onPress={() =>
                      navigation.navigate('FullCheckIn', {
                        questionnaireId: assignedForm.id,
                        assignmentId: assign.id,
                      })
                    }
                    activeOpacity={0.85}
                  >
                    <Text style={styles.pingBtnText}>{t('home.startForm')}</Text>
                  </TouchableOpacity>
                </View>
              );
            })}

            {/* Share a New Concern Anytime Composer */}
            <View style={styles.card}>
              <View style={styles.composerTopRow}>
                <Text style={styles.composerLabel}>{t('home.composerLabel')}</Text>
                <TouchableOpacity onPress={() => navigation.navigate('FullCheckIn')}>
                  <Text style={styles.fullFormLink}>{t('home.openFullForm')}</Text>
                </TouchableOpacity>
              </View>

              <AfterHoursBanner
                onOpenEmergencyOptions={() => setShowEmergencyModal(true)}
              />

              {selectedTags.length > 0 && (
                <View style={styles.selectedChipsRow}>
                  {selectedTags.map((tag) => (
                    <View key={tag} style={styles.selectedChip}>
                      <Text style={styles.selectedChipText}>{tag}</Text>
                      <TouchableOpacity onPress={() => toggleConcernTag(tag, false)}>
                        <Text style={styles.chipRemove}>×</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              <TextInput
                value={quickConcernText}
                onChangeText={setQuickConcernText}
                multiline
                numberOfLines={3}
                placeholder={t('home.composerPlaceholder')}
                placeholderTextColor={COLORS.textPlaceholder}
                style={styles.composerInput}
                textAlignVertical="top"
              />

              <View style={styles.tagSection}>
                <Text style={styles.tagPrompt}>{t('home.tagPrompt')}</Text>
                <View style={styles.tagList}>
                  {localizedQuestionnaire.sections.map((sec) => {
                    const isUrgentPill = sec.id === 'urgent_safety';
                    const isSelected = selectedTags.includes(sec.tagLabel);
                    return (
                      <TouchableOpacity
                        key={sec.id}
                        onPress={() => toggleConcernTag(sec.tagLabel, isUrgentPill)}
                        style={[
                          styles.tagPill,
                          isUrgentPill
                            ? styles.tagPillUrgent
                            : isSelected
                            ? styles.tagPillSelected
                            : null,
                        ]}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.tagPillText,
                            isUrgentPill
                              ? styles.tagPillUrgentText
                              : isSelected
                              ? styles.tagPillSelectedText
                              : null,
                          ]}
                        >
                          {isUrgentPill
                            ? sec.tagLabel
                            : `${isSelected ? '✓ ' : '+ '}${sec.tagLabel}`}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.composerFooter}>
                <TouchableOpacity
                  onPress={() => setQuickCallRequested((prev) => !prev)}
                  style={[
                    styles.callToggleBtn,
                    quickCallRequested && styles.callToggleBtnActive,
                  ]}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.callToggleText,
                      quickCallRequested && styles.callToggleTextActive,
                    ]}
                  >
                    {quickCallRequested
                      ? t('home.callRequestedChip')
                      : t('home.requestCallChip')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.sendBtn}
                  onPress={handleQuickConcernSubmit}
                  activeOpacity={0.85}
                >
                  <Text style={styles.sendBtnText}>{t('home.sendConcern')}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Safety Footer Note */}
            <View style={styles.safetyCard}>
              <Text style={styles.safetyText}>
                <Text style={styles.boldPrimary}>{t('home.safetyBold')}</Text>
                {t('home.safetyMid')}
                <Text style={styles.boldPrimary}>911</Text>
                {t('home.safetyEnd')}
              </Text>
              <TouchableOpacity
                onPress={() => void Linking.openURL('https://health811.ontario.ca/')}
              >
                <Text style={styles.health811Link}>{t('home.health811Link')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* RIGHT / SIDEBAR COLUMN */}
          <View style={[styles.colSide, isTwoCol && styles.colRightNarrow]}>
            {/* Care Team Card */}
            <View style={styles.careTeamCard}>
              <View style={styles.careTeamLeft}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>SJ</Text>
                </View>
                <View style={styles.flexOne}>
                  <Text style={styles.nurseName}>{DEFAULT_NURSE_NAME}</Text>
                  <Text style={styles.nurseMeta}>
                    {t('home.nurseRole', { clinic: activePatient.clinicName })}
                  </Text>
                </View>
              </View>
              <View style={styles.connectedBadge}>
                <Text style={styles.connectedBadgeText}>{t('home.connected')}</Text>
              </View>
            </View>

            {/* Previous Visits & Updates Dropdown (Collapsed by Default) */}
            <View style={styles.accordionCard}>
              <TouchableOpacity
                onPress={() => setVisitsOpen((prev) => !prev)}
                style={styles.dropdownHeader}
                activeOpacity={0.75}
              >
                <Text style={styles.sectionTitle}>{t('home.previousVisits')}</Text>
                <View style={styles.dropdownHeaderRight}>
                  <Text style={styles.sectionCount}>
                    {t('home.totalCount', { count: patientResponses.length })}
                  </Text>
                  <Text style={styles.chevron}>{visitsOpen ? '▲' : '▼'}</Text>
                </View>
              </TouchableOpacity>

              {visitsOpen && (
                <View style={styles.dropdownBodyBorder}>
                  {patientResponses.map((resp, idx) => {
                    const isExpanded = expandedVisitId === resp.id;
                    const statusStyle =
                      resp.status === 'awaiting-review'
                        ? styles.statusAmber
                        : resp.status === 'call-requested'
                        ? styles.statusSlate
                        : styles.statusEmerald;
                    const statusTextStyle =
                      resp.status === 'awaiting-review'
                        ? styles.statusAmberText
                        : resp.status === 'call-requested'
                        ? styles.statusSlateText
                        : styles.statusEmeraldText;
                    const statusLabel =
                      resp.status === 'awaiting-review'
                        ? t('common.awaitingReview')
                        : resp.status === 'call-requested'
                        ? t('common.callScheduled')
                        : t('common.reviewed');

                    return (
                      <View
                        key={resp.id}
                        style={idx > 0 ? styles.accordionRowBorder : undefined}
                      >
                        <TouchableOpacity
                          onPress={() =>
                            setExpandedVisitId((prev) => (prev === resp.id ? null : resp.id))
                          }
                          style={styles.accordionTrigger}
                          activeOpacity={0.75}
                        >
                          <View style={styles.flexOne}>
                            <View style={styles.visitTitleRow}>
                              <Text style={styles.visitTitle}>{resp.checkpointLabel}</Text>
                              <Text style={styles.visitDate}>
                                {new Date(resp.authored).toLocaleDateString(
                                  language === 'fr' ? 'fr-CA' : 'en-CA',
                                  {
                                    month: 'short',
                                    day: 'numeric',
                                  }
                                )}
                              </Text>
                            </View>
                            <Text style={styles.visitPreview} numberOfLines={1}>
                              "{resp.verbatimComment}"
                            </Text>
                          </View>

                          <View style={styles.visitRight}>
                            <View style={[styles.statusBadge, statusStyle]}>
                              <Text style={[styles.statusBadgeText, statusTextStyle]}>
                                {statusLabel}
                              </Text>
                            </View>
                            <Text style={styles.chevron}>{isExpanded ? '▲' : '▼'}</Text>
                          </View>
                        </TouchableOpacity>

                        {isExpanded && (
                          <View style={styles.accordionBody}>
                            <View style={styles.verbatimBox}>
                              <Text style={styles.verbatimText}>
                                <Text style={styles.boldPrimary}>
                                  {t('home.whatYouShared')}
                                </Text>
                                "{resp.verbatimComment}"
                              </Text>
                            </View>

                            {resp.clinicianActions.length === 0 ? (
                              <View style={styles.awaitingBox}>
                                <Text style={styles.awaitingText}>
                                  {t('home.awaitingNote')}
                                </Text>
                              </View>
                            ) : (
                              resp.clinicianActions.map((act) => (
                                <View key={act.id} style={styles.nurseNoteBox}>
                                  <View style={styles.nurseNoteHeader}>
                                    <Text style={styles.nurseNoteAuthor}>
                                      {t('home.nurseNoteHeader', { author: act.author })}
                                    </Text>
                                    {act.callRequestedByClinician && (
                                      <View style={styles.callBadge}>
                                        <Text style={styles.callBadgeText}>
                                          {t('common.callRequested')}
                                        </Text>
                                      </View>
                                    )}
                                  </View>
                                  <Text style={styles.nurseNoteMsg}>{act.nurseMessage}</Text>

                                  {act.assignedResourceIds.length > 0 && (
                                    <View style={styles.guideLinksWrap}>
                                      <Text style={styles.guideLinksTitle}>
                                        {t('home.recommendedReading')}
                                      </Text>
                                      {act.assignedResourceIds.map((rid) => {
                                        const rObj = resources.find((item) => item.id === rid);
                                        if (!rObj) return null;
                                        return (
                                          <TouchableOpacity
                                            key={rid}
                                            onPress={() => void Linking.openURL(rObj.url)}
                                            style={styles.guideLinkBtn}
                                          >
                                            <Text style={styles.guideLinkBtnText}>
                                              {rObj.title}
                                            </Text>
                                            <Text style={styles.guideLinkArrow}>↗</Text>
                                          </TouchableOpacity>
                                        );
                                      })}
                                    </View>
                                  )}
                                </View>
                              ))
                            )}
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )}
            </View>

            {/* Your Assigned Guides Dropdown (Collapsed by Default) */}
            {assignedResources.length > 0 && (
              <View style={styles.accordionCard}>
                <TouchableOpacity
                  onPress={() => setGuidesOpen((prev) => !prev)}
                  style={styles.dropdownHeader}
                  activeOpacity={0.75}
                >
                  <Text style={styles.sectionTitle}>{t('home.assignedGuides')}</Text>
                  <View style={styles.dropdownHeaderRight}>
                    <Text style={styles.sectionCount}>
                      {t('home.fromYourNurse')} ({assignedResources.length})
                    </Text>
                    <Text style={styles.chevron}>{guidesOpen ? '▲' : '▼'}</Text>
                  </View>
                </TouchableOpacity>

                {guidesOpen && (
                  <View style={styles.guidesDropdownBody}>
                    {assignedResources.map((res) => (
                      <TouchableOpacity
                        key={res.id}
                        onPress={() => void Linking.openURL(res.url)}
                        style={styles.guideCardItem}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.guideCategory}>
                          {localizeResourceCategory(res.category, language)}
                        </Text>
                        <View style={styles.guideTitleRow}>
                          <Text style={styles.guideTitle}>{res.title}</Text>
                          <Text style={styles.guideArrow}>↗</Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      <PortalFooter />

      <ImmediateCareModal
        visible={showEmergencyModal}
        onClose={() => setShowEmergencyModal(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surfaceBg },
  flexOne: { flex: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dayBadge: {
    backgroundColor: COLORS.badgeBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.badge,
  },
  dayBadgeText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  signOutText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  scrollContent: {
    paddingHorizontal: 18,
    paddingVertical: 24,
    alignItems: 'center',
  },
  gridContainer: {
    width: '100%',
    maxWidth: 1140,
    gap: 24,
  },
  gridTwoCol: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  colMain: { gap: 18 },
  colLeftWide: { flex: 7 },
  colSide: { gap: 18 },
  colRightNarrow: { flex: 5 },
  card: {
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    padding: 22,
    gap: 14,
    ...SHADOWS.card,
  },
  welcomeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  welcomeTextWrap: { flex: 1 },
  weekBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.badgeBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.badge,
    marginBottom: 10,
  },
  weekBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: COLORS.primary,
  },
  greeting: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: -0.4,
  },
  clinicSub: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 4,
    lineHeight: 19,
  },
  milestoneStrip: {
    flexDirection: 'row',
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.chromeBorder,
    paddingTop: 14,
  },
  milestoneTile: {
    flex: 1,
    backgroundColor: COLORS.chromeBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  milestoneActive: {
    backgroundColor: COLORS.badgeBg,
    borderColor: 'rgba(23, 34, 77, 0.25)',
  },
  milestoneTileMuted: {
    flex: 1,
    backgroundColor: 'rgba(246, 248, 254, 0.6)',
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  milestoneLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: COLORS.textMuted,
  },
  milestoneValue: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 2,
  },
  milestoneValueMuted: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  pingBanner: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: 'rgba(23, 34, 77, 0.3)',
    borderRadius: RADII.listItem,
    padding: 18,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    ...SHADOWS.card,
  },
  pingLeft: {
    flex: 1,
    minWidth: 210,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  pingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    marginTop: 5,
  },
  pingEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: COLORS.primary,
  },
  pingMsg: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 2,
  },
  pingBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.input,
  },
  pingBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  composerTopRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  composerLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: COLORS.textMuted,
  },
  fullFormLink: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  selectedChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.badgeBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.badge,
  },
  selectedChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  chipRemove: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  composerInput: {
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 10,
    padding: 13,
    minHeight: 86,
    fontSize: 13,
    color: COLORS.primary,
    backgroundColor: 'rgba(246, 248, 254, 0.5)',
  },
  tagSection: { gap: 8 },
  tagPrompt: { fontSize: 11, fontWeight: '500', color: COLORS.textMuted },
  tagList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.input,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.chromeBg,
  },
  tagPillSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tagPillUrgent: {
    backgroundColor: COLORS.amberBg,
    borderColor: COLORS.amberBorder,
  },
  tagPillText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.primary,
  },
  tagPillSelectedText: {
    color: '#ffffff',
  },
  tagPillUrgentText: {
    color: COLORS.amberText,
    fontWeight: '600',
  },
  composerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.chromeBorder,
    paddingTop: 12,
    gap: 10,
  },
  callToggleBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.input,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.cardBg,
  },
  callToggleBtnActive: {
    backgroundColor: COLORS.badgeBg,
    borderColor: COLORS.primary,
  },
  callToggleText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  callToggleTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  sendBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: RADII.input,
  },
  sendBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  safetyCard: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: 14,
    padding: 15,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  safetyText: {
    fontSize: 12,
    color: COLORS.textMuted,
    flex: 1,
    minWidth: 220,
  },
  boldPrimary: { fontWeight: '700', color: COLORS.primary },
  health811Link: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  careTeamCard: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: RADII.listItem,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    ...SHADOWS.card,
  },
  careTeamLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#ffffff', fontWeight: '700', fontSize: 12 },
  nurseName: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  nurseMeta: { fontSize: 11, color: COLORS.textMuted, marginTop: 2 },
  connectedBadge: {
    backgroundColor: COLORS.badgeBg,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.badge,
  },
  connectedBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: COLORS.primary,
  },
  accordionSection: { gap: 10 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  sectionCount: { fontSize: 12, color: COLORS.textMuted },
  accordionCard: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: RADII.listItem,
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  dropdownHeader: {
    paddingHorizontal: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  dropdownHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dropdownBodyBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.chromeBorder,
  },
  guidesDropdownBody: {
    borderTopWidth: 1,
    borderTopColor: COLORS.chromeBorder,
    padding: 14,
    gap: 8,
  },
  accordionRowBorder: {
    borderTopWidth: 1,
    borderTopColor: COLORS.chromeBorder,
  },
  accordionTrigger: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  visitTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  visitTitle: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  visitDate: { fontSize: 12, color: COLORS.textMuted },
  visitPreview: { fontSize: 12, color: COLORS.textMuted, marginTop: 3 },
  visitRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.badge,
    borderWidth: 1,
  },
  statusAmber: { backgroundColor: COLORS.amberBg, borderColor: COLORS.amberBorder },
  statusAmberText: { color: COLORS.amberText },
  statusSlate: { backgroundColor: COLORS.badgeBg, borderColor: COLORS.inputBorder },
  statusSlateText: { color: COLORS.primary },
  statusEmerald: { backgroundColor: COLORS.emeraldBg, borderColor: COLORS.emeraldBorder },
  statusEmeraldText: { color: COLORS.emeraldText },
  statusBadgeText: { fontSize: 11, fontWeight: '600' },
  chevron: { fontSize: 10, color: COLORS.textMuted },
  accordionBody: {
    backgroundColor: COLORS.chromeBg,
    borderTopWidth: 1,
    borderTopColor: COLORS.chromeBorder,
    padding: 16,
    gap: 10,
  },
  verbatimBox: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: 10,
    padding: 12,
  },
  verbatimText: { fontSize: 12, color: COLORS.primary, lineHeight: 18 },
  awaitingBox: {
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    borderRadius: 10,
    padding: 12,
  },
  awaitingText: { fontSize: 12, color: COLORS.amberText },
  nurseNoteBox: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADII.panel,
    padding: 13,
    gap: 8,
  },
  nurseNoteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  nurseNoteAuthor: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  callBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.badge,
  },
  callBadgeText: { color: '#ffffff', fontSize: 10, fontWeight: '700' },
  nurseNoteMsg: { fontSize: 12, color: COLORS.textMuted, lineHeight: 18 },
  guideLinksWrap: { gap: 6, paddingTop: 4 },
  guideLinksTitle: { fontSize: 11, fontWeight: '600', color: COLORS.primary },
  guideLinkBtn: {
    backgroundColor: COLORS.chromeBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADII.input,
    paddingHorizontal: 11,
    paddingVertical: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  guideLinkBtnText: { fontSize: 11, fontWeight: '600', color: COLORS.primary, flex: 1 },
  guideLinkArrow: { fontSize: 12, fontWeight: '700', color: COLORS.primary, marginLeft: 8 },
  guidesCard: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: RADII.listItem,
    padding: 18,
    gap: 12,
    ...SHADOWS.card,
  },
  guidesList: { gap: 8 },
  guideCardItem: {
    backgroundColor: COLORS.chromeBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: 10,
    padding: 12,
  },
  guideCategory: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: COLORS.textMuted,
  },
  guideTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  guideTitle: { fontSize: 12, fontWeight: '600', color: COLORS.primary, flex: 1 },
  guideArrow: { fontSize: 12, fontWeight: '700', color: COLORS.primary, marginLeft: 8 },
});
