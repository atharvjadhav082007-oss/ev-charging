/**
 * Map.tsx — Native (iOS/Android) map using WebView + Leaflet
 * Works in Expo Go without a dev build.
 *
 * Uses injectJavaScript to update the map dynamically when:
 *  - userLocation changes (GPS fix arrives)
 *  - markers list changes (stations load)
 * This avoids full WebView reloads (no flash).
 */
import React, { useRef, useEffect } from 'react';
import { WebView } from 'react-native-webview';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { colors } from '../constants/colors';

interface MarkerData {
  id: string;
  lat: number;
  lng: number;
  color: string;
  status: 'Available' | 'Busy';
  name: string;
}

interface NativeMapProps {
  style?: any;
  initialRegion?: {
    latitude: number;
    longitude: number;
    latitudeDelta?: number;
    longitudeDelta?: number;
  };
  markers?: MarkerData[];
  userLocation?: { lat: number; lng: number } | null;
  onMarkerPress?: (id: string) => void;
  showsUserLocation?: boolean;
  [key: string]: any;
}

// Initial center (Pune) before GPS loads
const DEFAULT_LAT = 18.5204;
const DEFAULT_LNG = 73.8567;

const BASE_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: 100%; height: 100%; background: #0A0E1A; }
    #map { width: 100vw; height: 100vh; }
    .ev-marker {
      display: flex; align-items: center; justify-content: center;
      width: 36px; height: 36px; border-radius: 50%;
      font-size: 15px; border: 2px solid rgba(255,255,255,0.2);
      box-shadow: 0 0 14px rgba(0,255,136,0.35);
      cursor: pointer; transition: transform 0.15s;
    }
    .ev-marker:hover { transform: scale(1.15); }
    .user-dot {
      width: 14px; height: 14px; border-radius: 50%;
      background: #3B82F6; border: 3px solid white;
      box-shadow: 0 0 0 5px rgba(59,130,246,0.25);
    }
    .leaflet-attribution-flag { display: none !important; }
  </style>
</head>
<body>
<div id="map"></div>
<script>
  var map = L.map('map', {
    zoomControl: false,
    attributionControl: false
  }).setView([${DEFAULT_LAT}, ${DEFAULT_LNG}], 13);

  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    maxZoom: 19, subdomains: 'abcd'
  }).addTo(map);

  var markerLayer = L.layerGroup().addTo(map);
  var userMarker = null;

  // Called from React Native to pan to user location
  window.setUserLocation = function(lat, lng) {
    if (userMarker) { map.removeLayer(userMarker); }
    var icon = L.divIcon({
      html: '<div class="user-dot"></div>',
      className: '', iconSize: [14, 14], iconAnchor: [7, 7]
    });
    userMarker = L.marker([lat, lng], { icon: icon }).addTo(map);
    map.setView([lat, lng], 14, { animate: true, duration: 1 });
  };

  // Called from React Native to update station markers
  window.setMarkers = function(markers) {
    markerLayer.clearLayers();
    markers.forEach(function(m) {
      var bg = m.status === 'Available' ? '#00FF88' : '#FF6B00';
      var icon = L.divIcon({
        html: '<div class="ev-marker" style="background:' + bg + '25; border-color:' + bg + ';">⚡</div>',
        className: '', iconSize: [36, 36], iconAnchor: [18, 18]
      });
      var mk = L.marker([m.lat, m.lng], { icon: icon });
      mk.on('click', function() {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'markerPress', id: m.id }));
      });
      markerLayer.addLayer(mk);
    });
  };

  // Prevent map background tap from triggering marker unselect race
  map.on('click', function() {
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'mapPress' }));
  });
</script>
</body>
</html>`;

export default function NativeMap({
  style,
  initialRegion,
  markers = [],
  userLocation,
  onMarkerPress,
  onPress,
}: NativeMapProps) {
  const webviewRef = useRef<WebView>(null);
  const mapReady = useRef(false);
  const pendingLocation = useRef<{ lat: number; lng: number } | null>(null);
  const pendingMarkers = useRef<MarkerData[]>([]);

  const inject = (js: string) => {
    webviewRef.current?.injectJavaScript(js + '; true;');
  };

  // When map is ready, flush any pending updates
  const handleLoad = () => {
    mapReady.current = true;

    if (pendingLocation.current) {
      const { lat, lng } = pendingLocation.current;
      inject(`window.setUserLocation(${lat}, ${lng});`);
      pendingLocation.current = null;
    }
    if (pendingMarkers.current.length > 0) {
      inject(`window.setMarkers(${JSON.stringify(pendingMarkers.current)});`);
      pendingMarkers.current = [];
    }
  };

  // Inject user location whenever it changes
  useEffect(() => {
    if (!userLocation) return;
    const { lat, lng } = userLocation;
    if (mapReady.current) {
      inject(`window.setUserLocation(${lat}, ${lng});`);
    } else {
      pendingLocation.current = { lat, lng };
    }
  }, [userLocation]);

  // Inject markers whenever the list changes
  useEffect(() => {
    if (markers.length === 0) return;
    if (mapReady.current) {
      inject(`window.setMarkers(${JSON.stringify(markers)});`);
    } else {
      pendingMarkers.current = markers;
    }
  }, [markers]);

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'markerPress' && onMarkerPress) {
        onMarkerPress(data.id);
      } else if (data.type === 'mapPress' && onPress) {
        onPress();
      }
    } catch {}
  };

  return (
    <WebView
      ref={webviewRef}
      style={[styles.map, style]}
      source={{ html: BASE_HTML }}
      onLoad={handleLoad}
      onMessage={handleMessage}
      javaScriptEnabled
      domStorageEnabled
      startInLoadingState
      renderLoading={() => (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accentGreen} size="large" />
        </View>
      )}
    />
  );
}

// Stub exports so map.tsx imports compile without changes
export const Marker = () => null;
export const PROVIDER_GOOGLE = 'google' as const;

const styles = StyleSheet.create({
  map: { flex: 1 },
  loading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
