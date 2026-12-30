import { Button, ListRow, Notice, RowGroup, ScreenHeader, SectionHeader, Txt, type IconName } from "@/components/ui";
import {
  DATA_CONTROLS,
  DELETION_NOTE,
  LEGAL_EMAIL,
  PRIVACY_POLICY,
  PRIVACY_URL,
  RETURNS_POLICY,
  SELL_ON_ODOS,
  TERMS_OF_SERVICE,
  TERMS_URL,
  type LegalDocument,
} from "@/constants/legal";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useResponsive } from "@/styles/responsive";
import { goBackOr } from "@/utils/navigation";
import { router, useLocalSearchParams, type Href } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import React from "react";
import { Linking, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const HERE = "/(root)/screens/profileScreens/helpAndSupport/LegalPolicy";

const DOCUMENTS: { document: LegalDocument; icon: IconName; url?: string }[] = [
  { document: TERMS_OF_SERVICE, icon: "file-text", url: TERMS_URL },
  { document: PRIVACY_POLICY, icon: "shield-check", url: PRIVACY_URL },
  { document: RETURNS_POLICY, icon: "rotate-cw" },
  { document: SELL_ON_ODOS, icon: "store" },
];

/** The list of policies, or one of them when the link names it. */
export default function PoliciesScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const { doc } = useLocalSearchParams<{ doc?: string }>();
  const chosen = DOCUMENTS.find(({ document }) => document.slug === doc);
  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title={chosen ? chosen.document.title : "Policies"}
        onBack={() => goBackOr(router, { fallback: "/(root)/(tabs)/profile" as Href })}
      />
      <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 32 }]}>
        {chosen ? <Policy document={chosen.document} url={chosen.url} /> : <Contents />}
        <Questions />
      </ScrollView>
    </View>
  );
}

function Contents() {
  const { requireAuth } = useRequireAuth();
  return (
    <>
      <RowGroup>
        {DOCUMENTS.map(({ document, icon }, index) => (
          <ListRow
            key={document.slug}
            icon={icon}
            title={document.title}
            description={document.lede}
            divider={index < DOCUMENTS.length - 1}
            onPress={() => router.push(`${HERE}?doc=${document.slug}` as Href)}
          />
        ))}
      </RowGroup>
      <View style={styles.group}>
        <SectionHeader title="Your data" description="Everything the privacy policy describes can be changed or removed from inside the app." />
        <RowGroup>
          {DATA_CONTROLS.map((control, index) => (
            <ListRow
              key={control.href}
              icon={control.icon}
              title={control.label}
              description={control.description}
              destructive={control.destructive}
              divider={index < DATA_CONTROLS.length - 1}
              onPress={() => {
                if (requireAuth({ title: "Log in to manage your data", message: "These settings are part of your account." })) router.push(control.href as Href);
              }}
            />
          ))}
        </RowGroup>
        <Notice title={DELETION_NOTE.title} message={DELETION_NOTE.body} style={styles.note} />
      </View>
    </>
  );
}

function Policy({ document, url }: { document: LegalDocument; url?: string }) {
  const { colors } = useTheme();
  return (
    <>
      <Txt color="muted">{document.lede}</Txt>
      {document.sections.map((section) => (
        <View key={section.heading} style={styles.section}>
          <Txt variant="subheading" accessibilityRole="header">
            {section.heading}
          </Txt>
          {section.blocks.map((block, index) =>
            block.kind === "text" ? (
              <Txt key={index}>{block.body}</Txt>
            ) : (
              <View key={index} style={styles.list}>
                {block.items.map((item) => (
                  <View key={item.body} style={styles.point}>
                    <View style={[styles.dot, { backgroundColor: colors.muted }]} />
                    <Txt style={styles.fill}>
                      {item.term ? <Txt weight="semibold">{`${item.term}: `}</Txt> : null}
                      {item.body}
                    </Txt>
                  </View>
                ))}
              </View>
            ),
          )}
        </View>
      ))}
      {url ? (
        <Button
          variant="outline"
          icon="external-link"
          label="Read it on the web"
          onPress={() => void WebBrowser.openBrowserAsync(url).catch(() => undefined)}
          style={styles.start}
        />
      ) : null}
    </>
  );
}

function Questions() {
  const { showErrorToast } = useToast();
  return (
    <View style={styles.questions}>
      <Txt variant="small" color="muted">
        Questions about these policies, your data or deleting your account? Write to us.
      </Txt>
      <Button
        variant="outline"
        size="sm"
        icon="mail"
        label={LEGAL_EMAIL}
        onPress={() => Linking.openURL(`mailto:${LEGAL_EMAIL}`).catch(() => showErrorToast(`Write to us at ${LEGAL_EMAIL}.`))}
        style={styles.start}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { gap: 22, paddingTop: 4 },
  group: { gap: 0 },
  note: { marginTop: 14 },
  section: { gap: 8 },
  list: { gap: 8 },
  point: { flexDirection: "row", gap: 12 },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 9 },
  fill: { flex: 1 },
  start: { alignSelf: "flex-start" },
  questions: { gap: 12, paddingTop: 8 },
});
