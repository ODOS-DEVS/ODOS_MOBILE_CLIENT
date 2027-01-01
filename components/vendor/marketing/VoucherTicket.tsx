import { Badge, Icon, Press, Txt, type BadgeTone } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

/** A voucher in two parts: what it gives, then its code and how it is doing. */
export function VoucherTicket({
  spent = false,
  reward,
  title,
  code,
  state,
  facts,
  onPress,
}: {
  /** It gives nothing any more: ended, used up, paused or turned down. */
  spent?: boolean;
  reward: string;
  title: string;
  code: string;
  state?: { label: string; tone: BadgeTone };
  facts: string;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const body = (
    <>
      <View style={styles.top}>
        <View style={styles.line}>
          <Txt variant="subheading" color={spent ? "muted" : "accentInk"} style={styles.reward}>
            {reward}
          </Txt>
          {state ? <Badge {...state} /> : null}
          {onPress ? <Icon name="ellipsis" size={18} color={colors.muted} /> : null}
        </View>
        {title && title !== reward ? (
          <Txt variant="small" numberOfLines={2}>
            {title}
          </Txt>
        ) : null}
      </View>
      <View style={[styles.stub, { borderColor: colors.line }]}>
        <Txt variant="label" weight="bold" selectable={!onPress}>
          {code}
        </Txt>
        {facts ? (
          <Txt variant="small" color="muted" tabular>
            {facts}
          </Txt>
        ) : null}
      </View>
    </>
  );
  const box = [styles.ticket, { borderColor: colors.line }];
  return onPress ? (
    <Press onPress={onPress} sink={0.98} accessibilityLabel={[reward, code, state?.label, facts].filter(Boolean).join(". ")} accessibilityHint="Opens what you can do with it" style={box}>
      {body}
    </Press>
  ) : (
    <View accessible accessibilityLabel={`Your voucher so far: ${[reward, code].filter(Boolean).join(", ")}`} style={box}>
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  ticket: { borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", paddingHorizontal: 14 },
  top: { gap: 2, paddingVertical: 12 },
  line: { flexDirection: "row", alignItems: "center", gap: 10 },
  reward: { flex: 1, minWidth: 0 },
  stub: { borderTopWidth: 1, borderStyle: "dashed", paddingVertical: 10, gap: 1 },
});
