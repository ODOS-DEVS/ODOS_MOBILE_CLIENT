import { apiJson } from "@/services/apiClient";
import { appendPickedFile, type PickedFile } from "@/utils/sellerFiles";
import { normalizeAuthUser, type ProfileUpdatePayload, type SignupPayload } from "@/types/auth";

/** The account endpoints. Everything throws `ApiError` when the API says no. */

type Raw = Record<string, unknown>;
type RawSession = { access_token: string; user: Raw };

const post = <T>(path: string, json?: object, accessToken?: string) =>
  apiJson<T>(path, { method: "POST", json, accessToken });

async function session(path: string, json: object) {
  const answer = await post<RawSession>(path, json);
  return { token: answer.access_token, user: normalizeAuthUser(answer.user) };
}

export type Session = Awaited<ReturnType<typeof session>>;
type Message = { message: string };

export const authApi = {
  logIn: (email: string, password: string) => session("/auth/login", { email, password }),
  google: (idToken: string, pictureUrl?: string | null) =>
    session("/auth/google", { id_token: idToken, picture_url: pictureUrl ?? null }),
  // Apple gives the name only the very first time, so it is often missing here.
  apple: (identityToken: string, fullName?: string | null) =>
    session("/auth/apple", { identity_token: identityToken, full_name: fullName ?? null }),
  confirmEmail: (email: string, code: string) => session("/auth/verify-email/confirm", { email, code }),
  resendEmailCode: (email: string) => post<Message>("/auth/verify-email/resend", { email }),

  signUp: ({ fullName, email, password, phoneNumber }: SignupPayload) =>
    post<Raw>("/auth/signup", { full_name: fullName, email, password, phone_number: phoneNumber || undefined }),
  forgotPassword: (email: string) => post<Message>("/auth/forgot-password", { email }),
  checkResetCode: (email: string, code: string) =>
    post<Message & { reset_token: string }>("/auth/verify-reset-code", { email, code }),
  resetPassword: (email: string, resetToken: string, newPassword: string) =>
    post<Message>("/auth/reset-password", { email, reset_token: resetToken, new_password: newPassword }),

  me: async (token: string) => normalizeAuthUser(await apiJson<Raw>("/auth/me", { accessToken: token })),
  /** Only what is given is sent. The API leaves the rest as it was. */
  updateMe: async (token: string, change: ProfileUpdatePayload) =>
    normalizeAuthUser(
      await apiJson<Raw>("/auth/me", {
        method: "PATCH",
        accessToken: token,
        json: {
          full_name: change.fullName,
          phone_number: change.phoneNumber,
          date_of_birth: change.dateOfBirth,
          gender: change.gender,
          city: change.city,
          region: change.region,
          allow_notifications: change.allowNotifications,
          discount_notifications: change.discountNotifications,
          store_notifications: change.storeNotifications,
          vendor_order_notifications: change.vendorOrderNotifications,
          vendor_notify_orders: change.vendorNotifyOrders,
          vendor_notify_inventory: change.vendorNotifyInventory,
          vendor_notify_reviews: change.vendorNotifyReviews,
          vendor_notify_payouts: change.vendorNotifyPayouts,
          system_notifications: change.systemNotifications,
          location_notifications: change.locationNotifications,
          location_updates: change.locationUpdates,
          personalization_enabled: change.personalizationEnabled,
          analytics_enabled: change.analyticsEnabled,
        },
      }),
    ),
  /** Null takes the photo off. */
  setPhoto: async (token: string, photo: PickedFile | null) => {
    if (!photo) return normalizeAuthUser(await apiJson<Raw>("/auth/me", { method: "PATCH", accessToken: token, json: { avatar_url: null } }));
    const body = new FormData();
    await appendPickedFile(body, "photo", photo);
    return normalizeAuthUser(await apiJson<Raw>("/auth/me/photo", { method: "PUT", accessToken: token, body }));
  },
  verifyEmail: async (token: string, code: string) => normalizeAuthUser(await post<Raw>("/auth/verify-email", { code }, token)),
  resendVerification: (token: string) => post<Message>("/auth/resend-verification-code", undefined, token),

  sendPhoneCode: (token: string, phoneNumber: string, linkToProfile: boolean) =>
    post<Message>("/auth/phone/send-code", { phone_number: phoneNumber, link_to_profile: linkToProfile }, token),
  verifyPhone: async (token: string, phoneNumber: string, code: string, linkToProfile: boolean) =>
    normalizeAuthUser(
      await post<Raw>("/auth/phone/verify", { phone_number: phoneNumber, code, link_to_profile: linkToProfile }, token),
    ),
  verifiedPhones: async (token: string) => {
    const answer = await apiJson<{ phones?: string[] }>("/auth/phone/verified", { accessToken: token });
    return Array.isArray(answer.phones) ? answer.phones : [];
  },

  endEverySession: (token: string) => post<Message>("/auth/logout-all", undefined, token),
  deletionCheck: (token: string) => apiJson<DeletionCheck>("/account/deletion-eligibility", { accessToken: token }),
  deleteAccount: (token: string, password: string | null) =>
    apiJson<void>("/account", { method: "DELETE", accessToken: token, json: { password } }),
};

export type DeletionCheck = { can_delete: boolean; blockers: string[]; requires_password: boolean };
