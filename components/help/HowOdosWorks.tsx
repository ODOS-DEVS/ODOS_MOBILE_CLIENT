import { Steps } from "@/components/services/Steps";
import { ListRow, RowGroup, SectionHeader, type IconName } from "@/components/ui";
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

/** The whole idea in three steps, then what stands behind it. */
export function HowOdosWorks() {
  return (
    <View>
      <SectionHeader title="How ODOS works" />
      <Steps steps={STEPS} />
      <RowGroup style={styles.promises}>
        {PROMISES.map((promise, index) => (
          <ListRow
            key={promise.title}
            icon={promise.icon}
            title={promise.title}
            description={promise.body}
            divider={index < PROMISES.length - 1}
            onPress={() => router.push(promise.href)}
          />
        ))}
      </RowGroup>
    </View>
  );
}

const styles = StyleSheet.create({ promises: { marginTop: 16 } });
