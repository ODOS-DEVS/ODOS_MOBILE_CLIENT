import { openStore } from "@/components/cards/StoreCard";
import { Button, Icon, IconButton, ListRow, Media, RowGroup, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import { useResponsive } from "@/styles/responsive";
import { buildMapsSearchUrl, formatStoreAddress } from "@/utils/location";
import { getMapbox, ODOS_DARK_MAP_STYLE_URL, ODOS_MAP_STYLE_URL, toMapboxPosition } from "@/utils/mapboxConfig";
import type { Camera } from "@rnmapbox/maps";
import { phoneHref } from "@/utils/contactLinks";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Linking, Platform, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const CLOSE = 14;
const NEAR = 15;

/** The map needs native code that a preview build may not have. Without it the list does the job alone. */
export const canDrawMap = () => Platform.OS !== "web" && getMapbox() !== null;

function Pin({ store, chosen }: { store: StoreItem; chosen: boolean }) {
  const { colors } = useTheme();
  const size = chosen ? 56 : 40;
  return (
    <View style={styles.pin}>
      <View style={[styles.pinHead, { backgroundColor: colors.surface, borderColor: chosen ? colors.accent : colors.surface, borderRadius: size }]}>
        <Media source={store.image} name={store.title} width={size} style={{ width: size, height: size, borderRadius: size / 2 }} />
      </View>
      {chosen ? <View style={[styles.pinDot, { backgroundColor: colors.accent }]} /> : null}
    </View>
  );
}

/** Shops where they stand. The chosen one is larger, and the map goes to it. */
export function StoresMap({ stores, chosenId, onPick }: { stores: StoreItem[]; chosenId?: string; onPick?: (id: string) => void }) {
  const { isDark } = useTheme();
  const camera = useRef<Camera>(null);
  const Mapbox = getMapbox();
  const placed = useMemo(
    () =>
      stores.flatMap((store) => {
        const at = toMapboxPosition(store.latitude, store.longitude);
        return at ? [{ store, at }] : [];
      }),
    [stores],
  );
  const chosen = placed.find(({ store }) => store.id === chosenId) ?? placed[0];
  const [longitude, latitude] = chosen?.at ?? [];
  // Where the map opens. After that only the camera moves, or panning would be pulled back.
  const [start] = useState(chosen?.at);

  useEffect(() => {
    if (longitude === undefined || latitude === undefined) return;
    camera.current?.setCamera({ centerCoordinate: [longitude, latitude], animationDuration: 500 });
  }, [latitude, longitude]);

  if (Platform.OS === "web" || !Mapbox || !chosen) return null;
  return (
    <View style={styles.fill}>
      {/* Mapbox's own name and credits stay visible: its terms ask for them. */}
      <Mapbox.MapView
        style={StyleSheet.absoluteFill}
        styleURL={isDark ? ODOS_DARK_MAP_STYLE_URL : ODOS_MAP_STYLE_URL}
        rotateEnabled={false}
        pitchEnabled={false}
        scaleBarEnabled={false}
        attributionEnabled
        logoEnabled
      >
        <Mapbox.Camera ref={camera} defaultSettings={{ centerCoordinate: start ?? chosen.at, zoomLevel: placed.length > 1 ? CLOSE - 2 : NEAR }} />
        {placed.map(({ store, at }) => (
          <Mapbox.MarkerView key={store.id} coordinate={at} anchor={{ x: 0.5, y: 1 }} allowOverlap>
            <Pressable accessibilityRole="button" accessibilityLabel={store.title} accessibilityState={{ selected: store === chosen.store }} onPress={() => onPick?.(store.id)}>
              <Pin store={store} chosen={store === chosen.store} />
            </Pressable>
          </Mapbox.MarkerView>
        ))}
      </Mapbox.MapView>
      <IconButton
        icon="locate-fixed"
        variant="overlay"
        size={48}
        label="Back to the shop"
        onPress={() => camera.current?.setCamera({ centerCoordinate: chosen.at, zoomLevel: NEAR, animationDuration: 500 })}
        style={styles.recentre}
      />
    </View>
  );
}

/** Where a shop is: the map when the phone can draw one, the address, and the way there. */
export default function StoreLocationExperience({ store }: { store: StoreItem }) {
  const { bottom } = useSafeAreaInsets();
  const { colors } = useTheme();
  const { horizontalPadding: pad } = useResponsive();
  const mapped = canDrawMap() && Boolean(toMapboxPosition(store.latitude, store.longitude));
  // Shops often write the town into the address themselves.
  const written = store.address?.toLowerCase() ?? "";
  const address = formatStoreAddress([store.address, ...[store.city, store.region].filter((part) => part && !written.includes(part.toLowerCase()))]);
  const directions = buildMapsSearchUrl(address, store.latitude, store.longitude);

  return (
    <View style={styles.fill}>
      {mapped ? <StoresMap stores={[store]} /> : null}
      <View style={[styles.panel, mapped ? styles.onMap : null, { backgroundColor: colors.background, paddingHorizontal: pad, paddingBottom: bottom + 16 }]}>
        {mapped ? null : <Media source={store.imageBanner ?? store.image} name={store.title} style={styles.front} />}
        <RowGroup>
          <ListRow
            leading={<Media source={store.logoImage ?? store.image} name={store.title} width={40} style={styles.logo} />}
            title={store.title}
            description={store.verified ? "Checked by ODOS" : store.category}
            onPress={() => openStore(store)}
            divider
          />
          <View style={styles.address}>
            <Icon name="map-pin" size={20} color={colors.muted} />
            <Txt selectable={Boolean(address)} style={styles.grow}>
              {address || "This shop hasn’t shared its address. Message them to ask where they are."}
            </Txt>
          </View>
        </RowGroup>
        <View style={styles.actions}>
          {directions ? <Button label="Get directions" icon="navigation" style={styles.grow} onPress={() => void Linking.openURL(directions)} /> : null}
          {store.phone ? (
            <Button label="Call" icon="phone" variant="outline" style={directions ? null : styles.grow} onPress={() => void Linking.openURL(phoneHref(store.phone!))} />
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  front: { aspectRatio: 2.4, borderRadius: radius.lg, borderCurve: "continuous" },
  recentre: { position: "absolute", right: 16, top: 16 },
  panel: { gap: 14, paddingTop: 4 },
  onMap: { marginTop: -radius.sheet, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderCurve: "continuous", paddingTop: 16 },
  logo: { width: 40, height: 40, borderRadius: 20 },
  address: { flexDirection: "row", gap: 14, paddingHorizontal: 16, paddingVertical: 14 },
  actions: { flexDirection: "row", gap: 10 },
  grow: { flex: 1 },
  pin: { alignItems: "center", gap: 3 },
  pinHead: { borderWidth: 3 },
  pinDot: { width: 10, height: 10, borderRadius: 5 },
});
