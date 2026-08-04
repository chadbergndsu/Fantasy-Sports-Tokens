/** Only allow same-origin app paths (no //, javascript:, external). */
export function safeInternalHref(href: string | undefined | null): string | undefined {
  if (!href) return undefined;
  if (!href.startsWith("/") || href.startsWith("//")) return undefined;
  if (href.toLowerCase().includes("javascript:")) return undefined;
  return href;
}
