import { formatMoney, formatPrice } from "@/components/ui/formatMoney";
import { Txt, type TxtProps } from "@/components/ui/Txt";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

/** An amount with its pesewas: totals, receipts, wallets. */
export function Money({ value, weight = "semibold", ...rest }: Omit<TxtProps, "children" | "tabular"> & { value: number }) {
  return (
    <Txt tabular weight={weight} {...rest}>
      {formatMoney(value)}
    </Txt>
  );
}

const SIZES = {
  sm: [15, 12],
  md: [17, 13],
  lg: [30, 17],
} as const;

/** What a thing costs. With `compareAt` above it, the price turns accent beside the struck old one. */
export function Price({
  value,
  compareAt,
  size = "md",
  style,
}: {
  value: number;
  compareAt?: number | null;
  size?: keyof typeof SIZES;
  style?: StyleProp<ViewStyle>;
}) {
  const onSale = compareAt != null && compareAt > value;
  const [now, was] = SIZES[size];
  return (
    <View
      accessible
      accessibilityLabel={onSale ? `${formatPrice(value)}, was ${formatPrice(compareAt)}` : formatPrice(value)}
      style={[styles.row, style]}
    >
      <Txt tabular weight="extrabold" color={onSale ? "accentInk" : "foreground"} style={{ fontSize: now, lineHeight: now * 1.3, letterSpacing: -now * 0.025 }}>
        {formatPrice(value)}
      </Txt>
      {onSale ? (
        <Txt tabular color="muted" style={[styles.was, { fontSize: was, lineHeight: was * 1.35 }]}>
          {formatPrice(compareAt)}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 7 },
  was: { textDecorationLine: "line-through" },
});
