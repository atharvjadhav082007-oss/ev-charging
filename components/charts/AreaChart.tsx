import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import type { MonthlyBucket } from '../../lib/impact';

interface AreaChartProps {
  data: MonthlyBucket[];
}

export default function AreaChart({ data }: AreaChartProps) {
  if (!data || data.length === 0) return null;

  const width = 300;
  const height = 140;
  const maxValue = Math.max(1, ...data.map((d) => d.kwh)) * 1.1;
  const padding = 10;

  const points = data.map((d, i) => ({
    x:
      data.length === 1
        ? width / 2
        : padding + (i / (data.length - 1)) * (width - padding * 2),
    y: height - padding - (d.kwh / maxValue) * (height - padding * 2),
  }));

  let linePath = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const cp1x = (points[i - 1].x + points[i].x) / 2;
    const cp1y = points[i - 1].y;
    const cp2x = cp1x;
    const cp2y = points[i].y;
    linePath += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${points[i].x} ${points[i].y}`;
  }

  const areaPath =
    points.length > 1
      ? linePath + ` L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`
      : '';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>kWh Trend</Text>
      <Svg width={width} height={height}>
        <Defs>
          <SvgLinearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.accentGreen} stopOpacity="0.4" />
            <Stop offset="1" stopColor={colors.accentGreen} stopOpacity="0" />
          </SvgLinearGradient>
        </Defs>
        {areaPath ? <Path d={areaPath} fill="url(#areaGrad)" /> : null}
        <Path d={linePath} fill="none" stroke={colors.accentGreen} strokeWidth={2.5} />
      </Svg>
      <View style={styles.labels}>
        {data.map((d, i) => (
          <Text key={i} style={styles.label}>
            {d.month}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  title: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 16,
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 10,
  },
  label: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 11,
    color: colors.textSecondary,
  },
});
