import '../../global.css';
import { reloadAppAsync } from 'expo';
import { type ErrorBoundaryProps, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { type SQLiteDatabase, SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { HeroUINativeProvider } from 'heroui-native';
import { Suspense, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { normalizeHabitIcons } from '@/entities/habit';
import { loadTheme } from '@/features/theme';
import { DB_NAME, migrate } from '@/shared/db';
import { ActionButton, BrandSplash, DialogHost, Text, ToastHost, UndoBar, useColor } from '@/shared/ui';

// SQLiteProvider는 onInit이 바뀌면 DB를 닫고 다시 연다. Root는 화면 모드가 바뀔 때마다 다시 그려지므로 모듈 밖에 둔다
// (안에 두면 다크 모드 전환 때 DB가 다시 열리며 'Access to closed resource'가 나고 앱 상태가 초기화된다)
const initDb = async (db: SQLiteDatabase) => {
  await migrate(db);
  // 옛 습관 아이콘 값(옛 키·Gravity)을 Phosphor로 옮긴다. 이미 옮겼으면 바로 끝난다
  await normalizeHabitIcons(db);
  await loadTheme(db);
  // 웹은 브라우저 저장소가 데이터의 유일한 사본이라, 공간이 부족해도 지우지 말라고 요청한다(거절돼도 앱은 그대로 쓴다)
  if (process.env.EXPO_OS === 'web') navigator.storage?.persist?.().catch(() => {});
};

if (process.env.EXPO_OS === 'web') {
  // dotLottie는 기본으로 CDN에서 wasm을 받는다. 오프라인에서도 그림이 나오게 앱에 든 파일을 쓴다.
  // dotlottie-web 버전은 dotlottie-react가 쓰는 버전과 같아야 한다
  /* eslint-disable @typescript-eslint/no-require-imports -- 네이티브 번들에 넣지 않으려고 웹에서만 불러온다 */
  const wasm = require('@lottiefiles/dotlottie-web/dist/dotlottie-player.wasm');
  require('@lottiefiles/dotlottie-react').setWasmUrl(wasm.uri ?? wasm);
  /* eslint-enable @typescript-eslint/no-require-imports */
}

// DB 마이그레이션이 끝날 때까지 시스템 스플래시(크림 바탕 + 마크)를 둔다
SplashScreen.preventAutoHideAsync();

/** DB를 열지 못했거나 화면을 그리다 난 오류. 빈 화면 대신 원인과 다시 시도를 보여 준다 */
export function ErrorBoundary({ error }: ErrorBoundaryProps) {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);
  return (
    <View className="flex-1 justify-center gap-3 bg-background px-8">
      <Text className="text-center text-[20px] leading-7 font-bold" accessibilityRole="header">
        앱을 열지 못했어요
      </Text>
      <Text className="text-center text-[15px] leading-[22px] text-muted">
        {process.env.EXPO_OS === 'web'
          ? '다른 탭이나 창에 checkberry가 열려 있으면 닫고 다시 시도해 주세요. 저장된 데이터는 그대로예요.'
          : '다시 시도해 주세요. 저장된 데이터는 그대로예요.'}
      </Text>
      <Text className="text-center text-[13px] leading-[18px] text-muted">{error.message}</Text>
      <ActionButton label="다시 시도" tone="plain" onPress={() => reloadAppAsync()} />
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* Expo Router는 웹에서 안전 영역을 늘 0으로 준다. 직접 감싸야 홈 화면 앱에서 탭 바·버튼이 홈 막대와 겹치지 않는다 */}
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <HeroUINativeProvider>
          <Root />
        </HeroUINativeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** DB가 준비되면 시스템 스플래시를 내리고 꾸밈 배경 스플래시를 잠깐 보여 준다 */
function Splash() {
  const [show, setShow] = useState(true);
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);
  return show && <BrandSplash onFinish={() => setShow(false)} />;
}

function Root() {
  const c = useColor();
  useEffect(() => {
    // 홈 화면 앱의 상태 바 색은 기기가 아니라 설정의 화면 모드를 따라야 한다
    if (process.env.EXPO_OS === 'web') document.querySelector('meta[name="theme-color"]')?.setAttribute('content', c.bg);
  }, [c.bg]);
  return (
    <KeyboardProvider>
      <Suspense
        fallback={
          <View className="flex-1 justify-center bg-background">
            <ActivityIndicator />
          </View>
        }
      >
        <SQLiteProvider databaseName={DB_NAME} options={{ enableChangeListener: true }} onInit={initDb} useSuspense>
          <StatusBar style="auto" />
          <Stack
            screenOptions={{
              contentStyle: { backgroundColor: c.bg },
              headerStyle: { backgroundColor: c.bg },
              headerTitleStyle: { color: c.text, fontWeight: '600', fontSize: 17 },
              headerTintColor: c.accent,
              headerShadowVisible: false,
              headerBackTitle: '뒤로',
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="welcome" options={{ headerShown: false }} />
            {/* 시트는 시스템 헤더 대신 화면 안의 SheetHeader(손잡이 + 취소·저장 알약)를 쓴다 */}
            <Stack.Screen
              name="event"
              options={{ presentation: 'modal', headerShown: false, contentStyle: { backgroundColor: c.sheet } }}
            />
            <Stack.Screen
              name="habits/new"
              options={{ presentation: 'modal', headerShown: false, contentStyle: { backgroundColor: c.sheet } }}
            />
            <Stack.Screen
              name="habits/[id]/edit"
              options={{ presentation: 'modal', headerShown: false, contentStyle: { backgroundColor: c.sheet } }}
            />
            <Stack.Screen name="settings/index" options={{ title: '설정', headerShown: false }} />
          </Stack>
          <UndoBar />
          <ToastHost />
          <DialogHost />
          <Splash />
        </SQLiteProvider>
      </Suspense>
    </KeyboardProvider>
  );
}
