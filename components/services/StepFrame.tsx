import { useBottomChrome } from "@/components/product/useBottomChrome";
import { BottomBar, Notice, ScreenHeader, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useResponsive } from "@/styles/responsive";
import React, { useEffect, useState } from "react";
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";

/** One slim piece per question, filled as each is reached. */
export function StepDots({ count, at }: { count: number; at: number }) {
  const { colors } = useTheme();
  if (count < 2) return null;
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={`Step ${at + 1} of ${count}`} style={styles.dots}>
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={[styles.piece, { backgroundColor: index <= at ? colors.accent : colors.line }]} />
      ))}
    </View>
  );
}

/** Android's own back button goes to the question before, as the arrow does. */
export function useStepBack(at: number, onBack: () => void) {
  useEffect(() => {
    if (!at) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      onBack();
      return true;
    });
    return () => back.remove();
  }, [at, onBack]);
}

/** One question to a page: its name, the answer under it, and one button that stays put. */
export function StepFrame({
  header,
  title,
  hint,
  at,
  count,
  onBack,
  refusal,
  bar,
  children,
}: {
  /** The small line in the header: what this is all for. */
  header: string;
  title: string;
  hint?: string;
  at: number;
  count: number;
  /** To the question before. From the first one, back leaves the page. */
  onBack: () => void;
  refusal?: string | null;
  bar: React.ReactNode;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const [barHeight, setBarHeight] = useState(0);
  useBottomChrome(barHeight);
  useStepBack(at, onBack);

  const wide = { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: horizontalPadding } as const;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={[styles.fill, { backgroundColor: colors.background }]}>
      <ScreenHeader title={header} onBack={at ? onBack : undefined} actions={<StepDots count={count} at={at} />} />
      <ScrollView key={at} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[wide, styles.content]}>
        <View style={styles.head}>
          <Txt variant="heading">{title}</Txt>
          {hint ? <Txt variant="small" color="muted">{hint}</Txt> : null}
        </View>
        <View style={styles.body}>{children}</View>
      </ScrollView>
      <View onLayout={(event) => setBarHeight(event.nativeEvent.layout.height)}>
        {refusal ? (
          <View style={[wide, styles.refusal]}>
            <Notice tone="danger" message={refusal} />
          </View>
        ) : null}
        <BottomBar>{bar}</BottomBar>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  dots: { flexDirection: "row", alignItems: "center", gap: 4, marginRight: 4 },
  piece: { width: 18, height: 4, borderRadius: 2 },
  content: { paddingTop: 6, paddingBottom: 28 },
  head: { gap: 3, marginBottom: 16 },
  body: { gap: 24 },
  refusal: { paddingVertical: 10 },
});
