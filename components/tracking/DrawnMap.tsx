import { ease, Txt, useReducedMotion } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { LngLat } from "@/types/tracking";
import React, { memo, useEffect, useMemo, useState } from "react";
import { Animated, Linking, Pressable, StyleSheet, View } from "react-native";
import Svg, { G, Path, Polyline } from "react-native-svg";
import { PLACES, ROADS, SEA } from "./accra";
import { frameAround, needsNewFrame, onScreen, visiblePlaces, type Frame, type Size } from "./mapFrame";
import { PIN_BOX, PlacePin, RIDER_BOX, RiderMark } from "./MapPins";
import { mapPalette, type MapPalette } from "./palette";
import type { LiveMapProps } from "./types";
import { useGlide } from "./useGlide";

/** Further out than this the drawing has no roads or names, only the trip itself. */
const DRAWN_METRES = 60_000;

const Streets = memo(function Streets({ size, frame, palette }: { size: Size; frame: Frame; palette: MapPalette }) {
  const near = frame.scale > 0.08;
  const road = (px: number, stroke: string) => ({
    stroke,
    strokeWidth: px / frame.scale,
    strokeLinejoin: "round" as const,
    strokeLinecap: "round" as const,
    fill: "none",
  });
  const [side, mid, main] = near ? [3, 5, 8] : [1.4, 2.6, 4];
  return (
    <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill}>
      <G transform={`translate(${frame.x} ${frame.y}) scale(${frame.scale})`}>
        <Path d={SEA} fill={palette.water} />
        {near ? <Path d={ROADS.main} {...road(main + 2, palette.roadEdge)} /> : null}
        <Path d={ROADS.side} {...road(side, palette.road)} />
        <Path d={ROADS.mid} {...road(mid, palette.road)} />
        <Path d={ROADS.main} {...road(main, palette.road)} />
      </G>
    </Svg>
  );
});

/** The road still ahead. Behind the rider there is nothing left to follow, so nothing is drawn. */
const Ahead = memo(function Ahead({
  rest,
  points,
  approximate,
  size,
  frame,
  palette,
}: {
  rest: LngLat[];
  points: LngLat[];
  approximate: boolean;
  size: Size;
  frame: Frame;
  palette: MapPalette;
}) {
  const line = [...rest, ...points]
    .map((at) => onScreen(frame, at))
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");
  const round = { points: line, fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill}>
      {approximate ? (
        <Polyline {...round} stroke={palette.route} strokeWidth={3} strokeDasharray="1 8" />
      ) : (
        <>
          <Polyline {...round} stroke={palette.routeEdge} strokeWidth={8} />
          <Polyline {...round} stroke={palette.route} strokeWidth={4.5} />
        </>
      )}
    </Svg>
  );
});

function Trip({ map, size, frame, palette, still }: { map: LiveMapProps; size: Size; frame: Frame; palette: MapPalette; still: boolean }) {
  const { at, angle, rest, route } = useGlide({ rider: map.rider, heading: map.heading, route: map.route, still });
  const spot = onScreen(frame, at);
  const pins = (["shop", "home"] as const).flatMap((kind) => {
    const place = map[kind];
    return place ? [{ kind, ...onScreen(frame, place) }] : [];
  });
  return (
    <>
      {route && !map.stale ? (
        <Ahead rest={rest} points={route.points} approximate={route.approximate} size={size} frame={frame} palette={palette} />
      ) : null}
      {pins.map(({ kind, x, y }) => (
        <View key={kind} style={[styles.mark, { left: x - PIN_BOX.width / 2, top: y - PIN_BOX.height }]}>
          <PlacePin kind={kind} active={map.target === kind} />
        </View>
      ))}
      <View style={[styles.mark, { transform: [{ translateX: spot.x - RIDER_BOX / 2 }, { translateY: spot.y - RIDER_BOX / 2 }] }]}>
        <RiderMark vehicleType={map.vehicleType} angle={angle} stale={map.stale} />
      </View>
    </>
  );
}

/** Eases the picture from its old framing to the new one, as a camera would. */
function useCamera(points: LngLat[], rider: LngLat, target: string, size: Size, still: boolean) {
  const [view, setView] = useState<{ frame: Frame; from: Frame | null; size: Size; target: string } | null>(null);
  const [travel] = useState(() => new Animated.Value(1));

  let shown = view;
  if (size.width > 0) {
    const wanted = frameAround(points, size);
    const sameMap = view !== null && view.size === size;
    if (!sameMap || view.target !== target || needsNewFrame(view.frame, wanted, rider, size)) {
      shown = { frame: wanted, from: sameMap ? view.frame : null, size, target };
      setView(shown);
    }
  }

  const from = still ? null : (shown?.from ?? null);
  useEffect(() => {
    if (!from) {
      travel.setValue(1);
      return;
    }
    travel.setValue(0);
    const move = Animated.timing(travel, { toValue: 1, duration: 900, easing: ease.move, useNativeDriver: true });
    move.start();
    return () => move.stop();
  }, [from, travel]);

  if (!shown) return null;
  const { frame } = shown;
  if (!from) return { frame, style: null };
  // Where the old framing would have put the new picture, scaling about its centre.
  const zoom = from.scale / frame.scale;
  const shift = (old: number, now: number, middle: number) => old - now * zoom - middle + middle * zoom;
  const ending = (start: number, end: number) => travel.interpolate({ inputRange: [0, 1], outputRange: [start, end] });
  return {
    frame,
    style: {
      transform: [
        { translateX: ending(shift(from.x, frame.x, size.width / 2), 0) },
        { translateY: ending(shift(from.y, frame.y, size.height / 2), 0) },
        { scale: ending(zoom, 1) },
      ],
    },
  };
}

const openCredit = () => void Linking.openURL("https://www.openstreetmap.org/copyright").catch(() => undefined);

/**
 * The trip on a plain drawing of Accra's main roads. It needs no map service, key or connection, so
 * it is what people see while the street map loads, and wherever there isn't one.
 */
export function DrawnMap(map: LiveMapProps) {
  const { colors, isDark } = useTheme();
  const reduced = useReducedMotion();
  const palette = useMemo(() => mapPalette(colors, isDark), [colors, isDark]);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const { coverTop = 0, coverBottom = 0 } = map;
  const size = useMemo<Size>(() => ({ ...box, top: coverTop, bottom: coverBottom }), [box, coverBottom, coverTop]);

  // With no pin to head for, the other place gives the rider's position some context.
  const other = (map.target === "shop" ? map.shop : map.home) ?? map.shop ?? map.home;
  const points = [map.rider, ...(other ? [other] : []), ...(map.route && !map.stale ? map.route.points : [])];
  const camera = useCamera(points, map.rider, map.target, size, reduced);
  const frame = camera?.frame;

  const places = useMemo(() => {
    if (!frame) return [];
    const marks = [map.rider, map.shop, map.home].flatMap((at) => (at ? [onScreen(frame, at)] : []));
    return visiblePlaces(PLACES as unknown as [string, number, number][], frame, size, marks);
  }, [frame, map.home, map.rider, map.shop, size]);

  const inAccra = frame ? Math.hypot((size.width / 2 - frame.x) / frame.scale, (size.height / 2 - frame.y) / frame.scale) < DRAWN_METRES : false;

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.map, { backgroundColor: palette.land }]}
      onLayout={({ nativeEvent: { layout } }) =>
        setBox((now) => (now.width === layout.width && now.height === layout.height ? now : { width: layout.width, height: layout.height }))
      }
    >
      {frame ? (
        <Animated.View style={[StyleSheet.absoluteFill, camera.style]} accessible accessibilityRole="image" accessibilityLabel={map.label}>
          {inAccra ? <Streets size={size} frame={frame} palette={palette} /> : null}
          {places.map((place) => (
            <View key={place.name} style={[styles.place, { left: place.x - place.half - 10, top: place.y - 8, width: (place.half + 10) * 2 }]}>
              <Txt variant="caption" color="muted" align="center" numberOfLines={1} maxFontSizeMultiplier={1} style={[styles.name, { textShadowColor: palette.land }]}>
                {place.name}
              </Txt>
            </View>
          ))}
          <Trip map={map} size={size} frame={frame} palette={palette} still={reduced || map.stale} />
        </Animated.View>
      ) : null}
      {inAccra ? (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Map data from OpenStreetMap"
          hitSlop={12}
          onPress={openCredit}
          style={[styles.credit, { backgroundColor: palette.land, bottom: coverBottom }]}
        >
          <Txt variant="caption" color="muted" maxFontSizeMultiplier={1.2} style={styles.creditText}>
            © OpenStreetMap
          </Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  map: { overflow: "hidden" },
  mark: { position: "absolute" },
  place: { position: "absolute" },
  name: { fontSize: 11, lineHeight: 15, textShadowRadius: 3, textShadowOffset: { width: 0, height: 0 } },
  credit: { position: "absolute", right: 0, bottom: 0, paddingHorizontal: 6, paddingVertical: 2, borderTopLeftRadius: 6, opacity: 0.88 },
  creditText: { fontSize: 11, lineHeight: 14 },
});
