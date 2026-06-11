import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../../constants/colors';

interface GradientCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  gradientColors?: readonly [string, string, ...string[]];
  borderColor?: string;
}

export default function GradientCard({
  children,
  style,
  gradientColors,
  borderColor,
}: GradientCardProps) {
  return (
    <View style={[styles.container, borderColor ? { borderColor, borderWidth: 1.5 } : null, style]}>
      <LinearGradient
        colors={gradientColors || [colors.cardSurface, colors.cardAlt]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        {children}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  gradient: {
    padding: 16,
  },
});
