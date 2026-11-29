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
    day3.questionnaireId = "22222222-2222-2222-2222-222222222222";
    day3.questionnaireTitle = "Postpartum Recovery Check-In";
    day3.checkpointLabel = "Day 3 Check-In";
    day3.authoredIso8601 = "2026-11-18T09:15:00-05:00";
    day3.verbatimComment = "Mild cramping when nursing.";
    day3.patientCallRequested = false;
    day3.answers = {
        {"painScore", "Current physical pain level", "physical", false, true, 3, 10, false, "scale"},
        {"hasStitches", "Do you have stitches?", "physical", false, false, 0, 10, true, "boolean"},
        {"stitchesHot", "Hot to the touch?", "physical", false, false, 0, 10, false, "boolean"},
        {"persistentHeadache", "Persistent headache", "neuro_bp", false, false, 0, 10, false, "boolean"},
        {"visionChanges", "Blurry vision", "neuro_bp", true, false, 0, 10, false, "boolean", "", "", {}, "physical", false},
        {"sleepPattern", "Sleep patterns", "daily_patterns", false, false, 0, 10, false, "choice", "resting_when_baby_sleeps", "Resting when baby sleeps"},
        {"moodScore", "Emotional well-being", "wellbeing", false, true, 4, 5, false, "scale"},
        {"thoughtsOfHarm", "Thoughts of hurting yourself or baby/others", "wellbeing", true, false, 0, 10, false, "boolean", "", "", {}, "mental_health", false}
    };

    SubmissionRecord day14 = day3;
    day14.responseId = "qr-maya-02";
    day14.checkpointLabel = "Day 14 Check-In";
    day14.authoredIso8601 = "2026-11-29T08:30:00-05:00";
    day14.verbatimComment = "The pain has been getting worse over the last two days.";
    day14.answers = {
        {"painScore", "Current physical pain level", "physical", false, true, 6, 10, false, "scale"},
        {"hasStitches", "Do you have stitches?", "physical", false, false, 0, 10, true, "boolean"},
        {"stitchesHot", "Hot to the touch?", "physical", false, false, 0, 10, true, "boolean"},
        {"persistentHeadache", "Persistent headache", "neuro_bp", false, false, 0, 10, true, "boolean"},
        {"visionChanges", "Blurry vision", "neuro_bp", true, false, 0, 10, false, "boolean", "", "", {}, "physical", false},
        {"sleepPattern", "Sleep patterns", "daily_patterns", false, false, 0, 10, false, "choice", "unable_to_sleep", "Trouble sleeping even when baby sleeps"},
        {"moodScore", "Emotional well-being", "wellbeing", false, true, 2, 5, false, "scale"},
        {"thoughtsOfHarm", "Thoughts of hurting yourself or baby/others", "wellbeing", true, false, 0, 10, false, "boolean", "", "", {}, "mental_health", false}
    };

    // 1. Test deterministic diff (scale + branching boolean + choice)
    auto diffs = PCMaternalEngine::computeSubmissionDiff(day3, day14);
    assert(diffs.size() == 5);
    assert(diffs[0].label == "Pain increased");
    assert(diffs[0].detail == "Previously 3/10 → Now 6/10");
    assert(diffs[1].label == "New stitches warmth/heat");
    assert(diffs[2].label == "New persistent headache");
    assert(diffs[3].label == "Sleep pattern changed");
    assert(diffs[4].label == "Well-being lowered");

    // 2. Test cross-form diff isolation (EPDS vs Default Check-In produces 0 diffs)
    SubmissionRecord epds;
    epds.responseId = "qr-maya-epds";
    epds.patientId = "patient-maya-lin";
    epds.questionnaireId = "22222222-2222-2222-2222-222222222223";
    epds.questionnaireTitle = "Edinburgh Postnatal Depression Scale (EPDS)";
    epds.checkpointLabel = "EPDS Check-In";
    epds.authoredIso8601 = "2026-11-29T09:00:00-05:00";
    epds.verbatimComment = "Feeling overwhelmed at night.";
    epds.computedScore = 14;
    epds.answers = {
        {"epds_q10", "The thought of harming myself has occurred to me", "epds_past_7_days", false, false, 0, 10, false, "choice", "2", "Sometimes", {}, "mental_health", true}
    };
    auto crossFormDiffs = PCMaternalEngine::computeSubmissionDiff(day14, epds);
    assert(crossFormDiffs.empty());

    // 3. Test urgent warning sign evaluator (physical + mental health + EPDS choice urgent)
    assert(PCMaternalEngine::hasUrgentWarningSign(day14) == false);
    SubmissionRecord physicalUrgent = day14;
    physicalUrgent.answers[4].boolValue = true; // visionChanges = true (physical)
    auto physEval = PCMaternalEngine::evaluateUrgentCriteria(physicalUrgent);
    assert(physEval.hasUrgent && physEval.hasPhysicalUrgent && !physEval.hasMentalHealthUrgent);

    SubmissionRecord mhUrgent = day14;
    mhUrgent.answers[7].boolValue = true; // thoughtsOfHarm = true (mental_health)
    auto mhEval = PCMaternalEngine::evaluateUrgentCriteria(mhUrgent);
    assert(mhEval.hasUrgent && mhEval.hasMentalHealthUrgent && !mhEval.hasPhysicalUrgent);

    auto epdsEval = PCMaternalEngine::evaluateUrgentCriteria(epds);
    assert(epdsEval.hasUrgent && epdsEval.hasMentalHealthUrgent);

    // 4. Test deterministic SHA-256 hash
    std::string hash1 = PCMaternalEngine::computeIntegrityHash(day14);
    SubmissionRecord reordered = day14;
    std::swap(reordered.answers[0], reordered.answers[5]);
    std::string hash2 = PCMaternalEngine::computeIntegrityHash(reordered);
    assert(hash1.size() == 64);
    assert(hash1 == hash2);

    SubmissionRecord tampered = day14;
    tampered.verbatimComment += " ";
    assert(hash1 != PCMaternalEngine::computeIntegrityHash(tampered));

    // 5. Test HL7 FHIR R4 JSON serializer with choice & score & profile snapshot
    epds.patientProfileSnapshotJson = "{\"bloodType\":\"O+\",\"allergies\":[\"Penicillin\"]}";
    std::string fhirJson = PCMaternalEngine::toFhirQuestionnaireResponseJson(
        epds, epds.questionnaireId
    );
    assert(fhirJson.find("\"resourceType\": \"QuestionnaireResponse\"") != std::string::npos);
    assert(fhirJson.find("\"valueString\": \"2\"") != std::string::npos);
    assert(fhirJson.find("\"valueInteger\": 14") != std::string::npos);
    assert(fhirJson.find("patient-profile-snapshot") != std::string::npos);

    std::cout << "All PCMaternal C++17 core tests passed! Hash=" << hash1 << std::endl;
    return 0;
}
