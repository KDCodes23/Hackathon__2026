import type { DeliveryType, QuestionnaireTemplate } from '../types/models';

export type AppLanguage = 'en' | 'fr';

const EN = {
  // Shared Chrome & Footer
  'chrome.patientPortal': 'Patient portal',
  'chrome.clinicianPortal': 'Clinician portal',
  'chrome.tagline': 'Navigating maternity your way.',
  'chrome.copyright': '© 2026 PCMaternal. All rights reserved.',
  'chrome.privacy': 'Privacy policy',
  'chrome.terms': 'Terms of use',
  'chrome.signOut': 'Sign out',
  'chrome.backToHome': '← Back to Home',
  'demo.badge': 'Demo Switcher',
  'demo.patientLogin': '1. Patient Login',
  'demo.motherPortal': '2. Mother Portal',
  'demo.clinicianLogin': '3. Clinician Login',
  'demo.clinicianPortal': '4. Clinician Portal',
  'demo.afterHoursOn': 'After-Hours: Sat 2 AM (ON)',
  'demo.afterHoursOff': 'Simulate Sat 2 AM',

  // After-Hours Liability & 811 Routing Banner
  'afterHours.badge': 'CLINIC CLOSED • 24/7 NURSE SUPPORT AVAILABLE',
  'afterHours.headline':
    'Grand River Clinic is closed until {nextOpen}. If you are experiencing symptoms right now, do not wait for a message reply.',
  'afterHours.body':
    'Please call Ontario Health811 (811) to speak with a registered nurse 24/7, or call 911 / go to your nearest hospital Emergency Department if symptoms feel urgent.',
  'afterHours.call811Btn': 'Call Health811 (811) — 24/7 RN',
  'afterHours.call911Btn': 'Call 911 / Go to Hospital',
  'afterHours.health811WebBtn': 'Open Health811.ontario.ca ↗',

  // Clinician Chrome
  'clinician.tab.inbox': 'Submitted Check-Ins ({count} New)',
  'clinician.tab.charts': 'Patient Charts',
  'clinician.tab.setup': 'Clinic Forms & Resources',
  'clinician.activeMothers': '{count} Active Postpartum Mothers',
  'clinician.stat.needsReview': '{count} Needs Review',
  'clinician.stat.callRequested': '{count} Call Requested',
  'clinician.stat.reviewed': '{count} Reviewed',

  // Common labels
  'common.yes': 'Yes',
  'common.no': 'No',
  'common.cancel': 'Cancel',
  'common.close': 'Close',
  'common.remove': 'Remove',
  'common.pending': 'Pending',
  'common.completed': 'Completed',
  'common.reviewed': 'Reviewed',
  'common.needsReview': 'Needs Review',
  'common.awaitingReview': 'Awaiting review',
  'common.callRequested': 'Call Requested',
  'common.callScheduled': 'Call scheduled',
  'common.day': 'Day {day}',
  'common.defaultTag': '(Default)',

  // Immediate Care Modal
  'care.badge': 'IMMEDIATE CARE GUIDANCE',
  'care.title': "Take a breath — let's get you supported right away",
  'care.bodyPrefix': 'You selected a symptom that is safest to have checked in person today. Because ',
  'care.bodyBold': 'this portal is not monitored 24/7',
  'care.bodySuffix': ", we don't want you waiting on a message reply.",
  'care.calloutPrefix': 'If you are experiencing these symptoms right now, please call ',
  'care.calloutMid1': ', visit your nearest Emergency Department, call or text ',
  'care.calloutMid2': ' for mental health crisis support, or speak with a registered nurse 24/7 at ',
  'care.health811': 'Ontario Health811 (811)',
  'care.call911': 'Call 911',
  'care.call811': 'Call Health811 (811)',
  'care.goBack': 'Go Back',

  // Auth Screen
  'auth.badge.patient': 'PATIENT PORTAL',
  'auth.badge.clinician': 'CLINICIAN PORTAL • STAFF ACCESS',
  'auth.heading.patientLogin': 'Welcome back',
  'auth.heading.patientSignup': 'Welcome',
  'auth.heading.clinicianLogin': 'Clinician Sign-In',
  'auth.heading.clinicianSignup': 'Clinic Staff Setup',
  'auth.sub.patientLogin': 'Sign in to manage your recovery and stay connected with your care team.',
  'auth.sub.patientSignup': 'Create your account to manage your care, your way.',
  'auth.sub.clinicianLogin': 'Authorized care team access',
  'auth.sub.clinicianSignup': 'Register your clinic staff account.',
  'auth.emailLabel.patient': 'Email address',
  'auth.emailLabel.clinician': 'Clinic / Hospital Email',
  'auth.emailPlaceholder.patient': 'you@example.com',
  'auth.emailPlaceholder.clinician': 'name@grhosp.on.ca',
  'auth.passwordLabel': 'Password',
  'auth.passwordPlaceholder': 'Enter your password',
  'auth.confirmPasswordLabel': 'Re-enter your Password',
  'auth.show': 'Show',
  'auth.hide': 'Hide',
  'auth.rememberMe': 'Remember me',
  'auth.forgotPassword': 'Forgot password?',
  'auth.forgotToast': 'Password reset link sent if account exists.',
  'auth.submit.login': 'Sign in',
  'auth.submit.signup': 'Create Account',
  'auth.switch.patientNew': 'New to PCMaternal? ',
  'auth.switch.clinicianNew': 'Need clinic staff credentials? ',
  'auth.switch.patientHave': 'Already have an account? ',
  'auth.switch.clinicianHave': 'Already have staff access? ',
  'auth.switch.createAction': 'Create an account',
  'auth.switch.signInAction': 'Sign In',
  'auth.staffNotice': 'PHIPA-protected clinical workspace • Authorized staff only',
  'auth.troubleSigningIn': 'Trouble signing in? ',
  'auth.contactSupport': 'Contact support',
  'auth.supportToast': 'Clinic Support: (519) 555-0100 • Grand River Postpartum Clinic',
  'auth.demoMothers': 'Demo mothers:',
  'auth.demoNurse': 'Demo nurse:',
  'auth.error.missingCreds': 'Please enter your email and password.',
  'auth.error.passwordMismatch': 'Passwords do not match.',
  'auth.error.unableSignIn': 'Unable to sign in',

  // Patient Registration Screen
  'register.badge': 'ONE-TIME REGISTRATION',
  'register.title': 'Complete Your Profile',
  'register.subtitle': 'Fill this in once so your care team has your delivery details ready.',
  'register.fullName': 'Full Name',
  'register.fullNamePlaceholder': 'e.g., Hannah Brooks',
  'register.deliveryDate': 'Delivery Date',
  'register.dob': 'Date of Birth',
  'register.deliveryType': 'Delivery Type',
  'register.phone': 'Phone Number (for checkup calls)',
  'register.consent':
    'I agree to share my check-in responses with my care team at Grand River Postpartum Clinic. I understand this portal is not monitored 24/7 for emergencies.',
  'register.submit': 'Continue to My Portal',
  'register.error.fullName': 'Please enter your full name.',
  'register.error.consent': 'Please review and accept the consent notice.',

  // Patient Home Screen
  'home.dayBadge': 'DAY {day} • {deliveryType}',
  'home.weekBadge': 'PATIENT PORTAL • WEEK {week} OF 6',
  'home.greeting': 'Good morning, {name}',
  'home.clinicSub': 'Your care team at {clinic} is connected whenever you need support.',
  'home.milestone.day3': 'DAY 3',
  'home.milestone.day14': 'DAY 14',
  'home.milestone.week5': 'WEEK 5',
  'home.milestone.completed': '✓ Completed',
  'home.milestone.readyNow': '● Ready Now',
  'home.milestone.submitted': '✓ Submitted',
  'home.milestone.upcoming': 'Upcoming',
  'home.pingEyebrow': 'SCHEDULED CHECK-IN READY',
  'home.startCheckIn': 'Start Check-In →',
  'home.assignedEyebrow': 'ASSIGNED BY {author}',
  'home.startForm': 'Start Form →',
  'home.composerLabel': 'SHARE A NEW CONCERN ANYTIME',
  'home.openFullForm': 'Open full check-in form ↗',
  'home.composerPlaceholder': "What's on your mind today? Describe any symptoms or questions...",
  'home.tagPrompt': 'Tag a topic (optional):',
  'home.callRequestedChip': '✓ Call requested',
  'home.requestCallChip': 'Request a call',
  'home.sendConcern': 'Send concern ↑',
  'home.safetyBold': 'Need immediate urgent care?',
  'home.safetyMid': ' This portal is not monitored 24/7. Call ',
  'home.safetyEnd': ' or visit Emergency.',
  'home.health811Link': 'Ontario Health811 ↗',
  'home.nurseRole': 'Postpartum Care Nurse • {clinic}',
  'home.connected': 'CONNECTED',
  'home.previousVisits': 'Previous visits & updates',
  'home.totalCount': '{count} total',
  'home.whatYouShared': 'What you shared: ',
  'home.awaitingNote':
    'Sent to your care team. A nurse will review this and follow up here.',
  'home.nurseNoteHeader': 'Nurse Note • {author}',
  'home.recommendedReading': 'Recommended reading:',
  'home.assignedGuides': 'Your Assigned Guides',
  'home.fromYourNurse': 'From your nurse',
  'home.toast.emptyConcern': 'Type a concern or select a topic tag first.',
  'home.toast.concernSent': 'Sent to your care team — awaiting nurse review.',

  // Full Check-In Screen
  'checkin.badge.default': 'POSTPARTUM DAY {day} CHECK-IN',
  'checkin.badge.assigned': 'CLINICIAN-ASSIGNED QUESTIONNAIRE • DAY {day}',
  'checkin.urgentMentalPrefix': 'You are not alone — support is available right now. Please call ',
  'checkin.urgentMentalMid1': ', call or text ',
  'checkin.urgentMentalMid2': ' (Suicide Crisis Helpline), or call ',
  'checkin.urgentMentalEnd': ' (Health811), as this portal is not monitored 24/7.',
  'checkin.urgentPhysPrefix':
    'If you are experiencing this right now, it is safest to get checked in person today (call ',
  'checkin.urgentPhysEnd':
    ' or visit urgent care), as this portal is not monitored 24/7.',
  'checkin.commentPrompt': 'Anything else you want your nurse to know?',
  'checkin.commentPlaceholder': "Describe how you're feeling in your own words...",
  'checkin.callCheckText':
    'I would appreciate a quick checkup call if my nurse thinks it is helpful',
  'checkin.careNoteBold': 'A quick care note: ',
  'checkin.careNoteText':
    'One of your answers is best evaluated in person right away rather than waiting for a portal reply.',
  'checkin.seeCareOptions': 'See Care Options',
  'checkin.submitUrgent': 'Review Immediate Care Options',
  'checkin.submitNormal': 'Submit Check-In',
  'checkin.toast.submitted': '{title} submitted to your care team.',

  // Clinician Queue Screen
  'queue.title': 'SUBMITTED CHECK-INS',
  'queue.activeMothers': '{count} active mothers',
  'queue.allMothers': 'All Mothers ({count})',
  'queue.patientRequestedCall': 'Patient requested a call',
  'queue.submittedAt': '{checkpoint} • Submitted {time}',
  'queue.checkInInvited': '✓ Check-In Invited',
  'queue.inviteCheckIn': 'Invite Check-In',
  'queue.openFullChart': 'Open Full Patient Chart →',
  'queue.changesTitle': 'CHANGES SINCE PREVIOUS CHECK-IN',
  'queue.summaryPhysical': 'PHYSICAL & HEADACHE',
  'queue.summaryWellbeing': 'WELL-BEING & FEEDING',
  'queue.painScore': 'Pain Score:',
  'queue.persistentHeadache': 'Persistent Headache:',
  'queue.stitchesConcern': 'Stitches / Incision Concern:',
  'queue.bleedingIncrease': 'Bleeding Increase:',
  'queue.emotionalWellbeing': 'Emotional Well-Being:',
  'queue.breastfeedingConcern': 'Breastfeeding / Mastitis Concern:',
  'queue.patientCallRequested': 'Patient Requested Call:',
  'queue.patientNotes': "PATIENT'S NOTES",
  'queue.shaLabel': 'SHA-256 Integrity: {hash}…',
  'queue.followUpTitle': 'FOLLOW-UP ACTIONS',
  'queue.nursePlaceholder': 'Write a message to {name} (optional)...',
  'queue.attachResources': 'Attach Resources from Clinic Library:',
  'queue.btnRequestCall': 'Request Checkup Call',
  'queue.btnSendMessage': 'Send Message & Resources',
  'queue.toast.callRequested': 'Checkup call requested for {name}.',
  'queue.toast.messageSent': 'Message & resources sent to {name}.',

  // Patient Chart Screen
  'chart.rosterTitle': 'CLINIC MOTHERS ({count})',
  'chart.newBadge': '{count} new',
  'chart.patientDetails':
    'DOB: {dob} • Delivery: {deliveryDate} ({deliveryType} • Day {day}) • Phone: {phone}',
  'chart.inviteScheduled': 'Invite Scheduled Check-In',
  'chart.exportLatestPdf': 'Export Latest as PDF',
  'chart.exportAllPdf': 'Export All as PDF',
  'chart.exportToast': 'Downloaded PDF summary for {name} ({filename}).',
  'chart.noSubmissionsToast': 'No questionnaire submissions to export for {name} yet.',
  'chart.submissionsHeading': 'FULL QUESTIONNAIRE SUBMISSIONS ({count})',
  'chart.tableCaption': 'COMPLETE QUESTIONNAIRE RESPONSES (FULL VERSION)',
  'chart.callQuestion': 'Did the patient request a checkup call?',
  'chart.writtenNotes': "PATIENT'S WRITTEN NOTES:",
  'chart.fhirModalTitle': 'HL7 FHIR R4 QuestionnaireResponse Export',

  // Clinic Setup Screen
  'setup.formsTitle': 'Clinic Forms & Questionnaires',
  'setup.formsSub':
    'Select any clinic form below to view its questions or add new items.',
  'setup.addQuestionHeading': 'Add a Question to "{title}"',
  'setup.addQuestionPlaceholder': 'e.g., Are you able to keep fluids down today?',
  'setup.addQuestionBtn': '+ Add Question',
  'setup.addFormTitle': 'Add Another Form / Questionnaire',
  'setup.addFormSub':
    'Create a separate named questionnaire or upload an HL7 FHIR / JSON form (e.g., EPDS or a custom follow-up) for mothers to complete.',
  'setup.modeBuilder': 'Create Custom Form',
  'setup.modeUpload': 'Upload JSON / FHIR',
  'setup.formNamePlaceholder': 'Form name (e.g., 2-Week C-Section Wound Check)',
  'setup.formDescPlaceholder': 'Short description for mothers (optional)',
  'setup.addDraftHeading': 'Add Questions to New Form',
  'setup.typeYesNo': 'Yes / No',
  'setup.typeScale': '0–10 Scale',
  'setup.typeChoice': 'Multiple Choice',
  'setup.draftPromptPlaceholder': 'Question prompt (e.g., Have you felt overwhelmed today?)',
  'setup.draftOptionsPlaceholder': 'Comma-separated options (e.g., Never, Sometimes, Often)',
  'setup.draftUrgentLabel':
    'Flag "Yes" with calm immediate-care guidance (911 / Health811)',
  'setup.addDraftBtn': '+ Add Question to Draft',
  'setup.draftListTitle': 'Draft Questions ({count})',
  'setup.saveFormBtn': '+ Save New Questionnaire',
  'setup.chooseJsonFile': 'Choose .json File',
  'setup.loadSampleJson': 'Load Sample Form JSON',
  'setup.jsonPlaceholder':
    'Paste HL7 FHIR R4 Questionnaire JSON or PCMaternal form JSON...',
  'setup.uploadFormBtn': 'Upload & Save Questionnaire',
  'setup.assignTitle': 'Assign Questionnaire to Patients',
  'setup.assignSub':
    'Send any clinic form (e.g., EPDS, Sepsis Check, or a custom form) to a specific mother or all clinic mothers.',
  'setup.assignStep1': '1. Choose Questionnaire',
  'setup.assignStep2': '2. Choose Patient(s)',
  'setup.allMothersOption': 'All Mothers (Clinic-Wide)',
  'setup.assignNotePlaceholder':
    'Optional note for the mother (e.g., Please fill out before your call)',
  'setup.assignBtn': 'Assign Questionnaire',
  'setup.assignedListTitle': 'Assigned Forms ({count})',
  'setup.assignedTo': 'Assigned to: {target}',
  'setup.allClinicMothers': 'All Clinic Mothers',
  'setup.resourcesTitle': 'Clinic Resource Library',
  'setup.resourcesSub':
    'Save helpful links once so any nurse can attach them in one click.',
  'setup.addResourceHeading': 'Add New Resource Link',
  'setup.resTitlePlaceholder': 'Title (e.g., Ontario Postpartum C-Section Guide)',
  'setup.resSummaryPlaceholder': 'Brief summary for mothers (optional)',
  'setup.saveResourceBtn': '+ Save Resource',
  'setup.choicesCount': '({count} choices)',
  'setup.scaleRange': '({min}–{max} scale)',
  'setup.toast.enterPrompt': 'Enter a question prompt first.',
  'setup.toast.minOptions': 'Enter at least 2 comma-separated options for a choice question.',
  'setup.toast.enterFormName': 'Please enter a name for the new form/questionnaire.',
  'setup.toast.addOneQuestion': 'Add at least one question to the new form before saving.',
  'setup.error.emptyJson': 'Paste or choose a JSON / HL7 FHIR Questionnaire file first.',
} as const;

export type TranslationKey = keyof typeof EN;

const FR: Record<TranslationKey, string> = {
  // Shared Chrome & Footer
  'chrome.patientPortal': 'Portail patiente',
  'chrome.clinicianPortal': 'Portail clinicien',
  'chrome.tagline': 'Naviguer la maternité à votre façon.',
  'chrome.copyright': '© 2026 PCMaternal. Tous droits réservés.',
  'chrome.privacy': 'Politique de confidentialité',
  'chrome.terms': "Conditions d'utilisation",
  'chrome.signOut': 'Déconnexion',
  'chrome.backToHome': '← Retour à l’accueil',
  'demo.badge': 'Sélecteur démo',
  'demo.patientLogin': '1. Connexion patiente',
  'demo.motherPortal': '2. Portail maman',
  'demo.clinicianLogin': '3. Connexion clinicien',
  'demo.clinicianPortal': '4. Portail clinicien',
  'demo.afterHoursOn': 'Hors heures : sam. 2 h (ACTIF)',
  'demo.afterHoursOff': 'Simuler sam. 2 h',

  // After-Hours Liability & 811 Routing Banner
  'afterHours.badge': 'CLINIQUE FERMÉE • SOUTIEN INFIRMIER 24/7',
  'afterHours.headline':
    'La Clinique Grand River est fermée jusqu’à {nextOpen}. Si vous ressentez des symptômes en ce moment, n’attendez pas une réponse par message.',
  'afterHours.body':
    'Veuillez appeler Santé811 Ontario (811) pour parler à une infirmière autorisée 24 h/24, ou appeler le 911 / vous rendre aux urgences de l’hôpital le plus proche si vos symptômes sont urgents.',
  'afterHours.call811Btn': 'Appeler Santé811 (811) — 24/7',
  'afterHours.call911Btn': 'Appeler le 911 / Urgences',
  'afterHours.health811WebBtn': 'Ouvrir Santé811 Ontario ↗',

  // Clinician Chrome
  'clinician.tab.inbox': 'Bilans reçus ({count} nouv.)',
  'clinician.tab.charts': 'Dossiers patientes',
  'clinician.tab.setup': 'Formulaires et ressources',
  'clinician.activeMothers': '{count} mères en suivi post-partum',
  'clinician.stat.needsReview': '{count} à réviser',
  'clinician.stat.callRequested': '{count} appel demandé',
  'clinician.stat.reviewed': '{count} révisés',

  // Common labels
  'common.yes': 'Oui',
  'common.no': 'Non',
  'common.cancel': 'Annuler',
  'common.close': 'Fermer',
  'common.remove': 'Retirer',
  'common.pending': 'En attente',
  'common.completed': 'Complété',
  'common.reviewed': 'Révisé',
  'common.needsReview': 'À réviser',
  'common.awaitingReview': 'En attente de révision',
  'common.callRequested': 'Appel demandé',
  'common.callScheduled': 'Appel prévu',
  'common.day': 'Jour {day}',
  'common.defaultTag': '(Par défaut)',

  // Immediate Care Modal
  'care.badge': 'ORIENTATION DE SOINS IMMÉDIATS',
  'care.title': 'Prenez une respiration — obtenons du soutien tout de suite',
  'care.bodyPrefix':
    'Vous avez signalé un symptôme qu’il est plus sécuritaire de faire évaluer en personne aujourd’hui. Comme ',
  'care.bodyBold': 'ce portail n’est pas surveillé 24 h/24 et 7 j/7',
  'care.bodySuffix': ', nous ne voulons pas que vous attendiez une réponse par message.',
  'care.calloutPrefix': 'Si vous ressentez ces symptômes maintenant, veuillez appeler le ',
  'care.calloutMid1': ', vous rendre aux urgences les plus proches, appeler ou texter le ',
  'care.calloutMid2':
    ' pour du soutien en santé mentale, ou parler à une infirmière 24/7 via ',
  'care.health811': 'Santé811 Ontario (811)',
  'care.call911': 'Appeler le 911',
  'care.call811': 'Appeler Santé811 (811)',
  'care.goBack': 'Retour',

  // Auth Screen
  'auth.badge.patient': 'PORTAIL PATIENTE',
  'auth.badge.clinician': 'PORTAIL CLINICIEN • ACCÈS PERSONNEL',
  'auth.heading.patientLogin': 'Bon retour',
  'auth.heading.patientSignup': 'Bienvenue',
  'auth.heading.clinicianLogin': 'Connexion clinicien',
  'auth.heading.clinicianSignup': 'Compte personnel clinique',
  'auth.sub.patientLogin':
    'Connectez-vous pour suivre votre rétablissement et rester en lien avec votre équipe de soins.',
  'auth.sub.patientSignup': 'Créez votre compte pour gérer vos soins, à votre façon.',
  'auth.sub.clinicianLogin': 'Accès réservé à l’équipe de soins autorisée',
  'auth.sub.clinicianSignup': 'Enregistrez votre compte de personnel clinique.',
  'auth.emailLabel.patient': 'Adresse courriel',
  'auth.emailLabel.clinician': 'Courriel clinique / hôpital',
  'auth.emailPlaceholder.patient': 'vous@exemple.com',
  'auth.emailPlaceholder.clinician': 'nom@grhosp.on.ca',
  'auth.passwordLabel': 'Mot de passe',
  'auth.passwordPlaceholder': 'Entrez votre mot de passe',
  'auth.confirmPasswordLabel': 'Confirmez votre mot de passe',
  'auth.show': 'Afficher',
  'auth.hide': 'Masquer',
  'auth.rememberMe': 'Se souvenir de moi',
  'auth.forgotPassword': 'Mot de passe oublié ?',
  'auth.forgotToast': 'Un lien de réinitialisation a été envoyé si le compte existe.',
  'auth.submit.login': 'Se connecter',
  'auth.submit.signup': 'Créer un compte',
  'auth.switch.patientNew': 'Nouvelle sur PCMaternal ? ',
  'auth.switch.clinicianNew': 'Besoin d’un accès clinique ? ',
  'auth.switch.patientHave': 'Vous avez déjà un compte ? ',
  'auth.switch.clinicianHave': 'Vous avez déjà un accès personnel ? ',
  'auth.switch.createAction': 'Créer un compte',
  'auth.switch.signInAction': 'Se connecter',
  'auth.staffNotice': 'Espace clinique protégé par la LPRPS • Personnel autorisé uniquement',
  'auth.troubleSigningIn': 'Difficulté à vous connecter ? ',
  'auth.contactSupport': 'Contacter le soutien',
  'auth.supportToast': 'Soutien clinique : (519) 555-0100 • Clinique post-partum Grand River',
  'auth.demoMothers': 'Mères démo :',
  'auth.demoNurse': 'Infirmière démo :',
  'auth.error.missingCreds': 'Veuillez entrer votre courriel et votre mot de passe.',
  'auth.error.passwordMismatch': 'Les mots de passe ne correspondent pas.',
  'auth.error.unableSignIn': 'Impossible de se connecter',

  // Patient Registration Screen
  'register.badge': 'INSCRIPTION UNIQUE',
  'register.title': 'Complétez votre profil',
  'register.subtitle':
    'Remplissez ce formulaire une seule fois afin que votre équipe ait vos informations d’accouchement.',
  'register.fullName': 'Nom complet',
  'register.fullNamePlaceholder': 'ex. : Hannah Brooks',
  'register.deliveryDate': "Date d'accouchement",
  'register.dob': 'Date de naissance',
  'register.deliveryType': "Type d'accouchement",
  'register.phone': 'Numéro de téléphone (pour appels de suivi)',
  'register.consent':
    'J’accepte de partager mes réponses de suivi avec mon équipe de soins à la Clinique post-partum Grand River. Je comprends que ce portail n’est pas surveillé 24 h/24 pour les urgences.',
  'register.submit': 'Continuer vers mon portail',
  'register.error.fullName': 'Veuillez entrer votre nom complet.',
  'register.error.consent': 'Veuillez lire et accepter l’avis de consentement.',

  // Patient Home Screen
  'home.dayBadge': 'JOUR {day} • {deliveryType}',
  'home.weekBadge': 'PORTAIL PATIENTE • SEMAINE {week} SUR 6',
  'home.greeting': 'Bonjour, {name}',
  'home.clinicSub':
    'Votre équipe de soins à {clinic} reste connectée dès que vous avez besoin de soutien.',
  'home.milestone.day3': 'JOUR 3',
  'home.milestone.day14': 'JOUR 14',
  'home.milestone.week5': 'SEMAINE 5',
  'home.milestone.completed': '✓ Complété',
  'home.milestone.readyNow': '● Prêt maintenant',
  'home.milestone.submitted': '✓ Soumis',
  'home.milestone.upcoming': 'À venir',
  'home.pingEyebrow': 'BILAN PLANIFIÉ PRÊT',
  'home.startCheckIn': 'Commencer le bilan →',
  'home.assignedEyebrow': 'ASSIGNÉ PAR {author}',
  'home.startForm': 'Ouvrir le formulaire →',
  'home.composerLabel': 'PARTAGER UNE PRÉOCCUPATION EN TOUT TEMPS',
  'home.openFullForm': 'Ouvrir le questionnaire complet ↗',
  'home.composerPlaceholder':
    'Comment vous sentez-vous aujourd’hui ? Décrivez vos symptômes ou questions...',
  'home.tagPrompt': 'Ajouter un sujet (optionnel) :',
  'home.callRequestedChip': '✓ Appel demandé',
  'home.requestCallChip': 'Demander un appel',
  'home.sendConcern': 'Envoyer ↑',
  'home.safetyBold': 'Besoin de soins urgents immédiats ?',
  'home.safetyMid': ' Ce portail n’est pas surveillé 24/7. Appelez le ',
  'home.safetyEnd': ' ou rendez-vous aux urgences.',
  'home.health811Link': 'Santé811 Ontario ↗',
  'home.nurseRole': 'Infirmière post-partum • {clinic}',
  'home.connected': 'CONNECTÉE',
  'home.previousVisits': 'Suivis et mises à jour précédents',
  'home.totalCount': '{count} au total',
  'home.whatYouShared': 'Ce que vous avez partagé : ',
  'home.awaitingNote':
    'Envoyé à votre équipe de soins. Une infirmière révisera votre message et vous répondra ici.',
  'home.nurseNoteHeader': 'Note de l’infirmière • {author}',
  'home.recommendedReading': 'Lectures recommandées :',
  'home.assignedGuides': 'Vos guides assignés',
  'home.fromYourNurse': 'De votre infirmière',
  'home.toast.emptyConcern': 'Écrivez une préoccupation ou sélectionnez un sujet d’abord.',
  'home.toast.concernSent': 'Envoyé à votre équipe de soins — en attente de révision.',

  // Full Check-In Screen
  'checkin.badge.default': 'BILAN POST-PARTUM — JOUR {day}',
  'checkin.badge.assigned': 'QUESTIONNAIRE ASSIGNÉ PAR LA CLINIQUE • JOUR {day}',
  'checkin.urgentMentalPrefix':
    'Vous n’êtes pas seule — du soutien est disponible immédiatement. Appelez le ',
  'checkin.urgentMentalMid1': ', appelez ou textez le ',
  'checkin.urgentMentalMid2': ' (Ligne d’aide en cas de crise de suicide), ou appelez le ',
  'checkin.urgentMentalEnd': ' (Santé811), car ce portail n’est pas surveillé 24/7.',
  'checkin.urgentPhysPrefix':
    'Si vous ressentez cela maintenant, il est plus sûr de consulter en personne aujourd’hui (appelez le ',
  'checkin.urgentPhysEnd':
    ' ou rendez-vous aux urgences), car ce portail n’est pas surveillé 24/7.',
  'checkin.commentPrompt': 'Y a-t-il autre chose que vous souhaitez dire à votre infirmière ?',
  'checkin.commentPlaceholder': 'Décrivez comment vous vous sentez dans vos propres mots...',
  'checkin.callCheckText':
    'J’apprécierais un court appel de suivi si mon infirmière le juge utile',
  'checkin.careNoteBold': 'Note de soins importante : ',
  'checkin.careNoteText':
    'L’une de vos réponses mérite une évaluation en personne immédiate plutôt que d’attendre une réponse sur le portail.',
  'checkin.seeCareOptions': 'Voir les options de soins',
  'checkin.submitUrgent': 'Voir les options de soins immédiats',
  'checkin.submitNormal': 'Soumettre le bilan',
  'checkin.toast.submitted': '{title} soumis à votre équipe de soins.',

  // Clinician Queue Screen
  'queue.title': 'BILANS SOUMIS',
  'queue.activeMothers': '{count} mères actives',
  'queue.allMothers': 'Toutes les mères ({count})',
  'queue.patientRequestedCall': 'La patiente a demandé un appel',
  'queue.submittedAt': '{checkpoint} • Soumis le {time}',
  'queue.checkInInvited': '✓ Bilan invité',
  'queue.inviteCheckIn': 'Inviter à un bilan',
  'queue.openFullChart': 'Ouvrir le dossier complet →',
  'queue.changesTitle': 'CHANGEMENTS DEPUIS LE BILAN PRÉCÉDENT',
  'queue.summaryPhysical': 'PHYSIQUE ET CÉPHALÉES',
  'queue.summaryWellbeing': 'BIEN-ÊTRE ET ALLAITEMENT',
  'queue.painScore': 'Niveau de douleur :',
  'queue.persistentHeadache': 'Mal de tête persistant :',
  'queue.stitchesConcern': 'Points / incision préoccupants :',
  'queue.bleedingIncrease': 'Augmentation des saignements :',
  'queue.emotionalWellbeing': 'Bien-être émotionnel :',
  'queue.breastfeedingConcern': 'Allaitement / mastite :',
  'queue.patientCallRequested': 'Appel demandé par la patiente :',
  'queue.patientNotes': 'NOTES DE LA PATIENTE',
  'queue.shaLabel': 'Intégrité SHA-256 : {hash}…',
  'queue.followUpTitle': 'ACTIONS DE SUIVI',
  'queue.nursePlaceholder': 'Écrire un message à {name} (optionnel)...',
  'queue.attachResources': 'Joindre des ressources de la clinique :',
  'queue.btnRequestCall': 'Demander un appel de suivi',
  'queue.btnSendMessage': 'Envoyer message et ressources',
  'queue.toast.callRequested': 'Appel de suivi demandé pour {name}.',
  'queue.toast.messageSent': 'Message et ressources envoyés à {name}.',

  // Patient Chart Screen
  'chart.rosterTitle': 'MÈRES DE LA CLINIQUE ({count})',
  'chart.newBadge': '{count} nouv.',
  'chart.patientDetails':
    'DDN : {dob} • Accouchement : {deliveryDate} ({deliveryType} • Jour {day}) • Tél. : {phone}',
  'chart.inviteScheduled': 'Inviter au bilan planifié',
  'chart.exportLatestPdf': 'Exporter le dernier en PDF',
  'chart.exportAllPdf': 'Tout exporter en PDF',
  'chart.exportToast': 'Résumé PDF téléchargé pour {name} ({filename}).',
  'chart.noSubmissionsToast': 'Aucun bilan soumis à exporter pour {name} pour le moment.',
  'chart.submissionsHeading': 'QUESTIONNAIRES SOUMIS ({count})',
  'chart.tableCaption': 'RÉPONSES COMPLÈTES DU QUESTIONNAIRE (VERSION INTÉGRALE)',
  'chart.callQuestion': 'La patiente a-t-elle demandé un appel de suivi ?',
  'chart.writtenNotes': 'NOTES ÉCRITES DE LA PATIENTE :',
  'chart.fhirModalTitle': 'Export HL7 FHIR R4 QuestionnaireResponse',

  // Clinic Setup Screen
  'setup.formsTitle': 'Formulaires et questionnaires de la clinique',
  'setup.formsSub':
    'Sélectionnez un formulaire ci-dessous pour consulter ses questions ou en ajouter.',
  'setup.addQuestionHeading': 'Ajouter une question à « {title} »',
  'setup.addQuestionPlaceholder': 'ex. : Arrivez-vous à bien vous hydrater aujourd’hui ?',
  'setup.addQuestionBtn': '+ Ajouter la question',
  'setup.addFormTitle': 'Ajouter un autre formulaire / questionnaire',
  'setup.addFormSub':
    'Créez un questionnaire distinct nommé ou téléversez un formulaire HL7 FHIR / JSON (ex. : EPDS ou suivi personnalisé) pour les mères.',
  'setup.modeBuilder': 'Créer un formulaire',
  'setup.modeUpload': 'Téléverser JSON / FHIR',
  'setup.formNamePlaceholder': 'Nom du formulaire (ex. : Suivi plaie césarienne 2 sem.)',
  'setup.formDescPlaceholder': 'Courte description pour les mères (optionnel)',
  'setup.addDraftHeading': 'Ajouter des questions au nouveau formulaire',
  'setup.typeYesNo': 'Oui / Non',
  'setup.typeScale': 'Échelle 0–10',
  'setup.typeChoice': 'Choix multiples',
  'setup.draftPromptPlaceholder':
    'Texte de la question (ex. : Vous êtes-vous sentie dépassée aujourd’hui ?)',
  'setup.draftOptionsPlaceholder':
    'Options séparées par des virgules (ex. : Jamais, Parfois, Souvent)',
  'setup.draftUrgentLabel':
    'Signaler « Oui » avec l’orientation de soins immédiats (911 / Santé811)',
  'setup.addDraftBtn': '+ Ajouter au brouillon',
  'setup.draftListTitle': 'Questions en brouillon ({count})',
  'setup.saveFormBtn': '+ Enregistrer le nouveau questionnaire',
  'setup.chooseJsonFile': 'Choisir un fichier .json',
  'setup.loadSampleJson': 'Charger un exemple JSON',
  'setup.jsonPlaceholder':
    'Collez un Questionnaire HL7 FHIR R4 en JSON ou un formulaire JSON PCMaternal...',
  'setup.uploadFormBtn': 'Téléverser et enregistrer',
  'setup.assignTitle': 'Assigner un questionnaire aux patientes',
  'setup.assignSub':
    'Envoyez un formulaire de la clinique (ex. : EPDS, dépistage sepsis ou formulaire personnalisé) à une mère ou à toute la clinique.',
  'setup.assignStep1': '1. Choisir le questionnaire',
  'setup.assignStep2': '2. Choisir la ou les patientes',
  'setup.allMothersOption': 'Toutes les mères (toute la clinique)',
  'setup.assignNotePlaceholder':
    'Note optionnelle pour la mère (ex. : À remplir avant votre appel)',
  'setup.assignBtn': 'Assigner le questionnaire',
  'setup.assignedListTitle': 'Formulaires assignés ({count})',
  'setup.assignedTo': 'Assigné à : {target}',
  'setup.allClinicMothers': 'Toutes les mères de la clinique',
  'setup.resourcesTitle': 'Bibliothèque de ressources de la clinique',
  'setup.resourcesSub':
    'Enregistrez vos liens utiles une fois afin que chaque infirmière puisse les joindre en un clic.',
  'setup.addResourceHeading': 'Ajouter un nouveau lien ressource',
  'setup.resTitlePlaceholder': 'Titre (ex. : Guide post-partum césarienne Ontario)',
  'setup.resSummaryPlaceholder': 'Bref résumé pour les mères (optionnel)',
  'setup.saveResourceBtn': '+ Enregistrer la ressource',
  'setup.choicesCount': '({count} choix)',
  'setup.scaleRange': '(échelle {min}–{max})',
  'setup.toast.enterPrompt': 'Entrez d’abord le texte de la question.',
  'setup.toast.minOptions':
    'Entrez au moins 2 options séparées par des virgules pour un choix multiple.',
  'setup.toast.enterFormName': 'Veuillez entrer un nom pour le nouveau formulaire.',
  'setup.toast.addOneQuestion':
    'Ajoutez au moins une question au nouveau formulaire avant d’enregistrer.',
  'setup.error.emptyJson':
    'Collez ou choisissez d’abord un fichier JSON / Questionnaire HL7 FHIR.',
};

export function translate(
  lang: AppLanguage,
  key: TranslationKey,
  vars?: Record<string, string | number>
): string {
  const dict = lang === 'fr' ? FR : EN;
  let text: string = dict[key] ?? EN[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}

export function localizeDeliveryType(
  deliveryType: DeliveryType,
  lang: AppLanguage
): string {
  if (lang === 'en') return deliveryType;
  return deliveryType === 'C-Section' ? 'Césarienne' : 'Accouchement vaginal';
}

const RESOURCE_CATEGORY_FR: Record<string, string> = {
  'Physical Recovery': 'Rétablissement physique',
  'Headache & Blood Pressure': 'Céphalées et tension artérielle',
  'Mood & Well-Being': 'Humeur et bien-être',
  'Feeding & Lactation': 'Allaitement et lactation',
  'C-Section & Incision Care': 'Soins césarienne et incision',
  'General Postpartum Support': 'Soutien post-partum général',
};

export function localizeResourceCategory(category: string, lang: AppLanguage): string {
  if (lang === 'en') return category;
  return RESOURCE_CATEGORY_FR[category] ?? category;
}

// -----------------------------------------------------------------------------
// Built-in Questionnaire Localization (IDs & machine option values stay identical)
// -----------------------------------------------------------------------------
const FORM_FR: Record<string, { title: string; description?: string }> = {
  'postpartum-recovery-checkin': {
    title: 'Bilan de rétablissement post-partum',
    description:
      'Questionnaire cliquable couvrant la guérison physique, les points de suture, les signes d’infection, l’allaitement/mastite, le sommeil, l’alimentation, l’humeur et la sécurité.',
  },
  'epds-v1': {
    title: 'Échelle de dépression postnatale d’Édimbourg (EPDS)',
    description:
      'Questionnaire validé de 10 questions sur votre bien-être émotionnel au cours des 7 derniers jours.',
  },
  'postpartum-sepsis-screen-v1': {
    title: 'Vérification des symptômes d’infection et de sepsis post-partum',
    description:
      'Liste cliquable ciblée pour les mères présentant fièvre, frissons, écoulement de plaie ou douleur croissante.',
  },
};

const SECTION_FR: Record<
  string,
  { title: string; tagLabel: string; description?: string }
> = {
  physical: {
    title: 'Rétablissement physique, points de suture et signes d’infection',
    tagLabel: 'Physique et douleur',
  },
  feeding: {
    title: 'Allaitement et dépistage de la mastite',
    tagLabel: 'Allaitement / mastite',
  },
  neuro_bp: {
    title: 'Maux de tête et tension artérielle',
    tagLabel: 'Céphalée / TA',
  },
  daily_patterns: {
    title: 'Habitudes quotidiennes — Sommeil, alimentation et hydratation',
    tagLabel: 'Sommeil et nutrition',
  },
  wellbeing: {
    title: 'Humeur et bien-être émotionnel',
    tagLabel: 'Humeur et sécurité',
  },
  urgent_safety: {
    title: 'Signes d’alerte physiques urgents',
    tagLabel: 'Signes urgents',
  },
  epds_past_7_days: {
    title: 'Au cours des 7 derniers jours...',
    tagLabel: 'Dépistage EPDS',
    description:
      'Veuillez choisir la réponse qui correspond le mieux à ce que vous avez ressenti au cours des 7 derniers jours, et pas seulement aujourd’hui.',
  },
  sepsis_vitals: {
    title: 'Température, respiration et signes généraux',
    tagLabel: 'Infection / Sepsis',
  },
  sepsis_source: {
    title: 'Signes d’infection localisée',
    tagLabel: 'Source d’infection',
  },
};

const QUESTION_FR: Record<
  string,
  { label: string; helperText?: string; options?: Record<string, string> }
> = {
  // Default check-in
  painScore: {
    label: 'Niveau actuel de douleur physique (0 = Aucune, 10 = Sévère)',
  },
  hasStitches: {
    label: 'Avez-vous des points de suture (incision de césarienne ou périnée) ?',
  },
  stitchesPain: {
    label: 'Y a-t-il de la douleur ou une sensibilité qui s’aggrave au niveau des points ?',
  },
  stitchesSwollen: {
    label: 'La zone autour des points de suture est-elle enflée ?',
  },
  stitchesHot: {
    label: 'La zone autour des points de suture est-elle chaude ou brûlante au toucher ?',
  },
  stitchesRedness: {
    label: 'Y a-t-il une nouvelle rougeur ou une rougeur qui s’étend autour des points ?',
  },
  stitchesPus: {
    label: 'Y a-t-il du pus ou un écoulement trouble / jaune-vert aux points de suture ?',
  },
  stitchesSmell: {
    label: 'Y a-t-il une mauvaise odeur ou une odeur inhabituelle au niveau des points ?',
  },
  abnormalDischargePus: {
    label: 'Avez-vous des pertes vaginales purulentes ou inhabituelles ?',
  },
  foulSmell: {
    label: 'Avez-vous des saignements ou pertes vaginales malodorantes ?',
  },
  bleedingIncrease: {
    label: 'Vos saignements vaginaux ont-ils augmenté ou sont-ils redevenus rouge vif ?',
  },
  feverChills: {
    label: 'Avez-vous de la fièvre (38 °C / 100,4 °F ou plus) ou des frissons ?',
  },
  isBreastfeeding: {
    label: 'Allaitez-vous ou tirez-vous votre lait actuellement ?',
  },
  breastPain: {
    label: 'Ressentez-vous une douleur, une sensibilité ou une brûlure au sein ?',
  },
  breastRedWarm: {
    label: 'Y a-t-il une zone rouge, chaude ou brûlante sur un sein ?',
  },
  breastHardLump: {
    label: 'Sentez-vous une bosse dure ou un canal bloqué qui ne ramollit pas après la tétée ?',
  },
  breastFluLike: {
    label:
      'Avez-vous des frissons, des courbatures ou des symptômes grippaux avec une douleur au sein ?',
  },
  nippleCracked: {
    label: 'Vos mamelons sont-ils crevassés, saignants ou douloureux lors de la prise du sein ?',
  },
  breastPusDischarge: {
    label: 'Y a-t-il du pus ou un écoulement inhabituel au niveau du mamelon ?',
  },
  persistentHeadache: {
    label: 'Mal de tête nouveau ou persistant qui ne s’améliore pas avec le repos ?',
  },
  visionChanges: {
    label: 'Vision floue, éclairs lumineux ou taches devant les yeux ?',
  },
  upperAbdominalPain: {
    label: 'Douleur dans la partie supérieure droite du ventre ou sous les côtes ?',
  },
  sleepPattern: {
    label: 'Comment se passe votre sommeil ces derniers jours ?',
    options: {
      resting_when_baby_sleeps: 'Je me repose quand bébé dort',
      broken_minimal: 'Sommeil très fragmenté / minimal',
      unable_to_sleep: 'Difficulté à dormir même quand bébé dort',
      severe_exhaustion: 'Épuisement sévère',
    },
  },
  eatingPattern: {
    label: 'Comment se passe votre alimentation ?',
    options: {
      regular_meals: 'Repas et collations réguliers',
      low_appetite: 'Peu d’appétit / repas sautés',
      barely_eating: 'Mange très peu',
      nausea_not_keeping_down: 'Nausées / difficulté à garder les aliments',
    },
  },
  drinkingPattern: {
    label: 'Comment se passe votre hydratation (boire des liquides) ?',
    options: {
      plenty_of_fluids: 'Je bois suffisamment de liquides',
      less_than_usual: 'Je bois moins que d’habitude',
      struggling_to_hydrate: 'Difficulté à rester hydratée / garder les liquides',
    },
  },
  moodPattern: {
    label: 'Comment a été votre humeur au cours des derniers jours ?',
    options: {
      steady_supported: 'Plutôt stable et soutenue',
      up_and_down: 'En montagnes russes / pleurs fréquents',
      anxious_on_edge: 'Anxieuse ou tendue',
      low_overwhelmed: 'Triste, abattue ou dépassée',
    },
  },
  moodScore: {
    label: 'Dans quelle mesure vous sentez-vous soutenue et reposée ? (1 = Dépassée, 5 = Soutenue)',
  },
  thoughtsOfHarm: {
    label:
      'Avez-vous des pensées de vous faire du mal ou de faire du mal à votre bébé ou à d’autres ?',
    helperText:
      'Vous n’êtes pas seule — du soutien est disponible immédiatement via le 911, le 9-8-8 (appel ou texto) ou Santé811.',
  },
  chestPainBreathing: {
    label: 'Douleur thoracique, rythme cardiaque rapide ou difficulté à respirer ?',
  },
  heavyBleedingPad: {
    label: 'Imbiber une serviette hygiénique ou plus en moins d’une heure ?',
  },

  // EPDS (standard French wording)
  epds_q1: {
    label: '1. J’ai pu rire et prendre les choses du bon côté',
    options: {
      '0': 'Aussi souvent que d’habitude',
      '1': 'Pas tout à fait autant',
      '2': 'Vraiment beaucoup moins souvent ces jours-ci',
      '3': 'Absolument pas',
    },
  },
  epds_q2: {
    label: '2. Je me suis sentie confiante et joyeuse en pensant à l’avenir',
    options: {
      '0': 'Autant que d’habitude',
      '1': 'Plutôt moins que d’habitude',
      '2': 'Vraiment moins que d’habitude',
      '3': 'Pratiquement pas',
    },
  },
  epds_q3: {
    label: '3. Je me suis reproché, sans raison, d’être responsable quand les choses allaient mal',
    options: {
      '3': 'Oui, la plupart du temps',
      '2': 'Oui, parfois',
      '1': 'Pas très souvent',
      '0': 'Non, jamais',
    },
  },
  epds_q4: {
    label: '4. Je me suis sentie inquiète ou soucieuse sans motifs',
    options: {
      '0': 'Non, pas du tout',
      '1': 'Presque jamais',
      '2': 'Oui, parfois',
      '3': 'Oui, très souvent',
    },
  },
  epds_q5: {
    label: '5. Je me suis sentie effrayée ou paniquée sans vraiment de raison',
    options: {
      '3': 'Oui, vraiment souvent',
      '2': 'Oui, parfois',
      '1': 'Non, pas très souvent',
      '0': 'Non, pas du tout',
    },
  },
  epds_q6: {
    label: '6. J’ai eu tendance à me sentir dépassée par les événements',
    options: {
      '3': 'Oui, la plupart du temps, je me suis sentie incapable de faire face',
      '2': 'Oui, parfois, je ne me suis pas sentie aussi capable que d’habitude',
      '1': 'Non, j’ai pu faire face à la plupart des situations',
      '0': 'Non, je me suis sentie aussi efficace que d’habitude',
    },
  },
  epds_q7: {
    label: '7. Je me suis sentie si malheureuse que j’ai eu des problèmes de sommeil',
    options: {
      '3': 'Oui, la plupart du temps',
      '2': 'Oui, parfois',
      '1': 'Pas très souvent',
      '0': 'Non, pas du tout',
    },
  },
  epds_q8: {
    label: '8. Je me suis sentie triste ou peu heureuse',
    options: {
      '3': 'Oui, la plupart du temps',
      '2': 'Oui, très souvent',
      '1': 'Pas très souvent',
      '0': 'Non, pas du tout',
    },
  },
  epds_q9: {
    label: '9. Je me suis sentie si malheureuse que j’en ai pleuré',
    options: {
      '3': 'Oui, la plupart du temps',
      '2': 'Oui, très souvent',
      '1': 'Seulement de temps en temps',
      '0': 'Non, jamais',
    },
  },
  epds_q10: {
    label: '10. Il m’est arrivé de penser à me faire du mal',
    helperText:
      'Si vous avez des pensées de vous faire du mal ou de faire du mal à votre bébé, du soutien bienveillant est disponible immédiatement au 911, au 9-8-8 (appel ou texto) ou à Santé811.',
    options: {
      '3': 'Oui, très souvent',
      '2': 'Parfois',
      '1': 'Presque jamais',
      '0': 'Jamais',
    },
  },

  // Sepsis checklist
  sepsisFeverOrCold: {
    label: 'Température de 38 °C (100,4 °F) ou plus, OU sensation de froid inhabituelle (< 36 °C) ?',
  },
  sepsisShakingChills: {
    label: 'Frissons incontrôlables ou douleurs musculaires intenses ?',
  },
  sepsisFastHeartOrBreath: {
    label: 'Battements cardiaques rapides au repos ou respiration anormalement rapide / difficile ?',
  },
  sepsisConfusionDizziness: {
    label: 'Confusion soudaine, somnolence extrême ou sensation de malaise en vous levant ?',
  },
  sepsisWoundDrainage: {
    label: 'Rougeur qui s’étend, chaleur, pus ou douleur croissante à une incision ou déchirure ?',
  },
  sepsisFoulLochia: {
    label: 'Pertes vaginales malodorantes ou douleur croissante au bas-ventre ?',
  },
  sepsisUrinaryPain: {
    label: 'Douleur ou brûlure en urinant, ou douleur dans le bas du dos / les flancs ?',
  },
  sepsisBreastInflammation: {
    label: 'Zone chaude, rouge et douloureuse au sein accompagnée de symptômes grippaux ?',
  },
};

export function localizeQuestionnaire(
  template: QuestionnaireTemplate,
  lang: AppLanguage
): QuestionnaireTemplate {
  if (lang === 'en') return template;
  const formTr = FORM_FR[template.slug];

  return {
    ...template,
    title: formTr?.title ?? template.title,
    description: formTr?.description ?? template.description,
    sections: template.sections.map((sec) => {
      const secTr = SECTION_FR[sec.id];
      return {
        ...sec,
        title: secTr?.title ?? sec.title,
        tagLabel: secTr?.tagLabel ?? sec.tagLabel,
        description: secTr?.description ?? sec.description,
        questions: sec.questions.map((q) => {
          const qTr = QUESTION_FR[q.id];
          if (!qTr) return q;
          return {
            ...q,
            label: qTr.label,
            helperText: qTr.helperText ?? q.helperText,
            options: q.options?.map((opt) => ({
              ...opt,
              label: qTr.options?.[opt.value] ?? opt.label,
            })),
          };
        }),
      };
    }),
  };
}
