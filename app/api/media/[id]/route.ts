import { readImageBytes } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9-]+$/i.test(id)) return new Response("not found", { status: 404 });
  const file = await readImageBytes(id);
  if (!file) return new Response("not found", { status: 404 });
  const source = file.bytes instanceof Uint8Array ? file.bytes : new Uint8Array(file.bytes);
  const bytes = new Uint8Array(source.byteLength);
  bytes.set(source);
  return new Response(new Blob([bytes]), {
    headers: {
      "content-type": file.mime,
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}
