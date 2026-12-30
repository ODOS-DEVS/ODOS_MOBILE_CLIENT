import { haptic, Icon, Press, Txt, type IconName } from "@/components/ui";
import { cloth, radius, type ClothName } from "@/constants/theme";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

/** The one loud thing on a seller page: a balance, a state, or what to do when there is nothing yet. */
export function ClothPanel({
  tone,
  eyebrow,
  number,
  title,
  body,
  children,
  style,
}: {
  tone: ClothName;
  eyebrow?: string;
  /** The one number the page is about. It shrinks before it wraps. */
  number?: string;
  title?: string;
  body?: string | null;
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { fill, ink } = cloth[tone];
  return (
    <View style={[styles.panel, { backgroundColor: fill }, style]}>
      {eyebrow ? (
        <Txt variant="label" style={{ color: ink }}>
          {eyebrow}
        </Txt>
      ) : null}
      {number ? (
        <Txt variant="display" tabular numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={{ color: ink }}>
          {number}
        </Txt>
      ) : null}
      {title ? (
        <Txt variant="title" style={{ color: ink }}>
          {title}
        </Txt>
      ) : null}
      {body ? <Txt style={{ color: ink }}>{body}</Txt> : null}
      {children}
    </View>
  );
}

/** A button on cloth: the cloth's ink filled, its words in the cloth's own colour. */
export function ClothButton({ tone, label, icon, onPress }: { tone: ClothName; label: string; icon?: IconName; onPress: () => void }) {
  const { fill, ink } = cloth[tone];
  return (
    <Press
      onPress={() => {
        haptic.press();
        onPress();
      }}
      accessibilityLabel={label}
      style={[styles.button, { backgroundColor: ink }]}
    >
      {icon ? <Icon name={icon} size={18} color={fill} /> : null}
      <Txt variant="label" weight="bold" style={{ color: fill }}>
        {label}
      </Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: radius.xl, borderCurve: "continuous", padding: 22, gap: 6 },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-start",
    gap: 8,
    minHeight: 50,
    paddingHorizontal: 22,
    paddingVertical: 8,
    marginTop: 12,
    borderRadius: 18,
    borderCurve: "continuous",
  },
});
