import { Button, Icon, Press, Rule, Sheet, Txt, haptic } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { formatTimeLabel, getDayLabel, type BusinessHoursMap } from "@/utils/storeHours";
import React, { useState } from "react";
import { FlatList, StyleSheet, Switch, View } from "react-native";

const DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
type Day = (typeof DAYS)[number];
type Edge = "open" | "close";

const HALF_HOURS = Array.from(
  { length: 48 },
  (_, index) => `${String(Math.floor(index / 2)).padStart(2, "0")}:${index % 2 ? "30" : "00"}`,
);
const ROW = 50;

/** Opening hours for the week. Times are picked, so none can be typed wrong. */
export default function StoreHoursEditor({ value, onChange }: { value: BusinessHoursMap; onChange: (next: BusinessHoursMap) => void }) {
  const { colors } = useTheme();
  const [picking, setPicking] = useState<{ day: Day; edge: Edge } | null>(null);

  const entry = (day: Day) => value[day] ?? { open: "09:00", close: "17:00", closed: true };
  const change = (day: Day, patch: Partial<{ open: string; close: string; closed: boolean }>) =>
    onChange({ ...value, [day]: { ...entry(day), ...patch } });

  const current = picking ? entry(picking.day)[picking.edge] : undefined;
  // A time saved elsewhere, such as 08:15, stays in the list.
  const times = current && !HALF_HOURS.includes(current) ? [...HALF_HOURS, current].sort() : HALF_HOURS;

  return (
    <View>
      {DAYS.map((day) => {
        const hours = entry(day);
        const name = getDayLabel(day);
        return (
          <View key={day}>
            <View style={styles.row}>
              <Txt weight="medium" style={styles.day}>
                {name}
              </Txt>
              <Txt variant="small" color="muted">
                {hours.closed ? "Closed" : "Open"}
              </Txt>
              <Switch
                value={!hours.closed}
                accessibilityLabel={`Open on ${name}`}
                onValueChange={(open) => {
                  haptic.tap();
                  change(day, { closed: !open, open: hours.open || "09:00", close: hours.close || "17:00" });
                }}
                trackColor={{ false: colors.line, true: colors.accent }}
                thumbColor={colors.onImage}
                ios_backgroundColor={colors.line}
              />
            </View>
            {hours.closed ? null : (
              <View style={styles.times}>
                {(["open", "close"] as const).map((edge) => (
                  <Press
                    key={edge}
                    onPress={() => setPicking({ day, edge })}
                    accessibilityLabel={`${name} ${edge === "open" ? "opening" : "closing"} time, ${formatTimeLabel(hours[edge]) || "not set"}`}
                    style={[styles.time, { borderColor: hours[edge] ? colors.line : colors.danger, backgroundColor: colors.surface }]}
                  >
                    <Txt variant="small" color="muted">
                      {edge === "open" ? "From" : "To"}
                    </Txt>
                    <Txt variant="label" tabular style={styles.timeValue}>
                      {formatTimeLabel(hours[edge]) || "Set"}
                    </Txt>
                    <Icon name="chevron-down" size={16} color={colors.muted} />
                  </Press>
                ))}
              </View>
            )}
            {day === "sunday" ? null : <Rule />}
          </View>
        );
      })}
      <Button
        label="Use Monday’s hours every day"
        variant="outline"
        icon="copy"
        style={styles.copy}
        onPress={() => {
          const monday = entry("monday");
          onChange(Object.fromEntries(DAYS.map((day) => [day, { ...monday }])));
        }}
      />

      <Sheet
        open={picking !== null}
        onClose={() => setPicking(null)}
        title={picking ? `${getDayLabel(picking.day)} ${picking.edge === "open" ? "opening" : "closing"} time` : ""}
        scroll={false}
      >
        <FlatList
          data={times}
          keyExtractor={(time) => time}
          getItemLayout={(_, index) => ({ length: ROW, offset: ROW * index, index })}
          initialScrollIndex={Math.max(0, times.indexOf(current ?? "09:00") - 2)}
          renderItem={({ item }) => (
            <Press
              onPress={() => {
                if (!picking) return;
                haptic.tap();
                change(picking.day, { [picking.edge]: item });
                setPicking(null);
              }}
              sink={0.99}
              accessibilityState={{ selected: item === current }}
              style={styles.option}
            >
              <Txt tabular weight={item === current ? "semibold" : "regular"} style={styles.day}>
                {formatTimeLabel(item)}
              </Txt>
              {item === current ? <Icon name="check" size={20} color={colors.accentInk} /> : null}
            </Press>
          )}
        />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52 },
  day: { flex: 1 },
  times: { flexDirection: "row", gap: 10, paddingBottom: 12 },
  time: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6, minHeight: 48, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 12 },
  timeValue: { flex: 1 },
  copy: { marginTop: 8, alignSelf: "flex-start" },
  option: { flexDirection: "row", alignItems: "center", height: ROW, paddingHorizontal: 20 },
});
