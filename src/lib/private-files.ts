import "server-only";
import { mkdir, open, readFile, unlink } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import path from "node:path";

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
const bucket = "local-private";
const root = path.resolve(/* turbopackIgnore: true */ process.env.PRIVATE_UPLOAD_ROOT || path.join(process.cwd(), "private-uploads"));
export type ValidFile = { bytes: Buffer; name: string; mime: string; sha256: string };
export async function validateFile(file: File): Promise<ValidFile> {
  if (!file.size || file.size > MAX_FILE_BYTES) throw new Error("Berkas harus berukuran 1 byte sampai 5 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const pdf = bytes.subarray(0, 5).toString("ascii") === "%PDF-";
  const png = bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const jpg = bytes.length > 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const mime = pdf ? "application/pdf" : png ? "image/png" : jpg ? "image/jpeg" : "";
  if (!mime || !["application/pdf", "image/png", "image/jpeg"].includes(file.type)) throw new Error("Hanya PDF, JPG, atau PNG yang diizinkan.");
  if (file.type !== mime && !(mime === "image/jpeg" && file.type === "image/jpg")) throw new Error("Jenis berkas tidak sesuai isinya.");
  return { bytes, name: path.basename(file.name).slice(0, 180), mime, sha256: createHash("sha256").update(bytes).digest("hex") };
}
export async function storePrivate(file: ValidFile) {
  const key = `${randomUUID()}/${randomUUID()}`;
  const location = path.join(/* turbopackIgnore: true */ root, ...key.split("/"));
  await mkdir(path.dirname(location), { recursive: true, mode: 0o700 });
  const handle = await open(location, "wx", 0o600);
  try { await handle.writeFile(file.bytes); } finally { await handle.close(); }
  return { bucket, key, location };
}
export async function removePrivate(location: string) { await unlink(location).catch(() => {}); }
export async function readPrivate(storageBucket: string, storageKey: string) {
  if (storageBucket !== bucket || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}$/.test(storageKey)) throw new Error("Lokasi berkas tidak valid.");
  return readFile(path.join(/* turbopackIgnore: true */ root, ...storageKey.split("/")));
}
