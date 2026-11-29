import type {
  AnswerMap,
  AnswerValue,
  EnableWhenCondition,
  EnableWhenOperator,
  QuestionItem,
  QuestionOption,
  QuestionnaireCategory,
  QuestionnaireScoringMode,
  QuestionnaireSection,
  QuestionnaireSource,
  QuestionnaireTemplate,
  QuestionType,
  UrgentCategory,
  UrgentEvaluationResult,
} from '../types/models';

const VALID_QUESTION_TYPES: ReadonlySet<QuestionType> = new Set([
  'boolean',
  'scale',
  'choice',
  'multi_select',
]);

const VALID_OPERATORS: ReadonlySet<EnableWhenOperator> = new Set([
  '=',
  '!=',
  '>',
  '>=',
  '<',
  '<=',
]);

function compareOrdered(
  actual: number,
  expected: number,
  operator: EnableWhenOperator
): boolean {
  switch (operator) {
    case '=':
      return actual === expected;
    case '!=':
      return actual !== expected;
    case '>':
      return actual > expected;
    case '>=':
      return actual >= expected;
    case '<':
      return actual < expected;
    case '<=':
      return actual <= expected;
  }
}

export function evaluateEnableWhenCondition(
  cond: EnableWhenCondition,
  answers: AnswerMap
): boolean {
  const actual: AnswerValue | undefined = answers[cond.questionId];
  if (actual === undefined) {
    return cond.operator === '!=' ? true : false;
  }

  if (typeof cond.answerBoolean === 'boolean') {
    const actualBool = Boolean(actual);
    if (cond.operator === '=') return actualBool === cond.answerBoolean;
    if (cond.operator === '!=') return actualBool !== cond.answerBoolean;
    return false;
  }

  if (typeof cond.answerNumber === 'number') {
    const actualNum = typeof actual === 'number' ? actual : Number(actual);
    if (Number.isNaN(actualNum)) return false;
    return compareOrdered(actualNum, cond.answerNumber, cond.operator);
  }

  if (typeof cond.answerString === 'string') {
    if (Array.isArray(actual)) {
      const hasMatch = actual.includes(cond.answerString);
      if (cond.operator === '=') return hasMatch;
      if (cond.operator === '!=') return !hasMatch;
      return false;
    }
    const actualStr = String(actual);
    if (cond.operator === '=') return actualStr === cond.answerString;
    if (cond.operator === '!=') return actualStr !== cond.answerString;
    return false;
  }

  return false;
}

export function isQuestionVisible(
  question: QuestionItem,
  answers: AnswerMap
): boolean {
  if (!question.enableWhen || question.enableWhen.length === 0) {
    return true;
  }
  const behavior = question.enableBehavior ?? 'all';
  if (behavior === 'any') {
    return question.enableWhen.some((cond) =>
      evaluateEnableWhenCondition(cond, answers)
    );
  }
  return question.enableWhen.every((cond) =>
    evaluateEnableWhenCondition(cond, answers)
  );
}

/**
 * Strips answers belonging to conditional questions whose parent enableWhen
 * condition is currently false so nurses never receive stale hidden answers.
 */
export function pruneHiddenAnswers(
  questionnaire: QuestionnaireTemplate,
  answers: AnswerMap
): AnswerMap {
  const result: AnswerMap = {};
  const questionById = new Map<string, QuestionItem>();

  for (const sec of questionnaire.sections) {
    for (const q of sec.questions) {
      questionById.set(q.id, q);
    }
  }

  // Iteratively settle visibility in case of multi-level chains (A -> B -> C)
  const working: AnswerMap = { ...answers };
  let changed = true;
  let guard = 0;
  while (changed && guard < 10) {
    changed = false;
    guard++;
    for (const [id, q] of questionById.entries()) {
      if (id in working && !isQuestionVisible(q, working)) {
        delete working[id];
        changed = true;
      }
    }
  }

  for (const [key, value] of Object.entries(working)) {
    const q = questionById.get(key);
    if (!q || isQuestionVisible(q, working)) {
      result[key] = value;
    }
  }

  return result;
}

/**
 * Evaluates both boolean urgent flags (e.g., visionChanges, thoughtsOfHarm)
 * and choice/multi_select urgent options (e.g., EPDS Question 10), ignoring
 * any conditional questions that are currently hidden.
 */
export function evaluateQuestionnaireUrgentFlags(
  answers: AnswerMap,
  questionnaire: QuestionnaireTemplate
): UrgentEvaluationResult {
  const visibleAnswers = pruneHiddenAnswers(questionnaire, answers);
  const triggeredQuestionIds: string[] = [];
  let hasPhysicalUrgent = false;
  let hasMentalHealthUrgent = false;

  const markUrgent = (questionId: string, category?: UrgentCategory) => {
    if (!triggeredQuestionIds.includes(questionId)) {
      triggeredQuestionIds.push(questionId);
    }
    if (category === 'mental_health') {
      hasMentalHealthUrgent = true;
    } else {
      hasPhysicalUrgent = true;
    }
  };

  for (const sec of questionnaire.sections) {
    for (const q of sec.questions) {
      if (!isQuestionVisible(q, visibleAnswers)) continue;
      const val = visibleAnswers[q.id];
      if (val === undefined) continue;

      if (q.type === 'boolean' && q.urgent && val === true) {
        markUrgent(q.id, q.urgentCategory);
      } else if (q.type === 'choice' && typeof val === 'string' && q.options) {
        const matched = q.options.find((opt) => opt.value === val);
        if (matched?.urgent) {
          markUrgent(q.id, matched.urgentCategory ?? q.urgentCategory);
        }
      } else if (q.type === 'multi_select' && Array.isArray(val) && q.options) {
        for (const selectedVal of val) {
          const matched = q.options.find((opt) => opt.value === selectedVal);
          if (matched?.urgent) {
            markUrgent(q.id, matched.urgentCategory ?? q.urgentCategory);
          }
        }
      }
    }
  }

  return {
    hasUrgent: triggeredQuestionIds.length > 0,
    hasPhysicalUrgent,
    hasMentalHealthUrgent,
    triggeredQuestionIds,
  };
}

/**
 * Computes raw informational sum for validated screening instruments like EPDS.
 * Returns null for non-scored questionnaires (e.g., default recovery check-in).
 */
export function computeQuestionnaireScore(
  answers: AnswerMap,
  questionnaire: QuestionnaireTemplate
): number | null {
  if (questionnaire.scoringMode !== 'sum') {
    return null;
  }

  const visibleAnswers = pruneHiddenAnswers(questionnaire, answers);
  let total = 0;
  let counted = 0;

  for (const sec of questionnaire.sections) {
    for (const q of sec.questions) {
      if (!isQuestionVisible(q, visibleAnswers)) continue;
      const val = visibleAnswers[q.id];
      if (val === undefined) continue;

      if (q.type === 'choice' && typeof val === 'string' && q.options) {
        const opt = q.options.find((o) => o.value === val);
        if (typeof opt?.score === 'number') {
          total += opt.score;
          counted++;
        }
      } else if (q.type === 'multi_select' && Array.isArray(val) && q.options) {
        for (const v of val) {
          const opt = q.options.find((o) => o.value === v);
          if (typeof opt?.score === 'number') {
            total += opt.score;
            counted++;
          }
        }
      } else if (q.type === 'scale' && typeof val === 'number') {
        total += val;
        counted++;
      }
    }
  }

  return counted > 0 ? total : 0;
}

export function getInitialAnswersForQuestionnaire(
  questionnaire: QuestionnaireTemplate
): AnswerMap {
  const initial: AnswerMap = {};
  for (const sec of questionnaire.sections) {
    for (const q of sec.questions) {
      if (q.enableWhen && q.enableWhen.length > 0) continue;
      if (q.type === 'boolean') {
        initial[q.id] = false;
      } else if (q.type === 'scale') {
        initial[q.id] = q.min ?? 0;
      } else if (q.type === 'multi_select') {
        initial[q.id] = [];
      }
    }
  }
  return initial;
}

export function formatAnswerForDisplay(
  question: QuestionItem,
  value: AnswerValue | undefined
): string {
  if (value === undefined) return '—';
  if (question.type === 'boolean') {
    return value === true ? 'Yes' : 'No';
  }
  if (question.type === 'scale') {
    return `${Number(value)} / ${question.max ?? 10}`;
  }
  if (question.type === 'choice' && typeof value === 'string') {
    const opt = question.options?.find((o) => o.value === value);
    if (!opt) return value;
    return typeof opt.score === 'number' ? `${opt.label} (${opt.score})` : opt.label;
  }
  if (question.type === 'multi_select' && Array.isArray(value)) {
    if (value.length === 0) return 'None selected';
    return value
      .map((v) => question.options?.find((o) => o.value === v)?.label ?? v)
      .join(', ');
  }
  return String(value);
}

// -----------------------------------------------------------------------------
// Clinician Form Upload Parser & Validator (HL7 FHIR R4 Questionnaire & JSON)
// -----------------------------------------------------------------------------

export type ParseQuestionnaireResult =
  | { ok: true; template: QuestionnaireTemplate }
  | { ok: false; errors: string[] };

function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || `custom-form-${Date.now()}`;
}

function getExtension(extensions: unknown, suffix: string): any | undefined {
  if (!Array.isArray(extensions)) return undefined;
  return extensions.find(
    (e: any) => typeof e?.url === 'string' && e.url.endsWith(suffix)
  );
}

function parseFhirEnableWhen(rawList: unknown): EnableWhenCondition[] | undefined {
  if (!Array.isArray(rawList) || rawList.length === 0) return undefined;
  const conditions: EnableWhenCondition[] = [];

  for (const ew of rawList) {
    if (!ew || typeof ew.question !== 'string') continue;
    const op = (ew.operator ?? '=') as EnableWhenOperator;
    if (!VALID_OPERATORS.has(op)) continue;

    const cond: EnableWhenCondition = {
      questionId: ew.question,
      operator: op,
    };

    if (typeof ew.answerBoolean === 'boolean') {
      cond.answerBoolean = ew.answerBoolean;
    } else if (typeof ew.answerInteger === 'number') {
      cond.answerNumber = ew.answerInteger;
    } else if (typeof ew.answerDecimal === 'number') {
      cond.answerNumber = ew.answerDecimal;
    } else if (typeof ew.answerString === 'string') {
      cond.answerString = ew.answerString;
    } else if (ew.answerCoding && typeof ew.answerCoding.code === 'string') {
      cond.answerString = ew.answerCoding.code;
    } else {
      continue;
    }

    conditions.push(cond);
  }

  return conditions.length > 0 ? conditions : undefined;
}

function parseFhirQuestionItem(qItem: any): QuestionItem {
  const urgent = Boolean(
    getExtension(qItem.extension, 'urgent-warning')?.valueBoolean
  );
  const urgentCatRaw = getExtension(
    qItem.extension,
    'urgent-category'
  )?.valueString;
  const urgentCategory: UrgentCategory | undefined =
    urgentCatRaw === 'mental_health' || urgentCatRaw === 'physical'
      ? urgentCatRaw
      : undefined;
  const helperText = getExtension(qItem.extension, 'helper-text')?.valueString;
  const minVal = getExtension(qItem.extension, 'minValue')?.valueInteger;
  const maxVal = getExtension(qItem.extension, 'maxValue')?.valueInteger;
  const minLabel = getExtension(qItem.extension, 'min-label')?.valueString;
  const maxLabel = getExtension(qItem.extension, 'max-label')?.valueString;

  let type: QuestionType = 'boolean';
  if (qItem.type === 'integer' || qItem.type === 'decimal') {
    type = 'scale';
  } else if (qItem.type === 'choice' || qItem.type === 'open-choice') {
    type = qItem.repeats === true ? 'multi_select' : 'choice';
  } else if (qItem.type === 'boolean') {
    type = 'boolean';
  }

  const options: QuestionOption[] | undefined = Array.isArray(qItem.answerOption)
    ? qItem.answerOption.map((opt: any, idx: number) => {
        const coding = opt.valueCoding;
        const value =
          typeof coding?.code === 'string'
            ? coding.code
            : typeof opt.valueString === 'string'
            ? opt.valueString
            : typeof opt.valueInteger === 'number'
            ? String(opt.valueInteger)
            : `opt_${idx}`;
        const label =
          typeof coding?.display === 'string'
            ? coding.display
            : typeof opt.valueString === 'string'
            ? opt.valueString
            : value;
        const ordinalScore =
          getExtension(opt.extension, 'ordinalValue')?.valueDecimal ??
          getExtension(opt.extension, 'ordinalValue')?.valueInteger;
        const optUrgent = Boolean(
          getExtension(opt.extension, 'urgent-warning')?.valueBoolean
        );
        const optUrgentCat = getExtension(
          opt.extension,
          'urgent-category'
        )?.valueString;

        return {
          value,
          label,
          ...(typeof ordinalScore === 'number' ? { score: ordinalScore } : {}),
          ...(optUrgent ? { urgent: true } : {}),
          ...(optUrgentCat === 'mental_health' || optUrgentCat === 'physical'
            ? { urgentCategory: optUrgentCat }
            : {}),
        };
      })
    : undefined;

  const enableWhen = parseFhirEnableWhen(qItem.enableWhen);
  const enableBehavior =
    qItem.enableBehavior === 'any' || qItem.enableBehavior === 'all'
      ? qItem.enableBehavior
      : undefined;

  return {
    id: String(qItem.linkId ?? ''),
    label: String(qItem.text ?? ''),
    ...(helperText ? { helperText } : {}),
    type,
    ...(type === 'scale'
      ? {
          min: typeof minVal === 'number' ? minVal : 0,
          max: typeof maxVal === 'number' ? maxVal : 10,
          ...(minLabel ? { minLabel } : {}),
          ...(maxLabel ? { maxLabel } : {}),
        }
      : {}),
    ...(options && options.length > 0 ? { options } : {}),
    ...(urgent ? { urgent: true } : {}),
    ...(urgentCategory ? { urgentCategory } : {}),
    ...(enableWhen ? { enableWhen } : {}),
    ...(enableBehavior ? { enableBehavior } : {}),
  };
}

export function parseFhirQuestionnaireResource(
  resource: any,
  fallbackClinicId: string
): QuestionnaireTemplate {
  const clinicRef = String(resource?.publisher ?? '').replace('Organization/', '');
  const clinicId = clinicRef || fallbackClinicId;

  const categoryRaw = getExtension(resource?.extension, 'form-category')?.valueString;
  const category: QuestionnaireCategory =
    categoryRaw === 'default_checkin' ||
    categoryRaw === 'screening' ||
    categoryRaw === 'custom'
      ? categoryRaw
      : 'custom';

  const sourceRaw = getExtension(resource?.extension, 'form-source')?.valueString;
  const source: QuestionnaireSource =
    sourceRaw === 'built_in' ||
    sourceRaw === 'uploaded_fhir' ||
    sourceRaw === 'uploaded_json'
      ? sourceRaw
      : 'uploaded_fhir';

  const isDefault = Boolean(
    getExtension(resource?.extension, 'is-default-form')?.valueBoolean
  );

  const scoringRaw = getExtension(resource?.extension, 'scoring-mode')?.valueString;
  const scoringMode: QuestionnaireScoringMode =
    scoringRaw === 'sum' ? 'sum' : 'none';
  const maxScore = getExtension(resource?.extension, 'max-score')?.valueInteger;

  const rawItems = Array.isArray(resource?.item) ? resource.item : [];
  const hasGroupSections = rawItems.some(
    (it: any) => it?.type === 'group' || Array.isArray(it?.item)
  );

  const sections: QuestionnaireSection[] = hasGroupSections
    ? rawItems.map((sec: any, idx: number) => {
        const tagLabel =
          getExtension(sec.extension, 'tag-label')?.valueString ??
          sec.text ??
          `Section ${idx + 1}`;
        const secDescription = getExtension(
          sec.extension,
          'section-description'
        )?.valueString;
        const childQuestions: QuestionItem[] = Array.isArray(sec.item)
          ? sec.item.map(parseFhirQuestionItem)
          : [parseFhirQuestionItem(sec)];

        return {
          id: String(sec.linkId ?? `section_${idx + 1}`),
          title: String(sec.text ?? `Section ${idx + 1}`),
          tagLabel: String(tagLabel),
          ...(secDescription ? { description: String(secDescription) } : {}),
          questions: childQuestions,
        };
      })
    : [
        {
          id: 'general',
          title: String(resource?.title ?? 'Questions'),
          tagLabel: String(resource?.title ?? 'General'),
          questions: rawItems.map(parseFhirQuestionItem),
        },
      ];

  const title = String(resource?.title ?? 'Custom Clinic Questionnaire');
  const slug =
    getExtension(resource?.extension, 'form-slug')?.valueString ??
    (typeof resource?.name === 'string' && resource.name.trim()
      ? resource.name.trim()
      : slugify(title));

  return {
    id: String(resource?.id ?? `form-${Date.now()}`),
    clinicId,
    slug: String(slug),
    title,
    ...(typeof resource?.description === 'string' && resource.description
      ? { description: resource.description }
      : {}),
    version: String(resource?.version ?? '1.0'),
    category,
    source,
    isDefault,
    isActive: resource?.status !== 'retired',
    scoringMode,
    ...(typeof maxScore === 'number' ? { maxScore } : {}),
    sections,
  };
}

export function serializeQuestionnaireToFhir(
  template: QuestionnaireTemplate
): Record<string, unknown> {
  return {
    resourceType: 'Questionnaire',
    id: template.id,
    name: template.slug,
    status: template.isActive ? 'active' : 'retired',
    title: template.title,
    description: template.description ?? '',
    version: template.version,
    publisher: `Organization/${template.clinicId}`,
    extension: [
      {
        url: 'https://pcmaternal.ca/fhir/StructureDefinition/form-slug',
        valueString: template.slug,
      },
      {
        url: 'https://pcmaternal.ca/fhir/StructureDefinition/form-category',
        valueString: template.category,
      },
      {
        url: 'https://pcmaternal.ca/fhir/StructureDefinition/form-source',
        valueString: template.source,
      },
      {
        url: 'https://pcmaternal.ca/fhir/StructureDefinition/is-default-form',
        valueBoolean: template.isDefault,
      },
      {
        url: 'https://pcmaternal.ca/fhir/StructureDefinition/scoring-mode',
        valueString: template.scoringMode ?? 'none',
      },
      ...(typeof template.maxScore === 'number'
        ? [
            {
              url: 'https://pcmaternal.ca/fhir/StructureDefinition/max-score',
              valueInteger: template.maxScore,
            },
          ]
        : []),
    ],
    item: template.sections.map((sec) => ({
      linkId: sec.id,
      text: sec.title,
      type: 'group',
      extension: [
        {
          url: 'https://pcmaternal.ca/fhir/StructureDefinition/tag-label',
          valueString: sec.tagLabel,
        },
        ...(sec.description
          ? [
              {
                url: 'https://pcmaternal.ca/fhir/StructureDefinition/section-description',
                valueString: sec.description,
              },
            ]
          : []),
      ],
      item: sec.questions.map((q) => {
        const fhirType =
          q.type === 'scale'
            ? 'integer'
            : q.type === 'choice' || q.type === 'multi_select'
            ? 'choice'
            : 'boolean';

        return {
          linkId: q.id,
          text: q.label,
          type: fhirType,
          ...(q.type === 'multi_select' ? { repeats: true } : {}),
          ...(q.enableWhen && q.enableWhen.length > 0
            ? {
                enableBehavior: q.enableBehavior ?? 'all',
                enableWhen: q.enableWhen.map((ew) => ({
                  question: ew.questionId,
                  operator: ew.operator,
                  ...(typeof ew.answerBoolean === 'boolean'
                    ? { answerBoolean: ew.answerBoolean }
                    : typeof ew.answerNumber === 'number'
                    ? { answerInteger: ew.answerNumber }
                    : typeof ew.answerString === 'string'
                    ? { answerString: ew.answerString }
                    : {}),
                })),
              }
            : {}),
          ...(q.options && q.options.length > 0
            ? {
                answerOption: q.options.map((opt) => ({
                  valueCoding: {
                    code: opt.value,
                    display: opt.label,
                  },
                  extension: [
                    ...(typeof opt.score === 'number'
                      ? [
                          {
                            url: 'http://hl7.org/fhir/StructureDefinition/ordinalValue',
                            valueDecimal: opt.score,
                          },
                        ]
                      : []),
                    ...(opt.urgent
                      ? [
                          {
                            url: 'https://pcmaternal.ca/fhir/StructureDefinition/urgent-warning',
                            valueBoolean: true,
                          },
                        ]
                      : []),
                    ...(opt.urgentCategory
                      ? [
                          {
                            url: 'https://pcmaternal.ca/fhir/StructureDefinition/urgent-category',
                            valueString: opt.urgentCategory,
                          },
                        ]
                      : []),
                  ],
                })),
              }
            : {}),
          extension: [
            ...(q.urgent
              ? [
                  {
                    url: 'https://pcmaternal.ca/fhir/StructureDefinition/urgent-warning',
                    valueBoolean: true,
                  },
                ]
              : []),
            ...(q.urgentCategory
              ? [
                  {
                    url: 'https://pcmaternal.ca/fhir/StructureDefinition/urgent-category',
                    valueString: q.urgentCategory,
                  },
                ]
              : []),
            ...(q.helperText
              ? [
                  {
                    url: 'https://pcmaternal.ca/fhir/StructureDefinition/helper-text',
                    valueString: q.helperText,
                  },
                ]
              : []),
            ...(q.type === 'scale'
              ? [
                  {
                    url: 'http://hl7.org/fhir/StructureDefinition/minValue',
                    valueInteger: q.min ?? 0,
                  },
                  {
                    url: 'http://hl7.org/fhir/StructureDefinition/maxValue',
                    valueInteger: q.max ?? 10,
                  },
                  ...(q.minLabel
                    ? [
                        {
                          url: 'https://pcmaternal.ca/fhir/StructureDefinition/min-label',
                          valueString: q.minLabel,
                        },
                      ]
                    : []),
                  ...(q.maxLabel
                    ? [
                        {
                          url: 'https://pcmaternal.ca/fhir/StructureDefinition/max-label',
                          valueString: q.maxLabel,
                        },
                      ]
                    : []),
                ]
              : []),
          ],
        };
      }),
    })),
  };
}

export function validateQuestionnaireTemplate(
  template: QuestionnaireTemplate
): string[] {
  const errors: string[] = [];

  if (!template.title || !template.title.trim()) {
    errors.push('Questionnaire must have a non-empty title.');
  }

  if (!Array.isArray(template.sections) || template.sections.length === 0) {
    errors.push('Questionnaire must contain at least one section.');
    return errors;
  }

  const questionMap = new Map<string, QuestionItem>();
  const sectionIds = new Set<string>();

  for (let sIdx = 0; sIdx < template.sections.length; sIdx++) {
    const sec = template.sections[sIdx];
    if (!sec.id || !sec.id.trim()) {
      errors.push(`Section #${sIdx + 1} is missing an id.`);
    } else if (sectionIds.has(sec.id)) {
      errors.push(`Duplicate section id "${sec.id}".`);
    } else {
      sectionIds.add(sec.id);
    }

    if (!sec.title || !sec.title.trim()) {
      errors.push(`Section "${sec.id || sIdx + 1}" is missing a title.`);
    }

    if (!Array.isArray(sec.questions) || sec.questions.length === 0) {
      errors.push(`Section "${sec.title || sec.id}" must contain at least one question.`);
      continue;
    }

    for (let qIdx = 0; qIdx < sec.questions.length; qIdx++) {
      const q = sec.questions[qIdx];
      if (!q.id || !q.id.trim()) {
        errors.push(`Question #${qIdx + 1} in "${sec.title}" is missing an id.`);
        continue;
      }
      if (questionMap.has(q.id)) {
        errors.push(`Duplicate question id "${q.id}".`);
      } else {
        questionMap.set(q.id, q);
      }

      if (!q.label || !q.label.trim()) {
        errors.push(`Question "${q.id}" is missing a label.`);
      }

      if (!VALID_QUESTION_TYPES.has(q.type)) {
        errors.push(
          `Question "${q.id}" has unsupported type "${String(q.type)}".`
        );
      }

      if (q.type === 'choice' || q.type === 'multi_select') {
        if (!Array.isArray(q.options) || q.options.length < 2) {
          errors.push(
            `Question "${q.id}" (${q.type}) must provide at least 2 options.`
          );
        } else {
          const optVals = new Set<string>();
          for (const opt of q.options) {
            if (!opt.value || !opt.label) {
              errors.push(
                `Question "${q.id}" has an option missing value or label.`
              );
            } else if (optVals.has(opt.value)) {
              errors.push(
                `Question "${q.id}" has duplicate option value "${opt.value}".`
              );
            } else {
              optVals.add(opt.value);
            }
          }
        }
      }

      if (q.type === 'scale') {
        const min = q.min ?? 0;
        const max = q.max ?? 10;
        if (min >= max) {
          errors.push(
            `Scale question "${q.id}" must have min (${min}) < max (${max}).`
          );
        }
      }
    }
  }

  // Validate enableWhen targets & detect cycles via 3-color DFS
  const deps = new Map<string, string[]>();
  for (const [qId, q] of questionMap.entries()) {
    if (!q.enableWhen || q.enableWhen.length === 0) continue;
    const targets: string[] = [];
    for (const cond of q.enableWhen) {
      if (!questionMap.has(cond.questionId)) {
        errors.push(
          `Question "${qId}" enableWhen references unknown questionId "${cond.questionId}".`
        );
      } else if (cond.questionId === qId) {
        errors.push(`Question "${qId}" cannot depend on itself in enableWhen.`);
      } else {
        targets.push(cond.questionId);
      }
      if (!VALID_OPERATORS.has(cond.operator)) {
        errors.push(
          `Question "${qId}" has invalid enableWhen operator "${String(cond.operator)}".`
        );
      }
    }
    deps.set(qId, targets);
  }

  const state = new Map<string, 'visiting' | 'visited'>();
  const hasCycle = (node: string): boolean => {
    const s = state.get(node);
    if (s === 'visiting') return true;
    if (s === 'visited') return false;
    state.set(node, 'visiting');
    for (const next of deps.get(node) ?? []) {
      if (hasCycle(next)) return true;
    }
    state.set(node, 'visited');
    return false;
  };

  for (const qId of deps.keys()) {
    if (hasCycle(qId)) {
      errors.push(
        `Circular enableWhen dependency detected involving question "${qId}".`
      );
      break;
    }
  }

  return errors;
}

/**
 * Parses and validates either an HL7 FHIR R4 `Questionnaire` JSON document
 * or a simplified PCMaternal JSON form definition uploaded by a clinician.
 */
export function parseUploadedQuestionnaire(
  rawJsonText: string,
  clinicId: string
): ParseQuestionnaireResult {
  let parsed: any;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch (err) {
    return {
      ok: false,
      errors: [
        `Invalid JSON format: ${err instanceof Error ? err.message : 'Unable to parse file.'}`,
      ],
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      errors: ['Uploaded file must be a JSON object.'],
    };
  }

  let template: QuestionnaireTemplate;

  if (parsed.resourceType === 'Questionnaire') {
    template = {
      ...parseFhirQuestionnaireResource(parsed, clinicId),
      clinicId,
      source: 'uploaded_fhir',
      isDefault: false,
      isActive: true,
    };
  } else if (Array.isArray(parsed.sections)) {
    const title = typeof parsed.title === 'string' ? parsed.title.trim() : '';
    const sections: QuestionnaireSection[] = parsed.sections.map(
      (sec: any, sIdx: number) => ({
        id:
          typeof sec?.id === 'string' && sec.id.trim()
            ? sec.id.trim()
            : `section_${sIdx + 1}`,
        title:
          typeof sec?.title === 'string' && sec.title.trim()
            ? sec.title.trim()
            : `Section ${sIdx + 1}`,
        tagLabel:
          typeof sec?.tagLabel === 'string' && sec.tagLabel.trim()
            ? sec.tagLabel.trim()
            : typeof sec?.title === 'string' && sec.title.trim()
            ? sec.title.trim()
            : `Section ${sIdx + 1}`,
        ...(typeof sec?.description === 'string' && sec.description.trim()
          ? { description: sec.description.trim() }
          : {}),
        questions: Array.isArray(sec?.questions)
          ? sec.questions.map((q: any) => ({
              id: typeof q?.id === 'string' ? q.id.trim() : '',
              label: typeof q?.label === 'string' ? q.label.trim() : '',
              ...(typeof q?.helperText === 'string' && q.helperText.trim()
                ? { helperText: q.helperText.trim() }
                : {}),
              type: (q?.type ?? 'boolean') as QuestionType,
              ...(typeof q?.min === 'number' ? { min: q.min } : {}),
              ...(typeof q?.max === 'number' ? { max: q.max } : {}),
              ...(typeof q?.minLabel === 'string' ? { minLabel: q.minLabel } : {}),
              ...(typeof q?.maxLabel === 'string' ? { maxLabel: q.maxLabel } : {}),
              ...(Array.isArray(q?.options) ? { options: q.options } : {}),
              ...(q?.urgent ? { urgent: true } : {}),
              ...(q?.urgentCategory === 'mental_health' ||
              q?.urgentCategory === 'physical'
                ? { urgentCategory: q.urgentCategory }
                : {}),
              ...(Array.isArray(q?.enableWhen) ? { enableWhen: q.enableWhen } : {}),
              ...(q?.enableBehavior === 'any' || q?.enableBehavior === 'all'
                ? { enableBehavior: q.enableBehavior }
                : {}),
            }))
          : [],
      })
    );

    const scoringMode: QuestionnaireScoringMode =
      parsed.scoringMode === 'sum' ? 'sum' : 'none';
    const category: QuestionnaireCategory =
      parsed.category === 'screening' ? 'screening' : 'custom';

    template = {
      id:
        typeof parsed.id === 'string' && parsed.id.trim()
          ? parsed.id.trim()
          : `form-${Date.now()}`,
      clinicId,
      slug:
        typeof parsed.slug === 'string' && parsed.slug.trim()
          ? parsed.slug.trim()
          : slugify(title),
      title,
      ...(typeof parsed.description === 'string' && parsed.description.trim()
        ? { description: parsed.description.trim() }
        : {}),
      version:
        typeof parsed.version === 'string' && parsed.version.trim()
          ? parsed.version.trim()
          : '1.0',
      category,
      source: 'uploaded_json',
      isDefault: false,
      isActive: true,
      scoringMode,
      ...(typeof parsed.maxScore === 'number' ? { maxScore: parsed.maxScore } : {}),
      sections,
    };
  } else {
    return {
      ok: false,
      errors: [
        'Unrecognized form format. Upload either an HL7 FHIR R4 Questionnaire JSON ("resourceType": "Questionnaire") or a PCMaternal JSON object with a "sections" array.',
      ],
    };
  }

  const validationErrors = validateQuestionnaireTemplate(template);
  if (validationErrors.length > 0) {
    return { ok: false, errors: validationErrors };
  }

  return { ok: true, template };
}
