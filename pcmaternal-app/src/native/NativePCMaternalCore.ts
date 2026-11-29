import { TurboModule, TurboModuleRegistry } from 'react-native';
import type {
  AnswerMap,
  DiffItem,
  QuestionnaireTemplate,
  SubmissionRecordModel,
} from '../types/models';

export interface NativeQuestionAnswer {
  questionId: string;
  questionText: string;
  sectionId: string;
  isUrgentFlag: boolean;
  isScale: boolean;
  scaleValue: number;
  scaleMax: number;
  boolValue: boolean;
}

export interface NativeSubmissionRecord {
  responseId: string;
  patientId: string;
  checkpointLabel: string;
  authoredIso8601: string;
  verbatimComment: string;
  patientCallRequested: boolean;
  answers: NativeQuestionAnswer[];
}

export interface Spec extends TurboModule {
  computeSubmissionDiff(previousJson: string, currentJson: string): string;
  hasUrgentWarningSign(currentJson: string): boolean;
  computeIntegrityHash(currentJson: string): string;
  toFhirQuestionnaireResponseJson(currentJson: string, questionnaireId: string): string;
}

// Will resolve to the C++17 JSI TurboModule when compiled natively (`expo prebuild`),
// and return null in Expo Go / React Native Web where we run the canonical identical fallback.
const NativeModule: Spec | null = (() => {
  try {
    return TurboModuleRegistry.get<Spec>('NativePCMaternalCore') ?? null;
  } catch {
    return null;
  }
})();

// -----------------------------------------------------------------------------
// Pure TypeScript FIPS 180-4 SHA-256 (100% deterministic parity with PCMaternalCore.cpp)
// -----------------------------------------------------------------------------
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function utf8Encode(str: string): Uint8Array {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str);
  }
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c < 0x80) {
      bytes.push(c);
    } else if (c < 0x800) {
      bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
      const c2 = str.charCodeAt(++i);
      const cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
      bytes.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f),
        0x80 | (cp & 0x3f)
      );
    } else {
      bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
  }
  return new Uint8Array(bytes);
}

function sha256HexSync(input: string): string {
  const bytes = utf8Encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  const high = Math.floor(bitLen / 0x100000000);
  const low = bitLen >>> 0;
  view.setUint32(paddedLen - 8, high, false);
  view.setUint32(paddedLen - 4, low, false);

  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((word) => word.toString(16).padStart(8, '0'))
    .join('');
}

export function buildNativeSubmissionRecord(
  submission: Pick<
    SubmissionRecordModel,
    'id' | 'patientId' | 'checkpointLabel' | 'authored' | 'verbatimComment' | 'patientCallRequested' | 'answers'
  >,
  questionnaire: QuestionnaireTemplate
): NativeSubmissionRecord {
  const flatAnswers: NativeQuestionAnswer[] = [];
  const seen = new Set<string>();

  for (const sec of questionnaire.sections) {
    for (const q of sec.questions) {
      seen.add(q.id);
      const raw = submission.answers[q.id];
      const isScale = q.type === 'scale';
      flatAnswers.push({
        questionId: q.id,
        questionText: q.label,
        sectionId: sec.id,
        isUrgentFlag: Boolean(q.urgent),
        isScale,
        scaleValue: isScale ? Number(raw ?? q.min ?? 0) : 0,
        scaleMax: isScale ? q.max ?? 10 : 10,
        boolValue: !isScale ? Boolean(raw) : false,
      });
    }
  }

  // Include any extra answer keys not in current template
  for (const [key, val] of Object.entries(submission.answers)) {
    if (seen.has(key)) continue;
    const isScale = typeof val === 'number';
    flatAnswers.push({
      questionId: key,
      questionText: key,
      sectionId: 'general',
      isUrgentFlag: false,
      isScale,
      scaleValue: isScale ? val : 0,
      scaleMax: 10,
      boolValue: !isScale ? Boolean(val) : false,
    });
  }

  return {
    responseId: submission.id,
    patientId: submission.patientId,
    checkpointLabel: submission.checkpointLabel,
    authoredIso8601: submission.authored,
    verbatimComment: submission.verbatimComment,
    patientCallRequested: submission.patientCallRequested,
    answers: flatAnswers,
  };
}

export const PCMaternalCoreBridge = {
  isNativeJsiActive(): boolean {
    return NativeModule !== null;
  },

  computeSubmissionDiff(
    previous: NativeSubmissionRecord,
    current: NativeSubmissionRecord
  ): DiffItem[] {
    if (NativeModule) {
      return JSON.parse(
        NativeModule.computeSubmissionDiff(JSON.stringify(previous), JSON.stringify(current))
      );
    }

    const prevMap = new Map<string, NativeQuestionAnswer>();
    for (const a of previous.answers) {
      prevMap.set(a.questionId, a);
    }

    const diffs: DiffItem[] = [];
    for (const cur of current.answers) {
      const prev = prevMap.get(cur.questionId);
      if (!prev) continue;

      if (cur.isScale) {
        if (cur.scaleValue === prev.scaleValue) continue;
        let label = '';
        if (cur.questionId === 'painScore') {
          label = cur.scaleValue > prev.scaleValue ? 'Pain increased' : 'Pain decreased';
        } else if (cur.questionId === 'moodScore') {
          label = cur.scaleValue < prev.scaleValue ? 'Well-being lowered' : 'Well-being improved';
        } else {
          const base = cur.questionText || cur.questionId;
          label = `${base} ${cur.scaleValue > prev.scaleValue ? 'increased' : 'decreased'}`;
        }
        diffs.push({
          label,
          detail: `Previously ${prev.scaleValue}/${prev.scaleMax} → Now ${cur.scaleValue}/${cur.scaleMax}`,
        });
      } else if (cur.boolValue && !prev.boolValue) {
        let label = '';
        switch (cur.questionId) {
          case 'persistentHeadache':
            label = 'New persistent headache';
            break;
          case 'incisionConcern':
            label = 'New incision/perineal concern';
            break;
          case 'bleedingIncrease':
            label = 'New bleeding increase';
            break;
          case 'visionChanges':
            label = 'New vision changes';
            break;
          case 'chestPainBreathing':
            label = 'New chest pain / breathing sign';
            break;
          case 'heavyBleedingPad':
            label = 'New heavy bleeding sign';
            break;
          case 'feedingConcern':
            label = 'New feeding concern';
            break;
          default:
            label = `New: ${cur.questionText || cur.questionId}`;
        }
        diffs.push({ label, detail: 'Previously No → Now Yes' });
      }
    }

    return diffs;
  },

  hasUrgentWarningSign(current: NativeSubmissionRecord): boolean {
    if (NativeModule) {
      return NativeModule.hasUrgentWarningSign(JSON.stringify(current));
    }
    return current.answers.some((a) => a.isUrgentFlag && !a.isScale && a.boolValue);
  },

  computeIntegrityHash(current: NativeSubmissionRecord): string {
    if (NativeModule) {
      return NativeModule.computeIntegrityHash(JSON.stringify(current));
    }
    const sorted = [...current.answers].sort((a, b) => a.questionId.localeCompare(b.questionId));
    const answerStr = sorted
      .map((a) => `${a.questionId}:${a.isScale ? a.scaleValue : a.boolValue ? 'true' : 'false'}`)
      .join('|');

    const canonical =
      `patientId=${current.patientId}\n` +
      `authored=${current.authoredIso8601}\n` +
      `checkpoint=${current.checkpointLabel}\n` +
      `callRequested=${current.patientCallRequested ? 'true' : 'false'}\n` +
      `verbatimComment=${current.verbatimComment}\n` +
      `answers=${answerStr}`;

    return sha256HexSync(canonical);
  },

  toFhirQuestionnaireResponseJson(
    current: NativeSubmissionRecord,
    questionnaireId: string,
    selectedTags: string[] = []
  ): string {
    if (NativeModule) {
      return NativeModule.toFhirQuestionnaireResponseJson(
        JSON.stringify(current),
        questionnaireId
      );
    }

    const integrityHash = this.computeIntegrityHash(current);
    const submissionType = current.checkpointLabel.includes('Concern')
      ? 'New Concern'
      : 'Scheduled Check-In';

    const sectionOrder: string[] = [];
    const grouped = new Map<string, NativeQuestionAnswer[]>();
    for (const ans of current.answers) {
      const secId = ans.sectionId || 'general';
      if (!grouped.has(secId)) {
        sectionOrder.push(secId);
        grouped.set(secId, []);
      }
      grouped.get(secId)!.push(ans);
    }

    const sectionTitles: Record<string, string> = {
      physical: 'Physical Recovery & Pain',
      neuro_bp: 'Headache & Blood Pressure',
      wellbeing: 'Emotional Well-Being & Rest',
      feeding: 'Feeding & Lactation',
      urgent_safety: 'Urgent Warning Signs',
    };

    const fhir = {
      resourceType: 'QuestionnaireResponse',
      ...(current.responseId ? { id: current.responseId } : {}),
      status: 'completed',
      questionnaire: `Questionnaire/${questionnaireId}`,
      subject: { reference: `Patient/${current.patientId}` },
      authored: current.authoredIso8601,
      extension: [
        {
          url: 'https://pcmaternal.ca/fhir/StructureDefinition/submission-type',
          valueString: submissionType,
        },
        {
          url: 'https://pcmaternal.ca/fhir/StructureDefinition/checkpoint-label',
          valueString: current.checkpointLabel,
        },
        {
          url: 'https://pcmaternal.ca/fhir/StructureDefinition/patient-call-requested',
          valueBoolean: current.patientCallRequested,
        },
        {
          url: 'https://pcmaternal.ca/fhir/StructureDefinition/integrity-sha256',
          valueString: integrityHash,
        },
        {
          url: 'https://pcmaternal.ca/fhir/StructureDefinition/selected-tags',
          valueString: JSON.stringify(selectedTags),
        },
      ],
      item: [
        ...sectionOrder.map((secId) => ({
          linkId: secId,
          text: sectionTitles[secId] ?? secId,
          item: (grouped.get(secId) ?? []).map((q) => ({
            linkId: q.questionId,
            text: q.questionText,
            answer: [q.isScale ? { valueInteger: q.scaleValue } : { valueBoolean: q.boolValue }],
          })),
        })),
        {
          linkId: 'verbatimComment',
          text: "Patient's Written Notes",
          answer: [{ valueString: current.verbatimComment }],
        },
      ],
    };

    return JSON.stringify(fhir, null, 2);
  },
};

export function checkAnswersHaveUrgentFlag(
  answers: AnswerMap,
  questionnaire: QuestionnaireTemplate
): boolean {
  for (const sec of questionnaire.sections) {
    for (const q of sec.questions) {
      if (q.urgent && answers[q.id] === true) return true;
    }
  }
  return false;
}
