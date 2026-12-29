import { Disclosure } from "@/components/help/Disclosure";
import { Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const LONG = 420;

export function ProductDescription({ text }: { text?: string }) {
  const [open, setOpen] = useState(false);
  const words = text?.trim();
  if (!words) return null;
  const long = words.length > LONG;
  return (
    <View style={styles.words}>
      <Txt color="muted" selectable>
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
    <Disclosure title={`Product details (${specs.length})`}>
      {specs.map((spec, index) => {
        const [name, ...rest] = spec.split(":");
        const value = rest.join(":").trim();
        return (
          <View key={spec} style={[styles.spec, index ? { borderTopWidth: 1, borderTopColor: colors.line } : null]}>
            {value ? (
              <Txt variant="label" weight="regular" color="muted" style={styles.name}>
                {name.trim()}
              </Txt>
            ) : null}
            <Txt variant="label" weight="regular" style={styles.value}>
              {value || spec}
            </Txt>
          </View>
        );
      })}
    </Disclosure>
  );
}

const styles = StyleSheet.create({
  words: { gap: 4 },
  more: { paddingVertical: 12, textDecorationLine: "underline", alignSelf: "flex-start" },
  spec: { flexDirection: "row", gap: 12, paddingVertical: 10 },
  name: { width: "38%" },
  value: { flex: 1 },
});
