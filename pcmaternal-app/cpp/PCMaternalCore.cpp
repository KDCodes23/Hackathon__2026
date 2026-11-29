#include "PCMaternalCore.hpp"

#include <algorithm>
#include <array>
#include <cstdint>
#include <cstdio>
#include <iomanip>
#include <map>
#include <set>
#include <sstream>
#include <unordered_map>

namespace pcmaternal {
namespace {

// -----------------------------------------------------------------------------
// Self-contained FIPS 180-4 SHA-256 Implementation (Zero external dependencies)
// -----------------------------------------------------------------------------
class Sha256 {
public:
    Sha256() { reset(); }

    void reset() {
        m_state = {
            0x6a09e667u, 0xbb67ae85u, 0x3c6ef372u, 0xa54ff53au,
            0x510e527fu, 0x9b05688cu, 0x1f83d9abu, 0x5be0cd19u
        };
        m_bitlen = 0;
        m_datalen = 0;
    }

    void update(const uint8_t* data, size_t len) {
        for (size_t i = 0; i < len; ++i) {
            m_data[m_datalen++] = data[i];
            if (m_datalen == 64) {
                transform();
                m_bitlen += 512;
                m_datalen = 0;
            }
        }
    }

    void update(const std::string& s) {
        update(reinterpret_cast<const uint8_t*>(s.data()), s.size());
    }

    std::string finalHex() {
        size_t i = m_datalen;

        if (m_datalen < 56) {
            m_data[i++] = 0x80;
            while (i < 56) {
                m_data[i++] = 0x00;
            }
        } else {
            m_data[i++] = 0x80;
            while (i < 64) {
                m_data[i++] = 0x00;
            }
            transform();
            std::fill(m_data.begin(), m_data.begin() + 56, 0x00);
        }

        m_bitlen += static_cast<uint64_t>(m_datalen) * 8ULL;
        for (int j = 0; j < 8; ++j) {
            m_data[63 - j] = static_cast<uint8_t>((m_bitlen >> (j * 8)) & 0xffu);
        }
        transform();

        std::array<uint8_t, 32> hash{};
        for (int j = 0; j < 8; ++j) {
            hash[j * 4 + 0] = static_cast<uint8_t>((m_state[j] >> 24) & 0xffu);
            hash[j * 4 + 1] = static_cast<uint8_t>((m_state[j] >> 16) & 0xffu);
            hash[j * 4 + 2] = static_cast<uint8_t>((m_state[j] >> 8) & 0xffu);
            hash[j * 4 + 3] = static_cast<uint8_t>(m_state[j] & 0xffu);
        }

        std::ostringstream oss;
        oss << std::hex << std::setfill('0');
        for (uint8_t b : hash) {
            oss << std::setw(2) << static_cast<unsigned int>(b);
        }
        return oss.str();
    }

private:
    std::array<uint8_t, 64> m_data{};
    size_t m_datalen{0};
    uint64_t m_bitlen{0};
    std::array<uint32_t, 8> m_state{};

    static inline uint32_t rotr(uint32_t x, uint32_t n) {
        return (x >> n) | (x << (32 - n));
    }

    void transform() {
        static constexpr std::array<uint32_t, 64> K = {
            0x428a2f98u, 0x71374491u, 0xb5c0fbcfu, 0xe9b5dba5u, 0x3956c25bu, 0x59f111f1u, 0x923f82a4u, 0xab1c5ed5u,
            0xd807aa98u, 0x12835b01u, 0x243185beu, 0x550c7dc3u, 0x72be5d74u, 0x80deb1feu, 0x9bdc06a7u, 0xc19bf174u,
            0xe49b69c1u, 0xefbe4786u, 0x0fc19dc6u, 0x240ca1ccu, 0x2de92c6fu, 0x4a7484aau, 0x5cb0a9dcu, 0x76f988dau,
            0x983e5152u, 0xa831c66du, 0xb00327c8u, 0xbf597fc7u, 0xc6e00bf3u, 0xd5a79147u, 0x06ca6351u, 0x14292967u,
            0x27b70a85u, 0x2e1b2138u, 0x4d2c6dfcu, 0x53380d13u, 0x650a7354u, 0x766a0abbu, 0x81c2c92eu, 0x92722c85u,
            0xa2bfe8a1u, 0xa81a664bu, 0xc24b8b70u, 0xc76c51a3u, 0xd192e819u, 0xd6990624u, 0xf40e3585u, 0x106aa070u,
            0x19a4c116u, 0x1e376c08u, 0x2748774cu, 0x34b0bcb5u, 0x391c0cb3u, 0x4ed8aa4au, 0x5b9cca4fu, 0x682e6ff3u,
            0x748f82eeu, 0x78a5636fu, 0x84c87814u, 0x8cc70208u, 0x90befffau, 0xa4506cebu, 0xbef9a3f7u, 0xc67178f2u
        };

        std::array<uint32_t, 64> m{};
        for (int i = 0, j = 0; i < 16; ++i, j += 4) {
            m[i] = (static_cast<uint32_t>(m_data[j]) << 24) |
                   (static_cast<uint32_t>(m_data[j + 1]) << 16) |
                   (static_cast<uint32_t>(m_data[j + 2]) << 8) |
                   static_cast<uint32_t>(m_data[j + 3]);
        }
        for (int i = 16; i < 64; ++i) {
            uint32_t s0 = rotr(m[i - 15], 7) ^ rotr(m[i - 15], 18) ^ (m[i - 15] >> 3);
            uint32_t s1 = rotr(m[i - 2], 17) ^ rotr(m[i - 2], 19) ^ (m[i - 2] >> 10);
            m[i] = m[i - 16] + s0 + m[i - 7] + s1;
        }

        uint32_t a = m_state[0];
        uint32_t b = m_state[1];
        uint32_t c = m_state[2];
        uint32_t d = m_state[3];
        uint32_t e = m_state[4];
        uint32_t f = m_state[5];
        uint32_t g = m_state[6];
        uint32_t h = m_state[7];

        for (int i = 0; i < 64; ++i) {
            uint32_t S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
            uint32_t ch = (e & f) ^ ((~e) & g);
            uint32_t temp1 = h + S1 + ch + K[i] + m[i];
            uint32_t S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
            uint32_t maj = (a & b) ^ (a & c) ^ (b & c);
            uint32_t temp2 = S0 + maj;

            h = g;
            g = f;
            f = e;
            e = d + temp1;
            d = c;
            c = b;
            b = a;
            a = temp1 + temp2;
        }

        m_state[0] += a;
        m_state[1] += b;
        m_state[2] += c;
        m_state[3] += d;
        m_state[4] += e;
        m_state[5] += f;
        m_state[6] += g;
        m_state[7] += h;
    }
};

std::string jsonEscape(const std::string& input) {
    std::ostringstream oss;
    for (unsigned char c : input) {
        switch (c) {
            case '"':  oss << "\\\""; break;
            case '\\': oss << "\\\\"; break;
            case '\b': oss << "\\b"; break;
            case '\f': oss << "\\f"; break;
            case '\n': oss << "\\n"; break;
            case '\r': oss << "\\r"; break;
            case '\t': oss << "\\t"; break;
            default:
                if (c < 0x20) {
                    char buf[8];
                    std::snprintf(buf, sizeof(buf), "\\u%04x", static_cast<unsigned int>(c));
                    oss << buf;
                } else {
                    oss << static_cast<char>(c);
                }
                break;
        }
    }
    return oss.str();
}

std::string resolvedAnswerType(const QuestionAnswer& ans) {
    if (!ans.answerType.empty()) {
        return ans.answerType;
    }
    return ans.isScale ? "scale" : "boolean";
}

std::string sectionTitleForId(const std::string& sectionId) {
    if (sectionId == "physical") return "Physical Recovery, Stitches & Infection Signs";
    if (sectionId == "neuro_bp") return "Headache & Blood Pressure";
    if (sectionId == "daily_patterns") return "Daily Patterns — Sleep, Eating & Drinking";
    if (sectionId == "wellbeing") return "Mood & Emotional Well-Being";
    if (sectionId == "feeding") return "Breastfeeding & Mastitis Check";
    if (sectionId == "urgent_safety") return "Urgent Physical Warning Signs";
    if (sectionId == "epds_past_7_days") return "In the past 7 days...";
    if (sectionId == "sepsis_vitals") return "Temperature, Breathing & General Signs";
    if (sectionId == "sepsis_source") return "Localized Infection Signs";
    return sectionId.empty() ? "General" : sectionId;
}

std::string booleanNewDiffLabel(const QuestionAnswer& cur) {
    const std::string& id = cur.questionId;
    if (id == "persistentHeadache") return "New persistent headache";
    if (id == "incisionConcern") return "New incision/perineal concern";
    if (id == "hasStitches") return "Stitches reported";
    if (id == "stitchesPain") return "New stitches pain";
    if (id == "stitchesSwollen") return "New stitches swelling";
    if (id == "stitchesHot") return "New stitches warmth/heat";
    if (id == "stitchesRedness") return "New redness around stitches";
    if (id == "stitchesPus") return "New pus/drainage at stitches";
    if (id == "stitchesSmell") return "New foul smell at stitches";
    if (id == "abnormalDischargePus") return "New pus-like vaginal discharge";
    if (id == "foulSmell") return "New foul-smelling discharge";
    if (id == "bleedingIncrease") return "New bleeding increase";
    if (id == "feverChills") return "New fever or chills";
    if (id == "breastPain") return "New breast pain/tenderness";
    if (id == "breastRedWarm") return "New breast redness/warmth (mastitis sign)";
    if (id == "breastHardLump") return "New hard breast lump";
    if (id == "breastFluLike") return "New flu-like symptoms with breast discomfort";
    if (id == "nippleCracked") return "New nipple pain/cracking";
    if (id == "breastPusDischarge") return "New nipple pus/discharge";
    if (id == "upperAbdominalPain") return "New upper abdominal pain";
    if (id == "visionChanges") return "New vision changes";
    if (id == "chestPainBreathing") return "New chest pain / breathing sign";
    if (id == "heavyBleedingPad") return "New heavy bleeding sign";
    if (id == "feedingConcern") return "New feeding concern";
    if (id == "thoughtsOfHarm") return "Thoughts of self-harm / harming others reported";
    return "New: " + (cur.questionText.empty() ? id : cur.questionText);
}

std::string choiceChangedDiffLabel(const QuestionAnswer& cur) {
    const std::string& id = cur.questionId;
    if (id == "sleepPattern") return "Sleep pattern changed";
    if (id == "eatingPattern") return "Eating pattern changed";
    if (id == "drinkingPattern") return "Hydration pattern changed";
    if (id == "moodPattern") return "Mood pattern changed";
    return (cur.questionText.empty() ? id : cur.questionText) + " changed";
}

} // namespace

// -----------------------------------------------------------------------------
// 1. Deterministic Check-In Diff Calculator
// -----------------------------------------------------------------------------
std::vector<DiffItem> PCMaternalEngine::computeSubmissionDiff(
    const SubmissionRecord& previous,
    const SubmissionRecord& current
) {
    std::vector<DiffItem> diffs;

    // Never diff responses belonging to different questionnaires (e.g., EPDS vs Check-In)
    if (!previous.questionnaireId.empty() && !current.questionnaireId.empty() &&
        previous.questionnaireId != current.questionnaireId) {
        return diffs;
    }

    std::unordered_map<std::string, QuestionAnswer> prevMap;
    prevMap.reserve(previous.answers.size());
    for (const auto& ans : previous.answers) {
        prevMap[ans.questionId] = ans;
    }

    for (const auto& cur : current.answers) {
        const std::string curType = resolvedAnswerType(cur);
        auto it = prevMap.find(cur.questionId);

        if (it == prevMap.end()) {
            // Conditional branching child newly answered "Yes" (e.g., stitchesPain after hasStitches)
            if (curType == "boolean" && cur.boolValue) {
                diffs.push_back({booleanNewDiffLabel(cur), "Newly reported: Yes"});
            }
            continue;
        }
        const QuestionAnswer& prev = it->second;

        if (curType == "scale") {
            if (cur.scaleValue == prev.scaleValue) {
                continue;
            }
            std::string label;
            if (cur.questionId == "painScore") {
                label = (cur.scaleValue > prev.scaleValue) ? "Pain increased" : "Pain decreased";
            } else if (cur.questionId == "moodScore") {
                label = (cur.scaleValue < prev.scaleValue) ? "Well-being lowered" : "Well-being improved";
            } else {
                const std::string base = cur.questionText.empty() ? cur.questionId : cur.questionText;
                label = base + ((cur.scaleValue > prev.scaleValue) ? " increased" : " decreased");
            }

            std::ostringstream detail;
            detail << "Previously " << prev.scaleValue << "/" << prev.scaleMax
                   << " \xE2\x86\x92 Now " << cur.scaleValue << "/" << cur.scaleMax;
            diffs.push_back({label, detail.str()});
        } else if (curType == "choice") {
            if (cur.stringValue == prev.stringValue || cur.stringValue.empty()) {
                continue;
            }
            const std::string prevDisp = prev.stringLabel.empty() ? prev.stringValue : prev.stringLabel;
            const std::string curDisp = cur.stringLabel.empty() ? cur.stringValue : cur.stringLabel;
            diffs.push_back({
                choiceChangedDiffLabel(cur),
                "Previously " + prevDisp + " \xE2\x86\x92 Now " + curDisp
            });
        } else if (curType == "multi_select") {
            std::set<std::string> prevSet(prev.multiValues.begin(), prev.multiValues.end());
            std::vector<std::string> added;
            for (const auto& v : cur.multiValues) {
                if (prevSet.find(v) == prevSet.end()) {
                    added.push_back(v);
                }
            }
            if (!added.empty()) {
                std::ostringstream detail;
                detail << "Newly selected: ";
                for (size_t i = 0; i < added.size(); ++i) {
                    if (i > 0) detail << ", ";
                    detail << added[i];
                }
                const std::string base = cur.questionText.empty() ? cur.questionId : cur.questionText;
                diffs.push_back({"New selections: " + base, detail.str()});
            }
        } else {
            if (cur.boolValue && !prev.boolValue) {
                diffs.push_back({booleanNewDiffLabel(cur), "Previously No \xE2\x86\x92 Now Yes"});
            }
        }
    }

    if (previous.computedScore >= 0 && current.computedScore >= 0 &&
        previous.computedScore != current.computedScore) {
        const std::string title =
            current.questionnaireTitle.empty() ? "Questionnaire" : current.questionnaireTitle;
        std::ostringstream detail;
        detail << "Previously " << previous.computedScore
               << " \xE2\x86\x92 Now " << current.computedScore;
        diffs.push_back({title + " score changed", detail.str()});
    }

    return diffs;
}

// -----------------------------------------------------------------------------
// 2. Urgent Warning Sign Evaluator
// -----------------------------------------------------------------------------
UrgentEvaluation PCMaternalEngine::evaluateUrgentCriteria(const SubmissionRecord& current) {
    UrgentEvaluation result;
    for (const auto& ans : current.answers) {
        const std::string type = resolvedAnswerType(ans);
        bool triggered = false;
        if (type == "boolean" && ans.isUrgentFlag && ans.boolValue) {
            triggered = true;
        } else if ((type == "choice" || type == "multi_select") && ans.isUrgentOptionSelected) {
            triggered = true;
        }

        if (triggered) {
            result.hasUrgent = true;
            result.triggeredQuestionIds.push_back(ans.questionId);
            if (ans.urgentCategory == "mental_health") {
                result.hasMentalHealthUrgent = true;
            } else {
                result.hasPhysicalUrgent = true;
            }
        }
    }
    return result;
}

bool PCMaternalEngine::hasUrgentWarningSign(const SubmissionRecord& current) {
    return evaluateUrgentCriteria(current).hasUrgent;
}

// -----------------------------------------------------------------------------
// 3. Immutable Payload SHA-256 Integrity Hasher
// -----------------------------------------------------------------------------
std::string PCMaternalEngine::computeIntegrityHash(const SubmissionRecord& current) {
    // Canonical deterministic ordering of answers by questionId
    std::map<std::string, const QuestionAnswer*> sortedAnswers;
    for (const auto& ans : current.answers) {
        sortedAnswers[ans.questionId] = &ans;
    }

    std::ostringstream canonical;
    canonical << "patientId=" << current.patientId << "\n"
              << "authored=" << current.authoredIso8601 << "\n"
              << "checkpoint=" << current.checkpointLabel << "\n"
              << "callRequested=" << (current.patientCallRequested ? "true" : "false") << "\n"
              << "verbatimComment=" << current.verbatimComment << "\n"
              << "answers=";

    bool first = true;
    for (const auto& kv : sortedAnswers) {
        if (!first) canonical << "|";
        first = false;
        const QuestionAnswer* ans = kv.second;
        const std::string type = resolvedAnswerType(*ans);
        canonical << kv.first << ":";
        if (type == "scale") {
            canonical << ans->scaleValue;
        } else if (type == "choice") {
            canonical << ans->stringValue;
        } else if (type == "multi_select") {
            std::vector<std::string> sortedMulti = ans->multiValues;
            std::sort(sortedMulti.begin(), sortedMulti.end());
            for (size_t i = 0; i < sortedMulti.size(); ++i) {
                if (i > 0) canonical << ",";
                canonical << sortedMulti[i];
            }
        } else {
            canonical << (ans->boolValue ? "true" : "false");
        }
    }

    Sha256 sha;
    sha.update(canonical.str());
    return sha.finalHex();
}

// -----------------------------------------------------------------------------
// 4. HL7 FHIR R4 QuestionnaireResponse JSON Serializer
// -----------------------------------------------------------------------------
std::string PCMaternalEngine::toFhirQuestionnaireResponseJson(
    const SubmissionRecord& current,
    const std::string& questionnaireId
) {
    const std::string integrityHash = computeIntegrityHash(current);
    const std::string submissionType =
        (current.checkpointLabel.find("Concern") != std::string::npos)
            ? "New Concern"
            : "Scheduled Check-In";

    // Group answers by sectionId preserving first-seen section order
    std::vector<std::string> sectionOrder;
    std::unordered_map<std::string, std::vector<const QuestionAnswer*>> grouped;
    for (const auto& ans : current.answers) {
        std::string secId = ans.sectionId.empty() ? "general" : ans.sectionId;
        if (grouped.find(secId) == grouped.end()) {
            sectionOrder.push_back(secId);
        }
        grouped[secId].push_back(&ans);
    }

    std::ostringstream out;
    out << "{\n";
    out << "  \"resourceType\": \"QuestionnaireResponse\",\n";
    if (!current.responseId.empty()) {
        out << "  \"id\": \"" << jsonEscape(current.responseId) << "\",\n";
    }
    out << "  \"status\": \"completed\",\n";
    out << "  \"questionnaire\": \"Questionnaire/" << jsonEscape(questionnaireId) << "\",\n";
    out << "  \"subject\": {\n";
    out << "    \"reference\": \"Patient/" << jsonEscape(current.patientId) << "\"\n";
    out << "  },\n";
    out << "  \"authored\": \"" << jsonEscape(current.authoredIso8601) << "\",\n";
    out << "  \"extension\": [\n";
    out << "    {\n";
    out << "      \"url\": \"https://pcmaternal.ca/fhir/StructureDefinition/submission-type\",\n";
    out << "      \"valueString\": \"" << jsonEscape(submissionType) << "\"\n";
    out << "    },\n";
    out << "    {\n";
    out << "      \"url\": \"https://pcmaternal.ca/fhir/StructureDefinition/checkpoint-label\",\n";
    out << "      \"valueString\": \"" << jsonEscape(current.checkpointLabel) << "\"\n";
    out << "    },\n";
    out << "    {\n";
    out << "      \"url\": \"https://pcmaternal.ca/fhir/StructureDefinition/patient-call-requested\",\n";
    out << "      \"valueBoolean\": " << (current.patientCallRequested ? "true" : "false") << "\n";
    out << "    },\n";
    out << "    {\n";
    out << "      \"url\": \"https://pcmaternal.ca/fhir/StructureDefinition/integrity-sha256\",\n";
    out << "      \"valueString\": \"" << integrityHash << "\"\n";
    out << "    }";
    if (!current.questionnaireTitle.empty()) {
        out << ",\n    {\n";
        out << "      \"url\": \"https://pcmaternal.ca/fhir/StructureDefinition/questionnaire-title\",\n";
        out << "      \"valueString\": \"" << jsonEscape(current.questionnaireTitle) << "\"\n";
        out << "    }";
    }
    if (current.computedScore >= 0) {
        out << ",\n    {\n";
        out << "      \"url\": \"https://pcmaternal.ca/fhir/StructureDefinition/computed-score\",\n";
        out << "      \"valueInteger\": " << current.computedScore << "\n";
        out << "    }";
    }
    if (!current.patientProfileSnapshotJson.empty()) {
        out << ",\n    {\n";
        out << "      \"url\": \"https://pcmaternal.ca/fhir/StructureDefinition/patient-profile-snapshot\",\n";
        out << "      \"valueString\": \"" << jsonEscape(current.patientProfileSnapshotJson) << "\"\n";
        out << "    }";
    }
    out << "\n  ],\n";
    out << "  \"item\": [\n";

    for (size_t sIdx = 0; sIdx < sectionOrder.size(); ++sIdx) {
        const std::string& secId = sectionOrder[sIdx];
        const auto& items = grouped[secId];
        out << "    {\n";
        out << "      \"linkId\": \"" << jsonEscape(secId) << "\",\n";
        out << "      \"text\": \"" << jsonEscape(sectionTitleForId(secId)) << "\",\n";
        out << "      \"item\": [\n";
        for (size_t qIdx = 0; qIdx < items.size(); ++qIdx) {
            const QuestionAnswer* q = items[qIdx];
            const std::string type = resolvedAnswerType(*q);
            out << "        {\n";
            out << "          \"linkId\": \"" << jsonEscape(q->questionId) << "\",\n";
            out << "          \"text\": \"" << jsonEscape(q->questionText) << "\",\n";
            if (type == "scale") {
                out << "          \"answer\": [{ \"valueInteger\": " << q->scaleValue << " }]\n";
            } else if (type == "choice") {
                out << "          \"answer\": [{ \"valueString\": \"" << jsonEscape(q->stringValue) << "\" }]\n";
            } else if (type == "multi_select") {
                out << "          \"answer\": [";
                for (size_t mIdx = 0; mIdx < q->multiValues.size(); ++mIdx) {
                    if (mIdx > 0) out << ", ";
                    out << "{ \"valueString\": \"" << jsonEscape(q->multiValues[mIdx]) << "\" }";
                }
                out << "]\n";
            } else {
                out << "          \"answer\": [{ \"valueBoolean\": " << (q->boolValue ? "true" : "false") << " }]\n";
            }
            out << "        }" << (qIdx + 1 < items.size() ? "," : "") << "\n";
        }
        out << "      ]\n";
        out << "    },\n";
    }

    out << "    {\n";
    out << "      \"linkId\": \"verbatimComment\",\n";
    out << "      \"text\": \"Patient's Written Notes\",\n";
    out << "      \"answer\": [\n";
    out << "        {\n";
    out << "          \"valueString\": \"" << jsonEscape(current.verbatimComment) << "\"\n";
    out << "        }\n";
    out << "      ]\n";
    out << "    }\n";
    out << "  ]\n";
    out << "}";

    return out.str();
}

} // namespace pcmaternal
