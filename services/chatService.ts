import { ACCESS_TOKEN_STORAGE_KEY } from "@/constants/auth";
import { apiFetch, apiJson } from "@/services/apiClient";
import type {
  ChatMessage,
  ChatThread,
  ChatThreadScope,
  EnsureChatThreadInput,
  EnsureSupportChatThreadInput,
  SupportChatStatus,
} from "@/types/chat";
import { appendFile } from "@/utils/appendFile";
import { resolveApiMediaUrl } from "@/utils/media";
import * as SecureStore from "expo-secure-store";

export type ChatThreadApi = {
  id: string;
  customer_user_id: string;
  vendor_user_id: string;
  thread_type: "store" | "support";
  store: {
    id: string;
    title: string;
    image_key?: string | null;
    image_url?: string | null;
  };
  counterpart: {
    user_id: string;
    name: string;
    avatar_url?: string | null;
    role: "customer" | "vendor" | "admin";
  };
  subject?: string | null;
  product?: {
    id?: string | null;
    title?: string | null;
    image_url?: string | null;
  } | null;
  service?: {
    id?: string | null;
    title?: string | null;
    image_url?: string | null;
  } | null;
  can_message?: boolean;
  my_block_id?: string | null;
  support_status?: "waiting_on_admin" | "waiting_on_customer" | "resolved" | null;
  assigned_admin_user_id?: string | null;
  assigned_admin_name?: string | null;
  assigned_admin_at?: string | null;
  resolved_at?: string | null;
  last_message_text?: string | null;
  last_message_at?: string | null;
  unread_count?: number;
  created_at: string;
  updated_at: string;
};

export type ChatMessageApi = {
  id: string;
  thread_id: string;
  sender_user_id: string;
  recipient_user_id: string;
  sender_role: "customer" | "vendor" | "admin";
  body: string;
  attachment_url?: string | null;
  attachment_type?: "image" | "audio" | "file" | null;
  attachment_name?: string | null;
  attachment_duration_seconds?: number | null;
  is_read: boolean;
  read_at?: string | null;
  created_at: string;
};

const summary = (raw: ChatThreadApi["product"]) =>
  raw?.title || raw?.id
    ? {
        id: raw.id ?? undefined,
        title: raw.title ?? undefined,
        imageUrl: resolveApiMediaUrl(raw.image_url) ?? raw.image_url ?? undefined,
      }
    : undefined;

export function mapThread(payload: ChatThreadApi): ChatThread {
  return {
    id: payload.id,
    customerUserId: payload.customer_user_id,
    vendorUserId: payload.vendor_user_id,
    threadType: payload.thread_type,
    store: {
      id: payload.store.id,
      title: payload.store.title,
      imageKey: payload.store.image_key ?? undefined,
      imageUrl:
        resolveApiMediaUrl(payload.store.image_url) ??
        payload.store.image_url ??
        undefined,
    },
    counterpart: {
      userId: payload.counterpart.user_id,
      name: payload.counterpart.name,
      avatarUrl:
        resolveApiMediaUrl(payload.counterpart.avatar_url) ??
        payload.counterpart.avatar_url ??
        undefined,
      role: payload.counterpart.role,
    },
    subject: payload.subject ?? undefined,
    product: summary(payload.product),
    service: summary(payload.service),
    canMessage: payload.can_message ?? true,
    myBlockId: payload.my_block_id ?? null,
    supportStatus: payload.support_status ?? undefined,
    assignedAdminUserId: payload.assigned_admin_user_id ?? undefined,
    assignedAdminName: payload.assigned_admin_name ?? undefined,
    assignedAdminAt: payload.assigned_admin_at ?? undefined,
    resolvedAt: payload.resolved_at ?? undefined,
    lastMessageText: payload.last_message_text ?? undefined,
    lastMessageAt: payload.last_message_at ?? undefined,
    unreadCount: payload.unread_count ?? 0,
    createdAt: payload.created_at,
    updatedAt: payload.updated_at,
  };
}

export function mapMessage(payload: ChatMessageApi): ChatMessage {
  return {
    id: payload.id,
    threadId: payload.thread_id,
    senderUserId: payload.sender_user_id,
    recipientUserId: payload.recipient_user_id,
    senderRole: payload.sender_role,
    text: payload.body,
    attachmentUrl: resolveApiMediaUrl(payload.attachment_url) ?? payload.attachment_url ?? undefined,
    attachmentType: payload.attachment_type ?? undefined,
    attachmentName: payload.attachment_name ?? undefined,
    attachmentDurationSeconds: payload.attachment_duration_seconds ?? undefined,
    isRead: payload.is_read,
    readAt: payload.read_at ?? undefined,
    time: payload.created_at,
  };
}

type Token = string | null | undefined;

/** The session in memory, or the stored one while the app is still starting. */
const signedIn = async (token: Token) => token || (await SecureStore.getItemAsync(ACCESS_TOKEN_STORAGE_KEY));

const inThread = (threadId: string, rest: string) => `/chat/threads/${encodeURIComponent(threadId)}/${rest}`;

export async function fetchChatThreads(scope: ChatThreadScope, token?: Token) {
  const threads = await apiJson<ChatThreadApi[]>(`/chat/threads?scope=${scope}`, { accessToken: await signedIn(token) });
  return threads.map(mapThread);
}

/** Opens the conversation with a store, starting one if there is none. */
export async function ensureStoreChatThread(input: EnsureChatThreadInput, token?: Token) {
  const about = input.serviceId
    ? { service_id: input.serviceId }
    : {
        product_id: input.productId || undefined,
        product_title: input.productTitle || undefined,
        product_image_url: input.productImageUrl || undefined,
      };
  return mapThread(
    await apiJson<ChatThreadApi>(`/chat/threads/store/${encodeURIComponent(input.storeId)}`, {
      method: "POST",
      accessToken: await signedIn(token),
      json: about,
    }),
  );
}

/** A provider writing to the person who booked them. */
export async function openBookingChat(bookingId: string, token?: Token) {
  return mapThread(
    await apiJson<ChatThreadApi>(`/chat/threads/booking/${encodeURIComponent(bookingId)}`, { method: "POST", accessToken: await signedIn(token) }),
  );
}

export async function ensureSupportChatThread(input: EnsureSupportChatThreadInput, token?: Token) {
  return mapThread(
    await apiJson<ChatThreadApi>("/chat/threads/support", {
      method: "POST",
      accessToken: await signedIn(token),
      json: { subject: input.subject || undefined },
    }),
  );
}

/** Reading a conversation also marks it read. */
export async function fetchChatMessages(threadId: string, token?: Token) {
  const messages = await apiJson<ChatMessageApi[]>(inThread(threadId, "messages"), { accessToken: await signedIn(token) });
  return messages.map(mapMessage);
}

export type ChatAttachmentUpload = {
  uri: string;
  name: string;
  type: string;
  durationSeconds?: number;
};

export async function createChatMessage(threadId: string, body: string, token?: Token, attachment?: ChatAttachmentUpload) {
  const form = new FormData();
  if (body.trim()) form.append("body", body.trim());
  if (attachment) {
    await appendFile(form, "attachment", attachment);
    if (attachment.durationSeconds !== undefined) {
      form.append("attachment_duration_seconds", String(Math.round(attachment.durationSeconds)));
    }
  }
  return mapMessage(
    await apiJson<ChatMessageApi>(inThread(threadId, "messages"), { method: "POST", accessToken: await signedIn(token), body: form }),
  );
}

export async function deleteChatMessage(messageId: string, token?: Token) {
  await apiFetch(`/chat/messages/${encodeURIComponent(messageId)}`, { method: "DELETE", accessToken: await signedIn(token) });
}

export async function updateSupportThreadStatus(threadId: string, status: SupportChatStatus, token?: Token) {
  return mapThread(
    await apiJson<ChatThreadApi>(inThread(threadId, "support-status"), {
      method: "PATCH",
      accessToken: await signedIn(token),
      json: { status },
    }),
  );
}
