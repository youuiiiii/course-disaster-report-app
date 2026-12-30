import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { Platform } from "react-native";

import { cloudinaryConfig } from "../config/env";

type CloudinaryFolder =
  | "incident-images"
  | "resolution-images"
  | "profile-images";

type CloudinaryResponse = {
  secure_url?: string;
};

/**
 * Phones write the GPS position and device into photos. Saving only the pixels
 * to a new file leaves all of that behind.
 */
const removePhotoMetadata = async (uri: string): Promise<string> => {
  const image = await ImageManipulator.manipulate(uri).renderAsync();
  const result = await image.saveAsync({
    compress: 0.8,
    format: SaveFormat.JPEG,
  });

  return result.uri;
};

export const uploadImageAsync = async (
  uri: string,
  folder: CloudinaryFolder
): Promise<string> => {
  const cleanUri = await removePhotoMetadata(uri);
  // React Native uploads a file by its path. A browser needs the bytes.
  const file =
    Platform.OS === "web"
      ? await (await fetch(cleanUri)).blob()
      : ({
          uri: cleanUri,
          type: "image/jpeg",
          name: `${folder}-${Date.now()}.jpg`,
        } as unknown as Blob);

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", cloudinaryConfig.uploadPreset);
  formData.append("folder", folder);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/image/upload`,
    { method: "POST", body: formData }
  );
  const data = (await response.json()) as CloudinaryResponse;

  if (!response.ok || !data.secure_url) {
    throw new Error("Could not upload the photo.");
  }

  return data.secure_url;
};
