import { apiFetch, apiJson } from "@/services/apiClient";
import type { ResourceDetail, ResourceHome, ResourceListParams, ResourcePage, ResourceSuggestionInput, ResourceSummary } from "@/types/resources";
import { toResourceDetail, toResourceHome, toResourceList, toResourcePage } from "@/utils/resources/mappers";
import { visitorId } from "@/utils/resources/visitor";

type Token = string | null;

const at = (slug: string, rest = "") => `/resources/${encodeURIComponent(slug)}${rest}`;

/** A yes or no from the server with nothing to read in the answer. */
const send = async (path: string, method: "POST" | "PUT" | "DELETE", accessToken: Token, json?: unknown) => {
  await apiFetch(path, { method, accessToken, json });
};

/** Guides, tips and answers, written by the ODOS team. Reading them needs no account. */
export const resourcesService = {
  home: async (accessToken: Token): Promise<ResourceHome> => toResourceHome(await apiJson<unknown>("/resources/home", { accessToken })),

  list: async (accessToken: Token, params: ResourceListParams & { limit?: number; offset?: number }): Promise<ResourcePage> => {
    const query = Object.entries(params)
      .filter(([, value]) => value !== undefined && value !== "")
      .map(([key, value]) => `${key}=${encodeURIComponent(String(value))}`)
      .join("&");
    return toResourcePage(await apiJson<unknown>(query ? `/resources?${query}` : "/resources", { accessToken }));
  },

  detail: async (accessToken: Token, slug: string): Promise<ResourceDetail> =>
    toResourceDetail(await apiJson<unknown>(at(slug, `?visitor_id=${encodeURIComponent(await visitorId())}`), { accessToken })),

  recordView: async (accessToken: Token, slug: string) => send(at(slug, "/view"), "POST", accessToken, { visitor_id: await visitorId() }),

  recordPlay: async (accessToken: Token, slug: string, event: "play" | "complete") =>
    send(at(slug, "/play"), "POST", accessToken, { event, visitor_id: await visitorId() }),

  feedback: async (accessToken: Token, slug: string, helpful: boolean) =>
    send(at(slug, "/feedback"), "POST", accessToken, { helpful, visitor_id: await visitorId() }),

  setSaved: (accessToken: Token, slug: string, saved: boolean) => send(at(slug, "/bookmark"), saved ? "PUT" : "DELETE", accessToken),

  saved: async (accessToken: Token): Promise<ResourceSummary[]> =>
    toResourceList(await apiJson<unknown>("/resources/me/bookmarks", { accessToken })),

  history: async (accessToken: Token): Promise<ResourceSummary[]> =>
    toResourceList(await apiJson<unknown>("/resources/me/history", { accessToken })),

  suggest: (accessToken: Token, input: ResourceSuggestionInput) => send("/resources/suggestions", "POST", accessToken, input),
};
