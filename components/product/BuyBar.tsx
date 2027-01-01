import { BottomBar, Button, formatPrice, IconButton, Txt } from "@/components/ui";
import React from "react";
import { StyleSheet, View, type ViewInstance } from "react-native";

/** What is chosen and its price, a way to talk about it, and the two ways to buy it. */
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
          choice ? (
            <View style={styles.top}>
              <Txt variant="small" color="muted" numberOfLines={1} style={styles.words}>
                {choice}
              </Txt>
              {was && was > total ? (
                <Txt variant="small" color="muted" tabular style={styles.was}>
                  {formatPrice(was)}
                </Txt>
              ) : null}
              <Txt variant="subheading" tabular>
                {formatPrice(total)}
              </Txt>
            </View>
          ) : null
        }
      >
        {offer ? <IconButton icon="handshake" variant="soft" size={48} label={offer.label} onPress={offer.onPress} /> : null}
        {blocked ? (
          <Button label={blocked.label} disabled={!blocked.fixable} onPress={onBlocked} style={styles.button} />
        ) : (
          <>
            <Button label="Buy now" variant="outline" onPress={onBuyNow} style={styles.buyNow} />
            <View ref={addRef} collapsable={false} style={styles.add}>
              <Button full label="Add to cart" variant="accent" onPress={onAdd} />
            </View>
          </>
        )}
      </BottomBar>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: 8 },
  words: { flex: 1, minWidth: 0 },
  was: { textDecorationLine: "line-through" },
  button: { flex: 1 },
  // The longer label gets the wider button, so neither wraps on a small phone.
  buyNow: { flex: 0.8, minWidth: 0, paddingHorizontal: 10 },
  add: { flex: 1.2, minWidth: 0 },
});
