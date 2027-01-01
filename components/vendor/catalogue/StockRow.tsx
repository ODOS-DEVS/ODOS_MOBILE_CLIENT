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
  onSave: (product: VendorProduct, stock: number, stockWas: number) => Promise<boolean>;
}) {
  const { width, fontScale } = useWindowDimensions();
  // Beside the name there is no room left for the name itself.
  const stacked = width / fontScale < 360;
  const [draft, setDraft] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const waiting = useRef<number | null>(null);
  /** The count the next one replaces: what was on screen when the change began. */
  const from = useRef<number | null>(null);
  const sending = useRef(Promise.resolve(true));
  const latest = useRef({ product, onSave });
  useEffect(() => {
    latest.current = { product, onSave };
  });

  const save = async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const next = waiting.current;
    waiting.current = null;
    if (next === null) return;
    const was = from.current ?? latest.current.product.stock;
    if (next === was) {
      rest();
      return;
    }
    from.current = next;
    // One after another, because each is checked against the one before.
    sending.current = sending.current.then((saved) => saved && latest.current.onSave(latest.current.product, next, was));
    if (!(await sending.current)) {
      sending.current = Promise.resolve(true);
      rest();
    } else if (waiting.current === null && from.current === next) rest();
  };
  /** Back to the shop's own count. */
  const rest = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    waiting.current = null;
    from.current = null;
    setDraft(null);
  };
  // Scrolling the row away must not lose a count that was still settling.
  const flush = useRef(save);
  useEffect(() => {
    flush.current = save;
  });
  useEffect(() => () => void flush.current(), []);

  const change = (next: number) => {
    from.current ??= product.stock;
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
        <Txt variant="label" numberOfLines={3}>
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
          from.current ??= product.stock;
          waiting.current = digits ? Number(digits) : null;
          setDraft(digits);
        }}
        onBlur={() => void (waiting.current === null ? (draft === "" ? rest() : undefined) : save())}
        style={stacked ? styles.under : undefined}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11 },
  photo: { width: 56, height: 56, borderRadius: radius.md, alignSelf: "flex-start" },
  stacked: { flexWrap: "wrap" },
  wide: { flexBasis: 0, flexGrow: 1, minWidth: 180 },
  under: { marginLeft: 68 },
  words: { flex: 1, minWidth: 0, gap: 2 },
});
