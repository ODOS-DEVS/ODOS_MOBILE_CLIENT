import { formatMoney, haptic, Icon, Media, Press, Txt, type IconName } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { changeSince, plural, share, WEEKDAYS } from "@/utils/sellerFigures";
import { VENDOR_ORDER_STATUS_LABELS } from "@/utils/vendorOrderFulfillment";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** Keeps the last period's figures readable, but quiet, while the next one loads. */
export function Dimmed({ stale, children, gap }: { stale: boolean; children: React.ReactNode; gap?: number }) {
  return (
    <View style={{ opacity: stale ? 0.5 : 1, gap }} aria-busy={stale}>
      {children}
    </View>
  );
}

/** A question a seller asks, answered in words first and shown underneath. */
export function Answer({ question, answer, children }: { question: string; answer: string; children?: React.ReactNode }) {
  return (
    <View style={styles.answer}>
      <View style={styles.asked}>
        <Txt variant="label" color="muted">
          {question}
        </Txt>
        <Txt variant="heading">{answer}</Txt>
      </View>
      {children}
    </View>
  );
}

/** The week as seven columns. Touch one to read it; the best day stands out until then. */
export function WeekColumns({ days }: { days: { weekday: number; sales: number; orders: number }[] }) {
  const { colors } = useTheme();
  const [picked, setPicked] = useState<number | null>(null);
  const week = WEEKDAYS.map((name, weekday) => ({ name, sales: 0, orders: 0, ...days.find((day) => day.weekday === weekday) }));
  const most = Math.max(...week.map((day) => day.sales));
  const shown = picked ?? week.findIndex((day) => day.sales === most);
  return (
    <View style={styles.weekWrap}>
      <View style={styles.week}>
        {week.map((day, index) => (
          <Press
            key={day.name}
            onPress={() => {
              haptic.tap();
              setPicked(index);
            }}
            accessibilityLabel={`${day.name}, ${formatMoney(day.sales)}, ${plural(day.orders, "order")}`}
            accessibilityState={{ selected: index === shown }}
            style={styles.weekday}
          >
            <View style={styles.weekBar}>
              <View
                style={[
                  styles.weekFill,
                  { height: day.sales > 0 && most > 0 ? Math.max(4, (day.sales / most) * 104) : 2, backgroundColor: day.sales > 0 ? colors.chart1 : colors.chartGrid, opacity: index === shown || !day.sales ? 1 : 0.42 },
                ]}
              />
            </View>
            <Txt variant="caption" weight={index === shown ? "bold" : "medium"} color={index === shown ? "foreground" : "muted"} maxFontSizeMultiplier={1.2}>
              {day.name.slice(0, 3)}
            </Txt>
          </Press>
        ))}
      </View>
      <Txt variant="label" weight="regular" color="muted" accessibilityLiveRegion="polite" tabular>
        {`${week[shown].name}s brought ${formatMoney(week[shown].sales)} from ${plural(week[shown].orders, "order")}.`}
      </Txt>
    </View>
  );
}

/** One headline figure. Two sit side by side, divided by space and not by boxes. */
export function Figure({
  label,
  value,
  note,
  current,
  previous,
  tone,
  onPress,
}: {
  label: string;
  value: string;
  note?: string;
  current?: number | null;
  previous?: number | null;
  tone?: "warning" | "danger" | "success";
  onPress?: () => void;
}) {
  const change = changeSince(current, previous);
  const { colors } = useTheme();
  const body = (
    <>
      <Txt variant="small" color="muted">
        {label}
      </Txt>
      <Txt variant="heading" tabular color={tone ?? "foreground"} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
        {value}
      </Txt>
      {change ? (
        <View style={styles.change}>
          {change.direction !== 0 ? (
            <Icon name={change.direction > 0 ? "trending-up" : "trending-down"} size={14} color={change.direction > 0 ? colors.success : colors.danger} />
          ) : null}
          <Txt variant="small" weight="medium" tabular color={change.direction > 0 ? "success" : change.direction < 0 ? "danger" : "muted"}>
            {change.label}
          </Txt>
        </View>
      ) : null}
      {note ? (
        <Txt variant="small" color="muted">
          {note}
        </Txt>
      ) : null}
    </>
  );
  const spoken = [label, value, change ? `${change.label} on the period before` : null, note].filter(Boolean).join(", ");
  return onPress ? (
    <Press onPress={onPress} sink={0.98} accessibilityLabel={spoken} style={styles.figure}>
      {body}
    </Press>
  ) : (
    <View accessible accessibilityLabel={spoken} style={styles.figure}>
      {body}
    </View>
  );
}

export function FigureGrid({ children }: { children: React.ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

/** Where orders stand. Words carry the status; the bar only shows how much of the whole each one is. */
export function OrderPipeline({ byStatus }: { byStatus: Record<string, number> }) {
  const { colors } = useTheme();
  const steps = Object.entries(VENDOR_ORDER_STATUS_LABELS).map(([status, label]) => ({ status, label, count: byStatus[status] ?? 0 }));
  const total = steps.reduce((sum, step) => sum + step.count, 0);
  if (total === 0) return <Txt color="muted">No orders placed in this period.</Txt>;
  return (
    <View style={styles.bars}>
      {steps
        .filter((step) => step.count > 0)
        .map((step) => (
          <Bar
            key={step.status}
            label={step.label}
            value={String(step.count)}
            fraction={step.count / total}
            color={step.status === "cancelled" ? colors.danger : colors.chart1}
          />
        ))}
    </View>
  );
}

export function Bar({ label, value, note, fraction, color, icon }: { label: string; value: string; note?: string; fraction: number; color?: string; icon?: IconName }) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityLabel={[label, value, note].filter(Boolean).join(", ")} style={styles.bar}>
      <View style={styles.barWords}>
        {icon ? <Icon name={icon} size={16} color={colors.muted} /> : null}
        <Txt variant="label" weight="regular" style={styles.fill} numberOfLines={1}>
          {label}
        </Txt>
        <Txt variant="label" weight="semibold" tabular>
          {value}
        </Txt>
      </View>
      <View style={[styles.track, { width: `${Math.max(1, Math.min(100, fraction * 100))}%`, backgroundColor: color ?? colors.chart1 }]} />
      {note ? (
        <Txt variant="small" color="muted" tabular>
          {note}
        </Txt>
      ) : null}
    </View>
  );
}

/** A product with what it sold. */
export function SoldProduct({
  name,
  imageUrl,
  revenue,
  facts,
  part,
  whole,
}: {
  name: string;
  imageUrl: string | null;
  revenue: string;
  facts: string[];
  part: number;
  whole: number;
}) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityLabel={[name, revenue, ...facts].join(", ")} style={styles.product}>
      <Media source={imageUrl} name={name} style={styles.photo} />
      <View style={styles.fill}>
        <View style={styles.barWords}>
          <Txt variant="label" numberOfLines={2} style={styles.fill}>
            {name}
          </Txt>
          <Txt variant="label" weight="semibold" tabular>
            {revenue}
          </Txt>
        </View>
        <View style={[styles.track, { width: `${Math.max(1, whole > 0 ? (part / whole) * 100 : 0)}%`, backgroundColor: colors.chart1 }]} />
        <Txt variant="small" color="muted" tabular>
          {[...facts, whole > 0 ? `${share(part, whole)} of sales` : null].filter(Boolean).join(", ")}
        </Txt>
      </View>
    </View>
  );
}

export const orders = (count: number) => plural(count, "order");

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0, gap: 5 },
  answer: { gap: 18 },
  asked: { gap: 4 },
  weekWrap: { gap: 10 },
  week: { flexDirection: "row", gap: 4 },
  weekday: { flex: 1, alignItems: "center", gap: 6, minHeight: 48 },
  weekBar: { height: 104, alignSelf: "stretch", alignItems: "center", justifyContent: "flex-end" },
  weekFill: { width: "100%", maxWidth: 28, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  grid: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 22 },
  figure: { flexGrow: 1, flexBasis: "44%", minWidth: 130, gap: 2 },
  change: { flexDirection: "row", alignItems: "center", gap: 4 },
  bars: { gap: 14 },
  bar: { gap: 6 },
  barWords: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  track: { height: 6, borderTopRightRadius: 3, borderBottomRightRadius: 3 },
  product: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  photo: { width: 48, height: 48, borderRadius: 10 },
});
