import * as Location from "expo-location";
import { RefObject, useEffect, useRef, useState } from "react";
import MapView, { Region } from "react-native-maps";

import type { Coordinate } from "../../../types/incident";
import { getDistanceInMeters } from "../../../utils/geo";

const JAKARTA: Region = {
  latitude: -6.2,
  longitude: 106.816666,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

const CLOSE_UP = { latitudeDelta: 0.02, longitudeDelta: 0.02 };
const MIN_MOVE_METERS = 10;

/** Where the user is on the map. Small GPS jitter is ignored, moves are not. */
export const useUserLocation = (mapRef: RefObject<MapView | null>) => {
  const [userLocation, setUserLocation] = useState<Coordinate | null>(null);
  const [locationDenied, setLocationDenied] = useState(false);
  const hasFocused = useRef(false);

  useEffect(() => {
    let active = true;
    let subscription: Location.LocationSubscription | null = null;

    const watch = async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();

        if (!permission.granted) {
          setLocationDenied(true);
          return;
        }

        const watcher = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            distanceInterval: MIN_MOVE_METERS,
          },
          ({ coords }) => {
            const next = {
              latitude: coords.latitude,
              longitude: coords.longitude,
            };

            setUserLocation((current) =>
              current && getDistanceInMeters(current, next) < MIN_MOVE_METERS
                ? current
                : next
            );
          }
        );

        if (active) {
          subscription = watcher;
        } else {
          watcher.remove();
        }
      } catch (error) {
        console.error("Location error:", error);
        setLocationDenied(true);
      }
    };

    void watch();

    return () => {
      active = false;
      subscription?.remove();
    };
  }, []);

  const focusUserLocation = () => {
    if (userLocation) {
      mapRef.current?.animateToRegion({ ...userLocation, ...CLOSE_UP }, 700);
    }
  };

  // Move the map once, when the first position arrives.
  useEffect(() => {
    if (userLocation && !hasFocused.current) {
      hasFocused.current = true;
      mapRef.current?.animateToRegion({ ...userLocation, ...CLOSE_UP }, 700);
    }
  }, [mapRef, userLocation]);

  return { userLocation, region: JAKARTA, locationDenied, focusUserLocation };
};
