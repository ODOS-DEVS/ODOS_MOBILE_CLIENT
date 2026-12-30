import { Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const LONG = 280;

export function ProductDescription({ text }: { text?: string }) {
  const [open, setOpen] = useState(false);
  const words = text?.trim();
  if (!words) return null;
  const long = words.length > LONG;
  return (
    <View style={styles.words}>
      <Txt selectable>
        {long && !open ? `${words.slice(0, LONG).trimEnd()}…` : words}
      </Txt>
      {long ? (
        <Txt variant="label" weight="semibold" accessibilityRole="button" onPress={() => setOpen((now) => !now)} style={styles.more}>
          {open ? "Show less" : "Show more"}
        </Txt>
      ) : null}
    </View>
  );
}

/** What the seller listed about it, such as "Material: cotton". */
export function ProductSpecs({ specs }: { specs: string[] }) {
  const { colors } = useTheme();
  if (specs.length === 0) return null;
  return (
    <View style={[styles.specs, { borderColor: colors.line }]}>
      {specs.map((spec, index) => {
        // A name and its value are parted by a tab, or a colon when typed by hand.
        const [, name = "", value = ""] = /^([^\t:]+)[\t:]\s*(.+)$/.exec(spec) ?? [];
        return (
          <View key={spec} style={[styles.spec, index ? { borderTopWidth: 1, borderTopColor: colors.line } : null]}>
            {value ? (
              <Txt variant="small" color="muted" style={styles.name}>
                {name.trim()}
              </Txt>
            ) : null}
            <Txt variant="small" style={styles.value}>
              {value || spec}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  words: { gap: 4 },
  more: { paddingVertical: 8, alignSelf: "flex-start" },
  specs: { borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", paddingHorizontal: 14 },
  spec: { flexDirection: "row", gap: 12, paddingVertical: 10 },
  name: { width: "38%" },
  value: { flex: 1 },
});
