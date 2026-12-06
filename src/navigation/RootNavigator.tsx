import React from 'react';
import { Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlaceholderScreen } from '../screens/PlaceholderScreen';
import { useTheme } from '../theme';

export type MainTabParamList = {
  Home: undefined;
  Transactions: undefined;
  Budgets: undefined;
  Analytics: undefined;
  Accounts: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  EditProfile: undefined;
};

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const TAB_ICONS_OUTLINE: Record<
  keyof MainTabParamList,
  keyof typeof Ionicons.glyphMap
> = {
  Home: 'home-outline',
  Transactions: 'swap-horizontal-outline',
  Budgets: 'pie-chart-outline',
  Analytics: 'bar-chart-outline',
  Accounts: 'wallet-outline',
};

const TAB_ICONS_FILLED: Record<
  keyof MainTabParamList,
  keyof typeof Ionicons.glyphMap
> = {
  Home: 'home',
  Transactions: 'swap-horizontal',
  Budgets: 'pie-chart',
  Analytics: 'bar-chart',
  Accounts: 'wallet',
};

function MainTabs() {
  const { components, isDark } = useTheme();
  const { tabBar } = components;
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: tabBar.activeTint,
        tabBarInactiveTintColor: tabBar.inactiveTint,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginBottom: 4,
        },
        tabBarItemStyle: {
          paddingVertical: 4,
        },
        tabBarStyle: {
          position: 'absolute',
          left: tabBar.horizontalInset,
          right: tabBar.horizontalInset,
          bottom: Math.max(insets.bottom, 8) + tabBar.bottomOffset,
          height: tabBar.height,
          borderRadius: tabBar.borderRadius,
          backgroundColor: tabBar.background,
          borderWidth: 1,
          borderTopWidth: 1,
          borderColor: tabBar.borderColor,
          paddingHorizontal: 8,
          ...Platform.select({
            ios: {
              shadowColor: tabBar.shadowColor,
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: isDark ? 0.35 : 0.1,
              shadowRadius: 16,
            },
            android: {
              elevation: 8,
            },
          }),
        },
        tabBarIcon: ({ color, size, focused }) => (
          <Ionicons
            name={
              focused
                ? TAB_ICONS_FILLED[route.name]
                : TAB_ICONS_OUTLINE[route.name]
            }
            size={size - 2}
            color={color}
          />
        ),
      })}
    >
      <Tab.Screen name="Home">
        {() => (
          <PlaceholderScreen
            title="Home"
            subtitle="Ringkasan saldo, riwayat transaksi terbaru, dan ringkasan budget."
          />
        )}
      </Tab.Screen>
      <Tab.Screen name="Transactions">
        {() => (
          <PlaceholderScreen
            title="Transactions"
            subtitle="Daftar seluruh transaksi dengan pencarian dan filter."
          />
        )}
      </Tab.Screen>
      <Tab.Screen name="Budgets">
        {() => (
          <PlaceholderScreen
            title="Budgets"
            subtitle="Pantau batas anggaran per kategori (Still Safe, Near Limit, Over Budget)."
          />
        )}
      </Tab.Screen>
      <Tab.Screen name="Analytics">
        {() => (
          <PlaceholderScreen
            title="Analytics"
            subtitle="Grafik pemasukan dan pengeluaran harian, mingguan, bulanan, tahunan."
          />
        )}
      </Tab.Screen>
      <Tab.Screen name="Accounts">
        {() => (
          <PlaceholderScreen
            title="Accounts"
            subtitle="Kelola dompet, rekening bank, dan transfer antar akun."
          />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { colors } = useTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.textPrimary,
      }}
    >
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen
        name="EditProfile"
        options={{ headerShown: true, title: 'Edit My Profile' }}
      >
        {() => (
          <PlaceholderScreen
            title="Edit My Profile"
            subtitle="Pengaturan akun lokal, notifikasi, dan tema gelap."
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}
