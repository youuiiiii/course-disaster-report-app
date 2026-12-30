import type { BmkgEarthquake } from "../services/bmkgService";
import type { Coordinate } from "../types/incident";
import { getDistanceInMeters } from "./geo";

export const NEARBY_EARTHQUAKE_KM = 500;
export const RECENT_EARTHQUAKE_MINUTES = 60;

const getTime = (earthquake: BmkgEarthquake) => {
  return new Date(earthquake.DateTime ?? "").getTime();
};

/** One list, newest first, without the quakes that are in both feeds. */
export const mergeEarthquakes = (
  lists: BmkgEarthquake[][]
): BmkgEarthquake[] => {
  const byKey = new Map<string, BmkgEarthquake>();

  for (const item of lists.flat()) {
    const key = item.DateTime ?? `${item.Tanggal} ${item.Jam}`;
    byKey.set(key, { ...byKey.get(key), ...item });
  }

  return [...byKey.values()].sort(
    (a, b) => (getTime(b) || 0) - (getTime(a) || 0)
  );
};

/** BMKG writes "8.42 LS" and "118.33 BT". LS and BB are negative. */
export const parseBmkgCoordinate = (value?: string): number | null => {
  const number = Number.parseFloat(value ?? "");

  if (Number.isNaN(number)) {
    return null;
  }

  return /LS|BB/i.test(value ?? "") ? -Math.abs(number) : Math.abs(number);
};

/** The feed of felt quakes has no tsunami field, so "unknown" is common. */
export const getTsunamiStatus = (
  earthquake: BmkgEarthquake
): "possible" | "none" | "unknown" => {
  const text = earthquake.Potensi ?? "";

  if (!/tsunami/i.test(text)) {
    return "unknown";
  }

  return /tidak berpotensi/i.test(text) ? "none" : "possible";
};

/** The newest quake close by that happened within the last hour, if any. */
export const findRecentNearbyEarthquake = (
  earthquakes: BmkgEarthquake[],
  location: Coordinate,
  now: number = Date.now()
): { earthquake: BmkgEarthquake; distanceKm: number } | null => {
  for (const earthquake of mergeEarthquakes([earthquakes])) {
    const ageMinutes = (now - getTime(earthquake)) / 60_000;
    const latitude = parseBmkgCoordinate(earthquake.Lintang);
    const longitude = parseBmkgCoordinate(earthquake.Bujur);

    if (
      latitude === null ||
      longitude === null ||
      !(ageMinutes <= RECENT_EARTHQUAKE_MINUTES)
    ) {
      continue;
    }

    const distanceKm =
      getDistanceInMeters(location, { latitude, longitude }) / 1000;

    if (distanceKm <= NEARBY_EARTHQUAKE_KM) {
      return { earthquake, distanceKm: Math.round(distanceKm) };
    }
  }

  return null;
};
