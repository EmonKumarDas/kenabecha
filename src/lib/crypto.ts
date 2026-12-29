import crypto from "crypto";
import fs from "fs";
import path from "path";

// Master Encryption Key management
const KEY_FILE = path.join(process.cwd(), ".encryption_key");

function getMasterKey(): Buffer {
  if (process.env.ENCRYPTION_KEY) {
    const raw = process.env.ENCRYPTION_KEY;
    if (raw.length === 64) {
      return Buffer.from(raw, "hex");
    }
    return crypto.createHash("sha256").update(raw).digest();
  }

  // Fallback to local persistent key file
  try {
    if (fs.existsSync(KEY_FILE)) {
      const content = fs.readFileSync(KEY_FILE, "utf-8").trim();
      if (content.length === 64) {
        return Buffer.from(content, "hex");
      }
    }
  } catch {
    // Ignore error and generate new key
  }

  // Generate a cryptographically secure 256-bit key
  const newKey = crypto.randomBytes(32);
  try {
    fs.writeFileSync(KEY_FILE, newKey.toString("hex"), { mode: 0o600 });
  } catch {
    // Write may fail in read-only setups, in which case we still have the Buffer in memory
  }
  return newKey;
}

const MASTER_KEY = getMasterKey();
const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // 96-bit recommended for AES-GCM

/**
 * Encrypt a string using AES-256-GCM authenticated encryption.
 * Output format: enc:v1:<iv_hex>:<authTag_hex>:<cipherText_hex>
 */
export function encrypt(plainText: string | null | undefined): string {
  if (plainText === null || plainText === undefined || plainText === "") {
    return "";
  }

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, MASTER_KEY, iv);

  let encrypted = cipher.update(plainText, "utf8", "hex");
  encrypted += cipher.final("hex");

  const authTag = cipher.getAuthTag();

  return `enc:v1:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted}`;
}

/**
 * Decrypt a string encrypted with AES-256-GCM.
 */
export function decrypt(cipherString: string | null | undefined): string {
  if (!cipherString) return "";
  if (!cipherString.startsWith("enc:v1:")) {
    // Return original if not in encrypted format (e.g., during migration/testing)
    return cipherString;
  }

  try {
    const parts = cipherString.split(":");
    if (parts.length !== 5) return cipherString;

    const iv = Buffer.from(parts[2], "hex");
    const authTag = Buffer.from(parts[3], "hex");
    const encryptedText = parts[4];

    const decipher = crypto.createDecipheriv(ALGORITHM, MASTER_KEY, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedText, "hex", "utf8");
    decrypted += decipher.final("utf8");

    return decrypted;
  } catch (err) {
    console.error("Decryption failed:", err);
    return "[Decryption Error]";
  }
}

/**
 * Encrypt JSON object into an encrypted string.
 */
export function encryptJSON<T>(obj: T): string {
  return encrypt(JSON.stringify(obj));
}

/**
 * Decrypt string back into JSON object.
 */
export function decryptJSON<T>(cipherString: string | null | undefined, defaultValue: T): T {
  if (!cipherString) return defaultValue;
  try {
    const jsonStr = decrypt(cipherString);
    if (!jsonStr || jsonStr === "[Decryption Error]") return defaultValue;
    return JSON.parse(jsonStr) as T;
  } catch {
    return defaultValue;
  }
}

/**
 * Deterministic blind HMAC lookup hash for search indexing without storing raw plaintext.
 * e.g., for looking up customer phone or order tracking reference in zero-knowledge.
 */
export function blindIndex(value: string | null | undefined): string {
  if (!value) return "";
  const normalized = value.trim().toLowerCase();
  return crypto.createHmac("sha256", MASTER_KEY).update(normalized).digest("hex");
}
