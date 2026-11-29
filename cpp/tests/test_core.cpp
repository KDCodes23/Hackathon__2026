#include "../PCMaternalCore.hpp"

#include <cassert>
#include <iostream>
#include <string>
#include <vector>

using namespace pcmaternal;

int main() {
    SubmissionRecord day3;
    day3.responseId = "qr-maya-01";
    day3.patientId = "patient-maya-lin";
    day3.checkpointLabel = "Day 3 Check-In";
    day3.authoredIso8601 = "2026-11-18T09:15:00-05:00";
    day3.verbatimComment = "Mild cramping when nursing.";
    day3.patientCallRequested = false;
    day3.answers = {
        {"painScore", "Current physical pain level", "physical", false, true, 3, 10, false},
        {"incisionConcern", "Incision concern", "physical", false, false, 0, 10, false},
        {"persistentHeadache", "Persistent headache", "neuro_bp", false, false, 0, 10, false},
        {"visionChanges", "Blurry vision", "neuro_bp", true, false, 0, 10, false},
        {"moodScore", "Emotional well-being", "wellbeing", false, true, 4, 5, false}
    };

    SubmissionRecord day14 = day3;
    day14.responseId = "qr-maya-02";
    day14.checkpointLabel = "Day 14 Check-In";
    day14.authoredIso8601 = "2026-11-29T08:30:00-05:00";
    day14.verbatimComment = "The pain has been getting worse over the last two days.";
    day14.answers = {
        {"painScore", "Current physical pain level", "physical", false, true, 6, 10, false},
        {"incisionConcern", "Incision concern", "physical", false, false, 0, 10, false},
        {"persistentHeadache", "Persistent headache", "neuro_bp", false, false, 0, 10, true},
        {"visionChanges", "Blurry vision", "neuro_bp", true, false, 0, 10, false},
        {"moodScore", "Emotional well-being", "wellbeing", false, true, 2, 5, false}
    };

    // 1. Test deterministic diff
    auto diffs = PCMaternalEngine::computeSubmissionDiff(day3, day14);
    assert(diffs.size() == 3);
    assert(diffs[0].label == "Pain increased");
    assert(diffs[0].detail == "Previously 3/10 → Now 6/10");
    assert(diffs[1].label == "New persistent headache");
    assert(diffs[2].label == "Well-being lowered");

    // 2. Test urgent warning sign evaluator
    assert(PCMaternalEngine::hasUrgentWarningSign(day14) == false);
    SubmissionRecord urgentRec = day14;
    urgentRec.answers[3].boolValue = true; // visionChanges = true (urgent)
    assert(PCMaternalEngine::hasUrgentWarningSign(urgentRec) == true);

    // 3. Test deterministic SHA-256 hash
    std::string hash1 = PCMaternalEngine::computeIntegrityHash(day14);
    SubmissionRecord reordered = day14;
    std::swap(reordered.answers[0], reordered.answers[4]);
    std::string hash2 = PCMaternalEngine::computeIntegrityHash(reordered);
    assert(hash1.size() == 64);
    assert(hash1 == hash2);

    // Verify mutation changes hash
    SubmissionRecord tampered = day14;
    tampered.verbatimComment += " ";
    std::string hashTampered = PCMaternalEngine::computeIntegrityHash(tampered);
    assert(hash1 != hashTampered);

    // 4. Test HL7 FHIR R4 JSON serializer
    std::string fhirJson = PCMaternalEngine::toFhirQuestionnaireResponseJson(
        day14, "clinic-postpartum-standard-v1"
    );
    assert(fhirJson.find("\"resourceType\": \"QuestionnaireResponse\"") != std::string::npos);
    assert(fhirJson.find("\"reference\": \"Patient/patient-maya-lin\"") != std::string::npos);
    assert(fhirJson.find(hash1) != std::string::npos);
    assert(fhirJson.find("\"linkId\": \"verbatimComment\"") != std::string::npos);

    std::cout << "All PCMaternal C++17 core tests passed! Hash=" << hash1 << std::endl;
    return 0;
}
