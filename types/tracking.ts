/** Longitude first, the order GeoJSON and the map library use. */
export type LngLat = [longitude: number, latitude: number];

export type TrackedRider = {
  firstName: string | null;
  vehicleType: string | null;
  rating: number | null;
  /** Only sent while the delivery is active. */
  position: LngLat | null;
  heading: number | null;
  updatedAt: string | null;
};

export type TrackedRoute = {
  points: LngLat[];
  distanceM: number;
  /** A straight line, sent when no road route could be worked out. */
  approximate: boolean;
};

export type TrackedEvent = { status: string; label: string; at: string };

/** One package's live delivery, as `GET …/tracking` describes it. */
export type DeliveryTrack = {
  packageId: string | null;
  deliveryId: string | null;
  status: string;
  stepLabel: string | null;
  isLive: boolean;
  isStale: boolean;
  rider: TrackedRider | null;
  shop: LngLat | null;
  shopName: string | null;
  home: LngLat | null;
  /** From the rider to where they're heading now: the shop, or the customer. */
  route: TrackedRoute | null;
  etaMinutes: number | null;
  etaAt: string | null;
  /** On a rider's round: the doors before this one. While it is a number their position is hidden. */
  stopsBefore: number | null;
  timeline: TrackedEvent[];
  /** The API's clock when it answered; the seller's endpoint doesn't send one. */
  serverTime: string | null;
};

/* ---------- As the API sends it ---------- */

export type TrackRouteRead = {
  /** [longitude, latitude] pairs. */
  coordinates?: number[][] | null;
  distance_m?: number | null;
  duration_s?: number | null;
  source?: string | null;
};

/** One package's live delivery (`GET /orders/{id}/tracking`, `GET /vendor/orders/{id}/tracking`). */
export type TrackRead = {
  package_id: string | null;
  delivery_id?: string | null;
  status: string;
  step_label?: string | null;
  is_live?: boolean;
  is_stale?: boolean;
  rider?: {
    first_name?: string | null;
    vehicle_type?: string | null;
    rating?: number | null;
    latitude?: number | null;
    longitude?: number | null;
    heading?: number | null;
    updated_at?: string | null;
  } | null;
  pickup?: { name?: string | null; latitude?: number | null; longitude?: number | null } | null;
  dropoff?: { latitude?: number | null; longitude?: number | null } | null;
  route?: TrackRouteRead | null;
  eta_minutes?: number | null;
  eta_at?: string | null;
  stops_before?: number | null;
  timeline?: { status: string; label: string; at: string }[] | null;
};

export type OrderTrackingRead = {
  order_id: string;
  server_time?: string | null;
  packages?: TrackRead[] | null;
};
