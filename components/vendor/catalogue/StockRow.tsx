import { formatPrice, IconButton, Media, Txt } from "@/components/ui";
import Fonts from "@/constants/Fonts";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { VendorProduct } from "@/types/store";
import React, { memo, useEffect, useRef, useState } from "react";
import { StyleSheet, TextInput, useWindowDimensions, View } from "react-native";

/** Long enough that five taps on plus make one save. */
const SETTLE_MS = 900;

/** One product's count, changed by a tap or by typing it. */
export const StockRow = memo(function StockRow({
  product,
  note,
  onSave,
}: {
  product: VendorProduct;
  /** How fast it sells and what to order, when there are sales to go on. */
  note: string | null;
  onSave: (product: VendorProduct, stock: number) => Promise<boolean>;
}) {
  const { colors, isDark } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  // Beside the name there is no room left for the name itself.
  const stacked = width / fontScale < 360;
  const [draft, setDraft] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const waiting = useRef<number | null>(null);
  const latest = useRef({ product, onSave });
  useEffect(() => {
    latest.current = { product, onSave };
  });

  const save = async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const next = waiting.current;
    waiting.current = null;
    if (next === null || next === latest.current.product.stock) {
      if (next !== null) setDraft(null);
      return;
    }
    await latest.current.onSave(latest.current.product, next);
    // A tap made during the save has its own save coming.
    if (waiting.current === null) setDraft(null);
  };
  // Scrolling the row away must not lose a count that was still settling.
  const flush = useRef(save);
  useEffect(() => {
    flush.current = save;
  });
  useEffect(() => () => void flush.current(), []);

  const change = (next: number) => {
    waiting.current = Math.max(0, next);
    setDraft(String(Math.max(0, next)));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush.current(), SETTLE_MS);
  };

  const shown = draft === null ? product.stock : Number(draft || 0);
  const out = shown <= 0;
  const low = !out && shown <= 2;
  return (
    <View style={[styles.row, stacked && styles.stacked, { borderBottomColor: colors.line }]}>
      <Media source={product.imageUrl} name={product.name} style={styles.photo} />
      <View style={[styles.words, stacked && styles.wide]}>
        <Txt weight="medium" numberOfLines={2}>
          {product.name}
        </Txt>
        <Txt variant="small" color="muted" tabular>
          {formatPrice(product.price)}
        </Txt>
        {out || low ? (
          <Txt variant="small" weight="medium" color={out ? "danger" : "warning"}>
            {out ? "Out of stock" : "Running low"}
          </Txt>
        ) : null}
        {note ? (
          <Txt variant="small" color="muted" tabular>
            {note}
          </Txt>
        ) : null}
      </View>
      <View style={[styles.stepper, stacked && styles.under, { borderColor: colors.line, backgroundColor: colors.surface }]}>
        <IconButton icon="minus" label={`One less ${product.name}`} disabled={shown <= 0} onPress={() => change(shown - 1)} size={44} />
        <TextInput
          value={draft ?? String(product.stock)}
          onChangeText={(text) => {
            const digits = text.replace(/\D/g, "").slice(0, 6);
            if (timer.current) clearTimeout(timer.current);
            waiting.current = digits ? Number(digits) : null;
            setDraft(digits);
          }}
          onBlur={() => (waiting.current === null ? setDraft(null) : void save())}
          keyboardType="number-pad"
          returnKeyType="done"
          selectTextOnFocus
          accessibilityLabel={`Stock for ${product.name}`}
          selectionColor={colors.accent}
          keyboardAppearance={isDark ? "dark" : "light"}
          style={[styles.count, { color: colors.foreground }]}
        />
        <IconButton icon="plus" label={`One more ${product.name}`} onPress={() => change(shown + 1)} size={44} />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, paddingVertical: 14 },
  photo: { width: 52, height: 52, borderRadius: 10, alignSelf: "flex-start" },
  stacked: { flexWrap: "wrap" },
  wide: { flexBasis: 0, flexGrow: 1, minWidth: 180 },
  under: { marginLeft: 64 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  stepper: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: radius.md },
  count: { width: 44, height: 44, padding: 0, textAlign: "center", fontFamily: Fonts.title, fontSize: 16, fontVariant: ["tabular-nums"] },
});
