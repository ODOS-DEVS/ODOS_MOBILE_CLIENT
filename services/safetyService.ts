import { ACCESS_TOKEN_STORAGE_KEY } from "@/constants/auth";
import { ApiError, apiFetch, apiJson } from "@/services/apiClient";
import * as SecureStore from "expo-secure-store";

export type ReportTarget = "chat_message" | "chat_thread" | "review" | "service_review" | "store" | "product" | "service";

export type ReportReason =
  | "rude"
  | "scam"
  | "sexual_or_violent"
  | "misleading"
  | "not_allowed"
  | "private_details"
  | "spam"
  | "other";

/** Where the person to block was met. Reviews never give an account id away, so none is asked for. */
export type BlockSource = "chat_thread" | "review" | "service_review";

/** How I know the person I blocked, which decides the name I'm shown. */
export type KnownAs = "shop" | "shopper" | "reviewer";

export type Block = { id: string; knownAs: KnownAs; name: string; createdAt: string };

type BlockApi = { id: string; known_as: KnownAs; name: string; created_at: string };

const mapBlock = (row: BlockApi): Block => ({
  id: row.id,
  knownAs: row.known_as,
  name: row.name,
  createdAt: row.created_at,
});

/** The session in memory, or the stored one while the app is still starting. */
const signedIn = async (token?: string | null) =>
  token || (await SecureStore.getItemAsync(ACCESS_TOKEN_STORAGE_KEY));

/** What was reported may be gone by now, which the shared client words as a missing feature. */
async function orGone<T>(request: Promise<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      throw new ApiError("That is no longer there.", 404);
    }
    throw error;
  }
}

/** Sending the same report again is fine: ODOS keeps one. Resolves to the thank-you to show. */
export async function sendReport(
  input: { target: ReportTarget; targetId: string; reason: ReportReason; note?: string },
  token?: string | null,
) {
  const { message } = await orGone(
    apiJson<{ message: string }>("/safety/reports", {
      method: "POST",
      accessToken: await signedIn(token),
      json: {
        target_type: input.target,
        target_id: input.targetId,
        reason: input.reason,
        note: input.note?.trim() || null,
      },
    }),
  );
  return message;
}

export async function fetchBlocks(token?: string | null) {
  return (await apiJson<BlockApi[]>("/safety/blocks", { accessToken: await signedIn(token) })).map(mapBlock);
}

export async function createBlock(source: BlockSource, sourceId: string, token?: string | null) {
  return mapBlock(
    await orGone(
      apiJson<BlockApi>("/safety/blocks", {
        method: "POST",
        accessToken: await signedIn(token),
        json: { source, source_id: sourceId },
      }),
    ),
  );
}

export async function removeBlock(blockId: string, token?: string | null) {
  await apiFetch(`/safety/blocks/${encodeURIComponent(blockId)}`, {
    method: "DELETE",
    accessToken: await signedIn(token),
  });
}
