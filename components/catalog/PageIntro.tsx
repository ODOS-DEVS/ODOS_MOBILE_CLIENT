import { Media, ScreenHeader, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { StyleSheet, View } from "react-native";

/** A fill and an ink that reads on it. */
export type Cloth = { fill: string; ink: string };

const WINDOW = 172;

/** The back button and actions of a page that opens on cloth. The colour carries on into its `PageIntro`. */
export function PageBar({ cloth, ...header }: { cloth?: Cloth } & Omit<React.ComponentProps<typeof ScreenHeader>, "title" | "subtitle" | "style">) {
  const focused = useIsFocused();
  return (
    <>
      {cloth && focused ? <StatusBar style={cloth.ink === "#ffffff" ? "light" : "dark"} /> : null}
      <ScreenHeader {...header} style={cloth ? { backgroundColor: cloth.fill } : undefined} />
    </>
  );
}

/** The name of a list and a line about it, above the list itself. With `cloth` it is the page's one big field of colour. */
export function PageIntro({
  title,
  message,
  inset,
  cloth,
  photo,
  children,
}: {
  title?: string;
  message?: string;
  inset: number;
  cloth?: Cloth;
  /** Seen through a round window in the corner of the cloth. */
  photo?: React.ComponentProps<typeof Media>["source"];
  children?: React.ReactNode;
}) {
  const ink = cloth ? { color: cloth.ink } : null;
  return (
    <View style={[styles.intro, { paddingHorizontal: inset }, cloth ? [styles.cloth, { backgroundColor: cloth.fill }] : null, cloth && photo ? styles.withPhoto : null]}>
      {cloth ? <View pointerEvents="none" style={[styles.above, { backgroundColor: cloth.fill }]} /> : null}
      {cloth && photo ? (
        <View pointerEvents="none" style={styles.frame}>
          <Media source={photo} name={title ?? ""} width={WINDOW} style={styles.window} />
        </View>
      ) : null}
      {title ? (
        <Txt variant={cloth ? "hero" : "title"} maxFontSizeMultiplier={1.4} style={ink}>
          {title}
        </Txt>
      ) : null}
      {message ? (
        <Txt weight={cloth ? "medium" : undefined} color="muted" style={[styles.message, ink, cloth && photo ? styles.beside : null]}>
          {message}
        </Txt>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 6, paddingTop: 8, paddingBottom: 20 },
  cloth: { gap: 10, paddingTop: 10, paddingBottom: 26, marginBottom: 20, borderBottomLeftRadius: radius.sheet, borderBottomRightRadius: radius.sheet, borderCurve: "continuous" },
  // Pulling the list down shows more cloth, not a white gap.
  above: { position: "absolute", left: 0, right: 0, bottom: "100%", height: 600 },
  withPhoto: { minHeight: 214 },
  frame: { ...StyleSheet.absoluteFill, overflow: "hidden", borderBottomRightRadius: radius.sheet },
  window: { position: "absolute", right: -WINDOW * 0.16, bottom: -WINDOW * 0.2, width: WINDOW, height: WINDOW, borderRadius: WINDOW / 2 },
  message: { maxWidth: 560 },
  beside: { maxWidth: "56%" },
});
