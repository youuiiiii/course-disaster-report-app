import { Ionicons } from "@expo/vector-icons";
import { type Href, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

import { useI18n } from "../../i18n";
import { colors } from "../../theme/colors";
import { spacing } from "../../theme/layout";

const HOME_ROUTE = "/(tabs)" as Href;

/** A shared link opens a screen without anything to go back to. */
export const useGoBack = () => {
  const router = useRouter();

  return () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(HOME_ROUTE);
    }
  };
};

export default function BackButton({
  color = colors.primary,
}: {
  color?: string;
}) {
  const goBack = useGoBack();
  const { t } = useI18n();

  return (
    <Pressable
      onPress={goBack}
      accessibilityRole="button"
      hitSlop={8}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Ionicons name="chevron-back" size={22} color={color} />
      <Text style={[styles.text, { color }]}>{t("common.back")}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing.xs,
  },
  pressed: {
    opacity: 0.7,
  },
  text: {
    fontSize: 14,
    fontWeight: "800",
  },
});
