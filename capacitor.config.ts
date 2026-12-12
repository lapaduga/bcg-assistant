import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ru.bcgassistant.app',
  appName: 'БЦЖ Помощник',
  webDir: 'dist',
  backgroundColor: '#f4f8f7',
  ios: {
    contentInset: 'always',
    limitsNavigationsToAppBoundDomains: true,
  },
  android: {
    allowMixedContent: false,
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_notification',
      iconColor: '#176b57',
    },
  },
};

export default config;
