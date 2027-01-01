import { API_BASE_URL } from "@/constants/auth";
import { CHECKOUT_PATH } from "@/constants/payments";
import { ApiError, formatApiDetail } from "@/services/apiClient";
import type {
  CheckoutSession,
  CheckoutSessionPayload,
  CustomerWallet,
  Order,
  OrderPayload,
  PaymentVerification,
  WalletCheckoutPayload,
  WalletCheckoutResult,
  WalletTopUpSession,
  WalletTopupVerification,
} from "@/types/order";

const FALLBACK = "We couldn't complete that request right now.";

async function parseErrorMessage(response: Response) {
  try {
    const payload = await response.json();
    return formatApiDetail(payload?.detail, FALLBACK);
  } catch {
    return formatApiDetail(response.statusText, FALLBACK);
  }
}

export async function createOrderRequest(accessToken: string, payload: OrderPayload) {
  const response = await fetch(`${API_BASE_URL}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as Order;
}

export async function createCheckoutSessionRequest(
  accessToken: string,
  payload: CheckoutSessionPayload,
) {
  // CHECKOUT_PATH selects the live collector. The response shape is identical
  // either way, so nothing downstream -- including verify, which dispatches on
  // the provider stored against the payment -- needs to know which ran.
  const response = await fetch(`${API_BASE_URL}${CHECKOUT_PATH}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as CheckoutSession;
}

export async function verifyCheckoutSessionRequest(
  accessToken: string,
  reference: string,
) {
  const response = await fetch(
    `${API_BASE_URL}/payments/checkout/${encodeURIComponent(reference)}/verify`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as PaymentVerification;
}

export async function fetchCustomerWalletRequest(accessToken: string) {
  const response = await fetch(`${API_BASE_URL}/wallet/customer`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  return (await response.json()) as CustomerWallet;
}

export async function createWalletTopupSessionRequest(
  accessToken: string,
  payload: {
    amount: number;
    payment_type?: "card" | "momo";
    payment_label?: string | null;
    payment_network?: string | null;
    payment_phone?: string | null;
    payment_last4?: string | null;
    callback_url?: string | null;
    cancel_url?: string | null;
  },
) {
  const response = await fetch(`${API_BASE_URL}/wallet/customer/topups/checkout`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  return (await response.json()) as WalletTopUpSession;
}

export async function verifyWalletTopupRequest(accessToken: string, reference: string) {
  const response = await fetch(
    `${API_BASE_URL}/wallet/customer/topups/${encodeURIComponent(reference)}/verify`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  return (await response.json()) as WalletTopupVerification;
}

export async function createWalletCheckoutRequest(
  accessToken: string,
  payload: WalletCheckoutPayload,
  key: string,
) {
  const response = await fetch(`${API_BASE_URL}/wallet/customer/checkout`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
      "Idempotency-Key": key,
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new ApiError(await parseErrorMessage(response), response.status);
  }
  return (await response.json()) as WalletCheckoutResult;
}
