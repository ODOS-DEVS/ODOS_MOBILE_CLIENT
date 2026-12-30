import { ProductTile } from "@/components/cards/ProductTile";
import { useOptionalTabBarContentInset } from "@/components/navigation/TabBarMetricsContext";
import { CardSkeleton, EmptyState, ErrorState, Txt, type EmptyStateProps } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import { PRODUCT_CARD_GAP_X, PRODUCT_CARD_GAP_Y, useResponsive } from "@/styles/responsive";
import { openProductDetail } from "@/utils/productNavigation";
import React, { useCallback } from "react";
import { ActivityIndicator, Animated, RefreshControl, StyleSheet, View, type FlatList, type FlatListProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type ProductListProps = {
  products: CatalogProductItem[];
  /** Everything above the first row. It scrolls with the list. */
  header?: React.ReactElement | null;
  /** Shown when nothing matches. Null when something else on the page fills its place. */
  empty: EmptyStateProps | null;
  isLoading: boolean;
  /** New products are on their way and the old ones are still showing. */
  isChanging?: boolean;
  problem?: unknown;
  onRetry: () => void;
  isLoadingMore?: boolean;
  moreProblem?: unknown;
  onMore?: () => void;
  isRefreshing?: boolean;
  onRefresh?: () => void;
  /** Said once the end of a long list is reached. */
  endLabel?: string;
  /** Where a tap came from, for the shop's own figures. */
  sourceScreen: string;
  searchQuery?: string;
  /** What to lay over a photo or under a price, such as units left in a flash sale. */
  extras?: (product: CatalogProductItem) => Partial<Pick<React.ComponentProps<typeof ProductTile>, "onPhoto" | "footer" | "corner">>;
  footer?: React.ReactElement | null;
  hideSeller?: boolean;
  viewOnly?: boolean;
  /** Follows how far down the list is, for a bar that floats over it. */
  scrollY?: Animated.Value;
  listRef?: React.Ref<FlatList<CatalogProductItem>>;
} & Pick<FlatListProps<CatalogProductItem>, "keyboardShouldPersistTaps" | "keyboardDismissMode">;

/** A grid of products that only draws what is near the screen, with its loading, empty and failed states. */
export function ProductList({
  products,
  header,
  empty,
  isLoading,
  isChanging = false,
  problem,
  onRetry,
  isLoadingMore = false,
  moreProblem,
  onMore,
  isRefreshing = false,
  onRefresh,
  endLabel,
  sourceScreen,
  searchQuery,
  extras,
  footer,
  hideSeller,
  viewOnly,
  scrollY,
  listRef,
  ...rest
}: ProductListProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const tabInset = useOptionalTabBarContentInset();
  const { width: screen, horizontalPadding: pad, responsiveColumns: columns } = useResponsive();
  const width = Math.floor((screen - pad * 2 - PRODUCT_CARD_GAP_X * (columns - 1)) / columns);
  const waiting = isLoading && products.length === 0;

  const renderItem = useCallback(
    ({ item }: { item: CatalogProductItem }) => (
      <ProductTile
        product={item}
        width={width}
        hideSeller={hideSeller}
        viewOnly={viewOnly}
        onPress={() =>
          openProductDetail(item, {
            sourceScreen,
            storeId: item.storeId,
            searchQuery,
            eventType: searchQuery ? "search_result_click" : "product_click",
          })
        }
        {...extras?.(item)}
      />
    ),
    [extras, hideSeller, searchQuery, sourceScreen, viewOnly, width],
  );

  return (
    <Animated.FlatList
      ref={listRef}
      key={columns}
      data={waiting || problem ? NONE : products}
      keyExtractor={(item) => item.id}
      numColumns={columns}
      renderItem={renderItem}
      showsVerticalScrollIndicator={false}
      style={isChanging ? styles.changing : null}
      columnWrapperStyle={{ gap: PRODUCT_CARD_GAP_X, paddingHorizontal: pad, marginBottom: PRODUCT_CARD_GAP_Y }}
      contentContainerStyle={{ paddingBottom: Math.max(tabInset, insets.bottom) + 88 }}
      // Not a component: a new one each time would remount the search box and lose the keyboard.
      ListHeaderComponent={header ?? undefined}
      ListEmptyComponent={
        waiting ? (
          <View accessibilityLabel="Loading products" style={[styles.waiting, { paddingHorizontal: pad }]}>
            {Array.from({ length: columns * 3 }, (_, index) => (
              <CardSkeleton key={index} width={width} />
            ))}
          </View>
        ) : problem ? (
          <ErrorState error={problem} onRetry={onRetry} />
        ) : empty ? (
          <EmptyState {...empty} />
        ) : undefined
      }
      ListFooterComponent={
        <>
          {products.length > 0 ? (
            <View accessibilityLiveRegion="polite" style={styles.end}>
              {isLoadingMore ? (
                <ActivityIndicator color={colors.muted} accessibilityLabel="Loading more products" />
              ) : moreProblem ? (
                <ErrorState error={moreProblem} compact onRetry={onMore} />
              ) : endLabel ? (
                <Txt variant="small" color="muted" align="center">
                  {endLabel}
                </Txt>
              ) : null}
            </View>
          ) : null}
          {footer}
        </>
      }
      onEndReached={moreProblem ? undefined : onMore}
      onEndReachedThreshold={0.8}
      refreshControl={onRefresh ? <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.muted} progressViewOffset={scrollY ? insets.top : 0} /> : undefined}
      scrollEventThrottle={16}
      onScroll={scrollY ? Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true }) : undefined}
      initialNumToRender={columns * 3}
      maxToRenderPerBatch={columns * 3}
      windowSize={7}
      {...rest}
    />
  );
}

const NONE: CatalogProductItem[] = [];

const styles = StyleSheet.create({
  waiting: { flexDirection: "row", flexWrap: "wrap", columnGap: PRODUCT_CARD_GAP_X, rowGap: PRODUCT_CARD_GAP_Y },
  // Dimmed, not cleared: the shopper keeps their place while the next set arrives.
  changing: { opacity: 0.55 },
  end: { minHeight: 48, justifyContent: "center", paddingHorizontal: 24 },
});
