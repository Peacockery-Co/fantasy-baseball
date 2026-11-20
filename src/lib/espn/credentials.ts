import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import type { EspnLeagueCredentials } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function decodeEncryptionKey(raw: string): Buffer {
  const trimmed = raw.trim();
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) return Buffer.from(trimmed, "hex");
  const asBase64 = Buffer.from(trimmed, "base64");
  if (asBase64.length === 32) return asBase64;
  throw new Error("CREDENTIALS_ENCRYPTION_KEY must be 32 bytes, base64 or hex");
}

export function encodeKeyForTests(raw: string): Buffer {
  return decodeEncryptionKey(raw);
}

export function encryptCredentials(creds: EspnLeagueCredentials, key: Buffer): string {
  if (key.length !== 32) {
    throw new Error("CREDENTIALS_ENCRYPTION_KEY must be 32 bytes, base64 or hex");
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const plaintext = JSON.stringify({ espnS2: creds.espnS2, swid: creds.swid });
  const data = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64")}:${tag.toString("base64")}:${data.toString("base64")}`;
}

export function decryptCredentials(payload: string, key: Buffer): EspnLeagueCredentials {
  const [version, ivB64, tagB64, dataB64] = payload.split(":");
  if (version !== "v1" || !ivB64 || !tagB64 || !dataB64) {
    throw new Error("Stored ESPN credentials could not be read.");
  }
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivB64, "base64"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64")),
    decipher.final(),
  ]).toString("utf8");
  const parsed: unknown = JSON.parse(plaintext);
  if (!isRecord(parsed) || typeof parsed.espnS2 !== "string" || typeof parsed.swid !== "string") {
    throw new Error("Stored ESPN credentials could not be read.");
  }
  return { espnS2: parsed.espnS2, swid: parsed.swid };
}
