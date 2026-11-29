import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  DEFAULT_CLINIC_NAME,
  DEFAULT_NURSE_NAME,
} from '../data/seedDefaults';
import { useAppState } from '../context/AppStateContext';
import { COLORS, RADII } from '../theme/tokens';

interface ClinicianChromeProps {
  activeTab: 'inbox' | 'patient-chart' | 'clinic-setup';
  onSelectTab: (tab: 'inbox' | 'patient-chart' | 'clinic-setup') => void;
  onSignOut: () => void;
}

export const ClinicianChrome: React.FC<ClinicianChromeProps> = ({
  activeTab,
  onSelectTab,
  onSignOut,
}) => {
  const { width } = useWindowDimensions();
  const isWide = width >= 760;
  const { patients, responses } = useAppState();

  const awaitingCount = responses.filter((r) => r.status === 'awaiting-review').length;
  const callCount = responses.filter((r) => r.status === 'call-requested').length;
  const reviewedCount = responses.filter((r) => r.status === 'reviewed').length;

  return (
    <View>
      <View style={[styles.header, isWide && styles.headerWide]}>
        <View style={styles.brandRow}>
          <Text style={styles.brandTitle}>PCMaternal</Text>
          <View style={styles.divider} />
          <Text style={styles.portalLabel}>Clinician portal • {DEFAULT_NURSE_NAME}</Text>
        </View>

        <View style={styles.tabGroup}>
          <TouchableOpacity
            onPress={() => onSelectTab('inbox')}
            style={[styles.tabBtn, activeTab === 'inbox' && styles.tabBtnActive]}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'inbox' && styles.tabTextActive,
              ]}
            >
              Submitted Check-Ins ({awaitingCount} New)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onSelectTab('patient-chart')}
            style={[
              styles.tabBtn,
              activeTab === 'patient-chart' && styles.tabBtnActive,
            ]}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'patient-chart' && styles.tabTextActive,
              ]}
            >
              Patient Charts
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onSelectTab('clinic-setup')}
            style={[
              styles.tabBtn,
              activeTab === 'clinic-setup' && styles.tabBtnActive,
            ]}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'clinic-setup' && styles.tabTextActive,
              ]}
            >
              Clinic Forms & Resources
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={onSignOut} style={styles.signOutBtn}>
            <Text style={styles.signOutText}>Sign out</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.shiftStrip, isWide && styles.shiftStripWide]}>
        <View style={styles.shiftInner}>
          <Text style={styles.shiftClinicText}>
            <Text style={styles.shiftClinicBold}>{DEFAULT_CLINIC_NAME}: </Text>
            {patients.length} Active Postpartum Mothers
          </Text>

          <View style={styles.shiftBadges}>
            <View style={[styles.statPill, styles.statAmber]}>
              <Text style={[styles.statPillText, { color: COLORS.amberText }]}>
                {awaitingCount} Needs Review
              </Text>
            </View>
            <View style={[styles.statPill, styles.statWhite]}>
              <Text style={[styles.statPillText, { color: COLORS.primary }]}>
                {callCount} Call Requested
              </Text>
            </View>
            <View style={[styles.statPill, styles.statEmerald]}>
              <Text style={[styles.statPillText, { color: COLORS.emeraldText }]}>
                {reviewedCount} Reviewed
              </Text>
            </View>
          </View>
        </View>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  headerWide: {
    paddingHorizontal: 48,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: -0.4,
  },
  divider: { width: 1, height: 16, backgroundColor: COLORS.chromeDivider },
  portalLabel: { fontSize: 12, color: COLORS.textSubtle },
  tabGroup: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  tabBtn: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADII.input,
    backgroundColor: COLORS.cardBg,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
  },
  tabBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tabText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  tabTextActive: { color: '#ffffff' },
  signOutBtn: { paddingHorizontal: 8, paddingVertical: 6 },
  signOutText: { fontSize: 12, fontWeight: '600', color: COLORS.primary },
  shiftStrip: {
    backgroundColor: COLORS.badgeBg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.chromeBorder,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  shiftStripWide: { paddingHorizontal: 48 },
  shiftInner: {
    width: '100%',
    maxWidth: 1140,
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  shiftClinicText: { fontSize: 12, color: COLORS.textMuted },
  shiftClinicBold: { fontWeight: '700', color: COLORS.primary },
  shiftBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADII.badge,
    borderWidth: 1,
  },
  statAmber: { backgroundColor: COLORS.amberBg, borderColor: COLORS.amberBorder },
  statWhite: { backgroundColor: COLORS.cardBg, borderColor: COLORS.inputBorder },
  statEmerald: { backgroundColor: COLORS.emeraldBg, borderColor: COLORS.emeraldBorder },
  statPillText: { fontSize: 11, fontWeight: '600' },
});
