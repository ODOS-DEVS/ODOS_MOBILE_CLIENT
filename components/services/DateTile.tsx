import { bookingCloth } from "@/components/services/StatePanel";
import { Icon, Txt } from "@/components/ui";
import { cloth } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { Booking, Party } from "@/types/service";
import { fromDay } from "@/utils/bookingDays";
import React from "react";
import { StyleSheet, View } from "react-native";

/** The day of a job as a page of a calendar, in the colour of where the job stands. */
export function DateTile({ booking, viewer }: { booking: Pick<Booking, "scheduledStartAt" | "preferredDate" | "status">; viewer: Party }) {
  const { colors } = useTheme();
  const date = booking.scheduledStartAt ? new Date(booking.scheduledStartAt) : booking.preferredDate ? fromDay(booking.preferredDate.slice(0, 10)) : null;
  const tone = bookingCloth(booking, viewer);
  const { fill, ink } = tone ? cloth[tone] : { fill: colors.surfaceMuted, ink: colors.muted };
  return (
    <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={[styles.tile, { backgroundColor: fill }]}>
      {date ? (
        <>
          <Txt variant="caption" weight="semibold" maxFontSizeMultiplier={1.2} style={{ color: ink }}>
            {date.toLocaleDateString("en-GB", { weekday: "short" })}
          </Txt>
          <Txt variant="title" accessibilityRole="none" tabular maxFontSizeMultiplier={1.2} style={[styles.number, { color: ink }]}>
            {date.getDate()}
          </Txt>
          <Txt variant="caption" weight="semibold" maxFontSizeMultiplier={1.2} style={{ color: ink }}>
            {date.toLocaleDateString("en-GB", { month: "short" })}
          </Txt>
        </>
      ) : (
        <Icon name="calendar" size={24} color={ink} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { width: 66, minHeight: 84, borderRadius: 20, borderCurve: "continuous", alignItems: "center", justifyContent: "center", paddingVertical: 8 },
  number: { fontSize: 27, lineHeight: 31 },
});
