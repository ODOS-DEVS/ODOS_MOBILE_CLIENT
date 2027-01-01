import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/services/apiClient";
import { assistantService, type AssistantAnswer } from "@/services/assistantService";
import type { AssistantMessage, AssistantNudge, AssistantReferenceContext, AssistantStatus } from "@/types/assistant";
import { welcomeFor } from "@/utils/assistantQuickPrompts";
import { useCallback, useEffect, useRef, useState } from "react";

/** What the API takes: this many earlier messages, each cut to this length. */
const HISTORY = 10;
const LONGEST = 4000;
const SHOWN = 12;

let count = 0;
const localId = () => `local-${Date.now()}-${++count}`;

/** Only an answer the server stored can be rated. */
export const canRate = (message: AssistantMessage) => message.role === "assistant" && message.id !== "welcome" && !message.id.startsWith("local-");

/** One conversation with the assistant. Signed in, it picks up where it was left. */
export function useAssistant(screen: string, about: AssistantReferenceContext | null) {
  const { accessToken } = useAuth();
  const [messages, setMessages] = useState<AssistantMessage[]>(() => [welcomeFor(about)]);
  const [context, setContext] = useState(about);
  const [nudge, setNudge] = useState<AssistantNudge | null>(null);
  const [status, setStatus] = useState<AssistantStatus | null>(null);
  const [statusFailed, setStatusFailed] = useState(false);
  const [sending, setSending] = useState(false);
  const written = Boolean(status?.enabled);
  const conversationId = useRef<string | null>(null);
  const request = useRef<AbortController | null>(null);
  // An earlier conversation that arrives late must not replace a new question.
  const touched = useRef(false);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    const control = new AbortController();
    assistantService
      .status(control.signal)
      .then(setStatus)
      .catch(() => !control.signal.aborted && setStatusFailed(true));
    return () => control.abort();
  }, []);

  useEffect(() => {
    const control = new AbortController();
    assistantService
      .session(accessToken, screen, about, control.signal)
      .then((session) => {
        if (control.signal.aborted || touched.current) return;
        conversationId.current = session.conversationId;
        const now = session.context ?? about;
        setContext(now);
        setNudge(session.nudge);
        setMessages([welcomeFor(now), ...session.messages]);
      })
      .catch(() => undefined);
    return () => control.abort();
  }, [about, accessToken, screen]);

  const ask = useCallback(
    async (question: AssistantMessage, before: AssistantMessage[]) => {
      touched.current = true;
      const control = new AbortController();
      request.current = control;
      const waiting: AssistantMessage = { id: localId(), role: "assistant", content: "", createdAt: Date.now(), pending: true };
      const change = (next: Partial<AssistantMessage>) =>
        setMessages((current) => current.map((item) => (item.id === waiting.id ? { ...item, ...next } : item)));

      setSending(true);
      setMessages([...before, { ...question, failed: false }, waiting]);
      const body = {
        message: question.content,
        history: before
          .filter((item) => item.id !== "welcome" && !item.failed && item.content.trim())
          .slice(-HISTORY)
          .map(({ role, content }) => ({ role, content: content.slice(0, LONGEST) })),
        screen,
        conversation_id: conversationId.current,
        context,
        // "The second one" means the second of these.
        shown_product_ids: (before.findLast((item) => item.products?.length)?.products ?? []).slice(0, SHOWN).map((product) => product.id),
      };
      try {
        let answer: AssistantAnswer;
        if (written) {
          answer = await assistantService.askStreaming(accessToken, body, (content) => change({ content }), control.signal);
        } else {
          answer = await assistantService.ask(accessToken, body, control.signal);
        }
        if (answer.conversationId) conversationId.current = answer.conversationId;
        const { conversationId: _, messageId, ...said } = answer;
        change({ ...said, id: messageId ?? waiting.id, pending: false });
      } catch (error) {
        if (control.signal.aborted) return;
        // The server may already have this question, so it is asked again only when the person says so.
        setMessages([...before, { ...question, failed: true, problem: error instanceof ApiError && error.status ? error.message : null }]);
      } finally {
        if (request.current === control) {
          request.current = null;
          setSending(false);
        }
      }
    },
    [accessToken, context, screen, written],
  );

  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || request.current) return false;
      void ask({ id: localId(), role: "user", content, createdAt: Date.now() }, messages);
      return true;
    },
    [ask, messages],
  );

  /** Asks again: a question that failed, or the one before an answer. */
  const again = useCallback(
    (messageId: string) => {
      if (request.current) return;
      let at = messages.findIndex((item) => item.id === messageId);
      while (at >= 0 && messages[at].role !== "user") at -= 1;
      if (at >= 0) void ask(messages[at], messages.slice(0, at));
    },
    [ask, messages],
  );

  const rate = useCallback(
    async (messageId: string, rating: 1 | -1) => {
      const mark = (feedbackRating: number | null) =>
        setMessages((current) => current.map((item) => (item.id === messageId ? { ...item, feedbackRating } : item)));
      mark(rating);
      try {
        await assistantService.rate(accessToken, messageId, rating);
        return true;
      } catch {
        mark(null);
        return false;
      }
    },
    [accessToken],
  );

  const reset = useCallback(() => {
    request.current?.abort();
    request.current = null;
    setSending(false);
    touched.current = true;
    conversationId.current = null;
    setMessages([welcomeFor(context)]);
  }, [context]);

  return { messages, status, statusFailed, nudge, context, sending, send, again, rate, reset };
}
