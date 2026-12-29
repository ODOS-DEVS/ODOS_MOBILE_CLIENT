import { Disclosure } from "@/components/help/Disclosure";
import SearchField from "@/components/search/SearchField";
import { Button, Chip, ChipRow, EmptyState, ListRow, RowGroup, ScreenHeader, SectionHeader, Txt } from "@/components/ui";
import { ODOS_PHONE_DISPLAY, ODOS_PHONE_URL, ODOS_WHATSAPP_URL, SUPPORT_EMAIL, SUPPORT_EMAIL_URL } from "@/constants/contact";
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

const POLICIES = [
  { doc: "returns", icon: "rotate-cw", title: "Returns, refunds and delivery" },
  { doc: "terms", icon: "file-text", title: "Terms of service" },
  { doc: "privacy", icon: "shield-check", title: "Privacy policy" },
  { doc: "sell", icon: "store", title: "Selling on ODOS" },
] as const;

function Answers({ items }: { items: FaqItem[] }) {
  return (
    <>
      {items.map((item) => (
        <Disclosure key={item.id} title={item.question}>
          {item.answer.map((line) => (
            <Txt key={line} color="muted">
              {line}
            </Txt>
          ))}
        </Disclosure>
      ))}
    </>
  );
}

/** Help centre: answers first, then every way to reach a person. */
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
      <ScreenHeader title="Help centre" onBack={() => goBackOr(router, { fallback: "/(root)/(tabs)/profile" as Href })} />
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View style={[styles.head, { paddingHorizontal: horizontalPadding }]}>
          <Txt color="muted">
            Answers about ordering, delivery, payment, vouchers and returns. If yours isn&apos;t here, the ODOS team is a message away.
          </Txt>
          <SearchField embedded placeholder="Search for refund or delivery fee" value={query} onChangeText={setQuery} />
          <Button full icon="message-square" label="Message the ODOS team" onPress={messageOdos} />
        </View>

        <ChipRow inset={horizontalPadding} style={styles.topics}>
          <Chip label="All topics" selected={!topic} onPress={() => setTopic(null)} />
          {FAQ_CATEGORIES.map((name) => (
            <Chip key={name} label={name} selected={topic === name} onPress={() => setTopic(name)} />
          ))}
        </ChipRow>

        <View style={[styles.sections, { paddingHorizontal: horizontalPadding }]}>
          {browsing ? (
            FAQ_CATEGORIES.map((name) => (
              <View key={name}>
                <SectionHeader title={name} style={styles.header} />
                <Answers items={FAQ_ITEMS.filter((item) => item.category === name)} />
              </View>
            ))
          ) : found.length ? (
            <View>
              <Txt variant="small" color="muted" accessibilityLiveRegion="polite">
                {found.length} {found.length === 1 ? "answer" : "answers"}
              </Txt>
              <Answers items={found} />
            </View>
          ) : (
            <EmptyState
              compact
              icon="search"
              title="No answer matches"
              message="Try different words, or contact the ODOS team and we'll help directly."
              action={{
                label: "Show all answers",
                variant: "outline",
                onPress: () => {
                  setQuery("");
                  setTopic(null);
                },
              }}
            />
          )}

          <View>
            <SectionHeader title="Contact the ODOS team" description="Messages are the fastest way to a person who can act on your account." />
            <RowGroup>
              <ListRow divider icon="mail" title="Email" description={SUPPORT_EMAIL} onPress={() => reach(SUPPORT_EMAIL_URL, SUPPORT_EMAIL)} />
              <ListRow divider icon="phone" title="Call" description={ODOS_PHONE_DISPLAY} onPress={() => reach(ODOS_PHONE_URL, ODOS_PHONE_DISPLAY)} />
              <ListRow divider icon="message-circle" title="WhatsApp the same number" onPress={() => reach(ODOS_WHATSAPP_URL, ODOS_PHONE_DISPLAY)} />
              <ListRow divider icon="messages-square" title="Your conversations" onPress={() => mine("/(root)/screens/profileScreens/Account/Chats")} />
              <ListRow icon="store" title="Message a store about an order" onPress={() => mine("/(root)/screens/profileScreens/orders")} />
            </RowGroup>
          </View>

          <View>
            <SectionHeader title="Policies" />
            <RowGroup>
              {POLICIES.map(({ doc, icon, title }, index) => (
                <ListRow key={doc} icon={icon} title={title} divider={index < POLICIES.length - 1} onPress={() => policy(doc)} />
              ))}
            </RowGroup>
          </View>

          <View>
            <SectionHeader title="Guides and videos" description="Step-by-step guides for shopping, selling and offering services on ODOS." />
            <Button
              variant="outline"
              icon="compass"
              label="Browse resources"
              onPress={() => go("/(root)/screens/profileScreens/helpAndSupport/Resources")}
              style={styles.start}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  head: { gap: 16, paddingTop: 4 },
  topics: { marginTop: 18, marginBottom: 20 },
  sections: { gap: 36 },
  header: { marginBottom: 2 },
  start: { alignSelf: "flex-start" },
});
