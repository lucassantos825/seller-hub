import sodium from 'libsodium-wrappers';
import nacl from 'tweetnacl';
import naclUtil from 'tweetnacl-util';

let sodiumReady = false;

async function ensureSodiumReady(): Promise<void> {
  if (!sodiumReady) {
    await sodium.ready;
    sodiumReady = true;
  }
}

/**
 * Encryption key derived from environment variable.
 * In production, use a proper key management system (Vault, AWS KMS, etc.)
 * Key must be 32 bytes for libsodium/tweetnacl secretbox.
 */
function getEncryptionKey(): Uint8Array {
  const keyString = process.env.ENCRYPTION_KEY;
  if (!keyString) {
    throw new Error('ENCRYPTION_KEY environment variable is not set');
  }
  // Derive 32-byte key from string using libsodium's key derivation
  // For simplicity, we use a hash-like derivation. In production, use proper KDF.
  const key = new Uint8Array(32);
  for (let i = 0; i < keyString.length && i < 32; i++) {
    key[i] = keyString.charCodeAt(i) & 0xff;
  }
  // Fill remaining with hash of keyString for better distribution
  let hash = 0;
  for (let i = 0; i < keyString.length; i++) {
    hash = ((hash << 5) - hash) + keyString.charCodeAt(i);
    hash |= 0;
  }
  for (let i = keyString.length; i < 32; i++) {
    key[i] = (hash >> ((i % 4) * 8)) & 0xff;
  }
  return key;
}

/**
 * Encrypts plaintext using libsodium secretbox (XSalsa20-Poly1305).
 * Returns base64-encoded ciphertext and nonce.
 */
export async function encrypt(plaintext: string): Promise<{ ciphertext: string; nonce: string }> {
  await ensureSodiumReady();
  const key = getEncryptionKey();
  const nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
  const message = sodium.from_string(plaintext);
  const ciphertext = sodium.crypto_secretbox_easy(message, nonce, key);

  return {
    ciphertext: sodium.to_base64(ciphertext, sodium.base64_variants.ORIGINAL),
    nonce: sodium.to_base64(nonce, sodium.base64_variants.ORIGINAL),
  };
}

/**
 * Decrypts ciphertext using libsodium secretbox.
 * Returns plaintext string or throws on authentication failure.
 */
export async function decrypt(ciphertextB64: string, nonceB64: string): Promise<string> {
  await ensureSodiumReady();
  const key = getEncryptionKey();
  const ciphertext = sodium.from_base64(ciphertextB64, sodium.base64_variants.ORIGINAL);
  const nonce = sodium.from_base64(nonceB64, sodium.base64_variants.ORIGINAL);
  const message = sodium.crypto_secretbox_open_easy(ciphertext, nonce, key);
  return sodium.to_string(message);
}

/**
 * Fallback encryption using tweetnacl (lighter weight, no async init).
 * Uses the same key derivation.
 */
export function encryptSync(plaintext: string): { ciphertext: string; nonce: string } {
  const key = getEncryptionKey();
  const nonce = nacl.randomBytes(nacl.secretbox.nonceLength);
  const message = naclUtil.decodeUTF8(plaintext);
  const ciphertext = nacl.secretbox(message, nonce, key);

  return {
    ciphertext: naclUtil.encodeBase64(ciphertext),
    nonce: naclUtil.encodeBase64(nonce),
  };
}

/**
 * Fallback decryption using tweetnacl.
 */
export function decryptSync(ciphertextB64: string, nonceB64: string): string {
  const key = getEncryptionKey();
  const ciphertext = naclUtil.decodeBase64(ciphertextB64);
  const nonce = naclUtil.decodeBase64(nonceB64);
  const message = nacl.secretbox.open(ciphertext, nonce, key);

  if (!message) {
    throw new Error('Decryption failed: invalid ciphertext, nonce, or key');
  }

  return naclUtil.encodeUTF8(message);
}

/**
 * High-level API: encrypts an object to JSON then encrypts.
 */
export async function encryptObject<T>(obj: T): Promise<{ ciphertext: string; nonce: string }> {
  return encrypt(JSON.stringify(obj));
}

/**
 * High-level API: decrypts and parses JSON.
 */
export async function decryptObject<T>(ciphertextB64: string, nonceB64: string): Promise<T> {
  const json = await decrypt(ciphertextB64, nonceB64);
  return JSON.parse(json);
}

/**
 * Synchronous versions for edge functions where async init may be problematic.
 */
export function encryptObjectSync<T>(obj: T): { ciphertext: string; nonce: string } {
  return encryptSync(JSON.stringify(obj));
}

export function decryptObjectSync<T>(ciphertextB64: string, nonceB64: string): T {
  const json = decryptSync(ciphertextB64, nonceB64);
  return JSON.parse(json);
}

/**
 * Verifies encryption/decryption round-trip works.
 * Useful for health checks and key rotation validation.
 */
export async function verifyEncryption(): Promise<boolean> {
  try {
    const testData = { test: true, timestamp: Date.now(), random: Math.random() };
    const { ciphertext, nonce } = await encryptObject(testData);
    const decrypted = await decryptObject<typeof testData>(ciphertext, nonce);
    return (
      decrypted.test === testData.test &&
      decrypted.timestamp === testData.timestamp &&
      decrypted.random === testData.random
    );
  } catch {
    return false;
  }
}

export function verifyEncryptionSync(): boolean {
  try {
    const testData = { test: true, timestamp: Date.now(), random: Math.random() };
    const { ciphertext, nonce } = encryptObjectSync(testData);
    const decrypted = decryptObjectSync<typeof testData>(ciphertext, nonce);
    return (
      decrypted.test === testData.test &&
      decrypted.timestamp === testData.timestamp &&
      decrypted.random === testData.random
    );
  } catch {
    return false;
  }
}