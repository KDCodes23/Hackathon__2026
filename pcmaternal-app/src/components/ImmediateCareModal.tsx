import React from 'react';
import {
  Linking,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useAppState } from '../context/AppStateContext';
import { COLORS, RADII, SHADOWS } from '../theme/tokens';

interface ImmediateCareModalProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Calm, supportive safety pathway modal (never an alarming red hijack).
 * Clarifies the portal is not monitored 24/7 and offers Call 911, Call Health811 (811), and Go Back.
 */
export const ImmediateCareModal: React.FC<ImmediateCareModalProps> = ({
  visible,
  onClose,
}) => {
  const { t } = useAppState();
  const handleCall = (number: string) => {
    void Linking.openURL(`tel:${number}`);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{t('care.badge')}</Text>
          </View>

          <Text style={styles.title}>{t('care.title')}</Text>

          <Text style={styles.bodyText}>
            {t('care.bodyPrefix')}
            <Text style={styles.bold}>{t('care.bodyBold')}</Text>
            {t('care.bodySuffix')}
          </Text>

          <View style={styles.callout}>
            <Text style={styles.calloutText}>
              {t('care.calloutPrefix')}
              <Text style={styles.bold}>911</Text>
              {t('care.calloutMid1')}
              <Text style={styles.bold}>9-8-8</Text>
              {t('care.calloutMid2')}
              <Text style={styles.bold}>{t('care.health811')}</Text>.
            </Text>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.btnPrimary}
              onPress={() => handleCall('911')}
              activeOpacity={0.85}
            >
              <Text style={styles.btnWhiteText}>{t('care.call911')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.btnSecondary}
              onPress={() => handleCall('811')}
              activeOpacity={0.85}
            >
              <Text style={styles.btnWhiteText}>{t('care.call811')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.btnOutline}
              onPress={onClose}
              activeOpacity={0.85}
            >
              <Text style={styles.btnOutlineText}>{t('care.goBack')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 34, 77, 0.38)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: COLORS.cardBg,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    padding: 26,
    gap: 14,
    ...SHADOWS.modal,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.badgeBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.badge,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: COLORS.primary,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.primary,
    lineHeight: 26,
  },
  bodyText: {
    fontSize: 13,
    color: COLORS.textMuted,
    lineHeight: 20,
  },
  bold: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  callout: {
    backgroundColor: COLORS.chromeBg,
    borderWidth: 1,
    borderColor: COLORS.chromeBorder,
    borderRadius: 10,
    padding: 14,
  },
  calloutText: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingTop: 4,
  },
  btnPrimary: {
    flex: 1,
    minWidth: 110,
    backgroundColor: COLORS.primary,
    paddingVertical: 11,
    borderRadius: RADII.input,
    alignItems: 'center',
  },
  btnSecondary: {
    flex: 1.3,
    minWidth: 140,
    backgroundColor: COLORS.secondary,
    paddingVertical: 11,
    borderRadius: RADII.input,
    alignItems: 'center',
  },
  btnOutline: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    borderRadius: RADII.input,
    alignItems: 'center',
  },
  btnWhiteText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  btnOutlineText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600',
  },
});
