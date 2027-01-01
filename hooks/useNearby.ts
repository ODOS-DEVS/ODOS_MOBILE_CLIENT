import type { StoreCoordinates } from "@/utils/location";
import { ensureLocationPermission } from "@/utils/location";
import * as Location from "expo-location";
import { create } from "zustand";

type Nearby = {
  coords: StoreCoordinates | null;
  state: "idle" | "finding" | "denied" | "failed";
};

/** Asked for by a button, never on opening a screen, and remembered until the app closes. */
const useNearbyStore = create<Nearby>(() => ({ coords: null, state: "idle" }));

async function find() {
  const { state } = useNearbyStore.getState();
  if (state === "finding") return;
  useNearbyStore.setState({ state: "finding" });
  try {
    if (!(await ensureLocationPermission())) {
      useNearbyStore.setState({ state: "denied", coords: null });
      return;
    }
    // Balanced is within a street or two, which is all a list of shops needs.
    const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    useNearbyStore.setState({ state: "idle", coords: { latitude: coords.latitude, longitude: coords.longitude } });
  } catch {
    useNearbyStore.setState({ state: "failed" });
  }
}

const forget = () => useNearbyStore.setState({ coords: null, state: "idle" });

export const NEARBY_PROBLEM = {
  denied: "Location is turned off for ODOS, so these are in no particular order. You can turn it on in your phone's settings.",
  failed: "We couldn't find where you are. Check that location is on, then try again.",
} as const;

export function useNearby() {
  return { ...useNearbyStore(), find, forget };
}
