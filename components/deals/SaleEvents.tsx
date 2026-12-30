import { FlashClock } from "@/components/deals/FlashSaleCountdown";
import { Button, Icon, ListRow, Media, Press, RowGroup, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useFlashReminders } from "@/hooks/useFlashReminders";
import type { FlashSaleEventItem } from "@/hooks/useFlashSaleEvents";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const productsIn = (count: number) => `${count} ${count === 1 ? "product" : "products"}`;

/** Sales running now, one line each: its picture, its name and the time left. */
export function RunningSales({ events, inset }: { events: FlashSaleEventItem[]; inset: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.stack, { paddingHorizontal: inset }]}>
      {events.map((event) => (
        <Press
          key={event.id}
          sink={0.985}
          onPress={() => router.push({ pathname: "/(root)/screens/flash-sales", params: { event: event.slug } })}
          accessibilityLabel={event.title}
          accessibilityHint="Opens the flash sale"
          style={[styles.running, { borderColor: colors.line }]}
        >
          {event.imageUrl ? <Media source={event.imageUrl} name={event.title} width={ART} style={styles.art} /> : null}
          <View style={styles.words}>
            <View style={styles.name}>
              <Icon name="zap" size={15} color={colors.accent} filled />
              <Txt variant="subheading" numberOfLines={2} style={styles.shrink}>
                {event.title}
              </Txt>
            </View>
            {event.subtitle || event.productCount ? (
              <Txt variant="small" color="muted" numberOfLines={1}>
                {event.subtitle ?? productsIn(event.productCount)}
              </Txt>
            ) : null}
            <View style={styles.ends}>
              <Txt variant="small">Ends in</Txt>
              <FlashClock endsAt={event.endsAt} />
            </View>
          </View>
          <Icon name="chevron-right" size={18} color={colors.muted} />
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
  const { isAsked, busyId, toggle } = useFlashReminders();
  return (
    <RowGroup style={{ marginHorizontal: inset }}>
      {events.map((event, index) => {
        const on = isAsked(event.id);
        const when = startsAt(event.startsAt);
        return (
          <ListRow
            key={event.id}
            title={event.title}
            description={when ? `Starts ${when}` : undefined}
            divider={index < events.length - 1}
            trailing={
              <Button
                label={on ? "Reminder on" : "Remind me"}
                icon={on ? "check" : "bell"}
                size="sm"
                variant={on ? "ghost" : "outline"}
                loading={busyId === event.id}
                accessibilityLabel={on ? `Reminder on for ${event.title}. Takes it off` : `Remind me when ${event.title} starts`}
                onPress={() => void toggle(event)}
              />
            }
          />
        );
      })}
    </RowGroup>
  );
}

const ART = 76;

const styles = StyleSheet.create({
  stack: { gap: 12 },
  running: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 12 },
  art: { width: ART, height: ART, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 1 },
  name: { flexDirection: "row", alignItems: "center", gap: 5 },
  shrink: { flexShrink: 1 },
  ends: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8, rowGap: 4, marginTop: 6 },
});
