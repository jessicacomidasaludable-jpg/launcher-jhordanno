import type { EncryptedVaultRecord, VaultPayload } from '../types/launcher';
import { DEFAULT_VAULT_PIN, STORAGE_KEYS } from '../data/defaults';

const MASTER_KEY_ALIAS = '_androidx_security_master_key_';
const PBKDF2_ITERATIONS = 100_000;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(
  pin: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(pin),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function hashPin(pin: string): Promise<string> {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(`jhordanno.salt:${pin}`));
  return bytesToBase64(new Uint8Array(digest));
}

export async function encryptVaultPayload(
  payload: VaultPayload,
  pin: string,
  previousVersion = 0,
  keyRotationCount = 0
): Promise<EncryptedVaultRecord> {
  const saltBuf = new ArrayBuffer(16);
  const salt = new Uint8Array(saltBuf);
  crypto.getRandomValues(salt);

  const ivBuf = new ArrayBuffer(12);
  const iv = new Uint8Array(ivBuf);
  crypto.getRandomValues(iv);

  const key = await deriveAesKey(pin, salt, PBKDF2_ITERATIONS);
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );

  const record: EncryptedVaultRecord = {
    keyAlias: MASTER_KEY_ALIAS,
    cipherScheme: 'AES256_GCM',
    keyDerivation: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    saltBase64: bytesToBase64(salt),
    ivBase64: bytesToBase64(iv),
    ciphertextBase64: bytesToBase64(new Uint8Array(encrypted)),
    updatedAt: new Date().toISOString(),
    version: previousVersion + 1,
    keyRotationCount,
  };

  localStorage.setItem(STORAGE_KEYS.vaultRecord, JSON.stringify(record));
  return record;
}

export async function decryptVaultRecord(
  record: EncryptedVaultRecord,
  pin: string
): Promise<VaultPayload> {
  const salt = base64ToBytes(record.saltBase64);
  const iv = base64ToBytes(record.ivBase64);
  const ciphertext = base64ToBytes(record.ciphertextBase64);

  const key = await deriveAesKey(pin, salt, record.iterations);
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );

  const text = new TextDecoder().decode(decrypted);
  return JSON.parse(text) as VaultPayload;
}

export function loadStoredVaultRecord(): EncryptedVaultRecord | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.vaultRecord);
    if (!raw) return null;
    return JSON.parse(raw) as EncryptedVaultRecord;
  } catch {
    return null;
  }
}

export async function ensureInitialVault(
  hiddenAppIds: string[],
  hiddenPackages: string[]
): Promise<{ record: EncryptedVaultRecord; pinHint: string }> {
  const existing = loadStoredVaultRecord();
  if (existing) {
    return { record: existing, pinHint: DEFAULT_VAULT_PIN };
  }

  const initialPinHash = await hashPin(DEFAULT_VAULT_PIN);
  if (!localStorage.getItem(STORAGE_KEYS.vaultPinHash)) {
    localStorage.setItem(STORAGE_KEYS.vaultPinHash, initialPinHash);
  }

  const record = await encryptVaultPayload(
    {
      hiddenAppIds,
      hiddenPackages,
      vaultTitle: 'Private Vault',
      autoLockSeconds: 30,
      notes: 'Stored using AES-256-GCM mirroring EncryptedSharedPreferences.',
    },
    DEFAULT_VAULT_PIN,
    0,
    0
  );

  return { record, pinHint: DEFAULT_VAULT_PIN };
}

export async function verifyStoredPin(pin: string): Promise<boolean> {
  const storedHash = localStorage.getItem(STORAGE_KEYS.vaultPinHash);
  const candidate = await hashPin(pin);
  if (!storedHash) {
    return pin === DEFAULT_VAULT_PIN;
  }
  return storedHash === candidate;
}

export async function setStoredPinHash(pin: string): Promise<void> {
  const digest = await hashPin(pin);
  localStorage.setItem(STORAGE_KEYS.vaultPinHash, digest);
}
