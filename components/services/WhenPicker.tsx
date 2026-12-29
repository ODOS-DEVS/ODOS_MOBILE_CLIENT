import { Chip, haptic, Press, Skeleton, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { BookingSlot } from "@/types/service";
import { dayLabel, fromDay, timeLabel } from "@/utils/bookingDays";
import { problemText } from "@/utils/problemText";
import React from "react";
import { FlatList, StyleSheet, View } from "react-native";

const DAY_WIDTH = 60;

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
            style={[styles.day, { borderColor: picked ? colors.foreground : colors.line, backgroundColor: picked ? colors.foreground : colors.surface }]}
          >
            <Txt variant="small" color={picked ? "background" : "muted"} maxFontSizeMultiplier={1.2}>
              {date.toLocaleDateString("en-GB", { weekday: "short" })}
            </Txt>
            <Txt variant="subheading" color={picked ? "background" : "foreground"} tabular maxFontSizeMultiplier={1.2}>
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
}: {
  day: string;
  times: BookingSlot[] | undefined;
  isLoading: boolean;
  error: unknown;
  value: string | null;
  onChange: (startAt: string) => void;
  onRetry: () => void;
}) {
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
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} width={76} height={40} />
        ))}
      </View>
    );
  }
  if (!times.length) {
    return (
      <Txt variant="label" weight="regular" color="muted" accessibilityLiveRegion="polite">
        {`Nothing free on ${dayLabel(day)}. Try another day.`}
      </Txt>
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
              <Chip key={slot.startAt} label={timeLabel(slot.startAt)} selected={slot.startAt === value} onPress={() => onChange(slot.startAt)} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  day: { width: DAY_WIDTH, minHeight: 78, borderWidth: 1, borderRadius: radius.lg, alignItems: "center", justifyContent: "center", paddingVertical: 6 },
  answer: { gap: 10, alignItems: "flex-start" },
  groups: { gap: 14 },
  group: { gap: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
