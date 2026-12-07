import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppDialog } from '../components/AppDialog';
import { useFinance } from '../context/FinanceContext';
import {
  radius,
  spacing,
  touchTarget,
  typography,
  useTheme,
} from '../theme';

export function EditProfileScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { colors, components, isDark, setDarkMode } = useTheme();
  const { profile, saveProfile } = useFinance();

  const [username, setUsername] = useState(profile?.username ?? 'Iqbal');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [email, setEmail] = useState(profile?.email ?? '');
  const [pushNotifications, setPushNotifications] = useState(
    profile?.pushNotifications ?? true
  );
  const [darkTheme, setDarkTheme] = useState(
    profile?.darkTheme ?? isDark
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedDialog, setSavedDialog] = useState(false);

  useEffect(() => {
    if (profile) {
      setUsername(profile.username);
      setPhone(profile.phone);
      setEmail(profile.email);
      setPushNotifications(profile.pushNotifications);
      setDarkTheme(profile.darkTheme);
    }
  }, [profile]);

  const initial = (username.trim().charAt(0) || 'I').toUpperCase();

  const handleToggleDark = async (value: boolean) => {
    setDarkTheme(value);
    setDarkMode(value);
    try {
      await saveProfile({
        username: username.trim() || 'Iqbal',
        phone: phone.trim(),
        email: email.trim(),
        pushNotifications,
        darkTheme: value,
      });
    } catch {
      // Tetap pertahankan state UI; error akan tampil jika user menekan Update Profile
    }
  };

  const handleSave = async () => {
    const trimmedName = username.trim();
    if (!trimmedName) {
      setError('Username tidak boleh kosong.');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await saveProfile({
        username: trimmedName,
        phone: phone.trim(),
        email: email.trim(),
        pushNotifications,
        darkTheme,
      });
      setSavedDialog(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan perubahan profil.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.screen, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: Math.max(insets.bottom, spacing.lg) + spacing.xl,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Avatar Header */}
        <View style={styles.avatarSection}>
          <View
            style={[
              styles.avatarCircle,
              {
                backgroundColor: colors.primarySoft,
                borderColor: colors.primary,
              },
            ]}
          >
            <Text style={[styles.avatarInitial, { color: colors.primary }]}>
              {initial}
            </Text>
          </View>
          <Text style={[styles.displayName, { color: colors.textPrimary }]}>
            {username.trim() || 'Pengguna'}
          </Text>
        </View>

        {/* Account Settings */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Account Settings
        </Text>

        <Text style={[styles.label, { color: colors.textPrimary }]}>
          Username
        </Text>
        <TextInput
          value={username}
          onChangeText={setUsername}
          placeholder="Nama kamu"
          placeholderTextColor={colors.textSecondary}
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceAlt,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
        />

        <Text style={[styles.label, { color: colors.textPrimary }]}>Phone</Text>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="+62 812-xxxx-xxxx"
          placeholderTextColor={colors.textSecondary}
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceAlt,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
        />

        <Text style={[styles.label, { color: colors.textPrimary }]}>
          Email Address
        </Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="email@example.com"
          placeholderTextColor={colors.textSecondary}
          style={[
            styles.input,
            {
              backgroundColor: colors.surfaceAlt,
              borderColor: colors.border,
              color: colors.textPrimary,
            },
          ]}
        />

        {/* Toggles */}
        <View
          style={[
            styles.toggleCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.toggleRow}>
            <Text style={[styles.toggleLabel, { color: colors.textPrimary }]}>
              Push Notifications
            </Text>
            <Switch
              value={pushNotifications}
              onValueChange={setPushNotifications}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.onPrimary}
            />
          </View>

          <View
            style={[styles.divider, { backgroundColor: colors.border }]}
          />

          <View style={styles.toggleRow}>
            <Text style={[styles.toggleLabel, { color: colors.textPrimary }]}>
              Turn Dark Theme
            </Text>
            <Switch
              value={darkTheme}
              onValueChange={handleToggleDark}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.onPrimary}
            />
          </View>
        </View>

        {error ? (
          <Text style={[styles.errorText, { color: colors.expense }]}>
            {error}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          disabled={saving}
          onPress={handleSave}
          style={({ pressed }) => [
            styles.saveBtn,
            {
              backgroundColor: components.buttonPrimary.background,
              opacity: saving ? 0.6 : pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.saveBtnText,
              { color: components.buttonPrimary.textColor },
            ]}
          >
            {saving ? 'Menyimpan...' : 'Update Profile'}
          </Text>
        </Pressable>
      </ScrollView>

      <AppDialog
        visible={savedDialog}
        tone="success"
        title="Profil Disimpan"
        message="Perubahan profil dan preferensi tema kamu sudah tersimpan."
        onClose={() => {
          setSavedDialog(false);
          navigation.goBack();
        }}
        actions={[
          {
            label: 'Selesai',
            onPress: () => {
              setSavedDialog(false);
              navigation.goBack();
            },
          },
        ]}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    marginTop: spacing.sm,
  },
  avatarCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  avatarInitial: {
    fontSize: 32,
    fontWeight: '700',
  },
  displayName: {
    ...typography.title,
  },
  sectionTitle: {
    ...typography.sectionTitle,
    marginBottom: spacing.xs,
  },
  label: {
    ...typography.bodyMedium,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: touchTarget.minSize,
    ...typography.body,
  },
  toggleCard: {
    marginTop: spacing.xl,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 54,
  },
  toggleLabel: {
    ...typography.bodyMedium,
  },
  divider: {
    height: 1,
  },
  errorText: {
    ...typography.caption,
    marginTop: spacing.md,
    fontWeight: '600',
  },
  saveBtn: {
    marginTop: spacing.xl,
    borderRadius: radius.full,
    minHeight: touchTarget.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    ...typography.bodyMedium,
  },
});
