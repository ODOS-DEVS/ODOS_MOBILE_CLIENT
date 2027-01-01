import { Card, Txt } from "@/components/ui";
import { LiveHeadline } from "@/components/tracking";
import { useTheme } from "@/context/ThemeContext";
import type { LiveView } from "@/utils/liveTracking";
import type { Stage } from "@/utils/orderArrival";
import { onShortDay } from "@/utils/orderDates";
import React from "react";
import { StyleSheet, View } from "react-native";

const LABELS = {
  deliver: ["Accepted", "Packing", "On its way", "Delivered"],
  collect: ["Accepted", "Packing", "Ready", "Collected"],
} as const;

/** The four steps of an order, the ones behind it filled in, with the day each happened. */
function Progress({ step, collecting, evidence }: { step: number; collecting: boolean; evidence: (string | null)[] }) {
  const { colors } = useTheme();
  const labels = LABELS[collecting ? "collect" : "deliver"];
  // Between two steps, the one behind is the one reached. Below none, the shop has yet to answer.
  const reached = Math.floor(step);
  return (
    <View
      accessible
      accessibilityLabel={reached < 0 ? "Not accepted yet" : `Step ${reached + 1} of ${labels.length}: ${labels[reached]}`}
      style={styles.steps}
    >
      {labels.map((label, index) => (
        <View key={label} style={styles.step}>
          <View style={[styles.bar, { backgroundColor: index <= reached ? colors.accent : colors.line }]} />
          <Txt
            variant="caption"
            weight={index === reached ? "bold" : "medium"}
            color={index <= reached ? "foreground" : "muted"}
            // One word never breaks in two when the phone's text is large.
            numberOfLines={label.includes(" ") ? 2 : 1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={1.2}
          >
            {label}
          </Txt>
          {evidence[index] && index <= reached ? (
            <Txt variant="caption" color="muted" maxFontSizeMultiplier={1.2}>
              {onShortDay(evidence[index])}
            </Txt>
          ) : null}
        </View>
      ))}
    </View>
  );
}

/** The top of an order: where it is, when it comes, what is next, and how far along it has got. */
export function OrderStage({
  stage,
  live,
  collecting,
  evidence,
  children,
}: {
  stage: Stage;
  /** What a rider on the move adds, which is ahead of the order's own words. */
  live: LiveView | null;
  collecting: boolean;
  evidence: (string | null)[];
  /** The handover code, when there is one. */
  children?: React.ReactNode;
}) {
  const when = stage.now ? null : stage.when;
  const detail = live ? live.note : stage.detail;
  return (
    <Card outline style={styles.card}>
      <View style={styles.words}>
        {live ? (
          <LiveHeadline view={{ ...live, detail: live.detail ?? when }} />
        ) : (
          <>
            <Txt variant="heading" accessibilityLiveRegion="polite">
              {stage.headline}
            </Txt>
            {when ? (
              <Txt variant="label" color="accentInk" tabular>
                {when}
              </Txt>
            ) : null}
          </>
        )}
        {detail ? (
          <Txt variant="label" weight="regular" color="muted">
            {detail}
          </Txt>
        ) : null}
      </View>
      {stage.step === null ? null : <Progress step={stage.step} collecting={collecting} evidence={evidence} />}
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14 },
  words: { gap: 3 },
  steps: { flexDirection: "row", gap: 4 },
  step: { flex: 1, minWidth: 0 },
  bar: { height: 4, borderRadius: 2, marginBottom: 6 },
});
