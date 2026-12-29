import { ProductLine } from "@/components/cards/ProductLine";
import { ProductTile } from "@/components/cards/ProductTile";
import { Shelf } from "@/components/home/HomeSection";
import { Media, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
import { responsiveColumns } from "@/styles/responsive";
import { openProductDetail } from "@/utils/productNavigation";
import React from "react";
import { StyleSheet, View } from "react-native";

type Props = { products: CatalogProductItem[]; inset: number; sourceScreen: string };

const open = (product: CatalogProductItem, sourceScreen: string) =>
  openProductDetail(product, { sourceScreen, storeId: product.storeId });

/** Full rows only: a line with a hole in it reads as something missing. */
export function ProductGrid({ products, inset, width, sourceScreen }: Props & { width: number }) {
  const columns = responsiveColumns(width);
  const tile = Math.floor((width - inset * 2 - GAP * (columns - 1)) / columns);
  const whole = products.length >= columns ? products.slice(0, products.length - (products.length % columns)) : products;
  return (
    <View style={[styles.grid, { paddingHorizontal: inset }]}>
      {whole.map((product) => (
        <ProductTile key={product.id} product={product} width={tile} onPress={() => open(product, sourceScreen)} />
      ))}
    </View>
  );
}

export function ProductShelf({ products, inset, sourceScreen, size = 156, lead, hideSeller, viewOnly }: Props & { size?: number; lead?: React.ReactNode; hideSeller?: boolean; viewOnly?: boolean }) {
  return (
    <Shelf inset={inset} gap={14}>
      {lead}
      {products.map((product) => (
        <ProductTile key={product.id} product={product} width={size} hideSeller={hideSeller} viewOnly={viewOnly} onPress={() => open(product, sourceScreen)} />
      ))}
    </Shelf>
  );
}

/** Three to a column, read downwards, with the next column showing at the edge. */
export function ProductColumns({ products, inset, width, sourceScreen }: Props & { width: number }) {
  const { colors } = useTheme();
  const column = Math.min(Math.round((width - inset * 2) * (products.length > 3 ? 0.88 : 1)), 420);
  const columns = Array.from({ length: Math.ceil(products.length / 3) }, (_, index) => products.slice(index * 3, index * 3 + 3));
  return (
    <Shelf inset={inset} gap={20}>
      {columns.map((group) => (
        <View key={group[0].id} style={{ width: column }}>
          {group.map((product, index) => (
            <ProductLine
              key={product.id}
              product={product}
              onPress={() => open(product, sourceScreen)}
              style={[styles.line, index > 0 ? { borderTopWidth: 1, borderTopColor: colors.line } : null]}
            />
          ))}
        </View>
      ))}
    </Shelf>
  );
}

/** Photos with a name under them, for things already looked at. */
export function SmallTile({ title, image, onPress }: { title: string; image: React.ComponentProps<typeof Media>["source"]; onPress: () => void }) {
  return (
    <Press onPress={onPress} accessibilityLabel={title} accessibilityHint="Opens the product" style={styles.small}>
      <Media source={image} name={title} width={SMALL} style={styles.smallPhoto} />
      <Txt variant="small" numberOfLines={2}>
        {title}
      </Txt>
    </Press>
  );
}

const GAP = 12;
const SMALL = 104;

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", columnGap: GAP, rowGap: 22 },
  line: { paddingVertical: 12 },
  small: { width: SMALL, gap: 8 },
  smallPhoto: { width: SMALL, height: SMALL, borderRadius: radius.md },
});
