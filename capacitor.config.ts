import type { CapacitorConfig } from "@capacitor/cli";

// Native Hülle um dieselbe Web-Ausgabe (Android + iOS).
// Gebaut wird aus dist/ (npm run build:web). Die Hülle ist nur die Verpackung:
// Was Kineo kann, bleibt im Code – die Weiche IS_WEB/IS_FIRMA läuft unverändert.
const config: CapacitorConfig = {
  appId: "org.kineo.app",
  appName: "Kineo",
  webDir: "dist",
  // Die Web-Ausgabe läuft im lokalen Scheme – kein fremder Origin, keine Server-Abhängigkeit.
  server: {
    androidScheme: "https",
    allowNavigation: [],
  },
  android: {
    allowMixedContent: false,
    // Die Sprach-Engine (public/voice) rechnet mit WebAssembly; die WebView muss es erlauben.
    webContentsDebuggingEnabled: false,
  },
  ios: {
    contentInset: "automatic",
    limitsNavigationsToAppBoundDomains: false,
  },
  plugins: {
    LocalNotifications: {
      smallIcon: "ic_stat_icon",
      iconColor: "#c2410c",
    },
  },
};

export default config;
