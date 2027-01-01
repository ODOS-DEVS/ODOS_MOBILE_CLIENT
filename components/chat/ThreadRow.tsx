import { Media, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ChatThread } from "@/types/chat";
import { previewText, threadTime } from "@/utils/chatTime";
import React from "react";
import { StyleSheet, View } from "react-native";

/** Who a conversation is with: the shop for a shopper, the shopper for a shop. */
export function threadFace(thread: ChatThread, selling: boolean): { name: string; photo?: string | null } {
  if (selling) return { name: thread.counterpart.name.trim() || "Shopper", photo: thread.counterpart.avatarUrl };
  return { name: thread.store.title.trim() || thread.counterpart.name.trim() || "Shop", photo: thread.store.imageUrl };
}

/** One conversation in a list. New messages are bold and counted. */
export function ThreadRow({
  thread,
  selling = false,
  onPress,
}: {
  thread: ChatThread;
  selling?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const { name, photo } = threadFace(thread, selling);
  const unread = thread.unreadCount;
  const subject = thread.service?.title ? thread.service : thread.product;
  const about = subject?.title;
  const last = previewText(thread.lastMessageText) || (selling ? "Opened a conversation" : "No messages yet");
  const when = threadTime(thread);

  return (
    <Press
      sink={0.99}
      onPress={onPress}
      accessibilityLabel={[name, unread ? `${unread} new` : null, last, about ? `About ${about}` : null, when].filter(Boolean).join(", ")}
      style={styles.row}
    >
      <View>
        <Media source={photo} name={name} width={48} style={styles.face} />
        {about ? <Media source={subject?.imageUrl} name={about} width={22} style={[styles.about, { borderColor: colors.background }]} /> : null}
      </View>
      <View style={styles.words}>
        <View style={styles.line}>
          <Txt variant="label" weight={unread ? "bold" : "semibold"} numberOfLines={1} style={styles.name}>
            {name}
          </Txt>
          <Txt variant="caption" weight={unread ? "bold" : "medium"} color={unread ? "accentInk" : "muted"} tabular>
            {when}
          </Txt>
        </View>
        <View style={styles.line}>
          <Txt variant="small" weight={unread ? "medium" : "regular"} color={unread ? "foreground" : "muted"} numberOfLines={1} style={styles.name}>
            {last}
          </Txt>
          {unread ? (
            <View style={[styles.count, { backgroundColor: colors.accent }]}>
              <Txt variant="caption" weight="semibold" color="accentForeground" tabular maxFontSizeMultiplier={1.3}>
                {unread > 99 ? "99+" : unread}
              </Txt>
            </View>
          ) : null}
        </View>
        {about ? (
          <Txt variant="caption" color="muted" numberOfLines={1}>
            About {about}
          </Txt>
        ) : null}
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingVertical: 9 },
  face: { width: 48, height: 48, borderRadius: radius.full },
  about: { position: "absolute", right: -4, bottom: -2, width: 22, height: 22, borderRadius: 7, borderWidth: 2 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  line: { flexDirection: "row", alignItems: "center", gap: 8 },
  name: { flex: 1, minWidth: 0 },
  count: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, alignItems: "center", justifyContent: "center" },
});
