import { Conversation, ConversationFrame, ConversationHeader } from "@/components/chat/Conversation";
import { SignInState } from "@/components/orders/SignInState";
import { Button, Icon, ScreenHeader, Txt, type IconName } from "@/components/ui";
import { ODOS_PHONE_DISPLAY, ODOS_PHONE_URL, ODOS_WHATSAPP_URL } from "@/constants/contact";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useConversation } from "@/hooks/useConversation";
import { updateSupportThreadStatus } from "@/services/chatService";
import type { ChatThread } from "@/types/chat";
import { goBackOr } from "@/utils/navigation";
import { problemText } from "@/utils/problemText";
import { router, useLocalSearchParams, type Href } from "expo-router";
import React, { useCallback, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";

const HELP: Href = "/(root)/screens/profileScreens/helpAndSupport/GetHelp";

/** Talking to ODOS rather than to a shop. */
export default function SupportChatScreen() {
  const params = useLocalSearchParams<{ subject?: string; fallback?: string; threadId?: string }>();
  const { user, isHydrating } = useAuth();
  const { ensureSupportThread } = useChat();
  const { colors } = useTheme();
  const { subject } = params;
  const start = useCallback(() => ensureSupportThread({ subject }), [ensureSupportThread, subject]);
  const conversation = useConversation({ threadId: params.threadId, scope: "support", start });
  const { thread, messages } = conversation;
  // A link from outside can fill this in, and the router opens a web address in the browser.
  const from = params.fallback?.match(/^\/(?!\/)/) ? (params.fallback as Href) : HELP;
  const back = () => goBackOr(router, { fallback: from });

  if (!user && !isHydrating) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.background }]}>
        <ScreenHeader title="ODOS Support" onBack={back} />
        <SignInState icon="headset" title="Log in to message the ODOS team" message="The conversation stays in your account, with everything you and the team have said." />
        <Urgent />
      </View>
    );
  }

  return (
    <ConversationFrame>
      <ConversationHeader
        onBack={back}
        face={{ name: "ODOS Support", detail: thread?.subject || undefined }}
        leading={
          <View style={[styles.face, { backgroundColor: colors.accentSoft }]}>
            <Icon name="headset" size={18} color={colors.accentInk} />
          </View>
        }
      />
      {thread && messages.length ? <Status thread={thread} /> : null}
      <Conversation
        conversation={conversation}
        placeholder="Write a message"
        empty={{ title: "How can we help?", message: "Say what happened, with the order number if there is one. The team answers here." }}
        footnote={<Urgent />}
      />
    </ConversationFrame>
  );
}

function statusOf(thread: ChatThread): { icon: IconName; words: string; tone: "accentInk" | "muted" } {
  if (thread.supportStatus === "resolved") return { icon: "circle-check", words: "Marked resolved. Write again to reopen it", tone: "accentInk" };
  if (thread.assignedAdminName) return { icon: "badge-check", words: `${thread.assignedAdminName} is on this`, tone: "accentInk" };
  return { icon: "clock", words: "Waiting for the ODOS team", tone: "muted" };
}

/** Whether anyone is there, before anything else is read. */
function Status({ thread }: { thread: ChatThread }) {
  const { accessToken } = useAuth();
  const { loadSupportThreads } = useChat();
  const { showToast, showErrorToast } = useToast();
  const { colors } = useTheme();
  const [saving, setSaving] = useState(false);
  const { icon, words, tone } = statusOf(thread);

  const resolve = async () => {
    setSaving(true);
    try {
      await updateSupportThreadStatus(thread.id, "resolved", accessToken);
      await loadSupportThreads({ silent: true });
      showToast("Marked resolved", "success");
    } catch (error) {
      showErrorToast(problemText(error, "That wasn’t saved. Try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.status, { borderColor: colors.line }]} accessibilityLiveRegion="polite">
      <Icon name={icon} size={16} color={colors[tone]} />
      <Txt variant="small" weight="medium" color={tone} style={styles.words}>
        {words}
      </Txt>
      {thread.supportStatus === "resolved" ? null : (
        <Button label="Mark resolved" variant="ghost" size="sm" loading={saving} onPress={() => void resolve()} />
      )}
    </View>
  );
}

/** A chat nobody has answered yet is little use to someone whose order is going wrong now. */
function Urgent() {
  const open = (url: string) => void Linking.openURL(url).catch(() => undefined);
  return (
    <Txt variant="small" color="muted" align="center" style={styles.urgent}>
      Urgent? Call{" "}
      <Txt variant="small" weight="medium" accessibilityRole="link" style={styles.link} onPress={() => open(ODOS_PHONE_URL)}>
        {ODOS_PHONE_DISPLAY}
      </Txt>{" "}
      or{" "}
      <Txt variant="small" weight="medium" accessibilityRole="link" style={styles.link} onPress={() => open(ODOS_WHATSAPP_URL)}>
        message it on WhatsApp
      </Txt>
      .
    </Txt>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  face: { width: 36, height: 36, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
  status: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, marginHorizontal: 16, paddingLeft: 12, paddingRight: 4, borderWidth: 1, borderRadius: radius.lg },
  words: { flex: 1 },
  urgent: { paddingHorizontal: 24, paddingVertical: 12 },
  link: { textDecorationLine: "underline" },
});
