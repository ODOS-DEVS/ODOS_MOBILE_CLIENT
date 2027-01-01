export type ChatParticipantRole = "customer" | "vendor" | "admin";
export type ChatThreadScope = "customer" | "vendor" | "support";
export type ChatThreadType = "store" | "support";
export type SupportChatStatus =
  | "waiting_on_admin"
  | "waiting_on_customer"
  | "resolved";

export type ChatStoreSummary = {
  id: string;
  title: string;
  imageKey?: string | null;
  imageUrl?: string | null;
};

export type ChatProductSummary = {
  id?: string | null;
  title?: string | null;
  imageUrl?: string | null;
};

export type ChatCounterpart = {
  userId: string;
  name: string;
  avatarUrl?: string | null;
  role: ChatParticipantRole;
};

export type ChatThread = {
  id: string;
  customerUserId: string;
  vendorUserId: string;
  threadType: ChatThreadType;
  store: ChatStoreSummary;
  counterpart: ChatCounterpart;
  subject?: string | null;
  /** What the conversation started from: a product or a service, never both. */
  product?: ChatProductSummary | null;
  service?: ChatProductSummary | null;
  supportStatus?: SupportChatStatus | null;
  assignedAdminUserId?: string | null;
  assignedAdminName?: string | null;
  assignedAdminAt?: string | null;
  resolvedAt?: string | null;
  lastMessageText?: string | null;
  lastMessageAt?: string | null;
  unreadCount: number;
  /** False once either side has blocked the other. */
  canMessage: boolean;
  /** The reader's own block, for lifting it. */
  myBlockId?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ChatAttachmentType = "image" | "audio" | "file";

export type ChatMessage = {
  id: string;
  threadId: string;
  senderUserId: string;
  recipientUserId: string;
  senderRole: ChatParticipantRole;
  text: string;
  attachmentUrl?: string | null;
  attachmentType?: ChatAttachmentType | null;
  attachmentName?: string | null;
  attachmentDurationSeconds?: number | null;
  isRead: boolean;
  readAt?: string | null;
  time: string;
  /** On its way: the phone's own copy, until the server has it. */
  isSending?: boolean;
};

export type EnsureChatThreadInput = {
  storeId: string;
  productId?: string | null;
  productTitle?: string | null;
  productImageUrl?: string | null;
  /** Asking about a service. The server reads its name and picture itself. */
  serviceId?: string | null;
};

export type EnsureSupportChatThreadInput = {
  subject?: string | null;
};
