import { Chip, IconButton, TextField, Txt } from "@/components/ui";
import { addOptions } from "@/utils/productForm";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** Colours or sizes: tap a common one, or type your own. */
export function OptionsEditor({
  label,
  placeholder,
  values,
  suggestions,
  onChange,
  errorMessage,
}: {
  label: string;
  placeholder: string;
  values: string[];
  suggestions: readonly string[];
  onChange: (next: string[]) => void;
  errorMessage?: string;
}) {
  const [text, setText] = useState("");
  const chosen = new Set(values.map((value) => value.toLowerCase()));
  const add = () => {
    if (text.trim()) onChange(addOptions(values, text));
    setText("");
  };
  return (
    <View style={styles.wrap}>
      <TextField
        label={label}
        hint="Optional"
        value={text}
        onChangeText={setText}
        onSubmitEditing={add}
        // Left in the box, a typed colour would be lost by the save.
        onBlur={add}
        submitBehavior="submit"
        placeholder={placeholder}
        errorMessage={errorMessage}
        autoCapitalize="words"
        returnKeyType="done"
        containerStyle={styles.field}
        trailing={text.trim() ? <IconButton icon="plus" label={`Add ${text.trim()}`} onPress={add} size={40} /> : undefined}
      />
      {values.length > 0 ? (
        <View style={styles.chips}>
          {values.map((value) => (
            <Chip key={value} label={value} selected onRemove={() => onChange(values.filter((kept) => kept !== value))} />
          ))}
        </View>
      ) : null}
      <Txt variant="small" color="muted">
        Common choices
      </Txt>
      <View style={styles.chips}>
        {suggestions
          .filter((suggestion) => !chosen.has(suggestion.toLowerCase()))
          .map((suggestion) => (
            <Chip key={suggestion} label={suggestion} onPress={() => onChange(addOptions(values, suggestion))} />
          ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10, marginBottom: 20 },
  field: { marginBottom: 0 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
