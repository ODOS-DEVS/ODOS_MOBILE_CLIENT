import { Composer } from "@/components/chat/Composer";
import { MessageList } from "@/components/chat/MessageList";
import { Chip, ChipRow, ErrorState, IconButton, Media, Press, Skeleton, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { useConversation } from "@/hooks/useConversation";
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Face = { name: string; photo?: string | null; detail?: string; onPress?: () => void; onPressLabel?: string };

/** Who is on the other end, with a way back and a way to their page. */
export function ConversationHeader({
  face,
  leading,
  onBack,
  actions,
}: {
  face: Face;
  /** Instead of a photo. */
  leading?: React.ReactNode;
  onBack: () => void;
  actions?: React.ReactNode;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const who = (
    <>
      {leading ?? <Media source={face.photo} name={face.name} width={40} style={styles.face} />}
      <View style={styles.names}>
        <Txt variant="subheading" accessibilityRole="header" numberOfLines={1}>
          {face.name}
        </Txt>
        {face.detail ? (
          <Txt variant="caption" color="muted" numberOfLines={1}>
            {face.detail}
          </Txt>
        ) : null}
      </View>
    </>
  );
  return (
    <View style={[styles.header, { backgroundColor: colors.background, borderBottomColor: colors.line, paddingTop: insets.top + 4 }]}>
      <IconButton icon="arrow-left" label="Back" onPress={onBack} />
      {face.onPress ? (
        <Press sink={0.99} onPress={face.onPress} accessibilityLabel={face.onPressLabel} style={styles.who}>
          {who}
        </Press>
      ) : (
        <View style={styles.who}>{who}</View>
      )}
      {actions}
    </View>
  );
}

/** Keeps the message box above the keyboard. */
export function ConversationFrame({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <KeyboardAvoidingView
      style={[styles.fill, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {children}
    </KeyboardAvoidingView>
  );
}

function Opening() {
  return (
    <View style={styles.opening} accessibilityLabel="Opening the conversation" accessibilityRole="progressbar">
      <Skeleton width="58%" height={44} round={18} />
      <Skeleton width="42%" height={44} round={18} style={styles.right} />
      <Skeleton width="66%" height={66} round={18} />
      <Skeleton width="50%" height={44} round={18} style={styles.right} />
    </View>
  );
}

/** The messages and the box, whoever they are with. */
export function Conversation({
  conversation,
  placeholder,
  empty,
  replies = [],
  footnote,
  blocked,
  canReport,
}: {
  conversation: ReturnType<typeof useConversation>;
  placeholder: string;
  /** Before the first message. */
  empty: { title: string; message: string };
  /** Ready-made answers, sent with one tap. */
  replies?: readonly string[];
  /** Under the messages while the keyboard is down. */
  footnote?: React.ReactNode;
  /** Takes the place of the message box when nothing can be written. */
  blocked?: React.ReactNode;
  /** Offers "Report message" on what the other side wrote. */
  canReport?: boolean;
}) {
  const { state, messages, me, error, retry, send, sending, remove } = conversation;
  const [typing, setTyping] = useState(false);

  if (state === "opening") return <Opening />;
  if (state === "failed") {
    return (
      <View style={styles.middle}>
        <ErrorState error={error} title="This conversation didn’t open" onRetry={() => void retry()} />
      </View>
    );
  }

  return (
    <>
      {messages.length ? (
        <MessageList messages={messages} me={me} canReport={canReport} onDelete={remove} />
      ) : (
        <View style={[styles.middle, styles.empty]}>
          <Txt variant="subheading" align="center">
            {empty.title}
          </Txt>
          <Txt variant="label" weight="regular" color="muted" align="center" style={styles.emptyWords}>
            {empty.message}
          </Txt>
        </View>
      )}
      {typing ? null : footnote}
      {blocked ?? (
        <>
          {replies.length ? (
            <ChipRow inset={16} style={styles.replies}>
              {replies.map((reply) => (
                <Chip key={reply} label={reply} disabled={sending} onPress={() => void send(reply)} />
              ))}
            </ChipRow>
          ) : null}
          <Composer attachments placeholder={placeholder} sending={sending} onSend={send} onFocusChange={setTyping} />
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingBottom: 8, borderBottomWidth: 1 },
  who: { flex: 1, minWidth: 0, minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10 },
  face: { width: 40, height: 40, borderRadius: radius.full },
  names: { flex: 1, minWidth: 0 },
  opening: { flex: 1, padding: 16, gap: 14, justifyContent: "flex-end" },
  right: { alignSelf: "flex-end" },
  middle: { flex: 1, justifyContent: "center" },
  empty: { alignItems: "center", gap: 6, paddingHorizontal: 32 },
  emptyWords: { maxWidth: 320 },
  replies: { flexShrink: 0, marginBottom: 10 },
});
