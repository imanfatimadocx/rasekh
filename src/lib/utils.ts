/** Escape a value for safe interpolation into HTML (email templates, etc). */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Returns the URL only if it is a well-formed http(s) URL, otherwise null.
 * Use before putting any database-sourced or user-supplied value in an href.
 */
export function safeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

/** Same as safeHttpUrl but https only (used for meeting links). */
export function safeHttpsUrl(value: string | null | undefined): string | null {
  const url = safeHttpUrl(value);
  return url && url.startsWith("https://") ? url : null;
}

/** Only same-site relative paths are allowed as notification deep links. */
export function safeInternalPath(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (!v.startsWith("/") || v.startsWith("//") || v.includes("\\")) return null;
  if (v.length > 300) return null;
  return v;
}

/** Canonical public site URL (accepts either env name that was used before). */
export function siteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://rasekh.pk";
  return raw.replace(/\/+$/, "");
}
