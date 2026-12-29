import type { HomeSectionProps } from "@/components/home/HomeSection";
import { duration, ease, Icon, Txt, useReducedMotion, type IconName } from "@/components/ui";
import { useAnimatedValue } from "@/components/ui/motion";
import { Press } from "@/components/ui/Press";
import { radius, type ThemeTokens } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { router, type Href } from "expo-router";
import React, { useEffect } from "react";
import { Animated, StyleSheet, View } from "react-native";

/** Made-up shops, and said to be: the picture shows how one order travels. */
const PACKAGES: { shop: string; item: string; status: string; step: 1 | 2 | 3; colour: keyof ThemeTokens }[] = [
  { shop: "Adjoa’s Fabrics", item: "Kente print, 6 yards", status: "Delivered", step: 3, colour: "accent" },
  { shop: "Kumasi Gadgets", item: "Wireless earbuds", status: "On the way", step: 2, colour: "success" },
  { shop: "Glow Beauty", item: "Shea butter set", status: "Packed", step: 1, colour: "warning" },
];

const STEPS = [
  { title: "Shop many vendors at once", body: "Your cart keeps each vendor’s items together." },
  { title: "Check out once", body: "One address and one payment. ODOS splits the order into a package for each vendor." },
  { title: "Each vendor delivers", body: "Every package has its own rider and its own tracking." },
];

const ASSURANCES: { icon: IconName; title: string; body: string; href: Href }[] = [
  { icon: "badge-check", title: "Verified vendors", body: "ODOS checks a business before its badge appears.", href: "/(root)/screens/stores/stores" },
  { icon: "package-search", title: "Every package tracked", body: "Each vendor’s part of your order has its own status.", href: "/(root)/screens/profileScreens/orders" },
  {
    icon: "rotate-ccw",
    title: "Returns and refunds",
    body: "Report a problem with a delivered item and we review it.",
    href: { pathname: "/(root)/screens/profileScreens/helpAndSupport/LegalPolicy", params: { doc: "returns" } },
  },
  { icon: "life-buoy", title: "Real people to ask", body: "Message a vendor, or reach ODOS directly.", href: "/(root)/screens/profileScreens/helpAndSupport/GetHelp" },
];

function Package({ parcel, index, travelled }: { parcel: (typeof PACKAGES)[number]; index: number; travelled: Animated.Value }) {
  const { colors } = useTheme();
  // One value moves all three, each setting off a little after the last.
  const start = index * 0.2;
  const progress = travelled.interpolate({ inputRange: [start, start + 0.6], outputRange: [0, parcel.step / 3], extrapolate: "clamp" });
  return (
    <View
      accessible
      accessibilityLabel={`Package from ${parcel.shop}: ${parcel.status}`}
      style={[styles.card, styles.parcel, { backgroundColor: colors.surface, borderColor: colors.line }]}
    >
      <View style={styles.row}>
        <Icon name="motorbike" size={18} color={colors[parcel.colour]} />
        <Txt variant="label" weight="semibold" numberOfLines={1} style={styles.grow}>
          {parcel.shop}
        </Txt>
        <Txt variant="small" color="muted">
          {parcel.status}
        </Txt>
      </View>
      <View style={[styles.track, { backgroundColor: colors.surfaceMuted }]}>
        <Animated.View style={[styles.travel, { backgroundColor: colors[parcel.colour], transform: [{ scaleX: progress }] }]} />
      </View>
    </View>
  );
}

/** One cart becoming three packages. It plays once, when it is first scrolled to. */
export function HowItWorks({ config, inset, seen }: HomeSectionProps & { seen: boolean }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const travelled = useAnimatedValue(0);

  useEffect(() => {
    if (reduced) travelled.setValue(1);
    else if (seen) Animated.timing(travelled, { toValue: 1, duration: duration.travel * 5, easing: ease.snap, useNativeDriver: true }).start();
  }, [reduced, seen, travelled]);

  return (
    <View style={[styles.section, { backgroundColor: colors.surfaceMuted, paddingHorizontal: inset }]}>
      <Txt variant="title" style={styles.title}>
        {config.title ?? "One cart. One checkout. Every vendor delivers."}
      </Txt>
      <Txt color="muted" style={styles.about}>
        {config.subtitle ?? "Buy from as many shops as you like and pay once, then follow each package to your door."}
      </Txt>

      <View style={[styles.card, styles.cart, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <View style={styles.row}>
          <Icon name="shopping-bag" size={16} color={colors.muted} />
          <Txt variant="label" weight="semibold" style={styles.grow}>
            Your cart
          </Txt>
          <Txt variant="small" color="muted">
            3 shops, 3 items
          </Txt>
        </View>
        {PACKAGES.map((parcel) => (
          <View key={parcel.shop} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: colors[parcel.colour] }]} />
            <Txt variant="label" numberOfLines={1} style={styles.grow}>
              {parcel.item}
            </Txt>
          </View>
        ))}
      </View>
      <View style={[styles.stem, { backgroundColor: colors.line }]} />
      <View style={[styles.checkout, { backgroundColor: colors.foreground }]}>
        <Icon name="credit-card" size={16} color={colors.background} />
        <Txt variant="label" weight="semibold" color="background">
          One checkout
        </Txt>
      </View>
      <View style={[styles.stem, { backgroundColor: colors.line }]} />
      <View style={styles.parcels}>
        {PACKAGES.map((parcel, index) => (
          <Package key={parcel.shop} parcel={parcel} index={index} travelled={travelled} />
        ))}
      </View>
      <Txt variant="caption" color="muted" style={styles.example}>
        An example order. The shops and items are made up.
      </Txt>

      <View style={styles.steps}>
        {STEPS.map((step, index) => (
          <View key={step.title} style={styles.step}>
            <View style={[styles.number, { borderColor: colors.muted }]}>
              <Txt variant="small" weight="semibold" tabular maxFontSizeMultiplier={1.2}>
                {index + 1}
              </Txt>
            </View>
            <View style={styles.grow}>
              <Txt variant="subheading">{step.title}</Txt>
              <Txt variant="label" weight="regular" color="muted">
                {step.body}
              </Txt>
            </View>
          </View>
        ))}
      </View>

      <View style={[styles.assurances, { borderTopColor: colors.line }]}>
        {ASSURANCES.map((item) => (
          <Press key={item.title} accessibilityRole="link" onPress={() => router.push(item.href)} style={styles.assurance}>
            <Icon name={item.icon} size={20} color={colors.muted} />
            <View style={styles.grow}>
              <Txt variant="label" weight="semibold">
                {item.title}
              </Txt>
              <Txt variant="small" color="muted">
                {item.body}
              </Txt>
            </View>
            <Icon name="chevron-right" size={16} color={colors.muted} />
          </Press>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 48, paddingTop: 40, paddingBottom: 28 },
  title: { fontSize: 26, lineHeight: 32 },
  about: { marginTop: 10 },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: 16 },
  cart: { marginTop: 26, gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  grow: { flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5, marginHorizontal: 3 },
  stem: { alignSelf: "center", width: 2, height: 18 },
  checkout: { alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 8, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 10 },
  parcels: { gap: 8 },
  parcel: { gap: 12, paddingVertical: 14 },
  track: { height: 6, borderRadius: 3, overflow: "hidden" },
  travel: { height: 6, borderRadius: 3, transformOrigin: "left" },
  example: { marginTop: 10 },
  steps: { gap: 20, marginTop: 32 },
  step: { flexDirection: "row", gap: 14 },
  number: { width: 30, height: 30, borderWidth: 1, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  assurances: { borderTopWidth: 1, marginTop: 28, paddingTop: 12 },
  assurance: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 64, paddingVertical: 10 },
});
