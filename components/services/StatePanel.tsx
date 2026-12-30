import { Pop, Reveal } from "@/components/brand/Reveal";
import { BookingProgress } from "@/components/services/BookingProgress";
import { Txt } from "@/components/ui";
import { cloth, radius, type ClothName } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { Booking, BookingHold, Party } from "@/types/service";
import React from "react";
import { StyleSheet, View } from "react-native";

/**
 * The cloth of a booking's state, the same in a list and on its page. Maize is
 * always "your move". None once it is off.
 */
export function bookingCloth(booking: Pick<Booking, "status">, viewer: Party, hold?: BookingHold | null): ClothName | null {
  switch (booking.status) {
    case "pending_provider":
      return viewer === "provider" ? "maize" : "sky";
    case "pending_payment":
      return viewer === "provider" ? "sky" : "maize";
    case "completed":
      if (hold?.awaitingConfirmation && !hold.releasedAt) return viewer === "customer" ? "maize" : "sky";
      return "leaf";
    case "confirmed":
      return "leaf";
    case "in_progress":
      return "indigo";
    case "disputed":
      return "rose";
    default:
      return null;
  }
}

/** Where things stand, in big plain words on a field of colour, and what comes next. */
export function StatePanel({
  tone,
  over,
  title,
  body,
  steps,
  stopped,
  children,
}: {
  /** Null for something that is over: a quiet panel instead of a bright one. */
  tone: ClothName | null;
  /** The line above, such as the day of the job. */
  over?: string;
  title: string;
  body?: string;
  steps?: { labels: string[]; done: number } | null;
  stopped?: boolean;
  children?: React.ReactNode;
}) {
  const { colors } = useTheme();
  const look = tone ? cloth[tone] : { fill: colors.surfaceMuted, ink: colors.foreground, soft: colors.line };
  const ink = { color: look.ink };
  return (
    <Reveal>
      <View style={[styles.panel, { backgroundColor: look.fill }]}>
        <Pop delay={160} style={styles.ball}>
          <View style={[styles.round, { backgroundColor: look.soft }]} />
        </Pop>
        <View style={styles.words}>
          {over ? (
            <Txt variant="label" weight="bold" style={[ink, styles.over]}>
              {over}
            </Txt>
          ) : null}
          <Txt variant="hero" maxFontSizeMultiplier={1.25} style={[ink, styles.title]}>
            {title}
          </Txt>
          {body ? (
            <Txt weight="medium" accessibilityLiveRegion="polite" style={ink}>
              {body}
            </Txt>
          ) : null}
        </View>
        {steps ? <BookingProgress {...steps} stopped={stopped} ink={look.ink} track={look.soft} /> : null}
        {children}
      </View>
    </Reveal>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: radius.xl, borderCurve: "continuous", overflow: "hidden", padding: 22, gap: 24 },
  ball: { position: "absolute", right: -60, top: -60 },
  round: { width: 170, height: 170, borderRadius: 85, opacity: 0.5 },
  words: { gap: 8 },
  over: { maxWidth: "72%" },
  title: { fontSize: 33, lineHeight: 37, letterSpacing: -1.4 },
});
