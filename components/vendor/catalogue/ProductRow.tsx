import { Badge, formatMoney, formatPrice, haptic, Icon, IconButton, Media, Press, Txt } from "@/components/ui";
import type { QuickEdit } from "@/components/vendor/catalogue/QuickEditSheet";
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
  selecting: boolean;
  selected: boolean;
  onPress: (product: VendorProduct) => void;
  onLongPress: (product: VendorProduct) => void;
  onMore: (product: VendorProduct) => void;
  onEdit: (edit: QuickEdit) => void;
};

/** One product. Its price and its stock are buttons: the two things that change every week. */
export const ProductRow = memo(function ProductRow({ product, sold, selecting, selected, onPress, onLongPress, onMore, onEdit }: ProductRowProps) {
  const { colors } = useTheme();
  const status = PRODUCT_STATUS[product.status];
  const out = product.stock <= 0;
  const low = isLowStockProduct(product);
  const stock = out ? "None left" : `${product.stock} left`;
  const photo = (
    <Media source={product.imageUrl} name={product.name} width={88} style={[styles.photo, product.status === "active" ? null : styles.off]}>
      {selecting ? (
        <View style={[styles.tick, { backgroundColor: selected ? colors.accent : colors.background }]}>
          {selected ? <Icon name="check" size={16} strokeWidth={3} color={colors.accentForeground} /> : null}
        </View>
      ) : null}
    </Media>
  );
  const about = (
    <>
      <Txt weight="semibold" numberOfLines={2}>
        {product.name}
      </Txt>
      {/* Live is how it should be. Only the rest is worth a word. */}
      {product.status !== "active" && product.status !== "out_of_stock" ? (
        <Badge label={status.label} tone={status.tone} />
      ) : sold > 0 ? (
        <Txt variant="small" color="muted" tabular>
          {sold} sold this month
        </Txt>
      ) : null}
    </>
  );
  const pills = (
    <View style={styles.pills}>
      <Pill label={`Change the price of ${product.name}, ${formatMoney(product.price)}`} disabled={selecting} onPress={() => onEdit({ product, field: "price" })}>
        <Txt variant="label" weight="bold" tabular>
          {formatPrice(product.price)}
        </Txt>
      </Pill>
      <Pill label={`Change the stock of ${product.name}, ${stock}`} tone={out ? "dangerSoft" : low ? "warningSoft" : undefined} disabled={selecting} onPress={() => onEdit({ product, field: "stock" })}>
        <Txt variant="label" weight="bold" color={out ? "danger" : low ? "warning" : "foreground"} tabular>
          {stock}
        </Txt>
      </Pill>
    </View>
  );
  const label = `${product.name}, ${formatMoney(product.price)}, ${stock}, ${status.label}`;
  const open = { onPress: () => onPress(product), onLongPress: () => onLongPress(product), sink: 0.985 };

  if (selecting) {
    return (
      <Press {...open} accessibilityRole="checkbox" accessibilityState={{ checked: selected }} accessibilityLabel={label} style={styles.row}>
        {photo}
        <View style={styles.words}>
          {about}
          {pills}
        </View>
      </Press>
    );
  }
  // The pills sit beside the opening button, never inside it, so a screen reader can reach them.
  return (
    <View style={styles.row}>
      <Press {...open} accessible={false} importantForAccessibility="no">
        {photo}
      </Press>
      <View style={styles.words}>
        <Press {...open} accessibilityLabel={label} accessibilityHint="Opens the product. Press and hold to select several." style={styles.about}>
          {about}
        </Press>
        {pills}
      </View>
      <IconButton icon="ellipsis-vertical" label={`More for ${product.name}`} onPress={() => onMore(product)} style={styles.more} />
    </View>
  );
});

function Pill({ label, tone = "surfaceMuted", disabled, onPress, children }: { label: string; tone?: "surfaceMuted" | "dangerSoft" | "warningSoft"; disabled: boolean; onPress: () => void; children: React.ReactNode }) {
  const { colors } = useTheme();
  const look = [styles.pill, { backgroundColor: colors[tone] }];
  // While choosing several, a tap anywhere on the row chooses it.
  if (disabled) return <View style={look}>{children}</View>;
  return (
    <Press
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      hitSlop={{ top: 5, bottom: 5 }}
      accessibilityLabel={label}
      style={look}
    >
      {children}
    </Press>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 10 },
  photo: { width: 88, height: 88, borderRadius: radius.lg },
  off: { opacity: 0.55 },
  tick: { position: "absolute", top: 6, left: 6, width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0, gap: 4 },
  about: { gap: 4, alignItems: "flex-start" },
  pills: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 2 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 38, paddingHorizontal: 13, borderRadius: radius.full },
  more: { alignSelf: "flex-start", marginRight: -10, marginLeft: -14 },
});
