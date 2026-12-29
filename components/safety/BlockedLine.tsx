import { useBlock } from "@/components/safety/useBlock";
import { Button, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { Block } from "@/services/safetyService";
import React from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** In place of the message box. Only the person who blocked is told why, and can undo it. */
export function BlockedLine({
  name,
  myBlockId,
  onBlockChange,
  style,
}: {
  name: string;
  myBlockId?: string | null;
  /** Reload the chat. */
  onBlockChange?: (block: Block | null) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { busy, failed, unblock } = useBlock(name, onBlockChange);
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.line, { backgroundColor: colors.surface, borderTopColor: colors.line, paddingBottom: insets.bottom + 12 }, style]}
    >
      <Txt variant="label" weight="regular" color="muted" style={styles.words}>
        {failed ? failed : myBlockId ? `You blocked ${name}. Neither of you can send messages here.` : "Messages can’t be sent in this chat."}
      </Txt>
      {myBlockId ? (
        <Button label="Unblock" variant="outline" size="sm" loading={busy} onPress={() => void unblock(myBlockId)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 12,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  words: { flexGrow: 1, flexShrink: 1, flexBasis: 180 },
});
