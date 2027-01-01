import type { ChatMessage, ChatThread } from "@/types/chat";

const DAY = 86_400_000;
const midnight = (time: number) => new Date(time).setHours(0, 0, 0, 0);

const clock = (time: number) => new Date(time).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

export const messageTime = (message: ChatMessage) => clock(Date.parse(message.time));

/** "Today", "Yesterday", "Mon 22 Dec". */
export function chatDay(time: number, now = Date.now()): string {
  const days = Math.round((midnight(now) - midnight(time)) / DAY);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return new Date(time).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

/** When a conversation last moved: the time today, otherwise the date. */
export function threadTime(thread: ChatThread, now = Date.now()): string {
  const time = Date.parse(thread.lastMessageAt ?? thread.updatedAt);
  if (Number.isNaN(time)) return "";
  if (midnight(time) === midnight(now)) return clock(time);
  return new Date(time).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export type ChatLine = { message: ChatMessage; day: string | null; endsGroup: boolean };

const CLOSE_TOGETHER = 6 * 60_000;

/** The conversation newest first, with where a day begins and where someone stops talking. */
export function chatLines(messages: readonly ChatMessage[]): ChatLine[] {
  return messages
    .map((message, index): ChatLine => {
      const time = Date.parse(message.time);
      const before = messages[index - 1];
      const after = messages[index + 1];
      return {
        message,
        day: !before || midnight(Date.parse(before.time)) !== midnight(time) ? chatDay(time) : null,
        endsGroup: !after || after.senderUserId !== message.senderUserId || Date.parse(after.time) - time > CLOSE_TOGETHER,
      };
    })
    .reverse();
}

/** What a message says in one line. The server puts a picture before photos, voice notes and files. */
export const previewText = (text: string | null | undefined) => (text ?? "").replace(/^(?:📷|🎤|📎)\s*/u, "").trim();

export const recordingTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
