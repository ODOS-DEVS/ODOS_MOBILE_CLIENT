import { Button, Icon, Press, Sheet, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { formatBirthDateForDisplay, getDefaultBirthDate, MIN_BIRTH_YEAR } from "@/utils/dateOfBirth";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import React, { useState } from "react";
import { Platform, StyleSheet, View } from "react-native";

/** A birthday, with the phone's own wheel or calendar. */
export function BirthDateField({ value, onChange }: { value: Date | null; onChange: (value: Date) => void }) {
  const { colors, isDark } = useTheme();
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(() => getDefaultBirthDate(value));
  const limits = { minimumDate: new Date(MIN_BIRTH_YEAR, 0, 1), maximumDate: new Date() };

  const start = () => {
    const first = getDefaultBirthDate(value);
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: first,
        mode: "date",
        ...limits,
        onChange: (event, date) => {
          if (event.type === "set" && date) onChange(date);
        },
      });
      return;
    }
    setDay(first);
    setOpen(true);
  };

  const shown = value ? formatBirthDateForDisplay(value) : "Choose a date";
  return (
    <View style={styles.wrap}>
      <Txt variant="label">Date of birth</Txt>
      <Press
        onPress={start}
        sink={0.99}
        accessibilityLabel={`Date of birth, ${shown}`}
        style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.line }]}
      >
        <Icon name="calendar" size={18} color={colors.muted} />
        <Txt color={value ? "foreground" : "muted"}>{shown}</Txt>
      </Press>
      {Platform.OS === "ios" ? (
        <Sheet
          open={open}
          onClose={() => setOpen(false)}
          title="Date of birth"
          footer={
            <Button
              size="lg"
              full
              label="Choose this date"
              onPress={() => {
                onChange(day);
                setOpen(false);
              }}
            />
          }
        >
          <DateTimePicker
            value={day}
            mode="date"
            display="spinner"
            {...limits}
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
  box: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56, borderWidth: 2, borderRadius: radius.md, paddingHorizontal: 14 },
});
