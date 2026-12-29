import { BottomBar, Button, formatMoney, formatPrice, Txt } from "@/components/ui";
import React from "react";
import { StyleSheet, View, type ViewInstance } from "react-native";

/** The price of what is chosen, over the two ways to buy it. */
export function BuyBar({
  total,
  was,
  choice,
  blocked,
  onBlocked,
  addRef,
  onAdd,
  onBuyNow,
  onHeight,
}: {
  total: number;
  /** The listed total, when an agreed price or a sale has brought it down. */
  was?: number | null;
  /** Such as "2 × Red, M". */
  choice: string;
  /** What stops it being bought, as the button's words. */
  blocked: { label: string; fixable: boolean } | null;
  /** Takes the shopper to what still has to be chosen. */
  onBlocked: () => void;
  addRef: React.Ref<ViewInstance>;
  onAdd: () => void;
  onBuyNow: () => void;
  onHeight: (height: number) => void;
}) {
  return (
    <View onLayout={(event) => onHeight(event.nativeEvent.layout.height)}>
      <BottomBar
        note={
          <View style={styles.price}>
            <Txt variant="subheading" tabular>
              {formatMoney(total)}
            </Txt>
            {was && was > total ? (
              <Txt variant="label" weight="regular" color="muted" tabular style={styles.was}>
                {formatPrice(was)}
              </Txt>
            ) : null}
            <Txt variant="small" color="muted" numberOfLines={1} align="right" style={styles.choice}>
              {choice}
            </Txt>
          </View>
        }
      >
        {blocked ? (
          <Button size="lg" label={blocked.label} variant="primary" disabled={!blocked.fixable} onPress={onBlocked} style={styles.button} />
        ) : (
          <>
            <Button size="lg" label="Buy now" variant="outline" onPress={onBuyNow} style={styles.buyNow} />
            <View ref={addRef} collapsable={false} style={styles.add}>
              <Button full size="lg" label="Add to cart" variant="accent" onPress={onAdd} />
            </View>
          </>
        )}
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  price: { flexDirection: "row", alignItems: "baseline", gap: 8 },
  was: { textDecorationLine: "line-through" },
  choice: { flex: 1 },
  button: { flex: 1 },
  // The longer label gets the wider button, so neither wraps on a small phone.
  buyNow: { flex: 0.8, minWidth: 0 },
  add: { flex: 1.2, minWidth: 0 },
});
