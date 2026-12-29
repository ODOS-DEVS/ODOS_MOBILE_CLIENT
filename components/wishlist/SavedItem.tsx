import { PriceAlertToggle } from "@/components/alerts/PriceAlertToggle";
import { SoldBy } from "@/components/cards/ProductTile";
import { Button, IconButton, Media, Press, Price, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { WishlistProduct } from "@/context/WishlistContext";
import type { LiveProduct } from "@/hooks/useLiveProducts";
import { openProductDetail } from "@/utils/productNavigation";
import { savedItemNote } from "@/utils/savedItemNote";
import { cleanOptions, needsChoosing } from "@/utils/variantChoice";
import React from "react";
import { StyleSheet, View } from "react-native";

export const mustChoose = (product: { sizeOptions?: string[]; colorOptions?: string[] }) =>
  needsChoosing({ sizes: cleanOptions(product.sizeOptions), colors: cleanOptions(product.colorOptions) });

/** One saved product at today's price, and what has changed since it was saved. */
export const SavedItem = React.memo(function SavedItem({
  item,
  live,
  onAdd,
  onRemove,
}: {
  item: WishlistProduct;
  live?: LiveProduct;
  onAdd: (product: Exclude<LiveProduct, "gone">) => void;
  onRemove: (item: WishlistProduct) => void;
}) {
  const { colors } = useTheme();
  const product = live === "gone" ? undefined : live;
  const note = savedItemNote(live, item.price);
  const price = product?.price ?? item.price;
  const buyable = product !== undefined && product.stock !== 0;
  const open = () => openProductDetail(product ?? item, { sourceScreen: "saved_items", storeId: product?.storeId });

  return (
    <View style={[styles.item, { borderBottomColor: colors.line }]}>
      <Press sink={0.99} onPress={open} disabled={live === "gone"} accessibilityLabel={item.title} accessibilityHint="Opens the product" style={styles.row}>
        <Media source={product?.image ?? item.image} name={item.title} width={92} style={[styles.photo, live === "gone" ? styles.gone : null]} />
        <View style={styles.words}>
          <Txt variant="label" numberOfLines={2} style={styles.title}>
            {product?.title ?? item.title}
          </Txt>
          {typeof price === "number" ? <Price value={price} compareAt={product?.oldPrice} /> : null}
          {product?.storeId ? <SoldBy storeId={product.storeId} name={product.storeName ?? product.category} /> : null}
          {note ? (
            <Txt variant="small" weight="medium" color={note.tone}>
              {note.text}
            </Txt>
          ) : null}
        </View>
      </Press>
      <IconButton icon="trash-2" iconSize={18} label={`Remove ${item.title}`} onPress={() => onRemove(item)} style={styles.remove} />
      {live === "gone" ? null : (
        <View style={styles.actions}>
          <Button
            label={product && mustChoose(product) ? "Choose options" : "Add to cart"}
            size="sm"
            variant="outline"
            disabled={!buyable}
            accessibilityLabel={`Add ${item.title} to cart`}
            onPress={() => product && (mustChoose(product) ? open() : onAdd(product))}
          />
          <PriceAlertToggle productId={item.id} />
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  item: { borderBottomWidth: 1, paddingVertical: 16 },
  row: { flexDirection: "row", gap: 14, paddingRight: 44 },
  photo: { width: 92, height: 92, borderRadius: radius.md },
  gone: { opacity: 0.5 },
  words: { flex: 1, minWidth: 0, gap: 3 },
  title: { minHeight: 20 },
  remove: { position: "absolute", top: 8, right: -10 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 12 },
});
