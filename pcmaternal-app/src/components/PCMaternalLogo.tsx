import React from 'react';
import { Image, StyleSheet } from 'react-native';

interface PCMaternalLogoProps {
  size?: number;
}

const LOGO_IMAGE = require('../../assets/logo-no-bg.png');

/**
 * Renders the exact PCMaternal emblem (heart + mother kangaroo with joey + ECG waveform)
 * from logo-no-bg.png / UI FrameWorks.zip.
 */
export const PCMaternalLogo: React.FC<PCMaternalLogoProps> = ({ size = 64 }) => {
  const dimension = Math.round(size * 1.18);
  return (
    <Image
      source={LOGO_IMAGE}
      accessibilityLabel="PCMaternal Logo"
      resizeMode="contain"
      style={[styles.logo, { width: dimension, height: dimension }]}
    />
  );
};

const styles = StyleSheet.create({
  logo: {
    flexShrink: 0,
  },
});
