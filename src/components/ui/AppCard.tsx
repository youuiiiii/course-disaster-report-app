import { ReactNode } from "react";
import {
  AccessibilityRole,
  AccessibilityState,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";

import { colors } from "../../theme/colors";
import { radius, shadow, spacing } from "../../theme/layout";

type AppCardProps = {
  children: ReactNode;
  onPress?: () => void;
  variant?: "default" | "muted" | "outlined";
  padding?: "none" | "sm" | "md" | "lg";
  style?: StyleProp<ViewStyle>;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: AccessibilityState;
};

export default function AppCard({
  children,
  onPress,
  variant = "default",
  padding = "md",
  style,
  accessibilityRole = "button",
  accessibilityState,
}: AppCardProps) {
  const cardStyle = [
    styles.base,
    variantStyles[variant],
    paddingStyles[padding],
    variant === "default" && shadow.card,
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole={accessibilityRole}
        accessibilityState={accessibilityState}
        style={({ pressed }) => [cardStyle, pressed && styles.pressed]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={cardStyle}>{children}</View>;
}

const variantStyles: Record<NonNullable<AppCardProps["variant"]>, ViewStyle> = {
  default: {
    backgroundColor: colors.surface,
    borderColor: colors.border,         // Hard border
  },
  muted: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,         // Hard border
  },
  outlined: {
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,   // Strong outline
  },
};

const paddingStyles: Record<NonNullable<AppCardProps["padding"]>, ViewStyle> = {
  none: {
    padding: 0,
  },
  sm: {
    padding: spacing.sm,
  },
  md: {
    padding: spacing.md,
  },
  lg: {
    padding: spacing.lg,
  },
};

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderRadius: radius.md,             
  },
  pressed: {
    opacity: 0.8,
  },
});
