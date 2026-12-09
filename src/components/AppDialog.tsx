import React from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  iconSizes,
  radius,
  spacing,
  touchTarget,
  typography,
  useTheme,
} from '../theme';

export type DialogTone = 'info' | 'success' | 'warning' | 'danger';

export interface DialogAction {
  label: string;
  variant?: 'primary' | 'secondary' | 'danger';
  onPress: () => void;
}

interface AppDialogProps {
  visible: boolean;
  tone?: DialogTone;
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  actions: DialogAction[];
  onClose: () => void;
}

const TONE_DEFAULT_ICONS: Record<DialogTone, keyof typeof Ionicons.glyphMap> = {
  info: 'information-circle-outline',
  success: 'checkmark-circle-outline',
  warning: 'warning-outline',
  danger: 'trash-outline',
};

export function AppDialog({
  visible,
  tone = 'info',
  icon,
  title,
  message,
  actions,
  onClose,
}: AppDialogProps) {
  const { colors, components, isDark } = useTheme();

  const toneColor =
    tone === 'danger'
      ? colors.expense
      : tone === 'warning'
        ? colors.warning
        : tone === 'success'
          ? colors.income
          : colors.primary;

  const badgeBg =
    tone === 'danger' || tone === 'warning' ? colors.surfaceAlt : colors.primarySoft;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
            Platform.select({
              ios: {
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 12 },
                shadowOpacity: isDark ? 0.5 : 0.18,
                shadowRadius: 24,
              },
              android: {
                elevation: 16,
              },
            }),
          ]}
        >
          <View style={[styles.iconBadge, { backgroundColor: badgeBg }]}>
            <Ionicons
              name={icon ?? TONE_DEFAULT_ICONS[tone]}
              size={iconSizes.lg}
              color={toneColor}
            />
          </View>

          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {title}
          </Text>
          <Text style={[styles.message, { color: colors.textSecondary }]}>
            {message}
          </Text>

          <View
            style={[
              styles.actionsRow,
              actions.length > 2 && styles.actionsWrap,
            ]}
          >
            {actions.map((action, idx) => {
              const isDanger = action.variant === 'danger';
              const isSecondary = action.variant === 'secondary';
              const bg = isDanger
                ? colors.expense
                : isSecondary
                  ? colors.surface
                  : components.buttonPrimary.background;
              const textColor = isDanger
                ? '#FFFFFF'
                : isSecondary
                  ? colors.textPrimary
                  : components.buttonPrimary.textColor;

              return (
                <Pressable
                  key={`${action.label}-${idx}`}
                  accessibilityRole="button"
                  onPress={action.onPress}
                  style={({ pressed }) => [
                    styles.actionBtn,
                    {
                      backgroundColor: bg,
                      borderColor: isSecondary ? colors.border : bg,
                      borderWidth: 1,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.actionText, { color: textColor }]}>
                    {action.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 24,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
  },
  iconBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.sectionTitle,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  message: {
    ...typography.body,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
  },
  actionsWrap: {
    flexWrap: 'wrap',
  },
  actionBtn: {
    flex: 1,
    minHeight: touchTarget.minSize,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  actionText: {
    ...typography.bodyMedium,
  },
});
