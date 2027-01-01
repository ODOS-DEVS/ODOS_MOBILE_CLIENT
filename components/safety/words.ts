import type { KnownAs, ReportReason, ReportTarget } from "@/services/safetyService";

const LABELS: Record<ReportReason, string> = {
  rude: "Rude or threatening",
  scam: "Scam or fraud",
  sexual_or_violent: "Sexual or violent",
  misleading: "Fake or misleading",
  not_allowed: "Shouldn’t be sold here",
  private_details: "Shares private details",
  spam: "Spam",
  other: "Something else",
};

const CHAT: ReportReason[] = ["rude", "scam", "sexual_or_violent", "spam", "other"];
const REVIEW: ReportReason[] = ["rude", "misleading", "private_details", "sexual_or_violent", "spam", "other"];
const LISTING: ReportReason[] = ["scam", "misleading", "not_allowed", "sexual_or_violent", "other"];

const SHOP_NOT_TOLD = "The shop isn’t told who reported it.";

/** `seen` is what ODOS will read. Chats are private, so it has to be exact. */
const TARGETS: Record<ReportTarget, { title: string; seen: string; reasons: ReportReason[] }> = {
  chat_message: {
    title: "Report this message",
    seen: "ODOS will see this message and who sent it.",
    reasons: CHAT,
  },
  chat_thread: {
    title: "Report this chat",
    seen: "ODOS will see the last 20 messages in this chat.",
    reasons: CHAT,
  },
  review: {
    title: "Report this review",
    seen: "ODOS will read the review and decide if it should stay.",
    reasons: REVIEW,
  },
  service_review: {
    title: "Report this review",
    seen: "ODOS will read the review and decide if it should stay.",
    reasons: REVIEW,
  },
  store: { title: "Report this shop", seen: `ODOS will look at the shop. ${SHOP_NOT_TOLD}`, reasons: LISTING },
  product: { title: "Report this product", seen: `ODOS will look at the product. ${SHOP_NOT_TOLD}`, reasons: LISTING },
  service: { title: "Report this service", seen: "ODOS will look at the service. The provider isn’t told who reported it.", reasons: LISTING },
};

export const reportWords = (target: ReportTarget) => TARGETS[target];

export const reasonLabel = (reason: ReportReason) => LABELS[reason];

/** What blocking does, said before it is done. */
export const BLOCK_EFFECT: Record<KnownAs, string> = {
  shop: "You won’t get messages or price offers from each other, and you can’t book them. Orders you’ve already placed carry on as normal.",
  shopper:
    "You won’t get messages or price offers from each other. Their orders carry on as normal, and they can still buy your products, but they can’t book you.",
  reviewer: "You won’t see their reviews, and you can’t message each other.",
};
