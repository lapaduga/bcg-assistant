import { Capacitor } from '@capacitor/core';

export const notificationAvailabilityText = Capacitor.isNativePlatform()
  ? 'Напоминания запланированы на 09:00 в день события.'
  : 'В браузере системные уведомления могут сработать, только когда приложение открыто. Предстоящие события всегда показаны внутри приложения.';
