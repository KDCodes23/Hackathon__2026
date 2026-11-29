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
};

struct SubmissionRecord {
    std::string responseId;
    std::string patientId;
    std::string checkpointLabel;
    std::string authoredIso8601;
    std::string verbatimComment;
    bool patientCallRequested{false};
    std::vector<QuestionAnswer> answers;
};

struct DiffItem {
    std::string label;
    std::string detail;
};

class PCMaternalEngine {
public:
    // Computes deterministic, non-destructive differences between previous and current check-ins
    static std::vector<DiffItem> computeSubmissionDiff(
        const SubmissionRecord& previous,
        const SubmissionRecord& current
    );

    // Evaluates whether any clinician-configured urgent warning sign was selected
    static bool hasUrgentWarningSign(const SubmissionRecord& current);

    // Generates a SHA-256 integrity checksum over verbatim patient inputs
    static std::string computeIntegrityHash(const SubmissionRecord& current);

    // Serializes a SubmissionRecord into an HL7 FHIR R4 QuestionnaireResponse JSON string
    static std::string toFhirQuestionnaireResponseJson(
        const SubmissionRecord& current,
        const std::string& questionnaireId
    );
};

} // namespace pcmaternal
