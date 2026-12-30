import { Ionicons } from "@expo/vector-icons";
import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";

import AppButton from "../../components/ui/AppButton";
import AppScreen from "../../components/ui/AppScreen";
import Notice from "../../components/ui/Notice";
import { calculateIncidentUrgency } from "../../constants/reportTaxonomy";
import { useI18n } from "../../i18n";
import { colors } from "../../theme/colors";
import { radius, shadow, spacing } from "../../theme/layout";
import { SEVERITY_COLORS } from "../../utils/incidentStatus";
import ImpactQuestionSelector from "./components/ImpactQuestionSelector";
import IncidentKindSelector from "./components/IncidentKindSelector";
import IncidentLocationPickerModal from "./components/IncidentLocationPickerModal";
import ReportDetailsFields from "./components/ReportDetailsFields";
import ReportEvidenceSection from "./components/ReportEvidenceSection";
import ReportLocationNotice from "./components/ReportLocationNotice";
import { useReportForm } from "./hooks/useReportForm";

const INCIDENTS_ROUTE = "/(tabs)/activity?filter=mine" as Href;
const LAST_STEP = 3;

export default function ReportScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { kind: initialKind } = useLocalSearchParams<{ kind?: string }>();
  const [step, setStep] = useState(1);
  const [showSuccess, setShowSuccess] = useState(false);
  const [locationPickerVisible, setLocationPickerVisible] = useState(false);

  const form = useReportForm({
    initialKind,
    onSuccess: () => setShowSuccess(true),
  });

  const urgencyLevel = form.kind
    ? calculateIncidentUrgency({
        kind: form.kind,
        impactAnswers: form.impactAnswers,
      }).level
    : "low";
  const urgencyLabel = t(`incident.severity.${urgencyLevel}.label`);
  const firstStepDone = Boolean(form.incidentLocation && form.kind);

  const closeSuccess = () => {
    form.resetForm();
    setShowSuccess(false);
    setStep(1);
    router.push(INCIDENTS_ROUTE);
  };

  return (
    <>
      <AppScreen keyboardAvoiding contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.headerTitle} accessibilityRole="header">
            {t("report.title")}
          </Text>
          <View
            style={styles.stepIndicatorRow}
            accessible
            accessibilityLabel={t("report.step", { step, total: LAST_STEP })}
          >
            {[1, 2, 3].map((item) => (
              <View
                key={item}
                style={[
                  styles.stepDot,
                  step === item && styles.stepDotActive,
                  step > item && styles.stepDotCompleted,
                ]}
              />
            ))}
          </View>
        </View>

        <View style={styles.stepContent}>
          {step === 1 ? (
            <View style={styles.stepWrapper}>
              <ReportLocationNotice
                incidentLocation={form.incidentLocation}
                disabled={form.loading}
                loadingLocation={form.loadingLocation}
                onUseCurrentLocation={form.useCurrentLocation}
                onAdjustPin={() => setLocationPickerVisible(true)}
              />
              <IncidentKindSelector
                selectedKind={form.kind}
                disabled={form.loading}
                onSelectKind={form.setKind}
              />
            </View>
          ) : null}

          {step === 2 ? (
            <View style={styles.stepWrapper}>
              <ImpactQuestionSelector
                answers={form.impactAnswers}
                disabled={form.loading}
                onToggleAnswer={form.toggleImpactAnswer}
              />

              <View style={styles.urgencyPreviewCard}>
                <Text style={styles.urgencyTitle}>{t("report.urgency")}</Text>
                <View
                  style={[
                    styles.urgencyBadge,
                    { backgroundColor: SEVERITY_COLORS[urgencyLevel] },
                  ]}
                >
                  <Text style={styles.urgencyBadgeText}>{urgencyLabel}</Text>
                </View>
              </View>
            </View>
          ) : null}

          {step === LAST_STEP ? (
            <View style={styles.stepWrapper}>
              <ReportDetailsFields
                description={form.description}
                required={form.descriptionRequired}
                disabled={form.loading}
                onChangeDescription={form.setDescription}
              />

              <ReportEvidenceSection
                photoUris={form.photoUris}
                disabled={form.loading}
                onTakePhoto={form.addCameraPhoto}
                onPickFromGallery={form.addGalleryPhotos}
                onRemovePhoto={form.removePhoto}
              />

              <View style={styles.summaryBox}>
                <Text style={styles.summaryTitle}>{t("report.summary")}</Text>
                <SummaryRow
                  label={t("report.summary.kind")}
                  value={form.kindOption ? t(form.kindOption.labelKey) : "-"}
                />
                <SummaryRow
                  label={t("report.summary.location")}
                  value={t(
                    form.incidentLocation?.source === "manual_pin"
                      ? "report.location.manualPin"
                      : "report.location.currentPin"
                  )}
                />
                <SummaryRow label={t("report.urgency")} value={urgencyLabel} />
              </View>

              <Notice
                iconName="call"
                tone={urgencyLevel === "high" ? "danger" : "neutral"}
                message={t("report.notEmergency")}
              />
            </View>
          ) : null}
        </View>

        <View style={styles.navigationRow}>
          {step > 1 ? (
            <AppButton
              title={t("common.back")}
              variant="secondary"
              disabled={form.loading}
              onPress={() => setStep(step - 1)}
              style={styles.backBtn}
            />
          ) : null}

          {step < LAST_STEP ? (
            <AppButton
              title={t("common.next")}
              disabled={!firstStepDone}
              onPress={() => setStep(step + 1)}
              style={styles.nextBtn}
              rightIcon={
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color={colors.textInverse}
                />
              }
            />
          ) : (
            <AppButton
              title={t("report.submit")}
              loading={form.loading}
              disabled={!form.canSubmit}
              onPress={form.handleSubmit}
              style={styles.nextBtn}
            />
          )}
        </View>

        {step === 1 && !firstStepDone ? (
          <Text style={styles.hint}>{t("report.firstStepHint")}</Text>
        ) : null}
      </AppScreen>

      <Modal
        visible={showSuccess}
        transparent
        animationType="fade"
        onRequestClose={closeSuccess}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent} accessibilityViewIsModal>
            <View style={styles.successIconCircle}>
              <Ionicons
                name="checkmark-done"
                size={48}
                color={colors.successDark}
              />
            </View>
            <Text style={styles.modalTitle}>{t("report.success.title")}</Text>
            <Text style={styles.modalMessage}>{t("report.success.message")}</Text>

            <AppButton
              title={t("report.success.viewMine")}
              size="lg"
              fullWidth
              onPress={closeSuccess}
            />
          </View>
        </View>
      </Modal>

      <IncidentLocationPickerModal
        visible={locationPickerVisible}
        initialCoordinate={form.incidentLocation}
        onClose={() => setLocationPickerVisible(false)}
        onConfirm={form.setManualLocation}
      />
    </>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: "800",
    color: colors.text,
  },
  stepIndicatorRow: {
    flexDirection: "row",
    gap: 8,
  },
  stepDot: {
    width: 24,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceContainer,
  },
  stepDotActive: {
    backgroundColor: colors.primary,
    width: 32,
  },
  stepDotCompleted: {
    backgroundColor: colors.primary,
  },
  stepContent: {
    flex: 1,
  },
  stepWrapper: {
    gap: spacing.md,
  },
  navigationRow: {
    flexDirection: "row",
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  backBtn: {
    flex: 1,
    height: 48,
  },
  nextBtn: {
    flex: 2,
    height: 48,
  },
  urgencyPreviewCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...shadow.sm,
  },
  urgencyTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  urgencyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.sm,
  },
  urgencyBadgeText: {
    color: colors.textInverse,
    fontSize: 11,
    fontWeight: "800",
  },
  summaryBox: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
  },
  summaryTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textMuted,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderStrong,
    paddingBottom: spacing.xs,
  },
  summaryRow: {
    gap: spacing.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSoft,
  },
  summaryValue: {
    flexShrink: 1,
    textAlign: "right",
    fontSize: 12,
    fontWeight: "700",
    color: colors.text,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)", 
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  modalContent: {
    width: "100%",
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.md,
    ...shadow.md,
  },
  successIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.successSoft,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.text,
    textAlign: "center",
  },
  modalMessage: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
    color: colors.textMuted,
    textAlign: "center",
    marginBottom: spacing.md,
  },
  hint: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: "center",
  },
});
