import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { FloatingBubbleTabBar } from '../components/FloatingBubbleTabBar';
import { AccountsScreen } from '../screens/AccountsScreen';
import { HomeScreen } from '../screens/HomeScreen';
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

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingBubbleTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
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
      <Tab.Screen name="Accounts" component={AccountsScreen} />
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
