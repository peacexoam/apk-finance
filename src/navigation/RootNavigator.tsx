import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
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

const TAB_ICONS: Record<keyof MainTabParamList, keyof typeof Ionicons.glyphMap> = {
  Home: 'home-outline',
  Transactions: 'swap-horizontal-outline',
  Budgets: 'pie-chart-outline',
  Analytics: 'bar-chart-outline',
  Accounts: 'wallet-outline',
};

function MainTabs() {
  const { components } = useTheme();
  const { tabBar } = components;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: tabBar.activeTint,
        tabBarInactiveTintColor: tabBar.inactiveTint,
        tabBarStyle: {
          backgroundColor: tabBar.background,
          borderTopColor: tabBar.borderTop,
          height: tabBar.height,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarIcon: ({ color, size }) => (
          <Ionicons name={TAB_ICONS[route.name]} size={size} color={color} />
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
