import { Ionicons } from "@expo/vector-icons";
import { type ReactNode, useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import IncidentCard from "../../../components/IncidentCard";
import AppButton from "../../../components/ui/AppButton";
import Notice from "../../../components/ui/Notice";
import SectionHeader from "../../../components/ui/SectionHeader";
import { useI18n } from "../../../i18n";
import { colors } from "../../../theme/colors";
import { radius, spacing } from "../../../theme/layout";
import type { IncidentReport } from "../../../types/incident";
import { pickPhotos, takePhoto } from "../../../utils/photos";
import EvidencePicker from "./EvidencePicker";
import IncidentModalShell from "./IncidentModalShell";

type EvidenceModalProps = {
  visible: boolean;
  incident: IncidentReport;
  title: string;
  subtitle: string;
  submitLabel: string;
  notePlaceholder: string;
  noteMinLength: number;
  /** Anything to choose before the photo and the note. */
  children?: ReactNode;
  /** Returns what went wrong, or null when it is saved. */
  onSubmit: (evidence: {
    imageUri: string;
    note: string;
  }) => Promise<string | null>;
  onClose: () => void;
};

/** A photo and a note about a report: to verify it, or to close it. */
export default function EvidenceModal({
  visible,
  incident,
  title,
  subtitle,
  submitLabel,
  notePlaceholder,
  noteMinLength,
  children,
  onSubmit,
  onClose,
}: EvidenceModalProps) {
  const { t } = useI18n();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const cleanNote = note.trim();
  const canSubmit = Boolean(imageUri) && cleanNote.length >= noteMinLength;

  useEffect(() => {
    if (visible) {
      setImageUri(null);
      setNote("");
      setProblem(null);
    }
  }, [visible]);

  const submit = async () => {
    if (!imageUri || !canSubmit) {
      return;
    }

    try {
      setSubmitting(true);
      setProblem(null);

      const result = await onSubmit({ imageUri, note: cleanNote });

      if (result) {
        setProblem(result);
      } else {
        onClose();
      }
    } catch (error) {
      console.error("Evidence error:", error);
      setProblem(t("evidence.failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <IncidentModalShell
      visible={visible}
      title={title}
      subtitle={subtitle}
      submitting={submitting}
      onClose={onClose}
      footer={
        <View style={styles.footer}>
          <AppButton
            title={t("common.cancel")}
            variant="secondary"
            size="lg"
            disabled={submitting}
            onPress={onClose}
            style={styles.cancelButton}
          />
          <AppButton
            title={submitLabel}
            size="lg"
            loading={submitting}
            disabled={!canSubmit}
            onPress={submit}
            style={styles.submitButton}
          />
        </View>
      }
    >
      <View style={styles.sections}>
        <IncidentCard incident={incident} />

        {problem ? (
          <Notice iconName="warning" tone="danger" message={problem} />
        ) : null}

        {children}

        <EvidencePicker
          imageUri={imageUri}
          disabled={submitting}
          onTakePhoto={async () => setImageUri((await takePhoto(t)) ?? imageUri)}
          onPickFromGallery={async () =>
            setImageUri((await pickPhotos(t))[0] ?? imageUri)
          }
          onRemoveImage={() => setImageUri(null)}
        />

        <View style={styles.section}>
          <SectionHeader title={t("evidence.note")} />
          <TextInput
            value={note}
            onChangeText={setNote}
            accessibilityLabel={t("evidence.note")}
            placeholder={notePlaceholder}
            placeholderTextColor={colors.textSoft}
            style={styles.input}
            multiline
            maxLength={500}
            textAlignVertical="top"
            editable={!submitting}
          />
          {cleanNote.length < noteMinLength ? (
            <View style={styles.hintRow}>
              <Ionicons name="pencil" size={13} color={colors.textMuted} />
              <Text style={styles.hint}>
                {t("evidence.noteMin", { count: noteMinLength })}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </IncidentModalShell>
  );
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  cancelButton: {
    flex: 1,
  },
  submitButton: {
    flex: 1.45,
  },
  sections: {
    gap: spacing["2xl"],
  },
  section: {
    gap: spacing.md,
  },
  input: {
    minHeight: 112,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: 13,
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
    lineHeight: 20,
  },
  hintRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  hint: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
