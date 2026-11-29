#pragma once
#include <string>
#include <vector>
#include <map>

namespace pcmaternal {

struct QuestionAnswer {
    std::string questionId;
    std::string questionText;
    std::string sectionId;
    bool isUrgentFlag{false};
    bool isScale{false};
    int scaleValue{0};
    int scaleMax{10};
    bool boolValue{false};
    // Extended fields for clickable choice / multi_select & mental health urgency
    std::string answerType{};          // "", "boolean", "scale", "choice", "multi_select"
    std::string stringValue{};         // Selected option value for choice
    std::string stringLabel{};         // Human-readable option label for choice
    std::vector<std::string> multiValues{}; // Selected option values for multi_select
    std::string urgentCategory{};      // "", "physical", "mental_health"
    bool isUrgentOptionSelected{false};
};

struct SubmissionRecord {
    std::string responseId;
    std::string patientId;
    std::string checkpointLabel;
    std::string authoredIso8601;
    std::string verbatimComment;
    bool patientCallRequested{false};
    std::vector<QuestionAnswer> answers;
    // Extended fields for multi-form support and immutable profile snapshot
    std::string questionnaireId{};
    std::string questionnaireTitle{};
    std::string patientProfileSnapshotJson{};
    int computedScore{-1}; // -1 indicates non-scored questionnaire
};

struct DiffItem {
    std::string label;
    std::string detail;
};

struct UrgentEvaluation {
    bool hasUrgent{false};
    bool hasPhysicalUrgent{false};
    bool hasMentalHealthUrgent{false};
    std::vector<std::string> triggeredQuestionIds{};
};

class PCMaternalEngine {
public:
    // Computes deterministic, non-destructive differences between previous and current check-ins
    // (Skips diffing when two submissions belong to different questionnaireId templates.)
    static std::vector<DiffItem> computeSubmissionDiff(
        const SubmissionRecord& previous,
        const SubmissionRecord& current
    );

    // Evaluates whether any clinician-configured urgent warning sign was selected
    static bool hasUrgentWarningSign(const SubmissionRecord& current);

    // Detailed evaluation distinguishing physical vs mental health urgent flags
    static UrgentEvaluation evaluateUrgentCriteria(const SubmissionRecord& current);

    // Generates a SHA-256 integrity checksum over verbatim patient inputs
    static std::string computeIntegrityHash(const SubmissionRecord& current);

    // Serializes a SubmissionRecord into an HL7 FHIR R4 QuestionnaireResponse JSON string
    static std::string toFhirQuestionnaireResponseJson(
        const SubmissionRecord& current,
        const std::string& questionnaireId
    );
};

} // namespace pcmaternal
