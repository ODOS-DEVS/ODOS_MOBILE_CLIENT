import { formatPrice, Media, Txt } from "@/components/ui";
import { CountStepper } from "@/components/vendor/catalogue/CountStepper";
import { radius } from "@/constants/theme";
import type { VendorProduct } from "@/types/store";
import React, { memo, useEffect, useRef, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";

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
    <View style={[styles.row, stacked && styles.stacked]}>
      <Media source={product.imageUrl} name={product.name} style={styles.photo} />
      <View style={[styles.words, stacked && styles.wide]}>
        <Txt weight="semibold" numberOfLines={3}>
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
      <CountStepper
        name={product.name}
        text={draft ?? String(product.stock)}
        onStep={change}
        onType={(digits) => {
          if (timer.current) clearTimeout(timer.current);
          waiting.current = digits ? Number(digits) : null;
          setDraft(digits);
        }}
        onBlur={() => (waiting.current === null ? setDraft(null) : void save())}
        style={stacked ? styles.under : undefined}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11 },
  photo: { width: 60, height: 60, borderRadius: radius.md, alignSelf: "flex-start" },
  stacked: { flexWrap: "wrap" },
  wide: { flexBasis: 0, flexGrow: 1, minWidth: 180 },
  under: { marginLeft: 72 },
  words: { flex: 1, minWidth: 0, gap: 2 },
});
