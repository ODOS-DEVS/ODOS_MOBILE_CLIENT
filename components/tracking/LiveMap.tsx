import { IconButton, useReducedMotion } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { isMapboxEnabled } from "@/utils/mapboxConfig";
import React, { useCallback, useEffect, useState } from "react";
import { Animated, Modal, Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DrawnMap } from "./DrawnMap";
import { StreetMap } from "./StreetMap";
import type { LiveMapProps } from "./types";

const STREET_MAP = Platform.OS !== "web" && isMapboxEnabled;

/** Fills its parent. The street map, with the drawn one over it until it is ready and whenever it can't be. */
function MapLayers({ map, interactive, onStreets }: { map: LiveMapProps; interactive: boolean; onStreets?: (shown: boolean) => void }) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<"loading" | "ready" | "covered" | "failed">(STREET_MAP ? "loading" : "failed");
  const [drawn] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (phase !== "ready") return;
    const fade = Animated.timing(drawn, { toValue: 0, duration: reduced ? 0 : 240, useNativeDriver: true });
    fade.start(({ finished }) => finished && setPhase("covered"));
    return () => fade.stop();
  }, [drawn, phase, reduced]);

  const onFail = useCallback(() => {
    setPhase("failed");
    onStreets?.(false);
  }, [onStreets]);
  const onReady = useCallback(() => {
    setPhase((now) => (now === "loading" ? "ready" : now));
    onStreets?.(true);
  }, [onStreets]);

  return (
    <>
      {phase === "failed" ? null : (
        <View
          style={StyleSheet.absoluteFill}
          accessible={phase === "covered" && !interactive}
          accessibilityRole="image"
          accessibilityLabel={map.label}
        >
          <StreetMap {...map} interactive={interactive} onFail={onFail} onReady={onReady} />
        </View>
      )}
      {phase === "covered" ? null : (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: phase === "failed" ? 1 : drawn }]} pointerEvents={phase === "ready" ? "none" : "auto"}>
          <DrawnMap {...map} />
        </Animated.View>
      )}
    </>
  );
}

/**
 * Where the rider is. In the page the map holds still under a scrolling finger; the street map also
 * opens full screen, where it can be moved about. `caption` goes under the full-screen map.
 */
export function LiveMap({ height, caption, ...map }: LiveMapProps & { height: number; caption?: React.ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [streets, setStreets] = useState(false);
  const [open, setOpen] = useState(false);

  return (
    <View style={{ height, backgroundColor: colors.surfaceMuted }}>
      <MapLayers map={map} interactive={false} onStreets={setStreets} />
      {streets ? (
        <IconButton icon="scan" label="Open the map full screen" variant="overlay" onPress={() => setOpen(true)} style={[styles.expand, map.coverBottom ? { top: undefined, bottom: map.coverBottom + 12 } : null]} />
      ) : null}
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)} statusBarTranslucent navigationBarTranslucent>
        <View style={[styles.full, { backgroundColor: colors.surface }]}>
          <View style={styles.full}>
            <MapLayers map={{ ...map, coverTop: 0, coverBottom: 0 }} interactive />
            <IconButton
              icon="x"
              label="Close the full-screen map"
              variant="overlay"
              onPress={() => setOpen(false)}
              style={[styles.expand, { top: insets.top + 12 }]}
            />
          </View>
          {caption ? (
            <View style={[styles.caption, { borderTopColor: colors.line, paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>{caption}</View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  full: { flex: 1 },
  expand: { position: "absolute", top: 12, right: 12 },
  caption: { borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 16 },
});
