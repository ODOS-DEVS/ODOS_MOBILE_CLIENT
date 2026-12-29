import { normalizeGhanaPhone } from "@/utils/phone";

export type StoreSocialLinks = {
  instagramUrl?: string | null;
  facebookUrl?: string | null;
  tiktokUrl?: string | null;
  twitterUrl?: string | null;
  websiteUrl?: string | null;
};

export type SocialPlatform =
  | "instagram"
  | "facebook"
  | "tiktok"
  | "twitter"
  | "website";

export type SocialLinkItem = {
  platform: SocialPlatform;
  label: string;
  url: string;
  icon:
    | "logo-instagram"
    | "logo-facebook"
    | "logo-tiktok"
    | "logo-twitter"
    | "globe-outline";
};

const HANDLE_PATTERN = /^@?[A-Za-z0-9._-]{2,64}$/;

function stripInput(value?: string | null) {
  return value?.trim() ?? "";
}

function hasProtocol(value: string) {
  return /^https?:\/\//i.test(value);
}

function normalizeWebsite(value: string) {
  if (!value) {
    return null;
  }

  const trimmed = value.replace(/\s+/g, "");
  if (!trimmed) {
    return null;
  }

  if (hasProtocol(trimmed)) {
    return trimmed;
  }

  if (trimmed.includes(".") && !trimmed.includes(" ")) {
    return `https://${trimmed.replace(/^www\./i, "www.")}`;
  }

  return null;
}

function normalizeHandleUrl(
  value: string,
  host: string,
  pathPrefix = "",
): string | null {
  if (!value) {
    return null;
  }

  let trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  if (hasProtocol(trimmed)) {
    return trimmed;
  }

  trimmed = trimmed.replace(/^@/, "");

  try {
    const asUrl = new URL(trimmed.includes("://") ? trimmed : `https://${trimmed}`);
    if (asUrl.hostname.includes(host.replace("www.", ""))) {
      return asUrl.toString();
    }
  } catch {
    // Fall through to handle parsing.
  }

  if (HANDLE_PATTERN.test(trimmed)) {
    return `https://${host}${pathPrefix}${trimmed}`;
  }

  if (trimmed.includes(host) || trimmed.includes("/")) {
    return normalizeWebsite(trimmed);
  }

  return null;
}

/**
 * A WhatsApp link from whatever a seller types: their number, or a wa.me link.
 * Null when it is neither.
 */
export function normalizeWhatsappUrl(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  if (hasProtocol(text)) return text;
  if (/^(www\.)?(wa\.me|(api\.)?whatsapp\.com)\//i.test(text)) return `https://${text}`;
  if (!/^[+\d\s()-]+$/.test(text)) return null;
  const local = normalizeGhanaPhone(text);
  if (local) return `https://wa.me/233${local.slice(1)}`;
  const digits = text.replace(/\D/g, "");
  return text.startsWith("+") && digits.length >= 8 && digits.length <= 15 ? `https://wa.me/${digits}` : null;
}

export function normalizeStoreSocialLinks(
  input: StoreSocialLinks,
): StoreSocialLinks {
  return {
    instagramUrl: normalizeHandleUrl(stripInput(input.instagramUrl), "instagram.com", "/"),
    facebookUrl: normalizeHandleUrl(stripInput(input.facebookUrl), "facebook.com", "/"),
    tiktokUrl: normalizeHandleUrl(stripInput(input.tiktokUrl), "tiktok.com", "/@"),
    twitterUrl:
      normalizeHandleUrl(stripInput(input.twitterUrl), "x.com", "/") ??
      normalizeHandleUrl(stripInput(input.twitterUrl), "twitter.com", "/"),
    websiteUrl: normalizeWebsite(stripInput(input.websiteUrl)),
  };
}

export function listStoreSocialLinks(links: StoreSocialLinks): SocialLinkItem[] {
  const normalized = normalizeStoreSocialLinks(links);
  const items: SocialLinkItem[] = [];

  if (normalized.instagramUrl) {
    items.push({
      platform: "instagram",
      label: "Instagram",
      url: normalized.instagramUrl,
      icon: "logo-instagram",
    });
  }
  if (normalized.facebookUrl) {
    items.push({
      platform: "facebook",
      label: "Facebook",
      url: normalized.facebookUrl,
      icon: "logo-facebook",
    });
  }
  if (normalized.tiktokUrl) {
    items.push({
      platform: "tiktok",
      label: "TikTok",
      url: normalized.tiktokUrl,
      icon: "logo-tiktok",
    });
  }
  if (normalized.twitterUrl) {
    items.push({
      platform: "twitter",
      label: "X",
      url: normalized.twitterUrl,
      icon: "logo-twitter",
    });
  }
  if (normalized.websiteUrl) {
    items.push({
      platform: "website",
      label: "Website",
      url: normalized.websiteUrl,
      icon: "globe-outline",
    });
  }

  return items;
}

export function hasStoreSocialLinks(links: StoreSocialLinks) {
  return listStoreSocialLinks(links).length > 0;
}
