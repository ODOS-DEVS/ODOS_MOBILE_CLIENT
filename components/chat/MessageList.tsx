import { MessageRow } from "@/components/chat/MessageRow";
import { PhotoViewer } from "@/components/chat/PhotoViewer";
import { ReportSheet } from "@/components/safety";
import { openLink } from "@/components/help/resources/openLink";
import { IconButton, ListRow, Sheet, confirm, duration } from "@/components/ui";
import { useToast } from "@/context/ToastContext";
import type { ChatMessage } from "@/types/chat";
import { chatLines, type ChatLine } from "@/utils/chatTime";
import { problemText } from "@/utils/problemText";
import * as Clipboard from "expo-clipboard";
import React, { useCallback, useMemo, useRef, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";

/** The messages, newest at the bottom, and what can be done with each. */
export function MessageList({
  messages,
  me,
  canReport = false,
  onDelete,
}: {
  messages: ChatMessage[];
  me: string | undefined;
  /** Only where the other side is a shop or a shopper, not ODOS. */
  canReport?: boolean;
  onDelete: (messageId: string) => Promise<void>;
}) {
  const { showToast, showErrorToast } = useToast();
  const list = useRef<FlatList<ChatLine>>(null);
  const [openedAt] = useState(() => Date.now());
  const [held, setHeld] = useState<ChatMessage | null>(null);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [away, setAway] = useState(false);
  const lines = useMemo(() => chatLines(messages), [messages]);

  const renderItem = useCallback(
    ({ item }: { item: ChatLine }) => (
      <MessageRow
        line={item}
        mine={item.message.senderUserId === me}
        isNew={Date.parse(item.message.time) > openedAt}
        onHold={setHeld}
        onOpenPhoto={setPhoto}
        onOpenFile={openLink}
      />
    ),
    [me, openedAt],
  );

  const copy = async (text: string) => {
    setHeld(null);
    await Clipboard.setStringAsync(text);
    showToast("Copied", "success");
  };

  const report = async (message: ChatMessage) => {
    setHeld(null);
    setReported(message.id);
    // iOS drops a sheet that opens while another is still sliding away.
    await new Promise((resolve) => setTimeout(resolve, duration.sheet));
    setReporting(true);
  };

  const remove = async (message: ChatMessage) => {
    setHeld(null);
    // iOS drops a dialog that opens while a sheet is still sliding away.
    await new Promise((resolve) => setTimeout(resolve, duration.sheet));
    const sure = await confirm({
      title: "Delete this message?",
      message: "It is removed for both of you.",
      confirmLabel: "Delete message",
      destructive: true,
    });
    if (!sure) return;
    await onDelete(message.id).catch((error) => showErrorToast(problemText(error, "The message wasn't deleted. Try again.")));
  };

  return (
    <View style={styles.fill}>
      {/* Inverted, so it opens on the latest message and stays there as they arrive. */}
      <FlatList
        ref={list}
        inverted
        data={lines}
        keyExtractor={(line) => line.message.id}
        renderItem={renderItem}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        onScroll={(event) => setAway(event.nativeEvent.contentOffset.y > 240)}
        scrollEventThrottle={64}
        showsVerticalScrollIndicator={false}
      />
      {away ? (
        <IconButton
          icon="chevron-down"
          label="Go to the latest message"
          variant="overlay"
          onPress={() => list.current?.scrollToOffset({ offset: 0, animated: true })}
          style={styles.latest}
        />
      ) : null}
      <Sheet open={Boolean(held)} onClose={() => setHeld(null)} title="Message">
        {held?.text ? <ListRow icon="copy" title="Copy text" onPress={() => void copy(held.text)} trailing={false} /> : null}
        {held && held.senderUserId === me ? (
          <ListRow icon="trash-2" title="Delete message" destructive onPress={() => void remove(held)} trailing={false} />
        ) : null}
        {held && !held.text && held.senderUserId !== me && held.attachmentUrl ? (
          <ListRow
            icon="external-link"
            title="Open"
            onPress={() => {
              const url = held.attachmentUrl!;
              setHeld(null);
              openLink(url);
            }}
            trailing={false}
          />
        ) : null}
        {canReport && held && held.senderUserId !== me ? (
          <ListRow icon="flag" title="Report message" onPress={() => void report(held)} trailing={false} />
        ) : null}
      </Sheet>
      <ReportSheet key={reported} open={reporting} onClose={() => setReporting(false)} target="chat_message" targetId={reported} />
      <PhotoViewer uri={photo} onClose={() => setPhoto(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, width: "100%", maxWidth: 720, alignSelf: "center" },
  latest: { position: "absolute", right: 16, bottom: 12 },
});
