import { formatMoney, Media, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { cartLineUnitPrice, type CartLine } from "@/utils/cartLines";
import React from "react";
import { StyleSheet, View } from "react-native";

export const variantLabel = (line: Pick<CartLine, "selectedSize" | "selectedColor">) =>
  [line.selectedSize && `Size ${line.selectedSize}`, line.selectedColor].filter(Boolean).join(", ");

/** One line of what is about to be paid for. */
export function LineRow({ line, children }: { line: CartLine; children?: React.ReactNode }) {
  const variant = variantLabel(line);
  const each = cartLineUnitPrice(line);
  return (
    <View style={styles.row}>
      <Media source={line.image} name={line.title} width={64} style={styles.photo} />
      <View style={styles.words}>
        <Txt variant="label" numberOfLines={2}>
          {line.title}
        </Txt>
        {variant ? (
          <Txt variant="small" color="muted">
            {variant}
          </Txt>
        ) : null}
        <View style={styles.sum}>
          <Txt variant="small" color="muted" tabular>
            {`${line.quantity}\u00a0×\u00a0${formatMoney(each)}`}
          </Txt>
          <Txt variant="label" tabular style={styles.total}>
            {formatMoney(each * line.quantity)}
          </Txt>
        </View>
        {line.negotiatedUnitPrice != null ? (
          <Txt variant="small" weight="medium" color="success">
            Your agreed price
          </Txt>
        ) : null}
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  photo: { width: 64, height: 64, borderRadius: radius.md },
  sum: { flexDirection: "row", alignItems: "baseline", flexWrap: "wrap", columnGap: 12 },
  total: { marginLeft: "auto" },
  words: { flex: 1, minWidth: 0, gap: 2 },
});
