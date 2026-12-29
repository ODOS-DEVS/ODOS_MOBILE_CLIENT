import { useTheme } from "@/context/ThemeContext";
import {
  gridCardWidth,
  productCardGapX,
  productCardGapY,
  rMS,
  rS,
  rV,
} from "@/styles/responsive";
import React, { useMemo } from "react";
import { Dimensions, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CardSkeleton } from "@/components/ui/Skeleton";
import { STOREFRONT_COVER_HEIGHT } from "@/components/store/StorefrontExperience";
import {
  SkeletonLine,
  SkeletonListRow,
  SkeletonProductRow,
  SkeletonTile,
} from "@/components/loaders/Skeleton";

const SHEET_PEEK = rV(196);
const STRIP_TILE_W = rS(160);

type SectionVariant = "banner" | "strip" | "row";

export function SectionSkeleton({ variant = "row" }: { variant?: SectionVariant; delay?: number }) {
  if (variant === "banner") {
    return <SkeletonTile height={rMS(172)} />;
  }

  if (variant === "strip") {
    return (
      <View style={styles.strip}>
        <CardSkeleton width={STRIP_TILE_W} ratio={1} />
        <CardSkeleton width={STRIP_TILE_W} ratio={1} />
        <CardSkeleton width={STRIP_TILE_W} ratio={1} />
      </View>
    );
  }

  return <SkeletonProductRow />;
}

/** Initial home feed — staggered, shape-matched placeholders. */
export function HomeContentSkeleton() {
  return (
    <View style={styles.feedGap}>
      <View style={styles.feedBlock}>
        <SkeletonLine width={rS(72)} height={rV(8)} />
        <SectionSkeleton variant="strip" />
      </View>

      <View style={styles.feedBlock}>
        <SkeletonLine width={rS(88)} height={rV(8)} />
        <SkeletonTile height={rV(132)} />
      </View>

      <View style={styles.feedBlock}>
        <SkeletonLine width={rS(64)} height={rV(8)} />
        <SkeletonProductRow />
      </View>
    </View>
  );
}

export function HomeFeedSkeleton() {
  const { colors } = useTheme();
  const homeContainer = useMemo(
    () => ({ ...styles.homeContainer, backgroundColor: colors.screen }),
    [colors],
  );

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={homeContainer}>
      <View style={styles.homeHeader}>
        <SkeletonTile width={rS(40)} height={rS(40)} radius={20} />
        <View style={{ flex: 1, gap: rV(7) }}>
          <SkeletonLine width="36%" />
          <SkeletonLine width="50%" height={rV(12)} />
        </View>
        <SkeletonTile width={rS(36)} height={rS(36)} radius={18} />
      </View>
      <SkeletonTile
        height={rV(44)}
        radius={999}
        style={{ marginHorizontal: rS(16), marginTop: rV(12) }}
      />
      <View style={[styles.sectionBlock, { marginTop: rV(20) }]}>
        <HomeContentSkeleton />
      </View>
    </ScrollView>
  );
}

export const FlashSalesRowSkeleton = () => <SectionSkeleton variant="strip" />;
export const HorizontalStoreRowSkeleton = () => <SectionSkeleton variant="strip" />;
export const HorizontalProductRowSkeleton = () => <SectionSkeleton variant="strip" />;
export const MarketsRowSkeleton = () => <SectionSkeleton variant="strip" />;
export const PromoBannerSkeleton = () => <SectionSkeleton variant="banner" />;
export const SectionTitleSkeleton = () => <SkeletonLine width="32%" height={rV(12)} />;

/**
 * Mirrors `CategoryCollectionTile` in a two-column grid — the shape the
 * category tab actually renders.
 *
 * It used to be three stacked full-width rows, so the placeholder and the real
 * content had completely different geometry and the screen visibly jumped when
 * data landed. The numbers below are read off `CategoryUi`'s `collectionTile`
 * styles; if that tile changes, change these with it.
 */
export function CategoryListSkeleton({ count = 6 }: { count?: number }) {
  const { colors } = useTheme();
  const { width } = Dimensions.get("window");
  const cardWidth = gridCardWidth(width, 2, productCardGapX());

  const tileStyle = useMemo(
    () => ({
      width: cardWidth,
      borderRadius: rMS(20),
      backgroundColor: colors.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      overflow: "hidden" as const,
    }),
    [cardWidth, colors],
  );

  return (
    <View style={styles.categoryGrid}>
      {Array.from({ length: count }).map((_, index) => (
        <View key={`category-skeleton-${index}`} style={tileStyle}>
          {/* collectionImage: full width, rV(108) */}
          <SkeletonTile
            width="100%"
            height={rV(108)}
            radius={0}
          />
          {/* collectionBody: rS(12) / rV(12) padding, rV(6) gap, title + meta */}
          <View style={styles.categoryTileBody}>
            <SkeletonLine width="78%" height={rV(11)} />
            <SkeletonLine width="44%" height={rV(9)} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return <CardGridSkeleton count={Math.min(count, 4)} ratio={1} />;
}

export function ProductListSkeleton({ count = 2 }: { count?: number }) {
  const safeCount = Math.min(count, 2);

  return (
    <View style={styles.stackGap}>
      {Array.from({ length: safeCount }).map((_, index) => (
        <SkeletonProductRow key={`product-list-${index}`} />
      ))}
    </View>
  );
}

export function StoreGridSkeleton({ count = 4 }: { count?: number }) {
  return <CardGridSkeleton count={Math.min(count, 4)} ratio={16 / 11} />;
}

function CardGridSkeleton({ count, ratio }: { count: number; ratio: number }) {
  return (
    <View style={styles.gridWrap}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={styles.gridCell}>
          <CardSkeleton ratio={ratio} />
        </View>
      ))}
    </View>
  );
}

export function StoreProfileSkeleton() {
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.detailContainer}>
      <SkeletonTile height={STOREFRONT_COVER_HEIGHT} radius={0} />
      <View style={styles.storeProfileShell}>
        <SkeletonTile
          width={rS(96)}
          height={rS(96)}
          radius={rS(30)}
          style={styles.pullUpLogo}
        />
        <SkeletonLine width="52%" height={rV(18)} />
        <SkeletonLine width="34%" />
        <SkeletonLine width="78%" />
        <View style={{ flexDirection: "row", gap: rS(10), marginTop: rV(8) }}>
          <SkeletonTile width="48%" height={rV(48)} />
          <SkeletonTile width="48%" height={rV(48)} />
        </View>
        <ProductGridSkeleton count={2} />
      </View>
    </ScrollView>
  );
}

export function StoreMapSkeleton() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const mapStyles = useMemo(
    () =>
      StyleSheet.create({
        screen: {
          flex: 1,
          backgroundColor: colors.screen,
        },
        mapCanvas: {
          ...StyleSheet.absoluteFill,
          backgroundColor: colors.imagePlaceholder,
        },
        topChrome: {
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: rS(16),
          gap: rS(12),
        },
        topText: {
          flex: 1,
          gap: rV(6),
        },
        sheet: {
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          minHeight: SHEET_PEEK + insets.bottom,
          paddingBottom: insets.bottom,
          backgroundColor: colors.card,
          borderTopLeftRadius: 16,
          borderTopRightRadius: 16,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderColor: colors.cardBorder,
          paddingHorizontal: rS(18),
          paddingTop: rV(10),
        },
      }),
    [colors, insets.bottom],
  );

  return (
    <View style={mapStyles.screen}>
      <View style={mapStyles.mapCanvas} />
      <View style={[mapStyles.topChrome, { paddingTop: insets.top + rV(10) }]}>
        <SkeletonTile width={rS(40)} height={rS(40)} radius={20} />
        <View style={mapStyles.topText}>
          <SkeletonLine width={rS(84)} />
          <SkeletonLine width={rS(124)} height={rV(11)} />
        </View>
      </View>
      <View style={mapStyles.sheet}>
        <SkeletonLine
          width={rS(36)}
          height={rV(4)}
          radius={999}
          style={{ alignSelf: "center", marginBottom: rV(14) }}
        />
        <SkeletonListRow />
      </View>
    </View>
  );
}

export function ProductDetailSkeleton() {
  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.detailContainer}>
      <SkeletonTile height={rV(300)} radius={0} />
      <View style={styles.detailBody}>
        <SkeletonLine width="58%" height={rV(17)} />
        <SkeletonLine width="82%" />
        <SkeletonLine width="36%" height={rV(13)} />
        <SkeletonTile height={rV(88)} style={{ marginTop: rV(6) }} />
      </View>
    </ScrollView>
  );
}

export function CartPageSkeleton({ count = 2 }: { count?: number }) {
  const safeCount = Math.min(count, 2);

  return (
    <View style={{ paddingHorizontal: rS(16), paddingTop: rV(14), gap: rV(14) }}>
      {Array.from({ length: safeCount }).map((_, index) => (
        <SkeletonListRow key={`cart-skeleton-${index}`} />
      ))}
      <SkeletonTile height={rV(84)} />
    </View>
  );
}

export function WishlistGridSkeleton({
  columns = 2,
  count = 2,
}: {
  columns?: number;
  count?: number;
}) {
  const cardWidth = gridCardWidth(
    Dimensions.get("window").width,
    columns,
    productCardGapX(),
  );
  const safeCount = Math.min(count, columns);

  return (
    <View style={styles.wishlistGrid}>
      {Array.from({ length: safeCount }).map((_, index) => (
        <SkeletonTile
          key={`wishlist-skeleton-${index}`}
          width={cardWidth}
          height={rV(152)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  homeContainer: {
    paddingTop: rV(8),
    paddingBottom: rV(80),
  },
  homeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: rS(12),
    paddingHorizontal: rS(16),
    paddingTop: rV(10),
  },
  sectionBlock: {
    paddingHorizontal: rS(16),
  },
  feedGap: {
    gap: rV(22),
  },
  feedBlock: {
    gap: rV(10),
  },
  strip: {
    flexDirection: "row",
    gap: productCardGapX(),
  },
  stackGap: {
    gap: productCardGapY(),
  },
  gridWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: rV(20),
  },
  gridCell: { width: "48%" },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    columnGap: productCardGapX(),
    rowGap: rV(12),
  },
  categoryTileBody: {
    paddingHorizontal: rS(12),
    paddingVertical: rV(12),
    gap: rV(6),
  },
  detailContainer: {
    paddingBottom: rV(72),
  },
  detailBody: {
    paddingHorizontal: rS(16),
    paddingTop: rV(18),
    gap: rV(10),
  },
  storeProfileShell: {
    marginTop: -rV(24),
    marginHorizontal: rS(16),
    paddingHorizontal: rS(16),
    paddingBottom: rV(24),
    gap: rV(12),
  },
  pullUpLogo: {
    marginTop: -rV(36),
  },
  wishlistGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: productCardGapX(),
    paddingHorizontal: rS(16),
    paddingTop: rV(16),
  },
});
