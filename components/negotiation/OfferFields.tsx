import { Chip, formatMoney, formatPrice, QuantityStepper, TextField, Txt } from "@/components/ui";
import { CedisField } from "@/components/vendor/CedisField";
import { MAX_LINE_QUANTITY } from "@/utils/cartLines";
import { offerIdeas, offerSums } from "@/utils/offerMath";
import { parseCedis } from "@/utils/priceInput";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const MOST_WORDS = 500;

export type OfferDraft = { price: string; quantity: number; message: string };

/** What an offer amounts to, once it is one that can be sent. */
export function readOffer(draft: OfferDraft, listed: number): { unitPrice: number; quantity: number; message: string | null } | null {
  const { amount } = parseCedis(draft.price);
  const sums = offerSums(amount, draft.quantity, listed);
  return amount && sums && !sums.tooHigh ? { unitPrice: amount, quantity: draft.quantity, message: draft.message.trim() || null } : null;
}

export function useOfferDraft(start: Partial<OfferDraft> = {}) {
  return useState<OfferDraft>({ price: "", quantity: 1, message: "", ...start });
}

/** Price, how many and a few words. Used for a first offer and for an answer to one. */
export function OfferFields({
  draft,
  onChange,
  listed,
  stock,
  showIdeas = false,
}: {
  draft: OfferDraft;
  onChange: (next: OfferDraft) => void;
  listed: number;
  stock?: number | null;
  showIdeas?: boolean;
}) {
  const { amount } = parseCedis(draft.price);
  const sums = offerSums(amount, draft.quantity, listed);
  const set = (part: Partial<OfferDraft>) => onChange({ ...draft, ...part });

  return (
    <View style={styles.fields}>
      <View style={styles.group}>
        <CedisField
          label="Your offer per unit"
          value={draft.price}
          onChangeText={(price) => set({ price })}
          placeholder={listed.toFixed(2)}
          errorMessage={sums?.tooHigh ? `That is at or above the listed price. Buy it at ${formatMoney(listed)}.` : undefined}
          containerStyle={styles.field}
        />
        {showIdeas ? (
          <View style={styles.ideas}>
            {offerIdeas(listed).map((idea) => (
              <Chip key={idea} label={formatPrice(idea)} selected={amount === idea} onPress={() => set({ price: String(idea) })} />
            ))}
          </View>
        ) : null}
        <Txt variant="small" color={sums && !sums.tooHigh ? "success" : "muted"} accessibilityLiveRegion="polite">
          {sums && !sums.tooHigh
            ? `${sums.percent > 0 ? `${sums.percent}% below the listed price` : "Just below the listed price"}, ${formatMoney(sums.saving)} off in total`
            : `Listed at ${formatMoney(listed)}`}
        </Txt>
      </View>

      <View style={styles.quantity}>
        <View style={styles.words}>
          <Txt variant="label">Quantity</Txt>
          <Txt variant="small" color="muted">
            The agreed price will cover exactly this many. Ask again for more later.
          </Txt>
        </View>
        <QuantityStepper value={draft.quantity} max={Math.max(1, Math.min(stock || MAX_LINE_QUANTITY, MAX_LINE_QUANTITY))} onChange={(quantity) => set({ quantity })} />
      </View>

      <TextField
        label="Message"
        hint="Optional"
        value={draft.message}
        onChangeText={(message) => set({ message })}
        placeholder="Tell the seller why, buying several, collecting in person…"
        maxLength={MOST_WORDS}
        multiline
        numberOfLines={3}
        containerStyle={styles.field}
      />

      {sums && !sums.tooHigh ? (
        <Txt variant="label" accessibilityLiveRegion="polite">
          You are offering {formatMoney(amount ?? 0)} each for {draft.quantity}, {formatMoney(sums.total)} total
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fields: { gap: 20 },
  group: { gap: 10 },
  field: { marginBottom: 0 },
  ideas: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  quantity: { flexDirection: "row", alignItems: "center", gap: 14 },
  words: { flex: 1, gap: 2 },
});
