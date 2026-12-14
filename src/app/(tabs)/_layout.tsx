import { Tabs } from 'expo-router';
import { CalendarDays, Heart, House, Search, Shuffle } from 'lucide-react-native';

import { COLORS, FONTS } from '@/data/constants';
import { t } from '@/lib/i18n';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.brand,
        tabBarInactiveTintColor: COLORS.grey,
        tabBarLabelStyle: { fontFamily: FONTS.bodyMedium, fontSize: 11 },
        tabBarStyle: { backgroundColor: COLORS.white, borderTopColor: COLORS.line },
        sceneStyle: { backgroundColor: COLORS.cream },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('Home'), tabBarIcon: ({ color }) => <House size={22} color={color} /> }} />
      <Tabs.Screen name="find" options={{ title: t('Find'), tabBarIcon: ({ color }) => <Search size={22} color={color} /> }} />
      <Tabs.Screen name="week" options={{ title: t('Week'), tabBarIcon: ({ color }) => <CalendarDays size={22} color={color} /> }} />
      <Tabs.Screen name="pick" options={{ title: t('Pick'), tabBarIcon: ({ color }) => <Shuffle size={22} color={color} /> }} />
      <Tabs.Screen name="saved" options={{ title: t('Saved'), tabBarIcon: ({ color }) => <Heart size={22} color={color} /> }} />
    </Tabs>
  );
}
