export function mediaSrc(ref: string | null | undefined) {
  if (!ref) return "";
  if (ref.startsWith("/")) return ref;
  return `/api/media/${ref}`;
}