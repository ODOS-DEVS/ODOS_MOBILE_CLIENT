import { Icon, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

const HOLE = 22;

/** A paper voucher: what it gives above the tear, how it is doing below. */
export function VoucherTicket({
  look,
  reward,
  title,
  code,
  state,
  facts,
  onPress,
}: {
  /** The cloth it is cut from. Without one it is spent paper. */
  look?: { fill: string; ink: string };
  reward: string;
  title: string;
  code: string;
  state?: string;
  facts: string;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const fill = look?.fill ?? colors.surfaceMuted;
  const color = look?.ink ?? colors.foreground;
  const body = (
    <>
      <View style={styles.top}>
        <View style={styles.line}>
          <Txt variant="label" selectable={!onPress} style={[styles.fill, { color }]} numberOfLines={1}>
            {code}
          </Txt>
          {state ? (
            <Txt variant="label" weight="bold" style={{ color }}>
              {state}
            </Txt>
          ) : null}
        </View>
        <Txt variant="title" accessibilityRole="none" style={{ color }}>
          {reward}
        </Txt>
        {title && title !== reward ? (
          <Txt numberOfLines={2} style={{ color }}>
            {title}
          </Txt>
        ) : null}
      </View>
      <View style={styles.tear}>
        <View style={[styles.hole, styles.left, { backgroundColor: colors.background }]} />
        <View style={[styles.dashes, { borderColor: color }]} />
        <View style={[styles.hole, styles.right, { backgroundColor: colors.background }]} />
      </View>
      <View style={[styles.line, styles.stub]}>
        <Txt variant="small" tabular style={[styles.fill, { color }]}>
          {facts}
        </Txt>
        {onPress ? <Icon name="ellipsis" size={20} color={color} /> : null}
      </View>
    </>
  );
  const box = [styles.ticket, { backgroundColor: fill }];
  return onPress ? (
    <Press onPress={onPress} sink={0.98} accessibilityLabel={[reward, code, state, facts].filter(Boolean).join(". ")} accessibilityHint="Opens what you can do with it" style={box}>
      {body}
    </Press>
  ) : (
    <View accessible accessibilityLabel={`Your voucher so far: ${[reward, code].filter(Boolean).join(", ")}`} style={box}>
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  ticket: { borderRadius: radius.lg, borderCurve: "continuous", overflow: "hidden" },
  fill: { flex: 1, minWidth: 0 },
  top: { padding: 20, paddingBottom: 12, gap: 4 },
  line: { flexDirection: "row", alignItems: "center", gap: 12 },
  tear: { height: HOLE, justifyContent: "center" },
  dashes: { borderTopWidth: 2, borderStyle: "dashed", marginHorizontal: HOLE, opacity: 0.35 },
  hole: { position: "absolute", width: HOLE, height: HOLE, borderRadius: HOLE / 2 },
  left: { left: -HOLE / 2 },
  right: { right: -HOLE / 2 },
  stub: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 16 },
});
