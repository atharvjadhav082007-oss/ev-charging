import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, G, Circle } from 'react-native-svg';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import type { NetworkShare } from '../../lib/impact';

interface PieChartProps {
  data: NetworkShare[];
}

function polarToCartesian(cx: number, cy: number, r: number, angle: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y} L ${cx} ${cy} Z`;
}

export default function PieChart({ data }: PieChartProps) {
  if (!data || data.length === 0) return null;

  const size = 180;
  const radius = 70;
  const cx = size / 2;
  const cy = size / 2;

  let currentAngle = 0;
  const slices = data.map((item) => {
    const sliceAngle = Math.min(359.9, (item.percentage / 100) * 360);
    const path = describeArc(cx, cy, radius, currentAngle, currentAngle + sliceAngle);
    currentAngle += sliceAngle;
    return { ...item, path };
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Network Usage</Text>
      <View style={styles.chartRow}>
        <Svg width={size} height={size}>
          {data.length === 1 ? (
            <Circle cx={cx} cy={cy} r={radius} fill={data[0].color} />
          ) : (
            <G>
              {slices.map((slice, i) => (
                <Path key={i} d={slice.path} fill={slice.color} />
              ))}
            </G>
          )}
          <Path
            d={`M ${cx - 35} ${cy} A 35 35 0 1 1 ${cx + 35} ${cy} A 35 35 0 1 1 ${cx - 35} ${cy}`}
            fill={colors.cardAlt}
          />
        </Svg>
        <View style={styles.legend}>
          {data.map((item, i) => (
            <View key={i} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: item.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.legendLabel} numberOfLines={1}>
                  {item.network}
                </Text>
                <Text style={styles.legendValue}>{item.percentage}%</Text>
              </View>
            </View>
          ))}
        </View>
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
  chartRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legend: {
    flex: 1,
    marginLeft: 20,
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
  },
  legendValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 14,
    color: colors.textPrimary,
  },
});
