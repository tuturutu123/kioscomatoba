import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { NextResponse, type NextRequest } from "next/server";
import { auditAdmin, requireAdmin } from "@/lib/admin-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED = {
  "image/jpeg": { extension: "jpg", magic: [0xff, 0xd8, 0xff] },
  "image/png": {
    extension: "png",
    magic: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  },
  "image/webp": { extension: "webp", magic: [0x52, 0x49, 0x46, 0x46] },
} as const;

type R2Config = {
  client: S3Client;
  bucket: string;
  publicUrl: string;
};

function r2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  const publicUrl = process.env.R2_PUBLIC_URL;

  if (!accountId && !accessKeyId && !secretAccessKey && !bucket && !publicUrl) {
    return null;
  }
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) {
    throw new Error("Configuración R2 incompleta: revisar las cinco variables R2_*");
  }
  let origin: URL;
  try {
    origin = new URL(publicUrl);
  } catch {
    throw new Error("R2_PUBLIC_URL no es una URL válida");
  }
  if (origin.protocol !== "https:") {
    throw new Error("R2_PUBLIC_URL debe usar HTTPS");
  }

  return {
    client: new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    }),
    bucket,
    publicUrl: origin.toString().replace(/\/$/, ""),
  };
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Formulario inválido" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Falta la imagen" }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "La imagen debe pesar entre 1 byte y 2 MB" },
      { status: 400 },
    );
  }

  const rule = ALLOWED[file.type as keyof typeof ALLOWED];
  if (!rule) {
    return NextResponse.json(
      { error: "Solo se permiten JPG, PNG y WebP" },
      { status: 400 },
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!rule.magic.every((byte, index) => bytes[index] === byte)) {
    return NextResponse.json({ error: "El archivo no es una imagen válida" }, { status: 400 });
  }
  if (file.type === "image/webp") {
    // RIFF....WEBP: verificamos el segundo marker, no solo el encabezado RIFF.
    const header = new TextDecoder().decode(bytes.slice(0, 12));
    if (!header.endsWith("WEBP")) {
      return NextResponse.json({ error: "El WebP no es válido" }, { status: 400 });
    }
  }

  const filename = `${randomUUID()}.${rule.extension}`;
  const key = `productos/${filename}`;
  let imageUrl: string;

  let storage: R2Config | null;
  try {
    storage = r2Config();
  } catch (error) {
    console.error("[upload] configuración R2 inválida", error);
    return NextResponse.json(
      { error: "Configuración de imágenes inválida en el servidor" },
      { status: 503 },
    );
  }

  if (storage) {
    try {
      await storage.client.send(
        new PutObjectCommand({
          Bucket: storage.bucket,
          Key: key,
          Body: bytes,
          ContentType: file.type,
          CacheControl: "public, max-age=31536000, immutable",
        }),
      );
      imageUrl = `${storage.publicUrl}/${key}`;
    } catch (error) {
      console.error("[upload] error al subir a R2", error);
      return NextResponse.json(
        { error: "No se pudo guardar la imagen. Intentá de nuevo." },
        { status: 502 },
      );
    }
  } else {
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Cloudflare R2 no está configurado en producción" },
        { status: 503 },
      );
    }
    const directory = path.join(process.cwd(), "public", "uploads");
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(directory, filename), bytes);
    imageUrl = `/uploads/${filename}`;
  }

  await auditAdmin({
    user: auth.user,
    ip: auth.ip,
    action: "UPLOAD_IMAGE",
    entity: "Upload",
    entityId: filename,
    metadata: { mime: file.type, bytes: file.size, url: imageUrl },
  });

  return NextResponse.json({ ok: true, url: imageUrl }, { status: 201 });
}
