import { ExpoConfig, ConfigContext } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "ChargeGo",
  slug: "chargeGo",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "dark",
  scheme: "chargego",
  plugins: [
    "expo-router",
    "expo-font",
    "expo-splash-screen",
    [
      "expo-location",
      {
        locationAlwaysAndWhenInUsePermission: "ChargeGo needs your location to find nearby EV charging stations.",
        locationWhenInUsePermission: "ChargeGo needs your location to find nearby EV charging stations.",
      }
    ],
  ],
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.chargego.app",
  },
  android: {
    adaptiveIcon: {
      backgroundColor: "#0A0E1A",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    package: "com.chargego.app",
    config: {
      googleMaps: {
        apiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? "",
      },
    },
  },
  web: {
    bundler: "metro",
    favicon: "./assets/favicon.png",
  },
  experiments: {
    typedRoutes: true,
  },
});
