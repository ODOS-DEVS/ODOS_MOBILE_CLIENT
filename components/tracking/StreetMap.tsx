import { IconButton, useReducedMotion } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { boundsOf } from "@/utils/mapMotion";
import { getMapbox, ODOS_DARK_MAP_STYLE_URL, ODOS_MAP_STYLE_URL } from "@/utils/mapboxConfig";
import type { Camera as MapboxCamera } from "@rnmapbox/maps";
import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { PlacePin, RiderMark } from "./MapPins";
import { mapPalette } from "./palette";
import type { StreetMapProps } from "./types";
import { useGlide } from "./useGlide";

const LOAD_TIMEOUT_MS = 15_000;
const CAMERA_MS = 900;
/** So one pin and a rider at its door don't zoom in to the paving stones. */
const SMALLEST_SPAN = 0.004;
const STAY_IN_VIEW = 0.12;

type Mapbox = NonNullable<ReturnType<typeof getMapbox>>;
type Bounds = NonNullable<ReturnType<typeof boundsOf>>;

/** The parts that move many times a second, apart from the map they sit on. */
const Trip = memo(function Trip({ Mapbox, map }: { Mapbox: Mapbox; map: StreetMapProps }) {
  const { colors, isDark } = useTheme();
  const reduced = useReducedMotion();
  const palette = useMemo(() => mapPalette(colors, isDark), [colors, isDark]);
  const { at, angle, rest, route } = useGlide({
    rider: map.rider,
    heading: map.heading,
    route: map.route,
    still: reduced || map.stale,
  });
  const ahead = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: "FeatureCollection",
      features:
        route && !map.stale
          ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [...rest, ...route.points] } }]
          : [],
    }),
    [map.stale, rest, route],
  );
  const round = { lineCap: "round", lineJoin: "round" } as const;
  return (
    <>
      <Mapbox.ShapeSource id="odos-route" shape={ahead}>
        <Mapbox.LineLayer id="odos-route-edge" style={{ ...round, lineColor: palette.routeEdge, lineWidth: 8, lineOpacity: route?.approximate ? 0 : 1 }} />
        <Mapbox.LineLayer
          id="odos-route-line"
          style={{ ...round, lineColor: palette.route, lineWidth: route?.approximate ? 3 : 4.5, lineDasharray: route?.approximate ? [0.2, 2.4] : [1, 0] }}
        />
      </Mapbox.ShapeSource>
      {(["shop", "home"] as const).map((kind) => {
        const place = map[kind];
        return place ? (
          <Mapbox.MarkerView key={kind} coordinate={place} anchor={{ x: 0.5, y: 1 }} allowOverlap>
            <PlacePin kind={kind} active={map.target === kind} />
          </Mapbox.MarkerView>
        ) : null;
      })}
      <Mapbox.MarkerView coordinate={at} anchor={{ x: 0.5, y: 0.5 }} allowOverlap>
        <RiderMark vehicleType={map.vehicleType} angle={angle} stale={map.stale} />
      </Mapbox.MarkerView>
    </>
  );
});

/** Whether the view already shows the whole trip, not too small, with the rider well inside it. */
function fits(shown: Bounds, wanted: Bounds, [lng, lat]: readonly [number, number]) {
  const [width, height] = [shown[1][0] - shown[0][0], shown[1][1] - shown[0][1]];
  const [across, up] = [(lng - shown[0][0]) / width, (lat - shown[0][1]) / height];
  const inside = [across, up].every((share) => share > STAY_IN_VIEW && share < 1 - STAY_IN_VIEW);
  const span = (b: Bounds) => Math.max(b[1][0] - b[0][0], b[1][1] - b[0][1]);
  return inside && span(shown) / span(wanted) < 1.55;
}

function atLeast(bounds: Bounds): Bounds {
  const grow = (from: number, to: number) => Math.max(0, SMALLEST_SPAN - (to - from)) / 2;
  const [x, y] = [grow(bounds[0][0], bounds[1][0]), grow(bounds[0][1], bounds[1][1])];
  return [
    [bounds[0][0] - x, bounds[0][1] - y],
    [bounds[1][0] + x, bounds[1][1] + y],
  ];
}

/** The street map, drawn by Mapbox where this build has it. The drawn map covers for it until `onReady`. */
export function StreetMap(props: StreetMapProps & { onReady: () => void }) {
  const Mapbox = getMapbox();
  const { isDark } = useTheme();
  const reduced = useReducedMotion();
  const camera = useRef<MapboxCamera>(null);
  const framed = useRef<Bounds | null>(null);
  const [ready, setReady] = useState(false);
  // Until someone moves the map themselves, it keeps the rider and their destination in view.
  const [following, setFollowing] = useState(true);
  const [height, setHeight] = useState(0);
  const { rider, shop, home, target, route, stale, interactive, onFail, onReady, coverTop = 0, coverBottom = 0 } = props;

  const [headingFor, setHeadingFor] = useState(target);
  if (headingFor !== target) {
    setHeadingFor(target);
    setFollowing(true);
  }

  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(onFail, LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [onFail, ready]);

  const wanted = useMemo(() => {
    const other = (target === "shop" ? shop : home) ?? shop ?? home;
    const bounds = boundsOf([rider, ...(other ? [other] : []), ...(route && !stale ? route.points : [])]);
    return bounds && atLeast(bounds);
  }, [home, rider, route, shop, stale, target]);

  const frame = useCallback(
    (bounds: Bounds, animate: boolean) => {
      framed.current = bounds;
      const open = height - coverTop - coverBottom;
      const [top, bottom] = [coverTop + Math.min(72, open / 4), coverBottom + Math.min(44, open / 5)];
      camera.current?.setCamera({
        bounds: { sw: bounds[0], ne: bounds[1] },
        padding: { paddingTop: top, paddingBottom: bottom, paddingLeft: 48, paddingRight: 48 },
        animationDuration: animate && !reduced ? CAMERA_MS : 0,
        animationMode: "easeTo",
      });
    },
    [coverBottom, coverTop, height, reduced],
  );

  useEffect(() => {
    if (!ready || !following || !wanted || !height) return;
    if (framed.current && fits(framed.current, wanted, rider)) return;
    frame(wanted, framed.current !== null);
  }, [following, frame, height, ready, rider, wanted]);

  // A new destination, or the map handed back after someone moved it, is always framed again.
  useEffect(() => {
    if (following) framed.current = null;
  }, [following, target]);

  if (!Mapbox) return null;
  return (
    <View style={StyleSheet.absoluteFill} onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
      <Mapbox.MapView
        style={StyleSheet.absoluteFill}
        styleURL={isDark ? ODOS_DARK_MAP_STYLE_URL : ODOS_MAP_STYLE_URL}
        rotateEnabled={false}
        pitchEnabled={false}
        scrollEnabled={interactive}
        zoomEnabled={interactive}
        scaleBarEnabled={false}
        compassEnabled={false}
        // The map service asks for both to stay in view.
        attributionEnabled
        logoEnabled
        logoPosition={{ bottom: coverBottom + 8, left: 8 }}
        attributionPosition={{ bottom: coverBottom + 8, left: 96 }}
        onDidFinishLoadingMap={() => {
          setReady(true);
          onReady();
        }}
        onMapLoadingError={() => {
          // One missing tile on a weak connection doesn't make the map useless.
          if (!ready) onFail();
        }}
        onCameraChanged={(state) => {
          if (interactive && state.gestures.isGestureActive) setFollowing(false);
        }}
      >
        <Mapbox.Camera ref={camera} defaultSettings={{ centerCoordinate: rider, zoomLevel: 13.5 }} maxZoomLevel={17} />
        <Trip Mapbox={Mapbox} map={props} />
      </Mapbox.MapView>
      {interactive && !following ? (
        <IconButton
          icon="locate-fixed"
          label="Centre the map on the rider"
          variant="overlay"
          onPress={() => setFollowing(true)}
          style={styles.recentre}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ recentre: { position: "absolute", right: 12, bottom: 40 } });
