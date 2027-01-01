import { AssistantFace } from "@/components/assistant/AssistantFace";
import { AssistantMessageRow } from "@/components/assistant/AssistantMessageRow";
import { AssistantPermission } from "@/components/assistant/AssistantPermission";
import { Composer } from "@/components/chat/Composer";
import { ConversationFrame, ConversationHeader } from "@/components/chat/Conversation";
import { Chip, IconButton, ListRow, Press, RowGroup, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { canRate, useAssistant } from "@/hooks/useAssistant";
import { useAssistantPermission } from "@/hooks/useAssistantPermission";
import { useSpeechInput } from "@/hooks/useSpeechInput";
import type { AssistantMessage } from "@/types/assistant";
import { assistantContextFromParams } from "@/utils/assistantContext";
import { openingQuestions } from "@/utils/assistantQuickPrompts";
import { goBackOr } from "@/utils/navigation";
import { useAuth } from "@/context/AuthContext";
import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useMemo, useRef } from "react";
import { FlatList, ScrollView, StyleSheet, View } from "react-native";

const openSupport = () =>
  router.push({ pathname: "/(root)/screens/support/chat", params: { subject: "Help from the ODOS Assistant", fallback: "/(root)/screens/assistant" } });

/** The ODOS Assistant: finds and compares products, services and shops, and answers about orders. */
export default function AssistantScreen() {
  const params = useLocalSearchParams<Record<string, string>>();
  const { colors } = useTheme();
  const { user } = useAuth();
  const { showToast, showErrorToast } = useToast();
  const screen = params.screen ?? "assistant";
  // The params object is new on every render; its contents are what count.
  const from = JSON.stringify(params);
  const about = useMemo(() => assistantContextFromParams(JSON.parse(from)), [from]);
  const { messages, status, statusFailed, nudge, context, sending, send, again, rate, reset } = useAssistant(screen, about);
  const { allowed, allow } = useAssistantPermission(user?.id);
  // Without the AI service nothing leaves ODOS, so there is nothing to ask.
  const ready = status?.enabled === false || allowed;
  const mustAsk = !allowed && (status?.enabled || statusFailed);
  const speech = useSpeechInput();
  const list = useRef<FlatList<AssistantMessage>>(null);
  // Its hello heads the page, not as a message.
  const newestFirst = useMemo(() => messages.filter((message) => message.id !== "welcome").reverse(), [messages]);
  const started = newestFirst.length > 0;
  const followUps = newestFirst[0]?.followUps ?? [];
  const latest = messages[messages.length - 1]?.id;

  const onRate = useCallback(
    (id: string, rating: 1 | -1) => {
      void rate(id, rating).then((saved) => {
        if (!saved) showErrorToast("That wasn’t saved. Try again.");
      });
    },
    [rate, showErrorToast],
  );
  const onCopy = useCallback(
    (text: string) => {
      void Clipboard.setStringAsync(text).then(() => showToast("Copied", "success"));
    },
    [showToast],
  );

  return (
    <ConversationFrame>
      <ConversationHeader
        onBack={() => goBackOr(router, { fallback: "/(root)/(tabs)" })}
        face={{ name: "Assistant", detail: context?.product_title || context?.store_name || undefined }}
        leading={<AssistantFace size={36} busy={sending} />}
        actions={
          <>
            {started ? <IconButton icon="plus" label="Start a new conversation" onPress={reset} /> : null}
            <IconButton icon="headset" label="Message the ODOS team" onPress={openSupport} />
          </>
        }
      />
      {ready ? (
        <>
          <FlatList
            ref={list}
            inverted
            style={styles.fill}
            data={newestFirst}
            keyExtractor={(message) => message.id}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
            // Inverted: the header is the end of the conversation, the footer its beginning.
            ListHeaderComponent={
              started ? undefined : (
                <View style={styles.opening}>
                  <View>
                    <Txt variant="heading">
                      {context?.product_title || context?.store_name ? "What would you like to know?" : "What are you looking for?"}
                    </Txt>
                    <Txt variant="small" color="muted" style={styles.hello}>
                      {context?.product_title || context?.store_name ? messages[0]?.content : "Say it your way, with a price or a colour. I can also follow your orders."}
                    </Txt>
                  </View>
                  {/* The words above already say which shop this is about. */}
                  {nudge && nudge.kind !== "store_reference" ? (
                    <Press sink={0.99} onPress={() => void send(nudge.prompt)} style={[styles.nudge, { backgroundColor: colors.accentSoft }]}>
                      <Txt variant="label">{nudge.message}</Txt>
                    </Press>
                  ) : null}
                  <RowGroup>
                    {openingQuestions(screen, context).map(({ icon, question }, index, all) => (
                      <ListRow key={question} icon={icon} title={question} divider={index < all.length - 1} onPress={() => void send(question)} />
                    ))}
                  </RowGroup>
                </View>
              )
            }
            renderItem={({ item }) => (
              <AssistantMessageRow
                message={item}
                last={item.id === latest}
                rateable={Boolean(user) && canRate(item)}
                onRate={onRate}
                onAgain={again}
                onCopy={onCopy}
                onSupport={openSupport}
              />
            )}
          />
          {/* One tap to go on, just above where they would type it. */}
          {followUps.length && !sending ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={styles.nextBar}
              contentContainerStyle={styles.next}
            >
              {followUps.map((question) => (
                <Chip key={question} label={question} onPress={() => void send(question)} style={[styles.ask, { borderColor: colors.line, backgroundColor: colors.background }]} />
              ))}
            </ScrollView>
          ) : null}
          <Composer
            placeholder="Ask about anything on ODOS"
            sending={sending}
            onSend={send}
            dictation={
              speech.isSupported
                ? {
                    listening: speech.isListening,
                    toggle: (onWords) => (speech.isListening ? speech.stopListening() : void speech.startListening(onWords)),
                  }
                : null
            }
          />
        </>
      ) : mustAsk ? (
        <AssistantPermission provider={status?.provider} onAllow={allow} />
      ) : (
        <View style={styles.fill} />
      )}
    </ConversationFrame>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // A short conversation starts at the top of the screen, not above the box.
  content: { flexGrow: 1, justifyContent: "flex-end", paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, width: "100%", maxWidth: 720, alignSelf: "center" },
  nextBar: { flexGrow: 0, width: "100%", maxWidth: 720, alignSelf: "center" },
  next: { gap: 8, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 2 },
  ask: { borderWidth: 1 },
  opening: { gap: 14, paddingTop: 8 },
  hello: { marginTop: 2 },
  nudge: { minHeight: 44, justifyContent: "center", borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 10 },
});
