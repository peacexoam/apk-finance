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
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppDialog } from '../components/AppDialog';
import { useFinance } from '../context/FinanceContext';
import {
  iconSizes,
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
  const { profile, saveProfile, getExportCsv, getBackupJson, restoreFromJson } =
    useFinance();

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
  const [dataDialog, setDataDialog] = useState<{
    tone: 'info' | 'success' | 'warning' | 'danger';
    title: string;
    message: string;
  } | null>(null);
  const [pendingRestoreJson, setPendingRestoreJson] = useState<string | null>(
    null
  );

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

  const handleShareGeneratedFile = async (
    filename: string,
    content: string,
    mimeType: string
  ) => {
    const file = new File(Paths.cache, filename);
    file.write(content);
    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      setDataDialog({
        tone: 'info',
        title: 'File Tersimpan',
        message: `File berhasil dibuat di cache perangkat (${filename}), namun fitur Share tidak tersedia di perangkat ini.`,
      });
      return;
    }
    await Sharing.shareAsync(file.uri, { mimeType });
  };

  const handleExportCsv = async () => {
    try {
      const csv = await getExportCsv();
      const dateStr = new Date().toISOString().slice(0, 10);
      await handleShareGeneratedFile(
        `dompetku-transaksi-${dateStr}.csv`,
        csv,
        'text/csv'
      );
    } catch (err) {
      setDataDialog({
        tone: 'danger',
        title: 'Export Gagal',
        message:
          err instanceof Error ? err.message : 'Gagal mengekspor data CSV.',
      });
    }
  };

  const handleBackupJson = async () => {
    try {
      const json = await getBackupJson();
      const dateStr = new Date().toISOString().slice(0, 10);
      await handleShareGeneratedFile(
        `dompetku-backup-${dateStr}.json`,
        json,
        'application/json'
      );
    } catch (err) {
      setDataDialog({
        tone: 'danger',
        title: 'Backup Gagal',
        message:
          err instanceof Error ? err.message : 'Gagal membuat file backup JSON.',
      });
    }
  };

  const handlePickRestoreFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (result.canceled || result.assets.length === 0) {
        return;
      }
      const pickedFile = new File(result.assets[0].uri);
      const rawContent = await pickedFile.text();
      setPendingRestoreJson(rawContent);
    } catch (err) {
      setDataDialog({
        tone: 'danger',
        title: 'Gagal Membaca File',
        message:
          err instanceof Error
            ? err.message
            : 'Tidak dapat membaca file backup JSON.',
      });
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

        {/* Backup & Export Data */}
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.textPrimary, marginTop: spacing.xl },
          ]}
        >
          Backup & Export Data
        </Text>

        <View style={styles.dataActionsStack}>
          <Pressable
            accessibilityRole="button"
            onPress={handleExportCsv}
            style={({ pressed }) => [
              styles.dataBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons
              name="document-text-outline"
              size={iconSizes.md}
              color={colors.primary}
            />
            <Text style={[styles.dataBtnText, { color: colors.textPrimary }]}>
              Export Transaksi ke CSV (Excel)
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={handleBackupJson}
            style={({ pressed }) => [
              styles.dataBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons
              name="cloud-download-outline"
              size={iconSizes.md}
              color={colors.primary}
            />
            <Text style={[styles.dataBtnText, { color: colors.textPrimary }]}>
              Backup Seluruh Data (JSON)
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={handlePickRestoreFile}
            style={({ pressed }) => [
              styles.dataBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons
              name="refresh-outline"
              size={iconSizes.md}
              color={colors.warning}
            />
            <Text style={[styles.dataBtnText, { color: colors.textPrimary }]}>
              Restore dari File Backup (JSON)
            </Text>
          </Pressable>
        </View>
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

      <AppDialog
        visible={pendingRestoreJson !== null}
        tone="warning"
        title="Restore Data Backup?"
        message="Data akun, kategori, dan transaksi saat ini akan diganti dengan isi file backup JSON."
        onClose={() => setPendingRestoreJson(null)}
        actions={[
          {
            label: 'Batal',
            variant: 'secondary',
            onPress: () => setPendingRestoreJson(null),
          },
          {
            label: 'Ya, Restore',
            variant: 'primary',
            onPress: () => {
              const raw = pendingRestoreJson;
              setPendingRestoreJson(null);
              if (!raw) {
                return;
              }
              restoreFromJson(raw)
                .then(() =>
                  setDataDialog({
                    tone: 'success',
                    title: 'Restore Berhasil',
                    message: 'Seluruh data keuangan berhasil dipulihkan.',
                  })
                )
                .catch((err) =>
                  setDataDialog({
                    tone: 'danger',
                    title: 'Restore Gagal',
                    message:
                      err instanceof Error
                        ? err.message
                        : 'Format backup tidak valid.',
                  })
                );
            },
          },
        ]}
      />

      <AppDialog
        visible={dataDialog !== null}
        tone={dataDialog?.tone ?? 'info'}
        title={dataDialog?.title ?? ''}
        message={dataDialog?.message ?? ''}
        onClose={() => setDataDialog(null)}
        actions={[{ label: 'Mengerti', onPress: () => setDataDialog(null) }]}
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
  dataActionsStack: {
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  dataBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: touchTarget.minSize,
  },
  dataBtnText: {
    ...typography.bodyMedium,
  },
});
