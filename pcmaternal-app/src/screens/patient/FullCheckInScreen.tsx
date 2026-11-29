import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Slider from '@react-native-community/slider';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AfterHoursBanner } from '../../components/AfterHoursBanner';
import { ImmediateCareModal } from '../../components/ImmediateCareModal';
import { PCMaternalLogo } from '../../components/PCMaternalLogo';
import {
  DemoSwitcherBar,
  PortalFooter,
  PortalHeader,
} from '../../components/PortalChrome';
import { useAppState } from '../../context/AppStateContext';
import { localizeQuestionnaire } from '../../i18n/translations';
import {
  evaluateQuestionnaireUrgentFlags,
  getInitialAnswersForQuestionnaire,
  isQuestionVisible,
  pruneHiddenAnswers,
} from '../../services/questionnaireParser';
import type { RootStackParamList } from '../../navigation/types';
import { COLORS, RADII, SHADOWS } from '../../theme/tokens';
import type { AnswerMap, AnswerValue, QuestionItem } from '../../types/models';

type Props = NativeStackScreenProps<RootStackParamList, 'FullCheckIn'>;

export const FullCheckInScreen: React.FC<Props> = ({ navigation, route }) => {
  const {
    activePatient,
    questionnaire,
    getQuestionnaireById,
    submitCheckIn,
    setAuthPortal,
    showToast,
    language,
    t,
  } = useAppState();

  const rawForm = route.params?.questionnaireId
    ? getQuestionnaireById(route.params.questionnaireId)
    : questionnaire;
  const activeForm = useMemo(
    () => localizeQuestionnaire(rawForm, language),
    [rawForm, language]
  );
  const assignmentId = route.params?.assignmentId;

  const [answers, setAnswers] = useState<AnswerMap>(() =>
    getInitialAnswersForQuestionnaire(activeForm)
  );
  const [comment, setComment] = useState('');
  const [callRequested, setCallRequested] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);

  useEffect(() => {
    setAnswers(getInitialAnswersForQuestionnaire(activeForm));
  }, [activeForm.id]);

  const updateAnswer = (questionId: string, nextValue: AnswerValue) => {
    setAnswers((prev) =>
      pruneHiddenAnswers(activeForm, { ...prev, [questionId]: nextValue })
    );
  };

  const toggleMultiChoice = (questionId: string, optionValue: string) => {
    setAnswers((prev) => {
      const current = Array.isArray(prev[questionId])
        ? (prev[questionId] as string[])
        : [];
      const next = current.includes(optionValue)
        ? current.filter((v) => v !== optionValue)
        : [...current, optionValue];
      return pruneHiddenAnswers(activeForm, { ...prev, [questionId]: next });
    });
  };

  const urgentEval = useMemo(
    () => evaluateQuestionnaireUrgentFlags(answers, activeForm),
    [answers, activeForm]
  );
  const hasUrgentRedFlag = urgentEval.hasUrgent;

  const handleSubmit = async () => {
    if (hasUrgentRedFlag) {
      setShowEmergencyModal(true);
      return;
    }

    const visibleAnswers = pruneHiddenAnswers(activeForm, answers);
    const autoTags: string[] = [];

    if (activeForm.isDefault) {
      if (
        Number(visibleAnswers.painScore ?? 0) >= 4 ||
        visibleAnswers.stitchesPain ||
        visibleAnswers.stitchesSwollen ||
        visibleAnswers.stitchesHot ||
        visibleAnswers.stitchesRedness ||
        visibleAnswers.stitchesPus ||
        visibleAnswers.stitchesSmell ||
        visibleAnswers.abnormalDischargePus ||
        visibleAnswers.foulSmell ||
        visibleAnswers.bleedingIncrease ||
        visibleAnswers.feverChills
      ) {
        autoTags.push('Physical & Pain');
      }
      if (
        visibleAnswers.breastPain ||
        visibleAnswers.breastRedWarm ||
        visibleAnswers.breastHardLump ||
        visibleAnswers.breastFluLike ||
        visibleAnswers.nippleCracked ||
        visibleAnswers.breastPusDischarge
      ) {
        autoTags.push('Breastfeeding & Mastitis');
      }
      if (visibleAnswers.persistentHeadache || visibleAnswers.upperAbdominalPain) {
        autoTags.push('Headache / BP');
      }
      if (
        (visibleAnswers.sleepPattern &&
          visibleAnswers.sleepPattern !== 'resting_when_baby_sleeps') ||
        (visibleAnswers.eatingPattern &&
          visibleAnswers.eatingPattern !== 'regular_meals') ||
        (visibleAnswers.drinkingPattern &&
          visibleAnswers.drinkingPattern !== 'plenty_of_fluids')
      ) {
        autoTags.push('Sleep & Nutrition');
      }
      if (
        Number(visibleAnswers.moodScore ?? 5) <= 3 ||
        (visibleAnswers.moodPattern &&
          visibleAnswers.moodPattern !== 'steady_supported')
      ) {
        autoTags.push('Mood & Safety');
      }
    } else {
      autoTags.push(activeForm.title);
    }

    await submitCheckIn({
      submissionType: 'Scheduled Check-In',
      checkpointLabel: activeForm.isDefault
        ? `Day ${activePatient.postpartumDay} Check-In`
        : `Day ${activePatient.postpartumDay} • ${activeForm.title}`,
      selectedTags: autoTags,
      answers: visibleAnswers,
      verbatimComment:
        comment.trim() || `Completed ${activeForm.title}.`,
      patientCallRequested: callRequested,
      questionnaireId: activeForm.id,
      assignmentId,
    });

    showToast(t('checkin.toast.submitted', { title: activeForm.title }));
    navigation.navigate('PatientHome');
  };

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
            navigation.navigate('PatientHome');
          }
        }}
      />

      <PortalHeader
        portalLabel={t('chrome.patientPortal')}
        rightSlot={
          <TouchableOpacity
            onPress={() => navigation.navigate('PatientHome')}
            style={styles.backBtn}
          >
            <Text style={styles.backBtnText}>{t('chrome.backToHome')}</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <View style={styles.topHeader}>
            <View style={styles.flexOne}>
              <View style={styles.dayBadge}>
                <Text style={styles.dayBadgeText}>
                  {activeForm.isDefault
                    ? t('checkin.badge.default', { day: activePatient.postpartumDay })
                    : t('checkin.badge.assigned', { day: activePatient.postpartumDay })}
                </Text>
              </View>
              <Text style={styles.title}>{activeForm.title}</Text>
              <Text style={styles.clinicName}>
                {activePatient.clinicName}
                {activeForm.description ? ` • ${activeForm.description}` : ''}
              </Text>
            </View>
            <PCMaternalLogo size={50} />
          </View>

          <AfterHoursBanner
            onOpenEmergencyOptions={() => setShowEmergencyModal(true)}
          />

          {activeForm.sections.map((sec) => {
            const visibleQuestions = sec.questions.filter((q) =>
              isQuestionVisible(q, answers)
            );
            if (visibleQuestions.length === 0) return null;

            return (
              <View key={sec.id} style={styles.sectionCard}>
                <Text style={styles.sectionTitle}>{sec.title}</Text>
                <View style={styles.questionsList}>
                  {visibleQuestions.map((q: QuestionItem) => {
                    const val = answers[q.id];
                    const isFollowUp = Boolean(q.enableWhen && q.enableWhen.length > 0);
                    const isUrgentSelected = urgentEval.triggeredQuestionIds.includes(q.id);
                    const isMentalHealthUrgent =
                      isUrgentSelected && q.urgentCategory === 'mental_health';

                    return (
                      <View
                        key={q.id}
                        style={[
                          styles.questionBox,
                          isFollowUp && styles.questionBoxFollowUp,
                          isUrgentSelected && styles.questionBoxUrgent,
                        ]}
                      >
                        <View style={styles.questionRow}>
                          <Text style={styles.questionLabel}>{q.label}</Text>
                          {q.type === 'boolean' && (
                            <View style={styles.boolGroup}>
                              <TouchableOpacity
                                onPress={() => updateAnswer(q.id, false)}
                                style={[
                                  styles.boolBtn,
                                  val === false && styles.boolBtnNoActive,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.boolBtnText,
                                    val === false && styles.boolBtnTextActive,
                                  ]}
                                >
                                  {t('common.no')}
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => updateAnswer(q.id, true)}
                                style={[
                                  styles.boolBtn,
                                  val === true && styles.boolBtnYesActive,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.boolBtnText,
                                    val === true && styles.boolBtnTextActive,
                                  ]}
                                >
                                  {t('common.yes')}
                                </Text>
                              </TouchableOpacity>
                            </View>
                          )}
                        </View>

                        {Boolean(q.helperText) && !isUrgentSelected && (
                          <Text style={styles.helperText}>{q.helperText}</Text>
                        )}

                        {isUrgentSelected && (
                          <View style={styles.urgentInlineNote}>
                            <Text style={styles.urgentInlineText}>
                              {isMentalHealthUrgent ? (
                                <>
                                  {t('checkin.urgentMentalPrefix')}
                                  <Text style={styles.bold}>911</Text>
                                  {t('checkin.urgentMentalMid1')}
                                  <Text style={styles.bold}>9-8-8</Text>
                                  {t('checkin.urgentMentalMid2')}
                                  <Text style={styles.bold}>811</Text>
                                  {t('checkin.urgentMentalEnd')}
                                </>
                              ) : (
                                <>
                                  {t('checkin.urgentPhysPrefix')}
                                  <Text style={styles.bold}>911</Text>
                                  {t('checkin.urgentPhysEnd')}
                                </>
                              )}
                            </Text>
                          </View>
                        )}

                        {q.type === 'scale' && (
                          <View style={styles.sliderRow}>
                            <Slider
                              style={styles.slider}
                              minimumValue={q.min ?? 0}
                              maximumValue={q.max ?? 10}
                              step={1}
                              value={Number(val ?? q.min ?? 0)}
                              onValueChange={(next) =>
                                updateAnswer(q.id, Math.round(next))
                              }
                              minimumTrackTintColor={COLORS.primary}
                              maximumTrackTintColor={COLORS.inputBorder}
                              thumbTintColor={COLORS.primary}
                            />
                            <Text style={styles.sliderVal}>
                              {Number(val ?? q.min ?? 0)}/{q.max ?? 10}
                            </Text>
                          </View>
                        )}

                        {q.type === 'choice' && q.options && (
                          <View style={styles.choiceGroup}>
                            {q.options.map((opt) => {
                              const selected = val === opt.value;
                              return (
                                <TouchableOpacity
                                  key={opt.value}
                                  onPress={() => updateAnswer(q.id, opt.value)}
                                  style={[
                                    styles.choiceChip,
                                    selected && styles.choiceChipActive,
                                    selected && opt.urgent && styles.choiceChipUrgent,
                                  ]}
                                  activeOpacity={0.8}
                                >
                                  <Text
                                    style={[
                                      styles.choiceChipText,
                                      selected && styles.choiceChipTextActive,
                                    ]}
                                  >
                                    {opt.label}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        )}

                        {q.type === 'multi_select' && q.options && (
                          <View style={styles.choiceGroup}>
                            {q.options.map((opt) => {
                              const selectedList = Array.isArray(val) ? val : [];
                              const selected = selectedList.includes(opt.value);
                              return (
                                <TouchableOpacity
                                  key={opt.value}
                                  onPress={() => toggleMultiChoice(q.id, opt.value)}
                                  style={[
                                    styles.choiceChip,
                                    selected && styles.choiceChipActive,
                                  ]}
                                  activeOpacity={0.8}
                                >
                                  <Text
                                    style={[
                                      styles.choiceChipText,
                                      selected && styles.choiceChipTextActive,
                                    ]}
                                  >
                                    {selected ? '✓ ' : '+ '}
                                    {opt.label}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })}

          {/* Free-text Verbatim Comment */}
          <View style={styles.sectionCard}>
            <Text style={styles.commentPrompt}>{t('checkin.commentPrompt')}</Text>
            <TextInput
              value={comment}
              onChangeText={setComment}
              multiline
              numberOfLines={3}
              placeholder={t('checkin.commentPlaceholder')}
              placeholderTextColor={COLORS.textPlaceholder}
              style={styles.commentInput}
              textAlignVertical="top"
            />
            <TouchableOpacity
              onPress={() => setCallRequested((prev) => !prev)}
              style={styles.callCheckRow}
              activeOpacity={0.8}
            >
              <View style={[styles.checkbox, callRequested && styles.checkboxChecked]}>
                {callRequested && <Text style={styles.checkboxMark}>✓</Text>}
              </View>
              <Text style={styles.callCheckText}>{t('checkin.callCheckText')}</Text>
            </TouchableOpacity>
          </View>

          {hasUrgentRedFlag && (
            <View style={styles.careNoteBanner}>
              <Text style={styles.careNoteText}>
                <Text style={styles.bold}>{t('checkin.careNoteBold')}</Text>
                {t('checkin.careNoteText')}
              </Text>
              <TouchableOpacity
                onPress={() => setShowEmergencyModal(true)}
                style={styles.careOptionsBtn}
              >
                <Text style={styles.careOptionsBtnText}>
                  {t('checkin.seeCareOptions')}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.footerActions}>
            <TouchableOpacity
              onPress={() => navigation.navigate('PatientHome')}
              style={styles.cancelBtn}
            >
              <Text style={styles.cancelBtnText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSubmit}
              style={styles.submitBtn}
              activeOpacity={0.85}
            >
              <Text style={styles.submitBtnText}>
                {hasUrgentRedFlag
                  ? t('checkin.submitUrgent')
                  : t('checkin.submitNormal')}
              </Text>
            </TouchableOpacity>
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
  backBtn: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADII.input,
  },
  backBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  scrollContent: {
    paddingHorizontal: 18,
    paddingVertical: 26,
    alignItems: 'center',
  },
  container: { width: '100%', maxWidth: 760, gap: 18 },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  dayBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.badgeBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.badge,
    marginBottom: 8,
  },
  dayBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: COLORS.primary,
  },
  title: { fontSize: 24, fontWeight: '700', color: COLORS.primary },
  clinicName: { fontSize: 12, color: COLORS.textMuted, marginTop: 3 },
  sectionCard: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: RADII.card,
    padding: 20,
    gap: 12,
    ...SHADOWS.card,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.chromeBorder,
    paddingBottom: 10,
  },
  questionsList: { gap: 10 },
  questionBox: {
    backgroundColor: COLORS.chromeBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: RADII.panel,
    padding: 14,
  },
  questionBoxFollowUp: {
    marginLeft: 18,
    backgroundColor: '#ffffff',
    borderLeftWidth: 3,
    borderLeftColor: COLORS.secondary,
  },
  questionBoxUrgent: {
    backgroundColor: COLORS.amberBg,
    borderColor: COLORS.amberBorder,
  },
  helperText: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 6,
    lineHeight: 16,
  },
  choiceGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  choiceChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.input,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.cardBg,
  },
  choiceChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  choiceChipUrgent: {
    backgroundColor: COLORS.amberButton,
    borderColor: COLORS.amberButton,
  },
  choiceChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.primary,
  },
  choiceChipTextActive: {
    color: '#ffffff',
    fontWeight: '600',
  },
  questionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  questionLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.primary,
    flex: 1,
    minWidth: 200,
  },
  boolGroup: { flexDirection: 'row', gap: 8 },
  boolBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: RADII.input,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.cardBg,
  },
  boolBtnNoActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  boolBtnYesActive: {
    backgroundColor: COLORS.amberButton,
    borderColor: COLORS.amberButton,
  },
  boolBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  boolBtnTextActive: { color: '#ffffff' },
  urgentInlineNote: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.amberBorder,
  },
  urgentInlineText: { fontSize: 12, color: COLORS.primary, lineHeight: 18 },
  bold: { fontWeight: '700', color: COLORS.primary },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 8,
  },
  slider: { flex: 1, height: 34 },
  sliderVal: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
    width: 44,
    textAlign: 'right',
  },
  commentPrompt: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  commentInput: {
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 10,
    padding: 13,
    minHeight: 84,
    fontSize: 13,
    color: COLORS.primary,
    backgroundColor: '#ffffff',
  },
  callCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 2,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: COLORS.primary },
  checkboxMark: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  callCheckText: { fontSize: 13, color: COLORS.textMuted, flex: 1 },
  careNoteBanner: {
    backgroundColor: COLORS.badgeBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: 14,
    padding: 15,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  careNoteText: { fontSize: 12, color: COLORS.primary, flex: 1, minWidth: 220, lineHeight: 18 },
  careOptionsBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.input,
  },
  careOptionsBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
  footerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 20,
  },
  cancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: RADII.input,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.cardBg,
  },
  cancelBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  submitBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: RADII.input,
  },
  submitBtnText: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
});
