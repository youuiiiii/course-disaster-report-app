import * as ImagePicker from "expo-image-picker";

import type { TFunction } from "../i18n";
import { showMessage } from "./dialog";

const PHOTO_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  quality: 0.75,
};

export async function takePhoto(t: TFunction): Promise<string | null> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      showMessage(t("photo.noCamera.title"), t("photo.noCamera.message"));
      return null;
    }

    const result = await ImagePicker.launchCameraAsync(PHOTO_OPTIONS);

    return result.assets?.[0]?.uri ?? null;
  } catch {
    showMessage(t("photo.failed.title"), t("photo.failed.message"));
    return null;
  }
}

/** The system picker needs no permission: the app only gets what you choose. */
export async function pickPhotos(
  t: TFunction,
  limit = 1
): Promise<string[]> {
  try {
    const result = await ImagePicker.launchImageLibraryAsync({
      ...PHOTO_OPTIONS,
      allowsMultipleSelection: limit > 1,
      selectionLimit: limit,
    });

    return (result.assets ?? []).map((asset) => asset.uri).filter(Boolean);
  } catch {
    showMessage(t("photo.failed.title"), t("photo.failed.message"));
    return [];
  }
}
