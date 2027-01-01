import { Chip, IconButton, TextField } from "@/components/ui";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** Short answers typed one at a time, each kept as a chip that can be taken off again. */
export function ListField({
  label,
  help,
  placeholder,
  values,
  most,
  onChange,
  errorMessage,
  optional = false,
  maxLength = 120,
}: {
  label: string;
  help?: string;
  placeholder: string;
  values: string[];
  most: number;
  onChange: (next: string[]) => void;
  errorMessage?: string;
  optional?: boolean;
  maxLength?: number;
}) {
  const [text, setText] = useState("");
  const full = values.length >= most;
  const add = () => {
    // A list typed with commas is taken as the list it is.
    const next = [...values];
    for (const part of text.split(",")) {
      const value = part.trim();
      if (value && next.length < most && !next.some((kept) => kept.toLowerCase() === value.toLowerCase())) next.push(value);
    }
    if (next.length !== values.length) onChange(next);
    setText("");
  };
  return (
    <View style={styles.list}>
      <TextField
        label={label}
        hint={optional ? "Optional" : undefined}
        value={text}
        onChangeText={setText}
        onSubmitEditing={add}
        // Left in the box, it would be lost when the form is saved.
        onBlur={add}
        submitBehavior="submit"
        returnKeyType="done"
        editable={!full}
        maxLength={maxLength}
        placeholder={full ? `That is all ${most}` : placeholder}
        helperText={help}
        errorMessage={errorMessage}
        containerStyle={styles.flush}
        trailing={text.trim() ? <IconButton icon="plus" label={`Add ${text.trim()}`} onPress={add} size={40} /> : undefined}
      />
      {values.length ? (
        <View style={styles.chips}>
          {values.map((value) => (
            <Chip key={value} label={value} selected onRemove={() => onChange(values.filter((kept) => kept !== value))} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  flush: { marginBottom: 0 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
