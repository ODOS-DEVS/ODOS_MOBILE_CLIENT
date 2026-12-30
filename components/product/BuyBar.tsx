import { BottomBar, Button, formatPrice, Txt } from "@/components/ui";
import React from "react";
import { StyleSheet, View, type ViewInstance } from "react-native";

/** The price of what is chosen, a way to talk about it, and the two ways to buy it. */
export function BuyBar({
  total,
  was,
  choice,
  blocked,
  onBlocked,
  offer,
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
  /** Only for a seller who will talk about the price. */
  offer: { label: string; onPress: () => void } | null;
  /** Where the dot is thrown from. */
  addRef: React.Ref<ViewInstance>;
  onAdd: () => void;
  onBuyNow: () => void;
  onHeight: (height: number) => void;
}) {
  return (
    <View onLayout={(event) => onHeight(event.nativeEvent.layout.height)}>
      <BottomBar
        note={
          <View style={styles.top}>
            <View style={styles.words}>
              <View style={styles.price}>
                <Txt variant="heading" weight="extrabold" accessibilityRole="text" tabular>
                  {formatPrice(total)}
                </Txt>
                {was && was > total ? (
                  <Txt variant="small" color="muted" tabular style={styles.was}>
                    {formatPrice(was)}
                  </Txt>
                ) : null}
              </View>
              {choice ? (
                <Txt variant="small" color="muted" numberOfLines={1}>
                  {choice}
                </Txt>
              ) : null}
            </View>
            {offer ? <Button size="sm" variant="outline" icon="handshake" label={offer.label} onPress={offer.onPress} /> : null}
          </View>
        }
      >
        {blocked ? (
          <Button size="lg" label={blocked.label} disabled={!blocked.fixable} onPress={onBlocked} style={styles.button} />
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
  top: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 4 },
  words: { flex: 1, minWidth: 0 },
  price: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 8 },
  was: { textDecorationLine: "line-through" },
  button: { flex: 1 },
  // The longer label gets the wider button, so neither wraps on a small phone.
  buyNow: { flex: 0.8, minWidth: 0, paddingHorizontal: 10 },
  add: { flex: 1.2, minWidth: 0 },
});
