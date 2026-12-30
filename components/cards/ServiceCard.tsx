import { Icon } from "@/components/ui/Icon";
import { formatMoney } from "@/components/ui/formatMoney";
import { Media } from "@/components/ui/Media";
import { Press } from "@/components/ui/Press";
import { Rating } from "@/components/ui/Rating";
import { CardSkeleton } from "@/components/ui/Skeleton";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ServiceBookingType, ServiceLocationMode, ServiceSummary } from "@/types/service";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

type CardService = Omit<ServiceSummary, "slug" | "storeId" | "currency"> & {
  /** The cheapest package on sale, where the provider has built a menu. */
  fromPrice?: number | null;
  providerName?: string | null;
  providerVerification?: string | null;
};

/** What a service costs, said the way the provider sells it. */
export function servicePriceParts(service: Pick<CardService, "pricingModel" | "basePrice" | "fromPrice">): {
  before?: string;
  amount: string;
  after?: string;
} {
  const from = service.fromPrice ?? null;
  switch (service.pricingModel) {
    case "quote":
      return { amount: "Price on request" };
    case "consultation":
      return { amount: "Free first visit" };
    case "hourly":
      return { amount: formatMoney(service.basePrice), after: "an hour" };
    case "starting_at":
      return { before: "From", amount: formatMoney(from ?? service.basePrice) };
    case "package":
      return from === null ? { amount: "See packages" } : { before: "From", amount: formatMoney(from) };
    default:
      return { amount: formatMoney(from ?? service.basePrice) };
  }
}

function coverage(modes?: ServiceLocationMode[] | null) {
  if (!modes?.length) return null;
  if (modes.includes("customer")) return "Comes to you";
  if (modes.includes("remote")) return "Online";
  if (modes.includes("provider")) return "At their place";
  return "Arranged with you";
}

const BOOKING: Record<ServiceBookingType, string> = {
  instant: "Instant booking",
  request: "Request to book",
  consultation: "Talk first",
  quote: "Get a quote",
};

/** One service in any list: the work, who does it, whether they come to you, and what it costs. */
export default function ServiceCard({
  service,
  width,
  showBooking = true,
  onPress,
  style,
}: {
  service: CardService;
  width?: number;
  /** Off in a section whose heading already says how these are booked. */
  showBooking?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const price = servicePriceParts(service);
  const where = coverage(service.locationModes);
  const instant = service.bookingType === "instant";
  const open = () =>
    router.push({ pathname: "/(root)/screens/services/[serviceId]" as any, params: { serviceId: service.id } });

  return (
    <Press
      sink={0.985}
      onPress={onPress ?? open}
      accessibilityLabel={[service.title, service.providerName, price.before, price.amount, price.after].filter(Boolean).join(", ")}
      accessibilityHint="Opens the service"
      style={[width ? { width } : null, style]}
    >
      <Media source={service.imageUrl} name={service.title} width={width} style={styles.photo} />
      {service.providerName ? (
        <View style={styles.provider}>
          <Txt variant="small" color="muted" numberOfLines={1} style={styles.shrink}>
            {service.providerName}
          </Txt>
          {service.providerVerification === "verified" ? <Icon name="badge-check" size={14} color={colors.success} /> : null}
        </View>
      ) : null}
      <Txt variant="subheading" accessibilityRole="none" numberOfLines={2} style={service.providerName ? styles.title : styles.titleFirst}>
        {service.title}
      </Txt>
      <View style={styles.facts}>
        {service.rating != null && service.reviewCount > 0 ? (
          <Rating value={service.rating} count={service.reviewCount} />
        ) : (
          <Txt variant="small" color="muted">
            New on ODOS
          </Txt>
        )}
        {where ? (
          <View style={styles.fact}>
            <Icon name="map-pin" size={13} color={colors.muted} />
            <Txt variant="small" color="muted">
              {where}
            </Txt>
          </View>
        ) : null}
      </View>
      <View style={styles.bottom}>
        <Txt weight="extrabold" tabular>
          {price.before ? <Txt variant="small" color="muted">{`${price.before} `}</Txt> : null}
          {price.amount}
          {price.after ? <Txt variant="small" color="muted">{` ${price.after}`}</Txt> : null}
        </Txt>
        {showBooking ? (
          <View style={styles.fact}>
            {instant ? <Icon name="zap" size={13} color={colors.accentInk} filled /> : null}
            <Txt variant="small" weight={instant ? "medium" : "regular"} color={instant ? "foreground" : "muted"}>
              {BOOKING[service.bookingType]}
            </Txt>
          </View>
        ) : null}
      </View>
    </Press>
  );
}

export function ServiceCardSkeleton({ width }: { width?: number }) {
  return <CardSkeleton width={width} ratio={1} />;
}

const styles = StyleSheet.create({
  photo: { aspectRatio: 1, borderRadius: radius.xl, borderCurve: "continuous" },
  provider: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 10 },
  shrink: { flexShrink: 1 },
  title: { marginTop: 1, lineHeight: 22 },
  titleFirst: { marginTop: 10, lineHeight: 21 },
  facts: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 12, rowGap: 2, marginTop: 6 },
  fact: { flexDirection: "row", alignItems: "center", gap: 4 },
  bottom: { flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", columnGap: 12, marginTop: 8 },
});
