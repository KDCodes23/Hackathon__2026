import { jsPDF } from 'jspdf';
import {
  localizeDeliveryType,
  localizeQuestionnaire,
  type AppLanguage,
} from '../i18n/translations';
import type {
  PatientProfile,
  QuestionnaireTemplate,
  SubmissionRecordModel,
} from '../types/models';
import { formatAnswerForDisplay } from './questionnaireParser';

const NAVY: [number, number, number] = [23, 34, 77];
const TEAL: [number, number, number] = [75, 124, 148];
const MUTED: [number, number, number] = [102, 113, 142];
const SURFACE: [number, number, number] = [244, 246, 253];
const BORDER: [number, number, number] = [213, 220, 235];
const AMBER_BG: [number, number, number] = [255, 251, 235];
const AMBER_TXT: [number, number, number] = [146, 64, 14];

/**
 * Normalizes typography characters outside WinAnsi/Latin-1 so jsPDF's built-in
 * Helvetica font renders English and French text crisply with zero garbled glyphs.
 */
function sanitizePdfText(input: string): string {
  return String(input ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2713/g, 'Yes')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ');
}

function buildSafeFilename(
  fullName: string,
  scope: 'latest' | 'all'
): string {
  const clean = fullName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const datePart = new Date().toISOString().slice(0, 10);
  const scopeTag = scope === 'latest' ? 'Latest' : 'All_Submissions';
  return `PCMaternal_${clean || 'Patient'}_${scopeTag}_${datePart}.pdf`;
}

export interface ExportPatientPdfParams {
  patient: PatientProfile;
  submissions: SubmissionRecordModel[];
  getQuestionnaireById: (id: string) => QuestionnaireTemplate;
  language: AppLanguage;
  scope?: 'latest' | 'all';
  /** Set false in automated Node tests to inspect the jsPDF doc without saving to browser */
  download?: boolean;
}

export interface ExportPatientPdfResult {
  filename: string;
  pageCount: number;
  doc: jsPDF;
}

export function exportPatientSummaryPdf({
  patient,
  submissions,
  getQuestionnaireById,
  language,
  scope = 'all',
  download = true,
}: ExportPatientPdfParams): ExportPatientPdfResult {
  const isFr = language === 'fr';
  const locale = isFr ? 'fr-CA' : 'en-CA';

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 54) {
      doc.addPage();
      y = margin;
    }
  };

  const drawWrapped = (
    text: string,
    x: number,
    maxWidth: number,
    lineHeight: number,
    fontSize: number,
    color: [number, number, number],
    fontStyle: 'normal' | 'bold' | 'italic' = 'normal'
  ) => {
    doc.setFont('helvetica', fontStyle);
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);
    const lines: string[] = doc.splitTextToSize(sanitizePdfText(text), maxWidth);
    for (const line of lines) {
      ensureSpace(lineHeight + 2);
      doc.text(line, x, y);
      y += lineHeight;
    }
  };

  // ---------------------------------------------------------------------------
  // 1. Top Clinical Header Banner
  // ---------------------------------------------------------------------------
  doc.setFillColor(...NAVY);
  doc.roundedRect(margin, y, contentWidth, 64, 8, 8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('PCMaternal', margin + 16, y + 26);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(215, 224, 244);
  doc.text(
    sanitizePdfText(
      scope === 'latest'
        ? isFr
          ? 'Résumé clinique post-partum - Dernier bilan soumis'
          : 'Postpartum Clinical Summary - Latest Submission'
        : isFr
        ? 'Résumé clinique post-partum - Tous les bilans soumis'
        : 'Postpartum Clinical Summary - All Questionnaire Submissions'
    ),
    margin + 16,
    y + 44
  );

  const generatedAt = new Date().toLocaleString(locale);
  doc.setFontSize(8.5);
  doc.text(
    sanitizePdfText(
      `${patient.clinicName}  |  ${isFr ? 'Généré le' : 'Generated'}: ${generatedAt}`
    ),
    pageWidth - margin - 16,
    y + 26,
    { align: 'right' }
  );
  doc.text(
    sanitizePdfText(isFr ? 'CONFIDENTIEL - LPRPS' : 'CONFIDENTIAL - PHIPA'),
    pageWidth - margin - 16,
    y + 44,
    { align: 'right' }
  );

  y += 80;

  // ---------------------------------------------------------------------------
  // 2. Patient Clinical Profile Summary Card
  // ---------------------------------------------------------------------------
  const profileRows: Array<[string, string]> = [
    [isFr ? 'Patiente' : 'Patient', patient.fullName],
    [
      isFr ? 'Date de naissance (mère / bébé)' : 'DOB (Mother / Baby)',
      `${patient.dob || 'N/A'}  /  ${patient.babyDob || patient.deliveryDate || 'N/A'}`,
    ],
    [
      isFr ? 'Accouchement' : 'Delivery',
      `${patient.deliveryDate} (${localizeDeliveryType(patient.deliveryType, language)} - ${
        isFr ? `Jour ${patient.postpartumDay}` : `Day ${patient.postpartumDay}`
      })`,
    ],
    [
      isFr ? 'Téléphone / Groupe sanguin' : 'Phone / Blood Type',
      `${patient.phone || 'N/A'}  |  ${patient.bloodType || 'Unknown'}`,
    ],
    [
      isFr ? 'Allergies' : 'Allergies',
      patient.allergies && patient.allergies.length > 0
        ? patient.allergies.join(', ')
        : isFr
        ? 'Aucune connue'
        : 'None known',
    ],
    [
      isFr ? 'Médicaments actuels' : 'Current Medications',
      patient.currentMedications || (isFr ? 'Aucun déclaré' : 'None reported'),
    ],
    [
      isFr ? 'Antécédents médicaux' : 'Health Conditions',
      patient.healthConditions || (isFr ? 'Aucun déclaré' : 'None reported'),
    ],
    [
      isFr ? 'Santé mentale' : 'Mental Health History',
      patient.mentalHealthHistory || (isFr ? 'Aucun déclaré' : 'None reported'),
    ],
    [
      isFr ? 'Antécédents familiaux' : 'Family History',
      patient.familyHistory || (isFr ? 'Aucun déclaré' : 'None reported'),
    ],
  ];

  // Calculate card height dynamically
  const labelColWidth = 148;
  const valColWidth = contentWidth - labelColWidth - 28;
  let profileBodyHeight = 24;
  const measuredRows = profileRows.map(([lbl, val]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const valLines: string[] = doc.splitTextToSize(sanitizePdfText(val), valColWidth);
    const h = Math.max(14, valLines.length * 12 + 3);
    profileBodyHeight += h;
    return { lbl, valLines, h };
  });

  ensureSpace(profileBodyHeight + 16);
  doc.setFillColor(...SURFACE);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(margin, y, contentWidth, profileBodyHeight + 10, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...NAVY);
  doc.text(
    sanitizePdfText(isFr ? 'PROFIL CLINIQUE DE LA PATIENTE' : 'PATIENT CLINICAL PROFILE'),
    margin + 12,
    y + 18
  );

  let py = y + 34;
  for (const row of measuredRows) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(sanitizePdfText(`${row.lbl}:`), margin + 12, py);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...NAVY);
    row.valLines.forEach((line, idx) => {
      doc.text(line, margin + 12 + labelColWidth, py + idx * 12);
    });
    py += row.h;
  }

  y += profileBodyHeight + 24;

  // ---------------------------------------------------------------------------
  // 3. Questionnaire Submissions Section
  // ---------------------------------------------------------------------------
  ensureSpace(32);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...NAVY);
  doc.text(
    sanitizePdfText(
      isFr
        ? `QUESTIONNAIRES SOUMIS (${submissions.length})`
        : `PATIENT QUESTIONNAIRE SUBMISSIONS (${submissions.length})`
    ),
    margin,
    y
  );
  y += 10;
  doc.setDrawColor(...TEAL);
  doc.setLineWidth(1.2);
  doc.line(margin, y, pageWidth - margin, y);
  doc.setLineWidth(0.6);
  y += 16;

  if (submissions.length === 0) {
    drawWrapped(
      isFr
        ? 'Aucun questionnaire soumis pour cette patiente.'
        : 'No questionnaire submissions recorded for this patient yet.',
      margin,
      contentWidth,
      14,
      10,
      MUTED,
      'italic'
    );
  }

  for (let sIdx = 0; sIdx < submissions.length; sIdx++) {
    const resp = submissions[sIdx];
    const form = localizeQuestionnaire(
      getQuestionnaireById(resp.questionnaireId),
      language
    );

    const statusLabel =
      resp.status === 'awaiting-review'
        ? isFr
          ? 'À réviser'
          : 'Needs Review'
        : resp.status === 'call-requested'
        ? isFr
          ? 'Appel demandé'
          : 'Call Requested'
        : isFr
        ? 'Révisé'
        : 'Reviewed';

    // Submission Header Strip
    ensureSpace(58);
    doc.setFillColor(...SURFACE);
    doc.setDrawColor(...BORDER);
    doc.roundedRect(margin, y, contentWidth, 42, 5, 5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...NAVY);
    doc.text(
      sanitizePdfText(`${sIdx + 1}. ${resp.checkpointLabel}  -  ${form.title}`),
      margin + 10,
      y + 16
    );

    const metaParts = [
      `${isFr ? 'Soumis le' : 'Submitted'}: ${new Date(resp.authored).toLocaleString(locale)}`,
      `${isFr ? 'Statut' : 'Status'}: ${statusLabel}`,
      `${isFr ? 'Appel demandé par patiente' : 'Patient Call Requested'}: ${
        resp.patientCallRequested ? (isFr ? 'Oui' : 'Yes') : isFr ? 'Non' : 'No'
      }`,
    ];
    if (typeof resp.computedScore === 'number') {
      metaParts.push(
        `Score: ${resp.computedScore}${form.maxScore ? `/${form.maxScore}` : ''}`
      );
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text(sanitizePdfText(metaParts.join('   |   ')), margin + 10, y + 32);
    y += 52;

    // Sections & Question-by-Question Table
    const qColWidth = contentWidth * 0.66;
    const aColX = margin + qColWidth + 10;
    const aColWidth = contentWidth - qColWidth - 18;

    for (const sec of form.sections) {
      const answeredQuestions = sec.questions.filter((q) => {
        const val = resp.answers[q.id];
        if (val === undefined && q.enableWhen && q.enableWhen.length > 0) {
          return false;
        }
        return val !== undefined || !q.enableWhen;
      });
      if (answeredQuestions.length === 0) continue;

      ensureSpace(26);
      doc.setFillColor(238, 241, 250);
      doc.rect(margin, y, contentWidth, 18, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...NAVY);
      doc.text(sanitizePdfText(sec.title.toUpperCase()), margin + 8, y + 12);
      y += 22;

      for (const q of answeredQuestions) {
        const val = resp.answers[q.id];
        const isBool = q.type === 'boolean';
        const displayAnswer = isBool
          ? val === true
            ? isFr
              ? 'Oui'
              : 'Yes'
            : isFr
            ? 'Non'
            : 'No'
          : formatAnswerForDisplay(q, val);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        const qLines: string[] = doc.splitTextToSize(
          sanitizePdfText(q.label),
          qColWidth - 8
        );
        const aLines: string[] = doc.splitTextToSize(
          sanitizePdfText(displayAnswer),
          aColWidth
        );
        const rowH = Math.max(qLines.length, aLines.length) * 11 + 7;

        ensureSpace(rowH + 4);

        const highlightYes = isBool && val === true;
        if (highlightYes) {
          doc.setFillColor(...AMBER_BG);
          doc.rect(margin, y - 9, contentWidth, rowH, 'F');
        }

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(...NAVY);
        qLines.forEach((ln, i) => doc.text(ln, margin + 8, y + i * 11));

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...(highlightYes ? AMBER_TXT : NAVY));
        aLines.forEach((ln, i) => doc.text(ln, aColX, y + i * 11));

        doc.setDrawColor(...BORDER);
        doc.line(margin, y + rowH - 9, pageWidth - margin, y + rowH - 9);
        y += rowH;
      }
      y += 6;
    }

    // Verbatim Patient Written Notes (Zero Data Manipulation)
    const commentText = `"${resp.verbatimComment || ''}"`;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const commentLines: string[] = doc.splitTextToSize(
      sanitizePdfText(commentText),
      contentWidth - 20
    );
    const commentBoxH = commentLines.length * 13 + 26;
    ensureSpace(commentBoxH + 8);

    doc.setFillColor(...SURFACE);
    doc.setDrawColor(...BORDER);
    doc.roundedRect(margin, y, contentWidth, commentBoxH, 5, 5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text(
      sanitizePdfText(
        isFr
          ? 'NOTES ÉCRITES DE LA PATIENTE (VERBATIM) :'
          : "PATIENT'S WRITTEN NOTES (VERBATIM):"
      ),
      margin + 10,
      y + 14
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...NAVY);
    commentLines.forEach((ln, i) => doc.text(ln, margin + 10, y + 29 + i * 13));
    y += commentBoxH + 10;

    // Clinician Follow-Up Notes
    for (const act of resp.clinicianActions) {
      const header = `${act.author}  -  ${new Date(act.timestamp).toLocaleString(locale)}${
        act.callRequestedByClinician
          ? isFr
            ? '  [Appel demandé]'
            : '  [Call Requested]'
          : ''
      }`;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      const msgLines: string[] = doc.splitTextToSize(
        sanitizePdfText(act.nurseMessage),
        contentWidth - 20
      );
      const boxH = msgLines.length * 12 + 24;
      ensureSpace(boxH + 6);

      doc.setFillColor(238, 241, 250);
      doc.setDrawColor(...BORDER);
      doc.roundedRect(margin, y, contentWidth, boxH, 5, 5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...TEAL);
      doc.text(sanitizePdfText(header), margin + 10, y + 13);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...NAVY);
      msgLines.forEach((ln, i) => doc.text(ln, margin + 10, y + 27 + i * 12));
      y += boxH + 8;
    }

    // Integrity Hash Footnote for this submission
    ensureSpace(18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(
      sanitizePdfText(
        `${isFr ? 'Empreinte d’intégrité SHA-256' : 'SHA-256 Integrity Hash'}: ${
          resp.integrityHash
        }`
      ),
      margin,
      y
    );
    y += 18;
  }

  // ---------------------------------------------------------------------------
  // 4. Page Footers on Every Page
  // ---------------------------------------------------------------------------
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setDrawColor(...BORDER);
    doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(
      sanitizePdfText(
        isFr
          ? `PCMaternal - Résumé patiente (${patient.fullName})`
          : `PCMaternal - Patient Summary (${patient.fullName})`
      ),
      margin,
      pageHeight - 22
    );
    doc.text(
      sanitizePdfText(
        isFr ? `Page ${p} sur ${pageCount}` : `Page ${p} of ${pageCount}`
      ),
      pageWidth - margin,
      pageHeight - 22,
      { align: 'right' }
    );
  }

  const filename = buildSafeFilename(patient.fullName, scope);
  if (download) {
    doc.save(filename);
  }

  return { filename, pageCount, doc };
}
