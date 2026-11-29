import React, { useState } from 'react';
import {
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
import type { DeliveryType } from '../../types/models';

type Props = NativeStackScreenProps<RootStackParamList, 'PatientRegister'>;

export const PatientRegisterScreen: React.FC<Props> = ({ navigation, route }) => {
  const { completePatientRegistration, showToast, setAuthPortal } = useAppState();
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('1997-08-22');
  const [deliveryDate, setDeliveryDate] = useState('2026-11-22');
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('C-Section');
  const [phone, setPhone] = useState('(519) 555-0192');
  const [phipaConsent, setPhipaConsent] = useState(true);

  const handleSubmit = async () => {
    if (!fullName.trim()) {
      showToast('Please enter your full name.');
      return;
    }
    if (!phipaConsent) {
      showToast('Please review and accept the consent notice.');
      return;
    }
    await completePatientRegistration({
      fullName,
      dob,
      deliveryDate,
      deliveryType,
      phone,
      phipaConsent,
      email: route.params?.email,
    });
    navigation.replace('PatientHome');
  };

  const webMeshStyle: any =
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

  const regContent = (
    <>
      <PortalHeader portalLabel="Patient portal" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <View style={styles.headerTextWrap}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>ONE-TIME REGISTRATION</Text>
              </View>
              <Text style={styles.title}>Complete Your Profile</Text>
              <Text style={styles.subtitle}>
                Fill this in once so your care team has your delivery details ready.
              </Text>
            </View>
            <PCMaternalLogo size={56} />
          </View>

          <View style={styles.form}>
            <View style={styles.field}>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="e.g., Hannah Brooks"
                placeholderTextColor={COLORS.textPlaceholder}
                style={styles.input}
              />
            </View>

            <View style={styles.twoCol}>
              <View style={[styles.field, styles.half]}>
                <Text style={styles.label}>Delivery Date</Text>
                <TextInput
                  value={deliveryDate}
                  onChangeText={setDeliveryDate}
                  placeholder="YYYY-MM-DD"
                  style={styles.input}
                />
              </View>
              <View style={[styles.field, styles.half]}>
                <Text style={styles.label}>Date of Birth</Text>
                <TextInput
                  value={dob}
                  onChangeText={setDob}
                  placeholder="YYYY-MM-DD"
                  style={styles.input}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Delivery Type</Text>
              <View style={styles.segmentRow}>
                {(['Vaginal Delivery', 'C-Section'] as DeliveryType[]).map((type) => {
                  const active = deliveryType === type;
                  return (
                    <TouchableOpacity
                      key={type}
                      onPress={() => setDeliveryType(type)}
                      style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                    >
                      <Text
                        style={[
                          styles.segmentBtnText,
                          active && styles.segmentBtnTextActive,
                        ]}
                      >
                        {type}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Phone Number (for checkup calls)</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                style={styles.input}
              />
            </View>

            <TouchableOpacity
              onPress={() => setPhipaConsent((prev) => !prev)}
              style={styles.consentBox}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.checkbox,
                  phipaConsent && styles.checkboxChecked,
                ]}
              >
                {phipaConsent && <Text style={styles.checkboxMark}>✓</Text>}
              </View>
              <Text style={styles.consentText}>
                I agree to share my check-in responses with my care team at Grand River
                Postpartum Clinic. I understand this portal is not monitored 24/7 for
                emergencies.
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleSubmit}
              activeOpacity={0.85}
            >
              <Text style={styles.submitBtnText}>Continue to My Portal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <PortalFooter />
    </>
  );

  return (
    <View style={styles.root}>
      <DemoSwitcherBar
        activeRoute="patient-auth"
        onSelect={(target) => {
          if (target === 'clinician-auth') {
            setAuthPortal('clinician');
            navigation.replace('Auth');
          } else if (target === 'clinician-app') {
            navigation.replace('CheckInQueue');
          } else if (target === 'patient-app') {
            navigation.replace('PatientHome');
          } else {
            setAuthPortal('patient');
            navigation.replace('Auth');
          }
        }}
      />

      {Platform.OS === 'web' ? (
        <View style={[styles.flex, webMeshStyle]}>{regContent}</View>
      ) : (
        <LinearGradient
          colors={[...COLORS.authGradient]}
          start={{ x: 0.05, y: 0.05 }}
          end={{ x: 0.95, y: 0.95 }}
          style={styles.flex}
        >
          {regContent}
        </LinearGradient>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: 'rgba(23, 34, 77, 0.25)',
    padding: 30,
    ...SHADOWS.card,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 22,
  },
  headerTextWrap: {
    flex: 1,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.badgeBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.badge,
    marginBottom: 10,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: COLORS.primary,
  },
  title: {
    fontSize: 25,
    fontWeight: '700',
    color: COLORS.primary,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 4,
    lineHeight: 18,
  },
  form: {
    gap: 14,
  },
  field: {
    gap: 6,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.primary,
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADII.input,
    paddingHorizontal: 13,
    fontSize: 13,
    backgroundColor: '#ffffff',
    color: COLORS.primary,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 10,
  },
  segmentBtn: {
    flex: 1,
    height: 42,
    borderRadius: RADII.input,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  segmentBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  segmentBtnTextActive: {
    color: '#ffffff',
  },
  consentBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.surfaceBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: 10,
    padding: 13,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
  },
  checkboxMark: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  consentText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 17,
  },
  submitBtn: {
    height: 46,
    backgroundColor: COLORS.primary,
    borderRadius: RADII.input,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },
});
