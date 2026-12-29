import StoreCard from "@/components/cards/StoreCard";
import { HomeSection, SectionWaiting, Shelf, type HomeSectionProps } from "@/components/home/HomeSection";
import { Button, Txt } from "@/components/ui";
import { useStores } from "@/hooks/useCommerce";
import { NEARBY_PROBLEM, useNearby } from "@/hooks/useNearby";
import { pinned } from "@/utils/homeRows";
import { formatDistanceKm, sortStoresByDistance } from "@/utils/location";
import { router } from "expo-router";
import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";

export function HomeStores({ config, inset }: HomeSectionProps) {
  const { stores, isLoading } = useStores({});
  const { coords, state, find } = useNearby();
  const shown = useMemo(() => {
    const rows = coords
      ? sortStoresByDistance(stores, coords).map(({ store, distanceKm }) => ({ store, distance: formatDistanceKm(distanceKm) }))
      : stores.map((store) => ({ store, distance: null }));
    return pinned(rows, config.featured, ({ store }) => store.id).slice(0, config.limit ?? 6);
  }, [config.featured, config.limit, coords, stores]);

  if (isLoading) return <SectionWaiting inset={inset} height={200} label="stores" />;
  if (!shown.length) return null;

  return (
    <HomeSection
      config={config}
      inset={inset}
      title={coords ? "Stores near you" : "Stores on ODOS"}
      subtitle={
        coords ? "Closest to where you are now. Each vendor packs their own part of your order." : "Independent vendors, each with their own delivery rates."
      }
      actionLabel="All stores"
      onAction={() => router.push("/(root)/screens/stores/stores")}
    >
      <Shelf inset={inset} gap={14}>
        {shown.map(({ store, distance }) => (
          <StoreCard key={store.id} store={store} distance={distance} width={236} />
        ))}
      </Shelf>
      {coords ? null : (
        <View style={[styles.near, { paddingHorizontal: inset }]}>
          <Button
            label={state === "finding" ? "Finding you…" : "Show stores near me"}
            icon="locate-fixed"
            variant="outline"
            disabled={state === "finding"}
            onPress={() => void find()}
          />
          {state === "denied" || state === "failed" ? (
            <Txt variant="small" color="muted" accessibilityLiveRegion="polite">
              {NEARBY_PROBLEM[state]}
            </Txt>
          ) : null}
        </View>
      )}
    </HomeSection>
  );
}

const styles = StyleSheet.create({ near: { alignItems: "flex-start", gap: 8, marginTop: 16 } });
