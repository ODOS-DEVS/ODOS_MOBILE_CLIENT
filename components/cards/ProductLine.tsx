import { productWords, reductionLabel, SoldBy, type TileProduct } from "@/components/cards/ProductTile";
import { Badge } from "@/components/ui/Badge";
import { Media } from "@/components/ui/Media";
import { Price } from "@/components/ui/Money";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

/** One product on one line: for a list that is read down rather than across. */
export const ProductLine = React.memo(function ProductLine({
  product,
  onPress,
  photo = 76,
  end,
  style,
}: {
  product: TileProduct;
  onPress: () => void;
  /** Side of the square photo. */
  photo?: number;
  end?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const off = reductionLabel(product);
  return (
    <Press onPress={onPress} sink={0.985} accessibilityLabel={productWords(product, product.storeName)} accessibilityHint="Opens the product" style={[styles.row, style]}>
      <Media source={product.image} name={product.title} width={photo} style={{ width: photo, height: photo, borderRadius: radius.md }} />
      <View style={styles.words}>
        <Txt variant="label" numberOfLines={2}>
          {product.title}
        </Txt>
        <View style={styles.price}>
          {typeof product.price === "number" ? <Price value={product.price} compareAt={product.oldPrice} /> : null}
          {off ? <Badge label={off} tone="accent" /> : null}
        </View>
        <SoldBy storeId={product.storeId} name={product.storeName ?? product.category} />
      </View>
      {end}
    </Press>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  price: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8 },
});
