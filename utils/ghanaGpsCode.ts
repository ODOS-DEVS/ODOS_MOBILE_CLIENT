const GHANA_GPS_CODE_PATTERN = /^[A-Z]{2}-[A-Z0-9]{2,8}(-[A-Z0-9]{2,8})?$/i;

export function normalizeGhanaGpsCode(value: string) {
  return value.trim().replace(/\s+/g, "").toUpperCase();
}

export function looksLikeGhanaGpsCode(value: string) {
  const normalized = normalizeGhanaGpsCode(value);
  return GHANA_GPS_CODE_PATTERN.test(normalized);
}
