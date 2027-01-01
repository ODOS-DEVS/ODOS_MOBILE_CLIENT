import type { ChatMessage } from "@/types/chat";

/**
 * The server's answer, plus what happened on this phone while it was being fetched:
 * a message that arrived live, one still being sent, and one that was deleted.
 */
export function mergeMessages(before: ChatMessage[], now: ChatMessage[], answer: ChatMessage[]): ChatMessage[] {
  const known = new Set(before.map((message) => message.id));
  const shown = new Set(now.map((message) => message.id));
  const answered = new Set(answer.map((message) => message.id));
  const arrivedMine = answer.filter((message) => !known.has(message.id));

  const kept = now.filter((message) => {
    if (answered.has(message.id)) return false;
    if (!message.isSending) return !known.has(message.id);
    return !arrivedMine.some((sent) => sent.senderUserId === message.senderUserId && sent.text === message.text && !sent.attachmentUrl);
  });
  return [...answer.filter((message) => shown.has(message.id) || !known.has(message.id)), ...kept];
}
