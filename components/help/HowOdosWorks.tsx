import { Icon, Press, Txt, type IconName } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { router, type Href } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const STEPS = [
  { title: "Fill one cart from many shops", body: "Your cart keeps each shop’s things together." },
  { title: "Pay once", body: "One address, one payment. You see the delivery fee before you pay." },
  { title: "Get it your way", body: "A rider brings it, or you collect it yourself. Things from shops near each other can come in one visit." },
];

const PROMISES: { icon: IconName; title: string; body: string; href: Href }[] = [
  { icon: "badge-check", title: "Checked shops", body: "ODOS checks a business before its badge appears.", href: "/(root)/screens/stores/stores" },
  { icon: "package-search", title: "Every package tracked", body: "Each shop’s part of your order has its own status.", href: "/(root)/screens/profileScreens/orders" },
  {
    icon: "undo-2",
    title: "Returns and refunds",
    body: "Report a problem with something you got and we look into it.",
    href: { pathname: "/(root)/screens/profileScreens/helpAndSupport/LegalPolicy", params: { doc: "returns" } },
  },
];

/** The whole idea in three steps, strung on one thread that ends in the dot. */
export function HowOdosWorks() {
  const { colors } = useTheme();
  const { fill, ink, soft } = cloth.leaf;
  return (
    <View style={styles.wrap}>
      <View style={[styles.panel, { backgroundColor: fill }]}>
        <Txt variant="title" accessibilityRole="header" style={{ color: ink }}>
          How ODOS works
        </Txt>
        <View>
          {STEPS.map((step, index) => {
            const last = index === STEPS.length - 1;
            return (
              <View key={step.title} style={styles.step}>
                <View style={styles.thread}>
                  <View style={[styles.bead, { backgroundColor: last ? cloth.dot.fill : ink }]} />
                  {last ? null : <View style={[styles.line, { backgroundColor: soft }]} />}
                </View>
                <View style={[styles.words, last ? null : styles.apart]}>
                  <Txt variant="subheading" style={{ color: ink }}>
                    {step.title}
                  </Txt>
                  <Txt variant="label" weight="medium" style={{ color: ink }}>
                    {step.body}
                  </Txt>
                </View>
              </View>
            );
          })}
        </View>
      </View>
      {PROMISES.map((promise) => (
        <Press key={promise.title} accessibilityRole="link" sink={0.99} onPress={() => router.push(promise.href)} style={styles.promise}>
          <View style={[styles.mark, { backgroundColor: colors.surfaceMuted }]}>
            <Icon name={promise.icon} size={22} strokeWidth={2.2} />
          </View>
          <View style={styles.words}>
            <Txt variant="label" weight="bold">
              {promise.title}
            </Txt>
            <Txt variant="small" color="muted">
              {promise.body}
            </Txt>
          </View>
        </Press>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  panel: { gap: 20, padding: 24, borderRadius: radius.xl, borderCurve: "continuous" },
  step: { flexDirection: "row", gap: 16 },
  thread: { width: 20, alignItems: "center" },
  bead: { width: 20, height: 20, borderRadius: 10, marginTop: 3 },
  line: { flex: 1, width: 4, borderRadius: 2, marginTop: 4 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  apart: { paddingBottom: 20 },
  promise: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 56 },
  mark: { width: 50, height: 50, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
});
