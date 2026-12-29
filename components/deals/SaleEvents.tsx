import { TimeLeft } from "@/components/deals/FlashSaleCountdown";
import { Button, Icon, Media, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useFlashReminders } from "@/hooks/useFlashReminders";
import type { FlashSaleEventItem } from "@/hooks/useFlashSaleEvents";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const productsIn = (count: number) => `${count} ${count === 1 ? "product" : "products"}`;

/** Sales running now, each on the dark panel ODOS sales always use. */
export function RunningSales({ events, inset, width }: { events: FlashSaleEventItem[]; inset: number; width: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.stack, { paddingHorizontal: inset }]}>
      {events.map((event) => (
        <Press
          key={event.id}
          sink={0.99}
          onPress={() => router.push({ pathname: "/(root)/screens/flash-sales", params: { event: event.slug } })}
          accessibilityLabel={event.title}
          accessibilityHint="Opens the flash sale"
          style={[styles.running, { backgroundColor: colors.panel }]}
        >
          <View style={styles.words}>
            <Txt variant="heading" accessibilityRole="none" color="onPanel" numberOfLines={2}>
              {event.title}
            </Txt>
            {event.subtitle ? (
              <Txt variant="small" color="onPanelMuted" numberOfLines={2}>
                {event.subtitle}
              </Txt>
            ) : null}
            <View style={styles.left}>
              <Icon name="zap" size={15} color={colors.accentOnDark} filled />
              <TimeLeft endsAt={event.endsAt} color="onPanel" weight="semibold" />
            </View>
            {event.productCount ? (
              <Txt variant="small" color="onPanelMuted">
                {productsIn(event.productCount)}
              </Txt>
            ) : null}
          </View>
          {event.imageUrl ? <Media source={event.imageUrl} name={event.title} width={width * 0.36} style={styles.art} /> : null}
        </Press>
      ))}
    </View>
  );
}

const startsAt = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true })
    : null;

/** Sales with a date that has not come yet, and a reminder for each. */
export function ComingSales({ events, inset }: { events: FlashSaleEventItem[]; inset: number }) {
  const { colors } = useTheme();
  const { isAsked, busyId, toggle } = useFlashReminders();
  return (
    <View style={{ marginHorizontal: inset }}>
      {events.map((event, index) => {
        const on = isAsked(event.id);
        const when = startsAt(event.startsAt);
        return (
          <View key={event.id} style={[styles.coming, index ? { borderTopWidth: 1, borderTopColor: colors.line } : null]}>
            <View style={styles.grow}>
              <Txt variant="label" weight="semibold" numberOfLines={2}>
                {event.title}
              </Txt>
              {when ? (
                <Txt variant="small" color="muted">
                  Starts {when}
                </Txt>
              ) : null}
            </View>
            <Button
              label={on ? "We’ll remind you" : "Notify me"}
              icon={on ? "check" : "bell"}
              size="sm"
              variant="outline"
              loading={busyId === event.id}
              accessibilityLabel={on ? `Remove the reminder for ${event.title}` : `Remind me when ${event.title} starts`}
              onPress={() => void toggle(event)}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  running: { flexDirection: "row", borderRadius: radius.lg, overflow: "hidden", minHeight: 148 },
  words: { flex: 1, justifyContent: "center", gap: 4, padding: 20 },
  left: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  art: { width: "36%", alignSelf: "stretch" },
  coming: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingVertical: 12 },
  grow: { flex: 1, gap: 2 },
});
