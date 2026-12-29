import type { CheckoutVoucher } from "@/components/checkout/useCheckoutVoucher";
import { Button, Chip, formatPrice, Icon, IconButton, TextField, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

const SHOWN = 3;

/** The promo code on this order, or a place to put one. */
export function CheckoutVoucherField({ voucher }: { voucher: CheckoutVoucher }) {
  const { colors } = useTheme();
  const [typed, setTyped] = useState("");
  const { code, preview, offers, problem, apply, remove } = voucher;

  if (code) {
    return (
      <View style={[styles.applied, { backgroundColor: colors.successSoft }]}>
        <Icon name="ticket" size={18} color={colors.success} />
        <View style={styles.words}>
          <Txt variant="label" weight="semibold">
            {code}
          </Txt>
          <Txt variant="small" color="muted">
            {preview ? preview.title : "Checking this code…"}
          </Txt>
        </View>
        {preview ? null : <ActivityIndicator size="small" color={colors.success} />}
        <IconButton icon="x" label={`Remove the promo code ${code}`} onPress={remove} />
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.entry}>
        <TextField
          label="Voucher or promo code"
          value={typed}
          onChangeText={(next) => setTyped(next.toUpperCase())}
          placeholder="Enter code"
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          returnKeyType="done"
          onSubmitEditing={() => apply(typed)}
          containerStyle={styles.field}
        />
        <Button label="Apply" variant="outline" disabled={!typed.trim()} onPress={() => apply(typed)} style={styles.apply} />
      </View>
      {problem ? (
        <Txt variant="small" color="danger" accessibilityLiveRegion="polite">
          {problem}
        </Txt>
      ) : null}
      {offers.length > 0 ? (
        <View style={styles.offers}>
          <Txt variant="small" color="muted">
            Your saved vouchers
          </Txt>
          <View style={styles.chips}>
            {offers.slice(0, SHOWN).map((offer) => (
              <Chip
                key={offer.voucherId}
                icon="ticket"
                label={`${offer.code}, save ${formatPrice(offer.discountAmount)}`}
                onPress={() => apply(offer.code)}
              />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  applied: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: radius.md, paddingLeft: 14, paddingRight: 4, paddingVertical: 6 },
  words: { flex: 1, minWidth: 0 },
  wrap: { gap: 10 },
  entry: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  field: { flex: 1, marginBottom: 0 },
  apply: { minHeight: 50 },
  offers: { gap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
