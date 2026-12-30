import { useAuth } from "../../../contexts/AuthContext";
import { useI18n } from "../../../i18n";
import { uploadImageAsync } from "../../../services/cloudinaryService";
import { resolveIncidentReport } from "../../../services/incidentService";
import type { IncidentReport } from "../../../types/incident";
import EvidenceModal from "./EvidenceModal";

const NOTE_MIN_LENGTH = 10;

type ResolveIncidentModalProps = {
  visible: boolean;
  incident: IncidentReport;
  onClose: () => void;
};

/** Only moderators see this. The rules check it again. */
export default function ResolveIncidentModal({
  visible,
  incident,
  onClose,
}: ResolveIncidentModalProps) {
  const { t } = useI18n();
  const { user } = useAuth();

  const submit = async (evidence: { imageUri: string; note: string }) => {
    if (!user) {
      return t("evidence.failed");
    }

    await resolveIncidentReport({
      reportId: incident.id,
      resolvedImageUri: await uploadImageAsync(
        evidence.imageUri,
        "resolution-images"
      ),
      resolutionNote: evidence.note,
      resolvedBy: user.displayName,
      resolvedByActorKey: user.uid,
    });

    return null;
  };

  return (
    <EvidenceModal
      visible={visible}
      incident={incident}
      title={t("incident.resolve.title")}
      subtitle={t("incident.resolve.subtitle")}
      submitLabel={t("incident.resolve.title")}
      notePlaceholder={t("incident.resolve.notePlaceholder")}
      noteMinLength={NOTE_MIN_LENGTH}
      onSubmit={submit}
      onClose={onClose}
    />
  );
}
