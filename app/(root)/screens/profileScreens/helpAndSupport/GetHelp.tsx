import { Disclosure } from "@/components/help/Disclosure";
import { HowOdosWorks } from "@/components/help/HowOdosWorks";
import SearchField from "@/components/search/SearchField";
import { Chip, ChipRow, EmptyState, haptic, Icon, ListRow, Press, RowGroup, ScreenHeader, SectionHeader, Txt, type IconName } from "@/components/ui";
import { ODOS_PHONE_DISPLAY, ODOS_PHONE_URL, ODOS_WHATSAPP_URL, SUPPORT_EMAIL, SUPPORT_EMAIL_URL } from "@/constants/contact";
import { cloth, radius } from "@/constants/theme";
import { FAQ_CATEGORIES, FAQ_ITEMS, matchFaq, type FaqCategory, type FaqItem } from "@/constants/faqContent";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useResponsive } from "@/styles/responsive";
import { goBackOr } from "@/utils/navigation";
import { router, useLocalSearchParams, type Href } from "expo-router";
import React, { useMemo, useState } from "react";
import { Linking, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const go = (path: string) => router.push(path as Href);
const policy = (doc: string) => go(`/(root)/screens/profileScreens/helpAndSupport/LegalPolicy?doc=${doc}`);

/** The questions asked before a first order. */
const ASKED_FIRST = ["faq-account-2", "faq-delivery-1", "faq-delivery-2", "faq-orders-1", "faq-returns-1", "faq-markets-2"];

const POLICIES = [
  { doc: "returns", icon: "rotate-cw", title: "Returns, refunds and delivery" },
  { doc: "terms", icon: "file-text", title: "Terms of service" },
  { doc: "privacy", icon: "shield-check", title: "Privacy policy" },
  { doc: "sell", icon: "store", title: "Selling on ODOS" },
] as const;

function Answers({ items }: { items: FaqItem[] }) {
  return (
    <View style={styles.answers}>
      {items.map((item) => (
        <Disclosure key={item.id} panel title={item.question}>
          {item.answer.map((line) => (
            <Txt key={line} color="muted">
              {line}
            </Txt>
          ))}
        </Disclosure>
      ))}
    </View>
  );
}

/** One way to reach a person. */
function Reach({ icon, label, said, onPress }: { icon: IconName; label: string; said: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Press onPress={onPress} accessibilityLabel={`${label}, ${said}`} style={[styles.reach, { backgroundColor: colors.surfaceMuted }]}>
      <Icon name={icon} size={24} strokeWidth={2.2} />
      <Txt variant="label" weight="bold" numberOfLines={1}>
        {label}
      </Txt>
    </Press>
  );
}

/** Help: answers first, then every way to reach a person. */
export default function HelpCentreScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { requireAuth } = useRequireAuth();
  const { showErrorToast } = useToast();
  const [query, setQuery] = useState(typeof q === "string" ? q : "");
  const [topic, setTopic] = useState<FaqCategory | null>(null);

  const found = useMemo(() => FAQ_ITEMS.filter((item) => (!topic || item.category === topic) && matchFaq(item, query)), [query, topic]);
  const browsing = !topic && !query.trim();

  const messageOdos = () => {
    if (!requireAuth({ title: "Log in to message ODOS", message: "Your conversation stays with your account, so you can come back to it." })) return;
    go("/(root)/screens/support/chat");
  };
  const mine = (path: string) => {
    if (requireAuth({ title: "Log in to continue", message: "Your orders and conversations are in your account." })) go(path);
  };
  /** Not every phone can call or has an email app set up, so the number or address is named. */
  const reach = (url: string, by: string) => {
    Linking.openURL(url).catch(() => showErrorToast(`This phone can't open that. Reach us at ${by}.`));
  };

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScreenHeader onBack={() => goBackOr(router, { fallback: "/(root)/(tabs)/profile" as Href })} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      >
        <View style={[styles.head, { paddingHorizontal: horizontalPadding }]}>
          <Txt variant="display">How can we help?</Txt>
          <SearchField embedded placeholder="Try refund, or delivery fee" value={query} onChangeText={setQuery} />
        </View>
        <ChipRow inset={horizontalPadding} style={styles.topics}>
          {FAQ_CATEGORIES.map((name) => (
            <Chip key={name} label={name} selected={topic === name} onPress={() => setTopic(topic === name ? null : name)} />
          ))}
        </ChipRow>

        <View style={[styles.sections, { paddingHorizontal: horizontalPadding }]}>
          {browsing ? (
            <>
              <HowOdosWorks />
              <View>
                <SectionHeader title="Asked the most" />
                <Answers items={ASKED_FIRST.flatMap((id) => FAQ_ITEMS.filter((item) => item.id === id))} />
              </View>
            </>
          ) : found.length ? (
            <View>
              <Txt variant="small" color="muted" accessibilityLiveRegion="polite" style={styles.found}>
                {found.length} {found.length === 1 ? "answer" : "answers"}
              </Txt>
              <Answers items={found} />
            </View>
          ) : (
            <EmptyState
              compact
              icon="search"
              title="No answer matches"
              message="Try different words, or write to us below."
              action={{
                label: "Clear the search",
                variant: "outline",
                onPress: () => {
                  setQuery("");
                  setTopic(null);
                },
              }}
            />
          )}

          <View>
            <SectionHeader title="Talk to a person" />
            <Press
              onPress={() => {
                haptic.press();
                messageOdos();
              }}
              sink={0.98}
              accessibilityLabel="Message the ODOS team"
              style={[styles.message, { backgroundColor: cloth.dot.fill }]}
            >
              <View style={styles.grow}>
                <Txt variant="heading" accessibilityRole="none" style={{ color: cloth.dot.ink }}>
                  Message us
                </Txt>
                <Txt variant="label" weight="medium" style={{ color: cloth.dot.ink }}>
                  The fastest way to someone who can help
                </Txt>
              </View>
              <Icon name="headset" size={34} strokeWidth={2.2} color={cloth.dot.ink} />
            </Press>
            <View style={styles.reaches}>
              <Reach icon="phone" label="Call" said={ODOS_PHONE_DISPLAY} onPress={() => reach(ODOS_PHONE_URL, ODOS_PHONE_DISPLAY)} />
              <Reach icon="message-circle" label="WhatsApp" said={ODOS_PHONE_DISPLAY} onPress={() => reach(ODOS_WHATSAPP_URL, ODOS_PHONE_DISPLAY)} />
              <Reach icon="mail" label="Email" said={SUPPORT_EMAIL} onPress={() => reach(SUPPORT_EMAIL_URL, SUPPORT_EMAIL)} />
            </View>
            <Txt variant="small" color="muted" selectable style={styles.found}>
              {ODOS_PHONE_DISPLAY} or {SUPPORT_EMAIL}
            </Txt>
          </View>

          <RowGroup soft>
            <ListRow divider icon="store" title="Ask a shop about an order" onPress={() => mine("/(root)/screens/profileScreens/orders")} />
            <ListRow divider icon="messages-square" title="Your messages" onPress={() => mine("/(root)/screens/profileScreens/Account/Chats")} />
            <ListRow icon="book-open" title="Guides and videos" onPress={() => go("/(root)/screens/profileScreens/helpAndSupport/Resources")} />
          </RowGroup>

          <View>
            <SectionHeader title="The rules" />
            <RowGroup soft>
              {POLICIES.map(({ doc, icon, title }, index) => (
                <ListRow key={doc} icon={icon} title={title} divider={index < POLICIES.length - 1} onPress={() => policy(doc)} />
              ))}
            </RowGroup>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  head: { gap: 18, paddingTop: 4 },
  topics: { marginTop: 14, marginBottom: 24 },
  sections: { gap: 36 },
  answers: { gap: 8 },
  found: { marginTop: 4, marginBottom: 10 },
  grow: { flex: 1, minWidth: 0 },
  message: { flexDirection: "row", alignItems: "center", gap: 14, padding: 22, borderRadius: radius.xl, borderCurve: "continuous" },
  reaches: { flexDirection: "row", gap: 8, marginTop: 8, marginBottom: 6 },
  reach: { flex: 1, minWidth: 0, minHeight: 88, alignItems: "center", justifyContent: "center", gap: 8, borderRadius: radius.lg, borderCurve: "continuous" },
});
