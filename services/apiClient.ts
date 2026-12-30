import { API_BASE_URL } from "@/constants/auth";

export class ApiError extends Error {
  status: number;
  detail: unknown;
  code: string | null;
  /** What was wrong with each field, when the API says. */
  issues: unknown;

  constructor(message: string, status: number, detail?: unknown, code?: string | null, issues?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail ?? message;
    this.code = code ?? null;
    this.issues = issues ?? null;
  }
}

/** The API puts this in front of the reasons it words itself. */
export const withoutPrefix = (message: string) => message.replace(/^Value error, /, "");

/** Normalize FastAPI `detail` (string | validation array | object) into a user-facing message. */
export function formatApiDetail(detail: unknown, fallback = "Something went wrong."): string {
  if (
    detail &&
    typeof detail === "object" &&
    "message" in detail &&
    typeof (detail as { message?: unknown }).message === "string" &&
    (detail as { message: string }).message.trim()
  ) {
    return (detail as { message: string }).message.trim();
  }

  if (typeof detail === "string" && detail.trim()) {
    return withoutPrefix(detail.trim());
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0];
    if (first && typeof first === "object" && typeof (first as { msg?: unknown }).msg === "string") {
      return withoutPrefix((first as { msg: string }).msg);
    }
  }

  return fallback;
}

export async function parseApiErrorMessage(
  response: Response,
  fallback = "Request failed.",
): Promise<string> {
  // 404/405 on a seller endpoint means the app is ahead of the server. That is
  // a deploy problem, and the person reading this screen is a shop owner who
  // cannot deploy anything — so they get a plain sentence, and the actionable
  // detail goes to the console where a developer will actually see it.
  // A record that is gone answers 404 too, with a sentence of its own.
  const reason = response.status === 404 ? await response.clone().json().then((body) => (body as { detail?: unknown } | null)?.detail, () => null) : null;
  const gone = typeof reason === "string" && reason.trim() !== "" && reason !== "Not Found";
  if ((response.status === 404 && !gone) || response.status === 405) {
    if (__DEV__) {
      console.warn(
        `[ODOS] ${response.status} on ${response.url} — the app expects an endpoint this ` +
          "backend does not have. Deploy the latest ODOS mobile backend.",
      );
    }
    return "This feature isn't available yet. Please try again later.";
  }

  try {
    const payload = (await response.json()) as { detail?: unknown; message?: unknown };
    if (payload?.detail !== undefined) {
      const detail = formatApiDetail(payload.detail, fallback);
      if (/method not allowed/i.test(detail)) {
        return "This feature isn't available yet. Please try again later.";
      }
      return detail;
    }
    if (typeof payload?.message === "string" && payload.message.trim()) {
      return payload.message.trim();
    }
  } catch {
    // Non-JSON body
  }

  return response.statusText?.trim() || fallback;
}

type Query = Record<string, string | number | boolean | null | undefined>;

type ApiFetchOptions = RequestInit & {
  accessToken?: string | null;
  json?: unknown;
  /** Added to the address. Empty values are left out rather than sent as "null". */
  query?: Query;
};

function withQuery(url: string, query?: Query) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== null && value !== undefined) search.append(key, String(value));
  }
  const text = search.toString();
  return text ? `${url}${url.includes("?") ? "&" : "?"}${text}` : url;
}

/** The API's machine-readable reason, such as `email_unverified`: in the body, or in a header for older ones. */
function reasonCode(payload: { code?: unknown; detail?: unknown } | null, response: Response) {
  const nested = payload?.detail as { code?: unknown } | null | undefined;
  for (const code of [payload?.code, nested?.code]) if (typeof code === "string") return code;
  return response.headers.get("X-Error-Code");
}

/** Shared fetch for marketplace APIs — auth header, JSON body, consistent errors. */
export async function apiFetch(path: string, options: ApiFetchOptions = {}) {
  const { accessToken, json, query, headers, body, ...rest } = options;
  const url = withQuery(
    path.startsWith("http") ? path : `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`,
    query,
  );

  const nextHeaders = new Headers(headers);
  if (accessToken) {
    nextHeaders.set("Authorization", `Bearer ${accessToken}`);
  }
  if (json !== undefined && !nextHeaders.has("Content-Type")) {
    nextHeaders.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...rest,
    headers: nextHeaders,
    body: json !== undefined ? JSON.stringify(json) : body,
  });

  if (!response.ok) {
    const payload = (await response.clone().json().catch(() => null)) as {
      code?: unknown;
      detail?: unknown;
      errors?: unknown;
    } | null;
    const message = await parseApiErrorMessage(response);
    throw new ApiError(message, response.status, payload?.detail, reasonCode(payload, response), payload?.errors);
  }

  return response;
}

export async function apiJson<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const response = await apiFetch(path, options);
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
