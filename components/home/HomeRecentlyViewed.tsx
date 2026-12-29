import { HomeSection, Shelf, type HomeSectionProps } from "@/components/home/HomeSection";
import { SmallTile } from "@/components/home/ProductForms";
import { recentlyViewed } from "@/hooks/deviceLists";
import { useHomeFeed } from "@/hooks/useHomeFeed";
import { resolveImageSource } from "@/utils/media";
import { openProductDetail } from "@/utils/productNavigation";
import React from "react";

export function HomeRecentlyViewed({ config, inset }: HomeSectionProps) {
  const items = recentlyViewed.useItems();
  const { sections } = useHomeFeed();
  // One of these is enough, and an account's own list knows more than this phone.
  const covered = sections.slice(0, 3).some((section) => section.key === "recently_viewed");
  if (items.length < 2 || covered) return null;
  return (
    <HomeSection
      config={config}
      inset={inset}
      title="Pick up where you left off"
      subtitle="Products you looked at on this phone."
      actionLabel="Clear"
      onAction={recentlyViewed.clear}
    >
      <Shelf inset={inset}>
        {items.slice(0, config.limit ?? 12).map((item) => (
          <SmallTile
            key={item.id}
            title={item.title}
            image={resolveImageSource(item.imageUrl, item.imageKey)}
            onPress={() => openProductDetail(item, { sourceScreen: "home_recently_viewed" })}
          />
        ))}
      </Shelf>
    </HomeSection>
  );
}
