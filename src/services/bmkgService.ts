import { mergeEarthquakes } from "../utils/earthquakes";

export type BmkgEarthquake = {
  Tanggal?: string;
  Jam?: string;
  DateTime?: string;
  Coordinates?: string;
  Lintang?: string;
  Bujur?: string;
  Magnitude?: string;
  Kedalaman?: string;
  Wilayah?: string;
  Potensi?: string;
  Dirasakan?: string;
};

type BmkgEarthquakeResponse = {
  Infogempa?: {
    gempa?: BmkgEarthquake[];
  };
};

const BMKG_FEEDS = "https://data.bmkg.go.id/DataMKG/TEWS";

const fetchFeed = async (name: string): Promise<BmkgEarthquake[]> => {
  const response = await fetch(`${BMKG_FEEDS}/${name}.json`);

  if (!response.ok) {
    throw new Error("Could not fetch BMKG earthquake data.");
  }

  const data = (await response.json()) as BmkgEarthquakeResponse;

  return Array.isArray(data.Infogempa?.gempa) ? data.Infogempa.gempa : [];
};

/**
 * BMKG splits recent quakes over two feeds: magnitude 5 and up, and smaller
 * ones that people felt. `complete` is false when one of the two is missing.
 */
export const fetchRecentBmkgEarthquakes = async (): Promise<{
  earthquakes: BmkgEarthquake[];
  complete: boolean;
}> => {
  const results = await Promise.allSettled([
    fetchFeed("gempaterkini"),
    fetchFeed("gempadirasakan"),
  ]);
  const lists = results.flatMap((result) =>
    result.status === "fulfilled" ? [result.value] : []
  );

  if (lists.length === 0) {
    throw new Error("Could not fetch BMKG earthquake data.");
  }

  return {
    earthquakes: mergeEarthquakes(lists),
    complete: lists.length === results.length,
  };
};
