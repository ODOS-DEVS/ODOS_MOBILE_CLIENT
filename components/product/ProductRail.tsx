import { ProductTile } from "@/components/cards/ProductTile";
import { CardSkeleton, SectionHeader } from "@/components/ui";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import { openProductDetail } from "@/utils/productNavigation";
import React from "react";
import { FlatList, StyleSheet, View } from "react-native";

const WIDTH = 156;

/** A row of other products, to the edges of the screen. */
export function ProductRail({
  title,
  products,
  isLoading,
  sourceScreen,
  inset,
}: {
  title: string;
  products: CatalogProductItem[];
  isLoading: boolean;
  sourceScreen: string;
  inset: number;
}) {
  if (products.length === 0 && !isLoading) return null;
  return (
    <View style={styles.section}>
      <View style={{ paddingHorizontal: inset }}>
        <SectionHeader title={title} />
      </View>
      {products.length === 0 ? (
        <View accessibilityLabel={`Loading ${title.toLowerCase()}`} style={[styles.row, styles.loading, { paddingHorizontal: inset }]}>
          {[0, 1, 2].map((index) => (
            <View key={index} style={{ width: WIDTH }}>
              <CardSkeleton />
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          horizontal
          data={products}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.row, { paddingHorizontal: inset }]}
          renderItem={({ item }) => (
            <ProductTile
              product={item}
              width={WIDTH}
              onPress={() => openProductDetail({ ...item, title: item.title ?? "" }, { sourceScreen, storeId: item.storeId })}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  row: { gap: 14 },
  loading: { flexDirection: "row", overflow: "hidden" },
});
