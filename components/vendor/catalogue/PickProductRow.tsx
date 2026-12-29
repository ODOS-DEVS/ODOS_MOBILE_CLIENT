import { Badge, formatMoney, Icon, Media, Press, Txt, type BadgeTone } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { VendorProduct } from "@/types/store";
import React from "react";
import { StyleSheet, View } from "react-native";

/** One of the shop's products with a tick beside it. */
export function PickProductRow({
  product,
  picked,
  onToggle,
  badge,
  locked = false,
  children,
}: {
  product: VendorProduct;
  picked: boolean;
  onToggle: () => void;
  badge?: { label: string; tone?: BadgeTone };
  /** Shown, but can't be picked: it has already been sent, say. */
  locked?: boolean;
  children?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.wrap, { borderBottomColor: colors.line }]}>
      <Press
        onPress={onToggle}
        disabled={locked}
        sink={0.99}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: picked, disabled: locked }}
        accessibilityLabel={`${product.name}, ${formatMoney(product.price)}${badge ? `, ${badge.label}` : ""}`}
        style={styles.row}
      >
        <Icon name={picked ? "circle-check" : "circle"} size={22} color={picked ? colors.accentInk : locked ? colors.line : colors.muted} />
        <Media source={product.imageUrl} name={product.name} style={styles.photo} />
        <View style={styles.words}>
          <Txt weight="medium" numberOfLines={2}>
            {product.name}
          </Txt>
          <Txt variant="small" color="muted" tabular>
            {`${formatMoney(product.price)}, ${product.stock > 0 ? `${product.stock} in stock` : "out of stock"}`}
          </Txt>
          {badge ? (
            <View style={styles.badge}>
              <Badge {...badge} />
            </View>
          ) : null}
        </View>
      </Press>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderBottomWidth: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 72, paddingVertical: 10 },
  photo: { width: 48, height: 48, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 2 },
  badge: { alignItems: "flex-start", paddingTop: 4 },
});
