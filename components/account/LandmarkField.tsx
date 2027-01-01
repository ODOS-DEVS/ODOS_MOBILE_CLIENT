import { Chip, TextField } from "@/components/ui";
import { splitLandmark, WHERE_WORDS } from "@/utils/addressWords";
import React from "react";
import { StyleSheet, View } from "react-native";

/** "Opposite", then "Melcom": how people here say where they live. Kept as one line of words. */
export function LandmarkField({ value, onChange, errorMessage }: { value: string; onChange: (landmark: string) => void; errorMessage?: string }) {
  const { word, place } = splitLandmark(value);
  return (
    <View>
      <TextField
        label="What is it near?"
        helperText="A shop, church, school or junction people around you know."
        accessibilityLabel={`What is it near? ${word}`.trim()}
        prefix={word ? `${word}\u00a0` : undefined}
        value={place}
        onChangeText={(next) => onChange(word ? `${word} ${next}` : next)}
        placeholder="eg. Melcom"
        maxLength={200}
        errorMessage={errorMessage}
        containerStyle={styles.field}
      />
      <View accessibilityRole="radiogroup" accessibilityLabel="Where it is from there" style={styles.words}>
        {WHERE_WORDS.map((one) => (
          <Chip key={one} label={one} selected={one === word} onPress={() => onChange(`${one} ${place}`)} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 10 },
  words: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 22 },
});
