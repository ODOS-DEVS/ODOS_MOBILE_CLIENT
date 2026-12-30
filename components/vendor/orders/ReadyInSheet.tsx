import { Button, confirm, haptic, Press, Sheet, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useVendorOrderActions } from "@/hooks/useVendorOrderActions";
import type { VendorOrder } from "@/types/vendorOrder";
import { asksWhenReady, nextStep, READY_IN_CHOICES } from "@/utils/vendorOrderFulfillment";
import React, { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

type Asked = { orders: VendorOrder[]; after?: (stuck: string[]) => void };

/**
 * Takes orders to their next step. Accepting one asks when it will be packed first, and one tap
 * on a time answers and accepts together. Render `sheet` once on the screen.
 */
export function useNextStep() {
  const actions = useVendorOrderActions();
  const [asked, setAsked] = useState<Asked | null>(null);
  const [open, setOpen] = useState(false);

  const run = useCallback(
    async ({ orders, after }: Asked, readyIn?: number) => {
      if (orders.length > 1) after?.(await actions.advanceAll(orders, readyIn));
      else after?.((await actions.advance(orders[0], readyIn)) ? [] : [orders[0].id]);
    },
    [actions],
  );

  /** `after` hears which orders didn't move. */
  const go = useCallback(
    async (orders: VendorOrder[], after?: Asked["after"]) => {
      const next = orders.length ? nextStep(orders[0]) : null;
      if (!next) return;
      if (orders.some(asksWhenReady)) {
        setAsked({ orders, after });
        setOpen(true);
        return;
      }
      if (orders.length > 1) {
        const agreed = await confirm({
          title: `${next.label}: ${orders.length} orders?`,
          message: "They all move on together, and the customers are told.",
          confirmLabel: next.label,
        });
        if (!agreed) return;
      }
      await run({ orders, after });
    },
    [run],
  );

  const pick = (minutes?: number) => {
    setOpen(false);
    if (asked) void run(asked, minutes);
  };

  return { go, sheet: <ReadyInSheet orders={asked?.orders ?? []} open={open} onClose={() => setOpen(false)} onPick={pick} /> };
}

function ReadyInSheet({ orders, open, onClose, onPick }: { orders: VendorOrder[]; open: boolean; onClose: () => void; onPick: (minutes?: number) => void }) {
  const { colors } = useTheme();
  const accepting = orders[0]?.status === "pending";
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={orders.length > 1 ? `When will all ${orders.length} be ready?` : "When will it be ready?"}
      description={`One tap ${accepting ? "accepts" : "starts packing"}. Riders and the customer see this time.`}
      footer={<Button full variant="ghost" label={accepting ? "Accept without a time" : "Continue without a time"} onPress={() => onPick()} />}
    >
      <View style={styles.grid}>
        {READY_IN_CHOICES.map(({ minutes, label }) => {
          const [count, unit] = label.split(" ");
          return (
            <Press
              key={minutes}
              accessibilityLabel={`Ready in ${label}`}
              onPress={() => {
                haptic.press();
                onPick(minutes);
              }}
              style={[styles.tile, { backgroundColor: colors.surfaceMuted }]}
            >
              <Txt variant="display" tabular maxFontSizeMultiplier={1.3}>
                {count}
              </Txt>
              <Txt variant="label" color="muted" maxFontSizeMultiplier={1.4}>
                {unit}
              </Txt>
            </Press>
          );
        })}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { flexGrow: 1, flexBasis: "45%", minHeight: 104, borderRadius: radius.lg, borderCurve: "continuous", alignItems: "center", justifyContent: "center", paddingVertical: 14 },
});
