import type { QuestionnaireTemplate } from '../types/models';

export const DEFAULT_CLINIC_ID = '11111111-1111-1111-1111-111111111111';
export const DEFAULT_CHECKIN_QUESTIONNAIRE_ID = '22222222-2222-2222-2222-222222222222';
export const EPDS_QUESTIONNAIRE_ID = '22222222-2222-2222-2222-222222222223';
export const SEPSIS_QUESTIONNAIRE_ID = '22222222-2222-2222-2222-222222222224';

export const DEFAULT_QUESTIONNAIRE: QuestionnaireTemplate = {
  id: DEFAULT_CHECKIN_QUESTIONNAIRE_ID,
  clinicId: DEFAULT_CLINIC_ID,
  slug: 'postpartum-recovery-checkin',
  title: 'Postpartum Recovery Check-In',
  description:
    'Standard clickable recovery check-in covering physical healing, stitches, infection signs, breastfeeding/mastitis, daily patterns, mood, and safety.',
  version: '2.0',
  category: 'default_checkin',
  source: 'built_in',
  isDefault: true,
  isActive: true,
  scoringMode: 'none',
  sections: [
    {
      id: 'physical',
      tagLabel: 'Physical & Pain',
      title: 'Physical Recovery, Stitches & Infection Signs',
      questions: [
        {
          id: 'painScore',
          label: 'Current physical pain level (0 = None, 10 = Severe)',
          type: 'scale',
          min: 0,
          max: 10,
          minLabel: 'None',
          maxLabel: 'Severe',
        },
        {
          id: 'hasStitches',
          label: 'Do you have stitches (C-section incision or perineal/vaginal)?',
          type: 'boolean',
        },
        {
          id: 'stitchesPain',
          label: 'Is there pain or worsening soreness at the stitches?',
          type: 'boolean',
          enableWhen: [
            { questionId: 'hasStitches', operator: '=', answerBoolean: true },
          ],
        },
        {
          id: 'stitchesSwollen',
          label: 'Is the area around the stitches swollen?',
          type: 'boolean',
          enableWhen: [
            { questionId: 'hasStitches', operator: '=', answerBoolean: true },
          ],
        },
        {
          id: 'stitchesHot',
          label: 'Is the area around the stitches hot or warm to the touch?',
          type: 'boolean',
          enableWhen: [
            { questionId: 'hasStitches', operator: '=', answerBoolean: true },
          ],
        },
        {
          id: 'stitchesRedness',
          label: 'Is there new or spreading redness around the stitches?',
          type: 'boolean',
          enableWhen: [
            { questionId: 'hasStitches', operator: '=', answerBoolean: true },
          ],
        },
        {
          id: 'stitchesPus',
          label: 'Is there any pus or cloudy/yellow-green drainage from the stitches?',
          type: 'boolean',
          enableWhen: [
            { questionId: 'hasStitches', operator: '=', answerBoolean: true },
          ],
        },
        {
          id: 'stitchesSmell',
          label: 'Is there a foul or unusual smell from the stitches/incision?',
          type: 'boolean',
          enableWhen: [
            { questionId: 'hasStitches', operator: '=', answerBoolean: true },
          ],
        },
        {
          id: 'abnormalDischargePus',
          label: 'Any pus-like or unusual vaginal discharge?',
          type: 'boolean',
        },
        {
          id: 'foulSmell',
          label: 'Any foul-smelling vaginal bleeding or discharge?',
          type: 'boolean',
        },
        {
          id: 'bleedingIncrease',
          label: 'Has vaginal bleeding increased or turned bright red again?',
          type: 'boolean',
        },
        {
          id: 'feverChills',
          label: 'Do you have a fever (38°C / 100.4°F or higher) or chills?',
          type: 'boolean',
        },
      ],
    },
    {
      id: 'feeding',
      tagLabel: 'Breastfeeding & Mastitis',
      title: 'Breastfeeding & Mastitis Check',
      questions: [
        {
          id: 'isBreastfeeding',
          label: 'Are you currently breastfeeding or pumping?',
          type: 'boolean',
        },
        {
          id: 'breastPain',
          label: 'Are you having breast pain, tenderness, or burning?',
          type: 'boolean',
          enableWhen: [
            { questionId: 'isBreastfeeding', operator: '=', answerBoolean: true },
          ],
        },
        {
          id: 'breastRedWarm',
          label: 'Is there a red, warm, or hot patch on either breast?',
          type: 'boolean',
          enableWhen: [
            { questionId: 'isBreastfeeding', operator: '=', answerBoolean: true },
          ],
        },
        {
          id: 'breastHardLump',
          label:
            'Do you feel a hard lump or clogged area that does not soften after feeding?',
          type: 'boolean',
          enableWhen: [
            { questionId: 'isBreastfeeding', operator: '=', answerBoolean: true },
          ],
        },
        {
          id: 'breastFluLike',
          label:
            'Are you having chills, body aches, or flu-like symptoms with breast discomfort?',
          type: 'boolean',
          enableWhen: [
            { questionId: 'isBreastfeeding', operator: '=', answerBoolean: true },
          ],
        },
        {
          id: 'nippleCracked',
          label: 'Are your nipples cracked, bleeding, or painful when latching?',
          type: 'boolean',
          enableWhen: [
            { questionId: 'isBreastfeeding', operator: '=', answerBoolean: true },
          ],
        },
        {
          id: 'breastPusDischarge',
          label: 'Any pus or unusual discharge from the nipple?',
          type: 'boolean',
          enableWhen: [
            { questionId: 'isBreastfeeding', operator: '=', answerBoolean: true },
          ],
        },
      ],
    },
    {
      id: 'neuro_bp',
      tagLabel: 'Headache / BP',
      title: 'Headache & Blood Pressure',
      questions: [
        {
          id: 'persistentHeadache',
          label: 'New or persistent headache that does not improve with rest?',
          type: 'boolean',
        },
        {
          id: 'visionChanges',
          label: 'Blurry vision, flashing lights, or spots?',
          type: 'boolean',
          urgent: true,
          urgentCategory: 'physical',
        },
        {
          id: 'upperAbdominalPain',
          label: 'Pain in your upper right belly or under your ribs?',
          type: 'boolean',
          enableWhen: [
            { questionId: 'persistentHeadache', operator: '=', answerBoolean: true },
          ],
        },
      ],
    },
    {
      id: 'daily_patterns',
      tagLabel: 'Sleep & Nutrition',
      title: 'Daily Patterns — Sleep, Eating & Drinking',
      questions: [
        {
          id: 'sleepPattern',
          label: 'How have your sleep patterns been lately?',
          type: 'choice',
          options: [
            { value: 'resting_when_baby_sleeps', label: 'Resting when baby sleeps' },
            { value: 'broken_minimal', label: 'Very broken / minimal sleep' },
            {
              value: 'unable_to_sleep',
              label: 'Trouble sleeping even when baby sleeps',
            },
            { value: 'severe_exhaustion', label: 'Severe exhaustion' },
          ],
        },
        {
          id: 'eatingPattern',
          label: 'How have your eating patterns been?',
          type: 'choice',
          options: [
            { value: 'regular_meals', label: 'Eating regular meals/snacks' },
            { value: 'low_appetite', label: 'Low appetite / skipping meals' },
            { value: 'barely_eating', label: 'Barely eating' },
            {
              value: 'nausea_not_keeping_down',
              label: 'Nausea / trouble keeping food down',
            },
          ],
        },
        {
          id: 'drinkingPattern',
          label: 'How have your drinking and hydration patterns been?',
          type: 'choice',
          options: [
            { value: 'plenty_of_fluids', label: 'Drinking plenty of fluids' },
            { value: 'less_than_usual', label: 'Drinking less than usual' },
            {
              value: 'struggling_to_hydrate',
              label: 'Struggling to stay hydrated / keep fluids down',
            },
          ],
        },
      ],
    },
    {
      id: 'wellbeing',
      tagLabel: 'Mood & Safety',
      title: 'Mood & Emotional Well-Being',
      questions: [
        {
          id: 'moodPattern',
          label: 'How has your mood been over the last few days?',
          type: 'choice',
          options: [
            { value: 'steady_supported', label: 'Mostly steady & supported' },
            { value: 'up_and_down', label: 'Up and down / tearful' },
            { value: 'anxious_on_edge', label: 'Anxious or on edge' },
            { value: 'low_overwhelmed', label: 'Low, sad, or overwhelmed' },
          ],
        },
        {
          id: 'moodScore',
          label: 'How supported and rested have you felt? (1 = Overwhelmed, 5 = Supported)',
          type: 'scale',
          min: 1,
          max: 5,
          minLabel: 'Overwhelmed',
          maxLabel: 'Supported',
        },
        {
          id: 'thoughtsOfHarm',
          label: 'Do you have thoughts of hurting yourself and/or your baby or others?',
          helperText:
            'You are not alone — support is available right away via 911, 9-8-8 (call or text), or Health811.',
          type: 'boolean',
          urgent: true,
          urgentCategory: 'mental_health',
        },
      ],
    },
    {
      id: 'urgent_safety',
      tagLabel: 'Urgent Signs',
      title: 'Urgent Physical Warning Signs',
      questions: [
        {
          id: 'chestPainBreathing',
          label: 'Chest pain, fast heart rate, or trouble breathing?',
          type: 'boolean',
          urgent: true,
          urgentCategory: 'physical',
        },
        {
          id: 'heavyBleedingPad',
          label: 'Soaking through 1 or more pads in under an hour?',
          type: 'boolean',
          urgent: true,
          urgentCategory: 'physical',
        },
      ],
    },
  ],
};

export const EPDS_QUESTIONNAIRE: QuestionnaireTemplate = {
  id: EPDS_QUESTIONNAIRE_ID,
  clinicId: DEFAULT_CLINIC_ID,
  slug: 'epds-v1',
  title: 'Edinburgh Postnatal Depression Scale (EPDS)',
  description:
    'Validated 10-question postpartum emotional well-being questionnaire reflecting how you have felt over the past 7 days.',
  version: '1.0',
  category: 'screening',
  source: 'built_in',
  isDefault: false,
  isActive: true,
  scoringMode: 'sum',
  maxScore: 30,
  sections: [
    {
      id: 'epds_past_7_days',
      tagLabel: 'EPDS Mood Screen',
      title: 'In the past 7 days...',
      description:
        'Please select the answer that comes closest to how you have felt in the past 7 days, not just how you feel today.',
      questions: [
        {
          id: 'epds_q1',
          label: '1. I have been able to laugh and see the funny side of things',
          type: 'choice',
          options: [
            { value: '0', label: 'As much as I always could', score: 0 },
            { value: '1', label: 'Not quite so much now', score: 1 },
            { value: '2', label: 'Definitely not so much now', score: 2 },
            { value: '3', label: 'Not at all', score: 3 },
          ],
        },
        {
          id: 'epds_q2',
          label: '2. I have looked forward with enjoyment to things',
          type: 'choice',
          options: [
            { value: '0', label: 'As much as I ever did', score: 0 },
            { value: '1', label: 'Rather less than I used to', score: 1 },
            { value: '2', label: 'Definitely less than I used to', score: 2 },
            { value: '3', label: 'Hardly at all', score: 3 },
          ],
        },
        {
          id: 'epds_q3',
          label: '3. I have blamed myself unnecessarily when things went wrong',
          type: 'choice',
          options: [
            { value: '3', label: 'Yes, most of the time', score: 3 },
            { value: '2', label: 'Yes, some of the time', score: 2 },
            { value: '1', label: 'Not very often', score: 1 },
            { value: '0', label: 'No, never', score: 0 },
          ],
        },
        {
          id: 'epds_q4',
          label: '4. I have been anxious or worried for no good reason',
          type: 'choice',
          options: [
            { value: '0', label: 'No, not at all', score: 0 },
            { value: '1', label: 'Hardly ever', score: 1 },
            { value: '2', label: 'Yes, sometimes', score: 2 },
            { value: '3', label: 'Yes, very often', score: 3 },
          ],
        },
        {
          id: 'epds_q5',
          label: '5. I have felt scared or panicky for no very good reason',
          type: 'choice',
          options: [
            { value: '3', label: 'Yes, quite a lot', score: 3 },
            { value: '2', label: 'Yes, sometimes', score: 2 },
            { value: '1', label: 'No, not much', score: 1 },
            { value: '0', label: 'No, not at all', score: 0 },
          ],
        },
        {
          id: 'epds_q6',
          label: '6. Things have been getting on top of me',
          type: 'choice',
          options: [
            {
              value: '3',
              label: 'Yes, most of the time I haven’t been able to cope at all',
              score: 3,
            },
            {
              value: '2',
              label: 'Yes, sometimes I haven’t been coping as well as usual',
              score: 2,
            },
            {
              value: '1',
              label: 'No, most of the time I have coped quite well',
              score: 1,
            },
            {
              value: '0',
              label: 'No, I have been coping as well as ever',
              score: 0,
            },
          ],
        },
        {
          id: 'epds_q7',
          label: '7. I have been so unhappy that I have had difficulty sleeping',
          type: 'choice',
          options: [
            { value: '3', label: 'Yes, most of the time', score: 3 },
            { value: '2', label: 'Yes, sometimes', score: 2 },
            { value: '1', label: 'Not very often', score: 1 },
            { value: '0', label: 'No, not at all', score: 0 },
          ],
        },
        {
          id: 'epds_q8',
          label: '8. I have felt sad or miserable',
          type: 'choice',
          options: [
            { value: '3', label: 'Yes, most of the time', score: 3 },
            { value: '2', label: 'Yes, quite often', score: 2 },
            { value: '1', label: 'Not very often', score: 1 },
            { value: '0', label: 'No, not at all', score: 0 },
          ],
        },
        {
          id: 'epds_q9',
          label: '9. I have been so unhappy that I have been crying',
          type: 'choice',
          options: [
            { value: '3', label: 'Yes, most of the time', score: 3 },
            { value: '2', label: 'Yes, quite often', score: 2 },
            { value: '1', label: 'Only occasionally', score: 1 },
            { value: '0', label: 'No, never', score: 0 },
          ],
        },
        {
          id: 'epds_q10',
          label: '10. The thought of harming myself has occurred to me',
          helperText:
            'If you are having thoughts of harming yourself or your baby, immediate caring support is available via 911, 9-8-8 (call or text), or Health811.',
          type: 'choice',
          urgentCategory: 'mental_health',
          options: [
            {
              value: '3',
              label: 'Yes, quite often',
              score: 3,
              urgent: true,
              urgentCategory: 'mental_health',
            },
            {
              value: '2',
              label: 'Sometimes',
              score: 2,
              urgent: true,
              urgentCategory: 'mental_health',
            },
            {
              value: '1',
              label: 'Hardly ever',
              score: 1,
              urgent: true,
              urgentCategory: 'mental_health',
            },
            { value: '0', label: 'Never', score: 0 },
          ],
        },
      ],
    },
  ],
};

export const SEPSIS_SCREEN_QUESTIONNAIRE: QuestionnaireTemplate = {
  id: SEPSIS_QUESTIONNAIRE_ID,
  clinicId: DEFAULT_CLINIC_ID,
  slug: 'postpartum-sepsis-screen-v1',
  title: 'Postpartum Infection & Sepsis Symptom Check',
  description:
    'Focused clickable infection screening checklist for mothers reporting fever, chills, incision drainage, or worsening pain.',
  version: '1.0',
  category: 'screening',
  source: 'built_in',
  isDefault: false,
  isActive: true,
  scoringMode: 'none',
  sections: [
    {
      id: 'sepsis_vitals',
      tagLabel: 'Infection / Sepsis',
      title: 'Temperature, Breathing & General Signs',
      questions: [
        {
          id: 'sepsisFeverOrCold',
          label:
            'Temperature of 38°C (100.4°F) or higher, OR feeling unusually cold (< 36°C)?',
          type: 'boolean',
          urgent: true,
          urgentCategory: 'physical',
        },
        {
          id: 'sepsisShakingChills',
          label: 'Uncontrollable shaking chills (rigors) or severe muscle aches?',
          type: 'boolean',
        },
        {
          id: 'sepsisFastHeartOrBreath',
          label: 'Rapid heartbeat at rest or unusually fast / labored breathing?',
          type: 'boolean',
          urgent: true,
          urgentCategory: 'physical',
        },
        {
          id: 'sepsisConfusionDizziness',
          label: 'New confusion, extreme drowsiness, or feeling faint when standing?',
          type: 'boolean',
          urgent: true,
          urgentCategory: 'physical',
        },
      ],
    },
    {
      id: 'sepsis_source',
      tagLabel: 'Infection Source',
      title: 'Localized Infection Signs',
      questions: [
        {
          id: 'sepsisWoundDrainage',
          label:
            'Spreading redness, heat, pus, or worsening pain at an incision or perineal tear?',
          type: 'boolean',
        },
        {
          id: 'sepsisFoulLochia',
          label: 'Foul-smelling vaginal discharge or worsening lower belly tenderness?',
          type: 'boolean',
        },
        {
          id: 'sepsisUrinaryPain',
          label: 'Pain or burning when urinating, or flank/lower back pain?',
          type: 'boolean',
        },
        {
          id: 'sepsisBreastInflammation',
          label: 'Hot, red, painful breast area with flu-like symptoms?',
          type: 'boolean',
        },
      ],
    },
  ],
};

export const BUILT_IN_QUESTIONNAIRES: QuestionnaireTemplate[] = [
  DEFAULT_QUESTIONNAIRE,
  EPDS_QUESTIONNAIRE,
  SEPSIS_SCREEN_QUESTIONNAIRE,
];
