import { AssistantMessageRow } from "@/components/assistant/AssistantMessageRow";
import { Composer } from "@/components/chat/Composer";
import { ConversationFrame, ConversationHeader } from "@/components/chat/Conversation";
import { Chip, Icon, IconButton, Notice, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { canRate, useAssistant } from "@/hooks/useAssistant";
import { useSpeechInput } from "@/hooks/useSpeechInput";
import type { AssistantMessage } from "@/types/assistant";
import { assistantContextFromParams } from "@/utils/assistantContext";
import { openingQuestions } from "@/utils/assistantQuickPrompts";
import { goBackOr } from "@/utils/navigation";
import { useAuth } from "@/context/AuthContext";
import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useMemo, useRef } from "react";
import { FlatList, StyleSheet, View } from "react-native";

const openSupport = () =>
  router.push({ pathname: "/(root)/screens/support/chat", params: { subject: "Help from the ODOS Assistant", fallback: "/(root)/screens/assistant" } });

/** The ODOS Assistant: finds products and stores, and answers about orders. */
export default function AssistantScreen() {
  const params = useLocalSearchParams<Record<string, string>>();
  const { colors } = useTheme();
  const { user } = useAuth();
  const { showToast, showErrorToast } = useToast();
  const screen = params.screen ?? "assistant";
  // The params object is new on every render; its contents are what count.
  const from = JSON.stringify(params);
  const about = useMemo(() => assistantContextFromParams(JSON.parse(from)), [from]);
  const { messages, status, nudge, context, sending, send, again, rate, reset } = useAssistant(screen, about);
  const speech = useSpeechInput();
  const list = useRef<FlatList<AssistantMessage>>(null);
  const newestFirst = useMemo(() => [...messages].reverse(), [messages]);
  const started = messages.length > 1;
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
        face={{ name: "ODOS Assistant", detail: context?.product_title || context?.store_name || undefined }}
        leading={
          <View style={[styles.face, { backgroundColor: colors.accentSoft }]}>
            <Icon name="sparkles" size={20} color={colors.accentInk} />
          </View>
        }
        actions={
          <>
            {started ? <IconButton icon="plus" label="Start a new conversation" onPress={reset} /> : null}
            <IconButton icon="headset" label="Message the ODOS team" onPress={openSupport} />
          </>
        }
      />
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
              {nudge ? (
                <Press sink={0.99} onPress={() => void send(nudge.prompt)} style={[styles.nudge, { backgroundColor: colors.accentSoft }]}>
                  <Txt variant="label" color="accentInk">
                    {nudge.message}
                  </Txt>
                </Press>
              ) : null}
              <View style={styles.questions}>
                {openingQuestions(screen, context).map((question) => (
                  <Chip key={question} label={question} onPress={() => void send(question)} />
                ))}
              </View>
            </View>
          )
        }
        ListFooterComponent={
          status && !status.enabled ? (
            <Notice
              style={styles.notice}
              message="Smart answers are off right now, so I’m searching the catalogue by keyword. Product and store suggestions below are real."
            />
          ) : undefined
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
      <Composer
        placeholder="Ask about products, stores or an order"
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
    </ConversationFrame>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  face: { width: 40, height: 40, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
  // A short conversation starts at the top of the screen, not above the box.
  content: { flexGrow: 1, justifyContent: "flex-end", paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, width: "100%", maxWidth: 720, alignSelf: "center" },
  opening: { gap: 12, paddingBottom: 8 },
  questions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  nudge: { minHeight: 48, justifyContent: "center", borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 10 },
  notice: { marginBottom: 16 },
});
