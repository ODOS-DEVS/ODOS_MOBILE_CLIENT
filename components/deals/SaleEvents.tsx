import { FlashClock } from "@/components/deals/FlashSaleCountdown";
import { Button, Icon, Media, Press, Txt } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useFlashReminders } from "@/hooks/useFlashReminders";
import type { FlashSaleEventItem } from "@/hooks/useFlashSaleEvents";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const productsIn = (count: number) => `${count} ${count === 1 ? "product" : "products"}`;

const NIGHT = { color: cloth.night.ink };

/** Sales running now. The clock is the loudest thing on each. */
export function RunningSales({ events, inset }: { events: FlashSaleEventItem[]; inset: number }) {
  return (
    <View style={[styles.stack, { paddingHorizontal: inset }]}>
      {events.map((event) => (
        <Press
          key={event.id}
          sink={0.98}
          onPress={() => router.push({ pathname: "/(root)/screens/flash-sales", params: { event: event.slug } })}
          accessibilityLabel={event.title}
          accessibilityHint="Opens the flash sale"
          style={styles.running}
        >
          <View style={styles.saleTop}>
            <View style={styles.grow}>
              <View style={styles.kind}>
                <Icon name="zap" size={16} color={cloth.dot.fill} filled />
                <Txt variant="small" weight="semibold" style={NIGHT}>
                  Flash sale
                </Txt>
              </View>
              <Txt variant="title" accessibilityRole="none" numberOfLines={3} maxFontSizeMultiplier={1.3} style={[styles.saleName, NIGHT]}>
                {event.title}
              </Txt>
              {event.subtitle || event.productCount ? (
                <Txt variant="small" numberOfLines={2} style={NIGHT}>
                  {event.subtitle ?? productsIn(event.productCount)}
                </Txt>
              ) : null}
            </View>
            {event.imageUrl ? <Media source={event.imageUrl} name={event.title} width={ART} style={styles.art} /> : null}
          </View>
          <FlashClock endsAt={event.endsAt} />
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
    <View style={[styles.stack, { marginHorizontal: inset }]}>
      {events.map((event) => {
        const on = isAsked(event.id);
        const when = startsAt(event.startsAt);
        return (
          <View key={event.id} style={[styles.coming, { backgroundColor: colors.surfaceMuted }]}>
            <View style={styles.grow}>
              <Txt variant="subheading" accessibilityRole="none" numberOfLines={2}>
                {event.title}
              </Txt>
              {when ? (
                <Txt variant="small" color="muted">
                  Starts {when}
                </Txt>
              ) : null}
            </View>
            <Button
              label={on ? "Reminder on" : "Remind me"}
              icon={on ? "check" : "bell"}
              size="sm"
              variant={on ? "ghost" : "primary"}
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

const ART = 92;

const styles = StyleSheet.create({
  stack: { gap: 12 },
  running: { gap: 18, borderRadius: radius.xl, borderCurve: "continuous", overflow: "hidden", backgroundColor: cloth.night.fill, padding: 20 },
  saleTop: { flexDirection: "row", gap: 14 },
  kind: { flexDirection: "row", alignItems: "center", gap: 5 },
  saleName: { fontSize: 26, lineHeight: 31, marginTop: 4, marginBottom: 2 },
  art: { width: ART, height: ART, borderRadius: ART / 2 },
  coming: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radius.lg, borderCurve: "continuous", paddingLeft: 18, paddingRight: 12, paddingVertical: 16 },
  grow: { flex: 1, gap: 2 },
});
