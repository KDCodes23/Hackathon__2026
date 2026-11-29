import React, { useState } from 'react';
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

type Props = NativeStackScreenProps<RootStackParamList, 'ClinicSetup'>;

const RESOURCE_CATEGORIES = [
  'Physical Recovery',
  'Headache & Blood Pressure',
  'Mood & Well-Being',
  'Feeding & Lactation',
  'C-Section & Incision Care',
  'General Postpartum Support',
];

export const ClinicSetupScreen: React.FC<Props> = ({ navigation }) => {
  const { width } = useWindowDimensions();
  const isTwoCol = width >= 860;

  const {
    patients,
    questionnaire,
    resources,
    addQuestionnaireQuestion,
    addClinicResource,
    signOut,
    setAuthPortal,
  } = useAppState();

  const [newQuestionSection, setNewQuestionSection] = useState(
    questionnaire.sections[0]?.id ?? 'physical'
  );
  const [newQuestionLabel, setNewQuestionLabel] = useState('');

  const [resCategory, setResCategory] = useState(RESOURCE_CATEGORIES[0]);
  const [resTitle, setResTitle] = useState('');
  const [resSummary, setResSummary] = useState('');
  const [resUrl, setResUrl] = useState('https://www.canada.ca');

  const handleAddQuestion = async () => {
    if (!newQuestionLabel.trim()) return;
    await addQuestionnaireQuestion(newQuestionSection, newQuestionLabel);
    setNewQuestionLabel('');
  };

  const handleAddResource = async () => {
    if (!resTitle.trim()) return;
    await addClinicResource({
      category: resCategory,
      title: resTitle.trim(),
      summary: resSummary.trim(),
      url: resUrl.trim() || 'https://www.canada.ca',
    });
    setResTitle('');
    setResSummary('');
    setResUrl('https://www.canada.ca');
  };

  const handleSelectTab = (tab: 'inbox' | 'patient-chart' | 'clinic-setup') => {
    if (tab === 'inbox') navigation.replace('CheckInQueue');
    else if (tab === 'patient-chart') {
      navigation.replace('PatientChart', { patientId: patients[0]?.id });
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
          } else {
            navigation.replace('CheckInQueue');
          }
        }}
      />

      <ClinicianChrome
        activeTab="clinic-setup"
        onSelectTab={handleSelectTab}
        onSignOut={handleSignOut}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.gridContainer, isTwoCol && styles.gridTwoCol]}>
          {/* QUESTIONNAIRE BUILDER */}
          <View style={[styles.card, isTwoCol && styles.halfCard]}>
            <View>
              <Text style={styles.cardTitle}>Clinic Check-In Questionnaire</Text>
              <Text style={styles.cardSub}>
                Set up your clinic's standard questions once to use across all patients.
              </Text>
            </View>

            <View style={styles.listScroll}>
              {questionnaire.sections.map((s) => (
                <View key={s.id} style={styles.sectionBox}>
                  <Text style={styles.sectionTitle}>{s.title}</Text>
                  {s.questions.map((q) => (
                    <Text key={q.id} style={styles.questionItem}>
                      • {q.label}
                    </Text>
                  ))}
                </View>
              ))}
            </View>

            <View style={styles.formSection}>
              <Text style={styles.formHeading}>Add a Question to Clinic Form</Text>

              <View style={styles.pillsWrap}>
                {questionnaire.sections.map((s) => {
                  const active = s.id === newQuestionSection;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => setNewQuestionSection(s.id)}
                      style={[styles.choicePill, active && styles.choicePillActive]}
                    >
                      <Text
                        style={[
                          styles.choicePillText,
                          active && styles.choicePillTextActive,
                        ]}
                      >
                        {s.tagLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TextInput
                value={newQuestionLabel}
                onChangeText={setNewQuestionLabel}
                placeholder="e.g., Are you able to keep fluids down today?"
                placeholderTextColor={COLORS.textPlaceholder}
                style={styles.input}
              />

              <TouchableOpacity
                onPress={handleAddQuestion}
                style={styles.btnPrimary}
                activeOpacity={0.85}
              >
                <Text style={styles.btnText}>+ Add Question</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* RESOURCE LIBRARY BUILDER */}
          <View style={[styles.card, isTwoCol && styles.halfCard]}>
            <View>
              <Text style={styles.cardTitle}>Clinic Resource Library</Text>
              <Text style={styles.cardSub}>
                Save helpful links once so any nurse can attach them in one click.
              </Text>
            </View>

            <View style={styles.listScroll}>
              {resources.map((res) => (
                <View key={res.id} style={styles.sectionBox}>
                  <Text style={styles.resCat}>{res.category}</Text>
                  <Text style={styles.resTitle}>{res.title}</Text>
                  {Boolean(res.summary) && (
                    <Text style={styles.resSummary}>{res.summary}</Text>
                  )}
                </View>
              ))}
            </View>

            <View style={styles.formSection}>
              <Text style={styles.formHeading}>Add New Resource Link</Text>

              <View style={styles.pillsWrap}>
                {RESOURCE_CATEGORIES.map((cat) => {
                  const active = cat === resCategory;
                  return (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setResCategory(cat)}
                      style={[styles.choicePill, active && styles.choicePillActive]}
                    >
                      <Text
                        style={[
                          styles.choicePillText,
                          active && styles.choicePillTextActive,
                        ]}
                      >
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TextInput
                value={resTitle}
                onChangeText={setResTitle}
                placeholder="Title (e.g., Ontario Postpartum C-Section Guide)"
                placeholderTextColor={COLORS.textPlaceholder}
                style={styles.input}
              />
              <TextInput
                value={resSummary}
                onChangeText={setResSummary}
                placeholder="Brief summary for mothers (optional)"
                placeholderTextColor={COLORS.textPlaceholder}
                style={styles.input}
              />
              <TextInput
                value={resUrl}
                onChangeText={setResUrl}
                placeholder="https://..."
                placeholderTextColor={COLORS.textPlaceholder}
                autoCapitalize="none"
                style={styles.input}
              />

              <TouchableOpacity
                onPress={handleAddResource}
                style={styles.btnSecondary}
                activeOpacity={0.85}
              >
                <Text style={styles.btnText}>+ Save Resource</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      <PortalFooter />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.surfaceBg },
  scrollContent: { padding: 18, alignItems: 'center' },
  gridContainer: { width: '100%', maxWidth: 1080, gap: 20 },
  gridTwoCol: { flexDirection: 'row', alignItems: 'flex-start' },
  card: {
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    padding: 22,
    gap: 14,
    ...SHADOWS.card,
  },
  halfCard: { flex: 1 },
  cardTitle: { fontSize: 18, fontWeight: '700', color: COLORS.primary },
  cardSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 3 },
  listScroll: { gap: 8 },
  sectionBox: {
    backgroundColor: COLORS.chromeBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: RADII.panel,
    padding: 13,
    gap: 3,
  },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  questionItem: { fontSize: 12, color: COLORS.textMuted },
  resCat: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: COLORS.textMuted,
  },
  resTitle: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  resSummary: { fontSize: 11, color: COLORS.textMuted },
  formSection: {
    borderTopWidth: 1,
    borderTopColor: COLORS.chromeBorder,
    paddingTop: 14,
    gap: 10,
  },
  formHeading: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  pillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  choicePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.input,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.cardBg,
  },
  choicePillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  choicePillText: { fontSize: 11, fontWeight: '500', color: COLORS.textMuted },
  choicePillTextActive: { color: '#ffffff', fontWeight: '600' },
  input: {
    height: 40,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADII.input,
    paddingHorizontal: 12,
    fontSize: 12,
    color: COLORS.primary,
    backgroundColor: '#ffffff',
  },
  btnPrimary: {
    height: 42,
    backgroundColor: COLORS.primary,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSecondary: {
    height: 42,
    backgroundColor: COLORS.secondary,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
});
