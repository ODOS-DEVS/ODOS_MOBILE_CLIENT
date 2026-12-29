import { Segmented, TextField } from "@/components/ui";
import { durationMinutes, type DurationDraft } from "@/utils/serviceDuration";
import React from "react";
import { StyleSheet, View } from "react-native";

/** How long a job takes, in hours or in working days of eight hours. */
export function DurationField({ label, value, onChange, helperText }: { label: string; value: DurationDraft; onChange: (next: DurationDraft) => void; helperText?: string }) {
  const bad = durationMinutes(value) === undefined;
  return (
    <View style={styles.row}>
      <TextField
        label={label}
        hint="Optional"
        value={value.text}
        onChangeText={(text) => onChange({ ...value, text })}
        keyboardType="decimal-pad"
        maxLength={5}
        placeholder={value.unit === "days" ? "2" : "3"}
        helperText={helperText ?? (value.unit === "days" ? "A working day is 8 hours." : undefined)}
        errorMessage={bad ? "Enter a number, such as 2.5." : undefined}
        containerStyle={styles.field}
      />
      <Segmented
        options={[
          { value: "hours", label: "Hours" },
          { value: "days", label: "Days" },
        ]}
        value={value.unit}
        onChange={(unit) => onChange({ ...value, unit })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: 10 },
  field: { marginBottom: 0 },
});
