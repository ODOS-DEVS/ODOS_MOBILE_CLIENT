import { PriceAlertToggle } from "@/components/alerts/PriceAlertToggle";
import { productWords, SoldBy } from "@/components/cards/ProductTile";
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
  const step = product && mustChoose(product) ? "Choose options" : "Add to cart";
  const open = () => openProductDetail(product ?? item, { sourceScreen: "saved_items", storeId: product?.storeId });

  return (
    <View style={[styles.item, { borderColor: colors.line }]}>
      <Press sink={0.99} onPress={open} disabled={live === "gone"} accessibilityLabel={[productWords({ ...(product ?? item), title: product?.title ?? item.title, price }, product?.storeName), note?.text].filter(Boolean).join(". ")} accessibilityHint="Opens the product" style={styles.row}>
        <Media source={product?.image ?? item.image} name={item.title} width={PHOTO} style={[styles.photo, live === "gone" ? styles.gone : null]} />
        <View style={styles.words}>
          {typeof price === "number" ? <Price value={price} compareAt={product?.oldPrice} /> : null}
          <Txt variant="label" weight="medium" numberOfLines={2}>
            {product?.title ?? item.title}
          </Txt>
          {product?.storeId ? <SoldBy storeId={product.storeId} name={product.storeName ?? product.category} /> : null}
          {note ? (
            <Txt variant="small" weight="semibold" color={note.tone}>
              {note.text}
            </Txt>
          ) : null}
        </View>
      </Press>
      <IconButton icon="heart" selected label={`Remove ${item.title}`} onPress={() => onRemove(item)} style={styles.remove} />
      {live === "gone" ? null : (
        <View style={styles.actions}>
          <Button
            label={step}
            size="sm"
            variant="primary"
            disabled={!buyable}
            accessibilityLabel={`${step}, ${item.title}`}
            onPress={() => product && (mustChoose(product) ? open() : onAdd(product))}
          />
          <PriceAlertToggle productId={item.id} />
        </View>
      )}
    </View>
  );
});

const PHOTO = 92;

const styles = StyleSheet.create({
  item: { borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 12 },
  row: { flexDirection: "row", gap: 12, paddingRight: 32 },
  photo: { width: PHOTO, height: PHOTO, borderRadius: radius.lg, borderCurve: "continuous" },
  gone: { opacity: 0.5 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  remove: { position: "absolute", top: 2, right: 2 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 12 },
});
