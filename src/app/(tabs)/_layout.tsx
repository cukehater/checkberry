import { type Href, Link, Redirect } from 'expo-router';
import { type BottomTabBarProps, Tabs } from 'expo-router/js-tabs';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { getSetting } from '@/shared/db';
import { cn, useToday } from '@/shared/lib';
import {
  BrandMark,
  chromeHidden,
  Glass,
  Icon,
  IconButton,
  type IconName,
  showChrome,
  TAB_BAR_HEIGHT,
  Text,
  useColor,
  usePressScale,
  useStatusBarHeight,
  useTabBarBottom,
  useTabHeaderHeight,
} from '@/shared/ui';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: '오늘', icon: 'today' },
  { name: 'tasks', title: '할 일', icon: 'tasks' },
  { name: 'habits', title: '습관', icon: 'habits' },
  { name: 'calendar', title: '캘린더', icon: 'calendar' },
];

// 탭 바 윗변에서 이만큼 위부터 지나가는 내용이 바닥색으로 흐려진다(iOS 26의 스크롤 가장자리 효과)
const FADE = 20;
// 탭 바 안쪽 여백(p-1)
const BAR_PAD = 4;
// 고른 탭 알약이 미끄러지는 움직임. 살짝 넘쳤다가 붙는다
const GLIDE = { damping: 22, stiffness: 260, reduceMotion: ReduceMotion.System };

/** 가장자리 효과. 안쪽으로 갈수록 옅어지는 바닥색 + (웹) 흐림 */
function EdgeFade({ to }: { to: 'top' | 'bottom' }) {
  const c = useColor();
  const mask = `linear-gradient(to ${to}, #000 50%, transparent)`;
  const web = process.env.EXPO_OS === 'web' && {
    backdropFilter: 'blur(4px)',
    WebkitBackdropFilter: 'blur(4px)',
    maskImage: mask,
    WebkitMaskImage: mask,
  };
  return (
    <View
      pointerEvents="none"
      className="absolute inset-0"
      style={{ backgroundImage: `linear-gradient(to ${to}, ${c.bg}CC, ${c.bg}66 60%, ${c.bg}00)`, ...web }}
    />
  );
}

/**
 * 탭 화면 헤더. 띠 없이 앱 표식(오늘 탭)과 추가·설정 버튼이 저마다 유리 알약에 담겨 콘텐츠 위에 떠 있다.
 * 목록을 내리면 위로, 올리면 아래로 스크롤한 만큼 움직인다(탭 바와 반대 방향). 캘린더는 제목과 달력이 고정이라 헤더도 그대로 둔다
 */
function TabHeader({ route }: { route: string }) {
  const c = useColor();
  const today = useToday();
  const height = useTabHeaderHeight();
  const statusBar = useStatusBarHeight();
  const fixed = route === 'calendar';
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: fixed ? 0 : -chromeHidden.get() * height }] }));
  // 탭마다 추가 대상이 다르다. 습관 탭은 새 습관, 나머지는 할 일(오늘·캘린더는 오늘 날짜로)
  const addHref: Href = route === 'habits' ? '/habits/new' : route === 'tasks' ? '/event' : { pathname: '/event', params: { date: today } };
  return (
    <View pointerEvents="box-none" style={{ height }}>
      <Animated.View pointerEvents="box-none" className="absolute top-0 right-0 left-0" style={[{ height }, slide]}>
        <EdgeFade to="bottom" />
        <View pointerEvents="box-none" className="h-11 flex-row items-center justify-end px-4" style={{ marginTop: statusBar }}>
          {/* 제목은 각 화면 본문의 큰 제목(LargeTitle)이 맡는다. 오늘 탭 왼쪽 위에는 앱 표식과 이름을 둔다 */}
          {route === 'index' && (
            <Glass className="mr-auto h-11 flex-row items-center gap-1.5 pr-4 pl-2" accessible accessibilityLabel="checkberry">
              <BrandMark size={28} />
              <Text className="text-[17px] font-bold tracking-[-0.3px]">checkberry</Text>
            </Glass>
          )}
          <Glass className="flex-row px-0.5">
            <Link href={addHref} asChild>
              <IconButton name="plus" tone="plainAccent" size={20} accessibilityLabel={route === 'habits' ? '습관 추가' : '할 일 추가'} />
            </Link>
            <Link href="/settings" asChild>
              <IconButton name="settings" tone="plain" size={20} accessibilityLabel="설정" />
            </Link>
          </Glass>
        </View>
      </Animated.View>
      {/* 헤더가 빠져도 남는 상태 바 자리. 빠지는 버튼과 지나가는 내용이 시계와 겹쳐 보이지 않게 덮는다 */}
      <View
        pointerEvents="none"
        className="absolute top-0 right-0 left-0"
        style={{ height: statusBar, backgroundImage: `linear-gradient(to bottom, ${c.bg} 70%, ${c.bg}00)` }}
      />
    </View>
  );
}

function TabItem({
  tab,
  focused,
  onPress,
  onLongPress,
}: {
  tab: (typeof TABS)[number];
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const c = useColor();
  const press = usePressScale();
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      className="flex-1"
      accessibilityRole="tab"
      aria-selected={focused}
      accessibilityLabel={tab.title}
    >
      <Animated.View className="flex-1 items-center justify-center gap-[3px]" style={press.style}>
        <Icon name={tab.icon} size={20} tint={focused ? c.accentInk : c.text} filled={focused} />
        <Text
          className={cn('text-[12px] leading-[14px]', focused ? 'font-semibold text-accent-soft-foreground' : 'font-medium')}
          maxFontSizeMultiplier={1.2}
        >
          {tab.title}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

// 떠 있는 유리 탭 바(좌우 16, 높이 62, 안쪽 4). 고른 탭 뒤로 옅은 알약이 미끄러져 가고, 아이콘은 채워지고 글자와 함께 베리가 된다.
// 목록을 내리면 화면 아래로, 올리면 위로 스크롤한 만큼 움직이고 탭을 옮기면 돌아온다(useChromeScroll).
// 화면 위에 겹쳐 뜨므로 탭 화면의 스크롤 콘텐츠는 useTabBarInset()만큼 아래를 비운다
function PillTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const bottom = useTabBarBottom();
  const height = bottom + TAB_BAR_HEIGHT + FADE;
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: chromeHidden.get() * height }] }));
  const [width, setWidth] = useState(0);
  const cell = (width - BAR_PAD * 2) / TABS.length;
  const pos = useSharedValue(state.index);
  useEffect(() => {
    showChrome();
    pos.set(withSpring(state.index, GLIDE));
  }, [state.index, pos]);
  const bubble = useAnimatedStyle(() => ({ width: cell, transform: [{ translateX: BAR_PAD + pos.get() * cell }] }));
  return (
    <Animated.View pointerEvents="box-none" className="absolute right-0 bottom-0 left-0" style={[{ height }, slide]}>
      <EdgeFade to="top" />
      <Glass
        className="absolute right-4 left-4 flex-row p-1"
        style={{ bottom, height: TAB_BAR_HEIGHT }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessibilityRole="tablist"
      >
        {width > 0 && <Animated.View className="absolute top-1 bottom-1 left-0 rounded-full bg-foreground/8" style={bubble} />}
        {state.routes.map((route, i) => {
          const tab = TABS.find((t) => t.name === route.name);
          if (!tab) return null;
          const focused = state.index === i;
          return (
            <TabItem
              key={route.key}
              tab={tab}
              focused={focused}
              onPress={() => {
                const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !e.defaultPrevented) navigateToTab(route.key);
              }}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
            />
          );
        })}
      </Glass>
    </Animated.View>
  );
}

export default function TabsLayout() {
  const db = useSQLiteContext();
  const c = useColor();
  const [onboarded, setOnboarded] = useState<boolean | null>(null);
  useEffect(() => {
    getSetting(db, 'onboarded').then((v) => setOnboarded(v === '1'));
  }, [db]);

  if (onboarded === null) return null;
  if (!onboarded) return <Redirect href="/welcome" />;

  return (
    <Tabs
      tabBar={(props) => <PillTabBar {...props} />}
      screenOptions={{
        // 탭을 옮길 때 방향에 맞춰 살짝 밀리며 바뀐다
        animation: 'shift',
        // 헤더는 콘텐츠 위에 뜬다. 탭 화면은 useTabHeaderHeight()만큼 위를 비운다
        headerTransparent: true,
        header: ({ route }) => <TabHeader route={route.name} />,
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title }} />
      ))}
    </Tabs>
  );
}
