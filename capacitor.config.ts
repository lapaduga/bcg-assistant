import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ru.bcgassistant.app',
  appName: 'Календарь БЦЖ-терапии пациента',
  webDir: 'dist',
  backgroundColor: '#f4f8fb',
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
      iconColor: '#145f8c',
    },
  },
};

export default config;
