import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";

import AppCard from "../../components/ui/AppCard";
import AppScreen from "../../components/ui/AppScreen";
import BackButton from "../../components/ui/BackButton";
import SectionHeader from "../../components/ui/SectionHeader";
import { useI18n } from "../../i18n";
import { colors } from "../../theme/colors";
import { radius, spacing } from "../../theme/layout";

const TOPICS = [
  { id: "reporting", iconName: "shield-checkmark-outline" },
  { id: "reading", iconName: "information-circle-outline" },
  { id: "accident", iconName: "warning-outline" },
  { id: "fire", iconName: "flame-outline" },
] as const;

export default function EducationScreen() {
  const { t } = useI18n();

  return (
    <AppScreen contentContainerStyle={styles.content}>
      <BackButton />

      <SectionHeader
        title={t("education.title")}
        subtitle={t("education.subtitle")}
      />

      <View style={styles.list}>
        {TOPICS.map((topic) => (
          <AppCard key={topic.id} style={styles.card}>
            <View style={styles.iconBox}>
              <Ionicons name={topic.iconName} size={22} color={colors.info} />
            </View>

            <View style={styles.textGroup}>
              <Text style={styles.title}>
                {t(`education.${topic.id}.title`)}
              </Text>
              <Text style={styles.description}>
                {t(`education.${topic.id}.text`)}
              </Text>
            </View>
          </AppCard>
        ))}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
  },
  list: {
    gap: spacing.md,
  },
  card: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.infoSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  textGroup: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: "900",
    color: colors.text,
  },
  description: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "500",
    color: colors.textMuted,
  },
});
