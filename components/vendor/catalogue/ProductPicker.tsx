import { EmptyState, ErrorState, formatMoney, ListRow, Media, RowSkeleton, Sheet } from "@/components/ui";
import { SearchBox } from "@/components/vendor/orders/SearchBox";
import { radius } from "@/constants/theme";
import { useCatalogue } from "@/hooks/useCatalogue";
import type { VendorProduct } from "@/types/store";
import React, { useMemo, useState } from "react";
import { FlatList, StyleSheet, useWindowDimensions, View } from "react-native";

/** Chooses one product that shoppers can buy now. */
export function ProductPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (product: VendorProduct) => void }) {
  const { height } = useWindowDimensions();
  const { products, complete, error, refresh } = useCatalogue();
  const [query, setQuery] = useState("");
  const rows = useMemo(() => {
    const words = query.trim().toLowerCase();
    return products.filter((product) => product.status === "active" && product.name.toLowerCase().includes(words));
  }, [products, query]);
  return (
    <Sheet open={open} onClose={onClose} title="Choose a product" scroll={false}>
      <View style={{ height: height * 0.6 }}>
        <SearchBox value={query} onChange={setQuery} label="Search your products" placeholder="Search your products" />
        <FlatList
          data={rows}
          keyExtractor={(product) => product.id}
          keyboardShouldPersistTaps="handled"
          style={styles.list}
          ListEmptyComponent={
            error ? (
              <ErrorState error={error} onRetry={() => void refresh()} />
            ) : !complete ? (
              <RowSkeleton />
            ) : (
              <EmptyState icon="search" title={query.trim() ? "No products match" : "Nothing on sale yet"} message={query.trim() ? "Try a different search." : "Products need to be approved and in stock first."} />
            )
          }
          renderItem={({ item, index }) => (
            <ListRow
              title={item.name}
              description={`${formatMoney(item.price)}, ${item.stock} in stock`}
              leading={<Media source={item.imageUrl} name={item.name} style={styles.photo} />}
              divider={index < rows.length - 1}
              trailing={<View />}
              onPress={() => onPick(item)}
            />
          )}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { marginHorizontal: -16, marginTop: 8 },
  photo: { width: 44, height: 44, borderRadius: radius.md },
});
