-- Seed Data for PCMaternal — Grand River Postpartum Clinic

-- 1. Clinic
INSERT INTO clinics (id, name)
VALUES ('11111111-1111-1111-1111-111111111111', 'Grand River Postpartum Clinic')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

-- 2. Standardized Clinic Questionnaires (Default Branching Check-In + EPDS + Sepsis Presets)
INSERT INTO questionnaires (
    id, clinic_id, slug, title, description, version, category, source, is_default, scoring_mode, max_score, sections, is_active
)
VALUES
(
    '22222222-2222-2222-2222-222222222222',
    '11111111-1111-1111-1111-111111111111',
    'postpartum-recovery-checkin',
    'Postpartum Recovery Check-In',
    'Standard clickable recovery check-in covering physical healing, stitches, infection signs, breastfeeding/mastitis, daily patterns, mood, and safety.',
    '2.0',
    'default_checkin',
    'built_in',
    TRUE,
    'none',
    NULL,
    '[
      {
        "id": "physical",
        "tagLabel": "Physical & Pain",
        "title": "Physical Recovery, Stitches & Infection Signs",
        "questions": [
          { "id": "painScore", "label": "Current physical pain level (0 = None, 10 = Severe)", "type": "scale", "min": 0, "max": 10, "minLabel": "None", "maxLabel": "Severe" },
          { "id": "hasStitches", "label": "Do you have stitches (C-section incision or perineal/vaginal)?", "type": "boolean" },
          { "id": "stitchesPain", "label": "Is there pain or worsening soreness at the stitches?", "type": "boolean", "enableWhen": [{ "questionId": "hasStitches", "operator": "=", "answerBoolean": true }] },
          { "id": "stitchesSwollen", "label": "Is the area around the stitches swollen?", "type": "boolean", "enableWhen": [{ "questionId": "hasStitches", "operator": "=", "answerBoolean": true }] },
          { "id": "stitchesHot", "label": "Is the area around the stitches hot or warm to the touch?", "type": "boolean", "enableWhen": [{ "questionId": "hasStitches", "operator": "=", "answerBoolean": true }] },
          { "id": "stitchesRedness", "label": "Is there new or spreading redness around the stitches?", "type": "boolean", "enableWhen": [{ "questionId": "hasStitches", "operator": "=", "answerBoolean": true }] },
          { "id": "stitchesPus", "label": "Is there any pus or cloudy/yellow-green drainage from the stitches?", "type": "boolean", "enableWhen": [{ "questionId": "hasStitches", "operator": "=", "answerBoolean": true }] },
          { "id": "stitchesSmell", "label": "Is there a foul or unusual smell from the stitches/incision?", "type": "boolean", "enableWhen": [{ "questionId": "hasStitches", "operator": "=", "answerBoolean": true }] },
          { "id": "abnormalDischargePus", "label": "Any pus-like or unusual vaginal discharge?", "type": "boolean" },
          { "id": "foulSmell", "label": "Any foul-smelling vaginal bleeding or discharge?", "type": "boolean" },
          { "id": "bleedingIncrease", "label": "Has vaginal bleeding increased or turned bright red again?", "type": "boolean" },
          { "id": "feverChills", "label": "Do you have a fever (38°C / 100.4°F or higher) or chills?", "type": "boolean" }
        ]
      },
      {
        "id": "feeding",
        "tagLabel": "Breastfeeding & Mastitis",
        "title": "Breastfeeding & Mastitis Check",
        "questions": [
          { "id": "isBreastfeeding", "label": "Are you currently breastfeeding or pumping?", "type": "boolean" },
          { "id": "breastPain", "label": "Are you having breast pain, tenderness, or burning?", "type": "boolean", "enableWhen": [{ "questionId": "isBreastfeeding", "operator": "=", "answerBoolean": true }] },
          { "id": "breastRedWarm", "label": "Is there a red, warm, or hot patch on either breast?", "type": "boolean", "enableWhen": [{ "questionId": "isBreastfeeding", "operator": "=", "answerBoolean": true }] },
          { "id": "breastHardLump", "label": "Do you feel a hard lump or clogged area that does not soften after feeding?", "type": "boolean", "enableWhen": [{ "questionId": "isBreastfeeding", "operator": "=", "answerBoolean": true }] },
          { "id": "breastFluLike", "label": "Are you having chills, body aches, or flu-like symptoms with breast discomfort?", "type": "boolean", "enableWhen": [{ "questionId": "isBreastfeeding", "operator": "=", "answerBoolean": true }] },
          { "id": "nippleCracked", "label": "Are your nipples cracked, bleeding, or painful when latching?", "type": "boolean", "enableWhen": [{ "questionId": "isBreastfeeding", "operator": "=", "answerBoolean": true }] },
          { "id": "breastPusDischarge", "label": "Any pus or unusual discharge from the nipple?", "type": "boolean", "enableWhen": [{ "questionId": "isBreastfeeding", "operator": "=", "answerBoolean": true }] }
        ]
      },
      {
        "id": "neuro_bp",
        "tagLabel": "Headache / BP",
        "title": "Headache & Blood Pressure",
        "questions": [
          { "id": "persistentHeadache", "label": "New or persistent headache that does not improve with rest?", "type": "boolean" },
          { "id": "visionChanges", "label": "Blurry vision, flashing lights, or spots?", "type": "boolean", "urgent": true, "urgentCategory": "physical" },
          { "id": "upperAbdominalPain", "label": "Pain in your upper right belly or under your ribs?", "type": "boolean", "enableWhen": [{ "questionId": "persistentHeadache", "operator": "=", "answerBoolean": true }] }
        ]
      },
      {
        "id": "daily_patterns",
        "tagLabel": "Sleep & Nutrition",
        "title": "Daily Patterns — Sleep, Eating & Drinking",
        "questions": [
          {
            "id": "sleepPattern",
            "label": "How have your sleep patterns been lately?",
            "type": "choice",
            "options": [
              { "value": "resting_when_baby_sleeps", "label": "Resting when baby sleeps" },
              { "value": "broken_minimal", "label": "Very broken / minimal sleep" },
              { "value": "unable_to_sleep", "label": "Trouble sleeping even when baby sleeps" },
              { "value": "severe_exhaustion", "label": "Severe exhaustion" }
            ]
          },
          {
            "id": "eatingPattern",
            "label": "How have your eating patterns been?",
            "type": "choice",
            "options": [
              { "value": "regular_meals", "label": "Eating regular meals/snacks" },
              { "value": "low_appetite", "label": "Low appetite / skipping meals" },
              { "value": "barely_eating", "label": "Barely eating" },
              { "value": "nausea_not_keeping_down", "label": "Nausea / trouble keeping food down" }
            ]
          },
          {
            "id": "drinkingPattern",
            "label": "How have your drinking and hydration patterns been?",
            "type": "choice",
            "options": [
              { "value": "plenty_of_fluids", "label": "Drinking plenty of fluids" },
              { "value": "less_than_usual", "label": "Drinking less than usual" },
              { "value": "struggling_to_hydrate", "label": "Struggling to stay hydrated / keep fluids down" }
            ]
          }
        ]
      },
      {
        "id": "wellbeing",
        "tagLabel": "Mood & Safety",
        "title": "Mood & Emotional Well-Being",
        "questions": [
          {
            "id": "moodPattern",
            "label": "How has your mood been over the last few days?",
            "type": "choice",
            "options": [
              { "value": "steady_supported", "label": "Mostly steady & supported" },
              { "value": "up_and_down", "label": "Up and down / tearful" },
              { "value": "anxious_on_edge", "label": "Anxious or on edge" },
              { "value": "low_overwhelmed", "label": "Low, sad, or overwhelmed" }
            ]
          },
          { "id": "moodScore", "label": "How supported and rested have you felt? (1 = Overwhelmed, 5 = Supported)", "type": "scale", "min": 1, "max": 5, "minLabel": "Overwhelmed", "maxLabel": "Supported" },
          { "id": "thoughtsOfHarm", "label": "Do you have thoughts of hurting yourself and/or your baby or others?", "helperText": "You are not alone — support is available right away via 911, 9-8-8 (call or text), or Health811.", "type": "boolean", "urgent": true, "urgentCategory": "mental_health" }
        ]
      },
      {
        "id": "urgent_safety",
        "tagLabel": "Urgent Signs",
        "title": "Urgent Physical Warning Signs",
        "questions": [
          { "id": "chestPainBreathing", "label": "Chest pain, fast heart rate, or trouble breathing?", "type": "boolean", "urgent": true, "urgentCategory": "physical" },
          { "id": "heavyBleedingPad", "label": "Soaking through 1 or more pads in under an hour?", "type": "boolean", "urgent": true, "urgentCategory": "physical" }
        ]
      }
    ]'::jsonb,
    TRUE
),
(
    '22222222-2222-2222-2222-222222222223',
    '11111111-1111-1111-1111-111111111111',
    'epds-v1',
    'Edinburgh Postnatal Depression Scale (EPDS)',
    'Validated 10-question postpartum emotional well-being questionnaire reflecting how you have felt over the past 7 days.',
    '1.0',
    'screening',
    'built_in',
    FALSE,
    'sum',
    30,
    '[
      {
        "id": "epds_past_7_days",
        "tagLabel": "EPDS Mood Screen",
        "title": "In the past 7 days...",
        "description": "Please select the answer that comes closest to how you have felt in the past 7 days, not just how you feel today.",
        "questions": [
          { "id": "epds_q1", "label": "1. I have been able to laugh and see the funny side of things", "type": "choice", "options": [{ "value": "0", "label": "As much as I always could", "score": 0 }, { "value": "1", "label": "Not quite so much now", "score": 1 }, { "value": "2", "label": "Definitely not so much now", "score": 2 }, { "value": "3", "label": "Not at all", "score": 3 }] },
          { "id": "epds_q2", "label": "2. I have looked forward with enjoyment to things", "type": "choice", "options": [{ "value": "0", "label": "As much as I ever did", "score": 0 }, { "value": "1", "label": "Rather less than I used to", "score": 1 }, { "value": "2", "label": "Definitely less than I used to", "score": 2 }, { "value": "3", "label": "Hardly at all", "score": 3 }] },
          { "id": "epds_q3", "label": "3. I have blamed myself unnecessarily when things went wrong", "type": "choice", "options": [{ "value": "3", "label": "Yes, most of the time", "score": 3 }, { "value": "2", "label": "Yes, some of the time", "score": 2 }, { "value": "1", "label": "Not very often", "score": 1 }, { "value": "0", "label": "No, never", "score": 0 }] },
          { "id": "epds_q4", "label": "4. I have been anxious or worried for no good reason", "type": "choice", "options": [{ "value": "0", "label": "No, not at all", "score": 0 }, { "value": "1", "label": "Hardly ever", "score": 1 }, { "value": "2", "label": "Yes, sometimes", "score": 2 }, { "value": "3", "label": "Yes, very often", "score": 3 }] },
          { "id": "epds_q5", "label": "5. I have felt scared or panicky for no very good reason", "type": "choice", "options": [{ "value": "3", "label": "Yes, quite a lot", "score": 3 }, { "value": "2", "label": "Yes, sometimes", "score": 2 }, { "value": "1", "label": "No, not much", "score": 1 }, { "value": "0", "label": "No, not at all", "score": 0 }] },
          { "id": "epds_q6", "label": "6. Things have been getting on top of me", "type": "choice", "options": [{ "value": "3", "label": "Yes, most of the time I haven''t been able to cope at all", "score": 3 }, { "value": "2", "label": "Yes, sometimes I haven''t been coping as well as usual", "score": 2 }, { "value": "1", "label": "No, most of the time I have coped quite well", "score": 1 }, { "value": "0", "label": "No, I have been coping as well as ever", "score": 0 }] },
          { "id": "epds_q7", "label": "7. I have been so unhappy that I have had difficulty sleeping", "type": "choice", "options": [{ "value": "3", "label": "Yes, most of the time", "score": 3 }, { "value": "2", "label": "Yes, sometimes", "score": 2 }, { "value": "1", "label": "Not very often", "score": 1 }, { "value": "0", "label": "No, not at all", "score": 0 }] },
          { "id": "epds_q8", "label": "8. I have felt sad or miserable", "type": "choice", "options": [{ "value": "3", "label": "Yes, most of the time", "score": 3 }, { "value": "2", "label": "Yes, quite often", "score": 2 }, { "value": "1", "label": "Not very often", "score": 1 }, { "value": "0", "label": "No, not at all", "score": 0 }] },
          { "id": "epds_q9", "label": "9. I have been so unhappy that I have been crying", "type": "choice", "options": [{ "value": "3", "label": "Yes, most of the time", "score": 3 }, { "value": "2", "label": "Yes, quite often", "score": 2 }, { "value": "1", "label": "Only occasionally", "score": 1 }, { "value": "0", "label": "No, never", "score": 0 }] },
          { "id": "epds_q10", "label": "10. The thought of harming myself has occurred to me", "type": "choice", "urgentCategory": "mental_health", "options": [{ "value": "3", "label": "Yes, quite often", "score": 3, "urgent": true, "urgentCategory": "mental_health" }, { "value": "2", "label": "Sometimes", "score": 2, "urgent": true, "urgentCategory": "mental_health" }, { "value": "1", "label": "Hardly ever", "score": 1, "urgent": true, "urgentCategory": "mental_health" }, { "value": "0", "label": "Never", "score": 0 }] }
        ]
      }
    ]'::jsonb,
    TRUE
),
(
    '22222222-2222-2222-2222-222222222224',
    '11111111-1111-1111-1111-111111111111',
    'postpartum-sepsis-screen-v1',
    'Postpartum Infection & Sepsis Symptom Check',
    'Focused clickable infection screening checklist for mothers reporting fever, chills, incision drainage, or worsening pain.',
    '1.0',
    'screening',
    'built_in',
    FALSE,
    'none',
    NULL,
    '[
      {
        "id": "sepsis_vitals",
        "tagLabel": "Infection / Sepsis",
        "title": "Temperature, Breathing & General Signs",
        "questions": [
          { "id": "sepsisFeverOrCold", "label": "Temperature of 38°C (100.4°F) or higher, OR feeling unusually cold (< 36°C)?", "type": "boolean", "urgent": true, "urgentCategory": "physical" },
          { "id": "sepsisShakingChills", "label": "Uncontrollable shaking chills (rigors) or severe muscle aches?", "type": "boolean" },
          { "id": "sepsisFastHeartOrBreath", "label": "Rapid heartbeat at rest or unusually fast / labored breathing?", "type": "boolean", "urgent": true, "urgentCategory": "physical" },
          { "id": "sepsisConfusionDizziness", "label": "New confusion, extreme drowsiness, or feeling faint when standing?", "type": "boolean", "urgent": true, "urgentCategory": "physical" }
        ]
      },
      {
        "id": "sepsis_source",
        "tagLabel": "Infection Source",
        "title": "Localized Infection Signs",
        "questions": [
          { "id": "sepsisWoundDrainage", "label": "Spreading redness, heat, pus, or worsening pain at an incision or perineal tear?", "type": "boolean" },
          { "id": "sepsisFoulLochia", "label": "Foul-smelling vaginal discharge or worsening lower belly tenderness?", "type": "boolean" },
          { "id": "sepsisUrinaryPain", "label": "Pain or burning when urinating, or flank/lower back pain?", "type": "boolean" },
          { "id": "sepsisBreastInflammation", "label": "Hot, red, painful breast area with flu-like symptoms?", "type": "boolean" }
        ]
      }
    ]'::jsonb,
    TRUE
)
ON CONFLICT (id) DO UPDATE SET
    slug = EXCLUDED.slug,
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    version = EXCLUDED.version,
    category = EXCLUDED.category,
    source = EXCLUDED.source,
    is_default = EXCLUDED.is_default,
    scoring_mode = EXCLUDED.scoring_mode,
    max_score = EXCLUDED.max_score,
    sections = EXCLUDED.sections;

-- 3. Clinic Educational Resource Library
INSERT INTO clinic_resources (id, clinic_id, category, title, summary, url)
VALUES
    (
        '33333333-3333-3333-3333-333333333301',
        '11111111-1111-1111-1111-111111111111',
        'Physical Recovery',
        'Postpartum Physical Recovery & Pain Guide (PHAC)',
        'What normal healing looks like in weeks 1–6 and when to contact your care team.',
        'https://www.canada.ca/en/public-health/services/publications/healthy-living/maternity-newborn-care-guidelines.html'
    ),
    (
        '33333333-3333-3333-3333-333333333302',
        '11111111-1111-1111-1111-111111111111',
        'Headache & Blood Pressure',
        'Postpartum Headaches & Blood Pressure Checklist (CDC)',
        'How to monitor headaches and blood pressure changes after delivery.',
        'https://www.cdc.gov/hearher/maternal-warning-signs/index.html'
    ),
    (
        '33333333-3333-3333-3333-333333333303',
        '11111111-1111-1111-1111-111111111111',
        'Mood & Well-Being',
        'Postpartum Mood, Anxiety & Local Support (Canada.ca)',
        'Practical rest strategies and Ontario perinatal mental health support lines.',
        'https://www.canada.ca/en/public-health/services/child-infant-health/postpartum-health-guide.html'
    ),
    (
        '33333333-3333-3333-3333-333333333304',
        '11111111-1111-1111-1111-111111111111',
        'Feeding & Lactation',
        'Ontario Health811 & Lactation Support Directory',
        '24/7 registered nurse feeding support and local breastfeeding clinics.',
        'https://health811.ontario.ca/'
    )
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, summary = EXCLUDED.summary, url = EXCLUDED.url;

-- 4. Auth Users, Clinical Profiles, Form Assignments & Demo Submissions
DO $$
DECLARE
    nurse_user_id  UUID := '44444444-4444-4444-4444-444444444400';
    maya_user_id   UUID := '44444444-4444-4444-4444-444444444401';
    priya_user_id  UUID := '44444444-4444-4444-4444-444444444402';
    elena_user_id  UUID := '44444444-4444-4444-4444-444444444403';
    hannah_user_id UUID := '44444444-4444-4444-4444-444444444404';
BEGIN
    INSERT INTO auth.users (
        id, email, raw_app_meta_data, raw_user_meta_data,
        created_at, updated_at, email_confirmed_at,
        confirmation_token, recovery_token, email_change_token_new, email_change,
        instance_id, aud, role, encrypted_password
    )
    VALUES
        (nurse_user_id, 's.jenkins@grhosp.on.ca', '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name": "Sarah Jenkins, RN", "role": "clinician"}'::jsonb, NOW(), NOW(), NOW(), '', '', '', '', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', extensions.crypt('Password123!', extensions.gen_salt('bf'))),
        (maya_user_id, 'maya.lin@example.com', '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name": "Maya Lin", "role": "patient"}'::jsonb, NOW(), NOW(), NOW(), '', '', '', '', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', extensions.crypt('Password123!', extensions.gen_salt('bf'))),
        (priya_user_id, 'priya.patel@example.com', '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name": "Priya Patel", "role": "patient"}'::jsonb, NOW(), NOW(), NOW(), '', '', '', '', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', extensions.crypt('Password123!', extensions.gen_salt('bf'))),
        (elena_user_id, 'elena.r@example.com', '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name": "Elena Rostova", "role": "patient"}'::jsonb, NOW(), NOW(), NOW(), '', '', '', '', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', extensions.crypt('Password123!', extensions.gen_salt('bf'))),
        (hannah_user_id, 'hannah.brooks@example.com', '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name": "Hannah Brooks", "role": "patient"}'::jsonb, NOW(), NOW(), NOW(), '', '', '', '', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', extensions.crypt('Password123!', extensions.gen_salt('bf')))
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES
        (nurse_user_id, nurse_user_id, format('{"sub":"%s","email":"s.jenkins@grhosp.on.ca"}', nurse_user_id)::jsonb, 'email', nurse_user_id::text, NOW(), NOW(), NOW()),
        (maya_user_id, maya_user_id, format('{"sub":"%s","email":"maya.lin@example.com"}', maya_user_id)::jsonb, 'email', maya_user_id::text, NOW(), NOW(), NOW()),
        (priya_user_id, priya_user_id, format('{"sub":"%s","email":"priya.patel@example.com"}', priya_user_id)::jsonb, 'email', priya_user_id::text, NOW(), NOW(), NOW()),
        (elena_user_id, elena_user_id, format('{"sub":"%s","email":"elena.r@example.com"}', elena_user_id)::jsonb, 'email', elena_user_id::text, NOW(), NOW(), NOW()),
        (hannah_user_id, hannah_user_id, format('{"sub":"%s","email":"hannah.brooks@example.com"}', hannah_user_id)::jsonb, 'email', hannah_user_id::text, NOW(), NOW(), NOW())
    ON CONFLICT DO NOTHING;

    INSERT INTO user_profiles (id, role, clinic_id, full_name, phone)
    VALUES
        (nurse_user_id, 'clinician', '11111111-1111-1111-1111-111111111111', 'Sarah Jenkins, RN', '(519) 555-0100'),
        (maya_user_id, 'patient', '11111111-1111-1111-1111-111111111111', 'Maya Lin', '(519) 555-0148'),
        (priya_user_id, 'patient', '11111111-1111-1111-1111-111111111111', 'Priya Patel', '(519) 555-0173'),
        (elena_user_id, 'patient', '11111111-1111-1111-1111-111111111111', 'Elena Rostova', '(519) 555-0199'),
        (hannah_user_id, 'patient', '11111111-1111-1111-1111-111111111111', 'Hannah Brooks', '(519) 555-0211')
    ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, role = EXCLUDED.role;

    INSERT INTO patients (
        id, user_id, clinic_id, dob, baby_dob, delivery_date, delivery_type,
        allergies, blood_type, current_medications, health_conditions, mental_health_history, family_history,
        phipa_consent, consent_timestamp, ping_active, ping_message
    )
    VALUES
        (
            '55555555-5555-5555-5555-555555555501',
            maya_user_id,
            '11111111-1111-1111-1111-111111111111',
            '1996-04-12',
            CURRENT_DATE - INTERVAL '14 days',
            CURRENT_DATE - INTERVAL '14 days',
            'Vaginal Delivery',
            ARRAY['Penicillin'],
            'O+',
            'Prenatal vitamin, Ibuprofen 400mg PRN',
            '2nd-degree perineal tear with stitches; mild anemia',
            'None reported',
            'Maternal hypertension',
            TRUE,
            NOW() - INTERVAL '14 days',
            TRUE,
            'Sarah Jenkins, RN invited you to complete your Day 14 check-in'
        ),
        (
            '55555555-5555-5555-5555-555555555502',
            priya_user_id,
            '11111111-1111-1111-1111-111111111111',
            '1994-09-03',
            CURRENT_DATE - INTERVAL '6 days',
            CURRENT_DATE - INTERVAL '6 days',
            'C-Section',
            ARRAY['Latex'],
            'A+',
            'Acetaminophen 500mg, Ibuprofen 400mg, Iron supplement',
            'Gestational diabetes (resolved postpartum)',
            'None reported',
            'Type 2 diabetes',
            TRUE,
            NOW() - INTERVAL '6 days',
            FALSE,
            ''
        ),
        (
            '55555555-5555-5555-5555-555555555503',
            elena_user_id,
            '11111111-1111-1111-1111-111111111111',
            '1992-11-19',
            CURRENT_DATE - INTERVAL '21 days',
            CURRENT_DATE - INTERVAL '21 days',
            'Vaginal Delivery',
            ARRAY[]::text[],
            'B+',
            'Vitamin D 1000 IU',
            'Uncomplicated delivery',
            'History of generalized anxiety',
            'Postpartum depression (sister)',
            TRUE,
            NOW() - INTERVAL '21 days',
            FALSE,
            ''
        ),
        (
            '55555555-5555-5555-5555-555555555504',
            hannah_user_id,
            '11111111-1111-1111-1111-111111111111',
            '1995-07-10',
            CURRENT_DATE - INTERVAL '4 days',
            CURRENT_DATE - INTERVAL '4 days',
            'C-Section',
            ARRAY['Sulfa drugs'],
            'O-',
            'Labetalol 100mg BID, Prenatal vitamin',
            'Gestational hypertension',
            'None reported',
            'Preeclampsia (mother)',
            TRUE,
            NOW() - INTERVAL '4 days',
            FALSE,
            ''
        )
    ON CONFLICT (id) DO UPDATE SET
        delivery_date = EXCLUDED.delivery_date,
        baby_dob = EXCLUDED.baby_dob,
        allergies = EXCLUDED.allergies,
        blood_type = EXCLUDED.blood_type,
        current_medications = EXCLUDED.current_medications,
        health_conditions = EXCLUDED.health_conditions,
        mental_health_history = EXCLUDED.mental_health_history,
        family_history = EXCLUDED.family_history,
        ping_active = EXCLUDED.ping_active;

    -- Assign EPDS to Elena Rostova following Day 21 anxiety note
    INSERT INTO patient_form_assignments (
        id, clinic_id, patient_id, questionnaire_id, assigned_by, note, status, created_at
    )
    VALUES (
        '88888888-8888-8888-8888-888888888801',
        '11111111-1111-1111-1111-111111111111',
        '55555555-5555-5555-5555-555555555503',
        '22222222-2222-2222-2222-222222222223',
        nurse_user_id,
        'Optional 7-day emotional well-being check-in following your Day 21 note about evening anxiety.',
        'pending',
        NOW() - INTERVAL '22 hours'
    )
    ON CONFLICT (id) DO NOTHING;

    -- Priya's Day 2 baseline check-in
    INSERT INTO questionnaire_responses (
        id, patient_id, questionnaire_id, questionnaire_title, submission_type, checkpoint_label, selected_tags,
        answers, verbatim_comment, patient_call_requested, patient_profile_snapshot, integrity_hash, review_status, authored_at
    )
    VALUES (
        '66666666-6666-6666-6666-666666666604',
        '55555555-5555-5555-5555-555555555502',
        '22222222-2222-2222-2222-222222222222',
        'Postpartum Recovery Check-In',
        'Scheduled Check-In',
        'Day 2 Check-In',
        ARRAY['Physical & Pain'],
        '{"painScore": 3, "hasStitches": true, "stitchesPain": false, "stitchesSwollen": false, "stitchesHot": false, "stitchesRedness": false, "stitchesPus": false, "stitchesSmell": false, "abnormalDischargePus": false, "foulSmell": false, "bleedingIncrease": false, "feverChills": false, "isBreastfeeding": true, "breastPain": false, "breastRedWarm": false, "breastHardLump": false, "breastFluLike": false, "nippleCracked": false, "breastPusDischarge": false, "persistentHeadache": false, "visionChanges": false, "sleepPattern": "resting_when_baby_sleeps", "eatingPattern": "regular_meals", "drinkingPattern": "plenty_of_fluids", "moodPattern": "steady_supported", "moodScore": 4, "thoughtsOfHarm": false, "chestPainBreathing": false, "heavyBleedingPad": false}'::jsonb,
        'Moving slowly after discharge, managing soreness with scheduled ibuprofen.',
        FALSE,
        '{"fullName": "Priya Patel", "dob": "1994-09-03", "deliveryType": "C-Section", "bloodType": "A+", "allergies": ["Latex"], "currentMedications": "Acetaminophen 500mg, Ibuprofen 400mg, Iron supplement", "healthConditions": "Gestational diabetes (resolved postpartum)", "mentalHealthHistory": "None reported", "familyHistory": "Type 2 diabetes"}'::jsonb,
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b858',
        'reviewed',
        NOW() - INTERVAL '4 days'
    )
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO clinician_actions (
        id, response_id, clinician_id, nurse_message, assigned_resource_ids, call_requested_by_clinician, created_at
    )
    VALUES (
        '77777777-7777-7777-7777-777777777704',
        '66666666-6666-6666-6666-666666666604',
        nurse_user_id,
        'Great to hear you are resting well, Priya. Keep the dressing clean and dry and let us know if warmth or redness appears.',
        ARRAY['33333333-3333-3333-3333-333333333301'::uuid],
        FALSE,
        NOW() - INTERVAL '3 days 22 hours'
    )
    ON CONFLICT (id) DO NOTHING;

    -- Hannah's Day 4 Headache Check (Awaiting Review)
    INSERT INTO questionnaire_responses (
        id, patient_id, questionnaire_id, questionnaire_title, submission_type, checkpoint_label, selected_tags,
        answers, verbatim_comment, patient_call_requested, patient_profile_snapshot, integrity_hash, review_status, authored_at
    )
    VALUES (
        '66666666-6666-6666-6666-666666666605',
        '55555555-5555-5555-5555-555555555504',
        '22222222-2222-2222-2222-222222222222',
        'Postpartum Recovery Check-In',
        'New Concern',
        'Day 4 • Headache & BP Check',
        ARRAY['Headache / BP'],
        '{"painScore": 4, "hasStitches": true, "stitchesPain": false, "stitchesSwollen": false, "stitchesHot": false, "stitchesRedness": false, "stitchesPus": false, "stitchesSmell": false, "abnormalDischargePus": false, "foulSmell": false, "bleedingIncrease": false, "feverChills": false, "isBreastfeeding": false, "persistentHeadache": true, "visionChanges": false, "upperAbdominalPain": false, "sleepPattern": "broken_minimal", "eatingPattern": "low_appetite", "drinkingPattern": "less_than_usual", "moodPattern": "anxious_on_edge", "moodScore": 3, "thoughtsOfHarm": false, "chestPainBreathing": false, "heavyBleedingPad": false}'::jsonb,
        'Woke up with a dull frontal headache that did not go away after drinking water and resting for an hour.',
        FALSE,
        '{"fullName": "Hannah Brooks", "dob": "1995-07-10", "deliveryType": "C-Section", "bloodType": "O-", "allergies": ["Sulfa drugs"], "currentMedications": "Labetalol 100mg BID, Prenatal vitamin", "healthConditions": "Gestational hypertension", "mentalHealthHistory": "None reported", "familyHistory": "Preeclampsia (mother)"}'::jsonb,
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b859',
        'awaiting-review',
        NOW() - INTERVAL '3 hours'
    )
    ON CONFLICT (id) DO NOTHING;

    -- Priya's Day 6 Incision Check (Awaiting Review)
    INSERT INTO questionnaire_responses (
        id, patient_id, questionnaire_id, questionnaire_title, submission_type, checkpoint_label, selected_tags,
        answers, verbatim_comment, patient_call_requested, patient_profile_snapshot, integrity_hash, review_status, authored_at
    )
    VALUES (
        '66666666-6666-6666-6666-666666666601',
        '55555555-5555-5555-5555-555555555502',
        '22222222-2222-2222-2222-222222222222',
        'Postpartum Recovery Check-In',
        'New Concern',
        'Day 6 • Incision Check',
        ARRAY['Physical & Pain'],
        '{"painScore": 5, "hasStitches": true, "stitchesPain": true, "stitchesSwollen": true, "stitchesHot": true, "stitchesRedness": true, "stitchesPus": false, "stitchesSmell": false, "abnormalDischargePus": false, "foulSmell": false, "bleedingIncrease": false, "feverChills": false, "isBreastfeeding": true, "breastPain": false, "breastRedWarm": false, "breastHardLump": false, "breastFluLike": false, "nippleCracked": false, "breastPusDischarge": false, "persistentHeadache": false, "visionChanges": false, "sleepPattern": "broken_minimal", "eatingPattern": "regular_meals", "drinkingPattern": "plenty_of_fluids", "moodPattern": "steady_supported", "moodScore": 3, "thoughtsOfHarm": false, "chestPainBreathing": false, "heavyBleedingPad": false}'::jsonb,
        'The right corner of my C-section bandage feels a little warm and tender since last night, no fever though.',
        TRUE,
        '{"fullName": "Priya Patel", "dob": "1994-09-03", "deliveryType": "C-Section", "bloodType": "A+", "allergies": ["Latex"], "currentMedications": "Acetaminophen 500mg, Ibuprofen 400mg, Iron supplement", "healthConditions": "Gestational diabetes (resolved postpartum)", "mentalHealthHistory": "None reported", "familyHistory": "Type 2 diabetes"}'::jsonb,
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
        'awaiting-review',
        NOW() - INTERVAL '2 hours'
    )
    ON CONFLICT (id) DO NOTHING;

    -- Elena's Day 21 Check-In (Reviewed)
    INSERT INTO questionnaire_responses (
        id, patient_id, questionnaire_id, questionnaire_title, submission_type, checkpoint_label, selected_tags,
        answers, verbatim_comment, patient_call_requested, patient_profile_snapshot, integrity_hash, review_status, authored_at
    )
    VALUES (
        '66666666-6666-6666-6666-666666666602',
        '55555555-5555-5555-5555-555555555503',
        '22222222-2222-2222-2222-222222222222',
        'Postpartum Recovery Check-In',
        'Scheduled Check-In',
        'Day 21 Check-In',
        ARRAY['Mood & Safety', 'Sleep & Nutrition'],
        '{"painScore": 1, "hasStitches": false, "abnormalDischargePus": false, "foulSmell": false, "bleedingIncrease": false, "feverChills": false, "isBreastfeeding": true, "breastPain": false, "breastRedWarm": false, "breastHardLump": false, "breastFluLike": false, "nippleCracked": false, "breastPusDischarge": false, "persistentHeadache": false, "visionChanges": false, "sleepPattern": "unable_to_sleep", "eatingPattern": "low_appetite", "drinkingPattern": "plenty_of_fluids", "moodPattern": "anxious_on_edge", "moodScore": 2, "thoughtsOfHarm": false, "chestPainBreathing": false, "heavyBleedingPad": false}'::jsonb,
        'Physical healing is fine now, just feeling really anxious in the evenings and having trouble sleeping even when the baby sleeps.',
        FALSE,
        '{"fullName": "Elena Rostova", "dob": "1992-11-19", "deliveryType": "Vaginal Delivery", "bloodType": "B+", "allergies": [], "currentMedications": "Vitamin D 1000 IU", "healthConditions": "Uncomplicated delivery", "mentalHealthHistory": "History of generalized anxiety", "familyHistory": "Postpartum depression (sister)"}'::jsonb,
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b856',
        'reviewed',
        NOW() - INTERVAL '1 day'
    )
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO clinician_actions (
        id, response_id, clinician_id, nurse_message, assigned_resource_ids, call_requested_by_clinician, created_at
    )
    VALUES (
        '77777777-7777-7777-7777-777777777702',
        '66666666-6666-6666-6666-666666666602',
        nurse_user_id,
        'Thank you for sharing how you are feeling, Elena. Evening anxiety is very common around week 3. I have shared our postpartum mood & sleep resource below—we can also set up a supportive chat if you would like.',
        ARRAY['33333333-3333-3333-3333-333333333303'::uuid],
        FALSE,
        NOW() - INTERVAL '23 hours'
    )
    ON CONFLICT (id) DO NOTHING;

    -- Maya's Day 3 Check-In (Reviewed)
    INSERT INTO questionnaire_responses (
        id, patient_id, questionnaire_id, questionnaire_title, submission_type, checkpoint_label, selected_tags,
        answers, verbatim_comment, patient_call_requested, patient_profile_snapshot, integrity_hash, review_status, authored_at
    )
    VALUES (
        '66666666-6666-6666-6666-666666666603',
        '55555555-5555-5555-5555-555555555501',
        '22222222-2222-2222-2222-222222222222',
        'Postpartum Recovery Check-In',
        'Scheduled Check-In',
        'Day 3 Check-In',
        ARRAY['Breastfeeding & Mastitis', 'Physical & Pain'],
        '{"painScore": 3, "hasStitches": true, "stitchesPain": false, "stitchesSwollen": false, "stitchesHot": false, "stitchesRedness": false, "stitchesPus": false, "stitchesSmell": false, "abnormalDischargePus": false, "foulSmell": false, "bleedingIncrease": false, "feverChills": false, "isBreastfeeding": true, "breastPain": false, "breastRedWarm": false, "breastHardLump": false, "breastFluLike": false, "nippleCracked": true, "breastPusDischarge": false, "persistentHeadache": false, "visionChanges": false, "sleepPattern": "resting_when_baby_sleeps", "eatingPattern": "regular_meals", "drinkingPattern": "plenty_of_fluids", "moodPattern": "steady_supported", "moodScore": 4, "thoughtsOfHarm": false, "chestPainBreathing": false, "heavyBleedingPad": false}'::jsonb,
        'Mild cramping when nursing and a bit sore latching on the left side, otherwise resting okay.',
        FALSE,
        '{"fullName": "Maya Lin", "dob": "1996-04-12", "deliveryType": "Vaginal Delivery", "bloodType": "O+", "allergies": ["Penicillin"], "currentMedications": "Prenatal vitamin, Ibuprofen 400mg PRN", "healthConditions": "2nd-degree perineal tear with stitches; mild anemia", "mentalHealthHistory": "None reported", "familyHistory": "Maternal hypertension"}'::jsonb,
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b857',
        'reviewed',
        NOW() - INTERVAL '11 days'
    )
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO clinician_actions (
        id, response_id, clinician_id, nurse_message, assigned_resource_ids, call_requested_by_clinician, created_at
    )
    VALUES (
        '77777777-7777-7777-7777-777777777703',
        '66666666-6666-6666-6666-666666666603',
        nurse_user_id,
        'Hi Maya! Mild uterine cramping while nursing is normal in week 1. I have shared our lactation positioning guide and Health811 direct link below—let us know if soreness persists.',
        ARRAY['33333333-3333-3333-3333-333333333301'::uuid, '33333333-3333-3333-3333-333333333304'::uuid],
        FALSE,
        NOW() - INTERVAL '10 days'
    )
    ON CONFLICT (id) DO NOTHING;
END $$;
