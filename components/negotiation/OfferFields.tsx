import { Chip, formatMoney, formatPrice, QuantityStepper, TextField, Txt } from "@/components/ui";
import { type } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { MAX_LINE_QUANTITY } from "@/utils/cartLines";
import { offerIdeas, offerSums } from "@/utils/offerMath";
import { editCedis, parseCedis } from "@/utils/priceInput";
import React, { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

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

/** One big number to say, then how many and a few words. Used for a first offer and for an answer to one. */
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
  const { colors } = useTheme();
  const [refusal, setRefusal] = useState<string | null>(null);
  const { amount, problem } = parseCedis(draft.price);
  const sums = offerSums(amount, draft.quantity, listed);
  const good = sums && !sums.tooHigh;
  const set = (part: Partial<OfferDraft>) => onChange({ ...draft, ...part });
  const wrong = sums?.tooHigh ? `It's listed at ${formatMoney(listed)}. Offer less, or just buy it.` : (refusal ?? problem);

  return (
    <View style={styles.fields}>
      <View style={styles.group}>
        <View style={[styles.price, { backgroundColor: colors.surfaceMuted }]}>
          <Txt variant="heading" accessibilityRole="none" color="muted" maxFontSizeMultiplier={1.3}>
            GH₵
          </Txt>
          <TextInput
            value={draft.price}
            onChangeText={(raw) => {
              const edit = editCedis(draft.price, raw);
              setRefusal(edit.notice);
              if (edit.value !== draft.price) set({ price: edit.value });
            }}
            onBlur={() => setRefusal(null)}
            keyboardType="decimal-pad"
            placeholder={String(Math.floor(listed * 0.9))}
            placeholderTextColor={colors.line}
            selectionColor={colors.accent}
            maxFontSizeMultiplier={1.3}
            accessibilityLabel="Your price for each one, in cedis"
            style={[type.hero, styles.input, { color: wrong ? colors.danger : colors.foreground }]}
          />
        </View>
        <Txt variant="label" align="center" color={wrong ? "danger" : good ? "success" : "muted"} accessibilityLiveRegion="polite">
          {wrong ??
            (good
              ? `${sums.percent > 0 ? `${sums.percent}% less than` : "Just under"} the ${formatPrice(listed)} asked${draft.quantity > 1 ? `. ${formatMoney(sums.total)} for ${draft.quantity}` : ""}`
              : `The seller asks ${formatPrice(listed)}`)}
        </Txt>
        {showIdeas ? (
          <View style={styles.ideas}>
            {offerIdeas(listed).map((idea) => (
              <Chip key={idea} label={formatPrice(idea)} selected={amount === idea} onPress={() => set({ price: String(idea) })} />
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.quantity}>
        <View style={styles.words}>
          <Txt variant="subheading">How many?</Txt>
          <Txt variant="small" color="muted">
            The price will cover exactly this many.
          </Txt>
        </View>
        <QuantityStepper value={draft.quantity} max={Math.max(1, Math.min(stock || MAX_LINE_QUANTITY, MAX_LINE_QUANTITY))} onChange={(quantity) => set({ quantity })} />
      </View>

      <TextField
        label="Say something"
        hint="Optional"
        value={draft.message}
        onChangeText={(message) => set({ message })}
        placeholder="I'm buying three, can you help me?"
        maxLength={MOST_WORDS}
        multiline
        numberOfLines={2}
        containerStyle={styles.field}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fields: { gap: 24 },
  group: { gap: 12 },
  price: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 96, borderRadius: radius.xl, borderCurve: "continuous", paddingHorizontal: 20 },
  input: { minWidth: 90, flexShrink: 1, lineHeight: undefined, paddingVertical: 12 },
  ideas: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  field: { marginBottom: 0 },
  quantity: { flexDirection: "row", alignItems: "center", gap: 14 },
  words: { flex: 1, gap: 2 },
});
