import { apiJson } from "@/services/apiClient";
import type { Order, ReturnRequest, ReturnRequestPayload } from "@/types/order";
import { appendFile } from "@/utils/appendFile";

type Token = string;

const at = (orderId: string, rest = "") => `/orders/${encodeURIComponent(orderId)}${rest}`;

export const MAX_RETURN_PHOTOS = 3;

async function appendPhoto(form: FormData, uri: string, index: number) {
  const png = uri.toLowerCase().endsWith(".png");
  await appendFile(form, "images", {
    uri,
    name: `return-photo-${index + 1}.${png ? "png" : "jpg"}`,
    type: png ? "image/png" : "image/jpeg",
  });
}

export const ordersService = {
  list: (accessToken: Token, signal?: AbortSignal) => apiJson<Order[]>("/orders", { accessToken, signal }),

  /** The only call whose answer names the rider and carries the drop-off code. */
  get: (accessToken: Token, orderId: string, signal?: AbortSignal) => apiJson<Order>(at(orderId), { accessToken, signal }),

  /** Without `packageId` it confirms everything still to come. */
  confirm: (accessToken: Token, orderId: string, packageId?: string) =>
    apiJson<Order>(packageId ? at(orderId, `/packages/${encodeURIComponent(packageId)}/deliver`) : at(orderId, "/deliver"), {
      method: "PATCH",
      accessToken,
    }),

  /** Naming the package also limits the hold on the money to that shop. */
  reportProblem: (accessToken: Token, orderId: string, report: { reason: string; details?: string; packageId?: string }) =>
    apiJson<Order>(at(orderId, "/delivery-problem"), {
      method: "POST",
      accessToken,
      json: { reason: report.reason, details: report.details || undefined, package_id: report.packageId },
    }),

  reschedule: (accessToken: Token, orderId: string, request: { note?: string; packageId?: string }) =>
    apiJson<Order>(at(orderId, "/reschedule"), {
      method: "POST",
      accessToken,
      json: { note: request.note || null, package_id: request.packageId },
    }),

  rate: (accessToken: Token, orderId: string, rating: number) =>
    apiJson<Order>(at(orderId, "/delivery-rating"), { method: "PATCH", accessToken, json: { rating } }),

  /**
   * Ends the order where the rules allow, and otherwise asks the seller. Read
   * `cancellation_status` on the answer: "requested" means someone still has to agree.
   */
  cancel: (accessToken: Token, orderId: string, request: { reasonCode: string; note: string | null }) =>
    apiJson<Order>(at(orderId, "/cancellation-request"), {
      method: "POST",
      accessToken,
      json: { reason_code: request.reasonCode, note: request.note },
    }),

  /** Someone else will take it at the door. Null: the shopper does. */
  setReceiver: (accessToken: Token, orderId: string, name: string | null) =>
    apiJson<Order>(at(orderId, "/receiver"), { method: "PUT", accessToken, json: { name } }),

  /** Answers 409, with the reason in words, when the place is farther than the delivery that was paid for. */
  setLocation: (accessToken: Token, orderId: string, place: { latitude: number; longitude: number }) =>
    apiJson<Order>(at(orderId, "/location"), { method: "PUT", accessToken, json: place }),

  /** A fresh handover code, after five wrong tries locked the last one. */
  newCode: (accessToken: Token, orderId: string, packageId: string) =>
    apiJson<Order>(at(orderId, `/packages/${encodeURIComponent(packageId)}/new-code`), { method: "POST", accessToken }),

  /** Takes a cancelled order out of the shopper's list. */
  remove: (accessToken: Token, orderId: string) => apiJson<unknown>(at(orderId), { method: "DELETE", accessToken }),

  async createReturn(accessToken: Token, orderId: string, request: ReturnRequestPayload) {
    const body = new FormData();
    body.append("order_item_id", request.order_item_id);
    body.append("request_type", request.request_type);
    body.append("quantity", String(request.quantity));
    body.append("reason", request.reason);
    if (request.details?.trim()) body.append("details", request.details.trim());
    for (const [index, uri] of (request.evidence_images ?? []).entries()) await appendPhoto(body, uri, index);
    return apiJson<ReturnRequest>(at(orderId, "/returns"), { method: "POST", accessToken, body });
  },
};
