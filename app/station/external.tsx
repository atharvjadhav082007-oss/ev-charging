import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, Linking, Image } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { Zap, MapPin, Star, Utensils, Coffee, TreePine, ShoppingBag } from 'lucide-react-native';
import { useAuthStore } from '../../store/useAuthStore';

interface FetchedPlace {
  id: string;
  name: string;
  types: string[];
  distance: string;
  rating?: number;
  lat: number;
  lng: number;
}

// ─── Haversine formula ────────────────────────────────────
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

function renderPlaceIcon(types: string[]) {
  if (!types) return <MapPin size={28} color={colors.textPrimary} />;
  if (types.includes('restaurant') || types.includes('food')) return <Utensils size={28} color={colors.textPrimary} />;
  if (types.includes('cafe')) return <Coffee size={28} color={colors.textPrimary} />;
  if (types.includes('park') || types.includes('tourist_attraction')) return <TreePine size={28} color={colors.textPrimary} />;
  if (types.includes('shopping_mall') || types.includes('store')) return <ShoppingBag size={28} color={colors.textPrimary} />;
  return <MapPin size={28} color={colors.textPrimary} />;
}

export default function ExternalStationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    name: string;
    address: string;
    lat: string;
    lng: string;
    distance: string;
    rating: string;
    isOpen: string;
  }>();

  const stationLat = parseFloat(params.lat || '0');
  const stationLng = parseFloat(params.lng || '0');

  const storeUser = useAuthStore(s => s.user);
  const vehicles = storeUser?.vehicles || [];
  const activeVehicleId = storeUser?.activeVehicleId || (vehicles.length > 0 ? vehicles[0].id : null);
  const activeVehicle = vehicles.find(v => v.id === activeVehicleId) || vehicles[0];

  const getVehicleImage = (type?: string) => {
    switch (type) {
      case 'Bike': return require('../../assets/images/bike.png');
      case 'Scooty': return require('../../assets/images/scooty.png');
      case 'Car': return require('../../assets/images/car.png');
      case 'E-Rickshaw': return require('../../assets/images/erickshaw.png');
      default: return null;
    }
  };
  const vehicleImage = getVehicleImage(activeVehicle?.type);

  const [nearbyPlaces, setNearbyPlaces] = useState<FetchedPlace[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(true);

  useEffect(() => {
    fetchNearbyPOIs();
  }, [stationLat, stationLng]);

  const fetchNearbyPOIs = async () => {
    if (!stationLat || !stationLng) return;

    const apiKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      setLoadingPlaces(false);
      return;
    }

    try {
      const response = await fetch(
        'https://places.googleapis.com/v1/places:searchNearby',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': apiKey,
            'X-Goog-FieldMask': 'places.displayName,places.types,places.rating,places.location',
          },
          body: JSON.stringify({
            includedTypes: ['restaurant', 'park', 'cafe', 'shopping_mall', 'tourist_attraction'],
            maxResultCount: 15,
            locationRestriction: {
              circle: {
                center: { latitude: stationLat, longitude: stationLng },
                radius: 1000.0, // 1km radius
              },
            },
            rankPreference: 'DISTANCE',
          }),
        }
      );

      if (!response.ok) {
        setLoadingPlaces(false);
        return;
      }

      const data = await response.json();
      if (!data.places) {
        setLoadingPlaces(false);
        return;
      }

      const places: FetchedPlace[] = data.places.map((place: any, index: number) => {
        const placeLat = place.location?.latitude || 0;
        const placeLng = place.location?.longitude || 0;
        const distKm = haversineDistance(stationLat, stationLng, placeLat, placeLng);

        return {
          id: `poi-${index}`,
          name: place.displayName?.text || 'Unknown Place',
          types: place.types || [],
          distance: formatDistance(distKm),
          rating: place.rating,
          lat: placeLat,
          lng: placeLng,
        };
      });

      setNearbyPlaces(places.sort((a, b) => {
        const distA = parseFloat(a.distance.replace(/[^0-9.]/g, ''));
        const distB = parseFloat(b.distance.replace(/[^0-9.]/g, ''));
        return distA - distB;
      }));
    } catch (error) {
      console.warn('[Places] POI fetch error:', error);
    } finally {
      setLoadingPlaces(false);
    }
  };

  const openInMaps = () => {
    const url = `https://www.google.com/maps/search/?api=1&query=${stationLat},${stationLng}`;
    Linking.openURL(url);
  };

  const openPlaceInMaps = (place: FetchedPlace) => {
    const url = `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`;
    Linking.openURL(url);
  };

  const renderStars = (ratingStr: string | undefined) => {
    if (!ratingStr) return '';
    const rating = parseFloat(ratingStr);
    if (isNaN(rating)) return '';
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
        {/* Back button */}
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </Pressable>
        </View>

        {/* Hero Area */}
        <View style={styles.heroArea}>
          <View style={[styles.networkBanner, { backgroundColor: colors.accentGreen + '15' }]}>
            <Text style={[styles.networkName, { color: colors.accentGreen }]}>
              Public Network
            </Text>
          </View>
          {vehicleImage ? (
            <Image source={vehicleImage} style={styles.heroImage} resizeMode="contain" />
          ) : (
            <Zap size={48} color={colors.accentGreen} />
          )}
        </View>

        {/* Station Info */}
        <Text style={styles.stationName}>{params.name}</Text>
        <Text style={styles.address}>{params.address}</Text>

        <View style={styles.metaRow}>
          <View style={styles.distanceBadge}>
            <MapPin size={13} color={colors.textPrimary} style={{ marginRight: 4 }} />
            <Text style={styles.distanceText}>{params.distance}</Text>
          </View>
          
          {params.rating ? (
            <View style={styles.ratingBadge}>
              <Star size={13} color="#FFD700" fill="#FFD700" style={{ marginRight: 4 }} />
              <Text style={styles.ratingText}>{params.rating}</Text>
            </View>
          ) : null}

          {params.isOpen ? (
            <View style={[
              styles.hoursPill,
              { backgroundColor: params.isOpen === 'true' ? colors.accentGreen + '15' : colors.accentOrange + '15' },
            ]}>
              <Text style={[
                styles.hoursText,
                { color: params.isOpen === 'true' ? colors.accentGreen : colors.accentOrange },
              ]}>
                {params.isOpen === 'true' ? '🟢 Open' : '🟠 Closed'}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            This station was discovered via Google Places and is not currently available for direct booking through ChargeGo.
          </Text>
        </View>

        {/* While You Charge */}
        <Text style={styles.sectionTitle}>While You Charge</Text>
        <Text style={styles.sectionSubtitle}>Fun places nearby while you wait</Text>
        
        {loadingPlaces ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={colors.accentGreen} />
            <Text style={styles.loadingText}>Finding nearby places...</Text>
          </View>
        ) : nearbyPlaces.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {nearbyPlaces.map((place) => (
              <Pressable 
                key={place.id} 
                style={({pressed}) => [styles.placeCard, pressed && { opacity: 0.8 }]}
                onPress={() => openPlaceInMaps(place)}
              >
                <View style={{ marginBottom: 8 }}>
                  {renderPlaceIcon(place.types)}
                </View>
                <Text style={styles.placeName} numberOfLines={2}>{place.name}</Text>
                <Text style={styles.placeDistance}>{place.distance}</Text>
                {place.rating ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Star size={11} color="#FFD700" fill="#FFD700" style={{ marginRight: 4 }} />
                    <Text style={styles.placeRating}>{place.rating}</Text>
                  </View>
                ) : null}
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No restaurants or parks found within 1km.</Text>
          </View>
        )}
      </ScrollView>

      {/* Bottom CTA */}
      <View style={styles.bottomCta}>
        <Pressable
          onPress={() => router.push({ pathname: '/station/booking', params: { isExternal: 'true', externalName: params.name } })}
          style={({ pressed }) => [styles.bookBtn, pressed && styles.bookBtnPressed]}
        >
          <Text style={styles.bookBtnText}>Book a Slot</Text>
        </Pressable>
        <Pressable onPress={openInMaps} style={{ marginTop: 14, alignItems: 'center' }}>
          <Text style={{ fontFamily: fonts.dmSans.medium, fontSize: 13, color: colors.accentGreen }}>View on Google Maps</Text>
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
    paddingBottom: 130,
  },
  topBar: {
    flexDirection: 'row',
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
  heroImage: {
    width: 140,
    height: 80,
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
    flexWrap: 'wrap',
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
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
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFD700' + '20',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  ratingText: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 13,
    color: '#FFD700',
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
  infoBox: {
    backgroundColor: colors.cardAlt,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  infoText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  sectionTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 17,
    color: colors.textPrimary,
    marginTop: 24,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 14,
  },
  loadingBox: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  loadingText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 10,
  },
  emptyBox: {
    padding: 20,
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 13,
    color: colors.textSecondary,
  },
  placeCard: {
    backgroundColor: colors.cardAlt,
    borderRadius: 14,
    padding: 16,
    width: 140,
    marginRight: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  placeEmoji: {
    // Removed, using vector icon instead
  },
  placeName: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 12,
    color: colors.textPrimary,
    textAlign: 'center',
    marginBottom: 6,
    height: 34,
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
