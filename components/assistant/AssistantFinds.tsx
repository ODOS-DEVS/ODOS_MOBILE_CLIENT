import OrderCard from "@/components/cards/OrderCard";
import ProductCard from "@/components/cards/ProductCard";
import { ProductLine } from "@/components/cards/ProductLine";
import ServiceCard from "@/components/cards/ServiceCard";
import AddToCartBtn from "@/components/buttons/AddToCartBtn";
import { Icon, Media, Press, Skeleton, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useOrder } from "@/hooks/useOrders";
import type { AssistantComparison, AssistantProduct, AssistantStore } from "@/types/assistant";
import type { ServiceSummary } from "@/types/service";
import { openProductDetail } from "@/utils/productNavigation";
import { router } from "expo-router";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";

/** What an answer found, as things that can be opened, bought or followed. */

const tile = (product: AssistantProduct) => ({
  id: product.id,
  image: product.image_url ? { uri: product.image_url } : undefined,
  imageKey: product.image_key ?? undefined,
  imageUrl: product.image_url ?? undefined,
  title: product.title,
  price: product.price,
  oldPrice: product.old_price ?? undefined,
  discount: product.discount ?? undefined,
  rating: product.rating ?? undefined,
  reviews: product.reviews ?? undefined,
  storeId: product.store_id ?? undefined,
  storeName: product.store_name ?? undefined,
  category: product.category ?? undefined,
  stock: product.stock ?? undefined,
  colorOptions: product.color_options ?? undefined,
  sizeOptions: product.size_options ?? undefined,
});

const open = (product: AssistantProduct) =>
  openProductDetail({ ...tile(product), image: undefined }, { sourceScreen: "assistant", storeId: product.store_id ?? undefined, eventType: "product_click" });

export function FoundProducts({ products }: { products: AssistantProduct[] }) {
  if (products.length === 1) {
    const only = tile(products[0]);
    return (
      // Side by side, not one in the other: a button within a button is one target to a screen reader.
      <View style={styles.one}>
        <ProductLine product={only} photo={88} onPress={() => open(products[0])} style={styles.names} />
        <AddToCartBtn item={only} buttonSize={44} />
      </View>
    );
  }
  return (
    <Shelf>
      {products.map((product) => (
        <ProductCard key={product.id} {...tile(product)} cardWidth={148} horizontalSpacing={0} sourceScreen="assistant" trackingEvent="product_click" />
      ))}
    </Shelf>
  );
}

export function FoundServices({ services }: { services: ServiceSummary[] }) {
  return (
    <Shelf>
      {services.map((service) => (
        <ServiceCard key={service.id} service={service} width={200} />
      ))}
    </Shelf>
  );
}

function Shelf({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.shelf}>
      {children}
    </ScrollView>
  );
}

/** Read fresh each time, so an answer from yesterday still shows where the order is now. */
export function FoundOrder({ id }: { id: string }) {
  const { order, isLoadingOrder } = useOrder(id);
  if (order) return <OrderCard order={order} />;
  return isLoadingOrder ? <Skeleton height={92} /> : null;
}

export function FoundStore({ store }: { store: AssistantStore }) {
  const { colors } = useTheme();
  const about = [store.category, store.market_title].filter(Boolean).join(", ");
  return (
    <Press
      onPress={() => router.push({ pathname: "/(root)/screens/stores/[id]", params: { id: store.id } })}
      accessibilityLabel={`Visit ${store.title}`}
      style={[styles.store, { borderColor: colors.line }]}
    >
      <Media source={store.image_url} name={store.title} width={40} style={styles.logo} />
      <View style={styles.names}>
        <Txt variant="label" numberOfLines={1}>
          {store.title}
        </Txt>
        {about ? (
          <Txt variant="caption" color="muted" numberOfLines={1}>
            {about}
          </Txt>
        ) : null}
      </View>
      <Icon name="chevron-right" size={18} color={colors.muted} />
    </Press>
  );
}

/** Two or three products side by side. The better one in each row is in bold, with a tick. */
export function Comparison({ comparison, products }: { comparison: AssistantComparison; products: AssistantProduct[] }) {
  const { colors } = useTheme();
  const columns = comparison.product_ids.flatMap((id) => products.find((product) => product.id === id) ?? []);
  if (columns.length !== comparison.product_ids.length || columns.length < 2) return <FoundProducts products={products} />;
  return (
    <View style={[styles.table, { borderColor: colors.line }]}>
      <View style={styles.cells}>
        {columns.map((product) => (
          <View key={product.id} style={styles.column}>
            <Press onPress={() => open(product)} accessibilityLabel={product.title} accessibilityHint="Opens the product" style={styles.head}>
              <Media source={product.image_url} name={product.title} width={columns.length === 2 ? 140 : 96} style={styles.photo} />
              <Txt variant="small" weight="medium" numberOfLines={2} style={styles.title}>
                {product.title}
              </Txt>
            </Press>
            <View style={styles.add}>
              <AddToCartBtn item={tile(product)} buttonSize={36} />
            </View>
          </View>
        ))}
      </View>
      {comparison.rows.map((row) => (
        <View
          key={row.label}
          accessible
          accessibilityLabel={`${row.label}. ${columns.map((product, at) => `${product.title}: ${row.values[at]}`).join(". ")}`}
          style={[styles.row, { borderTopColor: colors.line }]}
        >
          <Txt variant="caption" color="muted">
            {row.label}
          </Txt>
          <View style={styles.cells}>
            {row.values.map((value, at) => (
              <View key={columns[at]?.id ?? at} style={[styles.column, styles.value]}>
                <Txt variant="small" weight={row.best === at ? "bold" : "regular"} style={styles.shrink}>
                  {value}
                </Txt>
                {row.best === at ? <Icon name="check" size={14} color={colors.accentInk} /> : null}
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bleed: { marginHorizontal: -16 },
  shelf: { gap: 12, paddingHorizontal: 16 },
  store: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.lg, borderCurve: "continuous" },
  logo: { width: 40, height: 40, borderRadius: radius.md },
  one: { flexDirection: "row", alignItems: "center", gap: 12 },
  names: { flex: 1, minWidth: 0 },
  table: { borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 12, gap: 10 },
  cells: { flexDirection: "row", gap: 12 },
  column: { flex: 1, minWidth: 0 },
  head: { gap: 6 },
  photo: { width: "100%", aspectRatio: 1, borderRadius: radius.md, borderCurve: "continuous" },
  title: { minHeight: 36 },
  add: { position: "absolute", top: 6, right: 6 },
  row: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8, gap: 2 },
  value: { flexDirection: "row", alignItems: "flex-start", gap: 4 },
  shrink: { flexShrink: 1 },
});
