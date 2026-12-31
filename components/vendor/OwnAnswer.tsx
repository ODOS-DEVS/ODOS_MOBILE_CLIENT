import { Button, haptic, TextField } from "@/components/ui";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** For someone whose answer is missing from a list: how to ask for it and what it may hold. */
export type OwnAnswerRules = {
  /** On the row under the list, such as "My town isn’t listed". */
  row: string;
  label: string;
  placeholder: string;
  button: string;
  longest: number;
  tidy: (typed: string) => string;
  problem: (typed: string) => string | null;
};

export function OwnAnswer({ rules, start, onUse, onBack }: { rules: OwnAnswerRules; start: string; onUse: (answer: string) => void; onBack: () => void }) {
  const [typed, setTyped] = useState(start);
  const [problem, setProblem] = useState("");

  const accept = () => {
    const wrong = rules.problem(typed);
    if (wrong) {
      haptic.error();
      setProblem(wrong);
      return;
    }
    onUse(rules.tidy(typed));
  };

  return (
    <View style={styles.body}>
      <TextField
        label={rules.label}
        value={typed}
        onChangeText={(next) => {
          setTyped(next);
          setProblem("");
        }}
        placeholder={rules.placeholder}
        errorMessage={problem}
        maxLength={rules.longest}
        autoFocus
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="done"
        onSubmitEditing={accept}
      />
      <Button size="lg" full label={rules.button} onPress={accept} />
      <Button full variant="ghost" label="Back to the list" onPress={onBack} />
    </View>
  );
}

const styles = StyleSheet.create({ body: { paddingHorizontal: 24, paddingTop: 18, paddingBottom: 24, gap: 6 } });
