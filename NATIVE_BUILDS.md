# Native-сборки iOS и Android

Конфигурация Capacitor находится в `capacitor.config.ts`. Команды выполняются из корня проекта после `npm install`.

## Общая синхронизация

```bash
npm run build
npx cap sync
```

`webDir` указывает на `dist`, поэтому перед синхронизацией обязательно выполняется production-сборка Web/PWA.

## Android

Требуются Android Studio, Android SDK и поддерживаемая версия JDK.

```bash
# Однократно, если каталог android ещё не создан
npx cap add android

npm run build
npx cap sync android
npx cap open android
```

Откроется Android Studio: выберите устройство/эмулятор и нажмите **Run**. Debug APK из командной строки:

```bash
cd android
./gradlew assembleDebug
```

APK создаётся в `android/app/build/outputs/apk/debug/app-debug.apk`. В Windows CMD можно использовать `gradlew.bat assembleDebug`.

Для возврата в корень:

```bash
cd ..
```

## iOS

Требуются macOS, Xcode и CocoaPods. Сборку iOS нельзя выполнить в Windows.

```bash
# Однократно, если каталог ios ещё не создан
npx cap add ios

npm run build
npx cap sync ios
npx cap open ios
```

В Xcode выберите команду разработки (Signing & Capabilities), симулятор или подключённый iPhone и нажмите **Run**.

Archive для распространения: в Xcode **Product → Archive**, затем через Organizer выберите способ подписи и публикации.

## Напоминания

Используется `@capacitor/local-notifications`. После изменения дат приложение отменяет старые pending-уведомления и создаёт новые: за 1 день в 18:00 и в день события в 09:00 по локальному времени устройства. На Android 13+ пользователю нужно разрешить уведомления. Точное поведение в фоне зависит от настроек энергосбережения ОС.

Проверка на реальных iOS/Android-устройствах в текущей Windows-среде не выполнялась.
