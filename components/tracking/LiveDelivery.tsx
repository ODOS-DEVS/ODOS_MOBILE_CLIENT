import { duration, ease, haptic, Rule, Txt, useReducedMotion } from "@/components/ui";
import type { TrackingState } from "@/hooks/useDeliveryTracking";
import type { TrackedRoute } from "@/types/tracking";
import type { DeliveryAudience } from "@/utils/deliveryStatus";
import { describeTrack, type LiveView } from "@/utils/liveTracking";
import { useResponsive } from "@/styles/responsive";
import React, { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { DeliverySteps } from "./DeliverySteps";
import { JourneyLine } from "./JourneyLine";
import { LiveMap } from "./LiveMap";
import { RiderRow } from "./RiderRow";

/** Re-reads the clock now and then, so "last seen" keeps counting when no answer comes in. */
function useNow(everyMs: number, answeredAt: number) {
  const [ticked, setTicked] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setTicked(Date.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return Math.max(ticked, answeredAt);
}

/** The first answer can be a straight line while the road is still being worked out. */
const STRAIGHT_LINE_AFTER_MS = 8_000;

/** Holds a straight line back for a moment, so it doesn't flash up and turn into a road. */
function useSettledRoute(route: TrackedRoute | null): TrackedRoute | null {
  const approximate = Boolean(route?.approximate);
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!approximate) return;
    const timer = setTimeout(() => setSettled(true), STRAIGHT_LINE_AFTER_MS);
    return () => {
      clearTimeout(timer);
      setSettled(false);
    };
  }, [approximate]);
  return approximate && !settled ? null : route;
}

/** The step in words. When it changes the new words rise into place; the time under them just updates. */
export function LiveHeadline({ view }: { view: LiveView }) {
  const reduced = useReducedMotion();
  const [shown] = useState(() => new Animated.Value(1));
  const said = useRef(view.headline);
  useEffect(() => {
    if (said.current === view.headline) return;
    said.current = view.headline;
    if (reduced) return;
    shown.setValue(0);
    Animated.timing(shown, { toValue: 1, duration: duration.travel, easing: ease.snap, useNativeDriver: true }).start();
  }, [reduced, shown, view.headline]);
  return (
    <View style={styles.headline}>
      <Animated.View style={{ opacity: shown, transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
        {/* Only the step is announced. The arrival time changes every few seconds and would talk over everything. */}
        <Txt variant="heading" weight="extrabold" accessibilityLiveRegion="polite" style={styles.step}>
          {view.headline}
        </Txt>
      </Animated.View>
      {view.detail ? (
        <Txt variant="subheading" color={view.stale ? "warning" : "accentInk"} tabular>
          {view.detail}
        </Txt>
      ) : null}
      {view.distance ? (
        <Txt variant="small" color="muted" tabular>
          {view.distance}
        </Txt>
      ) : null}
    </View>
  );
}

type LiveInput = {
  audience: DeliveryAudience;
  /** The order's own copy of the step, used until tracking answers. */
  status: string;
  etaMinutes?: number | null;
  /** From `useOrderTracking(...).trackFor(packageId)` or `useVendorOrderTracking(...)`. */
  tracking: TrackingState;
  rider: { name: string | null; phone: string | null; vehicleType: string | null; detail?: string | null };
  storeName: string;
};

/** A rider on the move: what to say, where the pins go, and a buzz when they arrive. */
export function useLiveDelivery({ audience, status: orderStatus, etaMinutes, tracking: { track: latest, fetchedAt }, rider, storeName }: LiveInput) {
  const now = useNow(15_000, fetchedAt);
  const route = useSettledRoute(latest?.route ?? null);
  const track = latest && { ...latest, route };
  const status = track?.status ?? orderStatus;
  const name = rider.name ?? track?.rider?.firstName ?? null;
  const vehicleType = rider.vehicleType ?? track?.rider?.vehicleType ?? null;
  const view = describeTrack({ status, audience, track, riderName: name, storeName, etaMinutes, fetchedAt, now });

  // Felt as well as seen, for a phone lying face up on the table.
  const felt = useRef(status);
  useEffect(() => {
    if (felt.current === status) return;
    const first = !felt.current;
    felt.current = status;
    if (first) return;
    if (status === (audience === "shopper" ? "arrived_at_customer" : "arrived_at_pickup")) haptic.success();
  }, [audience, status]);

  const position = view.showMap ? (track?.rider?.position ?? null) : null;
  const map =
    track && position
      ? {
          label: `Live map of ${name ?? "the rider"}. The details are in the text after it.`,
          rider: position,
          heading: track.rider?.heading ?? null,
          vehicleType,
          stale: view.stale,
          shop: track.shop,
          home: track.home,
          target: view.target,
          route,
        }
      : null;
  return { view, map, status, track, person: { name, vehicleType, rating: track?.rider?.rating ?? null, phone: rider.phone, detail: rider.detail } };
}

/**
 * A rider on the move, as a block in the seller's order: the map, where the rider is in words, the
 * handover code, and who they are. Spans the full width; it brings its own margins.
 */
export function LiveDelivery({
  code,
  children,
  ...input
}: LiveInput & {
  /** Usually a `HandoverCode`. It gets the live step, which is ahead of the order's. */
  code?: (status: string) => React.ReactNode;
  /** Actions under the rider, such as "Change rider". */
  children?: React.ReactNode;
}) {
  const { height, horizontalPadding } = useResponsive();
  const { view, map, status, track, person } = useLiveDelivery(input);
  return (
    <View accessibilityLabel="Live delivery">
      {map ? <LiveMap height={Math.round(Math.min(360, Math.max(168, height * 0.34)))} {...map} caption={<LiveHeadline view={view} />} /> : null}
      <View style={[styles.body, { paddingHorizontal: horizontalPadding }]}>
        {map ? null : <JourneyLine status={status} vehicleType={person.vehicleType} />}
        <LiveHeadline view={view} />
        {code?.(status)}
        {person.name || person.phone ? <RiderRow {...person} /> : null}
        {view.note ? (
          <Txt variant="label" weight="regular">
            {view.note}
          </Txt>
        ) : null}
        {children}
        {track?.timeline.length ? (
          <>
            <Rule />
            <DeliverySteps events={track.timeline} />
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { paddingTop: 16, paddingBottom: 20, gap: 16 },
  headline: { gap: 2 },
  step: { fontSize: 26, lineHeight: 31, letterSpacing: -0.9 },
});
