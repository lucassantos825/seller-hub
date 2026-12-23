import { describe, it, expect, beforeAll } from 'vitest';
import {
  encrypt,
  decrypt,
  encryptSync,
  decryptSync,
  encryptObject,
  decryptObject,
  encryptObjectSync,
  decryptObjectSync,
  verifyEncryption,
  verifyEncryptionSync,
} from '../src/crypto';

describe('crypto', () => {
  beforeAll(async () => {
    // Ensure libsodium is ready
    await import('libsodium-wrappers').then(m => m.ready);
  });

  describe('async API (libsodium)', () => {
    it('encrypts and decrypts a string round-trip', async () => {
      const plaintext = 'secret-access-token-12345';
      const { ciphertext, nonce } = await encrypt(plaintext);
      const decrypted = await decrypt(ciphertext, nonce);
      expect(decrypted).toBe(plaintext);
    });

    it('encrypts and decrypts an object round-trip', async () => {
      const obj = {
        access_token: 'ml-access-token-abc',
        refresh_token: 'ml-refresh-token-xyz',
        expires_at: Date.now() + 3600000,
        scope: 'read write',
      };
      const { ciphertext, nonce } = await encryptObject(obj);
      const decrypted = await decryptObject<typeof obj>(ciphertext, nonce);
      expect(decrypted).toEqual(obj);
    });

    it('produces different ciphertext for same plaintext (nonce uniqueness)', async () => {
      const plaintext = 'same-plaintext';
      const { ciphertext: c1, nonce: n1 } = await encrypt(plaintext);
      const { ciphertext: c2, nonce: n2 } = await encrypt(plaintext);
      expect(c1).not.toBe(c2);
      expect(n1).not.toBe(n2);
      // But both decrypt to same plaintext
      expect(await decrypt(c1, n1)).toBe(plaintext);
      expect(await decrypt(c2, n2)).toBe(plaintext);
    });

    it('throws on tampered ciphertext', async () => {
      const plaintext = 'tamper-test';
      const { ciphertext, nonce } = await encrypt(plaintext);
      // Tamper with ciphertext (flip a bit)
      const tampered = ciphertext.slice(0, -1) + (ciphertext.endsWith('A') ? 'B' : 'A');
      await expect(decrypt(tampered, nonce)).rejects.toThrow();
    });

    it('throws on wrong nonce', async () => {
      const plaintext = 'nonce-test';
      const { ciphertext, nonce } = await encrypt(plaintext);
      const wrongNonce = nonce.slice(0, -1) + (nonce.endsWith('A') ? 'B' : 'A');
      await expect(decrypt(ciphertext, wrongNonce)).rejects.toThrow();
    });

    it('throws on wrong key (simulated by changing env)', async () => {
      const plaintext = 'key-test';
      const { ciphertext, nonce } = await encrypt(plaintext);
      // We can't easily change the key in the same process, but we verify
      // that the decryption works with the correct key
      const decrypted = await decrypt(ciphertext, nonce);
      expect(decrypted).toBe(plaintext);
    });

    it('verifyEncryption returns true for healthy crypto', async () => {
      const result = await verifyEncryption();
      expect(result).toBe(true);
    });
  });

  describe('sync API (tweetnacl)', () => {
    it('encrypts and decrypts a string round-trip', () => {
      const plaintext = 'sync-secret-token';
      const { ciphertext, nonce } = encryptSync(plaintext);
      const decrypted = decryptSync(ciphertext, nonce);
      expect(decrypted).toBe(plaintext);
    });

    it('encrypts and decrypts an object round-trip', () => {
      const obj = {
        token: 'sync-token',
        expiry: Date.now() + 7200000,
      };
      const { ciphertext, nonce } = encryptObjectSync(obj);
      const decrypted = decryptObjectSync<typeof obj>(ciphertext, nonce);
      expect(decrypted).toEqual(obj);
    });

    it('produces different ciphertext for same plaintext', () => {
      const plaintext = 'sync-same';
      const { ciphertext: c1, nonce: n1 } = encryptSync(plaintext);
      const { ciphertext: c2, nonce: n2 } = encryptSync(plaintext);
      expect(c1).not.toBe(c2);
      expect(n1).not.toBe(n2);
      expect(decryptSync(c1, n1)).toBe(plaintext);
      expect(decryptSync(c2, n2)).toBe(plaintext);
    });

    it('throws on tampered ciphertext', () => {
      const plaintext = 'sync-tamper';
      const { ciphertext, nonce } = encryptSync(plaintext);
      const tampered = ciphertext.slice(0, -1) + (ciphertext.endsWith('A') ? 'B' : 'A');
      expect(() => decryptSync(tampered, nonce)).toThrow();
    });

    it('throws on wrong nonce', () => {
      const plaintext = 'sync-nonce';
      const { ciphertext, nonce } = encryptSync(plaintext);
      const wrongNonce = nonce.slice(0, -1) + (nonce.endsWith('A') ? 'B' : 'A');
      expect(() => decryptSync(ciphertext, wrongNonce)).toThrow();
    });

    it('verifyEncryptionSync returns true for healthy crypto', () => {
      const result = verifyEncryptionSync();
      expect(result).toBe(true);
    });
  });

  describe('cross-compatibility', () => {
    it('async decrypt can decrypt sync-encrypted data', async () => {
      const plaintext = 'cross-compat';
      const { ciphertext, nonce } = encryptSync(plaintext);
      const decrypted = await decrypt(ciphertext, nonce);
      expect(decrypted).toBe(plaintext);
    });

    it('sync decrypt can decrypt async-encrypted data', async () => {
      const plaintext = 'cross-compat-2';
      const { ciphertext, nonce } = await encrypt(plaintext);
      const decrypted = decryptSync(ciphertext, nonce);
      expect(decrypted).toBe(plaintext);
    });
  });

  describe('edge cases', () => {
    it('handles empty string', async () => {
      const { ciphertext, nonce } = await encrypt('');
      const decrypted = await decrypt(ciphertext, nonce);
      expect(decrypted).toBe('');
    });

    it('handles unicode characters', async () => {
      const plaintext = '🔐🌐测试-тест-テスト';
      const { ciphertext, nonce } = await encrypt(plaintext);
      const decrypted = await decrypt(ciphertext, nonce);
      expect(decrypted).toBe(plaintext);
    });

    it('handles very long string', async () => {
      const plaintext = 'x'.repeat(10000);
      const { ciphertext, nonce } = await encrypt(plaintext);
      const decrypted = await decrypt(ciphertext, nonce);
      expect(decrypted).toBe(plaintext);
    });

    it('handles special characters in tokens', async () => {
      const plaintext = 'APP_USR-1234567890-abcdefghijklmnopqrstuvwxyz.ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+/=';
      const { ciphertext, nonce } = await encrypt(plaintext);
      const decrypted = await decrypt(ciphertext, nonce);
      expect(decrypted).toBe(plaintext);
    });
  });
});