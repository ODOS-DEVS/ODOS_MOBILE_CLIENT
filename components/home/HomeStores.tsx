import StoreCard from "@/components/cards/StoreCard";
import { HomeSection, SectionWaiting, Shelf, type HomeSectionProps } from "@/components/home/HomeSection";
import { useStores } from "@/hooks/useCommerce";
import { useNearby } from "@/hooks/useNearby";
import { pinned } from "@/utils/homeRows";
import { formatDistanceKm, sortStoresByDistance } from "@/utils/location";
import { router } from "expo-router";
import React, { useMemo } from "react";

export function HomeStores({ config, inset }: HomeSectionProps) {
  const { stores, isLoading } = useStores({});
  const { coords } = useNearby();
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
      title={coords ? "Shops near you" : "Shops"}
      actionLabel="See all"
      onAction={() => router.push("/(root)/screens/stores/stores")}
    >
      <Shelf inset={inset} gap={12}>
        {shown.map(({ store, distance }) => (
          <StoreCard key={store.id} store={store} distance={distance} width={236} />
        ))}
      </Shelf>
    </HomeSection>
  );
}
