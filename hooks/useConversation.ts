import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import { CONNECTION_RESUMED, useRealtime } from "@/context/RealtimeContext";
import { useToast } from "@/context/ToastContext";
import { useChatMessagePolling } from "@/hooks/useChatMessagePolling";
import type { ChatAttachmentUpload } from "@/services/chatService";
import type { ChatMessage, ChatThread, ChatThreadScope } from "@/types/chat";
import { problemText } from "@/utils/problemText";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

const NONE: ChatMessage[] = [];

/**
 * One conversation: finding or starting it, its messages, and writing in it.
 * `start` runs when there is no thread to open yet; it must keep its identity.
 */
export function useConversation({
  threadId: given,
  scope,
  start,
}: {
  threadId?: string;
  scope: ChatThreadScope;
  start: (() => Promise<ChatThread>) | null;
}) {
  const { user } = useAuth();
  const { showErrorToast } = useToast();
  const { subscribe } = useRealtime();
  const chat = useChat();
  const { loadMessages, sendMessage, deleteMessage, loadCustomerThreads, loadVendorThreads, loadSupportThreads } = chat;
  const [threadId, setThreadId] = useState(given ?? "");
  const [error, setError] = useState<unknown>(null);
  const [loaded, setLoaded] = useState(false);
  const [sending, setSending] = useState(false);
  const me = user?.id;
  const run = useRef(0);

  const open = useCallback(async () => {
    if (!me) return;
    const mine = ++run.current;
    setError(null);
    try {
      let id = threadId;
      if (!id) {
        if (!start) throw new Error("There is no conversation to open.");
        id = (await start()).id;
        if (mine !== run.current) return;
        // Changing the id opens it again, this time to read it.
        setThreadId(id);
        return;
      }
      await loadMessages(id, { silent: true });
      if (mine === run.current) setLoaded(true);
    } catch (problem) {
      if (mine === run.current) setError(problem);
    }
  }, [loadMessages, me, start, threadId]);

  useFocusEffect(
    useCallback(() => {
      void open();
      return () => {
        run.current += 1;
      };
    }, [open]),
  );

  // The names, pictures and status in the header come with the list of threads.
  useFocusEffect(
    useCallback(() => {
      if (!me) return;
      const load = { customer: loadCustomerThreads, vendor: loadVendorThreads, support: loadSupportThreads }[scope];
      void load({ silent: true });
    }, [loadCustomerThreads, loadSupportThreads, loadVendorThreads, me, scope]),
  );

  useChatMessagePolling(threadId, loadMessages);

  // Reading marks as read, so only the conversation on screen catches up.
  useFocusEffect(
    useCallback(() => {
      if (!threadId) return;
      return subscribe(CONNECTION_RESUMED, () => void loadMessages(threadId, { silent: true }).catch(() => undefined));
    }, [loadMessages, subscribe, threadId]),
  );

  const messages = chat.messagesByThread[threadId] ?? NONE;

  // Reading the thread is what marks it read, so an answer that lands while it
  // is open has to be read again or it would stay counted as new.
  const latest = messages[messages.length - 1];
  const unread = latest && latest.senderUserId !== me && !latest.isRead ? latest.id : null;
  useEffect(() => {
    if (unread && loaded) void loadMessages(threadId, { silent: true }).catch(() => undefined);
  }, [loadMessages, loaded, threadId, unread]);

  const send = useCallback(
    async (text: string, attachment?: ChatAttachmentUpload) => {
      setSending(true);
      try {
        await sendMessage(threadId, text, attachment);
        return true;
      } catch (problem) {
        showErrorToast(problemText(problem, "Your message wasn't sent. Try again."));
        return false;
      } finally {
        setSending(false);
      }
    },
    [sendMessage, showErrorToast, threadId],
  );

  const remove = useCallback((messageId: string) => deleteMessage(threadId, messageId), [deleteMessage, threadId]);

  return {
    me,
    thread: chat.getThreadById(threadId),
    threadId,
    messages,
    /** Cached messages show at once; only a first visit waits. */
    state: messages.length || loaded ? ("ready" as const) : error ? ("failed" as const) : ("opening" as const),
    error,
    retry: open,
    sending,
    send,
    remove,
  };
}
