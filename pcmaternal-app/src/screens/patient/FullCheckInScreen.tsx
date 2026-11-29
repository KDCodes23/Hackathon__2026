import React, { useMemo, useState } from 'react';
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
import { ImmediateCareModal } from '../../components/ImmediateCareModal';
import { PCMaternalLogo } from '../../components/PCMaternalLogo';
import {
  DemoSwitcherBar,
  PortalFooter,
  PortalHeader,
} from '../../components/PortalChrome';
import { useAppState } from '../../context/AppStateContext';
import { checkAnswersHaveUrgentFlag } from '../../native/NativePCMaternalCore';
import type { RootStackParamList } from '../../navigation/types';
import { COLORS, RADII, SHADOWS } from '../../theme/tokens';
import type { AnswerMap } from '../../types/models';

type Props = NativeStackScreenProps<RootStackParamList, 'FullCheckIn'>;

export const FullCheckInScreen: React.FC<Props> = ({ navigation }) => {
  const {
    activePatient,
    questionnaire,
    submitCheckIn,
    setAuthPortal,
    showToast,
  } = useAppState();

  const [answers, setAnswers] = useState<AnswerMap>({
    painScore: 6,
    incisionConcern: false,
    bleedingIncrease: false,
    persistentHeadache: true,
    visionChanges: false,
    chestPainBreathing: false,
    heavyBleedingPad: false,
    moodScore: 2,
    feedingConcern: false,
  });
  const [comment, setComment] = useState(
    'The pain has been getting worse over the last two days, especially when I stand up, and I have had a mild headache since yesterday.'
  );
  const [callRequested, setCallRequested] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);

  const hasUrgentRedFlag = useMemo(
    () => checkAnswersHaveUrgentFlag(answers, questionnaire),
    [answers, questionnaire]
  );

  const handleSubmit = async () => {
    if (hasUrgentRedFlag) {
      setShowEmergencyModal(true);
      return;
    }

    const autoTags: string[] = [];
    if (
      Number(answers.painScore ?? 0) >= 4 ||
      answers.incisionConcern ||
      answers.bleedingIncrease
    ) {
      autoTags.push('Physical & Pain');
    }
    if (answers.persistentHeadache) autoTags.push('Headache / BP');
    if (Number(answers.moodScore ?? 5) <= 3) autoTags.push('Mood & Rest');
    if (answers.feedingConcern) autoTags.push('Feeding');

    await submitCheckIn({
      submissionType: 'Scheduled Check-In',
      checkpointLabel: `Day ${activePatient.postpartumDay} Check-In`,
      selectedTags: autoTags,
      answers,
      verbatimComment: comment.trim() || 'Completed scheduled recovery check-in.',
      patientCallRequested: callRequested,
    });

    showToast(`Day ${activePatient.postpartumDay} check-in submitted to your care team.`);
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
        portalLabel="Patient portal"
        rightSlot={
          <TouchableOpacity
            onPress={() => navigation.navigate('PatientHome')}
            style={styles.backBtn}
          >
            <Text style={styles.backBtnText}>← Back to Home</Text>
          </TouchableOpacity>
        }
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <View style={styles.topHeader}>
            <View style={styles.flexOne}>
              <View style={styles.dayBadge}>
                <Text style={styles.dayBadgeText}>
                  POSTPARTUM DAY {activePatient.postpartumDay} CHECK-IN
                </Text>
              </View>
              <Text style={styles.title}>Recovery Check-In Questionnaire</Text>
              <Text style={styles.clinicName}>{activePatient.clinicName}</Text>
            </View>
            <PCMaternalLogo size={50} />
          </View>

          {questionnaire.sections.map((sec) => (
            <View key={sec.id} style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>{sec.title}</Text>
              <View style={styles.questionsList}>
                {sec.questions.map((q) => {
                  const val = answers[q.id];
                  const isUrgentSelected = Boolean(q.urgent && val === true);

                  return (
                    <View
                      key={q.id}
                      style={[
                        styles.questionBox,
                        isUrgentSelected && styles.questionBoxUrgent,
                      ]}
                    >
                      <View style={styles.questionRow}>
                        <Text style={styles.questionLabel}>{q.label}</Text>
                        {q.type === 'boolean' && (
                          <View style={styles.boolGroup}>
                            <TouchableOpacity
                              onPress={() => setAnswers({ ...answers, [q.id]: false })}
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
                                No
                              </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => setAnswers({ ...answers, [q.id]: true })}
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
                                Yes
                              </Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>

                      {isUrgentSelected && (
                        <View style={styles.urgentInlineNote}>
                          <Text style={styles.urgentInlineText}>
                            If you are experiencing this right now, it is safest to get checked
                            in person today (call <Text style={styles.bold}>911</Text> or visit
                            urgent care), as this portal is not monitored 24/7.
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
                              setAnswers({ ...answers, [q.id]: Math.round(next) })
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
                    </View>
                  );
                })}
              </View>
            </View>
          ))}

          {/* Free-text Verbatim Comment */}
          <View style={styles.sectionCard}>
            <Text style={styles.commentPrompt}>
              Anything else you want your nurse to know?
            </Text>
            <TextInput
              value={comment}
              onChangeText={setComment}
              multiline
              numberOfLines={3}
              placeholder="Describe how you're feeling in your own words..."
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
              <Text style={styles.callCheckText}>
                I would appreciate a quick checkup call if my nurse thinks it is helpful
              </Text>
            </TouchableOpacity>
          </View>

          {hasUrgentRedFlag && (
            <View style={styles.careNoteBanner}>
              <Text style={styles.careNoteText}>
                <Text style={styles.bold}>A quick care note: </Text>
                One of your answers is best evaluated in person right away rather than waiting
                for a portal reply.
              </Text>
              <TouchableOpacity
                onPress={() => setShowEmergencyModal(true)}
                style={styles.careOptionsBtn}
              >
                <Text style={styles.careOptionsBtnText}>See Care Options</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.footerActions}>
            <TouchableOpacity
              onPress={() => navigation.navigate('PatientHome')}
              style={styles.cancelBtn}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSubmit}
              style={styles.submitBtn}
              activeOpacity={0.85}
            >
              <Text style={styles.submitBtnText}>
                {hasUrgentRedFlag ? 'Review Immediate Care Options' : 'Submit Check-In'}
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
  questionBoxUrgent: {
    backgroundColor: COLORS.amberBg,
    borderColor: COLORS.amberBorder,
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
