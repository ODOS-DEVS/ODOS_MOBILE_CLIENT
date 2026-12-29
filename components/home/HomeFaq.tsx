import { HomeSection, type HomeSectionProps } from "@/components/home/HomeSection";
import { haptic, Icon, Press, Txt } from "@/components/ui";
import { FAQ_ITEMS } from "@/constants/faqContent";
import { useTheme } from "@/context/ThemeContext";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** The questions asked before a first order. */
const ASKED_FIRST = ["faq-account-2", "faq-delivery-1", "faq-delivery-2", "faq-orders-1", "faq-returns-1", "faq-markets-2"];

export function HomeFaq({ config, inset }: HomeSectionProps) {
  const { colors } = useTheme();
  const [open, setOpen] = useState<string | null>(null);
  const items = ASKED_FIRST.flatMap((id) => FAQ_ITEMS.filter((item) => item.id === id)).slice(0, config.limit ?? ASKED_FIRST.length);
  if (!items.length) return null;
  return (
    <HomeSection
      config={config}
      inset={inset}
      title="Common questions"
      subtitle="Ordering, delivery and returns."
      actionLabel="All questions"
      onAction={() => router.push("/(root)/screens/profileScreens/helpAndSupport/FAQ")}
    >
      <View style={[styles.list, { marginHorizontal: inset, borderColor: colors.line }]}>
        {items.map((item, index) => {
          const isOpen = open === item.id;
          return (
            <View key={item.id} style={index ? { borderTopWidth: 1, borderTopColor: colors.line } : null}>
              <Press
                sink={0.99}
                onPress={() => {
                  haptic.tap();
                  setOpen(isOpen ? null : item.id);
                }}
                accessibilityState={{ expanded: isOpen }}
                style={styles.question}
              >
                <Txt variant="label" weight="semibold" style={styles.grow}>
                  {item.question}
                </Txt>
                <Icon name={isOpen ? "minus" : "plus"} size={18} color={colors.muted} />
              </Press>
              {isOpen ? (
                <View style={styles.answer}>
                  {item.answer.map((line) => (
                    <Txt key={line} variant="label" weight="regular" color="muted">
                      {line}
                    </Txt>
                  ))}
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </HomeSection>
  );
}

const styles = StyleSheet.create({
  list: { borderTopWidth: 1, borderBottomWidth: 1 },
  question: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 56, paddingVertical: 12 },
  answer: { gap: 6, paddingBottom: 16, paddingRight: 34 },
  grow: { flex: 1 },
});
