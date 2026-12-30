import { VoiceNote } from "@/components/chat/VoiceNote";
import CommerceImage from "@/components/media/CommerceImage";
import { Icon, Press, Txt, haptic, useReducedMotion } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { ChatMessage } from "@/types/chat";
import { messageTime, type ChatLine } from "@/utils/chatTime";
import React, { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

/** One tick once it is sent, two in orange once it is read. */
function Receipt({ message }: { message: ChatMessage }) {
  const { colors } = useTheme();
  const { isSending, isRead } = message;
  return <Icon name={isSending ? "clock" : isRead ? "check-check" : "check"} size={15} strokeWidth={2.4} color={isRead && !isSending ? colors.accentInk : colors.muted} />;
}
const receiptWords = (message: ChatMessage) => (message.isSending ? "Sending" : message.isRead ? "Read" : "Sent");

/** One message, with the day above it when the day changes. */
export const MessageRow = memo(function MessageRow({
  line,
  mine,
  isNew,
  onHold,
  onOpenPhoto,
  onOpenFile,
}: {
  line: ChatLine;
  mine: boolean;
  /** Arrived while the conversation was open, so it rises into place. */
  isNew: boolean;
  onHold: (message: ChatMessage) => void;
  onOpenPhoto: (uri: string) => void;
  onOpenFile: (uri: string) => void;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const { message, day, endsGroup } = line;
  const { attachmentUrl: url, attachmentType: kind } = message;
  const ink = mine ? "background" : "foreground";
  const hold = () => {
    haptic.press();
    onHold(message);
  };

  const more = {
    accessibilityHint: "Hold for more",
    accessibilityActions: [{ name: "longpress", label: "More" }],
    onAccessibilityAction: () => onHold(message),
  };

  return (
    <View>
      {day ? (
        <Txt variant="caption" color="muted" align="center" style={styles.day}>
          {day}
        </Txt>
      ) : null}
      <Animated.View
        entering={isNew && !reduced ? FadeInDown.duration(200) : undefined}
        style={[styles.row, mine ? styles.mine : null, { marginBottom: endsGroup ? 12 : 3 }]}
      >
        <Pressable
          onLongPress={message.isSending ? undefined : hold}
          delayLongPress={350}
          // A photo, file or voice note has its own button, which a screen reader can't reach inside another.
          accessible={!url}
          accessibilityRole="text"
          {...more}
          style={[
            styles.bubble,
            { backgroundColor: mine ? colors.foreground : colors.surfaceMuted },
            endsGroup ? (mine ? styles.tailMine : styles.tailTheirs) : null,
            message.isSending ? styles.sending : null,
          ]}
        >
          {url && kind === "image" ? (
            <Press sink={0.99} {...more} accessibilityLabel="Open photo" onPress={() => onOpenPhoto(url)} onLongPress={hold} style={styles.photo}>
              <CommerceImage source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" />
            </Press>
          ) : null}
          {url && kind === "audio" ? (
            <View style={styles.words}>
              <VoiceNote uri={url} seconds={message.attachmentDurationSeconds ?? 0} onDark={mine} />
            </View>
          ) : null}
          {url && kind === "file" ? (
            <Press sink={0.99} {...more} onPress={() => onOpenFile(url)} onLongPress={hold} style={styles.file}>
              <Icon name="file-text" size={20} color={colors[ink]} />
              <Txt variant="label" color={ink} numberOfLines={2} style={styles.fileName}>
                {message.attachmentName ?? "File"}
              </Txt>
            </Press>
          ) : null}
          {message.text ? (
            <Txt color={ink} style={styles.words}>
              {message.text}
            </Txt>
          ) : null}
        </Pressable>
        {endsGroup || message.isSending ? (
          <View accessible accessibilityLabel={mine ? `${messageTime(message)}, ${receiptWords(message)}` : messageTime(message)} style={styles.meta}>
            <Txt variant="caption" color="muted" tabular>
              {messageTime(message)}
            </Txt>
            {mine ? <Receipt message={message} /> : null}
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  day: { paddingTop: 8, paddingBottom: 14 },
  row: { alignItems: "flex-start", maxWidth: 520 },
  mine: { alignItems: "flex-end", alignSelf: "flex-end" },
  bubble: { maxWidth: "84%", borderRadius: 16, borderCurve: "continuous", overflow: "hidden" },
  tailMine: { borderBottomRightRadius: 5 },
  tailTheirs: { borderBottomLeftRadius: 5 },
  sending: { opacity: 0.6 },
  photo: { width: 224, maxWidth: "100%", aspectRatio: 1 },
  words: { paddingHorizontal: 13, paddingVertical: 8 },
  file: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, paddingHorizontal: 14 },
  fileName: { flexShrink: 1 },
  meta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4, marginHorizontal: 4 },
});
