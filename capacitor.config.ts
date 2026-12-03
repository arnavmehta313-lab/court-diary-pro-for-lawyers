import type { CapacitorConfig } from '@capacitor/cli';

// Android app: the same web app, packaged with Capacitor.
// The app is served from https://localhost inside the phone, which Firebase Auth trusts by default.
const config: CapacitorConfig = {
  appId: 'in.punitmehta.courtdiarypro',
  appName: 'Court Diary Pro',
  webDir: 'dist',
  android: {
    backgroundColor: '#141310',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
