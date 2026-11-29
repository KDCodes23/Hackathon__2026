import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PCMaternalLogo } from '../../components/PCMaternalLogo';
import {
  DemoSwitcherBar,
  PortalFooter,
  PortalHeader,
} from '../../components/PortalChrome';
import { useAppState } from '../../context/AppStateContext';
import type { RootStackParamList } from '../../navigation/types';
import { COLORS, RADII, SHADOWS } from '../../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;

export const AuthScreen: React.FC<Props> = ({ navigation }) => {
  const {
    authPortal,
    setAuthPortal,
    setActivePatientId,
    patients,
    signIn,
    signUp,
    isLoading,
    showToast,
    t,
  } = useAppState();

  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState(
    authPortal === 'patient' ? 'maya.lin@example.com' : 's.jenkins@grhosp.on.ca'
  );
  const [password, setPassword] = useState('Password123!');
  const [confirmPassword, setConfirmPassword] = useState('Password123!');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const isPatient = authPortal === 'patient';
  const isSignup = authMode === 'signup';

  const switchPortal = (portal: 'patient' | 'clinician') => {
    setAuthPortal(portal);
    setAuthMode('login');
    setEmail(portal === 'patient' ? 'maya.lin@example.com' : 's.jenkins@grhosp.on.ca');
  };

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      showToast(t('auth.error.missingCreds'));
      return;
    }
    if (isSignup && isPatient && password !== confirmPassword) {
      showToast(t('auth.error.passwordMismatch'));
      return;
    }

    try {
      const res = isSignup
        ? await signUp(email.trim(), password, authPortal)
        : await signIn(email.trim(), password, authPortal);

      if (authPortal === 'clinician') {
        navigation.replace('CheckInQueue');
      } else if (res.needsRegistration) {
        navigation.replace('PatientRegister', { email: email.trim() });
      } else {
        navigation.replace('PatientHome');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : t('auth.error.unableSignIn'));
    }
  };

  const handleDemoSelect = (
    target: 'patient-auth' | 'patient-app' | 'clinician-auth' | 'clinician-app'
  ) => {
    if (target === 'patient-auth') {
      switchPortal('patient');
    } else if (target === 'clinician-auth') {
      switchPortal('clinician');
    } else if (target === 'patient-app') {
      setActivePatientId(patients[0].id);
      navigation.replace('PatientHome');
    } else {
      navigation.replace('CheckInQueue');
    }
  };

  const cardContent = (
    <View style={styles.mainCenter}>
      <View
        style={[
          styles.card,
          isPatient ? styles.cardPatient : styles.cardClinician,
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <View
              style={[
                styles.portalBadge,
                isPatient ? styles.badgePatient : styles.badgeClinician,
              ]}
            >
              <Text
                style={[
                  styles.portalBadgeText,
                  isPatient ? styles.portalBadgeTextPatient : styles.portalBadgeTextClinician,
                ]}
              >
                {isPatient ? t('auth.badge.patient') : t('auth.badge.clinician')}
              </Text>
            </View>
            <Text style={styles.heading}>
              {isPatient
                ? isSignup
                  ? t('auth.heading.patientSignup')
                  : t('auth.heading.patientLogin')
                : isSignup
                ? t('auth.heading.clinicianSignup')
                : t('auth.heading.clinicianLogin')}
            </Text>
            <Text style={styles.subtitle}>
              {isPatient
                ? !isSignup
                  ? t('auth.sub.patientLogin')
                  : t('auth.sub.patientSignup')
                : !isSignup
                ? t('auth.sub.clinicianLogin')
                : t('auth.sub.clinicianSignup')}
            </Text>
          </View>
          <PCMaternalLogo size={64} />
        </View>

        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>
              {isPatient ? t('auth.emailLabel.patient') : t('auth.emailLabel.clinician')}
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder={
                isPatient
                  ? t('auth.emailPlaceholder.patient')
                  : t('auth.emailPlaceholder.clinician')
              }
              placeholderTextColor={COLORS.textPlaceholder}
              autoCapitalize="none"
              keyboardType="email-address"
              style={[styles.input, styles.inputLight]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>{t('auth.passwordLabel')}</Text>
            <View style={styles.passwordWrap}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder={t('auth.passwordPlaceholder')}
                placeholderTextColor={COLORS.textPlaceholder}
                secureTextEntry={!showPassword}
                style={[styles.input, styles.passwordInput, styles.inputLight]}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((prev) => !prev)}
                style={styles.showToggle}
              >
                <Text style={styles.showToggleText}>
                  {showPassword ? t('auth.hide') : t('auth.show')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {isSignup && isPatient && (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>{t('auth.confirmPasswordLabel')}</Text>
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder={t('auth.passwordPlaceholder')}
                placeholderTextColor={COLORS.textPlaceholder}
                secureTextEntry={!showPassword}
                style={[styles.input, styles.inputLight]}
              />
            </View>
          )}

          {!isSignup && (
            <View style={styles.optionsRow}>
              <TouchableOpacity
                onPress={() => setRememberMe((prev) => !prev)}
                style={styles.rememberRow}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.checkbox,
                    rememberMe &&
                      (isPatient ? styles.checkboxCheckedPatient : styles.checkboxChecked),
                  ]}
                >
                  {rememberMe && <Text style={styles.checkboxMark}>✓</Text>}
                </View>
                <Text style={styles.rememberText}>{t('auth.rememberMe')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => showToast(t('auth.forgotToast'))}
              >
                <Text
                  style={[
                    styles.forgotText,
                    isPatient && styles.accentTextPatient,
                  ]}
                >
                  {t('auth.forgotPassword')}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.submitBtn,
              isPatient ? styles.submitBtnPatient : styles.submitBtnClinician,
            ]}
            onPress={handleSubmit}
            disabled={isLoading}
            activeOpacity={0.85}
          >
            {isLoading ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={styles.submitBtnText}>
                {isSignup ? t('auth.submit.signup') : t('auth.submit.login')}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.switchAuthRow}>
          <Text style={styles.switchAuthPrompt}>
            {!isSignup
              ? isPatient
                ? t('auth.switch.patientNew')
                : t('auth.switch.clinicianNew')
              : isPatient
              ? t('auth.switch.patientHave')
              : t('auth.switch.clinicianHave')}
          </Text>
          <TouchableOpacity
            onPress={() => setAuthMode(isSignup ? 'login' : 'signup')}
          >
            <Text
              style={[
                styles.switchAuthAction,
                isPatient && styles.accentTextPatient,
              ]}
            >
              {!isSignup ? t('auth.switch.createAction') : t('auth.switch.signInAction')}
            </Text>
          </TouchableOpacity>
        </View>

        {!isPatient && (
          <View style={styles.staffNoticeBox}>
            <Text style={styles.staffNoticeText}>{t('auth.staffNotice')}</Text>
          </View>
        )}
      </View>

      <View
        style={[
          styles.supportRow,
          isPatient && styles.supportPillOnGradient,
        ]}
      >
        <Text
          style={[
            styles.supportText,
            isPatient && styles.supportTextOnGradient,
          ]}
        >
          {t('auth.troubleSigningIn')}
        </Text>
        <TouchableOpacity
          onPress={() => showToast(t('auth.supportToast'))}
        >
          <Text style={styles.supportLink}>{t('auth.contactSupport')}</Text>
        </TouchableOpacity>
      </View>

      {!isSignup && (
        <View style={styles.quickFillRow}>
          <Text
            style={[
              styles.quickFillLabel,
              isPatient && styles.supportTextOnGradient,
            ]}
          >
            {isPatient ? t('auth.demoMothers') : t('auth.demoNurse')}
          </Text>
          {isPatient ? (
            patients.map((p) => (
              <TouchableOpacity
                key={p.id}
                onPress={() => {
                  setEmail(p.email);
                  setPassword('Password123!');
                }}
                style={[
                  styles.quickFillChip,
                  email.toLowerCase() === p.email.toLowerCase() &&
                    styles.quickFillChipActivePatient,
                ]}
              >
                <Text
                  style={[
                    styles.quickFillChipText,
                    email.toLowerCase() === p.email.toLowerCase() &&
                      styles.quickFillChipTextActive,
                  ]}
                >
                  {p.firstName}
                </Text>
              </TouchableOpacity>
            ))
          ) : (
            <TouchableOpacity
              onPress={() => {
                setEmail('s.jenkins@grhosp.on.ca');
                setPassword('Password123!');
              }}
              style={[styles.quickFillChip, styles.quickFillChipActive]}
            >
              <Text style={[styles.quickFillChipText, styles.quickFillChipTextActive]}>
                Sarah Jenkins, RN
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );

  const innerBody = (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}
    >
      <PortalHeader
        portalLabel={
          isPatient ? t('chrome.patientPortal') : t('chrome.clinicianPortal')
        }
      />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {cardContent}
      </ScrollView>
      <PortalFooter />
    </KeyboardAvoidingView>
  );

  const webPatientMeshStyle: any =
    Platform.OS === 'web'
      ? {
          backgroundColor: '#b7d6df',
          backgroundImage: [
            'radial-gradient(ellipse 55% 48% at 72% 16%, rgba(237, 239, 244, 0.96) 0%, rgba(237, 239, 244, 0) 70%)',
            'radial-gradient(ellipse 65% 58% at 8% 12%, #2e4869 0%, rgba(46, 72, 105, 0.85) 45%, rgba(46, 72, 105, 0) 80%)',
            'radial-gradient(ellipse 50% 55% at 96% 45%, #5b99b1 0%, rgba(91, 153, 177, 0) 75%)',
            'radial-gradient(ellipse 65% 45% at 48% 96%, #c6e8e9 0%, rgba(198, 232, 233, 0) 75%)',
            'linear-gradient(155deg, #3c5b7c 0%, #8fb1c4 48%, #c7e4e7 85%, #8ec7d7 100%)',
          ].join(', '),
        }
      : undefined;

  return (
    <View style={styles.root}>
      <DemoSwitcherBar
        activeRoute={isPatient ? 'patient-auth' : 'clinician-auth'}
        onSelect={handleDemoSelect}
      />
      {isPatient ? (
        Platform.OS === 'web' ? (
          <View style={[styles.flex, webPatientMeshStyle]}>{innerBody}</View>
        ) : (
          <LinearGradient
            colors={[...COLORS.authGradient]}
            start={{ x: 0.05, y: 0.05 }}
            end={{ x: 0.95, y: 0.95 }}
            style={styles.flex}
          >
            {innerBody}
          </LinearGradient>
        )
      ) : (
        <View style={[styles.flex, styles.clinicianBg]}>{innerBody}</View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.surfaceBg,
  },
  flex: {
    flex: 1,
  },
  clinicianBg: {
    backgroundColor: COLORS.surfaceBg,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 32,
  },
  mainCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 448,
    borderRadius: RADII.card,
    padding: 32,
  },
  cardPatient: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    borderTopWidth: 4,
    borderTopColor: COLORS.secondary,
    ...SHADOWS.modal,
  },
  cardClinician: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderTopWidth: 4,
    borderTopColor: COLORS.primary,
    ...SHADOWS.card,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 22,
  },
  cardHeaderLeft: {
    flex: 1,
  },
  portalBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.badge,
    marginBottom: 12,
  },
  badgePatient: {
    backgroundColor: '#e6f1f5',
  },
  badgeClinician: {
    backgroundColor: COLORS.badgeBg,
  },
  portalBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  portalBadgeTextPatient: {
    color: COLORS.secondary,
  },
  portalBadgeTextClinician: {
    color: COLORS.primary,
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 5,
    lineHeight: 18,
  },
  form: {
    gap: 15,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.primary,
  },
  input: {
    height: 44,
    borderRadius: RADII.input,
    paddingHorizontal: 14,
    fontSize: 13,
    color: COLORS.primary,
  },
  inputLight: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
  },
  passwordWrap: {
    position: 'relative',
    justifyContent: 'center',
  },
  passwordInput: {
    paddingRight: 58,
  },
  showToggle: {
    position: 'absolute',
    right: 14,
    paddingVertical: 6,
  },
  showToggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  optionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkboxCheckedPatient: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  checkboxMark: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  rememberText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  forgotText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  accentTextPatient: {
    color: COLORS.secondary,
  },
  submitBtn: {
    height: 46,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  submitBtnPatient: {
    backgroundColor: COLORS.secondary,
  },
  submitBtnClinician: {
    backgroundColor: COLORS.primary,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
  switchAuthRow: {
    marginTop: 22,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  switchAuthPrompt: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  switchAuthAction: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  staffNoticeBox: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.chromeBorder,
    alignItems: 'center',
  },
  staffNoticeText: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  supportRow: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  supportPillOnGradient: {
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  supportText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  supportTextOnGradient: {
    color: COLORS.primary,
  },
  supportLink: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  quickFillRow: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  quickFillLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  quickFillChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.badge,
    borderWidth: 1,
    borderColor: 'rgba(23, 34, 77, 0.2)',
    backgroundColor: 'rgba(255, 255, 255, 0.82)',
  },
  quickFillChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  quickFillChipActivePatient: {
    backgroundColor: COLORS.secondary,
    borderColor: COLORS.secondary,
  },
  quickFillChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  quickFillChipTextActive: {
    color: '#ffffff',
  },
});
