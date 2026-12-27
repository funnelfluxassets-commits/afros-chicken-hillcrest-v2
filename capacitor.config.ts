import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'za.co.afroschicken.driver',
  appName: "Afro's Driver",
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_delivery',
      iconColor: '#FFD100',
      sound: 'order_alert.wav',
    },
  },
};

export default config;
