import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import { Zap, Clock, IndianRupee, Battery } from 'lucide-react-native';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { activeSession as sessionData, stations, chargingCurveData } from '../../data/dummyData';
import { useBookingStore } from '../../store/useBookingStore';
import SOCRing from '../../components/ui/SOCRing';

export default function SessionScreen() {
  const router = useRouter();
  const session = useBookingStore(s => s.activeSession);
  const setActiveSession = useBookingStore(s => s.setActiveSession);

  const data = session || sessionData;
  const station = stations.find(s => s.id === data.stationId);

  // Build charging curve SVG path
  const chartWidth = 300;
  const chartHeight = 120;
  const maxPower = 130;
  const padding = 5;

  const points = chargingCurveData.map((d, i) => ({
    x: padding + (i / (chargingCurveData.length - 1)) * (chartWidth - padding * 2),
    y: chartHeight - padding - (d.power / maxPower) * (chartHeight - padding * 2),
  }));

  let linePath = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const cp1x = (points[i - 1].x + points[i].x) / 2;
    const cp1y = points[i - 1].y;
    const cp2x = cp1x;
    const cp2y = points[i].y;
    linePath += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${points[i].x} ${points[i].y}`;
  }

  const areaPath = linePath +
    ` L ${points[points.length - 1].x} ${chartHeight} L ${points[0].x} ${chartHeight} Z`;

  const handleStop = () => {
    Alert.alert(
      'Stop Charging',
      'Are you sure you want to stop the charging session?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Stop',
          style: 'destructive',
          onPress: () => {
            setActiveSession(null);
            router.replace('/(tabs)');
          },
        },
      ]
    );
  };

  const metrics = [
    { icon: <Zap size={20} color={colors.accentGreen} />, value: `${data.powerKw}`, unit: 'kW', label: 'Power' },
    { icon: <Clock size={20} color={colors.accentOrange} />, value: `${data.estimatedMinRemaining}`, unit: 'min', label: 'Remaining' },
    { icon: <IndianRupee size={20} color={colors.blue} />, value: `${data.costAccrued}`, unit: '', label: 'Cost' },
    { icon: <Battery size={20} color={colors.textPrimary} />, value: `${data.kwhDelivered}`, unit: 'kWh', label: 'Delivered' },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>

        {/* Station Name + Active Indicator */}
        <View style={styles.stationRow}>
          <Text style={styles.stationName}>{data.stationName}</Text>
          <View style={styles.activeBadge}>
            <View style={styles.pulsingDot} />
            <Text style={styles.activeText}>Charging Active</Text>
          </View>
        </View>

        {/* SOC Ring - Center Piece */}
        <View style={styles.socContainer}>
          <SOCRing percentage={data.soc} size={220} strokeWidth={14} />
        </View>

        {/* Live Metrics */}
        <View style={styles.metricsGrid}>
          {metrics.map((metric, index) => (
            <View key={index} style={styles.metricCard}>
              <View style={styles.metricIconBox}>
                {metric.icon}
              </View>
              <View style={styles.metricValueRow}>
                <Text style={styles.metricValue}>{metric.value}</Text>
                {metric.unit ? (
                  <Text style={styles.metricUnit}>{metric.unit}</Text>
                ) : null}
              </View>
              <Text style={styles.metricLabel}>{metric.label}</Text>
            </View>
          ))}
        </View>

        {/* Charging Curve */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Charging Curve</Text>
          <Text style={styles.chartSubtitle}>Power output over time</Text>
          <Svg width={chartWidth} height={chartHeight}>
            <Defs>
              <SvgLinearGradient id="curveGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.accentGreen} stopOpacity="0.35" />
                <Stop offset="1" stopColor={colors.accentGreen} stopOpacity="0" />
              </SvgLinearGradient>
            </Defs>
            <Path d={areaPath} fill="url(#curveGrad)" />
            <Path d={linePath} fill="none" stroke={colors.accentGreen} strokeWidth={2.5} />
          </Svg>
          <View style={styles.chartLabels}>
            <Text style={styles.chartLabel}>0 min</Text>
            <Text style={styles.chartLabel}>10 min</Text>
            <Text style={styles.chartLabel}>20 min</Text>
          </View>
        </View>

        {/* Nearby While Charging */}
        {station && (
          <>
            <Text style={styles.sectionTitle}>Nearby While Charging</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {station.nearbyPlaces.map((place, index) => (
                <View key={index} style={styles.placeCard}>
                  <Text style={styles.placeEmoji}>{place.emoji}</Text>
                  <Text style={styles.placeName} numberOfLines={1}>{place.name}</Text>
                  <Text style={styles.placeDistance}>{place.distance}</Text>
                </View>
              ))}
            </ScrollView>
          </>
        )}

        {/* Stop Button */}
        <Pressable
          onPress={handleStop}
          style={({ pressed }) => [styles.stopBtn, pressed && { opacity: 0.8, transform: [{ scale: 0.96 }] }]}
        >
          <Text style={styles.stopBtnText}>Stop Charging</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  backBtn: {
    marginBottom: 12,
  },
  backText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 15,
    color: colors.textSecondary,
  },
  stationRow: {
    marginBottom: 8,
  },
  stationName: {
    fontFamily: fonts.sora.bold,
    fontSize: 22,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.accentGreen + '12',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  pulsingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accentGreen,
  },
  activeText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 13,
    color: colors.accentGreen,
  },
  socContainer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  metricCard: {
    width: '47%',
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  metricIcon: {
    fontSize: 22,
    marginBottom: 8,
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  metricValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 28,
    color: colors.textPrimary,
  },
  metricUnit: {
    fontFamily: fonts.jetBrains.regular,
    fontSize: 14,
    color: colors.textSecondary,
  },
  metricLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  chartCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 24,
  },
  chartTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  chartSubtitle: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  chartLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingHorizontal: 5,
  },
  chartLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 11,
    color: colors.textSecondary,
  },
  sectionTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 17,
    color: colors.textPrimary,
    marginBottom: 14,
  },
  placeCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    padding: 16,
    width: 120,
    marginRight: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  placeEmoji: {
    fontSize: 26,
    marginBottom: 8,
  },
  placeName: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 12,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 4,
  },
  placeDistance: {
    fontFamily: fonts.jetBrains.regular,
    fontSize: 11,
    color: colors.textSecondary,
  },
  stopBtn: {
    marginTop: 30,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.error,
  },
  stopBtnText: {
    fontFamily: fonts.sora.bold,
    fontSize: 16,
    color: colors.error,
  },
});
