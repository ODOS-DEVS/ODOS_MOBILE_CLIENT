import { Icon, Txt, type IconName } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { ServiceDetail, ServiceLocationMode } from "@/types/service";
import { cancellationTermsText } from "@/utils/bookingTerms";
import { formatDuration } from "@/utils/serviceDuration";
import React from "react";
import { StyleSheet, View } from "react-native";

const PLACE: Record<ServiceLocationMode, string> = {
  customer: "They come to you",
  provider: "You visit them",
  remote: "Done online",
  agreed: "Place agreed between you",
};

function notice(hours: number): string {
  if (hours <= 0) return "Book for today";
  if (hours < 24) return `${hours} ${hours === 1 ? "hour’s" : "hours’"} notice is enough`;
  const days = Math.round(hours / 24);
  return `${days} ${days === 1 ? "day’s" : "days’"} notice`;
}

type Fact = { icon: IconName; title: string; text: string; more?: string | null };

/** What everyone asks before booking. */
export function AtAGlance({ service }: { service: ServiceDetail }) {
  const { colors } = useTheme();
  const places = service.locationModes.map((mode) => PLACE[mode]).filter(Boolean);
  const areas = service.serviceAreas.length ? `Covers ${service.serviceAreas.slice(0, 3).join(", ")}` : null;
  const held = service.paymentTiming === "upfront";
  const terms = cancellationTermsText({ freeHours: service.cancellationFreeHours, feePercent: service.cancellationFeePercent });
  const facts: Fact[] = [
    ...(places.length || areas
      ? [
          {
            icon: "map-pin" as const,
            title: "Where",
            text: places.length ? places.map((place, index) => (index ? place[0].toLowerCase() + place.slice(1) : place)).join(", or ") : areas!,
            more: places.length ? areas : null,
          },
        ]
      : []),
    ...(service.durationMinutes
      ? [{ icon: "clock" as const, title: "How long", text: formatDuration(service.durationMinutes), more: service.packages.length > 1 ? "Varies by package" : null }]
      : []),
    { icon: "calendar-clock", title: "Earliest start", text: notice(service.leadTimeHours), more: `Book up to ${service.maxAdvanceDays} days ahead` },
    { icon: "rotate-ccw", title: "If plans change", text: terms ?? "Full refund if you cancel" },
    {
      icon: "shield-check",
      title: "Payment",
      text: held ? "Held by ODOS until you’re happy" : "Nothing to pay upfront",
      more: held ? "The provider is paid when you confirm" : null,
    },
  ];

  return (
    <View style={{ borderTopWidth: 1, borderTopColor: colors.line }}>
      {facts.map((fact) => (
        <View key={fact.title} accessible accessibilityLabel={[fact.title, fact.text, fact.more].filter(Boolean).join(". ")} style={[styles.fact, { borderBottomColor: colors.line }]}>
          <Icon name={fact.icon} size={20} color={colors.muted} style={styles.icon} />
          <View style={styles.words}>
            <Txt variant="small" color="muted">
              {fact.title}
            </Txt>
            <Txt variant="label">{fact.text}</Txt>
            {fact.more ? (
              <Txt variant="small" color="muted">
                {fact.more}
              </Txt>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fact: { flexDirection: "row", gap: 14, paddingVertical: 12, borderBottomWidth: 1 },
  icon: { marginTop: 2 },
  words: { flex: 1 },
});
