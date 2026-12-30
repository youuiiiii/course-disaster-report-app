import { StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from "react-native";

import { colors } from "../../theme/colors";
import { radius } from "../../theme/layout";

export type StatusBadgeVariant =
  | "danger"
  | "success"
  | "warning"
  | "info"
  | "neutral";

type StatusBadgeSize = "sm" | "md";

type StatusBadgeProps = {
  label: string;
  variant?: StatusBadgeVariant;
  size?: StatusBadgeSize;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
};

export default function StatusBadge({
  label,
  variant = "neutral",
  size = "md",
  style,
  textStyle,
}: StatusBadgeProps) {
  return (
    <View
      style={[
        styles.base,
        sizeStyles[size].container,
        variantStyles[variant].container,
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          sizeStyles[size].text,
          variantStyles[variant].text,
          textStyle,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const variantStyles: Record<
  StatusBadgeVariant,
  {
    container: ViewStyle;
    text: TextStyle;
  }
> = {
  danger: {
    container: {
      backgroundColor: colors.dangerSoft,
    },
    text: {
      color: colors.dangerDark,
    },
  },
  success: {
    container: {
      backgroundColor: colors.successSoft,
    },
    text: {
      color: colors.successDark,
    },
  },
  warning: {
    container: {
      backgroundColor: colors.warningSoft,
    },
    text: {
      color: colors.warningDark,
    },
  },
  info: {
    container: {
      backgroundColor: colors.infoSoft,
    },
    text: {
      color: colors.infoDark,
    },
  },
  neutral: {
    container: {
      backgroundColor: colors.surfaceContainer,
    },
    text: {
      color: colors.textMuted,
    },
  },
};

const sizeStyles: Record<
  StatusBadgeSize,
  {
    container: ViewStyle;
    text: TextStyle;
  }
> = {
  sm: {
    container: {
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    text: {
      fontSize: 10,
    },
  },
  md: {
    container: {
      paddingHorizontal: 10,
      paddingVertical: 5,
    },
    text: {
      fontSize: 11,
    },
  },
};

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.full,
    alignSelf: "flex-start",
    maxWidth: "100%",
  },
  text: {
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
});
