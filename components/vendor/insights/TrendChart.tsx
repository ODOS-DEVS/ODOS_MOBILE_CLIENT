import { formatMoney, haptic, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { SalesPoint } from "@/services/sellerInsightsService";
import { plural, shortNumber } from "@/utils/sellerFigures";
import React, { useMemo, useState } from "react";
import { StyleSheet, View, type GestureResponderEvent } from "react-native";

const HEIGHT = 168;
const dayName = (iso: string, long = false) =>
  new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("en-GB", long ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "short" });

/** A round number at or above the tallest bar, so the axis reads 500 and not 487. */
function niceTop(max: number) {
  if (max <= 4) return 4;
  const size = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 2.5, 5, 10].map((step) => step * size).find((step) => step >= max) ?? max;
}

/** Sales or orders per day. Touch and slide to read one day; the line above always says which. */
export function TrendChart({ points, metric }: { points: SalesPoint[]; metric: "sales" | "orders" }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  // Ninety bars don't fit a phone, so longer periods are read by the week.
  const bars = useMemo(() => {
    const size = points.length > 45 ? 7 : 1;
    const grouped: { date: string; value: number; days: number }[] = [];
    // Counted from the newest day, so the last bar is always a full week.
    for (let end = points.length; end > 0; end -= size) {
      const days = points.slice(Math.max(0, end - size), end);
      grouped.unshift({ date: days[0].date, days: days.length, value: days.reduce((sum, day) => sum + day[metric], 0) });
    }
    return grouped;
  }, [metric, points]);

  const say = (value: number) => (metric === "sales" ? formatMoney(value) : plural(value, "order"));
  const max = Math.max(0, ...bars.map((bar) => bar.value));
  if (max === 0) return <Txt color="muted">{metric === "sales" ? "No sales in this period yet." : "No orders in this period yet."}</Txt>;

  const top = niceTop(max);
  const slot = width / bars.length;
  const best = bars.findIndex((bar) => bar.value === max);
  const shown = picked !== null && bars[picked] ? picked : best;
  const bar = bars[shown];
  const when = bar.days > 1 ? `the week from ${dayName(bar.date)}` : dayName(bar.date, true);

  const pick = (event: GestureResponderEvent) => {
    if (!slot) return;
    const index = Math.max(0, Math.min(bars.length - 1, Math.floor(event.nativeEvent.locationX / slot)));
    if (index !== picked) {
      haptic.tap();
      setPicked(index);
    }
  };

  return (
    <View style={styles.wrap}>
      <Txt variant="label" weight="regular" color="muted" accessibilityLiveRegion="polite">
        <Txt variant="label" weight="semibold" tabular>
          {say(bar.value)}
        </Txt>
        {` on ${when}${picked === null ? ", the best day here" : ""}`}
      </Txt>
      <View style={styles.row}>
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={`${metric === "sales" ? "Revenue" : "Orders"} per ${bar.days > 1 ? "week" : "day"}. The most was ${say(max)} on ${dayName(bars[best].date, true)}.`}
          style={[styles.plot, { borderColor: colors.chartGrid }]}
          onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onMoveShouldSetResponder={() => true}
          onResponderTerminationRequest={() => true}
          onResponderGrant={pick}
          onResponderMove={pick}
        >
          <View pointerEvents="none" style={[styles.half, { backgroundColor: colors.chartGrid }]} />
          {bars.map((entry, index) => (
            <View key={entry.date} pointerEvents="none" style={styles.slot}>
              <View
                style={{
                  width: Math.min(24, Math.max(2, slot - 2)),
                  height: entry.value > 0 ? Math.max(3, (entry.value / top) * HEIGHT) : 0,
                  borderTopLeftRadius: Math.min(4, slot / 3),
                  borderTopRightRadius: Math.min(4, slot / 3),
                  backgroundColor: colors.chart1,
                  opacity: index === shown ? 1 : 0.42,
                }}
              />
            </View>
          ))}
        </View>
        <View style={styles.axis} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {[top, top / 2, 0].map((mark) => (
            <Txt key={mark} variant="caption" color="muted" tabular maxFontSizeMultiplier={1.2}>
              {shortNumber(mark)}
            </Txt>
          ))}
        </View>
      </View>
      <View style={styles.dates}>
        <Txt variant="caption" color="muted">
          {dayName(bars[0].date)}
        </Txt>
        <Txt variant="caption" color="muted">
          {dayName(points[points.length - 1].date)}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  row: { flexDirection: "row", gap: 8 },
  plot: { flex: 1, height: HEIGHT, flexDirection: "row", alignItems: "flex-end", borderTopWidth: 1, borderBottomWidth: 1 },
  half: { position: "absolute", left: 0, right: 0, top: "50%", height: 1 },
  slot: { flex: 1, alignItems: "center", justifyContent: "flex-end", height: "100%" },
  axis: { height: HEIGHT, justifyContent: "space-between", minWidth: 28 },
  dates: { flexDirection: "row", justifyContent: "space-between", marginRight: 36 },
});
