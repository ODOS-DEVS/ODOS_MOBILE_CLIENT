import { Button, Icon, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ResourceFeedback } from "@/types/resources";
import type { ResolvedCta } from "@/utils/resources/cta";
import React from "react";
import { StyleSheet, View } from "react-native";
import { canOpenLink, openLink } from "./openLink";

/** Opens the screen the guide is about, or says what it needs first. */
export function CtaPanel({ cta, heading = "Ready to try it?" }: { cta: ResolvedCta; heading?: string }) {
  const { colors } = useTheme();
  const open = cta.state === "open";
  const href = open ? cta.href : cta.action.href;
  if (!canOpenLink(href)) return null;
  return (
    <View style={[styles.panel, { borderColor: colors.line, backgroundColor: colors.surface }]}>
      <Txt variant="subheading">{open ? heading : cta.label}</Txt>
      {open ? null : (
        <View style={styles.reason}>
          <Icon name="lock" size={16} color={colors.muted} />
          <Txt variant="label" weight="regular" color="muted" style={styles.fill}>
            {cta.reason}
          </Txt>
        </View>
      )}
      <Button variant={open ? "accent" : "outline"} label={open ? cta.label : cta.action.label} onPress={() => openLink(href)} style={styles.button} />
    </View>
  );
}

export function FeedbackPanel({
  answer,
  busy,
  onAnswer,
}: {
  answer: ResourceFeedback | null;
  busy: boolean;
  onAnswer: (helpful: boolean) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.feedback, { borderTopColor: colors.line }]}>
      <View style={styles.question}>
        <Txt variant="subheading">Was this helpful?</Txt>
        <Txt variant="label" weight="regular" color="muted" accessibilityLiveRegion="polite">
          {answer === "helpful"
            ? "Thanks. Glad it helped."
            : answer === "not_helpful"
              ? "Thanks for saying. Tell us below what was missing."
              : "Your answer helps us decide what to improve."}
        </Txt>
      </View>
      <View style={styles.answers}>
        {([true, false] as const).map((helpful) => {
          const chosen = answer === (helpful ? "helpful" : "not_helpful");
          return (
            <Button
              key={String(helpful)}
              variant={chosen ? "primary" : "outline"}
              icon={helpful ? "thumbs-up" : "thumbs-down"}
              label={helpful ? "Yes" : "No"}
              disabled={busy}
              accessibilityLabel={chosen ? `${helpful ? "Yes" : "No"}, your answer` : undefined}
              onPress={() => onAnswer(helpful)}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 10, padding: 16, borderWidth: 1, borderRadius: radius.lg },
  reason: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  fill: { flex: 1 },
  button: { alignSelf: "flex-start", marginTop: 2 },
  feedback: { gap: 14, paddingTop: 22, borderTopWidth: 1 },
  question: { gap: 2 },
  answers: { flexDirection: "row", gap: 10 },
});
