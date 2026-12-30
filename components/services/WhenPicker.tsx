import { Button, Chip, haptic, Press, Skeleton, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { BookingSlot } from "@/types/service";
import { dayLabel, fromDay, timeLabel } from "@/utils/bookingDays";
import { problemText } from "@/utils/problemText";
import React from "react";
import { FlatList, StyleSheet, View } from "react-native";

const DAY_WIDTH = 68;

export function DayStrip({ days, value, onChange, inset }: { days: string[]; value: string | null; onChange: (day: string) => void; inset: number }) {
  const { colors } = useTheme();
  return (
    <FlatList
      horizontal
      data={days}
      keyExtractor={(day) => day}
      showsHorizontalScrollIndicator={false}
      initialNumToRender={10}
      getItemLayout={(_, index) => ({ length: DAY_WIDTH + 8, offset: (DAY_WIDTH + 8) * index, index })}
      accessibilityRole="radiogroup"
      style={{ marginHorizontal: -inset }}
      contentContainerStyle={{ paddingHorizontal: inset, gap: 8 }}
      renderItem={({ item, index }) => {
        const date = fromDay(item);
        const picked = item === value;
        // The month is said where it starts, so a long strip still reads.
        const month = index === 0 || date.getDate() === 1;
        return (
          <Press
            onPress={() => {
              haptic.tap();
              onChange(item);
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: picked }}
            accessibilityLabel={date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
            style={[styles.day, { backgroundColor: picked ? colors.foreground : colors.surfaceMuted }]}
          >
            <Txt variant="small" weight="semibold" color={picked ? "background" : "muted"} maxFontSizeMultiplier={1.2}>
              {dayLabel(item) === "Today" ? "Today" : date.toLocaleDateString("en-GB", { weekday: "short" })}
            </Txt>
            <Txt variant="heading" accessibilityRole="none" weight="extrabold" color={picked ? "background" : "foreground"} tabular maxFontSizeMultiplier={1.2}>
              {date.getDate()}
            </Txt>
            <Txt variant="caption" color={picked ? "background" : "muted"} maxFontSizeMultiplier={1.2}>
              {month || picked ? date.toLocaleDateString("en-GB", { month: "short" }) : " "}
            </Txt>
          </Press>
        );
      }}
    />
  );
}

const PARTS = [
  { label: "Morning", until: 12 },
  { label: "Afternoon", until: 17 },
  { label: "Evening", until: 24 },
];

/** The free times on a day, by part of the day. */
export function TimeGrid({
  day,
  times,
  isLoading,
  error,
  value,
  onChange,
  onRetry,
  onNextDay,
}: {
  day: string;
  times: BookingSlot[] | undefined;
  isLoading: boolean;
  error: unknown;
  value: string | null;
  onChange: (startAt: string) => void;
  onRetry: () => void;
  /** Offers the day after when this one is full. */
  onNextDay?: () => void;
}) {
  const { colors } = useTheme();
  if (error) {
    return (
      <View style={styles.answer}>
        <Txt variant="label" weight="regular" color="danger">
          {problemText(error, "We couldn’t load times for that day.")}
        </Txt>
        <Chip icon="refresh-cw" label="Try again" onPress={onRetry} />
      </View>
    );
  }
  if (isLoading || !times) {
    return (
      <View accessibilityLabel="Checking availability" accessibilityLiveRegion="polite" style={styles.chips}>
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <Skeleton key={index} height={56} round={radius.md} style={styles.time} />
        ))}
      </View>
    );
  }
  if (!times.length) {
    return (
      <View style={[styles.full, { backgroundColor: colors.surfaceMuted }]}>
        <Txt weight="semibold" accessibilityLiveRegion="polite" style={styles.grow}>
          {`Nothing free on ${dayLabel(day).replace(/^To/, "to")}.`.replace("on to", "to")}
        </Txt>
        {onNextDay ? <Button size="sm" label="Try the next day" onPress={onNextDay} /> : null}
      </View>
    );
  }
  const groups = PARTS.map((part, index) => ({
    label: part.label,
    times: times.filter((slot) => {
      const hour = new Date(slot.startAt).getHours();
      return hour < part.until && hour >= (PARTS[index - 1]?.until ?? 0);
    }),
  })).filter((group) => group.times.length);
  return (
    <View style={styles.groups}>
      {groups.map((group) => (
        <View key={group.label} style={styles.group}>
          <Txt variant="small" color="muted">
            {group.label}
          </Txt>
          <View style={styles.chips}>
            {group.times.map((slot) => (
              <Press
                key={slot.startAt}
                sink={0.94}
                onPress={() => {
                  haptic.tap();
                  onChange(slot.startAt);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: slot.startAt === value }}
                accessibilityLabel={timeLabel(slot.startAt)}
                style={[styles.time, { backgroundColor: slot.startAt === value ? colors.foreground : colors.surfaceMuted }]}
              >
                <Txt weight="bold" tabular color={slot.startAt === value ? "background" : "foreground"} maxFontSizeMultiplier={1.4}>
                  {timeLabel(slot.startAt)}
                </Txt>
              </Press>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  day: { width: DAY_WIDTH, minHeight: 94, borderRadius: radius.lg, borderCurve: "continuous", gap: 1, alignItems: "center", justifyContent: "center", paddingVertical: 6 },
  answer: { gap: 10, alignItems: "flex-start" },
  groups: { gap: 22 },
  group: { gap: 10 },
  // Three to a row, whatever the width.
  time: { flexGrow: 1, flexBasis: "30%", maxWidth: "32%", minHeight: 56, borderRadius: radius.md, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  full: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, borderRadius: radius.lg, padding: 16 },
  grow: { flexGrow: 1, flexShrink: 1 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
