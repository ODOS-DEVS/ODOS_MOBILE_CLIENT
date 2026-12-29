import { Icon, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { Booking } from "@/types/service";
import { fromDay } from "@/utils/bookingDays";
import React from "react";
import { StyleSheet, View } from "react-native";

/** The day of a job, as a page of a calendar. */
export function DateTile({ booking, muted = false }: { booking: Pick<Booking, "scheduledStartAt" | "preferredDate">; muted?: boolean }) {
  const { colors } = useTheme();
  const date = booking.scheduledStartAt ? new Date(booking.scheduledStartAt) : booking.preferredDate ? fromDay(booking.preferredDate.slice(0, 10)) : null;
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[styles.tile, { backgroundColor: colors.surfaceMuted, opacity: muted ? 0.6 : 1 }]}>
      {date ? (
        <>
          <Txt variant="caption" weight="semibold" color="accentInk" maxFontSizeMultiplier={1.2}>
            {date.toLocaleDateString("en-GB", { month: "short" })}
          </Txt>
          <Txt variant="heading" tabular maxFontSizeMultiplier={1.2}>
            {date.getDate()}
          </Txt>
          <Txt variant="caption" color="muted" maxFontSizeMultiplier={1.2}>
            {date.toLocaleDateString("en-GB", { weekday: "short" })}
          </Txt>
        </>
      ) : (
        <Icon name="calendar" size={22} color={colors.muted} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { width: 56, minHeight: 72, borderRadius: radius.md, alignItems: "center", justifyContent: "center", paddingVertical: 6 },
});
