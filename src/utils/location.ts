import * as Location from "expo-location";

import type { Coordinate } from "../types/incident";

export type CurrentPosition = Coordinate & { accuracyMeters: number | null };

/** Asks for permission if needed. Returns null when the user says no. */
export const requestCurrentPosition = async (
  accuracy: Location.Accuracy = Location.Accuracy.Balanced
): Promise<CurrentPosition | null> => {
  const permission = await Location.requestForegroundPermissionsAsync();

  return permission.granted ? readPosition(accuracy) : null;
};

const POSITION_TIMEOUT_MS = 10_000;

/**
 * Never shows a permission question. Returns null when location is not
 * allowed, fails or takes too long.
 */
export const getPositionIfAllowed = async (): Promise<CurrentPosition | null> => {
  try {
    const permission = await Location.getForegroundPermissionsAsync();

    if (!permission.granted) {
      return null;
    }

    return await Promise.race([
      readPosition(Location.Accuracy.Balanced),
      new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), POSITION_TIMEOUT_MS)
      ),
    ]);
  } catch {
    return null;
  }
};

const readPosition = async (
  accuracy: Location.Accuracy
): Promise<CurrentPosition> => {
  const { coords } = await Location.getCurrentPositionAsync({ accuracy });

  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracyMeters: coords.accuracy,
  };
};
