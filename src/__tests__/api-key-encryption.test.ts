/**
 * Tests for AES-256-GCM API key encryption/decryption.
 *
 * Uses a test SERVER_ENCRYPTION_KEY env var (64-char hex string).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { encryptApiKey, decryptApiKey } from '@/lib/crypto/api-key-encryption';

const TEST_ENCRYPTION_KEY = 'a'.repeat(64); // 64-char hex string for testing

describe('API key encryption', () => {
  beforeEach(() => {
    vi.stubEnv('SERVER_ENCRYPTION_KEY', TEST_ENCRYPTION_KEY);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('encryptApiKey produces a string starting with "v1:"', () => {
    const encrypted = encryptApiKey('sk-ant-api03-test');
    expect(encrypted).toMatch(/^v1:/);
  });

  it('decryptApiKey returns the original key for various key strings', () => {
    const keys = [
      'sk-ant-api03-test-key-12345',
      'sk-ant-api03-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
      'short',
      'a'.repeat(200),
      'special chars: !@#$%^&*()_+-=[]{}|;:,.<>?',
    ];

    for (const key of keys) {
      const encrypted = encryptApiKey(key);
      const decrypted = decryptApiKey(encrypted);
      expect(decrypted).toBe(key);
    }
  });

  it('two encryptions of the same plaintext produce different ciphertexts', () => {
    const plaintext = 'sk-ant-api03-test';
    const encrypted1 = encryptApiKey(plaintext);
    const encrypted2 = encryptApiKey(plaintext);
    expect(encrypted1).not.toBe(encrypted2);

    // But both decrypt to the same value
    expect(decryptApiKey(encrypted1)).toBe(plaintext);
    expect(decryptApiKey(encrypted2)).toBe(plaintext);
  });

  it('tampering with any segment of the encrypted string causes decryptApiKey to throw', () => {
    const encrypted = encryptApiKey('sk-ant-api03-test');
    const parts = encrypted.split(':');

    // Tamper with salt (index 1)
    const tamperedSalt = [...parts];
    tamperedSalt[1] = Buffer.from('x'.repeat(32)).toString('base64');
    expect(() => decryptApiKey(tamperedSalt.join(':'))).toThrow();

    // Tamper with IV (index 2)
    const tamperedIV = [...parts];
    tamperedIV[2] = Buffer.from('y'.repeat(16)).toString('base64');
    expect(() => decryptApiKey(tamperedIV.join(':'))).toThrow();

    // Tamper with auth tag (index 3)
    const tamperedTag = [...parts];
    tamperedTag[3] = Buffer.from('z'.repeat(16)).toString('base64');
    expect(() => decryptApiKey(tamperedTag.join(':'))).toThrow();

    // Tamper with ciphertext (index 4)
    const tamperedCiphertext = [...parts];
    tamperedCiphertext[4] = Buffer.from('w'.repeat(20)).toString('base64');
    expect(() => decryptApiKey(tamperedCiphertext.join(':'))).toThrow();
  });

  it('encryptApiKey throws if SERVER_ENCRYPTION_KEY env var is not set', () => {
    vi.stubEnv('SERVER_ENCRYPTION_KEY', '');
    expect(() => encryptApiKey('sk-ant-api03-test')).toThrow('SERVER_ENCRYPTION_KEY');
  });

  it('decryptApiKey throws on invalid version prefix', () => {
    const encrypted = encryptApiKey('sk-ant-api03-test');
    const withBadVersion = encrypted.replace(/^v1:/, 'v2:');
    expect(() => decryptApiKey(withBadVersion)).toThrow(/version/i);
  });
});
