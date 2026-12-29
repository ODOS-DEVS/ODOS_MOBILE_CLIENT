import { Button, Chip, Icon, Notice, TextField, Txt } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { ApiError } from "@/services/apiClient";
import { resourcesService } from "@/services/resourcesService";
import type { ResourceAudience } from "@/types/resources";
import { problemText } from "@/utils/problemText";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const WHO: { value: ResourceAudience | null; label: string }[] = [
  { value: null, label: "Anyone" },
  { value: "shoppers", label: "Shoppers" },
  { value: "product_vendors", label: "People selling products" },
  { value: "service_providers", label: "People offering services" },
];

/** Where people ask for a guide that isn't there yet. It needs no account. */
export function SuggestionForm({
  heading = "What should we explain next?",
  description = "Tell us what you'd like to see a video or guide about. The ODOS team reads every suggestion.",
}: {
  heading?: string;
  description?: string;
}) {
  const { colors } = useTheme();
  const { accessToken } = useAuth();
  const [topic, setTopic] = useState("");
  const [details, setDetails] = useState("");
  const [audience, setAudience] = useState<ResourceAudience | null>(null);
  const [state, setState] = useState<"writing" | "sending" | "sent">("writing");
  const [problem, setProblem] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);
  const tooShort = topic.trim().length < 3;

  const send = async () => {
    setAsked(true);
    if (tooShort || state === "sending") return;
    setState("sending");
    setProblem(null);
    try {
      await resourcesService.suggest(accessToken ?? null, {
        topic: topic.trim(),
        ...(details.trim() ? { details: details.trim() } : {}),
        ...(audience ? { audience } : {}),
      });
      setState("sent");
      setTopic("");
      setDetails("");
      setAsked(false);
    } catch (error) {
      setState("writing");
      setProblem(
        error instanceof ApiError && error.status === 429
          ? "You've sent a few suggestions already. Try again a little later."
          : problemText(error, "We couldn't reach ODOS. Check your connection and try again."),
      );
    }
  };

  if (state === "sent") {
    return (
      <View style={[styles.wrap, { borderTopColor: colors.line }]} accessibilityLiveRegion="polite">
        <View style={styles.done}>
          <Icon name="circle-check" size={22} color={colors.success} />
          <Txt variant="heading">Thanks, we&apos;ve got it</Txt>
        </View>
        <Txt color="muted">
          Your suggestion is with the team that writes these. If it&apos;s something lots of people ask about, it&apos;ll show up here.
        </Txt>
        <Button variant="outline" label="Suggest something else" onPress={() => setState("writing")} style={styles.start} />
      </View>
    );
  }

  return (
    <View style={[styles.wrap, { borderTopColor: colors.line }]}>
      <View style={styles.intro}>
        <Txt variant="heading">{heading}</Txt>
        <Txt color="muted">{description}</Txt>
      </View>
      <TextField
        label="Topic"
        value={topic}
        onChangeText={setTopic}
        maxLength={200}
        placeholder="For example: how delivery fees are worked out"
        errorMessage={asked && tooShort ? "Write a few words about the topic." : undefined}
      />
      <TextField label="Anything else?" hint="Optional" value={details} onChangeText={setDetails} maxLength={1000} multiline />
      <View style={styles.who}>
        <Txt variant="label">Who is it for?</Txt>
        <View style={styles.chips}>
          {WHO.map((who) => (
            <Chip key={who.label} label={who.label} selected={audience === who.value} onPress={() => setAudience(who.value)} />
          ))}
        </View>
      </View>
      {problem ? <Notice tone="danger" message={problem} /> : null}
      <Button label="Send suggestion" loading={state === "sending"} onPress={() => void send()} style={styles.start} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16, paddingTop: 28, borderTopWidth: 1 },
  intro: { gap: 6 },
  done: { flexDirection: "row", alignItems: "center", gap: 10 },
  who: { gap: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  start: { alignSelf: "flex-start" },
});
