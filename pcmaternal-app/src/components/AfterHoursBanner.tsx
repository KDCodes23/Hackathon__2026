import React, { useMemo } from 'react';
import {
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAppState } from '../context/AppStateContext';
import { COLORS, RADII } from '../theme/tokens';
import {
  getClinicHoursStatus,
  getSimulatedSaturday2AM,
} from '../utils/clinicHours';

interface AfterHoursBannerProps {
  onOpenEmergencyOptions?: () => void;
}

/**
 * Actively displayed inside the Share a Concern composer (and check-in form)
 * whenever opened outside clinic operating hours (Mon–Fri, 8:30 AM – 4:30 PM),
 * routing after-hours symptom inquiries to 24/7 Ontario Health811 (811) or 911 / Hospital.
 */
export const AfterHoursBanner: React.FC<AfterHoursBannerProps> = ({
  onOpenEmergencyOptions,
}) => {
  const { language, t, simulateAfterHours } = useAppState();

  const status = useMemo(
    () => getClinicHoursStatus(language, getSimulatedSaturday2AM()),
    [language]
  );

  if (!simulateAfterHours || status.isOpen) {
    return null;
  }

  return (
    <View style={styles.container} accessibilityRole="alert">
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{t('afterHours.badge')}</Text>
      </View>

      <Text style={styles.headline}>
        {t('afterHours.headline', { nextOpen: status.nextOpenLabel })}
      </Text>

      <Text style={styles.body}>{t('afterHours.body')}</Text>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          onPress={() => void Linking.openURL('tel:811')}
          style={styles.btn811}
          activeOpacity={0.85}
        >
          <Text style={styles.btnWhiteText}>{t('afterHours.call811Btn')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            if (onOpenEmergencyOptions) {
              onOpenEmergencyOptions();
            } else {
              void Linking.openURL('tel:911');
            }
          }}
          style={styles.btn911}
          activeOpacity={0.85}
        >
          <Text style={styles.btnWhiteText}>{t('afterHours.call911Btn')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => void Linking.openURL('https://health811.ontario.ca/')}
          style={styles.linkBtn}
          activeOpacity={0.8}
        >
          <Text style={styles.linkBtnText}>{t('afterHours.health811WebBtn')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.amberButton,
    borderRadius: RADII.panel,
    padding: 14,
    gap: 8,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#fef3c7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.badge,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: COLORS.amberText,
  },
  headline: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
    lineHeight: 19,
  },
  body: {
    fontSize: 12,
    color: COLORS.amberText,
    lineHeight: 18,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
  },
  btn811: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: RADII.input,
  },
  btn911: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: RADII.input,
  },
  btnWhiteText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  linkBtn: {
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  linkBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
});
