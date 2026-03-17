/**
 * AES-256-GCM encryption/decryption for user API keys.
 *
 * Uses Node.js built-in crypto module with scrypt key derivation.
 * Format: v1:<salt_b64>:<iv_b64>:<authTag_b64>:<ciphertext_b64>
 *
 * Requires SERVER_ENCRYPTION_KEY environment variable to be set.
 */
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32;
const IV_LENGTH = 16;
const SALT_LENGTH = 32;

/**
 * Encrypt an API key using AES-256-GCM with a random salt and IV.
 * Each encryption produces a unique ciphertext due to random salt and IV.
 *
 * @param plaintext - The API key to encrypt
 * @returns Versioned encrypted string: v1:<salt>:<iv>:<authTag>:<ciphertext>
 * @throws If SERVER_ENCRYPTION_KEY is not set
 */
export function encryptApiKey(plaintext: string): string {
  const masterKey = process.env.SERVER_ENCRYPTION_KEY;
  if (!masterKey) {
    throw new Error('SERVER_ENCRYPTION_KEY environment variable is not set');
  }

  const salt = randomBytes(SALT_LENGTH);
  const key = scryptSync(masterKey, salt, KEY_LENGTH);
  const iv = randomBytes(IV_LENGTH);

  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `v1:${salt.toString('base64')}:${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
}

/**
 * Decrypt an API key encrypted with encryptApiKey.
 *
 * @param encrypted - The versioned encrypted string
 * @returns The original plaintext API key
 * @throws If SERVER_ENCRYPTION_KEY is not set, version is invalid, or data is tampered
 */
export function decryptApiKey(encrypted: string): string {
  const masterKey = process.env.SERVER_ENCRYPTION_KEY;
  if (!masterKey) {
    throw new Error('SERVER_ENCRYPTION_KEY environment variable is not set');
  }

  const [version, saltB64, ivB64, authTagB64, ciphertextB64] =
    encrypted.split(':');

  if (version !== 'v1') {
    throw new Error(`Unknown encryption version: ${version}`);
  }

  const salt = Buffer.from(saltB64, 'base64');
  const iv = Buffer.from(ivB64, 'base64');
  const authTag = Buffer.from(authTagB64, 'base64');
  const ciphertext = Buffer.from(ciphertextB64, 'base64');

  const key = scryptSync(masterKey, salt, KEY_LENGTH);
  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  return decipher.update(ciphertext) + decipher.final('utf8');
}
