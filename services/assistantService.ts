import { ApiError, apiFetch, apiJson } from "@/services/apiClient";
import type {
  AssistantAction,
  AssistantComparison,
  AssistantMessage,
  AssistantNudge,
  AssistantProduct,
  AssistantReferenceContext,
  AssistantStatus,
  AssistantStore,
} from "@/types/assistant";
import { toSummary, type Raw } from "@/services/serviceWire";
import { consumeAssistantStream } from "@/utils/assistantStream";
import { screenForAction } from "@/utils/assistantRoutes";

type Token = string | null | undefined;

type ApiReply = {
  suggested_actions?: AssistantAction[] | null;
  products?: AssistantProduct[] | null;
  stores?: AssistantStore[] | null;
  services?: Raw[] | null;
  order_ids?: string[] | null;
  comparison?: AssistantComparison | null;
  follow_ups?: string[] | null;
  escalated_to_support?: boolean;
};
type ApiStored = ApiReply & { id: string; role: "user" | "assistant"; content: string; feedback_rating?: number | null; created_at?: string | null };
type ApiAnswer = ApiReply & { reply: string; conversation_id?: string | null; message_id?: string | null };

export type AssistantQuestion = {
  message: string;
  history: { role: "user" | "assistant"; content: string }[];
  screen: string | null;
  conversation_id: string | null;
  context: AssistantReferenceContext | null;
  shown_product_ids: string[];
};
export type AssistantAnswer = { conversationId: string | null; messageId: string | null; content: string } & Pick<
  AssistantMessage,
  "suggestedActions" | "products" | "stores" | "services" | "orderIds" | "comparison" | "followUps" | "escalatedToSupport"
>;

const extras = (raw: ApiReply) => ({
  suggestedActions: (raw.suggested_actions ?? []).filter((action) => action.label?.trim() && screenForAction({ ...action, params: action.params ?? undefined })),
  products: raw.products ?? [],
  stores: raw.stores ?? [],
  services: (raw.services ?? []).map(toSummary),
  orderIds: raw.order_ids ?? [],
  comparison: raw.comparison ?? null,
  followUps: raw.follow_ups ?? [],
  escalatedToSupport: Boolean(raw.escalated_to_support),
});

const answer = (raw: ApiAnswer): AssistantAnswer => ({
  ...extras(raw),
  content: raw.reply,
  conversationId: raw.conversation_id ?? null,
  messageId: raw.message_id ?? null,
});

function sessionQuery(screen: string, context: AssistantReferenceContext | null) {
  const query = new URLSearchParams({ screen });
  if (context?.type === "checkout") query.set("context_type", "checkout");
  else {
    const { product_id, product_title, store_id, store_name, market_title, vendor_user_id, category } = context ?? {};
    for (const [key, value] of Object.entries({ product_id, product_title, store_id, store_name, market_title, vendor_user_id, category })) {
      if (value) query.set(key, value);
    }
  }
  return query.toString();
}

export const assistantService = {
  /** Whether answers are written, or found by keyword. */
  status: (signal?: AbortSignal) => apiJson<AssistantStatus>("/assistant/status", { signal }),

  async session(accessToken: Token, screen: string, context: AssistantReferenceContext | null, signal?: AbortSignal) {
    const raw = await apiJson<{ conversation_id?: string | null; messages?: ApiStored[]; nudge?: AssistantNudge | null; context?: AssistantReferenceContext | null }>(
      `/assistant/session?${sessionQuery(screen, context)}`,
      { accessToken, signal },
    );
    return {
      conversationId: raw.conversation_id ?? null,
      nudge: raw.nudge ?? null,
      context: raw.context ?? null,
      messages: (raw.messages ?? []).map(
        (item): AssistantMessage => ({
          ...extras(item),
          id: item.id,
          role: item.role,
          content: item.content,
          feedbackRating: item.feedback_rating ?? null,
          createdAt: item.created_at ? Date.parse(item.created_at) : Date.now(),
        }),
      ),
    };
  },

  async ask(accessToken: Token, question: AssistantQuestion, signal?: AbortSignal) {
    return answer(await apiJson<ApiAnswer>("/assistant/chat", { method: "POST", accessToken, json: question, signal }));
  },

  /** The same answer as it is written. `onText` gets all of it so far. */
  async askStreaming(accessToken: Token, question: AssistantQuestion, onText: (text: string) => void, signal?: AbortSignal) {
    const response = await apiFetch("/assistant/chat/stream", { method: "POST", accessToken, json: question, signal });
    let final: AssistantAnswer | null = null;
    let problem = "";
    await consumeAssistantStream(response, {
      onToken: onText,
      onDone: (payload) => {
        final = answer(payload as ApiAnswer);
      },
      onError: (message) => {
        problem = message;
      },
    });
    if (!final) throw new ApiError(problem || "The answer stopped halfway.", 0);
    return final as AssistantAnswer;
  },

  rate: (accessToken: Token, messageId: string, rating: 1 | -1) =>
    apiFetch("/assistant/feedback", { method: "POST", accessToken, json: { message_id: messageId, rating } }),
};
