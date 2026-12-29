import { Badge, formatMoney, Icon, IconButton, Media, Press, Price, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { VendorProduct } from "@/types/store";
import { PRODUCT_STATUS } from "@/utils/sellerProducts";
import { isLowStockProduct } from "@/utils/vendorProductCatalog";
import React, { memo } from "react";
import { StyleSheet, View } from "react-native";

type ProductRowProps = {
  product: VendorProduct;
  sold: number;
  revenue: number;
  selecting: boolean;
  selected: boolean;
  onPress: (product: VendorProduct) => void;
  onLongPress: (product: VendorProduct) => void;
  onMore: (product: VendorProduct) => void;
};

/** One product: what it costs, what is left and whether shoppers can see it. */
export const ProductRow = memo(function ProductRow({ product, sold, revenue, selecting, selected, onPress, onLongPress, onMore }: ProductRowProps) {
  const { colors } = useTheme();
  const status = PRODUCT_STATUS[product.status];
  const out = product.stock <= 0;
  const low = isLowStockProduct(product);
  const stock = out ? "Out of stock" : low ? `Only ${product.stock} left` : `${product.stock} in stock`;
  return (
    <View style={[styles.row, { borderBottomColor: colors.line, backgroundColor: selected ? colors.surfaceMuted : undefined }]}>
      <Press
        onPress={() => onPress(product)}
        onLongPress={() => onLongPress(product)}
        sink={0.99}
        accessibilityRole={selecting ? "checkbox" : "button"}
        accessibilityState={selecting ? { checked: selected } : undefined}
        accessibilityLabel={`${product.name}, ${formatMoney(product.price)}, ${stock}, ${status.label}`}
        accessibilityHint={selecting ? undefined : "Opens the product. Press and hold to select several."}
        style={styles.main}
      >
        {selecting ? <Icon name={selected ? "circle-check" : "circle"} size={22} color={selected ? colors.accentInk : colors.muted} /> : null}
        <Media source={product.imageUrl} name={product.name} style={styles.photo} />
        <View style={styles.words}>
          <Txt weight="medium" numberOfLines={2}>
            {product.name}
          </Txt>
          <Price value={product.price} compareAt={product.oldPrice} />
          <View style={styles.facts}>
            {/* The stock line already says it is out. */}
            {product.status === "out_of_stock" ? null : <Badge label={status.label} tone={status.tone} />}
            <Txt variant="small" tabular weight={out || low ? "medium" : "regular"} color={out ? "danger" : low ? "warning" : "muted"}>
              {stock}
            </Txt>
          </View>
          {sold > 0 ? (
            <Txt variant="small" color="muted" tabular>{`${sold} sold in 30 days, ${formatMoney(revenue)}`}</Txt>
          ) : null}
        </View>
      </Press>
      {selecting ? null : <IconButton icon="ellipsis-vertical" label={`More for ${product.name}`} onPress={() => onMore(product)} />}
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", borderBottomWidth: 1, paddingVertical: 14 },
  main: { flex: 1, flexDirection: "row", alignItems: "flex-start", gap: 12 },
  photo: { width: 76, height: 76, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 4 },
  facts: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 10, rowGap: 4, marginTop: 2 },
});
