import { SwipeToRemove } from "@/components/cart/SwipeToRemove";
import { variantLabel } from "@/components/checkout/LineRow";
import { Button, formatMoney, formatPrice, haptic, IconButton, Media, Press, QuantityStepper, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { cartLineUnitPrice, lineProblem, maxQuantity, type CartLine } from "@/utils/cartLines";
import { openProductDetail } from "@/utils/productNavigation";
import React from "react";
import { StyleSheet, View } from "react-native";

/** One size and colour of one product, with whatever stops it being bought said on it. */
export function CartLineRow({
  line,
  onQuantity,
  onRemove,
}: {
  line: CartLine;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  const each = cartLineUnitPrice(line);
  const variant = variantLabel(line);
  const problem = lineProblem(line);
  const most = maxQuantity(line);
  const over = problem && !line.gone && line.stock !== 0;
  const open = () =>
    openProductDetail({ id: line.id, title: line.title, imageUrl: line.imageUrl, imageKey: line.imageKey, price: line.price, category: line.category });

  const remove = () => {
    haptic.warning();
    onRemove();
  };

  return (
    <SwipeToRemove onRemove={remove}>
      <View style={styles.row}>
        <Press sink={0.97} onPress={open} aria-hidden tabIndex={-1}>
          <Media source={line.image} name={line.title} width={76} style={[styles.photo, line.gone ? styles.faded : null]} />
        </Press>
        <View style={styles.words}>
          <View style={styles.top}>
            <Press sink={0.99} onPress={open} hitSlop={{ top: 12, bottom: 13 }} accessibilityLabel={line.title} accessibilityHint="Opens the product" style={styles.name}>
              <Txt variant="label" weight="medium" numberOfLines={2}>
                {line.title}
              </Txt>
            </Press>
            <IconButton
              icon="trash-2"
              size={36}
              iconSize={16}
              label={`Remove ${[line.title, variant].filter(Boolean).join(", ")}`}
              onPress={remove}
              style={styles.remove}
            />
          </View>
          {variant ? (
            <Txt variant="small" color="muted">
              {variant}
            </Txt>
          ) : null}
          {line.negotiatedUnitPrice != null ? (
            <Txt variant="small" weight="medium" color="success">
              Your agreed price, {formatMoney(each)} each
            </Txt>
          ) : null}
          {problem ? (
            <Txt variant="small" weight="semibold" color="danger" accessibilityLiveRegion="polite">
              {problem}
            </Txt>
          ) : null}
          <View style={styles.foot}>
            {line.gone || line.stock === 0 ? null : line.toChoose ? (
              <Button size="sm" variant="outline" label={line.toChoose} onPress={open} />
            ) : over ? (
              <Button size="sm" variant="outline" label={`Change to ${most}`} onPress={() => onQuantity(most)} />
            ) : (
              <QuantityStepper size="sm" label={`Quantity of ${line.title}`} value={line.quantity} max={most} onChange={onQuantity} />
            )}
            <Txt variant="subheading" tabular align="right" style={styles.price}>
              {formatPrice(each * line.quantity)}
            </Txt>
          </View>
        </View>
      </View>
    </SwipeToRemove>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, paddingVertical: 10 },
  photo: { width: 76, height: 76, borderRadius: radius.md },
  faded: { opacity: 0.5 },
  words: { flex: 1, minWidth: 0, gap: 3 },
  top: { flexDirection: "row", alignItems: "flex-start", gap: 4 },
  name: { flex: 1 },
  remove: { marginTop: -8, marginRight: -8 },
  foot: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: "auto", paddingTop: 6 },
  price: { flex: 1 },
});
