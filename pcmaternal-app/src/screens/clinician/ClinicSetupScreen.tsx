import React, { useEffect, useState } from 'react';
import {
  Platform,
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
import { DEFAULT_CLINIC_ID } from '../../data/seedDefaults';
import {
  localizeQuestionnaire,
  localizeResourceCategory,
} from '../../i18n/translations';
import type { RootStackParamList } from '../../navigation/types';
import { COLORS, RADII, SHADOWS } from '../../theme/tokens';
import type { QuestionItem, QuestionnaireTemplate, QuestionType } from '../../types/models';

type Props = NativeStackScreenProps<RootStackParamList, 'ClinicSetup'>;

const RESOURCE_CATEGORIES = [
  'Physical Recovery',
  'Headache & Blood Pressure',
  'Mood & Well-Being',
  'Feeding & Lactation',
  'C-Section & Incision Care',
  'General Postpartum Support',
];

const SAMPLE_UPLOAD_JSON = JSON.stringify(
  {
    title: 'Postpartum Blood Pressure & Swelling Check',
    description: 'Short follow-up form for mothers monitoring blood pressure at home.',
    category: 'screening',
    sections: [
      {
        id: 'bp_home',
        tagLabel: 'Home BP',
        title: 'Home Blood Pressure & Symptoms',
        questions: [
          {
            id: 'hasBpCuff',
            label: 'Did you check your blood pressure at home today?',
            type: 'boolean',
          },
          {
            id: 'bpElevated',
            label: 'Was your reading 140/90 or higher?',
            type: 'boolean',
            urgent: true,
            enableWhen: [{ questionId: 'hasBpCuff', operator: '=', answerBoolean: true }],
          },
          {
            id: 'swellingLevel',
            label: 'Have you noticed swelling in your hands, face, or legs?',
            type: 'choice',
            options: [
              { value: 'none', label: 'No swelling' },
              { value: 'mild_feet', label: 'Mild swelling in ankles/feet' },
              { value: 'sudden_face_hands', label: 'Sudden swelling in face or hands', urgent: true },
            ],
          },
        ],
      },
    ],
  },
  null,
  2
);

function slugifyTitle(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || `clinic-form-${Date.now()}`;
}

export const ClinicSetupScreen: React.FC<Props> = ({ navigation }) => {
  const { width } = useWindowDimensions();
  const isTwoCol = width >= 900;

  const {
    patients,
    questionnaire,
    questionnaires,
    formAssignments,
    resources,
    addQuestionnaireQuestion,
    addQuestionnaireTemplate,
    uploadQuestionnaireFromJson,
    assignQuestionnaireToPatient,
    addClinicResource,
    signOut,
    setAuthPortal,
    showToast,
    language,
    t,
  } = useAppState();

  const localizedForms = questionnaires.map((q) => localizeQuestionnaire(q, language));

  // Active form being inspected / edited in left card
  const [selectedFormId, setSelectedFormId] = useState<string>(questionnaire.id);
  const inspectedForm =
    localizedForms.find((q) => q.id === selectedFormId) ??
    localizeQuestionnaire(questionnaire, language);

  const [newQuestionSection, setNewQuestionSection] = useState(
    inspectedForm.sections[0]?.id ?? 'physical'
  );
  const [newQuestionLabel, setNewQuestionLabel] = useState('');

  useEffect(() => {
    const hasSec = inspectedForm.sections.some((s) => s.id === newQuestionSection);
    if (!hasSec && inspectedForm.sections[0]) {
      setNewQuestionSection(inspectedForm.sections[0].id);
    }
  }, [inspectedForm, newQuestionSection]);

  // Add new form / questionnaire state (Build vs Upload JSON/FHIR)
  const [createMode, setCreateMode] = useState<'builder' | 'upload'>('builder');
  const [newFormTitle, setNewFormTitle] = useState('');
  const [newFormDescription, setNewFormDescription] = useState('');
  const [draftQuestionLabel, setDraftQuestionLabel] = useState('');
  const [draftQuestionType, setDraftQuestionType] = useState<QuestionType>('boolean');
  const [draftChoiceOptions, setDraftChoiceOptions] = useState('');
  const [draftQuestionUrgent, setDraftQuestionUrgent] = useState(false);
  const [draftQuestions, setDraftQuestions] = useState<QuestionItem[]>([]);

  const [uploadJsonDraft, setUploadJsonDraft] = useState('');
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);

  // Assign questionnaire to patients state
  const [assignFormId, setAssignFormId] = useState<string>(
    questionnaires.find((q) => !q.isDefault)?.id ?? questionnaire.id
  );
  const [assignTargetPatientId, setAssignTargetPatientId] = useState<string>(
    patients[0]?.id ?? 'all'
  );
  const [assignNote, setAssignNote] = useState('');

  // Resource library state
  const [resCategory, setResCategory] = useState(RESOURCE_CATEGORIES[0]);
  const [resTitle, setResTitle] = useState('');
  const [resSummary, setResSummary] = useState('');
  const [resUrl, setResUrl] = useState('https://www.canada.ca');

  const handleAddQuestionToSelectedForm = async () => {
    if (!newQuestionLabel.trim()) return;
    await addQuestionnaireQuestion(
      newQuestionSection,
      newQuestionLabel,
      false,
      inspectedForm.id
    );
    setNewQuestionLabel('');
  };

  const handleStageDraftQuestion = () => {
    const label = draftQuestionLabel.trim();
    if (!label) {
      showToast(t('setup.toast.enterPrompt'));
      return;
    }

    const qId = `q_${Date.now()}_${draftQuestions.length + 1}`;
    let item: QuestionItem;

    if (draftQuestionType === 'scale') {
      item = {
        id: qId,
        label,
        type: 'scale',
        min: 0,
        max: 10,
      };
    } else if (draftQuestionType === 'choice') {
      const parsedOpts = draftChoiceOptions
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (parsedOpts.length < 2) {
        showToast(t('setup.toast.minOptions'));
        return;
      }
      item = {
        id: qId,
        label,
        type: 'choice',
        options: parsedOpts.map((optLabel, idx) => ({
          value: `opt_${idx + 1}_${slugifyTitle(optLabel)}`,
          label: optLabel,
        })),
      };
    } else {
      item = {
        id: qId,
        label,
        type: 'boolean',
        ...(draftQuestionUrgent ? { urgent: true, urgentCategory: 'physical' } : {}),
      };
    }

    setDraftQuestions((prev) => [...prev, item]);
    setDraftQuestionLabel('');
    setDraftChoiceOptions('');
    setDraftQuestionUrgent(false);
  };

  const handleCreateCustomForm = async () => {
    const title = newFormTitle.trim();
    if (!title) {
      showToast(t('setup.toast.enterFormName'));
      return;
    }

    const questionsToSave = [...draftQuestions];
    if (draftQuestionLabel.trim()) {
      questionsToSave.push({
        id: `q_${Date.now()}_last`,
        label: draftQuestionLabel.trim(),
        type: draftQuestionType === 'scale' ? 'scale' : 'boolean',
        ...(draftQuestionType === 'scale' ? { min: 0, max: 10 } : {}),
        ...(draftQuestionType === 'boolean' && draftQuestionUrgent
          ? { urgent: true, urgentCategory: 'physical' }
          : {}),
      });
    }

    if (questionsToSave.length === 0) {
      showToast(t('setup.toast.addOneQuestion'));
      return;
    }

    const template: QuestionnaireTemplate = {
      id: `form-${Date.now()}`,
      clinicId: DEFAULT_CLINIC_ID,
      slug: slugifyTitle(title),
      title,
      description: newFormDescription.trim() || undefined,
      version: '1.0',
      category: 'custom',
      source: 'uploaded_json',
      isDefault: false,
      isActive: true,
      scoringMode: 'none',
      sections: [
        {
          id: `${slugifyTitle(title)}_section`,
          tagLabel: title.slice(0, 24),
          title,
          questions: questionsToSave,
        },
      ],
    };

    const saved = await addQuestionnaireTemplate(template);
    setSelectedFormId(saved.id);
    setAssignFormId(saved.id);
    setNewFormTitle('');
    setNewFormDescription('');
    setDraftQuestionLabel('');
    setDraftChoiceOptions('');
    setDraftQuestionUrgent(false);
    setDraftQuestions([]);
  };

  const handlePickJsonFileWeb = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setUploadJsonDraft(reader.result);
          setUploadErrors([]);
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const handleUploadJsonForm = async () => {
    if (!uploadJsonDraft.trim()) {
      setUploadErrors([t('setup.error.emptyJson')]);
      return;
    }
    const result = await uploadQuestionnaireFromJson(uploadJsonDraft);
    if (!result.ok) {
      setUploadErrors(result.errors);
      return;
    }
    setUploadErrors([]);
    setUploadJsonDraft('');
    setSelectedFormId(result.template.id);
    setAssignFormId(result.template.id);
  };

  const handleAssignForm = async () => {
    if (!assignFormId) return;
    await assignQuestionnaireToPatient({
      questionnaireId: assignFormId,
      patientId: assignTargetPatientId === 'all' ? null : assignTargetPatientId,
      note: assignNote.trim(),
    });
    setAssignNote('');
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
        <View style={styles.pageWrap}>
          {/* ROW 1: CLINIC FORMS VIEWER + ADD NEW FORM / ASSIGN TO PATIENTS */}
          <View style={[styles.gridContainer, isTwoCol && styles.gridTwoCol]}>
            {/* LEFT CARD: CLINIC QUESTIONNAIRES LIBRARY & EDITOR */}
            <View style={[styles.card, isTwoCol && styles.halfCard]}>
              <View>
                <Text style={styles.cardTitle}>{t('setup.formsTitle')}</Text>
                <Text style={styles.cardSub}>{t('setup.formsSub')}</Text>
              </View>

              {/* Form Selector Pills */}
              <View style={styles.pillsWrap}>
                {localizedForms.map((form) => {
                  const active = form.id === inspectedForm.id;
                  return (
                    <TouchableOpacity
                      key={form.id}
                      onPress={() => setSelectedFormId(form.id)}
                      style={[styles.choicePill, active && styles.choicePillActive]}
                    >
                      <Text
                        style={[
                          styles.choicePillText,
                          active && styles.choicePillTextActive,
                        ]}
                      >
                        {form.title}
                        {form.isDefault ? ` ${t('common.defaultTag')}` : ''}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {Boolean(inspectedForm.description) && (
                <Text style={styles.formDescription}>{inspectedForm.description}</Text>
              )}

              <View style={styles.listScroll}>
                {inspectedForm.sections.map((s) => (
                  <View key={s.id} style={styles.sectionBox}>
                    <Text style={styles.sectionTitle}>{s.title}</Text>
                    {s.questions.map((q) => {
                      const isConditional = Boolean(q.enableWhen && q.enableWhen.length > 0);
                      return (
                        <Text
                          key={q.id}
                          style={[
                            styles.questionItem,
                            isConditional && styles.questionItemIndented,
                          ]}
                        >
                          {isConditional ? '↳ ' : '• '}
                          {q.label}
                          {q.type === 'choice' && q.options
                            ? ` ${t('setup.choicesCount', { count: q.options.length })}`
                            : q.type === 'scale'
                            ? ` ${t('setup.scaleRange', {
                                min: q.min ?? 0,
                                max: q.max ?? 10,
                              })}`
                            : ''}
                        </Text>
                      );
                    })}
                  </View>
                ))}
              </View>

              <View style={styles.formSection}>
                <Text style={styles.formHeading}>
                  {t('setup.addQuestionHeading', { title: inspectedForm.title })}
                </Text>

                <View style={styles.pillsWrap}>
                  {inspectedForm.sections.map((s) => {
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
                  placeholder={t('setup.addQuestionPlaceholder')}
                  placeholderTextColor={COLORS.textPlaceholder}
                  style={styles.input}
                />

                <TouchableOpacity
                  onPress={handleAddQuestionToSelectedForm}
                  style={styles.btnPrimary}
                  activeOpacity={0.85}
                >
                  <Text style={styles.btnText}>{t('setup.addQuestionBtn')}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* RIGHT COLUMN: ADD ANOTHER FORM + ASSIGN QUESTIONNAIRE TO PATIENTS */}
            <View style={[styles.rightStack, isTwoCol && styles.halfCard]}>
              {/* ADD ANOTHER FORM / QUESTIONNAIRE */}
              <View style={styles.card}>
                <View>
                  <Text style={styles.cardTitle}>{t('setup.addFormTitle')}</Text>
                  <Text style={styles.cardSub}>{t('setup.addFormSub')}</Text>
                </View>

                <View style={styles.segmentRow}>
                  <TouchableOpacity
                    onPress={() => setCreateMode('builder')}
                    style={[
                      styles.segmentBtn,
                      createMode === 'builder' && styles.segmentBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentBtnText,
                        createMode === 'builder' && styles.segmentBtnTextActive,
                      ]}
                    >
                      {t('setup.modeBuilder')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setCreateMode('upload')}
                    style={[
                      styles.segmentBtn,
                      createMode === 'upload' && styles.segmentBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentBtnText,
                        createMode === 'upload' && styles.segmentBtnTextActive,
                      ]}
                    >
                      {t('setup.modeUpload')}
                    </Text>
                  </TouchableOpacity>
                </View>

                {createMode === 'builder' ? (
                  <View style={styles.builderBody}>
                    <TextInput
                      value={newFormTitle}
                      onChangeText={setNewFormTitle}
                      placeholder={t('setup.formNamePlaceholder')}
                      placeholderTextColor={COLORS.textPlaceholder}
                      style={styles.input}
                    />
                    <TextInput
                      value={newFormDescription}
                      onChangeText={setNewFormDescription}
                      placeholder={t('setup.formDescPlaceholder')}
                      placeholderTextColor={COLORS.textPlaceholder}
                      style={styles.input}
                    />

                    <View style={styles.draftSubBox}>
                      <Text style={styles.formHeading}>{t('setup.addDraftHeading')}</Text>

                      <View style={styles.pillsWrap}>
                        {(
                          [
                            { id: 'boolean', label: t('setup.typeYesNo') },
                            { id: 'scale', label: t('setup.typeScale') },
                            { id: 'choice', label: t('setup.typeChoice') },
                          ] as Array<{ id: QuestionType; label: string }>
                        ).map((qt) => {
                          const active = draftQuestionType === qt.id;
                          return (
                            <TouchableOpacity
                              key={qt.id}
                              onPress={() => setDraftQuestionType(qt.id)}
                              style={[styles.choicePill, active && styles.choicePillActive]}
                            >
                              <Text
                                style={[
                                  styles.choicePillText,
                                  active && styles.choicePillTextActive,
                                ]}
                              >
                                {qt.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      <TextInput
                        value={draftQuestionLabel}
                        onChangeText={setDraftQuestionLabel}
                        placeholder={t('setup.draftPromptPlaceholder')}
                        placeholderTextColor={COLORS.textPlaceholder}
                        style={styles.input}
                      />

                      {draftQuestionType === 'choice' && (
                        <TextInput
                          value={draftChoiceOptions}
                          onChangeText={setDraftChoiceOptions}
                          placeholder={t('setup.draftOptionsPlaceholder')}
                          placeholderTextColor={COLORS.textPlaceholder}
                          style={styles.input}
                        />
                      )}

                      {draftQuestionType === 'boolean' && (
                        <TouchableOpacity
                          onPress={() => setDraftQuestionUrgent((prev) => !prev)}
                          style={styles.checkRow}
                        >
                          <View
                            style={[
                              styles.checkbox,
                              draftQuestionUrgent && styles.checkboxChecked,
                            ]}
                          >
                            {draftQuestionUrgent && (
                              <Text style={styles.checkboxMark}>✓</Text>
                            )}
                          </View>
                          <Text style={styles.checkLabel}>
                            {t('setup.draftUrgentLabel')}
                          </Text>
                        </TouchableOpacity>
                      )}

                      <TouchableOpacity
                        onPress={handleStageDraftQuestion}
                        style={styles.btnOutline}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.btnOutlineText}>{t('setup.addDraftBtn')}</Text>
                      </TouchableOpacity>
                    </View>

                    {draftQuestions.length > 0 && (
                      <View style={styles.sectionBox}>
                        <Text style={styles.sectionTitle}>
                          {t('setup.draftListTitle', { count: draftQuestions.length })}
                        </Text>
                        {draftQuestions.map((dq, idx) => (
                          <View key={dq.id} style={styles.draftRow}>
                            <Text style={styles.draftRowText}>
                              {idx + 1}. {dq.label} ({dq.type})
                            </Text>
                            <TouchableOpacity
                              onPress={() =>
                                setDraftQuestions((prev) =>
                                  prev.filter((item) => item.id !== dq.id)
                                )
                              }
                            >
                              <Text style={styles.removeText}>{t('common.remove')}</Text>
                            </TouchableOpacity>
                          </View>
                        ))}
                      </View>
                    )}

                    <TouchableOpacity
                      onPress={handleCreateCustomForm}
                      style={styles.btnPrimary}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.btnText}>{t('setup.saveFormBtn')}</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.builderBody}>
                    <View style={styles.uploadActionRow}>
                      {Platform.OS === 'web' && (
                        <TouchableOpacity
                          onPress={handlePickJsonFileWeb}
                          style={styles.btnOutline}
                        >
                          <Text style={styles.btnOutlineText}>
                            {t('setup.chooseJsonFile')}
                          </Text>
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        onPress={() => {
                          setUploadJsonDraft(SAMPLE_UPLOAD_JSON);
                          setUploadErrors([]);
                        }}
                        style={styles.btnOutline}
                      >
                        <Text style={styles.btnOutlineText}>
                          {t('setup.loadSampleJson')}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <TextInput
                      value={uploadJsonDraft}
                      onChangeText={(txt) => {
                        setUploadJsonDraft(txt);
                        if (uploadErrors.length > 0) setUploadErrors([]);
                      }}
                      multiline
                      numberOfLines={6}
                      placeholder={t('setup.jsonPlaceholder')}
                      placeholderTextColor={COLORS.textPlaceholder}
                      style={styles.jsonInput}
                      textAlignVertical="top"
                    />

                    {uploadErrors.length > 0 && (
                      <View style={styles.errorBox}>
                        {uploadErrors.map((err, i) => (
                          <Text key={i} style={styles.errorText}>
                            • {err}
                          </Text>
                        ))}
                      </View>
                    )}

                    <TouchableOpacity
                      onPress={handleUploadJsonForm}
                      style={styles.btnPrimary}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.btnText}>{t('setup.uploadFormBtn')}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* ASSIGN QUESTIONNAIRE TO PATIENTS */}
              <View style={styles.card}>
                <View>
                  <Text style={styles.cardTitle}>{t('setup.assignTitle')}</Text>
                  <Text style={styles.cardSub}>{t('setup.assignSub')}</Text>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.formHeading}>{t('setup.assignStep1')}</Text>
                  <View style={styles.pillsWrap}>
                    {localizedForms.map((form) => {
                      const active = form.id === assignFormId;
                      return (
                        <TouchableOpacity
                          key={form.id}
                          onPress={() => setAssignFormId(form.id)}
                          style={[styles.choicePill, active && styles.choicePillActive]}
                        >
                          <Text
                            style={[
                              styles.choicePillText,
                              active && styles.choicePillTextActive,
                            ]}
                          >
                            {form.title}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.formHeading}>{t('setup.assignStep2')}</Text>
                  <View style={styles.pillsWrap}>
                    <TouchableOpacity
                      onPress={() => setAssignTargetPatientId('all')}
                      style={[
                        styles.choicePill,
                        assignTargetPatientId === 'all' && styles.choicePillActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.choicePillText,
                          assignTargetPatientId === 'all' && styles.choicePillTextActive,
                        ]}
                      >
                        {t('setup.allMothersOption')}
                      </Text>
                    </TouchableOpacity>

                    {patients.map((pat) => {
                      const active = assignTargetPatientId === pat.id;
                      return (
                        <TouchableOpacity
                          key={pat.id}
                          onPress={() => setAssignTargetPatientId(pat.id)}
                          style={[styles.choicePill, active && styles.choicePillActive]}
                        >
                          <Text
                            style={[
                              styles.choicePillText,
                              active && styles.choicePillTextActive,
                            ]}
                          >
                            {pat.fullName} ({language === 'fr' ? 'J' : 'D'}
                            {pat.postpartumDay})
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <TextInput
                  value={assignNote}
                  onChangeText={setAssignNote}
                  placeholder={t('setup.assignNotePlaceholder')}
                  placeholderTextColor={COLORS.textPlaceholder}
                  style={styles.input}
                />

                <TouchableOpacity
                  onPress={handleAssignForm}
                  style={styles.btnSecondary}
                  activeOpacity={0.85}
                >
                  <Text style={styles.btnText}>{t('setup.assignBtn')}</Text>
                </TouchableOpacity>

                {/* Active Form Assignments List */}
                {formAssignments.length > 0 && (
                  <View style={styles.formSection}>
                    <Text style={styles.formHeading}>
                      {t('setup.assignedListTitle', { count: formAssignments.length })}
                    </Text>
                    <View style={styles.listScroll}>
                      {formAssignments.map((assign) => {
                        const formObj = localizedForms.find(
                          (q) => q.id === assign.questionnaireId
                        );
                        const patObj = assign.patientId
                          ? patients.find((p) => p.id === assign.patientId)
                          : null;
                        const isCompleted = assign.status === 'completed';

                        return (
                          <View key={assign.id} style={styles.assignmentRow}>
                            <View style={styles.assignmentTop}>
                              <Text style={styles.resTitle}>
                                {formObj?.title ?? 'Questionnaire'}
                              </Text>
                              <View
                                style={[
                                  styles.statusBadge,
                                  isCompleted ? styles.statusDone : styles.statusPending,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.statusBadgeText,
                                    isCompleted
                                      ? styles.statusDoneText
                                      : styles.statusPendingText,
                                  ]}
                                >
                                  {isCompleted ? t('common.completed') : t('common.pending')}
                                </Text>
                              </View>
                            </View>
                            <Text style={styles.resSummary}>
                              {t('setup.assignedTo', {
                                target: patObj
                                  ? `${patObj.fullName} (${t('common.day', {
                                      day: patObj.postpartumDay,
                                    })})`
                                  : t('setup.allClinicMothers'),
                              })}
                            </Text>
                            {Boolean(assign.note) && (
                              <Text style={styles.assignmentNote}>"{assign.note}"</Text>
                            )}
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}
              </View>
            </View>
          </View>

          {/* ROW 2: RESOURCE LIBRARY BUILDER */}
          <View style={styles.card}>
            <View>
              <Text style={styles.cardTitle}>{t('setup.resourcesTitle')}</Text>
              <Text style={styles.cardSub}>{t('setup.resourcesSub')}</Text>
            </View>

            <View style={[styles.gridContainer, isTwoCol && styles.gridTwoCol]}>
              <View style={[styles.listScroll, isTwoCol && styles.halfCard]}>
                {resources.map((res) => (
                  <View key={res.id} style={styles.sectionBox}>
                    <Text style={styles.resCat}>
                      {localizeResourceCategory(res.category, language)}
                    </Text>
                    <Text style={styles.resTitle}>{res.title}</Text>
                    {Boolean(res.summary) && (
                      <Text style={styles.resSummary}>{res.summary}</Text>
                    )}
                  </View>
                ))}
              </View>

              <View style={[styles.formSectionNoBorder, isTwoCol && styles.halfCard]}>
                <Text style={styles.formHeading}>{t('setup.addResourceHeading')}</Text>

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
                          {localizeResourceCategory(cat, language)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TextInput
                  value={resTitle}
                  onChangeText={setResTitle}
                  placeholder={t('setup.resTitlePlaceholder')}
                  placeholderTextColor={COLORS.textPlaceholder}
                  style={styles.input}
                />
                <TextInput
                  value={resSummary}
                  onChangeText={setResSummary}
                  placeholder={t('setup.resSummaryPlaceholder')}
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
                  <Text style={styles.btnText}>{t('setup.saveResourceBtn')}</Text>
                </TouchableOpacity>
              </View>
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
  pageWrap: { width: '100%', maxWidth: 1120, gap: 20 },
  gridContainer: { width: '100%', gap: 20 },
  gridTwoCol: { flexDirection: 'row', alignItems: 'flex-start' },
  rightStack: { gap: 20 },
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
  cardSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 3, lineHeight: 17 },
  formDescription: { fontSize: 12, color: COLORS.textMuted, lineHeight: 17 },
  listScroll: { gap: 8 },
  sectionBox: {
    backgroundColor: COLORS.chromeBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: RADII.panel,
    padding: 13,
    gap: 4,
  },
  sectionTitle: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  questionItem: { fontSize: 12, color: COLORS.textMuted, lineHeight: 17 },
  questionItemIndented: { marginLeft: 14, color: COLORS.secondary },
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
  formSectionNoBorder: {
    gap: 10,
  },
  formHeading: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  fieldGroup: { gap: 8 },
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
  segmentRow: { flexDirection: 'row', gap: 8 },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADII.input,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.chromeBg,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  segmentBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  segmentBtnTextActive: { color: '#ffffff' },
  builderBody: { gap: 10 },
  draftSubBox: {
    backgroundColor: COLORS.chromeBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: RADII.panel,
    padding: 12,
    gap: 9,
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  checkbox: {
    width: 17,
    height: 17,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: COLORS.primary },
  checkboxMark: { color: '#ffffff', fontSize: 10, fontWeight: '700' },
  checkLabel: { fontSize: 11, color: COLORS.textMuted, flex: 1 },
  draftRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  draftRowText: { fontSize: 12, color: COLORS.primary, flex: 1 },
  removeText: { fontSize: 11, fontWeight: '600', color: COLORS.amberText },
  uploadActionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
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
  jsonInput: {
    minHeight: 120,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADII.input,
    padding: 12,
    fontSize: 11,
    color: COLORS.primary,
    backgroundColor: '#ffffff',
    fontFamily: Platform.OS === 'web' ? 'monospace' : undefined,
  },
  errorBox: {
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    borderRadius: RADII.panel,
    padding: 10,
    gap: 4,
  },
  errorText: { fontSize: 11, color: COLORS.amberText },
  assignmentRow: {
    backgroundColor: COLORS.chromeBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: RADII.panel,
    padding: 12,
    gap: 4,
  },
  assignmentTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  assignmentNote: { fontSize: 11, color: COLORS.primary, fontStyle: 'italic' },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.badge,
  },
  statusPending: { backgroundColor: '#fef3c7' },
  statusDone: { backgroundColor: '#d1fae5' },
  statusBadgeText: { fontSize: 10, fontWeight: '700' },
  statusPendingText: { color: COLORS.amberText },
  statusDoneText: { color: COLORS.emeraldText },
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
  btnOutline: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: RADII.input,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.cardBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnOutlineText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  btnText: { color: '#ffffff', fontSize: 12, fontWeight: '600' },
});
