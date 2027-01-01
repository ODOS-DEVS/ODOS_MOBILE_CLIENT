import type { CheckoutVoucher } from "@/components/checkout/useCheckoutVoucher";
import { Button, Chip, ChipRow, formatPrice, Icon, IconButton, TextField, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

const SHOWN = 3;

/** The promo code on this order, or a place to put one. */
export function CheckoutVoucherField({ voucher }: { voucher: CheckoutVoucher }) {
  const { colors } = useTheme();
  const [typed, setTyped] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const { code, applied, automatic, offers, problem, apply, remove } = voucher;

  const byItself = automatic.map((promotion) => (
    <Txt key={promotion.code} variant="small" color="success">
      {`${promotion.title} takes off ${formatPrice(promotion.discountAmount)}.`}
    </Txt>
  ));

  if (code) {
    return (
      <View style={styles.wrap}>
        <View style={[styles.applied, { backgroundColor: colors.successSoft }]}>
          <Icon name="ticket" size={18} color={colors.success} />
          <View style={styles.words}>
            <Txt variant="label" weight="semibold">
              {code}
            </Txt>
            <Txt variant="small" color="muted">
              {applied ? applied.title : "Checking this code…"}
            </Txt>
          </View>
          {applied ? null : <ActivityIndicator size="small" color={colors.success} />}
          <IconButton icon="x" label={`Remove the promo code ${code}`} onPress={remove} />
        </View>
        {byItself}
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      {byItself}
      {isOpen || problem ? (
        <View style={styles.entry}>
          <TextField
            label="Promo code"
            value={typed}
            onChangeText={(next) => setTyped(next.toUpperCase())}
            autoFocus={isOpen}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            returnKeyType="done"
            onSubmitEditing={() => apply(typed)}
            containerStyle={styles.field}
          />
          <Button label="Use it" variant="outline" disabled={!typed.trim()} onPress={() => apply(typed)} style={styles.apply} />
        </View>
      ) : (
        <Button label="Add a promo code" icon="ticket" variant="outline" size="sm" onPress={() => setIsOpen(true)} style={styles.start} />
      )}
      {problem ? (
        <Txt variant="small" color="danger" accessibilityLiveRegion="polite">
          {problem}
        </Txt>
      ) : null}
      {offers.length > 0 ? (
        <ChipRow inset={0}>
          {offers.slice(0, SHOWN).map((offer) => (
            <Chip key={offer.voucherId} icon="ticket" label={`${offer.code}, save ${formatPrice(offer.discountAmount)}`} onPress={() => apply(offer.code)} />
          ))}
        </ChipRow>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  applied: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: radius.md, paddingLeft: 14, paddingRight: 4, paddingVertical: 6 },
  words: { flex: 1, minWidth: 0 },
  wrap: { gap: 10 },
  start: { alignSelf: "flex-start" },
  entry: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  field: { flex: 1, marginBottom: 0 },
  apply: { minHeight: 50 },
});
