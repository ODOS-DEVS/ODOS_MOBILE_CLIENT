import type { LngLat, TrackedRoute } from "@/types/tracking";

export type LiveMapProps = {
  /** Read out for the map itself; the text beside it carries the details. */
  label: string;
  rider: LngLat;
  heading: number | null;
  vehicleType: string | null;
  stale: boolean;
  shop: LngLat | null;
  home: LngLat | null;
  /** Which pin the rider is heading to. */
  target: "shop" | "home";
  route: TrackedRoute | null;
  /** How much of the map's top and bottom has something over it. Nothing that matters is put there. */
  coverTop?: number;
  coverBottom?: number;
};

export type StreetMapProps = LiveMapProps & {
  /** Full screen: one finger moves the map, since there is no page behind it to scroll. */
  interactive: boolean;
  onFail: () => void;
};
