import { Accuracy } from "expo-location";
import { type Href, useRouter } from "expo-router";
import { useState } from "react";

import {
  calculateIncidentUrgency,
  DEFAULT_IMPACT_ANSWERS,
  getReportKindOption,
  isIncidentKind,
} from "../../../constants/reportTaxonomy";
import { useAuth } from "../../../contexts/AuthContext";
import { useIncidents } from "../../../contexts/IncidentsContext";
import { useI18n } from "../../../i18n";
import { uploadImageAsync } from "../../../services/cloudinaryService";
import {
  createIncidentReport,
  MAX_REPORT_IMAGES,
} from "../../../services/incidentService";
import type {
  Coordinate,
  IncidentImpactAnswers,
  IncidentImpactKey,
  IncidentKind,
  ReportLocationDraft,
} from "../../../types/incident";
import { confirm, showMessage } from "../../../utils/dialog";
import { formatDistance, getDistanceInMeters } from "../../../utils/geo";
import {
  getPositionIfAllowed,
  requestCurrentPosition,
} from "../../../utils/location";
import { pickPhotos, takePhoto } from "../../../utils/photos";
import {
  buildDescription,
  DESCRIPTION_MIN_LENGTH,
  findDuplicate,
} from "./reportFormHelpers";

/** A worse GPS fix than this could put the report in the wrong street. */
const MAX_GPS_ERROR_METERS = 80;

export const useReportForm = ({
  initialKind,
  onSuccess,
}: {
  initialKind?: string;
  onSuccess: () => void;
}) => {
  const router = useRouter();
  const { user } = useAuth();
  const { incidents } = useIncidents();
  const { t } = useI18n();

  const [kind, setKind] = useState<IncidentKind | null>(
    isIncidentKind(initialKind) ? initialKind : null
  );
  const [impactAnswers, setImpactAnswers] = useState<IncidentImpactAnswers>(
    DEFAULT_IMPACT_ANSWERS
  );
  const [description, setDescription] = useState("");
  const [photoUris, setPhotoUris] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [incidentLocation, setIncidentLocation] =
    useState<ReportLocationDraft | null>(null);

  const kindOption = kind ? getReportKindOption(kind) : null;
  const cleanDescription = description.trim();

  // "Missing person" says nothing without a name, age or clothes.
  const descriptionRequired = kindOption?.domain === "lost_found";
  const descriptionValid =
    cleanDescription.length >= DESCRIPTION_MIN_LENGTH ||
    (!descriptionRequired && cleanDescription.length === 0);

  const canSubmit = Boolean(
    user &&
      kindOption &&
      incidentLocation &&
      photoUris.length > 0 &&
      descriptionValid &&
      !loading
  );

  const toggleImpactAnswer = (key: IncidentImpactKey) => {
    setImpactAnswers((current) => ({ ...current, [key]: !current[key] }));
  };

  const useCurrentLocation = async () => {
    try {
      setLoadingLocation(true);
      const position = await requestCurrentPosition(Accuracy.High);

      if (!position) {
        showMessage(t("report.noLocation.title"), t("report.noLocation.message"));
        return;
      }

      const accuracy = position.accuracyMeters ?? Infinity;

      if (accuracy > MAX_GPS_ERROR_METERS) {
        showMessage(
          t("report.lowAccuracy.title"),
          t("report.lowAccuracy.message")
        );
        return;
      }

      setIncidentLocation({
        latitude: position.latitude,
        longitude: position.longitude,
        accuracyMeters: Math.round(accuracy),
        source: "current_location",
      });
    } catch {
      showMessage(t("report.noLocation.title"), t("report.noLocation.message"));
    } finally {
      setLoadingLocation(false);
    }
  };

  const setManualLocation = ({ latitude, longitude }: Coordinate) => {
    setIncidentLocation({
      latitude,
      longitude,
      accuracyMeters: null,
      source: "manual_pin",
    });
  };

  const addPhotos = (uris: string[]) => {
    setPhotoUris((current) =>
      Array.from(new Set([...current, ...uris])).slice(0, MAX_REPORT_IMAGES)
    );
  };

  const addCameraPhoto = async () => {
    const uri = await takePhoto(t);

    if (uri) {
      addPhotos([uri]);
    }
  };

  const addGalleryPhotos = async () => {
    addPhotos(await pickPhotos(t, MAX_REPORT_IMAGES - photoUris.length));
  };

  const removePhoto = (photoUri: string) => {
    setPhotoUris((current) => current.filter((item) => item !== photoUri));
  };

  const resetForm = () => {
    setKind(null);
    setImpactAnswers(DEFAULT_IMPACT_ANSWERS);
    setDescription("");
    setPhotoUris([]);
    setIncidentLocation(null);
  };

  const handleSubmit = async () => {
    if (!user || !kind || !kindOption || !incidentLocation || !canSubmit) {
      return;
    }

    try {
      setLoading(true);

      const duplicate = findDuplicate(incidents, {
        category: kindOption.category,
        subcategory: kindOption.subcategory,
        latitude: incidentLocation.latitude,
        longitude: incidentLocation.longitude,
      });

      if (duplicate) {
        const submitAnyway = await confirm({
          title: t("report.duplicate.title"),
          message: t("report.duplicate.message", {
            title: duplicate.incident.title,
            distance: formatDistance(duplicate.distanceMeters),
          }),
          confirmLabel: t("report.duplicate.submitNew"),
          cancelLabel: t("report.duplicate.open"),
        });

        if (!submitAnyway) {
          router.push(`/incident/${duplicate.incident.id}` as Href);
          return;
        }
      }

      const position = await getPositionIfAllowed();
      const imageUris = await Promise.all(
        photoUris.map((uri) => uploadImageAsync(uri, "incident-images"))
      );
      const kindLabel = t(kindOption.labelKey);
      const urgency = calculateIncidentUrgency({ kind, impactAnswers });

      await createIncidentReport({
        category: kindOption.category,
        subcategory: kindOption.subcategory,
        domain: kindOption.domain,
        kind,
        impactAnswers,
        urgencyScore: urgency.score,
        urgencyLevel: urgency.level,
        severity: urgency.level,
        title: kindLabel,
        description: buildDescription({
          text: cleanDescription,
          kindLabel,
          impactAnswers,
          t,
        }),
        imageUris,
        latitude: incidentLocation.latitude,
        longitude: incidentLocation.longitude,
        locationSource: incidentLocation.source,
        locationAccuracyMeters: incidentLocation.accuracyMeters,
        // Only how far away the reporter was. Where they were is private.
        reporterDistanceMeters: position
          ? Math.round(getDistanceInMeters(position, incidentLocation))
          : null,
        reportedBy: user.displayName,
        reporterUid: user.uid,
      });

      onSuccess();
    } catch (error) {
      console.error("Create report error:", error);
      showMessage(t("report.sendFailed.title"), t("report.sendFailed.message"));
    } finally {
      setLoading(false);
    }
  };

  return {
    kind,
    setKind,
    kindOption,
    impactAnswers,
    toggleImpactAnswer,
    description,
    setDescription,
    descriptionRequired,
    photoUris,
    loading,
    loadingLocation,
    incidentLocation,
    canSubmit,
    useCurrentLocation,
    setManualLocation,
    addCameraPhoto,
    addGalleryPhotos,
    removePhoto,
    handleSubmit,
    resetForm,
  };
};
