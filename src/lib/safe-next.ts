/**
 * Guards the `?next=` return-to param against open-redirect payloads.
 * Only an in-app path ("/...") is returned; anything else falls back to "/".
 */
export function safeNextPath(raw: unknown): string {
  if (typeof raw !== "string") return "/";
  if (!raw.startsWith("/")) return "/";
  if (raw.startsWith("//") || raw.startsWith("/\\")) return "/";
  if (raw.includes("://")) return "/";
  return raw;
}
