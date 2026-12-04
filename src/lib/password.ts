import "server-only";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const digest = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
  return `scrypt$16384$8$1$${salt}$${digest}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [, n, r, p, salt, digest] = parts;
  const cost = Number(n), blockSize = Number(r), parallel = Number(p);
  if (cost !== 16384 || blockSize !== 8 || parallel !== 1 || !/^[0-9a-f]{32}$/.test(salt) || !/^[0-9a-f]{128}$/.test(digest)) return false;
  try {
    const actual = scryptSync(password, salt, 64, { N: cost, r: blockSize, p: parallel });
    return timingSafeEqual(actual, Buffer.from(digest, "hex"));
  } catch { return false; }
}
