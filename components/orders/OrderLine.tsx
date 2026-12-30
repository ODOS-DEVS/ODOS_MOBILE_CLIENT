import { Badge, Button, formatMoney, Media, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import type { OrderItem, ReturnRequest } from "@/types/order";
import { resolveOrderItemImageSource } from "@/utils/orderImages";
import { returnStatusCopy } from "@/utils/returns";
import React from "react";
import { StyleSheet, View } from "react-native";

export type AfterSale = {
  request: ReturnRequest | null;
  /** Why it can't be sent back, or null when it can. */
  blocked: string | null;
  reviewed: boolean;
  onReturn: () => void;
  onReview: () => void;
};

/** One thing that was bought, as it was when it was bought, and what can be done once it has arrived. */
export function OrderLine({ item, onOpen, afterSale }: { item: OrderItem; onOpen: () => void; afterSale: AfterSale | null }) {
  // The API answers null when it didn't look, which must not mark the line as gone.
  const gone = item.product_available === false;
  const variant = [item.selected_size && `Size ${item.selected_size}`, item.selected_color].filter(Boolean).join(", ");
  const status = afterSale?.request ? returnStatusCopy(afterSale.request.status) : null;
  const declined = afterSale?.request?.status === "rejected";

  const product = (
    <>
      <Media source={resolveOrderItemImageSource(item)} name={item.title} width={84} style={styles.photo} />
      <View style={styles.words}>
        <Txt weight="semibold" color={gone ? "muted" : "foreground"} numberOfLines={3} style={styles.title}>
          {item.title}
        </Txt>
        {gone ? (
          <Txt variant="small" color="muted">
            No longer available
          </Txt>
        ) : null}
        {variant ? (
          <Txt variant="small" color="muted">
            {variant}
          </Txt>
        ) : null}
        <View style={styles.amounts}>
          <Txt variant="small" color="muted" tabular>
            {item.quantity} × {formatMoney(item.unit_price)}
          </Txt>
          <Txt variant="label" weight="bold" tabular>
            {formatMoney(item.line_total)}
          </Txt>
        </View>
      </View>
    </>
  );

  return (
    <View style={styles.line}>
      {gone ? (
        <View style={styles.product} accessible>
          {product}
        </View>
      ) : (
        <Press sink={0.99} onPress={onOpen} accessibilityRole="link" accessibilityHint="Opens the product" style={styles.product}>
          {product}
        </Press>
      )}

      {afterSale ? (
        <View style={styles.after}>
          {status ? (
            <View style={styles.request}>
              <View style={styles.state}>
                <Txt variant="small" color="muted">
                  Return
                </Txt>
                <Badge label={status.label} tone={status.tone} />
              </View>
              <Txt variant="small" color="muted">
                {status.next}
              </Txt>
              {afterSale.request?.admin_note ? <Txt variant="small">{afterSale.request.admin_note}</Txt> : null}
            </View>
          ) : null}
          <View style={styles.actions}>
            {!afterSale.blocked && (!status || declined) ? (
              <Button size="sm" variant="outline" label={declined ? "Ask again" : "Return or refund"} accessibilityLabel={`Return or refund ${item.title}`} onPress={afterSale.onReturn} />
            ) : null}
            <Button
              size="sm"
              variant="outline"
              label={afterSale.reviewed ? "Edit your review" : "Review this item"}
              accessibilityLabel={`${afterSale.reviewed ? "Edit your review of" : "Review"} ${item.title}`}
              onPress={afterSale.onReview}
            />
          </View>
          {afterSale.blocked && !status ? (
            <Txt variant="small" color="muted">
              {afterSale.blocked}
            </Txt>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { gap: 12 },
  product: { flexDirection: "row", alignItems: "center", gap: 14 },
  photo: { width: 84, height: 84, borderRadius: radius.lg },
  title: { lineHeight: 20, letterSpacing: -0.2 },
  words: { flex: 1, minWidth: 0, gap: 3 },
  // Under the title, so neither the title nor an amount is squeezed on a narrow phone.
  amounts: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", columnGap: 12 },
  after: { gap: 10 },
  request: { gap: 4 },
  state: { flexDirection: "row", alignItems: "center", gap: 8 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
