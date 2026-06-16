import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { MapContainer, TileLayer, Marker as LeafletMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix leafet default icon path issues in Webpack/React
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

export const PROVIDER_GOOGLE = 'google';

// Create a custom icon that mimics the screenshot
const createCustomIcon = (isAvailable: boolean, isSelected: boolean) => {
  const color = isAvailable ? '#FF6B00' : '#FF6B00'; // Defaulting to the orange from screenshot
  const size = isSelected ? 42 : 36;
  const borderSize = isSelected ? 3 : 2;
  const zIndex = isSelected ? 1000 : 1; // bring selected marker to front
  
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
      box-shadow: 0 4px 6px rgba(0,0,0,0.3);
      z-index: ${zIndex};
    ">
      <span style="color: white; font-size: ${size * 0.4}px;">⚡</span>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-leaflet-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};

// Intercept the Marker from map.tsx and map it to LeafletMarker
export const Marker = (props: any) => {
  const { coordinate, onPress, children } = props;
  
  if (!coordinate) return null;

  // Attempt to determine if it's selected/available from the children props
  let isSelected = false;
  try {
    const styleObj = children?.props?.style;
    if (Array.isArray(styleObj)) {
      isSelected = styleObj.some((s: any) => s && s.borderWidth === 3);
    }
  } catch(e) {}

  const isAvailable = true; // Use orange for all based on screenshot
  const icon = createCustomIcon(isAvailable, isSelected);

  return (
    <LeafletMarker 
      position={[coordinate.latitude, coordinate.longitude]} 
      icon={icon}
      zIndexOffset={isSelected ? 1000 : 0}
      eventHandlers={{
        click: (e) => {
          if (onPress) {
            onPress({ stopPropagation: () => {}, nativeEvent: { coordinate } });
          }
        }
      }}
    />
  );
};

// Component to handle imperative map region changes
function MapUpdater({ region }: { region: any }) {
  const map = useMap();
  useEffect(() => {
    if (region && region.latitude && region.longitude) {
      map.setView([region.latitude, region.longitude], map.getZoom() || 13, {
        animate: true,
      });
    }
  }, [region, map]);
  return null;
}

export default function MapView(props: any) {
  const { initialRegion, region, children, style } = props;

  const center = initialRegion 
    ? [initialRegion.latitude, initialRegion.longitude] 
    : [18.5204, 73.8567]; // Default Pune

  return (
    <View style={[styles.container, style]}>
      <MapContainer 
        center={center as [number, number]} 
        zoom={12} 
        style={{ height: '100%', width: '100%', zIndex: 0 }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {region && <MapUpdater region={region} />}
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
  }
});
