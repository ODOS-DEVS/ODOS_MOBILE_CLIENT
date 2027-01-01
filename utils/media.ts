import { API_BASE_URL } from "@/constants/auth";
import { resolveCatalogImage } from "@/constants/catalogImages";
import { appendFile } from "@/utils/appendFile";
import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";

function getApiOrigin() {
  try {
    const parsed = new URL(API_BASE_URL);
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return API_BASE_URL.replace(/\/api\/?$/, "");
  }
}

export function resolveApiMediaUrl(value?: string | null) {
  if (!value?.trim()) {
    return undefined;
  }

  const trimmed = value.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("file://") ||
    trimmed.startsWith("content://") ||
    trimmed.startsWith("ph://")
  ) {
    return trimmed;
  }

  if (trimmed.startsWith("/")) {
    return `${getApiOrigin()}${trimmed}`;
  }

  return trimmed;
}

export function resolveImageSource(
  value?: string | null,
  fallbackKey?: string | null,
) {
  const resolvedUrl = resolveApiMediaUrl(value);
  if (resolvedUrl) {
    return { uri: resolvedUrl };
  }

  return resolveCatalogImage(value ?? fallbackKey);
}

function inferMimeType(uri: string) {
  const normalized = uri.toLowerCase();
  if (normalized.endsWith(".png")) {
    return "image/png";
  }
  if (normalized.endsWith(".webp")) {
    return "image/webp";
  }
  return "image/jpeg";
}

function inferFileName(uri: string, fallbackName: string) {
  const fromUri = uri.split("/").pop();
  if (fromUri && fromUri.includes(".")) {
    return fromUri;
  }

  const extension = inferMimeType(uri) === "image/png"
    ? "png"
    : inferMimeType(uri) === "image/webp"
      ? "webp"
      : "jpg";
  return `${fallbackName}.${extension}`;
}

/**
 * A photo that is already online, such as the ones on a product being copied, as a file
 * on this phone. The API only takes files: two products sharing one address would lose
 * the photo together when either is deleted.
 */
async function localCopy(uri: string) {
  if (Platform.OS === "web" || !/^https?:/i.test(uri)) return uri;
  const extension = inferFileName(uri, "photo").split(".").pop();
  const target = new File(Paths.cache, `copied-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`);
  return (await File.downloadFileAsync(uri, target)).uri;
}

/** Adds a photo to an upload. Nothing is added when there is none. */
export async function appendImageToFormData(
  formData: FormData,
  fieldName: string,
  uri?: string | null,
  fallbackName = fieldName,
) {
  if (!uri?.trim()) return;
  await appendFile(formData, fieldName, {
    uri: await localCopy(uri.trim()),
    name: inferFileName(uri, fallbackName),
    type: inferMimeType(uri),
  });
}
