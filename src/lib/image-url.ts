/**
 * URLs de imagen permitidas en la tienda. Las imágenes se suben a Vercel Blob
 * (o a un storage compatible); cualquier otro origen se reemplaza por el placeholder.
 */

const ALLOWED_HOSTS = new Set([
  "lh3.googleusercontent.com",
]);

const ALLOWED_HOST_SUFFIXES = [
  ".public.blob.vercel-storage.com",
  ".supabase.co",
];

export function isAllowedImageUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    return (
      ALLOWED_HOSTS.has(host) ||
      ALLOWED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))
    );
  } catch {
    return false;
  }
}

export function safeImageUrl(value: string | null | undefined): string {
  return isAllowedImageUrl(value) ? value! : "/placeholder.svg";
}
