import { Icon, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { Booking } from "@/types/service";
import { fromDay } from "@/utils/bookingDays";
import React from "react";
import { StyleSheet, View } from "react-native";

/** The day of a job, as a page of a calendar. */
export function DateTile({ booking }: { booking: Pick<Booking, "scheduledStartAt" | "preferredDate"> }) {
  const { colors } = useTheme();
  const date = booking.scheduledStartAt ? new Date(booking.scheduledStartAt) : booking.preferredDate ? fromDay(booking.preferredDate.slice(0, 10)) : null;
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[styles.tile, { backgroundColor: colors.surfaceMuted }]}>
      {date ? (
        <>
          <Txt variant="heading" accessibilityRole="none" tabular maxFontSizeMultiplier={1.2} style={styles.number}>
            {date.getDate()}
          </Txt>
          <Txt variant="caption" color="muted" maxFontSizeMultiplier={1.2}>
            {date.toLocaleDateString("en-GB", { month: "short" })}
          </Txt>
        </>
      ) : (
        <Icon name="calendar" size={20} color={colors.muted} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { width: 52, height: 52, borderRadius: radius.md, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  number: { lineHeight: 21 },
});
