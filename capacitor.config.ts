import type { CapacitorConfig } from "@capacitor/cli";

/**
 * The Android app opens the live website inside the app. The website uses a server (forms, admin, caching),
 * so it cannot be copied into the app as plain files. That is also why every website update reaches the app
 * immediately, with no new APK needed. `android-www/` is only the "no internet" screen.
 */
const url = (process.env.CAP_SERVER_URL ?? "https://rhs-pk.vercel.app").replace(/\/+$/, "");

const config: CapacitorConfig = {
  appId: "pk.rhs.app",
  appName: "Rising Hope Society",
  webDir: "android-www",
  server: {
    url,
    cleartext: false,
    // The app may only browse our own site (and WhatsApp links, which open outside the app).
    allowNavigation: [new URL(url).host],
    errorPath: "offline.html",
  },
  android: { allowMixedContent: false },
};

export default config;
