/** The query of the address a payment page sent the shopper back to. Blank values are left out. */
export function readReturnParams(url: string): Record<string, string> {
  const query = url.split("#")[0].split("?")[1] ?? "";
  const read: Record<string, string> = {};
  for (const pair of query.split("&")) {
    const [name, ...rest] = pair.split("=");
    const raw = rest.join("=");
    if (!name || !raw) continue;
    try {
      read[decodeURIComponent(name)] = decodeURIComponent(raw.replace(/\+/g, " "));
    } catch {
      read[name] = raw;
    }
  }
  return read;
}
