import React from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, FlatList } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { stations } from '../../data/dummyData';
import { useBookingStore } from '../../store/useBookingStore';
import ConnectorBadge from '../../components/ui/ConnectorBadge';

export default function StationDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const bookmarkedIds = useBookingStore(s => s.bookmarkedIds);
  const toggleBookmark = useBookingStore(s => s.toggleBookmark);

  const station = stations.find(s => s.id === id);
  if (!station) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.errorText}>Station not found</Text>
      </SafeAreaView>
    );
  }

  const isBookmarked = bookmarkedIds.includes(station.id);

  const renderStars = (rating: number) => {
    const fullStars = Math.floor(rating);
    const hasHalf = rating - fullStars >= 0.5;
    let stars = '';
    for (let i = 0; i < fullStars; i++) stars += '★';
    if (hasHalf) stars += '★';
    for (let i = stars.length; i < 5; i++) stars += '☆';
    return stars;
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Back button & bookmark */}
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </Pressable>
          <Pressable onPress={() => toggleBookmark(station.id)} style={styles.bookmarkBtn}>
            <Text style={styles.bookmarkIcon}>{isBookmarked ? '🔖' : '📑'}</Text>
          </Pressable>
        </View>

        {/* Hero Area */}
        <View style={styles.heroArea}>
          <View style={[styles.networkBanner, { backgroundColor: station.networkColor + '15' }]}>
            <Text style={[styles.networkName, { color: station.networkColor }]}>
              {station.network}
            </Text>
          </View>
          <Text style={styles.heroIcon}>⚡</Text>
        </View>

        {/* Station Info */}
        <Text style={styles.stationName}>{station.name}</Text>
        <Text style={styles.address}>{station.address}</Text>

        <View style={styles.metaRow}>
          <View style={styles.distanceBadge}>
            <Text style={styles.distanceText}>📍 {station.distance}</Text>
          </View>
          <View style={[
            styles.hoursPill,
            { backgroundColor: station.is24x7 ? colors.accentGreen + '15' : colors.accentOrange + '15' },
          ]}>
            <Text style={[
              styles.hoursText,
              { color: station.is24x7 ? colors.accentGreen : colors.accentOrange },
            ]}>
              {station.is24x7 ? '🟢 Open 24×7' : `🟠 ${station.hours}`}
            </Text>
          </View>
        </View>

        {/* Connectors */}
        <Text style={styles.sectionTitle}>Connectors</Text>
        {station.connectors.map((connector, index) => (
          <ConnectorBadge
            key={index}
            type={connector.type}
            powerKw={connector.powerKw}
            available={connector.available}
            count={connector.count}
            status={connector.status}
          />
        ))}

        {/* Amenities */}
        <Text style={styles.sectionTitle}>Amenities</Text>
        <View style={styles.amenitiesRow}>
          {station.amenities.map((amenity, index) => (
            <View key={index} style={styles.amenityBadge}>
              <Text style={styles.amenityEmoji}>{station.amenityEmojis[index]}</Text>
              <Text style={styles.amenityText}>{amenity}</Text>
            </View>
          ))}
        </View>

        {/* Rating Breakdown */}
        <Text style={styles.sectionTitle}>Ratings</Text>
        <View style={styles.ratingCard}>
          <View style={styles.overallRating}>
            <Text style={styles.overallValue}>{station.rating}</Text>
            <Text style={styles.overallStars}>{renderStars(station.rating)}</Text>
            <Text style={styles.overallLabel}>Overall</Text>
          </View>
          <View style={styles.ratingBreakdown}>
            {[
              { label: 'Speed', value: station.ratingBreakdown.speed },
              { label: 'Cleanliness', value: station.ratingBreakdown.cleanliness },
              { label: 'Amenities', value: station.ratingBreakdown.amenities },
            ].map((item) => (
              <View key={item.label} style={styles.ratingRow}>
                <Text style={styles.ratingLabel}>{item.label}</Text>
                <View style={styles.ratingBarBg}>
                  <View style={[styles.ratingBarFill, { width: `${(item.value / 5) * 100}%` }]} />
                </View>
                <Text style={styles.ratingRowValue}>★ {item.value}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Reviews */}
        <Text style={styles.sectionTitle}>Reviews</Text>
        {station.reviews.map((review) => (
          <View key={review.id} style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
              <View style={styles.reviewAvatar}>
                <Text style={styles.reviewInitials}>{review.initials}</Text>
              </View>
              <View style={styles.reviewMeta}>
                <Text style={styles.reviewName}>{review.name}</Text>
                <Text style={styles.reviewDate}>{review.date}</Text>
              </View>
              <Text style={styles.reviewStars}>{renderStars(review.stars)}</Text>
            </View>
            <Text style={styles.reviewText}>{review.text}</Text>
            <View style={styles.reviewTags}>
              {review.tags.map((tag, i) => (
                <View key={i} style={styles.reviewTag}>
                  <Text style={styles.reviewTagText}>{tag}</Text>
                </View>
              ))}
            </View>
          </View>
        ))}

        {/* While You Charge */}
        <Text style={styles.sectionTitle}>While You Charge</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {station.nearbyPlaces.map((place, index) => (
            <View key={index} style={styles.placeCard}>
              <Text style={styles.placeEmoji}>{place.emoji}</Text>
              <Text style={styles.placeName} numberOfLines={1}>{place.name}</Text>
              <Text style={styles.placeDistance}>{place.distance}</Text>
              {place.rating && (
                <Text style={styles.placeRating}>★ {place.rating}</Text>
              )}
            </View>
          ))}
        </ScrollView>
      </ScrollView>

      {/* Bottom CTA */}
      <View style={styles.bottomCta}>
        <Pressable
          onPress={() => router.push({ pathname: '/station/booking', params: { stationId: station.id } })}
          style={({ pressed }) => [styles.bookBtn, pressed && styles.bookBtnPressed]}
        >
          <Text style={styles.bookBtnText}>Book a Slot</Text>
        </Pressable>
      </View>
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
    paddingBottom: 100,
  },
  errorText: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 18,
    color: colors.error,
    textAlign: 'center',
    marginTop: 100,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backBtn: {
    paddingVertical: 8,
  },
  backText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 15,
    color: colors.textSecondary,
  },
  bookmarkBtn: {
    padding: 8,
  },
  bookmarkIcon: {
    fontSize: 22,
  },
  heroArea: {
    backgroundColor: colors.cardAlt,
    borderRadius: 20,
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
    position: 'relative',
  },
  networkBanner: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  networkName: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 12,
  },
  heroIcon: {
    fontSize: 48,
  },
  stationName: {
    fontFamily: fonts.sora.bold,
    fontSize: 22,
    color: colors.textPrimary,
    marginBottom: 6,
  },
  address: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 14,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  distanceBadge: {
    backgroundColor: colors.cardAlt,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  distanceText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 13,
    color: colors.textPrimary,
  },
  hoursPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  hoursText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 13,
  },
  sectionTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 17,
    color: colors.textPrimary,
    marginTop: 24,
    marginBottom: 14,
  },
  amenitiesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  amenityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardAlt,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  amenityEmoji: {
    fontSize: 18,
  },
  amenityText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 13,
    color: colors.textPrimary,
  },
  ratingCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    gap: 20,
  },
  overallRating: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 16,
    borderRightWidth: 1,
    borderRightColor: colors.border,
  },
  overallValue: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 36,
    color: colors.textPrimary,
  },
  overallStars: {
    fontSize: 14,
    color: '#FFD700',
    marginTop: 4,
  },
  overallLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  ratingBreakdown: {
    flex: 1,
    justifyContent: 'center',
    gap: 10,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ratingLabel: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    width: 70,
  },
  ratingBarBg: {
    flex: 1,
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
  },
  ratingBarFill: {
    height: 6,
    backgroundColor: colors.accentGreen,
    borderRadius: 3,
  },
  ratingRowValue: {
    fontFamily: fonts.jetBrains.medium,
    fontSize: 11,
    color: '#FFD700',
    width: 36,
  },
  reviewCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  reviewAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accentGreen + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  reviewInitials: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 13,
    color: colors.accentGreen,
  },
  reviewMeta: {
    flex: 1,
  },
  reviewName: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 13,
    color: colors.textPrimary,
  },
  reviewDate: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 1,
  },
  reviewStars: {
    fontSize: 13,
    color: '#FFD700',
  },
  reviewText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 10,
  },
  reviewTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  reviewTag: {
    backgroundColor: colors.accentGreen + '10',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  reviewTagText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 11,
    color: colors.accentGreen,
  },
  placeCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    padding: 16,
    width: 130,
    marginRight: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  placeEmoji: {
    fontSize: 28,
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
    marginBottom: 4,
  },
  placeRating: {
    fontFamily: fonts.jetBrains.medium,
    fontSize: 11,
    color: '#FFD700',
  },
  bottomCta: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingBottom: 30,
    backgroundColor: colors.bgPrimary,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  bookBtn: {
    backgroundColor: colors.accentGreen,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
  },
  bookBtnPressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.9,
  },
  bookBtnText: {
    fontFamily: fonts.sora.bold,
    fontSize: 17,
    color: colors.bgPrimary,
  },
});
