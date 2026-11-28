/**
 * URLs de imagen permitidas en la tienda. Las imágenes se suben a Cloudflare R2
 * (S3-compatible); cualquier otro origen se reemplaza por el placeholder.
 */

const ALLOWED_HOSTS = new Set([
  "lh3.googleusercontent.com",
]);

const ALLOWED_HOST_SUFFIXES = [
  ".r2.dev",
  ".supabase.co",
];

/** R2_PUBLIC_URL se usa en servidor; NEXT_PUBLIC_R2_PUBLIC_URL es su espejo en el navegador. */
function configuredR2Host(): string | null {
  const value =
    process.env.NEXT_PUBLIC_R2_PUBLIC_URL ?? process.env.R2_PUBLIC_URL ?? "";
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.hostname.toLowerCase() : null;
  } catch {
    return null;
  }
}

export function isAllowedImageUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    return (
      ALLOWED_HOSTS.has(host) ||
      host === configuredR2Host() ||
      ALLOWED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))
    );
  } catch {
    return false;
  }
}

export function safeImageUrl(value: string | null | undefined): string {
  return isAllowedImageUrl(value) ? value! : "/placeholder.svg";
}
