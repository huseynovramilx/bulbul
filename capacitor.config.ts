import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "az.bulbul.app",
  appName: "Bülbül",
  webDir: "out",
  android: {
    backgroundColor: "#FAF7F2",
    allowMixedContent: false,
  },
  plugins: {
    SystemBars: {
      insetsHandling: "css",
      initialViewportFitValueHint: "cover",
      style: "LIGHT",
    },
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: "#FAF7F2",
      androidScaleType: "CENTER_INSIDE",
      showSpinner: false,
    },
    LocalNotifications: {
      smallIcon: "ic_stat_bulbul",
      iconColor: "#0B6E8C",
    },
  },
};

export default config;
