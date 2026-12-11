import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { MapContainer, TileLayer, Marker as LeafletMarker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix leaflet default icon path issues in Webpack/Metro web
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

export const PROVIDER_GOOGLE = 'google';

interface MarkerData {
  id: string;
  lat: number;
  lng: number;
  color: string;
  status: 'Available' | 'Busy';
  name: string;
}

const createCustomIcon = (status: 'Available' | 'Busy', isSelected = false) => {
  const color = status === 'Available' ? '#00C853' : '#FF6B00';
  const size = isSelected ? 42 : 36;
  const borderSize = isSelected ? 3 : 2;

  const html = `
    <div style="
      background-color: ${color};
      width: ${size}px;
      height: ${size}px;
      border-radius: ${size / 2}px;
      border: ${borderSize}px solid white;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 8px rgba(0,0,0,0.3);
      cursor: pointer;
    ">
      <span style="color: white; font-size: ${Math.round(size * 0.42)}px;">⚡</span>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-leaflet-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};

const userDotIcon = L.divIcon({
  html: `<div style="width:14px;height:14px;border-radius:50%;background:#3B82F6;border:3px solid white;box-shadow:0 0 0 5px rgba(59,130,246,0.25);"></div>`,
  className: '',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

export const Marker = (props: any) => {
  const { coordinate, onPress } = props;
  if (!coordinate) return null;

  return (
    <LeafletMarker
      position={[coordinate.latitude, coordinate.longitude]}
      icon={createCustomIcon('Available', false)}
      eventHandlers={{
        click: () => {
          if (onPress) onPress({ stopPropagation: () => {}, nativeEvent: { coordinate } });
        },
      }}
    />
  );
};

function MapUpdater({ center }: { center: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, 13, { animate: true });
    }
  }, [center?.[0], center?.[1], map]);
  return null;
}

function MapClickHandler({ onPress }: { onPress?: () => void }) {
  useMapEvents({
    click: () => {
      if (onPress) onPress();
    },
  });
  return null;
}

export default function MapView(props: any) {
  const {
    initialRegion,
    region,
    userLocation,
    markers = [],
    onMarkerPress,
    onPress,
    children,
    style,
  } = props;

  const center: [number, number] = initialRegion
    ? [initialRegion.latitude, initialRegion.longitude]
    : [18.5204, 73.8567];

  const activeCenter: [number, number] | null = userLocation
    ? [userLocation.lat, userLocation.lng]
    : region
      ? [region.latitude, region.longitude]
      : null;

  return (
    <View style={[styles.container, style]}>
      <MapContainer center={center} zoom={12} style={{ height: '100%', width: '100%', zIndex: 0 }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapUpdater center={activeCenter} />
        <MapClickHandler onPress={onPress} />

        {userLocation && (
          <LeafletMarker position={[userLocation.lat, userLocation.lng]} icon={userDotIcon} />
        )}

        {(markers as MarkerData[]).map((m) => (
          <LeafletMarker
            key={m.id}
            position={[m.lat, m.lng]}
            icon={createCustomIcon(m.status)}
            eventHandlers={{
              click: () => {
                if (onMarkerPress) onMarkerPress(m.id);
              },
            }}
          />
        ))}

        {children}
      </MapContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#111827',
    position: 'relative',
    overflow: 'hidden',
  },
});
