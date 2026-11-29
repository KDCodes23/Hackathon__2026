import React from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useAppState } from '../context/AppStateContext';
import { COLORS, RADII } from '../theme/tokens';

export const LanguageToggle: React.FC = () => {
  const { language, setLanguage } = useAppState();
  return (
    <View style={styles.langToggle} accessibilityRole="tablist">
      <TouchableOpacity
        onPress={() => setLanguage('en')}
        style={[styles.langBtn, language === 'en' && styles.langBtnActive]}
        activeOpacity={0.8}
      >
        <Text
          style={[
            styles.langBtnText,
            language === 'en' && styles.langBtnTextActive,
          ]}
        >
          EN
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={() => setLanguage('fr')}
        style={[styles.langBtn, language === 'fr' && styles.langBtnActive]}
        activeOpacity={0.8}
      >
        <Text
          style={[
            styles.langBtnText,
            language === 'fr' && styles.langBtnTextActive,
          ]}
        >
          FR
        </Text>
      </TouchableOpacity>
    </View>
  );
};

interface PortalHeaderProps {
  portalLabel: string;
  rightSlot?: React.ReactNode;
}

export const PortalHeader: React.FC<PortalHeaderProps> = ({
  portalLabel,
  rightSlot,
}) => {
  const { width } = useWindowDimensions();
  const isWide = width >= 720;
  const { t } = useAppState();

  return (
    <View style={[styles.header, isWide && styles.headerWide]}>
      <View style={styles.brandGroup}>
        <Text style={styles.brandTitle}>PCMaternal</Text>
        <View style={styles.divider} />
        <Text style={styles.portalLabel}>{portalLabel}</Text>
      </View>

      <View style={styles.rightGroup}>
        {isWide && <Text style={styles.tagline}>{t('chrome.tagline')}</Text>}
        <LanguageToggle />
        {rightSlot}
      </View>
    </View>
  );
};

export const PortalFooter: React.FC = () => {
  const { width } = useWindowDimensions();
  const isWide = width >= 640;
  const { t } = useAppState();

  return (
    <View style={[styles.footer, isWide && styles.footerWide]}>
      <Text style={styles.footerText}>{t('chrome.copyright')}</Text>
      <View style={styles.footerLinks}>
        <TouchableOpacity activeOpacity={0.7}>
          <Text style={styles.footerLink}>{t('chrome.privacy')}</Text>
        </TouchableOpacity>
        <TouchableOpacity activeOpacity={0.7}>
          <Text style={styles.footerLink}>{t('chrome.terms')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

interface DemoSwitcherProps {
  activeRoute: 'patient-auth' | 'patient-app' | 'clinician-auth' | 'clinician-app';
  onSelect: (target: 'patient-auth' | 'patient-app' | 'clinician-auth' | 'clinician-app') => void;
}

export const DemoSwitcherBar: React.FC<DemoSwitcherProps> = ({
  activeRoute,
  onSelect,
}) => {
  const { t, simulateAfterHours, toggleSimulateAfterHours } = useAppState();

  const items: Array<{
    key: DemoSwitcherProps['activeRoute'];
    label: string;
  }> = [
    { key: 'patient-auth', label: t('demo.patientLogin') },
    { key: 'patient-app', label: t('demo.motherPortal') },
    { key: 'clinician-auth', label: t('demo.clinicianLogin') },
    { key: 'clinician-app', label: t('demo.clinicianPortal') },
  ];

  return (
    <View style={styles.demoBar}>
      <View style={styles.demoBadge}>
        <Text style={styles.demoBadgeText}>{t('demo.badge')}</Text>
      </View>
      <View style={styles.demoButtons}>
        {items.map((item) => {
          const active = activeRoute === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              onPress={() => onSelect(item.key)}
              style={[styles.demoBtn, active && styles.demoBtnActive]}
              activeOpacity={0.8}
            >
              <Text style={[styles.demoBtnText, active && styles.demoBtnTextActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          onPress={toggleSimulateAfterHours}
          style={[
            styles.demoBtn,
            simulateAfterHours && styles.demoBtnAfterHoursActive,
          ]}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.demoBtnText,
              simulateAfterHours && styles.demoBtnAfterHoursText,
            ]}
          >
            {simulateAfterHours ? t('demo.afterHoursOn') : t('demo.afterHoursOff')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.chromeBg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.chromeBorder,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerWide: {
    paddingHorizontal: 48,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: -0.4,
  },
  divider: {
    width: 1,
    height: 16,
    backgroundColor: COLORS.chromeDivider,
  },
  portalLabel: {
    fontSize: 12,
    color: COLORS.textSubtle,
    fontWeight: '400',
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tagline: {
    fontSize: 12,
    color: COLORS.textSubtle,
  },
  langToggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADII.input,
    padding: 2,
  },
  langBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  langBtnActive: {
    backgroundColor: COLORS.primary,
  },
  langBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  langBtnTextActive: {
    color: '#ffffff',
  },
  footer: {
    backgroundColor: COLORS.chromeBg,
    borderTopWidth: 1,
    borderTopColor: COLORS.chromeBorder,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'column',
    gap: 8,
  },
  footerWide: {
    paddingHorizontal: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerText: {
    fontSize: 12,
    color: COLORS.textSubtle,
  },
  footerLinks: {
    flexDirection: 'row',
    gap: 20,
  },
  footerLink: {
    fontSize: 12,
    color: COLORS.textSubtle,
  },
  demoBar: {
    backgroundColor: COLORS.badgeBg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.inputBorder,
    paddingHorizontal: 14,
    paddingVertical: 7,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    ...(Platform.OS === 'web' ? { position: 'sticky' as any, top: 0, zIndex: 40 } : {}),
  },
  demoBadge: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADII.badge,
  },
  demoBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  demoButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  demoBtn: {
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.badge,
  },
  demoBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  demoBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  demoBtnTextActive: {
    color: '#ffffff',
  },
  demoBtnAfterHoursActive: {
    backgroundColor: COLORS.amberBg,
    borderColor: COLORS.amberBorder,
  },
  demoBtnAfterHoursText: {
    color: COLORS.amberText,
  },
});
