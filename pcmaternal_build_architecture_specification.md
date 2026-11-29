# PCMaternal — Full-Stack Engineering & Product Specification

## 1. Executive Summary & System Philosophy
**PCMaternal** is a cross-platform mobile and clinical communication application designed to close the 6-week postpartum care gap between hospital discharge and the standard 6-week follow-up visit. It connects discharged mothers and clinic nurses through a calm, structured, zero-manipulation communication bridge.

### Core Engineering & Clinical Guardrails (Non-Negotiable)
1. **Workload Reduction Per Patient:** Avoid daily or weekly form fatigue. Combine targeted milestone check-ins (e.g., Day 3, Day 14, Week 5) with an anytime "New Concern" composer, deterministic change comparisons between submissions, and reusable clinic templates.
2. **Zero Data Manipulation (Immutable Source-of-Truth):** Never alter, summarize, or rewrite a patient's written comments or answers using generative AI. All patient entries are stored in append-only tables and displayed verbatim.
3. **No Automated Clinical Triage:** The software never algorithmically ranks patients by clinical urgency or clears patients as "safe." Licensed clinicians configure the standardized questionnaire and decide when a checkup call or educational resource is warranted.
4. **Calm, Supportive Safety Pathway:** Selecting an urgent symptom must never trigger an alarming, flashing red screen hijack. Instead, display a calm inline note advising in-person care today, and upon form submission present a supportive modal clarifying that the portal is **not monitored 24/7**, offering direct actions to **Call 911**, **Call Health811 (811)**, or **Go Back**.
5. **RESTful HL7 FHIR R4 Interoperability:** All patient demographics, questionnaires, responses, and educational resources conform to **HL7 FHIR R4 (CA Core / Ontario Health profile)** resources while keeping the user interface simple, human, and free of technical jargon or raw JSON dumps.

---

## 2. Technology Stack

| Layer | Technology | Role & Responsibility |
| :--- | :--- | :--- |
| **Frontend (Mobile & Web)** | **React Native (Expo / TypeScript)** | Unified cross-platform iOS, Android, and Web (via React Native Web) client for both the **Patient Portal** and **Clinician Portal**. |
| **Native Core Module** | **C++17 (via React Native JSI / TurboModules)** | High-integrity deterministic diff engine, urgent-flag rule evaluator, SHA-256 payload integrity hashing, and HL7 FHIR R4 JSON serializer. |
| **Backend & Database** | **Supabase (PostgreSQL, Auth, Realtime, Edge Functions)** | Row-Level Security (RLS) for PHIPA-compliant tenant isolation, real-time nurse queue subscriptions, and append-only audit triggers. |
| **Healthcare API Layer** | **RESTful HL7 FHIR R4 API (Supabase Edge Functions / Deno)** | Exposes standard FHIR R4 endpoints (`Patient`, `Questionnaire`, `QuestionnaireResponse`, `DocumentReference`, `CommunicationRequest`). |

---

## 3. Visual Design System & UI Tokens (React Native StyleSheet)

Maintain exact visual parity with the **PCMaternal** UI framework across all screens:

### Color Palette
* **Primary Indigo-Navy (`primary`):** `#17224d` (Pressed/Active: `#1f2e66`)
* **Secondary Coastal Teal (`secondary`):** `#4b7c94` (Pressed/Active: `#3d687d`)
* **Header & Footer Chrome (`chromeBg`):** `#f6f8fe` with `1px` border `#e5e9f5` and vertical divider `#d8dfee`
* **Main App Surface (`surfaceBg`):** `#f4f6fd`
* **Soft Lavender-Slate Badges & Callouts (`badgeBg`):** `#eef1fa` with `#17224d` text
* **Card Surface (`cardBg`):** `#ffffff`, `borderRadius: 20` (or `16` for list items), `borderWidth: 1`, `borderColor: '#e5e9f5'`
* **Input Borders (`inputBorder`):** `#d5dceb` on light cards; `#17224d` with `transparent` background on Patient Auth screens
* **Muted Text (`textMuted`):** `#66718e` and `#6b7694`
* **Patient Auth Mesh Gradient (`expo-linear-gradient`):** Multi-stop diagonal gradient blending `#2e4869`, `#8fb1c4`, `#c7e4e7`, and `#edeff4`.
* **Contrast Rule:** Use light, airy surfaces with `#17224d` dark navy text across all inner screens. Do not use dark-background white-text banners.

### Shared Chrome & Brand Emblem
* **Header Bar:** Displays `PCMaternal` (`fontSize: 21, fontWeight: '700', color: '#17224d'`), a `1px` vertical divider (`#d8dfee`), and `Patient portal` or `Clinician portal` on the left, with `Navigating maternity your way.` on the right.
* **Footer Bar:** Displays `© 2026 PCMaternal. All rights reserved.` on the left, and `Privacy policy` / `Terms of use` links on the right.
* **Logo Asset:** Custom SVG (`react-native-svg`) depicting a heart outline enclosing a mother kangaroo with a joey, transitioning into an ECG heartbeat waveform in `#17224d`.

---

## 4. C++17 Core Engine Specification (React Native JSI / TurboModule)

Use **C++17** compiled via NDK (Android) and Xcode/Clang (iOS) and exposed to React Native via JSI (`NativePCMaternalCore`) to guarantee deterministic, side-effect-free clinical rule evaluation and FHIR serialization without JavaScript runtime drift.

### C++ Module Responsibilities
1. **Deterministic Check-In Diff Calculator (`computeSubmissionDiff`):** Compares consecutive `QuestionnaireResponse` structs for a patient and emits exact, unaltered deltas (e.g., `"Pain increased: Previously 3/10 → Now 6/10"`).
2. **Urgent Warning Sign Evaluator (`evaluateUrgentCriteria`):** Evaluates boolean flags marked `urgent = true` in the clinic's `Questionnaire` definition to trigger the calm safety pathway.
3. **Immutable Payload Hasher (`computeIntegrityHash`):** Computes a SHA-256 digest of the patient's raw answers and verbatim comment at submission time so the clinic can verify zero post-submission tampering.
4. **HL7 FHIR R4 Serializer (`serializeToFhirBundle`):** Formats native structs into valid HL7 FHIR R4 `QuestionnaireResponse` JSON bundles for EHR export.

### C++ Header Interface (`PCMaternalCore.hpp`)

```cpp
#pragma once
#include <string>
#include <vector>
#include <map>

namespace pcmaternal {

struct QuestionAnswer {
    std::string questionId;
    std::string questionText;
    std::string sectionId;
    bool isUrgentFlag;
    bool isScale;
    int scaleValue;
    int scaleMax;
    bool boolValue;
};

struct SubmissionRecord {
    std::string responseId;
    std::string patientId;
    std::string checkpointLabel;
    std::string authoredIso8601;
    std::string verbatimComment;
    bool patientCallRequested;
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
```

---

## 5. Supabase Database Schema & Security (PostgreSQL)

Configure Supabase with **Row-Level Security (RLS)** and database triggers to enforce append-only immutability on patient submissions.

### PostgreSQL Schema (`supabase/migrations/001_initial_schema.sql`)

```sql
-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Clinics / Organizations (FHIR Organization)
CREATE TABLE clinics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Profiles (Links Supabase Auth users to Patient or Clinician roles)
CREATE TABLE user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('patient', 'clinician')),
    clinic_id UUID REFERENCES clinics(id),
    full_name TEXT NOT NULL,
    phone TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Postpartum Patient Details (FHIR Patient)
CREATE TABLE patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES user_profiles(id) ON DELETE CASCADE,
    clinic_id UUID NOT NULL REFERENCES clinics(id),
    dob DATE,
    delivery_date DATE NOT NULL,
    delivery_type TEXT NOT NULL CHECK (delivery_type IN ('Vaginal Delivery', 'C-Section')),
    phipa_consent BOOLEAN NOT NULL DEFAULT FALSE,
    consent_timestamp TIMESTAMPTZ,
    ping_active BOOLEAN NOT NULL DEFAULT FALSE,
    ping_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Standardized Clinic Questionnaires (FHIR Questionnaire)
CREATE TABLE questionnaires (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id),
    title TEXT NOT NULL,
    version TEXT NOT NULL DEFAULT '1.0',
    sections JSONB NOT NULL, -- Array of sections & questions
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Clinic Reusable Resource Library (FHIR DocumentReference)
CREATE TABLE clinic_resources (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    clinic_id UUID NOT NULL REFERENCES clinics(id),
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT,
    url TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Immutable Patient Submissions (FHIR QuestionnaireResponse)
CREATE TABLE questionnaire_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    questionnaire_id UUID NOT NULL REFERENCES questionnaires(id),
    submission_type TEXT NOT NULL CHECK (submission_type IN ('Scheduled Check-In', 'New Concern')),
    checkpoint_label TEXT NOT NULL,
    selected_tags TEXT[] NOT NULL DEFAULT '{}',
    answers JSONB NOT NULL, -- Verbatim structured responses
    verbatim_comment TEXT NOT NULL, -- Exact patient words (never altered)
    patient_call_requested BOOLEAN NOT NULL DEFAULT FALSE,
    integrity_hash TEXT NOT NULL, -- SHA-256 generated by C++ module
    review_status TEXT NOT NULL DEFAULT 'awaiting-review'
        CHECK (review_status IN ('awaiting-review', 'call-requested', 'reviewed')),
    authored_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enforce Zero Data Manipulation: Block UPDATEs to patient answers or verbatim_comment
CREATE OR REPLACE FUNCTION prevent_patient_data_mutation()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.answers IS DISTINCT FROM OLD.answers
       OR NEW.verbatim_comment IS DISTINCT FROM OLD.verbatim_comment
       OR NEW.integrity_hash IS DISTINCT FROM OLD.integrity_hash THEN
        RAISE EXCEPTION 'Patient submission answers and verbatim comments are immutable.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_immutable_questionnaire_response
BEFORE UPDATE ON questionnaire_responses
FOR EACH ROW EXECUTE FUNCTION prevent_patient_data_mutation();

-- 7. Append-Only Clinician Follow-Up Actions (FHIR CommunicationRequest / CarePlan)
CREATE TABLE clinician_actions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    response_id UUID NOT NULL REFERENCES questionnaire_responses(id) ON DELETE CASCADE,
    clinician_id UUID NOT NULL REFERENCES user_profiles(id),
    nurse_message TEXT NOT NULL,
    assigned_resource_ids UUID[] NOT NULL DEFAULT '{}',
    call_requested_by_clinician BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Row-Level Security (RLS) Policies
* **`patients`:** Mothers can `SELECT` and `UPDATE` only their own `user_id = auth.uid()` record. Clinicians can `SELECT` all patients matching their `clinic_id`.
* **`questionnaire_responses`:** Mothers can `INSERT` and `SELECT` rows belonging to their `patient_id`. Clinicians can `SELECT` all responses for patients in their `clinic_id` and `UPDATE` only `review_status`.
* **`clinician_actions`:** Clinicians can `INSERT` and `SELECT` actions for their clinic; mothers can `SELECT` actions linked to their own `questionnaire_responses`.

---

## 6. RESTful HL7 FHIR R4 API Specification

Implement the RESTful FHIR layer via **Supabase Edge Functions** (`/functions/v1/fhir/...`) returning `Content-Type: application/fhir+json` and validating Supabase JWT Bearer tokens.

### Endpoints

| Method | Endpoint | FHIR Resource | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/fhir/Patient/:id` | `Patient` | Retrieves patient registration demographics, delivery date/type, and PHIPA consent extension. |
| `POST` | `/fhir/Patient` | `Patient` | Registers a new mother during first-time onboarding and links her to the clinic. |
| `GET` | `/fhir/Questionnaire?clinic=:clinicId` | `Bundle (Questionnaire)` | Fetches the clinic's active standardized postpartum questionnaire template. |
| `PUT` | `/fhir/Questionnaire/:id` | `Questionnaire` | Updates the clinic's standardized questionnaire (one-time clinic setup). |
| `GET` | `/fhir/QuestionnaireResponse?patient=:id` | `Bundle (QuestionnaireResponse)` | Returns chronological, immutable patient check-ins with verbatim answers and notes. |
| `POST` | `/fhir/QuestionnaireResponse` | `QuestionnaireResponse` | Submits a new scheduled check-in or on-demand concern; verifies C++ SHA-256 integrity hash. |
| `GET` | `/fhir/DocumentReference?clinic=:clinicId` | `Bundle (DocumentReference)` | Lists the clinic's pre-uploaded educational resource library. |
| `POST` | `/fhir/DocumentReference` | `DocumentReference` | Adds a new categorized educational resource to the clinic's reusable library. |
| `POST` | `/fhir/CommunicationRequest` | `CommunicationRequest` | Records a clinician's follow-up action (personalized nurse note, assigned resource references, and/or checkup call request) and updates `review_status`. |

### Sample `POST /fhir/QuestionnaireResponse` Payload

```json
{
  "resourceType": "QuestionnaireResponse",
  "status": "completed",
  "questionnaire": "Questionnaire/clinic-postpartum-standard-v1",
  "subject": {
    "reference": "Patient/patient-maya-lin",
    "display": "Maya Lin"
  },
  "authored": "2026-11-29T08:30:00-05:00",
  "extension": [
    {
      "url": "https://pcmaternal.ca/fhir/StructureDefinition/submission-type",
      "valueString": "Scheduled Check-In"
    },
    {
      "url": "https://pcmaternal.ca/fhir/StructureDefinition/patient-call-requested",
      "valueBoolean": false
    },
    {
      "url": "https://pcmaternal.ca/fhir/StructureDefinition/integrity-sha256",
      "valueString": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"
    }
  ],
  "item": [
    {
      "linkId": "physical",
      "text": "Physical Recovery & Pain",
      "item": [
        {
          "linkId": "painScore",
          "text": "Current physical pain level (0 = None, 10 = Severe)",
          "answer": [{ "valueInteger": 6 }]
        },
        {
          "linkId": "incisionConcern",
          "text": "Any new redness, warmth, or swelling at incision/perineum?",
          "answer": [{ "valueBoolean": false }]
        }
      ]
    },
    {
      "linkId": "verbatimComment",
      "text": "Patient's Written Notes",
      "answer": [
        {
          "valueString": "The pain has been getting worse over the last two days, especially when I stand up, and I have had a mild headache since yesterday."
        }
      ]
    }
  ]
}
```

---

## 7. React Native Navigation & Screen Architecture

Use **React Navigation** (`@react-navigation/native` + `@react-navigation/native-stack`) with role-based routing after Supabase Auth login.

### Folder Structure

```text
pcmaternal-app/
├── cpp/
│   ├── PCMaternalCore.hpp          # C++17 deterministic diff, urgent flag & FHIR serializer
│   └── PCMaternalCore.cpp
├── src/
│   ├── native/
│   │   └── NativePCMaternalCore.ts # React Native TurboModule / JSI TypeScript bridge
│   ├── services/
│   │   ├── supabaseClient.ts       # Supabase Auth + Realtime subscription client
│   │   └── fhirApi.ts              # RESTful HL7 FHIR R4 API client
│   ├── theme/
│   │   └── tokens.ts               # Exact #17224d, #f6f8fe, #eef1fa, #e5e9f5 design tokens
│   ├── components/
│   │   ├── PCMaternalLogo.tsx      # Kangaroo + Joey + Heartbeat ECG SVG
│   │   ├── PortalChrome.tsx        # Shared header & footer bars
│   │   └── ImmediateCareModal.tsx  # Calm 911 / Health811 (811) guidance modal
│   └── screens/
│       ├── auth/
│       │   ├── AuthScreen.tsx              # Patient & Clinician Login / Create Account
│       │   └── PatientRegisterScreen.tsx   # One-time postpartum registration + PHIPA consent
│       ├── patient/
│       │   ├── PatientHomeScreen.tsx       # Balanced 2-col workspace, milestone strip, concern box, expandable history
│       │   └── FullCheckInScreen.tsx       # Full-screen standardized questionnaire with calm urgent inline guidance
│       └── clinician/
│           ├── CheckInQueueScreen.tsx      # Multi-mother incoming submissions + C++ deterministic diff cards
│           ├── PatientChartScreen.tsx      # Roster + full question-by-question recovery history
│           └── ClinicSetupScreen.tsx       # One-time questionnaire builder & categorized resource library
└── supabase/
    ├── migrations/001_initial_schema.sql
    └── functions/fhir/index.ts             # RESTful HL7 FHIR R4 Edge Function router
```

### Screen-by-Screen Functional Checklist

1. **AuthScreen (`Patient` & `Clinician` modes):**
   * **Patient Portal:** Diagonal mesh gradient background, transparent `1px solid #17224d` bordered card, `PATIENT PORTAL` badge, `Welcome back` / `Welcome`, Kangaroo-ECG SVG, transparent outlined inputs with `Show`/`Hide` password toggle, and `Create an account` toggle leading to `PatientRegisterScreen`.
   * **Clinician Portal:** Solid `#f4f6fd` background, pure white card (`#ffffff`, border `#e5e9f5`), `CLINICIAN PORTAL` `#eef1fa` badge, routes directly to `CheckInQueueScreen`.
2. **PatientRegisterScreen (One-Time Onboarding):**
   * Collects Full Name, Delivery Date, Delivery Type (`Vaginal Delivery` / `C-Section`), Phone Number, and PHIPA Consent checkbox.
   * Calls `POST /fhir/Patient` so both portals immediately share the baseline record.
3. **PatientHomeScreen:**
   * **Welcome & 6-Week Milestone Card:** White card with `PATIENT PORTAL • WEEK X OF 6` badge, `Good morning, [FirstName]`, Kangaroo-ECG logo, and 3 milestone tiles (`Day 3`, `Day 14`, `Week 5`).
   * **Scheduled Check-In Card (when `ping_active = true`):** Displays nurse invitation and `Start Check-In →` button navigating to `FullCheckInScreen`.
   * **"Share a New Concern Anytime" Composer:** Free-text input, `Open full check-in form ↗` link, interactive topic tag pills (`+ Physical & Pain`, `+ Headache / BP`, `+ Mood & Rest`, `+ Feeding` add/remove chips inside the composer; `Urgent Signs` opens `ImmediateCareModal`), `Request a call` toggle, and `Send concern ↑` button calling `POST /fhir/QuestionnaireResponse`.
   * **Previous Visits & Updates Accordion:** Realtime list of submissions (`Awaiting review`, `Call scheduled`, `Reviewed`). Tapping any row reliably expands/collapses to show the mother's verbatim comment, nurse reply, call-requested badge, and clickable resource links.
   * **Your Assigned Guides Card:** Lists all educational links pushed by the clinic nurse.
4. **FullCheckInScreen:**
   * Full-screen questionnaire organized by section (`0–10` and `1–5` sliders, `No` / `Yes` toggles).
   * Selecting `Yes` on an `urgent: true` question highlights the card gently in soft amber and reveals a calm inline care note (no sudden red pop-up). Submitting with an urgent `Yes` presents `ImmediateCareModal` (`Call 911`, `Call Health811 (811)`, `Go Back`).
5. **Clinician Portal (`CheckInQueueScreen`, `PatientChartScreen`, `ClinicSetupScreen`):**
   * **Shift Overview Strip:** Live counts for `Active Postpartum Mothers`, `Needs Review`, `Call Requested`, and `Reviewed`.
   * **Submitted Check-Ins Tab:** Multi-mother queue on the left; selected submission on the right displaying C++ deterministic diffs (`Changes Since Previous Check-In`), structured answers, verbatim `Patient's Notes`, nurse message input, multi-select resource pills, **Request Checkup Call**, and **Send Message & Resources** (`POST /fhir/CommunicationRequest`).
   * **Patient Charts Tab:** Switchable clinic roster + chronological full question-by-question questionnaire responses (every question and exact answer displayed clearly without summarization).
   * **Clinic Forms & Resources Tab:** One-time setup allowing clinicians to add questions by section (`PUT /fhir/Questionnaire/:id`) and add educational links via a topic category dropdown (`POST /fhir/DocumentReference`).