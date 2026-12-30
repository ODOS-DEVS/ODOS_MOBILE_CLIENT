import { Button, Icon, IconButton, Press, Sheet, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import React, { useState } from "react";
import { Platform, StyleSheet, View } from "react-native";

const show = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric" });

/** A day, optional, with a cross to take it off again. */
export function DateField({
  label,
  hint,
  value,
  onChange,
  minimumDate,
  endOfDay = false,
  errorMessage,
}: {
  label: string;
  hint?: string;
  value: string | null;
  onChange: (iso: string | null) => void;
  minimumDate?: Date;
  /** An end date runs to the last minute of the day chosen. */
  endOfDay?: boolean;
  errorMessage?: string;
}) {
  const { colors, isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(new Date());

  const save = (date: Date) => {
    const chosen = new Date(date);
    if (endOfDay) chosen.setHours(23, 59, 59, 0);
    else chosen.setHours(0, 0, 0, 0);
    onChange(chosen.toISOString());
  };
  const start = () => {
    const first = value ? new Date(value) : (minimumDate ?? new Date());
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: first,
        mode: "date",
        minimumDate,
        onChange: (event, date) => {
          if (event.type === "set" && date) save(date);
        },
      });
      return;
    }
    setDay(first);
    setOpen(true);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.label}>
        <Txt variant="label">{label}</Txt>
        {hint ? (
          <Txt variant="small" color="muted">
            {hint}
          </Txt>
        ) : null}
      </View>
      <View style={[styles.box, { backgroundColor: colors.surface, borderColor: errorMessage ? colors.danger : colors.line }]}>
        <Press onPress={start} sink={0.99} accessibilityLabel={`${label}, ${value ? show(value) : "no date"}`} style={styles.value}>
          <Icon name="calendar" size={18} color={colors.muted} />
          <Txt color={value ? "foreground" : "muted"}>{value ? show(value) : "No date"}</Txt>
        </Press>
        {value ? <IconButton icon="x" label={`Take off ${label.toLowerCase()}`} onPress={() => onChange(null)} size={44} /> : null}
      </View>
      {errorMessage ? (
        <Txt variant="small" color="danger" accessibilityLiveRegion="polite">
          {errorMessage}
        </Txt>
      ) : null}
      {Platform.OS === "ios" ? (
        <Sheet
          open={open}
          onClose={() => setOpen(false)}
          title={label}
          footer={
            <Button
              label="Choose this day"
              size="lg"
              onPress={() => {
                save(day);
                setOpen(false);
              }}
            />
          }
        >
          <DateTimePicker
            value={day}
            mode="date"
            display="inline"
            minimumDate={minimumDate}
            accentColor={colors.accent}
            themeVariant={isDark ? "dark" : "light"}
            onChange={(_, date) => date && setDay(date)}
          />
        </Sheet>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6, marginBottom: 16 },
  label: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  box: { flexDirection: "row", alignItems: "center", minHeight: 56, borderWidth: 2, borderCurve: "continuous", borderRadius: radius.md, paddingLeft: 16 },
  value: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48 },
});
