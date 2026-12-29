import { ApiError, formatApiDetail } from "@/services/apiClient";
import type { AuthFieldErrors, AuthResult } from "@/types/auth";

/** Turns what the API said no to into words beside the right field. */

const FIELDS: Record<string, keyof AuthFieldErrors> = {
  full_name: "fullName",
  email: "email",
  password: "password",
  new_password: "password",
  phone_number: "phoneNumber",
  date_of_birth: "dateOfBirth",
  gender: "gender",
  city: "city",
  region: "region",
};

const no = (fieldErrors: AuthFieldErrors, code?: string | null): AuthResult => ({
  success: false,
  fieldErrors,
  code: code ?? undefined,
});

/** The API checks fields one by one and prefixes its own reasons. */
const plain = (message: string) => message.replace(/^Value error, /, "");

export function fieldErrorsFrom(detail: unknown): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  if (!Array.isArray(detail)) return errors;
  for (const issue of detail as { loc?: unknown[]; msg?: unknown }[]) {
    const field = Array.isArray(issue?.loc) ? String(issue.loc[issue.loc.length - 1] ?? "") : "";
    errors[FIELDS[field] ?? "general"] = typeof issue?.msg === "string" ? plain(issue.msg) : "Please check this field.";
  }
  return errors;
}

export type AuthStep = "logIn" | "signUp" | "social" | "profile" | "other";

/** `offline` is what to say when the request never got an answer. */
export function authProblem(error: unknown, step: AuthStep, offline: string): AuthResult {
  if (!(error instanceof ApiError)) return no({ general: offline });
  const { status, detail, code } = error;
  const message = plain(formatApiDetail(detail, error.message));

  if (code === "ACCOUNT_BLOCKED") return no({ general: message }, code);
  if (status === 401 && step === "logIn") return no({ general: "Email or password is incorrect." });
  if (status === 401 && step === "social") return no({ general: "We couldn’t confirm that sign-in. Please try again." });
  if (status === 409 && step === "signUp") {
    if (/email/i.test(message)) return no({ email: "An account with this email already exists." }, "email_taken");
    if (/phone/i.test(message)) return no({ phoneNumber: "An account with this phone number already exists." }, "phone_taken");
  }
  if (status === 409 && step === "profile" && /phone/i.test(message)) {
    return no({ phoneNumber: "This phone number is already in use." });
  }
  if (status === 422) {
    const fields = fieldErrorsFrom(detail);
    return no(Object.keys(fields).length ? fields : { general: message });
  }
  if (status >= 500) return no({ general: "ODOS had a problem just then. Try again in a moment." });
  return no({ general: message }, code);
}
