import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import AppCard from "../../../components/ui/AppCard";
import SectionHeader from "../../../components/ui/SectionHeader";
import {
  type AppIconName,
  VERIFICATION_DISTANCE_METERS,
} from "../../../constants/incident";
import { useAuth } from "../../../contexts/AuthContext";
import { useI18n, type TranslationKey } from "../../../i18n";
import { uploadImageAsync } from "../../../services/cloudinaryService";
import { createIncidentVerification } from "../../../services/incidentService";
import { colors } from "../../../theme/colors";
import { spacing } from "../../../theme/layout";
import { typography } from "../../../theme/typography";
import type {
  IncidentConditionStatus,
  IncidentReport,
  VerificationType,
} from "../../../types/incident";
import { formatDistance, getDistanceInMeters } from "../../../utils/geo";
import { requestCurrentPosition } from "../../../utils/location";
import { useRequireVerifiedEmail } from "../hooks/useRequireVerifiedEmail";
import EvidenceModal from "./EvidenceModal";

const NOTE_MIN_LENGTH = 8;

type Choice = {
  verificationType: VerificationType;
  conditionStatus: IncidentConditionStatus;
  label: TranslationKey;
  description: TranslationKey;
  iconName: AppIconName;
  color: string;
};

const CHOICES: Choice[] = [
  {
    verificationType: "valid",
    conditionStatus: "still_happening",
    label: "incident.verify.happening",
    description: "incident.verify.happeningDesc",
    iconName: "checkmark-circle",
    color: colors.successDark,
  },
  {
    verificationType: "valid",
    conditionStatus: "getting_worse",
    label: "incident.verify.worse",
    description: "incident.verify.worseDesc",
    iconName: "trending-up",
    color: colors.dangerDark,
  },
  {
    verificationType: "invalid",
    conditionStatus: "not_found",
    label: "incident.verify.notFound",
    description: "incident.verify.notFoundDesc",
    iconName: "close-circle",
    color: colors.textMuted,
  },
];

type VerifyIncidentModalProps = {
  visible: boolean;
  incident: IncidentReport;
  onClose: () => void;
};

export default function VerifyIncidentModal({
  visible,
  incident,
  onClose,
}: VerifyIncidentModalProps) {
  const { t } = useI18n();
  const { user } = useAuth();
  const requireVerifiedEmail = useRequireVerifiedEmail();
  const [choice, setChoice] = useState<Choice>(CHOICES[0]);

  const submit = async (evidence: { imageUri: string; note: string }) => {
    if (!user) {
      return t("evidence.failed");
    }

    if (!(await requireVerifiedEmail())) {
      return t("verifyEmail.message");
    }

    const position = await requestCurrentPosition();

    if (!position) {
      return t("incident.nearby.no_permission.message");
    }

    const distance = Math.round(getDistanceInMeters(position, incident));

    if (distance > VERIFICATION_DISTANCE_METERS) {
      return t("incident.verify.tooFar", {
        max: VERIFICATION_DISTANCE_METERS,
        distance: formatDistance(distance),
      });
    }

    await createIncidentVerification({
      reportId: incident.id,
      verificationType: choice.verificationType,
      conditionStatus: choice.conditionStatus,
      note: evidence.note,
      imageUri: await uploadImageAsync(evidence.imageUri, "incident-images"),
      distanceFromIncidentMeters: distance,
      userName: user.displayName,
      actorKey: user.uid,
    });

    return null;
  };

  return (
    <EvidenceModal
      visible={visible}
      incident={incident}
      title={t("incident.verify.title")}
      subtitle={t("incident.verify.subtitle", {
        max: VERIFICATION_DISTANCE_METERS,
      })}
      submitLabel={t("common.submit")}
      notePlaceholder={t("incident.verify.notePlaceholder")}
      noteMinLength={NOTE_MIN_LENGTH}
      onSubmit={submit}
      onClose={onClose}
    >
      <View style={styles.section}>
        <SectionHeader title={t("incident.verify.question")} />

        {CHOICES.map((item) => {
          const active = item === choice;

          return (
            <AppCard
              key={item.label}
              onPress={() => setChoice(item)}
              accessibilityRole="radio"
              accessibilityState={{ checked: active }}
              style={[styles.option, active && { borderColor: item.color }]}
            >
              <Ionicons
                name={active ? item.iconName : "ellipse-outline"}
                size={24}
                color={active ? item.color : colors.textSoft}
              />
              <View style={styles.optionText}>
                <Text style={styles.optionTitle}>{t(item.label)}</Text>
                <Text style={styles.optionDescription}>
                  {t(item.description)}
                </Text>
              </View>
            </AppCard>
          );
        })}
      </View>
    </EvidenceModal>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderWidth: 2,
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.text,
  },
  optionDescription: {
    marginTop: 3,
    ...typography.caption,
    color: colors.textMuted,
  },
});
