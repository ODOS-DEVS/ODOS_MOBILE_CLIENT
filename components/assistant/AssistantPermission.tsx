import { Button, Txt } from "@/components/ui";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const COMPANIES: Record<string, string> = { gemini: "Google (Gemini)", openai: "OpenAI", openrouter: "OpenRouter" };

/** Asked once, before anything is sent: what goes to the AI service, and who runs it. */
export function AssistantPermission({ provider, onAllow }: { provider?: string | null; onAllow: () => void }) {
  const company = COMPANIES[provider ?? ""] ?? "an outside AI service";
  return (
    <View style={styles.page}>
      <View style={styles.words}>
        <Txt variant="heading">Before you ask</Txt>
        <Txt color="muted">
          The Assistant’s answers are written by {company}. To answer you, ODOS sends it your messages and what they need, such as your
          name, delivery address, cart and recent orders.
        </Txt>
        <Txt color="muted">Don’t type passwords or codes. You can message the ODOS team instead, from the top of this page.</Txt>
      </View>
      <Button label="Agree and continue" onPress={onAllow} />
      <Button
        label="Read the privacy policy"
        variant="ghost"
        onPress={() => router.push({ pathname: "/(root)/screens/profileScreens/helpAndSupport/LegalPolicy", params: { doc: "privacy" } })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: "center", padding: 20, gap: 12 },
  words: { gap: 12, marginBottom: 12 },
});
